import {
  Calendar, IndianRupee, MapPin, TrendingDown, TrendingUp, X,
} from 'lucide-react'
import {
  Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from 'recharts'
import { formatCrore } from '../../../data/projects'
import type { ProjectAnalytics } from '../../../types/analytics'
import {
  ChartTooltip, RecommendationCard, RiskFactorBars, RiskGauge, SectionTitle,
} from './shared'

function Stat({ label, value, sub, highlight }: { label: string; value: string; sub?: string; highlight?: 'red' | 'green' | 'amber' }) {
  const color = highlight === 'red' ? 'text-red-400' : highlight === 'green' ? 'text-emerald-400' : highlight === 'amber' ? 'text-amber-400' : 'text-white'
  return (
    <div className="bg-slate-800/50 border border-slate-700/40 rounded-xl p-4">
      <div className="text-slate-400 text-xs mb-1">{label}</div>
      <div className={`font-bold text-lg ${color}`}>{value}</div>
      {sub && <div className="text-slate-500 text-xs mt-0.5">{sub}</div>}
    </div>
  )
}

export default function ProjectDetailModal({ analytics, onClose }: { analytics: ProjectAnalytics; onClose: () => void }) {
  const { project: p, predictedFinalCost, costOverrun, costOverrunPct, scheduleDelayDays,
    predictedCompletionDate, progressVariance, riskScore, riskCategory, riskFactors, recommendations } = analytics

  const overBudget = costOverrun > 0
  const behindSchedule = scheduleDelayDays > 0
  const spendPct = Math.min((p.actualExpenditure / p.allocatedBudget) * 100, 150)

  const comparisonData = [
    { name: 'Budget', budget: p.allocatedBudget, predicted: predictedFinalCost },
  ]

  const progressData = [
    { name: 'Planned', value: p.plannedCompletion, fill: '#6366f1' },
    { name: 'Actual', value: p.completionPercentage, fill: '#10b981' },
  ]

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="bg-[#0d1829] border border-slate-700/60 rounded-2xl w-full max-w-3xl shadow-2xl max-h-[92vh] overflow-y-auto">

        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-slate-700/50 sticky top-0 bg-[#0d1829] z-10">
          <div className="flex-1 pr-4">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="text-slate-500 text-xs font-mono">{p.id}</span>
              <span className="text-xs bg-slate-800 border border-slate-700 text-slate-300 px-2 py-0.5 rounded">{p.category}</span>
            </div>
            <h2 className="text-white text-lg font-bold leading-snug">{p.name}</h2>
            <div className="flex items-center gap-1.5 mt-1 text-slate-400 text-sm">
              <MapPin className="w-3.5 h-3.5" />{p.location}
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700/60 transition-all shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-7">

          {/* Risk gauge + score */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-slate-800/40 border border-slate-700/40 rounded-xl p-4 flex flex-col items-center justify-center sm:col-span-1">
              <div className="text-slate-400 text-xs mb-2">Composite Risk Score</div>
              <RiskGauge score={riskScore} />
              <div className={`text-xs mt-1 font-medium ${riskCategory === 'High' ? 'text-red-400' : riskCategory === 'Medium' ? 'text-amber-400' : 'text-emerald-400'}`}>
                {riskCategory} Risk — Score {riskScore}/100
              </div>
            </div>
            <div className="sm:col-span-2 grid grid-cols-2 gap-3">
              <Stat label="Original Budget" value={formatCrore(p.allocatedBudget)} />
              <Stat label="Actual Expenditure" value={formatCrore(p.actualExpenditure)}
                highlight={p.actualExpenditure > p.allocatedBudget ? 'red' : undefined} />
              <Stat label="Predicted Final Cost" value={formatCrore(predictedFinalCost)}
                highlight={overBudget ? 'red' : 'green'} />
              <Stat
                label="Expected Cost Overrun"
                value={`${overBudget ? '+' : ''}${formatCrore(costOverrun)}`}
                sub={`${costOverrunPct >= 0 ? '+' : ''}${costOverrunPct.toFixed(1)}% of budget`}
                highlight={overBudget ? 'red' : 'green'}
              />
            </div>
          </div>

          {/* Budget bar chart */}
          <div>
            <SectionTitle>Budget vs Predicted Final Cost</SectionTitle>
            <ResponsiveContainer width="100%" height={120}>
              <BarChart data={comparisonData} layout="vertical" barSize={20} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" horizontal={false} />
                <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false}
                  tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}K`} />
                <YAxis type="category" dataKey="name" hide />
                <Tooltip content={<ChartTooltip isCurrency />} cursor={{ fill: 'rgba(59,130,246,0.05)' }} />
                <Bar dataKey="budget" name="Budget" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                <Bar dataKey="predicted" name="Predicted" fill={overBudget ? '#ef4444' : '#10b981'} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Schedule */}
          <div>
            <SectionTitle>Schedule Analysis</SectionTitle>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
              <div className="bg-slate-800/50 border border-slate-700/40 rounded-xl p-3 flex items-start gap-2">
                <Calendar className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <div className="text-slate-400 text-xs mb-0.5">Start Date</div>
                  <div className="text-white text-sm font-semibold">{p.startDate}</div>
                </div>
              </div>
              <div className="bg-slate-800/50 border border-slate-700/40 rounded-xl p-3 flex items-start gap-2">
                <Calendar className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <div className="text-slate-400 text-xs mb-0.5">Planned End</div>
                  <div className="text-white text-sm font-semibold">{p.targetEndDate}</div>
                </div>
              </div>
              <div className={`border rounded-xl p-3 flex items-start gap-2 ${behindSchedule ? 'border-amber-500/30 bg-amber-500/5' : 'border-emerald-500/30 bg-emerald-500/5'}`}>
                <Calendar className={`w-4 h-4 mt-0.5 shrink-0 ${behindSchedule ? 'text-amber-400' : 'text-emerald-400'}`} />
                <div>
                  <div className="text-slate-400 text-xs mb-0.5">Predicted End</div>
                  <div className={`text-sm font-semibold ${behindSchedule ? 'text-amber-400' : 'text-emerald-400'}`}>
                    {predictedCompletionDate}
                  </div>
                </div>
              </div>
              <div className={`border rounded-xl p-3 ${behindSchedule ? 'border-red-500/30 bg-red-500/5' : 'border-emerald-500/30 bg-emerald-500/5'}`}>
                <div className="text-slate-400 text-xs mb-0.5">Schedule Delay</div>
                <div className={`text-sm font-bold flex items-center gap-1 ${behindSchedule ? 'text-red-400' : 'text-emerald-400'}`}>
                  {behindSchedule ? <TrendingDown className="w-4 h-4" /> : <TrendingUp className="w-4 h-4" />}
                  {behindSchedule ? `+${Math.round(scheduleDelayDays / 30)} months` : 'On schedule'}
                </div>
              </div>
            </div>

            {/* Progress comparison bars */}
            <div className="bg-slate-800/40 rounded-xl p-4">
              <ResponsiveContainer width="100%" height={90}>
                <BarChart data={progressData} layout="vertical" barSize={16} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}%`} />
                  <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} width={50} />
                  <Tooltip formatter={(v) => [`${v}%`]} contentStyle={{ background: '#0d1829', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }} />
                  <Bar dataKey="value" name="Progress" radius={[0, 4, 4, 0]}>
                    {progressData.map((d, i) => <Cell key={i} fill={d.fill} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              {progressVariance !== 0 && (
                <div className="text-center text-xs mt-2">
                  <span className={progressVariance < 0 ? 'text-red-400' : 'text-emerald-400'}>
                    {progressVariance >= 0 ? '▲' : '▼'} {Math.abs(progressVariance)}% {progressVariance < 0 ? 'behind' : 'ahead of'} planned progress
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Budget utilisation bar */}
          <div>
            <div className="flex justify-between text-xs text-slate-400 mb-1.5">
              <span className="flex items-center gap-1"><IndianRupee className="w-3 h-3" /> Budget Utilisation</span>
              <span>{((p.actualExpenditure / p.allocatedBudget) * 100).toFixed(1)}%</span>
            </div>
            <div className="w-full bg-slate-700/50 rounded-full h-2.5">
              <div className={`h-2.5 rounded-full ${overBudget ? 'bg-red-500' : 'bg-blue-500'}`}
                style={{ width: `${Math.min(spendPct, 100)}%` }} />
            </div>
          </div>

          {/* Risk factors */}
          <div>
            <SectionTitle>Risk Factor Breakdown</SectionTitle>
            <RiskFactorBars factors={riskFactors} />
          </div>

          {/* Recommendations */}
          <div>
            <SectionTitle>Recommendations</SectionTitle>
            <div className="space-y-3">
              {recommendations.map((r, i) => <RecommendationCard key={i} rec={r} />)}
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
