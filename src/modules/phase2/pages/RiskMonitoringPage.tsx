import { ChevronDown, ChevronUp, Eye, Filter, Search, ShieldAlert } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useProjects } from '../../../context/ProjectContext'
import type { ProjectCategory } from '../../../data/projects'
import { formatCrore } from '../../../data/projects'
import type { ProjectAnalytics } from '../../../types/analytics'
import { getAllAnalytics } from '../analytics/engine'
import ProjectDetailModal from '../components/ProjectDetailModal'
import { RiskBadge } from '../components/shared'

const CATEGORIES: (ProjectCategory | 'All')[] = [
  'All', 'Highways', 'Railways', 'Bridges', 'Airports', 'Water Infrastructure',
]
const RISK_CATS = ['All', 'Low', 'Medium', 'High'] as const
type SortKey = 'riskScore' | 'costOverrunPct' | 'scheduleDelayDays' | 'name'

export default function RiskMonitoringPage() {
  const { projects } = useProjects()
  const all = useMemo(() => getAllAnalytics(projects), [projects])

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<ProjectCategory | 'All'>('All')
  const [riskCat, setRiskCat] = useState<'All' | 'Low' | 'Medium' | 'High'>('All')
  const [sortKey, setSortKey] = useState<SortKey>('riskScore')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [selected, setSelected] = useState<ProjectAnalytics | null>(null)

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir(sortDir === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('desc') }
  }

  const filtered = useMemo(() => {
    let list = [...all]
    if (search) {
      const q = search.toLowerCase()
      list = list.filter((a) => a.project.name.toLowerCase().includes(q) || a.project.location.toLowerCase().includes(q))
    }
    if (category !== 'All') list = list.filter((a) => a.project.category === category)
    if (riskCat !== 'All') list = list.filter((a) => a.riskCategory === riskCat)
    list.sort((a, b) => {
      let av: number | string, bv: number | string
      if (sortKey === 'name') { av = a.project.name; bv = b.project.name }
      else { av = a[sortKey]; bv = b[sortKey] }
      if (typeof av === 'string' && typeof bv === 'string')
        return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av)
      return sortDir === 'asc' ? (av as number) - (bv as number) : (bv as number) - (av as number)
    })
    return list
  }, [all, search, category, riskCat, sortKey, sortDir])

  function SortIcon({ col }: { col: SortKey }) {
    if (sortKey !== col) return <ChevronDown className="w-3 h-3 text-slate-600" />
    return sortDir === 'asc' ? <ChevronUp className="w-3 h-3 text-blue-400" /> : <ChevronDown className="w-3 h-3 text-blue-400" />
  }

  const counts = { Low: 0, Medium: 0, High: 0 }
  all.forEach((a) => counts[a.riskCategory]++)

  return (
    <>
      {selected && <ProjectDetailModal analytics={selected} onClose={() => setSelected(null)} />}

      <div className="p-5 lg:p-7 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-white text-xl font-bold">Risk Monitoring</h1>
            <p className="text-slate-400 text-sm mt-0.5">Live risk scores and predictions across all infrastructure projects</p>
          </div>
          <div className="flex items-center gap-2 bg-red-600/10 border border-red-500/30 rounded-lg px-3 py-1.5 shrink-0">
            <ShieldAlert className="w-4 h-4 text-red-400" />
            <span className="text-red-400 text-xs font-medium">{counts.High} High Risk</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          {([
            { label: 'Low Risk', count: counts.Low, color: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' },
            { label: 'Medium Risk', count: counts.Medium, color: 'bg-amber-500/10  border-amber-500/30  text-amber-400' },
            { label: 'High Risk', count: counts.High, color: 'bg-red-500/10    border-red-500/30    text-red-400' },
          ] as const).map(({ label, count, color }) => (
            <div key={label} className={`border rounded-lg px-4 py-2.5 ${color}`}>
              <div className="text-xl font-bold">{count}</div>
              <div className="text-xs opacity-80">{label} Projects</div>
            </div>
          ))}
        </div>

        <div className="bg-[#0d1829] border border-slate-700/50 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-700/50 flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-48">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Search projects or locations…"
                className="w-full pl-9 pr-4 py-2 bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 transition-all" />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <select value={category} onChange={(e) => setCategory(e.target.value as ProjectCategory | 'All')}
                className="bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-300 px-3 py-2 focus:outline-none focus:border-blue-500">
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
              <select value={riskCat} onChange={(e) => setRiskCat(e.target.value as typeof riskCat)}
                className="bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-300 px-3 py-2 focus:outline-none focus:border-blue-500">
                {RISK_CATS.map((r) => <option key={r}>{r}</option>)}
              </select>
            </div>
            <span className="text-slate-500 text-xs self-center">{filtered.length} projects</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700/50 text-slate-400 text-xs uppercase tracking-wide">
                  <th className="text-left px-4 py-3 font-medium">
                    <button className="flex items-center gap-1 hover:text-slate-200" onClick={() => toggleSort('name')}>
                      Project <SortIcon col="name" />
                    </button>
                  </th>
                  <th className="text-left px-4 py-3 font-medium">Category</th>
                  <th className="text-right px-4 py-3 font-medium">Budget</th>
                  <th className="text-right px-4 py-3 font-medium">Spent</th>
                  <th className="text-right px-4 py-3 font-medium">Progress</th>
                  <th className="text-right px-4 py-3 font-medium">Predicted Cost</th>
                  <th className="text-right px-4 py-3 font-medium">
                    <button className="flex items-center gap-1 hover:text-slate-200 ml-auto" onClick={() => toggleSort('costOverrunPct')}>
                      Overrun % <SortIcon col="costOverrunPct" />
                    </button>
                  </th>
                  <th className="text-left px-4 py-3 font-medium">Predicted End</th>
                  <th className="text-right px-4 py-3 font-medium">
                    <button className="flex items-center gap-1 hover:text-slate-200 ml-auto" onClick={() => toggleSort('scheduleDelayDays')}>
                      Delay <SortIcon col="scheduleDelayDays" />
                    </button>
                  </th>
                  <th className="text-center px-4 py-3 font-medium">
                    <button className="flex items-center gap-1 hover:text-slate-200 mx-auto" onClick={() => toggleSort('riskScore')}>
                      Risk <SortIcon col="riskScore" />
                    </button>
                  </th>
                  <th className="text-center px-4 py-3 font-medium">Detail</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={11} className="text-center py-10 text-slate-500">No projects match current filters.</td></tr>
                ) : filtered.map((a) => {
                  const p = a.project
                  const overBudget = a.costOverrun > 0
                  const delayed = a.scheduleDelayDays > 0
                  return (
                    <tr key={p.id}
                      className="border-b border-slate-700/30 hover:bg-slate-800/30 transition-colors cursor-pointer group"
                      onClick={() => setSelected(a)}>
                      <td className="px-4 py-3">
                        <div className="text-blue-400 font-medium max-w-[200px] truncate group-hover:underline underline-offset-2" title={p.name}>{p.name}</div>
                        <div className="text-slate-500 text-xs">{p.id}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-slate-300 text-xs bg-slate-800 border border-slate-700 rounded px-2 py-0.5">{p.category}</span>
                      </td>
                      <td className="px-4 py-3 text-right text-slate-200 font-medium whitespace-nowrap">{formatCrore(p.allocatedBudget)}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <span className={p.actualExpenditure > p.allocatedBudget ? 'text-red-400 font-medium' : 'text-slate-200 font-medium'}>
                          {formatCrore(p.actualExpenditure)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-16 bg-slate-700/50 rounded-full h-1.5">
                            <div className="h-1.5 rounded-full" style={{
                              width: `${p.completionPercentage}%`,
                              background: p.completionPercentage >= 80 ? '#10b981' : p.completionPercentage >= 50 ? '#3b82f6' : '#f59e0b',
                            }} />
                          </div>
                          <span className="text-slate-300 text-xs w-9 text-right">{p.completionPercentage}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <span className={overBudget ? 'text-red-400 font-medium' : 'text-emerald-400 font-medium'}>
                          {formatCrore(a.predictedFinalCost)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <span className={`font-medium ${overBudget ? 'text-red-400' : 'text-emerald-400'}`}>
                          {a.costOverrunPct >= 0 ? '+' : ''}{a.costOverrunPct.toFixed(1)}%
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-400 whitespace-nowrap">{a.predictedCompletionDate}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <span className={delayed ? 'text-amber-400 font-medium text-xs' : 'text-emerald-400 text-xs'}>
                          {delayed ? `+${Math.round(a.scheduleDelayDays / 30)}m` : '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <RiskBadge category={a.riskCategory} score={a.riskScore} />
                      </td>
                      <td className="px-4 py-3 text-center" onClick={(e) => { e.stopPropagation(); setSelected(a) }}>
                        <button className="p-1.5 rounded-lg text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 transition-all">
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  )
}
