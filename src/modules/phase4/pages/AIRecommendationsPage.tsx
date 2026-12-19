import {
  AlertTriangle, BrainCircuit, CheckCircle2, ChevronDown, ChevronUp,
  Clock, Filter, RefreshCw, Search, X, XCircle,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useRecommendations } from '../../../context/RecommendationContext'
import type { ActionableRecommendation, RecommendationPriority, RecommendationStatus } from '../../../types/recommendations'
import ChatBot from '../components/ChatBot'

// ─── Constants ────────────────────────────────────────────────────────────────

const PRIORITY_STYLE: Record<RecommendationPriority, { badge: string; border: string }> = {
  Critical: { badge: 'bg-purple-500/20 text-purple-300 border-purple-500/40', border: 'border-purple-500/20' },
  High: { badge: 'bg-red-500/20    text-red-400    border-red-500/40', border: 'border-red-500/20' },
  Medium: { badge: 'bg-amber-500/20  text-amber-400  border-amber-500/40', border: 'border-amber-500/20' },
  Low: { badge: 'bg-blue-500/20   text-blue-400   border-blue-500/40', border: 'border-blue-500/20' },
}

const STATUS_STYLE: Record<RecommendationStatus, string> = {
  'Open': 'bg-slate-500/20 text-slate-400',
  'In Progress': 'bg-blue-500/20  text-blue-400',
  'Resolved': 'bg-emerald-500/20 text-emerald-400',
  'Dismissed': 'bg-slate-700/40 text-slate-500',
}

// ─── Detail modal ─────────────────────────────────────────────────────────────

