import { AlertTriangle, BarChart2, CheckCircle2, Clock, IndianRupee, Layers, TrendingUp } from 'lucide-react'
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { useNavigate } from 'react-router-dom'
import ProjectTable from '../components/ProjectTable'
import { useFilter } from '../context/FilterContext'
import { useProjects } from '../context/ProjectContext'
import {
  formatCrore, getBudgetVsExpenditureData, getCategoryData, getDelayedCount,
  getHighRiskCount, getOverallCompletion, getProgressData, getRiskDistribution,
  getTotalAllocatedBudget, getTotalExpenditure,
} from '../data/projects'

function KpiCard({
  icon: Icon, label, value, sub, accent, onClick,
}: {
  icon: React.ElementType; label: string; value: string; sub?: string; accent: string; onClick?: () => void
}) {
  return (
    <div
      onClick={onClick}
      className={`bg-[#0d1829] border border-slate-700/50 rounded-xl p-5 transition-all duration-200
        ${onClick ? 'cursor-pointer hover:border-blue-500/50 hover:bg-slate-800/60 hover:scale-[1.02]' : 'hover:border-slate-600/70'}`}
    >
      <div className="mb-4">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${accent}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
      <div className="text-2xl font-bold text-white mb-1">{value}</div>
      <div className="text-slate-400 text-sm">{label}</div>
      {sub && <div className="text-slate-500 text-xs mt-1">{sub}</div>}
      {onClick && (
        <div className="text-blue-400 text-[10px] mt-2 font-medium">Click to view →</div>
      )}
    </div>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-white font-semibold text-base mb-4 flex items-center gap-2">
      <span className="w-1 h-5 bg-blue-500 rounded-full inline-block" />
      {children}
    </h2>
  )
}

function ChartTooltip({ active, payload, label }: {
  active?: boolean; payload?: Array<{ name: string; value: number; color: string }>; label?: string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[#0d1829] border border-slate-700 rounded-lg px-3 py-2.5 shadow-xl text-xs">
      <p className="text-slate-400 mb-1.5 font-medium">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2 mb-0.5">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-slate-300">{p.name}:</span>
          <span className="text-white font-semibold">
            {p.value > 100 ? `₹${p.value.toLocaleString('en-IN')} Cr` : `${p.value}%`}
          </span>
        </div>
      ))}
    </div>
  )
}

