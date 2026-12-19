import {
  Calendar, ChevronDown, ChevronUp, Eye, Filter,
  IndianRupee, MapPin, Search, TrendingDown, TrendingUp, X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useFilter } from '../context/FilterContext'
import { useProjects } from '../context/ProjectContext'
import type { Project, ProjectCategory, RiskLevel } from '../data/projects'
import { formatCrore } from '../data/projects'

const CATEGORIES: (ProjectCategory | 'All')[] = ['All', 'Highways', 'Railways', 'Bridges', 'Airports', 'Water Infrastructure']
const RISKS: (RiskLevel | 'All')[] = ['All', 'Low', 'Medium', 'High', 'Critical']

const RISK_BADGE: Record<RiskLevel, string> = {
  Low: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  Medium: 'bg-amber-500/15  text-amber-400  border-amber-500/30',
  High: 'bg-red-500/15    text-red-400    border-red-500/30',
  Critical: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
}
const RISK_BAR: Record<RiskLevel, string> = {
  Low: 'bg-emerald-500', Medium: 'bg-amber-500', High: 'bg-red-500', Critical: 'bg-purple-500',
}
const STATUS_BADGE: Record<string, string> = {
  'On Track': 'bg-emerald-500/15 text-emerald-400',
  'At Risk': 'bg-amber-500/15  text-amber-400',
  'Delayed': 'bg-red-500/15    text-red-400',
  'Completed': 'bg-blue-500/15   text-blue-400',
  'On Hold': 'bg-slate-500/15  text-slate-400',
}
type SortKey = 'name' | 'allocatedBudget' | 'actualExpenditure' | 'completionPercentage'

// ─── Detail modal ─────────────────────────────────────────────────────────────