function DetailModal({ rec, onClose }: { rec: ActionableRecommendation; onClose: () => void }) {
  const { updateStatus, dismissRecommendation } = useRecommendations()
  const navigate = useNavigate()
  const p = PRIORITY_STYLE[rec.priority]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="bg-[#0d1829] border border-slate-700/60 rounded-2xl w-full max-w-2xl shadow-2xl max-h-[90vh] overflow-y-auto">

        <div className="flex items-start justify-between p-6 border-b border-slate-700/50 sticky top-0 bg-[#0d1829] z-10">
          <div className="flex-1 pr-4">
            <div className="flex flex-wrap gap-2 mb-2">
              <span className={`text-xs font-bold px-2 py-0.5 rounded border ${p.badge}`}>{rec.priority}</span>
              <span className={`text-xs px-2 py-0.5 rounded ${STATUS_STYLE[rec.status]}`}>{rec.status}</span>
              <span className="text-xs bg-slate-800 border border-slate-700 text-slate-300 px-2 py-0.5 rounded">{rec.projectCategory}</span>
            </div>
            <h2 className="text-white font-bold text-lg">{rec.issue}</h2>
            <div className="text-slate-400 text-sm mt-1">{rec.projectName} · {rec.projectId}</div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700/60 shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {[
            { label: 'Root Cause', value: rec.rootCause },
            { label: 'Recommended Action', value: rec.action },
            { label: 'Expected Impact', value: rec.expectedImpact },
            { label: 'Implementation Timeline', value: rec.timeline },
          ].map(({ label, value }) => (
            <div key={label} className="bg-slate-800/40 border border-slate-700/40 rounded-xl p-4">
              <div className="text-slate-400 text-xs font-medium mb-1.5">{label}</div>
              <div className="text-slate-200 text-sm leading-relaxed">{value}</div>
            </div>
          ))}

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-800/40 border border-slate-700/40 rounded-xl p-3">
              <div className="text-slate-500 text-xs mb-0.5">Risk Score</div>
              <div className={`font-bold ${rec.riskScore > 60 ? 'text-red-400' : rec.riskScore > 30 ? 'text-amber-400' : 'text-emerald-400'}`}>
                {rec.riskScore}/100 · {rec.riskCategory}
              </div>
            </div>
            <div className="bg-slate-800/40 border border-slate-700/40 rounded-xl p-3">
              <div className="text-slate-500 text-xs mb-0.5">Last Updated</div>
              <div className="text-slate-300 text-sm font-medium">{new Date(rec.updatedAt).toLocaleDateString('en-IN')}</div>
            </div>
          </div>

          {rec.status !== 'Dismissed' && rec.status !== 'Resolved' && (
            <div className="flex flex-wrap gap-2 pt-1">
              {rec.status === 'Open' && (
                <button onClick={() => { updateStatus(rec.id, 'In Progress'); onClose() }}
                  className="flex items-center gap-1.5 px-3 py-2 bg-blue-600/20 border border-blue-500/30 rounded-lg text-blue-400 text-xs font-medium hover:bg-blue-600/30 transition-all">
                  <Clock className="w-3.5 h-3.5" /> Mark In Progress
                </button>
              )}
              <button onClick={() => { updateStatus(rec.id, 'Resolved'); onClose() }}
                className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600/20 border border-emerald-500/30 rounded-lg text-emerald-400 text-xs font-medium hover:bg-emerald-600/30 transition-all">
                <CheckCircle2 className="w-3.5 h-3.5" /> Mark Resolved
              </button>
              <button onClick={() => { dismissRecommendation(rec.id); onClose() }}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-700/40 border border-slate-600/40 rounded-lg text-slate-400 text-xs font-medium hover:text-slate-300 transition-all">
                <XCircle className="w-3.5 h-3.5" /> Dismiss
              </button>
              <button onClick={() => { navigate('/dashboard/simulation'); onClose() }}
                className="flex items-center gap-1.5 px-3 py-2 bg-indigo-600/20 border border-indigo-500/30 rounded-lg text-indigo-400 text-xs font-medium hover:bg-indigo-600/30 transition-all ml-auto">
                Run What-if Simulation →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Main page ────────────────────────────────────────────────────────────────

type SortKey = 'priority' | 'riskScore' | 'projectName'
const PRIORITY_ORDER: Record<RecommendationPriority, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 }

export default function AIRecommendationsPage() {
  const { recommendations, refreshRecommendations } = useRecommendations()
  const [search, setSearch] = useState('')
  const [filterPriority, setFilterPriority] = useState<RecommendationPriority | 'All'>('All')
  const [filterStatus, setFilterStatus] = useState<RecommendationStatus | 'All'>('Open')
  const [filterProject, setFilterProject] = useState('All')
  const [sortKey, setSortKey] = useState<SortKey>('priority')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [selected, setSelected] = useState<ActionableRecommendation | null>(null)

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir(sortDir === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir(key === 'riskScore' ? 'desc' : 'asc') }
  }

  const projects = useMemo(() => {
    const names = [...new Set(recommendations.map((r) => r.projectName))].sort()
    return ['All', ...names]
  }, [recommendations])

  const filtered = useMemo(() => {
    let list = [...recommendations]
    if (search) {
      const q = search.toLowerCase()
      list = list.filter((r) => r.issue.toLowerCase().includes(q) || r.projectName.toLowerCase().includes(q) || r.action.toLowerCase().includes(q))
    }
    if (filterPriority !== 'All') list = list.filter((r) => r.priority === filterPriority)
    if (filterStatus !== 'All') list = list.filter((r) => r.status === filterStatus)
    if (filterProject !== 'All') list = list.filter((r) => r.projectName === filterProject)
    list.sort((a, b) => {
      let cmp = 0
      if (sortKey === 'priority') cmp = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
      else if (sortKey === 'riskScore') cmp = a.riskScore - b.riskScore
      else cmp = a.projectName.localeCompare(b.projectName)
      return sortDir === 'asc' ? cmp : -cmp
    })
    return list
  }, [recommendations, search, filterPriority, filterStatus, filterProject, sortKey, sortDir])

  const counts = useMemo(() => ({
    total: recommendations.filter((r) => r.status !== 'Dismissed').length,
    critical: recommendations.filter((r) => r.priority === 'Critical' && r.status === 'Open').length,
    high: recommendations.filter((r) => r.priority === 'High' && r.status === 'Open').length,
    open: recommendations.filter((r) => r.status === 'Open').length,
    resolved: recommendations.filter((r) => r.status === 'Resolved').length,
    inProgress: recommendations.filter((r) => r.status === 'In Progress').length,
  }), [recommendations])

  function SortIcon({ col }: { col: SortKey }) {
    if (sortKey !== col) return <ChevronDown className="w-3 h-3 text-slate-600" />
    return sortDir === 'asc' ? <ChevronUp className="w-3 h-3 text-blue-400" /> : <ChevronDown className="w-3 h-3 text-blue-400" />
  }

  return (
    <>
      {selected && <DetailModal rec={selected} onClose={() => setSelected(null)} />}
      <ChatBot />

      <div className="p-5 lg:p-7 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-white text-xl font-bold">AI Recommendations</h1>
            <p className="text-slate-400 text-sm mt-0.5">Rule-based decision support — explainable, project-specific, actionable</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 bg-blue-600/10 border border-blue-500/20 rounded-lg px-3 py-1.5">
              <BrainCircuit className="w-4 h-4 text-blue-400" />
              <span className="text-blue-400 text-xs font-medium">Rule-Based Engine</span>
            </div>
            <button onClick={refreshRecommendations}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800/60 border border-slate-700/60 rounded-lg text-xs text-slate-300 hover:border-blue-500/50 transition-all">
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>
        </div>

        {/* KPI pills */}
        <div className="flex flex-wrap gap-3">
          {[
            { label: 'Total Active', count: counts.total, color: 'bg-blue-500/10    border-blue-500/30    text-blue-400' },
            { label: 'Critical', count: counts.critical, color: 'bg-purple-500/10  border-purple-500/30  text-purple-400' },
            { label: 'High Priority', count: counts.high, color: 'bg-red-500/10     border-red-500/30     text-red-400' },
            { label: 'Open', count: counts.open, color: 'bg-amber-500/10   border-amber-500/30   text-amber-400' },
            { label: 'In Progress', count: counts.inProgress, color: 'bg-blue-500/10    border-blue-500/30    text-blue-400' },
            { label: 'Resolved', count: counts.resolved, color: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' },
          ].map(({ label, count, color }) => (
            <div key={label} className={`border rounded-lg px-4 py-2.5 cursor-pointer hover:opacity-80 transition-opacity ${color}`}
              onClick={() => {
                if (label === 'Open') setFilterStatus('Open')
                else if (label === 'In Progress') setFilterStatus('In Progress')
                else if (label === 'Resolved') setFilterStatus('Resolved')
                else if (label === 'Critical') { setFilterPriority('Critical'); setFilterStatus('Open') }
                else if (label === 'High Priority') { setFilterPriority('High'); setFilterStatus('Open') }
                else { setFilterPriority('All'); setFilterStatus('All') }
              }}>
              <div className="text-xl font-bold">{count}</div>
              <div className="text-xs opacity-80">{label}</div>
            </div>
          ))}
        </div>

        {/* Table */}
        <div className="bg-[#0d1829] border border-slate-700/50 rounded-xl overflow-hidden">
          {/* Filters */}
          <div className="p-4 border-b border-slate-700/50 flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-48">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Search recommendations…"
                className="w-full pl-9 pr-4 py-2 bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 transition-all" />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400 shrink-0" />
              <select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value as RecommendationPriority | 'All')}
                className="bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-300 px-3 py-2 focus:outline-none focus:border-blue-500">
                <option value="All">All Priorities</option>
                {(['Critical', 'High', 'Medium', 'Low'] as RecommendationPriority[]).map((p) => <option key={p}>{p}</option>)}
              </select>
              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value as RecommendationStatus | 'All')}
                className="bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-300 px-3 py-2 focus:outline-none focus:border-blue-500">
                <option value="All">All Statuses</option>
                {(['Open', 'In Progress', 'Resolved', 'Dismissed'] as RecommendationStatus[]).map((s) => <option key={s}>{s}</option>)}
              </select>
              <select value={filterProject} onChange={(e) => setFilterProject(e.target.value)}
                className="bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-300 px-3 py-2 focus:outline-none focus:border-blue-500 max-w-[180px]">
                {projects.map((p) => <option key={p}>{p}</option>)}
              </select>
            </div>
            <span className="text-slate-500 text-xs self-center">{filtered.length} recommendations</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700/50 text-slate-400 text-xs uppercase tracking-wide">
                  <th className="text-left px-4 py-3 font-medium">
                    <button className="flex items-center gap-1 hover:text-slate-200" onClick={() => toggleSort('priority')}>
                      Priority <SortIcon col="priority" />
                    </button>
                  </th>
                  <th className="text-left px-4 py-3 font-medium">Issue</th>
                  <th className="text-left px-4 py-3 font-medium">
                    <button className="flex items-center gap-1 hover:text-slate-200" onClick={() => toggleSort('projectName')}>
                      Project <SortIcon col="projectName" />
                    </button>
                  </th>
                  <th className="text-left px-4 py-3 font-medium">Timeline</th>
                  <th className="text-center px-4 py-3 font-medium">
                    <button className="flex items-center gap-1 hover:text-slate-200 mx-auto" onClick={() => toggleSort('riskScore')}>
                      Risk <SortIcon col="riskScore" />
                    </button>
                  </th>
                  <th className="text-center px-4 py-3 font-medium">Status</th>
                  <th className="text-center px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-12 text-slate-500">No recommendations match current filters.</td></tr>
                ) : filtered.map((r) => {
                  const p = PRIORITY_STYLE[r.priority]
                  return (
                    <tr key={r.id}
                      className="border-b border-slate-700/30 hover:bg-slate-800/30 transition-colors cursor-pointer group"
                      onClick={() => setSelected(r)}>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-bold px-2 py-0.5 rounded border ${p.badge}`}>{r.priority}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-blue-400 font-medium text-sm group-hover:underline underline-offset-2 max-w-[260px]">
                          {r.issue}
                        </div>
                        <div className="text-slate-500 text-xs mt-0.5 max-w-[260px] truncate">{r.rootCause.slice(0, 80)}…</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-slate-200 text-xs font-medium max-w-[160px] truncate">{r.projectName}</div>
                        <div className="text-slate-500 text-[10px]">{r.projectId}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-400 whitespace-nowrap">{r.timeline}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`text-xs font-bold ${r.riskScore > 60 ? 'text-red-400' : r.riskScore > 30 ? 'text-amber-400' : 'text-emerald-400'}`}>
                          {r.riskScore}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`text-xs px-2 py-0.5 rounded ${STATUS_STYLE[r.status]}`}>{r.status}</span>
                      </td>
                      <td className="px-4 py-3 text-center" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1">
                          <button onClick={() => setSelected(r)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 transition-all" title="View details">
                            <AlertTriangle className="w-3.5 h-3.5" />
                          </button>
                        </div>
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

// (actions handled inside DetailModal)