export default function OverviewPage() {
  const { projects } = useProjects()
  const { setPreset } = useFilter()
  const navigate = useNavigate()

  const totalBudget = getTotalAllocatedBudget(projects)
  const totalExp = getTotalExpenditure(projects)

  function goProjects(preset?: Parameters<typeof setPreset>[0]) {
    if (preset) setPreset(preset)
    else setPreset({})
    navigate('/dashboard/projects')
  }

  const kpis = [
    {
      icon: Layers, label: 'Total Infrastructure Projects',
      value: String(projects.length), sub: 'Across 5 categories',
      accent: 'bg-blue-600/20 text-blue-400',
      onClick: () => goProjects(),
    },
    {
      icon: IndianRupee, label: 'Total Allocated Budget',
      value: formatCrore(totalBudget), sub: 'Portfolio FY 2024–25',
      accent: 'bg-indigo-600/20 text-indigo-400',
      onClick: () => goProjects(),
    },
    {
      icon: BarChart2, label: 'Total Expenditure',
      value: formatCrore(totalExp), sub: `${((totalExp / totalBudget) * 100).toFixed(1)}% of allocated`,
      accent: 'bg-cyan-600/20 text-cyan-400',
      onClick: () => goProjects(),
    },
    {
      icon: AlertTriangle, label: 'Projects at High Risk',
      value: String(getHighRiskCount(projects)), sub: 'Require immediate attention',
      accent: 'bg-red-600/20 text-red-400',
      onClick: () => goProjects({ risk: 'High' }),
    },
    {
      icon: Clock, label: 'Projects Delayed',
      value: String(getDelayedCount(projects)), sub: 'Behind schedule',
      accent: 'bg-amber-600/20 text-amber-400',
      onClick: () => goProjects({ status: 'Delayed' }),
    },
    {
      icon: CheckCircle2, label: 'Overall Completion',
      value: `${getOverallCompletion(projects)}%`, sub: 'Budget-weighted average',
      accent: 'bg-emerald-600/20 text-emerald-400',
      onClick: () => goProjects(),
    },
  ]

  const budgetData = getBudgetVsExpenditureData()
  const progressData = getProgressData(projects)
  const riskData = getRiskDistribution(projects)
  const categoryData = getCategoryData(projects)

  return (
    <div className="p-5 lg:p-7 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-white text-xl font-bold">Portfolio Overview</h1>
          <p className="text-slate-400 text-sm mt-0.5">Real-time snapshot of infrastructure portfolio performance</p>
        </div>
        <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-1.5">
          <TrendingUp className="w-4 h-4 text-emerald-400" />
          <span className="text-emerald-400 text-xs font-medium">Live Data</span>
        </div>
      </div>

      {/* KPI Grid — all cards clickable */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpis.map((k) => <KpiCard key={k.label} {...k} />)}
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-[#0d1829] border border-slate-700/50 rounded-xl p-5">
          <SectionTitle>Portfolio Budget Analysis</SectionTitle>
          <p className="text-slate-500 text-xs mb-4">Allocated budget vs actual expenditure (₹ Crore)</p>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={budgetData} barSize={12} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" vertical={false} />
              <XAxis dataKey="quarter" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}K`} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(59,130,246,0.05)' }} />
              <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
              <Bar dataKey="allocated" name="Allocated" fill="#3b82f6" radius={[3, 3, 0, 0]} />
              <Bar dataKey="actual" name="Actual" fill="#06b6d4" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-[#0d1829] border border-slate-700/50 rounded-xl p-5">
          <SectionTitle>Project Progress Analysis</SectionTitle>
          <p className="text-slate-500 text-xs mb-4">Planned vs actual completion (%)</p>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={progressData} layout="vertical" barSize={8} barGap={3}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" horizontal={false} />
              <XAxis type="number" domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}%`} />
              <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} tickLine={false} width={130} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(59,130,246,0.05)' }} />
              <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
              <Bar dataKey="planned" name="Planned" fill="#6366f1" radius={[0, 3, 3, 0]} />
              <Bar dataKey="actual" name="Actual" fill="#10b981" radius={[0, 3, 3, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#0d1829] border border-slate-700/50 rounded-xl p-5">
          <SectionTitle>Risk Distribution</SectionTitle>
          <p className="text-slate-500 text-xs mb-4">Projects by risk level</p>
          <div className="flex items-center gap-6">
            <ResponsiveContainer width="50%" height={200}>
              <PieChart>
                <Pie data={riskData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value">
                  {riskData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
                <Tooltip
                  formatter={(value, name) => [`${value} projects`, name]}
                  contentStyle={{ background: '#0d1829', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-3 flex-1">
              {riskData.map((r) => (
                <div key={r.name}
                  className="flex items-center justify-between cursor-pointer hover:opacity-80 transition-opacity"
                  onClick={() => goProjects({ risk: r.name as 'Low' | 'Medium' | 'High' | 'Critical' })}>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-sm" style={{ background: r.color }} />
                    <span className="text-slate-300 text-sm">{r.name}</span>
                  </div>
                  <span className="text-white font-semibold text-sm">{r.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-[#0d1829] border border-slate-700/50 rounded-xl p-5">
          <SectionTitle>Project Category Analysis</SectionTitle>
          <p className="text-slate-500 text-xs mb-4">Budget allocation by category (₹ Crore) — click bar to filter</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={categoryData} barSize={28}
              onClick={(data: Record<string, unknown>) => {
                const payload = (data as { activePayload?: { payload?: { name?: string } }[] })?.activePayload
                const cat = payload?.[0]?.payload?.name
                if (cat) goProjects({ category: cat as import('../data/projects').ProjectCategory })
              }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}K`} />
              <Tooltip
                formatter={(v) => [`₹${Number(v).toLocaleString('en-IN')} Cr`, 'Budget']}
                contentStyle={{ background: '#0d1829', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
                cursor={{ fill: 'rgba(59,130,246,0.08)', cursor: 'pointer' }}
              />
              <Bar dataKey="budget" name="Budget" radius={[4, 4, 0, 0]} style={{ cursor: 'pointer' }}>
                {categoryData.map((_, i) => (
                  <Cell key={i} fill={['#3b82f6', '#6366f1', '#06b6d4', '#10b981', '#f59e0b'][i % 5]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Project monitoring table */}
      <div>
        <SectionTitle>Project Monitoring</SectionTitle>
        <ProjectTable />
      </div>
    </div>
  )
}
