import {
  BarChart2, BookmarkPlus, ChevronDown, IndianRupee, RefreshCw,
  Shuffle, Trash2, TrendingDown, TrendingUp, X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  Bar, BarChart, CartesianGrid, Cell,
  Legend, RadialBar, RadialBarChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { useProjects } from '../../../context/ProjectContext'
import { useSimulation } from '../../../context/SimulationContext'
import type { Project } from '../../../data/projects'
import { formatCrore } from '../../../data/projects'
import { DEFAULT_SIMULATION_INPUTS, type SimulationInputs, type SavedScenario } from '../../../types/simulation'
import { runSimulation } from '../analytics/simulationEngine'

// ─── Slider ──────────────────────────────────────────────────────────────────

function Slider({
  label, value, min, max, step, unit, onChange, note,
}: {
  label: string; value: number; min: number; max: number; step: number
  unit: string; onChange: (v: number) => void; note?: string
}) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs">
        <span className="text-slate-300 font-medium">{label}</span>
        <span className={`font-bold ${value > 0 && unit !== '%' ? 'text-amber-400' : value > 0 ? 'text-red-400' : value < 0 ? 'text-emerald-400' : 'text-slate-400'}`}>
          {value >= 0 && unit !== 'days' ? '+' : ''}{value}{unit}
        </span>
      </div>
      <div className="relative">
        <input type="range" min={min} max={max} step={step} value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-blue-500 bg-slate-700" />
        <div className="absolute top-0 left-0 h-1.5 rounded-full bg-blue-500 pointer-events-none"
          style={{ width: `${pct}%` }} />
      </div>
      <div className="flex justify-between text-[10px] text-slate-600">
        <span>{min}{unit}</span>
        {note && <span className="text-slate-500 italic">{note}</span>}
        <span>{max}{unit}</span>
      </div>
    </div>
  )
}

// ─── Comparison metric ────────────────────────────────────────────────────────

