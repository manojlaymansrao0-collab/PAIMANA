import { AlertTriangle, BarChart2, Clock, IndianRupee, TrendingUp } from 'lucide-react'
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { useProjects } from '../../../context/ProjectContext'
import { formatCrore } from '../../../data/projects'
import {
  getAllAnalytics, getBudgetVsPredictedData, getDurationCompareData,
  getOverrunPctData, getPhase2RiskDistribution, getPortfolioSummary,
} from '../analytics/engine'
import { ChartTooltip, KpiCard, SectionTitle } from '../components/shared'

function MethodologyNote() {
  return (
    <div className="bg-blue-600/5 border border-blue-500/20 rounded-xl p-4 text-xs text-slate-400 leading-relaxed">
      <span className="text-blue-400 font-semibold">How predictions are calculated: </span>
      Predicted Final Cost = Actual Expenditure ÷ (Actual Progress %).{' '}
      Predicted Duration = Elapsed Days ÷ (Actual Progress %).{' '}
      Risk Score (0–100) is weighted across five factors: cost overrun (35 pts), schedule delay (25 pts),
      progress variance (20 pts), material price pressure (10 pts), resource utilisation efficiency (10 pts).{' '}
      All calculations are rule-based and fully transparent — no black-box models.
    </div>
  )
}

