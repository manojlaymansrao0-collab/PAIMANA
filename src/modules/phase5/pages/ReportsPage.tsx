import {
  AlertTriangle, BarChart2, CheckCircle2, Clock, Download,
  FileText, IndianRupee, Layers, Printer, RefreshCw,
} from 'lucide-react'
import { useState } from 'react'
import {
  Bar, BarChart, CartesianGrid, Cell,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { useRecommendations } from '../../../context/RecommendationContext'
import { useProjects } from '../../../context/ProjectContext'
import { useSimulation } from '../../../context/SimulationContext'
import { formatCrore } from '../../../data/projects'
import { getAllAnalytics, getPortfolioSummary } from '../../phase2/analytics/engine'
import {
  buildExecutiveReport, exportProjectsCSV, exportAnalyticsCSV,
  buildProjectReport, buildSimulationReport,
} from '../reports/reportEngine'

const SECTION = 'bg-[#0d1829] border border-slate-700/50 rounded-xl p-5 mb-5'
const TH = 'text-left px-3 py-2 text-xs font-medium text-slate-400 uppercase tracking-wide'
const TD = 'px-3 py-2.5 text-sm text-slate-300 border-b border-slate-700/30'
const TDR = 'px-3 py-2.5 text-sm text-slate-300 border-b border-slate-700/30 text-right'

type ReportType = 'executive' | 'project' | 'risk' | 'simulation'

function Badge({ text, color }: { text: string; color: string }) {
  return <span className={`text-xs px-2 py-0.5 rounded font-medium ${color}`}>{text}</span>
}

export default function ReportsPage() {
  const { projects } = useProjects()
  const { recommendations } = useRecommendations()
  const { scenarios } = useSimulation()
  const analytics = getAllAnalytics(projects)
  const summary = getPortfolioSummary(projects)

  const [reportType, setReportType] = useState<ReportType>('executive')
  const [selectedProjectId, setSelectedProjectId] = useState(projects[0]?.id ?? '')
  const [selectedScenarioId, setSelectedScenarioId] = useState(scenarios[0]?.id ?? '')
  const [generating, setGenerating] = useState(false)

  const execReport = buildExecutiveReport(projects, analytics, summary)
  const projectAnalytics = analytics.find((a) => a.project.id === selectedProjectId) ?? analytics[0]
  const projectReport = projectAnalytics ? buildProjectReport(projectAnalytics, recommendations) : null
  const scenario = scenarios.find((s) => s.id === selectedScenarioId)
  const simReport = scenario ? buildSimulationReport(scenario) : null

  async function handlePDF() {
    setGenerating(true)
    try {
      const { default: jsPDF } = await import('jspdf')
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
      const W = pdf.internal.pageSize.getWidth()
      let y = 20

      function addPage() { pdf.addPage(); y = 20 }
      function checkPage(needed = 10) { if (y + needed > 280) addPage() }

      function heading(text: string, size = 16, color: [number, number, number] = [30, 100, 220]) {
        checkPage(12)
        pdf.setFontSize(size); pdf.setTextColor(...color); pdf.setFont('helvetica', 'bold')
        pdf.text(text, 15, y); y += size * 0.5 + 4
      }
      function subhead(text: string) {
        checkPage(8)
        pdf.setFontSize(11); pdf.setTextColor(100, 130, 170); pdf.setFont('helvetica', 'bold')
        pdf.text(text, 15, y); y += 7
      }
      function body(text: string, indent = 15) {
        checkPage(6)
        pdf.setFontSize(9); pdf.setTextColor(60, 80, 110); pdf.setFont('helvetica', 'normal')
        const lines = pdf.splitTextToSize(text, W - indent - 15) as string[]
        pdf.text(lines, indent, y); y += lines.length * 5 + 2
      }
      function kv(label: string, value: string, indent = 15) {
        checkPage(6)
        pdf.setFontSize(9); pdf.setFont('helvetica', 'bold'); pdf.setTextColor(80, 100, 140)
        pdf.text(`${label}:`, indent, y)
        pdf.setFont('helvetica', 'normal'); pdf.setTextColor(30, 50, 80)
        pdf.text(value, indent + 45, y); y += 6
      }
      function divider() { checkPage(4); pdf.setDrawColor(200, 215, 235); pdf.line(15, y, W - 15, y); y += 5 }
      function gap(n = 4) { y += n }

      // ── Cover ──
      pdf.setFillColor(11, 18, 32)
      pdf.rect(0, 0, W, 50, 'F')
      pdf.setFontSize(22); pdf.setTextColor(255, 255, 255); pdf.setFont('helvetica', 'bold')
      pdf.text('PAIMANA', 15, 22)
      pdf.setFontSize(10); pdf.setTextColor(100, 160, 255)
      pdf.text('Predictive Infrastructure Intelligence', 15, 30)
      pdf.setFontSize(12); pdf.setTextColor(200, 220, 255)
      const rLabel = reportType === 'executive' ? 'Executive Portfolio Report'
        : reportType === 'project' ? 'Individual Project Report'
          : reportType === 'risk' ? 'Risk Analysis Report' : 'Simulation Scenario Report'
      pdf.text(rLabel, 15, 40)
      pdf.setFontSize(8); pdf.setTextColor(120, 150, 190)
      pdf.text(`Generated: ${execReport.generatedAt}  |  DEMO MODE`, 15, 47)
      y = 60

      // ── EXECUTIVE ──
      if (reportType === 'executive') {
        heading('Executive Portfolio Report')
        divider()

        subhead('Portfolio Summary')
        kv('Total Projects', String(execReport.projectCount))
        kv('Total Budget', formatCrore(execReport.portfolio.totalBudget))
        kv('Total Expenditure', formatCrore(projects.reduce((s, p) => s + p.actualExpenditure, 0)))
        kv('Predicted Cost', formatCrore(execReport.portfolio.predictedTotalCost))
        kv('Expected Overrun', formatCrore(execReport.portfolio.expectedOverrun))
        kv('High-Risk Projects', String(execReport.portfolio.highRiskCount))
        kv('Avg Schedule Delay', `${Math.round(execReport.portfolio.avgScheduleDelayDays / 30)} months`)
        gap()

        subhead('Key Findings')
        execReport.keyFindings.forEach(f => body(`• ${f}`))
        gap()

        subhead('All Projects')
        projects.forEach(p => {
          checkPage(8)
          pdf.setFontSize(9); pdf.setFont('helvetica', 'bold'); pdf.setTextColor(30, 80, 160)
          pdf.text(`${p.id} – ${p.name.slice(0, 55)}`, 15, y); y += 5
          pdf.setFont('helvetica', 'normal'); pdf.setTextColor(80, 100, 130)
          pdf.text(`   ${p.category} | ${p.state} | Budget: ${formatCrore(p.allocatedBudget)} | Progress: ${p.completionPercentage}% | ${p.status} | Risk: ${p.risk}`, 15, y); y += 7
        })
      }

      // ── PROJECT ──
      else if (reportType === 'project' && projectReport) {
        const a = projectReport.analytics; const p = a.project
        heading('Individual Project Report')
        divider()
        subhead(p.name)
        kv('Project ID', p.id)
        kv('Category', p.category)
        kv('Location', `${p.location}, ${p.state}`)
        kv('Manager', p.projectManager || '—')
        kv('Start Date', p.startDate)
        kv('Target End', p.targetEndDate)
        kv('Predicted End', a.predictedCompletionDate)
        kv('Status', p.status)
        gap()
        subhead('Budget & Forecast')
        kv('Approved Budget', formatCrore(p.allocatedBudget))
        kv('Actual Expenditure', formatCrore(p.actualExpenditure))
        kv('Predicted Cost', formatCrore(a.predictedFinalCost))
        kv('Cost Overrun', `${a.costOverrunPct >= 0 ? '+' : ''}${a.costOverrunPct.toFixed(1)}%`)
        kv('Schedule Delay', `${Math.round(a.scheduleDelayDays / 30)} months`)
        kv('Risk Score', `${a.riskScore}/100 (${a.riskCategory})`)
        gap()
        if (projectReport.recommendations.length > 0) {
          subhead('Recommendations')
          projectReport.recommendations.forEach(r => {
            body(`[${r.priority}] ${r.issue}`)
            body(`  → ${r.action}`, 20)
            gap(2)
          })
        }
      }

      // ── RISK ──
      else if (reportType === 'risk') {
        heading('Risk Analysis Report')
        divider()
        subhead('Risk Score Rankings')
        const sorted = [...analytics].sort((a, b) => b.riskScore - a.riskScore)
        sorted.forEach(a => {
          checkPage(10)
          pdf.setFontSize(9); pdf.setFont('helvetica', 'bold')
          const c = a.riskCategory === 'High' ? [200, 50, 50] : a.riskCategory === 'Medium' ? [180, 120, 0] : [30, 150, 100]
          pdf.setTextColor(c[0], c[1], c[2])
          pdf.text(`${a.riskScore}/100 [${a.riskCategory}]`, 15, y)
          pdf.setTextColor(30, 60, 100); pdf.setFont('helvetica', 'normal')
          pdf.text(a.project.name.slice(0, 55), 55, y); y += 5
          pdf.setTextColor(100, 120, 150)
          pdf.text(`   ${a.project.category} | Overrun: ${a.costOverrunPct >= 0 ? '+' : ''}${a.costOverrunPct.toFixed(1)}% | Delay: ${Math.round(a.scheduleDelayDays / 30)}m`, 15, y); y += 7
        })
        gap()
        subhead('Open High/Critical Recommendations')
        recommendations.filter(r => r.status === 'Open' && (r.priority === 'Critical' || r.priority === 'High'))
          .forEach(r => { body(`[${r.priority}] ${r.issue} — ${r.projectName}`); body(`  → ${r.action}`, 20); gap(2) })
      }

      // ── SIMULATION ──
      else if (reportType === 'simulation' && simReport) {
        const s = simReport.scenario
        heading('Simulation Scenario Report')
        divider()
        kv('Scenario Name', s.name)
        kv('Project', s.projectName)
        kv('Created', new Date(s.createdAt).toLocaleDateString('en-IN'))
        if (s.description) body(s.description)
        gap()
        subhead('Simulation Inputs')
        kv('Material Price Change', `${s.inputs.materialPriceChangePct >= 0 ? '+' : ''}${s.inputs.materialPriceChangePct}%`)
        kv('Labour Cost Change', `${s.inputs.labourCostChangePct >= 0 ? '+' : ''}${s.inputs.labourCostChangePct}%`)
        kv('Workforce Availability', `${s.inputs.workforceAvailabilityPct}%`)
        kv('Weather Delay', `${s.inputs.weatherDelayDays} days`)
        kv('Budget Adjustment', `${s.inputs.budgetChangePct >= 0 ? '+' : ''}${s.inputs.budgetChangePct}%`)
        gap()
        subhead('Forecast Comparison')
        kv('Original Predicted Cost', formatCrore(s.result.originalPredictedCost))
        kv('Simulated Final Cost', formatCrore(s.result.simulatedFinalCost))
        kv('Simulated Overrun', `${s.result.simulatedCostOverrunPct >= 0 ? '+' : ''}${s.result.simulatedCostOverrunPct.toFixed(1)}%`)
        kv('Total Schedule Delay', `${Math.round(s.result.simulatedTotalDelayDays / 30)} months`)
        kv('Original Risk Score', `${s.result.originalRiskScore}/100`)
        kv('Simulated Risk Score', `${s.result.simulatedRiskScore}/100`)
        kv('Predicted Completion', s.result.simulatedCompletionDate)
        gap()
        if (s.result.impacts.length > 0) {
          subhead('Impact Summary')
          s.result.impacts.forEach(i => body(`• ${i.factor}: ${i.description}`))
        }
      }

      // ── Footer on all pages ──
      const pageCount = (pdf as unknown as { internal: { getNumberOfPages: () => number } }).internal.getNumberOfPages()
      for (let i = 1; i <= pageCount; i++) {
        pdf.setPage(i)
        pdf.setFontSize(7); pdf.setTextColor(150, 160, 180)
        pdf.text('PAIMANA – Predictive Infrastructure Intelligence | DEMO MODE', 15, 290)
        pdf.text(`Page ${i} of ${pageCount}`, W - 30, 290)
      }

      pdf.save(`PAIMANA_${reportType}_Report_${Date.now()}.pdf`)
    } catch (err) {
      console.error('PDF error:', err)
    } finally {
      setGenerating(false)
    }
  }

  function handlePrint() { window.print() }

  const riskColor = (cat: string) =>
    cat === 'High' ? 'text-red-400' : cat === 'Medium' ? 'text-amber-400' : 'text-emerald-400'

  const riskBg = (score: number) =>
    score > 60 ? 'bg-red-500/15 text-red-400' : score > 30 ? 'bg-amber-500/15 text-amber-400' : 'bg-emerald-500/15 text-emerald-400'

  return (
    <div className="p-5 lg:p-7">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-white text-xl font-bold">Reports & Analytics</h1>
          <p className="text-slate-400 text-sm mt-0.5">Generate, preview and export professional infrastructure portfolio reports</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={() => exportProjectsCSV(projects)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800/60 border border-slate-700/60 rounded-lg text-xs text-slate-300 hover:border-blue-500/50 transition-all">
            <Download className="w-3.5 h-3.5" /> Export Projects CSV
          </button>
          <button onClick={() => exportAnalyticsCSV(analytics)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800/60 border border-slate-700/60 rounded-lg text-xs text-slate-300 hover:border-blue-500/50 transition-all">
            <Download className="w-3.5 h-3.5" /> Export Analytics CSV
          </button>
          <button onClick={handlePrint}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800/60 border border-slate-700/60 rounded-lg text-xs text-slate-300 hover:border-blue-500/50 transition-all">
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
          <button onClick={handlePDF} disabled={generating}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 rounded-lg text-xs text-white font-semibold transition-all">
            {generating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
            {generating ? 'Generating…' : 'Download PDF'}
          </button>
        </div>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3 mb-6">
        {[
          { icon: Layers, label: 'Projects', value: String(projects.length), accent: 'bg-blue-600/20 text-blue-400' },
          { icon: IndianRupee, label: 'Approved Budget', value: formatCrore(summary.totalBudget), accent: 'bg-indigo-600/20 text-indigo-400' },
          { icon: BarChart2, label: 'Actual Expenditure', value: formatCrore(projects.reduce((s, p) => s + p.actualExpenditure, 0)), accent: 'bg-cyan-600/20 text-cyan-400' },
          { icon: BarChart2, label: 'Predicted Cost', value: formatCrore(summary.predictedTotalCost), accent: summary.expectedOverrun > 0 ? 'bg-red-600/20 text-red-400' : 'bg-emerald-600/20 text-emerald-400' },
          { icon: AlertTriangle, label: 'Cost Overrun', value: formatCrore(summary.expectedOverrun), accent: 'bg-red-600/20 text-red-400' },
          { icon: CheckCircle2, label: 'Avg Progress', value: `${Math.round(projects.reduce((s, p) => s + p.completionPercentage, 0) / Math.max(projects.length, 1))}%`, accent: 'bg-emerald-600/20 text-emerald-400' },
          { icon: AlertTriangle, label: 'High Risk', value: String(summary.highRiskCount), accent: 'bg-red-600/20 text-red-400' },
          { icon: Clock, label: 'Avg Delay', value: `${Math.round(summary.avgScheduleDelayDays / 30)}m`, accent: 'bg-amber-600/20 text-amber-400' },
        ].map((k) => (
          <div key={k.label} className="bg-[#0d1829] border border-slate-700/50 rounded-xl p-3">
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center mb-2 ${k.accent}`}>
              <k.icon className="w-3.5 h-3.5" />
            </div>
            <div className="text-white font-bold text-base leading-tight">{k.value}</div>
            <div className="text-slate-500 text-[10px] mt-0.5">{k.label}</div>
          </div>
        ))}
      </div>

      {/* Report type selector */}
      <div className="flex flex-wrap gap-2 mb-6">
        {([
          { key: 'executive', label: 'Executive Portfolio' },
          { key: 'project', label: 'Individual Project' },
          { key: 'risk', label: 'Risk Analysis' },
          { key: 'simulation', label: 'Simulation Report' },
        ] as { key: ReportType; label: string }[]).map(({ key, label }) => (
          <button key={key} onClick={() => setReportType(key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${reportType === key ? 'bg-blue-600 text-white' : 'bg-slate-800/60 border border-slate-700/60 text-slate-400 hover:text-slate-200'}`}>
            {label}
          </button>
        ))}
        {reportType === 'project' && (
          <select value={selectedProjectId} onChange={(e) => setSelectedProjectId(e.target.value)}
            className="bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-300 px-3 py-2 focus:outline-none focus:border-blue-500 max-w-xs">
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        )}
        {reportType === 'simulation' && (
          <select value={selectedScenarioId} onChange={(e) => setSelectedScenarioId(e.target.value)}
            className="bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-300 px-3 py-2 focus:outline-none focus:border-blue-500 max-w-xs">
            {scenarios.length === 0
              ? <option value="">No scenarios saved</option>
              : scenarios.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}
      </div>

      {/* ── Printable report area ── */}
      <div className="space-y-0 print:bg-white print:text-black">

        {/* Report header */}
        <div className="bg-[#0d1829] border border-slate-700/50 rounded-xl p-6 mb-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center">
                <BarChart2 className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="text-white font-bold text-lg tracking-wide">PAIMANA</div>
                <div className="text-blue-400 text-xs">Predictive Infrastructure Intelligence</div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-white font-semibold text-sm">
                {reportType === 'executive' && 'Executive Portfolio Report'}
                {reportType === 'project' && 'Individual Project Report'}
                {reportType === 'risk' && 'Risk Analysis Report'}
                {reportType === 'simulation' && 'Simulation Scenario Report'}
              </div>
              <div className="text-slate-400 text-xs mt-0.5">Generated: {execReport.generatedAt}</div>
            </div>
          </div>
        </div>

        {/* ── EXECUTIVE REPORT ── */}
        {reportType === 'executive' && (
          <>
            {/* Key Findings */}
            <div className={SECTION}>
              <h2 className="text-white font-semibold text-sm mb-3 flex items-center gap-2"><span className="w-1 h-4 bg-blue-500 rounded-full" />Key Findings</h2>
              <ul className="space-y-1.5">
                {execReport.keyFindings.map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                    <span className="text-blue-400 mt-0.5 shrink-0">•</span>{f}
                  </li>
                ))}
              </ul>
            </div>

            {/* Portfolio summary table */}
            <div className={SECTION}>
              <h2 className="text-white font-semibold text-sm mb-3 flex items-center gap-2"><span className="w-1 h-4 bg-blue-500 rounded-full" />Portfolio Summary</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { l: 'Total Projects', v: String(execReport.projectCount) },
                  { l: 'Total Budget', v: formatCrore(execReport.portfolio.totalBudget) },
                  { l: 'Predicted Cost', v: formatCrore(execReport.portfolio.predictedTotalCost) },
                  { l: 'Expected Overrun', v: formatCrore(execReport.portfolio.expectedOverrun) },
                  { l: 'High-Risk Projects', v: String(execReport.portfolio.highRiskCount) },
                  { l: 'Avg Schedule Delay', v: `${Math.round(execReport.portfolio.avgScheduleDelayDays / 30)} months` },
                ].map(({ l, v }) => (
                  <div key={l} className="bg-slate-800/40 rounded-lg p-3">
                    <div className="text-slate-500 text-xs">{l}</div>
                    <div className="text-white font-bold mt-0.5">{v}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
              <div className={`${SECTION} !mb-0`}>
                <h2 className="text-white font-semibold text-sm mb-3 flex items-center gap-2"><span className="w-1 h-4 bg-blue-500 rounded-full" />Category Budget Distribution</h2>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={execReport.categoryBreakdown} barSize={28}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" vertical={false} />
                    <XAxis dataKey="category" tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}K`} />
                    <Tooltip contentStyle={{ background: '#0d1829', border: '1px solid #334155', borderRadius: 8, fontSize: 11 }} formatter={(v) => [formatCrore(Number(v)), "Budget"]} />
                    <Bar dataKey="budget" radius={[4, 4, 0, 0]}>
                      {execReport.categoryBreakdown.map((_, i) => <Cell key={i} fill={['#3b82f6', '#6366f1', '#06b6d4', '#10b981', '#f59e0b'][i % 5]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className={`${SECTION} !mb-0`}>
                <h2 className="text-white font-semibold text-sm mb-3 flex items-center gap-2"><span className="w-1 h-4 bg-blue-500 rounded-full" />Risk Distribution</h2>
                <div className="flex items-center gap-4">
                  <ResponsiveContainer width="55%" height={200}>
                    <PieChart>
                      <Pie data={execReport.riskBreakdown} cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={3} dataKey="count">
                        {execReport.riskBreakdown.map((r, i) => (
                          <Cell key={i} fill={r.category === 'High' ? '#ef4444' : r.category === 'Medium' ? '#f59e0b' : '#10b981'} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v, n) => [`${v} projects`, n]} contentStyle={{ background: '#0d1829', border: '1px solid #334155', borderRadius: 8, fontSize: 11 }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-2 flex-1">
                    {execReport.riskBreakdown.map((r) => (
                      <div key={r.category} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-sm" style={{ background: r.category === 'High' ? '#ef4444' : r.category === 'Medium' ? '#f59e0b' : '#10b981' }} />
                          <span className="text-slate-300 text-xs">{r.category}</span>
                        </div>
                        <span className="text-white font-semibold text-xs">{r.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Top overrun table */}
            <div className={SECTION}>
              <h2 className="text-white font-semibold text-sm mb-3 flex items-center gap-2"><span className="w-1 h-4 bg-blue-500 rounded-full" />Top Projects by Predicted Cost Overrun</h2>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead><tr className="border-b border-slate-700/50">{['Project', 'Category', 'Budget', 'Predicted Cost', 'Overrun %', 'Risk'].map(h => <th key={h} className={TH}>{h}</th>)}</tr></thead>
                  <tbody>
                    {execReport.topOverrunProjects.map((a) => (
                      <tr key={a.project.id}>
                        <td className={TD}><div className="font-medium text-slate-200 max-w-[200px] truncate">{a.project.name}</div><div className="text-slate-500 text-xs">{a.project.id}</div></td>
                        <td className={TD}>{a.project.category}</td>
                        <td className={TDR}>{formatCrore(a.project.allocatedBudget)}</td>
                        <td className={TDR}><span className={a.costOverrun > 0 ? 'text-red-400' : 'text-emerald-400'}>{formatCrore(a.predictedFinalCost)}</span></td>
                        <td className={TDR}><span className={a.costOverrun > 0 ? 'text-red-400' : 'text-emerald-400'}>{a.costOverrunPct >= 0 ? '+' : ''}{a.costOverrunPct.toFixed(1)}%</span></td>
                        <td className={TD}><Badge text={a.riskCategory} color={riskBg(a.riskScore)} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Full project table */}
            <div className={SECTION}>
              <h2 className="text-white font-semibold text-sm mb-3 flex items-center gap-2"><span className="w-1 h-4 bg-blue-500 rounded-full" />All Projects</h2>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead><tr className="border-b border-slate-700/50">{['ID', 'Name', 'Category', 'Budget', 'Spent', 'Progress', 'Status', 'Risk'].map(h => <th key={h} className={TH}>{h}</th>)}</tr></thead>
                  <tbody>
                    {projects.map((p) => (
                      <tr key={p.id}>
                        <td className={`${TD} font-mono text-slate-500 text-xs`}>{p.id}</td>
                        <td className={TD}><div className="max-w-[180px] truncate text-slate-200">{p.name}</div></td>
                        <td className={TD}>{p.category}</td>
                        <td className={TDR}>{formatCrore(p.allocatedBudget)}</td>
                        <td className={TDR}><span className={p.actualExpenditure > p.allocatedBudget ? 'text-red-400' : ''}>{formatCrore(p.actualExpenditure)}</span></td>
                        <td className={TD}>
                          <div className="flex items-center gap-2">
                            <div className="w-16 bg-slate-700/50 rounded-full h-1.5">
                              <div className="h-1.5 rounded-full" style={{ width: `${p.completionPercentage}%`, background: p.completionPercentage >= 80 ? '#10b981' : p.completionPercentage >= 50 ? '#3b82f6' : '#f59e0b' }} />
                            </div>
                            <span className="text-xs">{p.completionPercentage}%</span>
                          </div>
                        </td>
                        <td className={TD}><Badge text={p.status} color={p.status === 'On Track' ? 'bg-emerald-500/15 text-emerald-400' : p.status === 'Delayed' ? 'bg-red-500/15 text-red-400' : 'bg-amber-500/15 text-amber-400'} /></td>
                        <td className={TD}><span className={`text-xs font-medium ${riskColor(p.risk)}`}>{p.risk}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* ── INDIVIDUAL PROJECT REPORT ── */}
        {reportType === 'project' && projectReport && (
          <>
            <div className={SECTION}>
              <h2 className="text-white font-semibold text-sm mb-4 flex items-center gap-2"><span className="w-1 h-4 bg-blue-500 rounded-full" />Project Overview</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { l: 'Project ID', v: projectReport.analytics.project.id },
                  { l: 'Category', v: projectReport.analytics.project.category },
                  { l: 'Location', v: projectReport.analytics.project.location },
                  { l: 'Manager', v: projectReport.analytics.project.projectManager || '—' },
                  { l: 'Start Date', v: projectReport.analytics.project.startDate },
                  { l: 'Target End', v: projectReport.analytics.project.targetEndDate },
                  { l: 'Pred. End', v: projectReport.analytics.predictedCompletionDate },
                  { l: 'Status', v: projectReport.analytics.project.status },
                ].map(({ l, v }) => (
                  <div key={l} className="bg-slate-800/40 rounded-lg p-3">
                    <div className="text-slate-500 text-xs">{l}</div>
                    <div className="text-white font-semibold text-sm mt-0.5">{v}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className={SECTION}>
              <h2 className="text-white font-semibold text-sm mb-3 flex items-center gap-2"><span className="w-1 h-4 bg-blue-500 rounded-full" />Budget & Forecast</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { l: 'Approved Budget', v: formatCrore(projectReport.analytics.project.allocatedBudget), c: '' },
                  { l: 'Actual Expenditure', v: formatCrore(projectReport.analytics.project.actualExpenditure), c: projectReport.analytics.project.actualExpenditure > projectReport.analytics.project.allocatedBudget ? 'text-red-400' : '' },
                  { l: 'Predicted Final', v: formatCrore(projectReport.analytics.predictedFinalCost), c: projectReport.analytics.costOverrun > 0 ? 'text-red-400' : 'text-emerald-400' },
                  { l: 'Cost Overrun', v: `${projectReport.analytics.costOverrunPct >= 0 ? '+' : ''}${projectReport.analytics.costOverrunPct.toFixed(1)}%`, c: projectReport.analytics.costOverrun > 0 ? 'text-red-400' : 'text-emerald-400' },
                  { l: 'Planned Progress', v: `${projectReport.analytics.project.plannedCompletion}%`, c: '' },
                  { l: 'Actual Progress', v: `${projectReport.analytics.project.completionPercentage}%`, c: '' },
                  { l: 'Schedule Delay', v: `${Math.round(projectReport.analytics.scheduleDelayDays / 30)} months`, c: projectReport.analytics.scheduleDelayDays > 0 ? 'text-amber-400' : '' },
                  { l: 'Risk Score', v: `${projectReport.analytics.riskScore}/100`, c: riskColor(projectReport.analytics.riskCategory) },
                ].map(({ l, v, c }) => (
                  <div key={l} className="bg-slate-800/40 rounded-lg p-3">
                    <div className="text-slate-500 text-xs">{l}</div>
                    <div className={`font-bold text-lg mt-0.5 ${c || 'text-white'}`}>{v}</div>
                  </div>
                ))}
              </div>
            </div>
            {projectReport.recommendations.length > 0 && (
              <div className={SECTION}>
                <h2 className="text-white font-semibold text-sm mb-3 flex items-center gap-2"><span className="w-1 h-4 bg-blue-500 rounded-full" />Recommendations</h2>
                <div className="space-y-2">
                  {projectReport.recommendations.map((r) => (
                    <div key={r.id} className="bg-slate-800/40 border border-slate-700/40 rounded-lg p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge text={r.priority} color={r.priority === 'Critical' ? 'bg-purple-500/20 text-purple-300' : r.priority === 'High' ? 'bg-red-500/20 text-red-400' : r.priority === 'Medium' ? 'bg-amber-500/20 text-amber-400' : 'bg-blue-500/20 text-blue-400'} />
                        <span className="text-slate-200 text-sm font-medium">{r.issue}</span>
                      </div>
                      <div className="text-slate-400 text-xs">{r.action}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* ── RISK ANALYSIS REPORT ── */}
        {reportType === 'risk' && (
          <>
            <div className={SECTION}>
              <h2 className="text-white font-semibold text-sm mb-3 flex items-center gap-2"><span className="w-1 h-4 bg-blue-500 rounded-full" />Risk Score Rankings</h2>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead><tr className="border-b border-slate-700/50">{['Project', 'Category', 'Actual%', 'Pred. Cost', 'Overrun%', 'Delay', 'Risk Score', 'Category'].map(h => <th key={h} className={TH}>{h}</th>)}</tr></thead>
                  <tbody>
                    {[...analytics].sort((a, b) => b.riskScore - a.riskScore).map((a) => (
                      <tr key={a.project.id}>
                        <td className={TD}><div className="max-w-[180px] truncate text-slate-200">{a.project.name}</div></td>
                        <td className={TD}>{a.project.category}</td>
                        <td className={TD}>{a.project.completionPercentage}%</td>
                        <td className={TDR}>{formatCrore(a.predictedFinalCost)}</td>
                        <td className={TDR}><span className={a.costOverrun > 0 ? 'text-red-400' : 'text-emerald-400'}>{a.costOverrunPct >= 0 ? '+' : ''}{a.costOverrunPct.toFixed(1)}%</span></td>
                        <td className={TD}>{Math.round(a.scheduleDelayDays / 30)}m</td>
                        <td className={TD}><span className={`font-bold ${riskColor(a.riskCategory)}`}>{a.riskScore}</span></td>
                        <td className={TD}><Badge text={a.riskCategory} color={riskBg(a.riskScore)} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className={SECTION}>
              <h2 className="text-white font-semibold text-sm mb-3 flex items-center gap-2"><span className="w-1 h-4 bg-blue-500 rounded-full" />Risk Score Chart</h2>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={[...analytics].sort((a, b) => b.riskScore - a.riskScore).map(a => ({ name: a.project.name.slice(0, 20) + '…', score: a.riskScore, fill: a.riskScore > 60 ? '#ef4444' : a.riskScore > 30 ? '#f59e0b' : '#10b981' }))} barSize={22}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} tickLine={false} interval={0} angle={-30} textAnchor="end" height={60} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: '#0d1829', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }} formatter={(v) => [`${v}/100`, 'Risk Score']} />
                  <Bar dataKey="score" radius={[4, 4, 0, 0]}>{[...analytics].sort((a, b) => b.riskScore - a.riskScore).map((_, i) => <Cell key={i} fill={analytics.sort((a, b) => b.riskScore - a.riskScore)[i]?.riskScore > 60 ? '#ef4444' : analytics[i]?.riskScore > 30 ? '#f59e0b' : '#10b981'} />)}</Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className={SECTION}>
              <h2 className="text-white font-semibold text-sm mb-3 flex items-center gap-2"><span className="w-1 h-4 bg-blue-500 rounded-full" />Open Recommendations</h2>
              <div className="space-y-2">
                {recommendations.filter(r => r.status === 'Open' && (r.priority === 'Critical' || r.priority === 'High')).slice(0, 8).map((r) => (
                  <div key={r.id} className="flex items-start gap-3 bg-slate-800/40 rounded-lg p-3">
                    <Badge text={r.priority} color={r.priority === 'Critical' ? 'bg-purple-500/20 text-purple-300' : 'bg-red-500/20 text-red-400'} />
                    <div className="flex-1 min-w-0">
                      <div className="text-slate-200 text-sm font-medium">{r.issue}</div>
                      <div className="text-slate-500 text-xs mt-0.5 truncate">{r.projectName}</div>
                    </div>
                    <span className="text-slate-500 text-xs shrink-0">{r.timeline}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ── SIMULATION REPORT ── */}
        {reportType === 'simulation' && (
          <>
            {!simReport ? (
              <div className="text-center py-16 text-slate-500">
                <FileText className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p>No saved scenarios yet. Run a simulation and save a scenario first.</p>
              </div>
            ) : (
              <>
                <div className={SECTION}>
                  <h2 className="text-white font-semibold text-sm mb-4 flex items-center gap-2"><span className="w-1 h-4 bg-blue-500 rounded-full" />Scenario Details</h2>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {[
                      { l: 'Scenario Name', v: simReport.scenario.name },
                      { l: 'Project', v: simReport.scenario.projectName },
                      { l: 'Created', v: new Date(simReport.scenario.createdAt).toLocaleDateString('en-IN') },
                    ].map(({ l, v }) => (
                      <div key={l} className="bg-slate-800/40 rounded-lg p-3">
                        <div className="text-slate-500 text-xs">{l}</div>
                        <div className="text-white font-semibold text-sm mt-0.5">{v}</div>
                      </div>
                    ))}
                  </div>
                  {simReport.scenario.description && (
                    <p className="text-slate-400 text-sm mt-3">{simReport.scenario.description}</p>
                  )}
                </div>
                <div className={SECTION}>
                  <h2 className="text-white font-semibold text-sm mb-3 flex items-center gap-2"><span className="w-1 h-4 bg-blue-500 rounded-full" />Simulation Inputs</h2>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {[
                      { l: 'Material Price Change', v: `${simReport.scenario.inputs.materialPriceChangePct >= 0 ? '+' : ''}${simReport.scenario.inputs.materialPriceChangePct}%` },
                      { l: 'Labour Cost Change', v: `${simReport.scenario.inputs.labourCostChangePct >= 0 ? '+' : ''}${simReport.scenario.inputs.labourCostChangePct}%` },
                      { l: 'Workforce Availability', v: `${simReport.scenario.inputs.workforceAvailabilityPct}%` },
                      { l: 'Weather Delay', v: `${simReport.scenario.inputs.weatherDelayDays} days` },
                      { l: 'Budget Adjustment', v: `${simReport.scenario.inputs.budgetChangePct >= 0 ? '+' : ''}${simReport.scenario.inputs.budgetChangePct}%` },
                      { l: 'Progress Adjustment', v: `${simReport.scenario.inputs.progressAdjustmentPct >= 0 ? '+' : ''}${simReport.scenario.inputs.progressAdjustmentPct}%` },
                    ].map(({ l, v }) => (
                      <div key={l} className="bg-slate-800/40 rounded-lg p-3">
                        <div className="text-slate-500 text-xs">{l}</div>
                        <div className="text-white font-bold mt-0.5">{v}</div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className={SECTION}>
                  <h2 className="text-white font-semibold text-sm mb-3 flex items-center gap-2"><span className="w-1 h-4 bg-blue-500 rounded-full" />Original vs Simulated Forecast</h2>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {[
                      { l: 'Original Predicted Cost', v: formatCrore(simReport.scenario.result.originalPredictedCost), c: '' },
                      { l: 'Simulated Final Cost', v: formatCrore(simReport.scenario.result.simulatedFinalCost), c: simReport.scenario.result.simulatedFinalCost > simReport.scenario.result.originalPredictedCost ? 'text-red-400' : 'text-emerald-400' },
                      { l: 'Simulated Overrun', v: `${simReport.scenario.result.simulatedCostOverrunPct >= 0 ? '+' : ''}${simReport.scenario.result.simulatedCostOverrunPct.toFixed(1)}%`, c: simReport.scenario.result.simulatedCostOverrun > 0 ? 'text-red-400' : 'text-emerald-400' },
                      { l: 'Total Schedule Delay', v: `${Math.round(simReport.scenario.result.simulatedTotalDelayDays / 30)} months`, c: simReport.scenario.result.simulatedTotalDelayDays > 0 ? 'text-amber-400' : '' },
                      { l: 'Original Risk Score', v: `${simReport.scenario.result.originalRiskScore}/100`, c: riskColor(simReport.scenario.result.originalRiskCategory) },
                      { l: 'Simulated Risk Score', v: `${simReport.scenario.result.simulatedRiskScore}/100`, c: riskColor(simReport.scenario.result.simulatedRiskCategory) },
                      { l: 'Predicted Completion', v: simReport.scenario.result.simulatedCompletionDate, c: '' },
                      { l: 'Simulated Budget', v: formatCrore(simReport.scenario.result.simulatedBudget), c: '' },
                    ].map(({ l, v, c }) => (
                      <div key={l} className="bg-slate-800/40 rounded-lg p-3">
                        <div className="text-slate-500 text-xs">{l}</div>
                        <div className={`font-bold text-lg mt-0.5 ${c || 'text-white'}`}>{v}</div>
                      </div>
                    ))}
                  </div>
                </div>
                {simReport.scenario.result.impacts.length > 0 && (
                  <div className={SECTION}>
                    <h2 className="text-white font-semibold text-sm mb-3 flex items-center gap-2"><span className="w-1 h-4 bg-blue-500 rounded-full" />Impact Summary</h2>
                    <div className="space-y-2">
                      {simReport.scenario.result.impacts.map((imp, i) => (
                        <div key={i} className="flex items-center justify-between bg-slate-800/40 rounded-lg px-3 py-2.5">
                          <div>
                            <div className="text-slate-200 text-sm font-medium">{imp.factor}</div>
                            <div className="text-slate-500 text-xs">{imp.description}</div>
                          </div>
                          <div className="flex gap-3 shrink-0">
                            {imp.costImpact !== 0 && <span className={`text-xs font-semibold ${imp.costImpact > 0 ? 'text-red-400' : 'text-emerald-400'}`}>{imp.costImpact > 0 ? '+' : ''}{formatCrore(imp.costImpact)}</span>}
                            {imp.delayImpact > 0 && <span className="text-amber-400 text-xs font-semibold">+{Math.round(imp.delayImpact)}d</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </>
        )}

        {/* Footer */}
        <div className="bg-[#0d1829] border border-slate-700/50 rounded-xl p-4 mt-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>PAIMANA – Predictive Infrastructure Intelligence</span>
            <span>Generated: {execReport.generatedAt} · DEMO MODE</span>
          </div>
        </div>
      </div>
    </div>
  )
}