function CompareMetric({
  label, original, simulated, isCurrency, higherIsBad = true,
}: {
  label: string; original: number; simulated: number
  isCurrency?: boolean; higherIsBad?: boolean
}) {
  const delta = simulated - original
  const worse = higherIsBad ? delta > 0 : delta < 0
  const fmt = (v: number) => isCurrency ? formatCrore(Math.abs(v)) : `${Math.round(Math.abs(v))} days`

  return (
    <div className="bg-slate-800/40 border border-slate-700/40 rounded-xl p-4">
      <div className="text-slate-400 text-xs mb-2">{label}</div>
      <div className="flex items-end gap-3">
        <div>
          <div className="text-[10px] text-slate-500 mb-0.5">Current</div>
          <div className="text-slate-200 font-bold text-sm">{fmt(original)}</div>
        </div>
        <div className="text-slate-600 text-xs mb-1">→</div>
        <div>
          <div className="text-[10px] text-slate-500 mb-0.5">Simulated</div>
          <div className={`font-bold text-sm ${worse ? 'text-red-400' : delta === 0 ? 'text-slate-200' : 'text-emerald-400'}`}>
            {fmt(simulated)}
          </div>
        </div>
        {delta !== 0 && (
          <div className={`ml-auto flex items-center gap-1 text-xs font-semibold ${worse ? 'text-red-400' : 'text-emerald-400'}`}>
            {worse ? <TrendingDown className="w-3.5 h-3.5" /> : <TrendingUp className="w-3.5 h-3.5" />}
            {fmt(delta)}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Save scenario modal ──────────────────────────────────────────────────────

function SaveModal({ project, onSave, onClose }: {
  project: Project
  onSave: (name: string, desc: string) => void; onClose: () => void
}) {
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="bg-[#0d1829] border border-slate-700/60 rounded-2xl w-full max-w-md shadow-2xl p-6">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-white font-bold">Save Scenario</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1"><X className="w-4 h-4" /></button>
        </div>
        <p className="text-slate-400 text-xs mb-4">Project: <span className="text-slate-300 font-medium">{project.name}</span></p>
        <div className="space-y-3">
          <div>
            <label className="text-slate-300 text-xs font-medium block mb-1">Scenario Name *</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)}
              placeholder="e.g. High Material Cost Scenario"
              className="w-full px-3 py-2 bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-blue-500" />
          </div>
          <div>
            <label className="text-slate-300 text-xs font-medium block mb-1">Description</label>
            <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={3}
              placeholder="Describe the scenario assumptions…"
              className="w-full px-3 py-2 bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 resize-none" />
          </div>
        </div>
        <div className="flex gap-3 mt-5">
          <button onClick={onClose} className="flex-1 py-2 rounded-lg text-sm text-slate-400 hover:text-white bg-slate-800/60 hover:bg-slate-700/60 transition-all">Cancel</button>
          <button disabled={!name.trim()} onClick={() => name.trim() && onSave(name.trim(), desc.trim())}
            className="flex-1 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded-lg text-sm text-white font-semibold transition-all">
            Save
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Compare modal ────────────────────────────────────────────────────────────

function CompareModal({ scenarios, onClose }: { scenarios: SavedScenario[]; onClose: () => void }) {
  const cols = scenarios.slice(0, 4)
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="bg-[#0d1829] border border-slate-700/60 rounded-2xl w-full max-w-4xl shadow-2xl max-h-[90vh] overflow-y-auto p-6">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-white font-bold text-lg">Scenario Comparison</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1"><X className="w-4 h-4" /></button>
        </div>
        {cols.length === 0 ? (
          <p className="text-slate-500 text-sm text-center py-8">No scenarios saved yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700/50">
                  <th className="text-left px-3 py-2 text-slate-400 text-xs font-medium">Metric</th>
                  {cols.map((s) => (
                    <th key={s.id} className="text-left px-3 py-2 text-xs">
                      <div className="text-blue-400 font-semibold">{s.name}</div>
                      <div className="text-slate-500 font-normal">{s.projectName.slice(0, 25)}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="text-slate-300">
                {[
                  { key: 'simulatedFinalCost', label: 'Simulated Cost', fmt: (v: number | string) => formatCrore(Number(v)) },
                  { key: 'simulatedCostOverrunPct', label: 'Overrun %', fmt: (v: number | string) => `${Number(v).toFixed(1)}%` },
                  { key: 'simulatedTotalDelayDays', label: 'Total Delay', fmt: (v: number | string) => `${Math.round(Number(v) / 30)} months` },
                  { key: 'simulatedRiskScore', label: 'Risk Score', fmt: (v: number | string) => String(Math.round(Number(v))) },
                  { key: 'simulatedRiskCategory', label: 'Risk Category', fmt: (v: number | string) => String(v) },
                ].map(({ key, label, fmt }) => (
                  <tr key={key} className="border-b border-slate-700/30 hover:bg-slate-800/20">
                    <td className="px-3 py-2 text-slate-400 text-xs">{label}</td>
                    {cols.map((s) => (
                      <td key={s.id} className="px-3 py-2 text-xs font-medium">
                        {fmt((s.result as unknown as Record<string, number | string>)[key])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function WhatIfSimulationPage() {
  const { projects } = useProjects()
  const { scenarios, saveScenario, deleteScenario } = useSimulation()

  const [selectedId, setSelectedId] = useState<string>(projects[0]?.id ?? '')
  const [inputs, setInputs] = useState<SimulationInputs>({ ...DEFAULT_SIMULATION_INPUTS })
  const [showSave, setShowSave] = useState(false)
  const [showCompare, setShowCompare] = useState(false)

  const project = useMemo(() => projects.find((p) => p.id === selectedId) ?? projects[0], [projects, selectedId])

  const result = useMemo(() => {
    if (!project) return null
    return runSimulation(project, inputs)
  }, [project, inputs])

  function update<K extends keyof SimulationInputs>(key: K, value: SimulationInputs[K]) {
    setInputs((prev) => ({ ...prev, [key]: value }))
  }

  function reset() { setInputs({ ...DEFAULT_SIMULATION_INPUTS }) }

  function handleSave(name: string, desc: string) {
    if (!project || !result) return
    saveScenario({ name, description: desc, projectId: project.id, projectName: project.name, inputs: { ...inputs }, result })
    setShowSave(false)
  }

  if (!project || !result) return (
    <div className="p-7 text-slate-400">No projects available for simulation.</div>
  )

  const costChartData = [
    { name: 'Budget', value: project.allocatedBudget, fill: '#3b82f6' },
    { name: 'Orig. Predicted', value: result.originalPredictedCost, fill: '#6366f1' },
    { name: 'Simulated', value: result.simulatedFinalCost, fill: result.simulatedFinalCost > result.originalPredictedCost ? '#ef4444' : '#10b981' },
  ]

  const breakdownData = [
    { name: 'Material', original: result.baseMaterialCost, simulated: result.simMaterialCost },
    { name: 'Labour', original: result.baseLabourCost, simulated: result.simLabourCost },
    { name: 'Other', original: result.baseOtherCost, simulated: result.simOtherCost },
  ]

  const durationData = [
    { name: 'Planned', value: Math.round(result.originalDelayDays > 0 ? (result.originalDelayDays + project.targetEndDate.length) : 0), fill: '#6366f1' },
    { name: 'Orig. Delay', value: Math.round(result.originalDelayDays / 30), fill: '#f59e0b' },
    { name: 'Added Delay', value: Math.round(result.additionalDelayDays / 30), fill: '#ef4444' },
  ]

  const riskCompareData = [
    { name: 'Original', score: result.originalRiskScore, fill: result.originalRiskScore <= 30 ? '#10b981' : result.originalRiskScore <= 60 ? '#f59e0b' : '#ef4444' },
    { name: 'Simulated', score: result.simulatedRiskScore, fill: result.simulatedRiskScore <= 30 ? '#10b981' : result.simulatedRiskScore <= 60 ? '#f59e0b' : '#ef4444' },
  ]

  const riskWorse = result.simulatedRiskScore > result.originalRiskScore
  const costWorse = result.simulatedFinalCost > result.originalPredictedCost

  return (
    <>
      {showSave && <SaveModal project={project} onSave={handleSave} onClose={() => setShowSave(false)} />}
      {showCompare && <CompareModal scenarios={scenarios} onClose={() => setShowCompare(false)} />}

      <div className="p-5 lg:p-7 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-white text-xl font-bold">What-if Simulation</h1>
            <p className="text-slate-400 text-sm mt-0.5">Model scenario outcomes and understand their impact on cost, schedule and risk</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={reset} className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800/60 border border-slate-700/60 rounded-lg text-xs text-slate-300 hover:border-blue-500/50 transition-all">
              <RefreshCw className="w-3.5 h-3.5" /> Reset
            </button>
            <button onClick={() => setShowSave(true)} className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 rounded-lg text-xs text-white font-medium transition-all">
              <BookmarkPlus className="w-3.5 h-3.5" /> Save Scenario
            </button>
            <button onClick={() => setShowCompare(true)} className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800/60 border border-slate-700/60 rounded-lg text-xs text-slate-300 hover:border-blue-500/50 transition-all">
              <BarChart2 className="w-3.5 h-3.5" /> Compare ({scenarios.length})
            </button>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="bg-amber-500/5 border border-amber-500/20 rounded-lg px-4 py-2.5 text-xs text-amber-300/80">
          <strong className="text-amber-300">Simulation mode:</strong> Results are forward-looking estimates based on rule-based formulas. Actual project records are never modified. Cost breakdown uses estimated proportions (Material 40%, Labour 35%, Other 25%).
        </div>

        {/* Project selector */}
        <div className="bg-[#0d1829] border border-slate-700/50 rounded-xl p-4">
          <label className="text-slate-400 text-xs font-medium block mb-2">Select Project to Simulate</label>
          <div className="relative">
            <select value={selectedId} onChange={(e) => { setSelectedId(e.target.value); reset() }}
              className="w-full px-4 py-2.5 bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500 appearance-none cursor-pointer">
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.id})</option>)}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>
          <div className="flex flex-wrap gap-4 mt-3 text-xs text-slate-400">
            <span>Budget: <span className="text-slate-200 font-medium">{formatCrore(project.allocatedBudget)}</span></span>
            <span>Progress: <span className="text-slate-200 font-medium">{project.completionPercentage}%</span></span>
            <span>Status: <span className="text-slate-200 font-medium">{project.status}</span></span>
            <span>Risk: <span className="text-slate-200 font-medium">{project.risk}</span></span>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Controls */}
          <div className="xl:col-span-1 space-y-4">
            <div className="bg-[#0d1829] border border-slate-700/50 rounded-xl p-5 space-y-5">
              <h3 className="text-white font-semibold text-sm flex items-center gap-2">
                <Shuffle className="w-4 h-4 text-blue-400" /> Simulation Controls
              </h3>
              <Slider label="Material Price Change" value={inputs.materialPriceChangePct} min={-30} max={50} step={1} unit="%" onChange={(v) => update('materialPriceChangePct', v)} note="estimated 40% of expenditure" />
              <Slider label="Labour Cost Change" value={inputs.labourCostChangePct} min={-20} max={40} step={1} unit="%" onChange={(v) => update('labourCostChangePct', v)} note="estimated 35% of expenditure" />
              <Slider label="Workforce Availability" value={inputs.workforceAvailabilityPct} min={50} max={150} step={5} unit="%" onChange={(v) => update('workforceAvailabilityPct', v)} note="100% = no change" />
              <Slider label="Weather Delay" value={inputs.weatherDelayDays} min={0} max={180} step={5} unit=" days" onChange={(v) => update('weatherDelayDays', v)} />
              <Slider label="Budget Adjustment" value={inputs.budgetChangePct} min={-20} max={30} step={1} unit="%" onChange={(v) => update('budgetChangePct', v)} note="changes approved budget" />
              <Slider label="Progress Adjustment" value={inputs.progressAdjustmentPct} min={-10} max={10} step={1} unit="%" onChange={(v) => update('progressAdjustmentPct', v)} note="simulation only" />
            </div>
          </div>

          {/* Results */}
          <div className="xl:col-span-2 space-y-5">
            {/* Summary cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: 'Original Predicted Cost', value: formatCrore(result.originalPredictedCost), sub: 'Before simulation', accent: 'bg-blue-600/20 text-blue-400', icon: IndianRupee },
                { label: 'Simulated Final Cost', value: formatCrore(result.simulatedFinalCost), sub: costWorse ? 'Cost increased' : 'Cost decreased', accent: costWorse ? 'bg-red-600/20 text-red-400' : 'bg-emerald-600/20 text-emerald-400', icon: costWorse ? TrendingDown : TrendingUp },
                { label: 'Simulated Overrun', value: `${result.simulatedCostOverrunPct >= 0 ? '+' : ''}${result.simulatedCostOverrunPct.toFixed(1)}%`, sub: formatCrore(result.simulatedCostOverrun), accent: result.simulatedCostOverrunPct > 0 ? 'bg-red-600/20 text-red-400' : 'bg-emerald-600/20 text-emerald-400', icon: BarChart2 },
                { label: 'Risk Score Change', value: `${result.originalRiskScore} → ${result.simulatedRiskScore}`, sub: result.simulatedRiskCategory, accent: riskWorse ? 'bg-red-600/20 text-red-400' : 'bg-emerald-600/20 text-emerald-400', icon: riskWorse ? TrendingDown : TrendingUp },
              ].map((k) => (
                <div key={k.label} className={`bg-[#0d1829] border rounded-xl p-4 ${riskWorse && k.label === 'Risk Score Change' ? 'border-red-500/30' : 'border-slate-700/50'}`}>
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-3 ${k.accent}`}>
                    <k.icon className="w-4 h-4" />
                  </div>
                  <div className="text-white font-bold text-lg leading-tight">{k.value}</div>
                  <div className="text-slate-400 text-xs mt-1">{k.label}</div>
                  <div className="text-slate-500 text-[10px] mt-0.5">{k.sub}</div>
                </div>
              ))}
            </div>

            {/* Compare metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <CompareMetric label="Predicted Final Cost" original={result.originalPredictedCost} simulated={result.simulatedFinalCost} isCurrency />
              <CompareMetric label="Total Schedule Delay" original={result.originalDelayDays} simulated={result.simulatedTotalDelayDays} />
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Cost chart */}
              <div className="bg-[#0d1829] border border-slate-700/50 rounded-xl p-5">
                <h4 className="text-white text-sm font-semibold mb-4">Cost Comparison (₹ Crore)</h4>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={costChartData} barSize={30}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}K`} />
                    <Tooltip contentStyle={{ background: '#0d1829', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
                      formatter={(v) => [formatCrore(Number(v))]} />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                      {costChartData.map((d, i) => <Cell key={i} fill={d.fill} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Cost breakdown */}
              <div className="bg-[#0d1829] border border-slate-700/50 rounded-xl p-5">
                <h4 className="text-white text-sm font-semibold mb-4">Cost Impact Breakdown (₹ Crore)</h4>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={breakdownData} barSize={16} barGap={4}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v.toFixed(0)}`} />
                    <Tooltip contentStyle={{ background: '#0d1829', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
                      formatter={(v) => [formatCrore(Number(v))]} />
                    <Legend wrapperStyle={{ fontSize: 10, color: '#94a3b8' }} />
                    <Bar dataKey="original" name="Original" fill="#3b82f6" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="simulated" name="Simulated" fill="#f59e0b" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Duration chart */}
              <div className="bg-[#0d1829] border border-slate-700/50 rounded-xl p-5">
                <h4 className="text-white text-sm font-semibold mb-4">Schedule Delay Breakdown (months)</h4>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={durationData} barSize={30}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}m`} />
                    <Tooltip contentStyle={{ background: '#0d1829', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
                      formatter={(v) => [`${v} months`]} />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                      {durationData.map((d, i) => <Cell key={i} fill={d.fill} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Risk comparison */}
              <div className="bg-[#0d1829] border border-slate-700/50 rounded-xl p-5">
                <h4 className="text-white text-sm font-semibold mb-4">Risk Score Comparison</h4>
                <ResponsiveContainer width="100%" height={180}>
                  <RadialBarChart cx="50%" cy="55%" innerRadius="30%" outerRadius="85%" data={riskCompareData} startAngle={180} endAngle={0}>
                    <RadialBar dataKey="score" cornerRadius={4} background={{ fill: '#1e3a5f' }}>
                      {riskCompareData.map((d, i) => <Cell key={i} fill={d.fill} />)}
                    </RadialBar>
                    <Tooltip contentStyle={{ background: '#0d1829', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }} formatter={(v) => [`${v}/100`, "Risk Score"]} />
                    <Legend wrapperStyle={{ fontSize: 10, color: '#94a3b8' }} />
                  </RadialBarChart>
                </ResponsiveContainer>
                <div className="flex justify-center gap-6 text-xs mt-2">
                  <span className="text-slate-400">Original: <span className="font-bold" style={{ color: riskCompareData[0].fill }}>{result.originalRiskScore}</span></span>
                  <span className="text-slate-400">Simulated: <span className="font-bold" style={{ color: riskCompareData[1].fill }}>{result.simulatedRiskScore}</span></span>
                </div>
              </div>
            </div>

            {/* Impact summary */}
            {result.impacts.length > 0 && (
              <div className="bg-[#0d1829] border border-slate-700/50 rounded-xl p-5">
                <h4 className="text-white text-sm font-semibold mb-3">Simulation Impact Summary</h4>
                <div className="space-y-2">
                  {result.impacts.map((imp, i) => (
                    <div key={i} className="flex items-start gap-3 bg-slate-800/40 rounded-lg px-3 py-2.5">
                      <div className="flex-1">
                        <div className="text-slate-200 text-xs font-medium">{imp.factor}</div>
                        <div className="text-slate-500 text-[11px] mt-0.5">{imp.description}</div>
                      </div>
                      {imp.costImpact !== 0 && (
                        <span className={`text-xs font-semibold shrink-0 ${imp.costImpact > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                          {imp.costImpact > 0 ? '+' : ''}{formatCrore(imp.costImpact)}
                        </span>
                      )}
                      {imp.delayImpact > 0 && (
                        <span className="text-amber-400 text-xs font-semibold shrink-0">+{Math.round(imp.delayImpact)}d</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Saved scenarios */}
        {scenarios.length > 0 && (
          <div className="bg-[#0d1829] border border-slate-700/50 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-white font-semibold text-sm">Saved Scenarios ({scenarios.length})</h4>
              <button onClick={() => setShowCompare(true)} className="text-blue-400 text-xs hover:text-blue-300">Compare →</button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {scenarios.map((s) => (
                <div key={s.id} className="bg-slate-800/40 border border-slate-700/40 rounded-xl p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="text-slate-200 font-medium text-sm truncate">{s.name}</div>
                      <div className="text-slate-500 text-xs mt-0.5 truncate">{s.projectName}</div>
                    </div>
                    <button onClick={() => deleteScenario(s.id)} className="p-1 text-slate-500 hover:text-red-400 transition-colors shrink-0">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="text-slate-500">Sim. Cost</span>
                      <div className={`font-semibold ${s.result.simulatedFinalCost > s.result.originalPredictedCost ? 'text-red-400' : 'text-emerald-400'}`}>
                        {formatCrore(s.result.simulatedFinalCost)}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-500">Risk</span>
                      <div className={`font-semibold ${s.result.simulatedRiskScore > 60 ? 'text-red-400' : s.result.simulatedRiskScore > 30 ? 'text-amber-400' : 'text-emerald-400'}`}>
                        {s.result.simulatedRiskScore} / {s.result.simulatedRiskCategory}
                      </div>
                    </div>
                  </div>
                  <div className="text-slate-600 text-[10px] mt-2">{new Date(s.createdAt).toLocaleDateString('en-IN')}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  )
}