function ProjectModal({ project, onClose }: { project: Project; onClose: () => void }) {
  const overBudget = project.actualExpenditure > project.allocatedBudget
  const variance = project.actualExpenditure - project.allocatedBudget
  const variancePct = ((Math.abs(variance) / project.allocatedBudget) * 100).toFixed(1)
  const behindSchedule = project.completionPercentage < project.plannedCompletion
  const scheduleDelta = project.plannedCompletion - project.completionPercentage
  const spendPct = Math.min((project.actualExpenditure / project.allocatedBudget) * 100, 150)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="bg-[#0d1829] border border-slate-700/60 rounded-2xl w-full max-w-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between p-6 border-b border-slate-700/50">
          <div className="flex-1 pr-4">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="text-slate-500 text-xs font-mono">{project.id}</span>
              <span className={`text-xs font-medium px-2 py-0.5 rounded border ${RISK_BADGE[project.risk]}`}>{project.risk} Risk</span>
              <span className={`text-xs font-medium px-2 py-0.5 rounded ${STATUS_BADGE[project.status] ?? ''}`}>{project.status}</span>
            </div>
            <h2 className="text-white text-lg font-bold leading-snug">{project.name}</h2>
            <div className="flex items-center gap-1.5 mt-1.5 text-slate-400 text-sm">
              <MapPin className="w-3.5 h-3.5" />{project.location} · {project.state}
            </div>
            {project.projectManager && (
              <div className="text-slate-500 text-xs mt-1">Manager: <span className="text-slate-300">{project.projectManager}</span></div>
            )}
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700/60 shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div className="bg-slate-800/50 border border-slate-700/40 rounded-xl p-4">
              <div className="text-slate-400 text-xs mb-1">Category</div>
              <div className="text-white font-semibold text-sm">{project.category}</div>
            </div>
            <div className="bg-slate-800/50 border border-slate-700/40 rounded-xl p-4 flex items-start gap-2">
              <Calendar className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <div><div className="text-slate-400 text-xs mb-1">Start Date</div><div className="text-white font-semibold text-sm">{project.startDate}</div></div>
            </div>
            <div className="bg-slate-800/50 border border-slate-700/40 rounded-xl p-4 flex items-start gap-2">
              <Calendar className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <div><div className="text-slate-400 text-xs mb-1">Target End</div><div className="text-white font-semibold text-sm">{project.targetEndDate}</div></div>
            </div>
          </div>

          <div>
            <div className="text-slate-400 text-xs uppercase tracking-wider mb-3 flex items-center gap-2">
              <IndianRupee className="w-3.5 h-3.5" /> Budget & Expenditure
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-slate-800/50 border border-slate-700/40 rounded-xl p-4">
                <div className="text-slate-400 text-xs mb-1">Allocated Budget</div>
                <div className="text-white font-bold text-xl">{formatCrore(project.allocatedBudget)}</div>
              </div>
              <div className="bg-slate-800/50 border border-slate-700/40 rounded-xl p-4">
                <div className="text-slate-400 text-xs mb-1">Actual Expenditure</div>
                <div className={`font-bold text-xl ${overBudget ? 'text-red-400' : 'text-emerald-400'}`}>{formatCrore(project.actualExpenditure)}</div>
              </div>
              <div className={`border rounded-xl p-4 ${overBudget ? 'bg-red-500/8 border-red-500/30' : 'bg-emerald-500/8 border-emerald-500/30'}`}>
                <div className="text-slate-400 text-xs mb-1">Variance</div>
                <div className={`font-bold text-xl flex items-center gap-1.5 ${overBudget ? 'text-red-400' : 'text-emerald-400'}`}>
                  {overBudget ? <TrendingDown className="w-4 h-4" /> : <TrendingUp className="w-4 h-4" />}
                  {overBudget ? '+' : '-'}{formatCrore(Math.abs(variance))}
                </div>
                <div className={`text-xs mt-0.5 ${overBudget ? 'text-red-400/70' : 'text-emerald-400/70'}`}>
                  {variancePct}% {overBudget ? 'over budget' : 'under budget'}
                </div>
              </div>
            </div>
            <div className="mt-4">
              <div className="flex justify-between text-xs text-slate-400 mb-1.5">
                <span>Budget utilisation</span>
                <span>{((project.actualExpenditure / project.allocatedBudget) * 100).toFixed(1)}%</span>
              </div>
              <div className="w-full bg-slate-700/50 rounded-full h-2">
                <div className={`h-2 rounded-full ${overBudget ? 'bg-red-500' : 'bg-blue-500'}`}
                  style={{ width: `${Math.min(spendPct, 100)}%` }} />
              </div>
            </div>
          </div>

          <div>
            <div className="text-slate-400 text-xs uppercase tracking-wider mb-3">Schedule Progress</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
              <div className="bg-slate-800/50 border border-slate-700/40 rounded-xl p-4">
                <div className="text-slate-400 text-xs mb-1">Planned</div>
                <div className="text-white font-bold text-xl">{project.plannedCompletion}%</div>
              </div>
              <div className="bg-slate-800/50 border border-slate-700/40 rounded-xl p-4">
                <div className="text-slate-400 text-xs mb-1">Actual</div>
                <div className="text-white font-bold text-xl">{project.completionPercentage}%</div>
              </div>
              <div className={`border rounded-xl p-4 col-span-2 ${behindSchedule ? 'bg-amber-500/8 border-amber-500/30' : 'bg-emerald-500/8 border-emerald-500/30'}`}>
                <div className="text-slate-400 text-xs mb-1">Schedule Delta</div>
                <div className={`font-bold text-xl ${behindSchedule ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {behindSchedule ? `-${scheduleDelta}%` : `+${Math.abs(scheduleDelta)}%`}
                </div>
                <div className={`text-xs mt-0.5 ${behindSchedule ? 'text-amber-400/70' : 'text-emerald-400/70'}`}>
                  {behindSchedule ? 'behind schedule' : 'ahead of schedule'}
                </div>
              </div>
            </div>
            <div className="relative w-full bg-slate-700/50 rounded-full h-3">
              <div className="absolute top-0 bottom-0 w-0.5 bg-white/40 rounded-full z-10"
                style={{ left: `${project.plannedCompletion}%` }} />
              <div className="h-3 rounded-full" style={{
                width: `${project.completionPercentage}%`,
                background: project.completionPercentage >= 80 ? '#10b981' : project.completionPercentage >= 50 ? '#3b82f6' : '#f59e0b',
              }} />
            </div>
            <div className="flex justify-between text-[10px] text-slate-500 mt-1">
              <span>0%</span>
              <span>▲ Planned ({project.plannedCompletion}%)</span>
              <span>100%</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm font-medium ${RISK_BADGE[project.risk]}`}>
              <span className={`w-2 h-2 rounded-full ${RISK_BAR[project.risk]}`} />
              {project.risk} Risk
            </div>
            <div className={`px-3 py-1.5 rounded-lg text-sm font-medium ${STATUS_BADGE[project.status] ?? ''}`}>
              {project.status}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Main table ───────────────────────────────────────────────────────────────

export default function ProjectTable() {
  const { projects } = useProjects()
  const { filter, setSearch: setGlobalSearch } = useFilter()

  const [localCategory, setLocalCategory] = useState<ProjectCategory | 'All'>('All')
  const [localRisk, setLocalRisk] = useState<RiskLevel | 'All'>('All')
  const [localState, setLocalState] = useState('All')
  const [sortKey, setSortKey] = useState<SortKey>('allocatedBudget')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [selected, setSelected] = useState<Project | null>(null)

  const effectiveSearch = filter.search
  const effectiveCategory = filter.category !== 'All' ? filter.category : localCategory
  const effectiveRisk = filter.risk !== 'All' ? filter.risk : localRisk
  const effectiveStatus = filter.status !== 'All' ? filter.status : 'All'
  const effectiveState = filter.state !== 'All' ? filter.state : localState

  const allStates = useMemo(() => ['All', ...[...new Set(projects.map((p) => p.state))].sort()], [projects])

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir(sortDir === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('desc') }
  }

  const filtered = useMemo(() => {
    let list = [...projects]
    if (effectiveSearch) {
      const q = effectiveSearch.toLowerCase()
      list = list.filter((p) =>
        p.name.toLowerCase().includes(q) || p.location.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) || p.state.toLowerCase().includes(q),
      )
    }
    if (effectiveCategory !== 'All') list = list.filter((p) => p.category === effectiveCategory)
    if (effectiveRisk !== 'All') list = list.filter((p) => p.risk === effectiveRisk)
    if (effectiveStatus !== 'All') list = list.filter((p) => p.status === effectiveStatus)
    if (effectiveState !== 'All') list = list.filter((p) => p.state === effectiveState)
    list.sort((a, b) => {
      const av = a[sortKey], bv = b[sortKey]
      if (typeof av === 'string' && typeof bv === 'string')
        return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av)
      return sortDir === 'asc' ? (av as number) - (bv as number) : (bv as number) - (av as number)
    })
    return list
  }, [projects, effectiveSearch, effectiveCategory, effectiveRisk, effectiveStatus, effectiveState, sortKey, sortDir])

  function SortIcon({ col }: { col: SortKey }) {
    if (sortKey !== col) return <ChevronDown className="w-3 h-3 text-slate-600" />
    return sortDir === 'asc' ? <ChevronUp className="w-3 h-3 text-blue-400" /> : <ChevronDown className="w-3 h-3 text-blue-400" />
  }

  const activeFilters = [
    filter.search && `"${filter.search}"`,
    filter.status !== 'All' && `Status: ${filter.status}`,
    filter.risk !== 'All' && `Risk: ${filter.risk}`,
    filter.category !== 'All' && `Category: ${filter.category}`,
    filter.state !== 'All' && `State: ${filter.state}`,
  ].filter(Boolean)

  return (
    <>
      {selected && <ProjectModal project={selected} onClose={() => setSelected(null)} />}
      <div className="bg-[#0d1829] border border-slate-700/50 rounded-xl overflow-hidden">

        {/* Active filter banner */}
        {activeFilters.length > 0 && (
          <div className="px-4 py-2.5 border-b border-slate-700/50 flex flex-wrap items-center gap-2 bg-blue-600/5">
            <span className="text-blue-400 text-xs font-medium">Filtered by:</span>
            {activeFilters.map((f) => (
              <span key={String(f)} className="text-xs bg-blue-600/15 border border-blue-500/30 text-blue-300 px-2 py-0.5 rounded">{f}</span>
            ))}
            <button onClick={() => { setGlobalSearch(''); setLocalCategory('All'); setLocalRisk('All'); setLocalState('All') }}
              className="ml-auto text-xs text-slate-500 hover:text-slate-300 transition-colors">
              Clear all ×
            </button>
          </div>
        )}

        {/* Filters bar */}
        <div className="p-4 border-b border-slate-700/50 flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input type="text" value={effectiveSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Search by name, ID, location, state…"
              className="w-full pl-9 pr-4 py-2 bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 transition-all" />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Filter className="w-4 h-4 text-slate-400 shrink-0" />
            <select value={effectiveCategory} onChange={(e) => setLocalCategory(e.target.value as ProjectCategory | 'All')}
              className="bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-300 px-3 py-2 focus:outline-none focus:border-blue-500">
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
            <select value={effectiveRisk} onChange={(e) => setLocalRisk(e.target.value as RiskLevel | 'All')}
              className="bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-300 px-3 py-2 focus:outline-none focus:border-blue-500">
              {RISKS.map((r) => <option key={r}>{r}</option>)}
            </select>
            <select value={effectiveState} onChange={(e) => setLocalState(e.target.value)}
              className="bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-300 px-3 py-2 focus:outline-none focus:border-blue-500">
              {allStates.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <span className="text-slate-500 text-xs self-center">{filtered.length} projects</span>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700/50 text-slate-400 text-xs uppercase tracking-wide">
                <th className="text-left px-4 py-3 font-medium">
                  <button className="flex items-center gap-1 hover:text-slate-200" onClick={() => toggleSort('name')}>
                    Project Name <SortIcon col="name" />
                  </button>
                </th>
                <th className="text-left px-4 py-3 font-medium">Category</th>
                <th className="text-left px-4 py-3 font-medium">Location</th>
                <th className="text-right px-4 py-3 font-medium">
                  <button className="flex items-center gap-1 hover:text-slate-200 ml-auto" onClick={() => toggleSort('allocatedBudget')}>
                    Allocated <SortIcon col="allocatedBudget" />
                  </button>
                </th>
                <th className="text-right px-4 py-3 font-medium">
                  <button className="flex items-center gap-1 hover:text-slate-200 ml-auto" onClick={() => toggleSort('actualExpenditure')}>
                    Spent <SortIcon col="actualExpenditure" />
                  </button>
                </th>
                <th className="text-left px-4 py-3 font-medium">
                  <button className="flex items-center gap-1 hover:text-slate-200" onClick={() => toggleSort('completionPercentage')}>
                    Completion <SortIcon col="completionPercentage" />
                  </button>
                </th>
                <th className="text-left px-4 py-3 font-medium">Risk</th>
                <th className="text-left px-4 py-3 font-medium">Status</th>
                <th className="text-center px-4 py-3 font-medium">Details</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={9} className="text-center py-10 text-slate-500">No projects match the current filters.</td></tr>
              ) : filtered.map((p: Project) => (
                <tr key={p.id}
                  className="border-b border-slate-700/30 hover:bg-slate-800/30 transition-colors cursor-pointer group"
                  onClick={() => setSelected(p)}>
                  <td className="px-4 py-3">
                    <div className="text-blue-400 font-medium max-w-[220px] truncate group-hover:underline underline-offset-2" title={p.name}>{p.name}</div>
                    <div className="text-slate-500 text-xs mt-0.5">{p.id}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-slate-300 text-xs bg-slate-800 border border-slate-700 rounded px-2 py-0.5">{p.category}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-400 text-xs whitespace-nowrap">{p.location}</td>
                  <td className="px-4 py-3 text-right text-slate-200 font-medium whitespace-nowrap">{formatCrore(p.allocatedBudget)}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <span className={p.actualExpenditure > p.allocatedBudget ? 'text-red-400 font-medium' : 'text-slate-200 font-medium'}>
                      {formatCrore(p.actualExpenditure)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-slate-700/50 rounded-full h-1.5 min-w-[60px]">
                        <div className="h-1.5 rounded-full" style={{
                          width: `${p.completionPercentage}%`,
                          background: p.completionPercentage >= 80 ? '#10b981' : p.completionPercentage >= 50 ? '#3b82f6' : '#f59e0b',
                        }} />
                      </div>
                      <span className="text-slate-300 text-xs w-10 text-right">{p.completionPercentage}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded border ${RISK_BADGE[p.risk]}`}>{p.risk}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded ${STATUS_BADGE[p.status] ?? ''}`}>{p.status}</span>
                  </td>
                  <td className="px-4 py-3 text-center" onClick={(e) => { e.stopPropagation(); setSelected(p) }}>
                    <button className="p-1.5 rounded-lg text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 transition-all">
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