export default function PredictiveAnalyticsPage() {
  const { projects } = useProjects()
  const summary = getPortfolioSummary(projects)
  const all = getAllAnalytics(projects)

  const kpis = [
    {
      icon: IndianRupee, label: 'Total Portfolio Budget',
      value: formatCrore(summary.totalBudget), sub: 'Original allocation',
      accent: 'bg-blue-600/20 text-blue-400',
    },
    {
      icon: TrendingUp, label: 'Predicted Portfolio Cost',
      value: formatCrore(summary.predictedTotalCost),
      sub: `${((summary.predictedTotalCost / summary.totalBudget) * 100 - 100).toFixed(1)}% over budget`,
      accent: summary.predictedTotalCost > summary.totalBudget ? 'bg-red-600/20 text-red-400' : 'bg-emerald-600/20 text-emerald-400',
      warning: summary.predictedTotalCost > summary.totalBudget,
    },
    {
      icon: BarChart2, label: 'Expected Portfolio Overrun',
      value: formatCrore(summary.expectedOverrun),
      sub: summary.expectedOverrun > 0 ? 'Above original budget' : 'Under budget',
      accent: summary.expectedOverrun > 0 ? 'bg-red-600/20 text-red-400' : 'bg-emerald-600/20 text-emerald-400',
      warning: summary.expectedOverrun > 0,
    },
    {
      icon: Clock, label: 'Avg Schedule Delay',
      value: `${Math.round(summary.avgScheduleDelayDays / 30)} months`,
      sub: `${Math.round(summary.avgScheduleDelayDays)} days across all projects`,
      accent: 'bg-amber-600/20 text-amber-400',
    },
    {
      icon: AlertTriangle, label: 'High-Risk Projects',
      value: String(summary.highRiskCount),
      sub: `of ${all.length} total projects`,
      accent: 'bg-red-600/20 text-red-400',
      warning: summary.highRiskCount > 0,
    },
  ]

  const budgetData = getBudgetVsPredictedData(projects)
  const durationData = getDurationCompareData(projects)
  const overrunData = getOverrunPctData(projects)
  const riskDist = getPhase2RiskDistribution(projects)

  return (
    <div className="p-5 lg:p-7 space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-white text-xl font-bold">Predictive Analytics</h1>
          <p className="text-slate-400 text-sm mt-0.5">Rule-based cost and schedule forecasts for all infrastructure projects</p>
        </div>
        <div className="flex items-center gap-2 bg-blue-600/10 border border-blue-500/30 rounded-lg px-3 py-1.5 shrink-0">
          <TrendingUp className="w-4 h-4 text-blue-400" />
          <span className="text-blue-400 text-xs font-medium">Rule-Based Engine</span>
        </div>
      </div>

      <MethodologyNote />

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
        {kpis.map((k) => <KpiCard key={k.label} {...k} />)}
      </div>

      {/* Chart row 1 */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-[#0d1829] border border-slate-700/50 rounded-xl p-5">
          <SectionTitle>Original Budget vs Predicted Final Cost</SectionTitle>
          <p className="text-slate-500 text-xs mb-4">Per project (₹ Crore) — red bars indicate predicted overrun</p>
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={budgetData} layout="vertical" barSize={8} barGap={3}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" horizontal={false} />
              <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} tickLine={false}
                tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}K`} />
              <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} tickLine={false} width={120} />
              <Tooltip content={<ChartTooltip isCurrency />} cursor={{ fill: 'rgba(59,130,246,0.05)' }} />
              <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
              <Bar dataKey="budget" name="Budget" fill="#3b82f6" radius={[0, 3, 3, 0]} />
              <Bar dataKey="predicted" name="Predicted" radius={[0, 3, 3, 0]}>
                {budgetData.map((d, i) => <Cell key={i} fill={d.predicted > d.budget ? '#ef4444' : '#10b981'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-[#0d1829] border border-slate-700/50 rounded-xl p-5">
          <SectionTitle>Planned vs Predicted Project Duration</SectionTitle>
          <p className="text-slate-500 text-xs mb-4">In months — longer predicted bars signal schedule slippage</p>
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={durationData} layout="vertical" barSize={8} barGap={3}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" horizontal={false} />
              <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} tickLine={false}
                tickFormatter={(v) => `${v}m`} />
              <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} tickLine={false} width={120} />
              <Tooltip
                contentStyle={{ background: '#0d1829', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
                formatter={(v) => [`${v} months`]}
              />
              <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
              <Bar dataKey="planned" name="Planned" fill="#6366f1" radius={[0, 3, 3, 0]} />
              <Bar dataKey="predicted" name="Predicted" radius={[0, 3, 3, 0]}>
                {durationData.map((d, i) => <Cell key={i} fill={d.predicted > d.planned ? '#f59e0b' : '#10b981'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Overrun % chart */}
      <div className="bg-[#0d1829] border border-slate-700/50 rounded-xl p-5">
        <SectionTitle>Project-wise Cost Overrun Percentage</SectionTitle>
        <p className="text-slate-500 text-xs mb-4">
          Green = under/on budget · Blue = marginal (&lt;5%) · Amber = moderate (5–15%) · Red = significant (&gt;15%)
        </p>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={overrunData} barSize={28}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" vertical={false} />
            <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} tickLine={false}
              interval={0} angle={-30} textAnchor="end" height={60} />
            <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false}
              tickFormatter={(v) => `${v}%`} />
            <Tooltip
              contentStyle={{ background: '#0d1829', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
              formatter={(v) => [`${v}%`, 'Cost Overrun']}
            />
            <Bar dataKey="overrunPct" name="Overrun %" radius={[4, 4, 0, 0]}>
              {overrunData.map((d, i) => <Cell key={i} fill={d.fill} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Risk dist + top risk */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#0d1829] border border-slate-700/50 rounded-xl p-5">
          <SectionTitle>Risk Category Distribution</SectionTitle>
          <p className="text-slate-500 text-xs mb-4">Projects grouped by composite risk score</p>
          <div className="flex items-center gap-6">
            <ResponsiveContainer width="50%" height={200}>
              <PieChart>
                <Pie data={riskDist} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value">
                  {riskDist.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip
                  formatter={(v, name) => [`${v} projects`, name]}
                  contentStyle={{ background: '#0d1829', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-3 flex-1">
              {riskDist.map((r) => (
                <div key={r.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-sm" style={{ background: r.color }} />
                    <span className="text-slate-300 text-sm">{r.name} Risk</span>
                  </div>
                  <span className="text-white font-semibold text-sm">{r.value} projects</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-[#0d1829] border border-slate-700/50 rounded-xl p-5">
          <SectionTitle>Top Projects by Risk Score</SectionTitle>
          <p className="text-slate-500 text-xs mb-4">Highest composite risk — requires immediate attention</p>
          <div className="space-y-2">
            {[...all].sort((a, b) => b.riskScore - a.riskScore).slice(0, 6).map((a) => (
              <div key={a.project.id} className="flex items-center gap-3 bg-slate-800/40 rounded-lg px-3 py-2.5">
                <div className="flex-1 min-w-0">
                  <div className="text-slate-200 text-sm font-medium truncate">{a.project.name}</div>
                  <div className="text-slate-500 text-xs">{a.project.category}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className={`text-sm font-bold ${a.riskCategory === 'High' ? 'text-red-400' : a.riskCategory === 'Medium' ? 'text-amber-400' : 'text-emerald-400'}`}>
                    {a.riskScore}
                  </div>
                  <div className="text-slate-500 text-[10px]">{a.riskCategory}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
