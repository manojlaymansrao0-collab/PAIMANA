import {
  AlertTriangle, Calendar, ChevronDown, ChevronUp,
  Filter, IndianRupee, MapPin, Pencil, Plus, Search,
  Trash2, TrendingDown, TrendingUp, User, X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useFilter } from '../context/FilterContext'
import { useProjects } from '../context/ProjectContext'
import type { Project, ProjectCategory, ProjectStatus, RiskLevel } from '../data/projects'
import { formatCrore } from '../data/projects'

// ─── Constants ────────────────────────────────────────────────────────────────

const CATEGORIES: ProjectCategory[] = ['Highways', 'Railways', 'Bridges', 'Airports', 'Water Infrastructure']
const STATUSES: ProjectStatus[] = ['On Track', 'At Risk', 'Delayed', 'Completed', 'On Hold']
const RISKS: RiskLevel[] = ['Low', 'Medium', 'High', 'Critical']

const RISK_BADGE: Record<RiskLevel, string> = {
  Low: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  Medium: 'bg-amber-500/15  text-amber-400  border-amber-500/30',
  High: 'bg-red-500/15    text-red-400    border-red-500/30',
  Critical: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
}
const STATUS_BADGE: Record<ProjectStatus, string> = {
  'On Track': 'bg-emerald-500/15 text-emerald-400',
  'At Risk': 'bg-amber-500/15  text-amber-400',
  'Delayed': 'bg-red-500/15    text-red-400',
  'Completed': 'bg-blue-500/15   text-blue-400',
  'On Hold': 'bg-slate-500/15  text-slate-400',
}

type SortKey = 'name' | 'allocatedBudget' | 'actualExpenditure' | 'completionPercentage'

// ─── Empty form template ──────────────────────────────────────────────────────

const EMPTY_FORM: Omit<Project, 'id'> = {
  name: '', category: 'Highways', location: '', state: '', projectManager: '',
  allocatedBudget: 0, actualExpenditure: 0,
  completionPercentage: 0, plannedCompletion: 0,
  risk: 'Low', status: 'On Track',
  startDate: '', targetEndDate: '',
}

// ─── Validation ───────────────────────────────────────────────────────────────

function validate(form: Omit<Project, 'id'>): Record<string, string> {
  const e: Record<string, string> = {}
  if (!form.name.trim()) e.name = 'Project name is required.'
  if (!form.location.trim()) e.location = 'Location is required.'
  if (!form.state.trim()) e.state = 'State is required.'
  if (!form.projectManager.trim()) e.projectManager = 'Project manager is required.'
  if (form.allocatedBudget <= 0) e.allocatedBudget = 'Budget must be greater than 0.'
  if (form.actualExpenditure < 0) e.actualExpenditure = 'Expenditure cannot be negative.'
  if (form.completionPercentage < 0 || form.completionPercentage > 100)
    e.completionPercentage = 'Completion must be 0–100.'
  if (form.plannedCompletion < 0 || form.plannedCompletion > 100)
    e.plannedCompletion = 'Planned completion must be 0–100.'
  if (!form.startDate) e.startDate = 'Start date is required.'
  if (!form.targetEndDate) e.targetEndDate = 'Target end date is required.'
  if (form.startDate && form.targetEndDate && form.targetEndDate <= form.startDate)
    e.targetEndDate = 'Target end date must be after start date.'
  return e
}

// ─── Form field helpers ───────────────────────────────────────────────────────

function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null
  return <p className="text-red-400 text-xs mt-1 flex items-center gap-1"><AlertTriangle className="w-3 h-3" />{msg}</p>
}

function FormField({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-slate-300 text-xs font-medium mb-1">{label}</label>
      {children}
      <FieldError msg={error} />
    </div>
  )
}

const inputCls = "w-full px-3 py-2 bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 transition-all"
const selectCls = `${inputCls} cursor-pointer`

// ─── Add / Edit modal ─────────────────────────────────────────────────────────

function ProjectFormModal({
  initial, onSave, onClose, title,
}: {
  initial: Omit<Project, 'id'>
  onSave: (data: Omit<Project, 'id'>) => void
  onClose: () => void
  title: string
}) {
  const [form, setForm] = useState<Omit<Project, 'id'>>(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitted, setSubmitted] = useState(false)

  function update<K extends keyof Omit<Project, 'id'>>(key: K, value: Omit<Project, 'id'>[K]) {
    const next = { ...form, [key]: value }
    setForm(next)
    if (submitted) setErrors(validate(next))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    const errs = validate(form)
    if (Object.keys(errs).length) { setErrors(errs); return }
    onSave(form)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="bg-[#0d1829] border border-slate-700/60 rounded-2xl w-full max-w-2xl shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700/50 sticky top-0 bg-[#0d1829] z-10">
          <h2 className="text-white font-bold text-lg">{title}</h2>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700/60 transition-all">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-5">
          {/* Row 1 */}
          <FormField label="Project Name *" error={errors.name}>
            <input type="text" value={form.name} onChange={(e) => update('name', e.target.value)}
              placeholder="e.g. Delhi–Meerut Expressway Phase II" className={inputCls} />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Category *" error={errors.category}>
              <select value={form.category} onChange={(e) => update('category', e.target.value as ProjectCategory)} className={selectCls}>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </FormField>
            <FormField label="Project Manager *" error={errors.projectManager}>
              <input type="text" value={form.projectManager} onChange={(e) => update('projectManager', e.target.value)}
                placeholder="Full name" className={inputCls} />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Location *" error={errors.location}>
              <input type="text" value={form.location} onChange={(e) => update('location', e.target.value)}
                placeholder="City, State" className={inputCls} />
            </FormField>
            <FormField label="State *" error={errors.state}>
              <input type="text" value={form.state} onChange={(e) => update('state', e.target.value)}
                placeholder="e.g. Maharashtra" className={inputCls} />
            </FormField>
          </div>

          {/* Budget */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Allocated Budget (₹ Crore) *" error={errors.allocatedBudget}>
              <input type="number" min={0} step={0.01} value={form.allocatedBudget || ''}
                onChange={(e) => update('allocatedBudget', parseFloat(e.target.value) || 0)} className={inputCls} />
            </FormField>
            <FormField label="Actual Expenditure (₹ Crore) *" error={errors.actualExpenditure}>
              <input type="number" min={0} step={0.01} value={form.actualExpenditure || ''}
                onChange={(e) => update('actualExpenditure', parseFloat(e.target.value) || 0)} className={inputCls} />
            </FormField>
          </div>

          {/* Progress */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Planned Completion % *" error={errors.plannedCompletion}>
              <input type="number" min={0} max={100} step={1} value={form.plannedCompletion || ''}
                onChange={(e) => update('plannedCompletion', Math.min(100, Math.max(0, parseInt(e.target.value) || 0)))} className={inputCls} />
            </FormField>
            <FormField label="Actual Completion % *" error={errors.completionPercentage}>
              <input type="number" min={0} max={100} step={1} value={form.completionPercentage || ''}
                onChange={(e) => update('completionPercentage', Math.min(100, Math.max(0, parseInt(e.target.value) || 0)))} className={inputCls} />
            </FormField>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Start Date *" error={errors.startDate}>
              <input type="date" value={form.startDate} onChange={(e) => update('startDate', e.target.value)} className={inputCls} />
            </FormField>
            <FormField label="Target End Date *" error={errors.targetEndDate}>
              <input type="date" value={form.targetEndDate} onChange={(e) => update('targetEndDate', e.target.value)} className={inputCls} />
            </FormField>
          </div>

          {/* Status + Risk */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Project Status *">
              <select value={form.status} onChange={(e) => update('status', e.target.value as ProjectStatus)} className={selectCls}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </FormField>
            <FormField label="Risk Level *">
              <select value={form.risk} onChange={(e) => update('risk', e.target.value as RiskLevel)} className={selectCls}>
                {RISKS.map((r) => <option key={r}>{r}</option>)}
              </select>
            </FormField>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-700/50">
            <button type="button" onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-slate-700/60 transition-all">
              Cancel
            </button>
            <button type="submit"
              className="px-5 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm text-white font-semibold transition-all shadow-lg shadow-blue-600/20">
              Save Project
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Delete confirmation dialog ───────────────────────────────────────────────

function DeleteDialog({ project, onConfirm, onClose }: { project: Project; onConfirm: () => void; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="bg-[#0d1829] border border-red-500/30 rounded-2xl w-full max-w-sm shadow-2xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-red-500/15 flex items-center justify-center">
            <Trash2 className="w-5 h-5 text-red-400" />
          </div>
          <div>
            <div className="text-white font-bold">Delete Project</div>
            <div className="text-slate-400 text-xs">This action cannot be undone.</div>
          </div>
        </div>
        <p className="text-slate-300 text-sm mb-5">
          Are you sure you want to delete <span className="text-white font-semibold">"{project.name}"</span>? All associated data will be removed.
        </p>
        <div className="flex gap-3">
          <button onClick={onClose}
            className="flex-1 py-2 rounded-lg text-sm text-slate-400 hover:text-white bg-slate-800/60 hover:bg-slate-700/60 transition-all">
            Cancel
          </button>
          <button onClick={onConfirm}
            className="flex-1 py-2 bg-red-600 hover:bg-red-500 rounded-lg text-sm text-white font-semibold transition-all">
            Delete
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Project detail view ──────────────────────────────────────────────────────

function ProjectDetailView({ project, onClose, onEdit }: { project: Project; onClose: () => void; onEdit: () => void }) {
  const overBudget = project.actualExpenditure > project.allocatedBudget
  const variance = project.actualExpenditure - project.allocatedBudget
  const behindSchedule = project.completionPercentage < project.plannedCompletion
  const scheduleDelta = project.plannedCompletion - project.completionPercentage
  const spendPct = Math.min((project.actualExpenditure / project.allocatedBudget) * 100, 150)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="bg-[#0d1829] border border-slate-700/60 rounded-2xl w-full max-w-2xl shadow-2xl max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-slate-700/50 sticky top-0 bg-[#0d1829] z-10">
          <div className="flex-1 pr-4">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="text-slate-500 text-xs font-mono">{project.id}</span>
              <span className={`text-xs font-medium px-2 py-0.5 rounded border ${RISK_BADGE[project.risk]}`}>{project.risk} Risk</span>
              <span className={`text-xs font-medium px-2 py-0.5 rounded ${STATUS_BADGE[project.status]}`}>{project.status}</span>
            </div>
            <h2 className="text-white text-lg font-bold leading-snug">{project.name}</h2>
            <div className="flex flex-wrap items-center gap-3 mt-1.5 text-slate-400 text-sm">
              <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{project.location}</span>
              {project.projectManager && <span className="flex items-center gap-1"><User className="w-3.5 h-3.5" />{project.projectManager}</span>}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button onClick={onEdit}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600/20 border border-blue-500/30 rounded-lg text-blue-400 hover:bg-blue-600/30 text-xs font-medium transition-all">
              <Pencil className="w-3.5 h-3.5" /> Edit
            </button>
            <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700/60 transition-all">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Overview */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="bg-slate-800/50 border border-slate-700/40 rounded-xl p-4">
              <div className="text-slate-400 text-xs mb-1">Category</div>
              <div className="text-white font-semibold">{project.category}</div>
            </div>
            <div className="bg-slate-800/50 border border-slate-700/40 rounded-xl p-4">
              <div className="text-slate-400 text-xs mb-1">State</div>
              <div className="text-white font-semibold">{project.state}</div>
            </div>
            <div className="bg-slate-800/50 border border-slate-700/40 rounded-xl p-4">
              <div className="text-slate-400 text-xs mb-1">Project Manager</div>
              <div className="text-white font-semibold">{project.projectManager || '—'}</div>
            </div>
            <div className="bg-slate-800/50 border border-slate-700/40 rounded-xl p-4 flex items-start gap-2">
              <Calendar className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <div className="text-slate-400 text-xs mb-1">Start Date</div>
                <div className="text-white font-semibold text-sm">{project.startDate}</div>
              </div>
            </div>
            <div className="bg-slate-800/50 border border-slate-700/40 rounded-xl p-4 flex items-start gap-2 sm:col-span-2">
              <Calendar className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <div className="text-slate-400 text-xs mb-1">Target Completion</div>
                <div className="text-white font-semibold text-sm">{project.targetEndDate}</div>
              </div>
            </div>
          </div>

          {/* Budget */}
          <div>
            <div className="flex items-center gap-2 text-slate-400 text-xs uppercase tracking-wider mb-3">
              <IndianRupee className="w-3.5 h-3.5" /> Budget & Expenditure
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-slate-800/50 border border-slate-700/40 rounded-xl p-4">
                <div className="text-slate-400 text-xs mb-1">Allocated Budget</div>
                <div className="text-white font-bold text-xl">{formatCrore(project.allocatedBudget)}</div>
              </div>
              <div className="bg-slate-800/50 border border-slate-700/40 rounded-xl p-4">
                <div className="text-slate-400 text-xs mb-1">Actual Expenditure</div>
                <div className={`font-bold text-xl ${overBudget ? 'text-red-400' : 'text-emerald-400'}`}>
                  {formatCrore(project.actualExpenditure)}
                </div>
              </div>
              <div className={`border rounded-xl p-4 ${overBudget ? 'bg-red-500/8 border-red-500/30' : 'bg-emerald-500/8 border-emerald-500/30'}`}>
                <div className="text-slate-400 text-xs mb-1">Cost Variance</div>
                <div className={`font-bold text-xl flex items-center gap-1.5 ${overBudget ? 'text-red-400' : 'text-emerald-400'}`}>
                  {overBudget ? <TrendingDown className="w-4 h-4" /> : <TrendingUp className="w-4 h-4" />}
                  {overBudget ? '+' : '-'}{formatCrore(Math.abs(variance))}
                </div>
                <div className={`text-xs mt-0.5 opacity-70 ${overBudget ? 'text-red-400' : 'text-emerald-400'}`}>
                  {((Math.abs(variance) / project.allocatedBudget) * 100).toFixed(1)}% {overBudget ? 'over' : 'under'} budget
                </div>
              </div>
            </div>
            <div className="mt-3">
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

          {/* Progress */}
          <div>
            <div className="text-slate-400 text-xs uppercase tracking-wider mb-3">Schedule Progress</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
              <div className="bg-slate-800/50 border border-slate-700/40 rounded-xl p-4">
                <div className="text-slate-400 text-xs mb-1">Planned %</div>
                <div className="text-white font-bold text-xl">{project.plannedCompletion}%</div>
              </div>
              <div className="bg-slate-800/50 border border-slate-700/40 rounded-xl p-4">
                <div className="text-slate-400 text-xs mb-1">Actual %</div>
                <div className="text-white font-bold text-xl">{project.completionPercentage}%</div>
              </div>
              <div className={`border rounded-xl p-4 col-span-2 ${behindSchedule ? 'bg-amber-500/8 border-amber-500/30' : 'bg-emerald-500/8 border-emerald-500/30'}`}>
                <div className="text-slate-400 text-xs mb-1">Schedule Delta</div>
                <div className={`font-bold text-xl ${behindSchedule ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {behindSchedule ? `-${scheduleDelta}%` : `+${Math.abs(scheduleDelta)}%`}
                </div>
                <div className={`text-xs mt-0.5 opacity-70 ${behindSchedule ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {behindSchedule ? 'behind schedule' : 'ahead of schedule'}
                </div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs text-slate-400 mb-1.5">
                <span>Overall completion</span>
                <span>{project.completionPercentage}%</span>
              </div>
              <div className="relative w-full bg-slate-700/50 rounded-full h-3">
                <div className="absolute top-0 bottom-0 w-0.5 bg-white/40 rounded-full z-10"
                  style={{ left: `${project.plannedCompletion}%` }} title={`Planned: ${project.plannedCompletion}%`} />
                <div className="h-3 rounded-full transition-all" style={{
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
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Main page ────────────────────────────────────────────────────────────────

type Modal =
  | { type: 'add' }
  | { type: 'edit'; project: Project }
  | { type: 'detail'; project: Project }
  | { type: 'delete'; project: Project }
  | null

export default function InfrastructureProjectsPage() {
  const { projects, addProject, updateProject, deleteProject } = useProjects()
  const { filter, setSearch: setGlobalSearch } = useFilter()
  const [modal, setModal] = useState<Modal>(null)
  const [localSearch, setLocalSearch] = useState('')
  const [filterCat, setFilterCat] = useState<ProjectCategory | 'All'>('All')
  const [filterStatus, setFilterStatus] = useState<ProjectStatus | 'All'>('All')
  const [filterState, setFilterState] = useState('All')
  const [sortKey, setSortKey] = useState<SortKey>('allocatedBudget')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  // Global filter wins over local if set
  const effectiveSearch = filter.search || localSearch
  const effectiveCat = filter.category !== 'All' ? filter.category : filterCat
  const effectiveStatus = filter.status !== 'All' ? filter.status : filterStatus
  const effectiveState = filter.state !== 'All' ? filter.state : filterState

  const allStates = useMemo(() => {
    const s = [...new Set(projects.map((p) => p.state))].sort()
    return ['All', ...s]
  }, [projects])

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir(sortDir === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('desc') }
  }

  const filtered = useMemo(() => {
    let list = [...projects]
    if (effectiveSearch) {
      const q = effectiveSearch.toLowerCase()
      list = list.filter((p) =>
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q) ||
        p.projectManager.toLowerCase().includes(q),
      )
    }
    if (effectiveCat !== 'All') list = list.filter((p) => p.category === effectiveCat)
    if (effectiveStatus !== 'All') list = list.filter((p) => p.status === effectiveStatus)
    if (effectiveState !== 'All') list = list.filter((p) => p.state === effectiveState)
    list.sort((a, b) => {
      const av = a[sortKey], bv = b[sortKey]
      if (typeof av === 'string' && typeof bv === 'string')
        return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av)
      return sortDir === 'asc' ? (av as number) - (bv as number) : (bv as number) - (av as number)
    })
    return list
  }, [projects, effectiveSearch, effectiveCat, effectiveStatus, effectiveState, sortKey, sortDir])

  function SortIcon({ col }: { col: SortKey }) {
    if (sortKey !== col) return <ChevronDown className="w-3 h-3 text-slate-600" />
    return sortDir === 'asc' ? <ChevronUp className="w-3 h-3 text-blue-400" /> : <ChevronDown className="w-3 h-3 text-blue-400" />
  }

  function handleSave(data: Omit<Project, 'id'>) {
    if (modal?.type === 'edit') updateProject({ ...data, id: modal.project.id })
    else addProject(data)
    setModal(null)
  }

  function handleDelete() {
    if (modal?.type === 'delete') { deleteProject(modal.project.id); setModal(null) }
  }

  // Status summary
  const statusCounts = useMemo(() => {
    const c: Record<string, number> = {}
    projects.forEach((p) => { c[p.status] = (c[p.status] ?? 0) + 1 })
    return c
  }, [projects])

  return (
    <>
      {/* Modals */}
      {modal?.type === 'add' && (
        <ProjectFormModal title="Add New Project" initial={EMPTY_FORM}
          onSave={handleSave} onClose={() => setModal(null)} />
      )}
      {modal?.type === 'edit' && (
        <ProjectFormModal title="Edit Project" initial={modal.project}
          onSave={handleSave} onClose={() => setModal(null)} />
      )}
      {modal?.type === 'detail' && (
        <ProjectDetailView project={modal.project} onClose={() => setModal(null)}
          onEdit={() => setModal({ type: 'edit', project: modal.project })} />
      )}
      {modal?.type === 'delete' && (
        <DeleteDialog project={modal.project} onConfirm={handleDelete} onClose={() => setModal(null)} />
      )}

      <div className="p-5 lg:p-7 space-y-6">
        {/* Page header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-white text-xl font-bold">Infrastructure Projects</h1>
            <p className="text-slate-400 text-sm mt-0.5">Manage all infrastructure projects across the portfolio</p>
          </div>
          <button onClick={() => setModal({ type: 'add' })}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-white text-sm font-semibold transition-all shadow-lg shadow-blue-600/20 shrink-0">
            <Plus className="w-4 h-4" /> Add Project
          </button>
        </div>

        {/* Summary pills */}
        <div className="flex flex-wrap gap-3">
          {([
            { label: 'Total', count: projects.length, color: 'bg-blue-500/10 border-blue-500/30 text-blue-400' },
            { label: 'On Track', count: statusCounts['On Track'] ?? 0, color: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' },
            { label: 'At Risk', count: statusCounts['At Risk'] ?? 0, color: 'bg-amber-500/10 border-amber-500/30 text-amber-400' },
            { label: 'Delayed', count: statusCounts['Delayed'] ?? 0, color: 'bg-red-500/10 border-red-500/30 text-red-400' },
            { label: 'Completed', count: statusCounts['Completed'] ?? 0, color: 'bg-slate-500/10 border-slate-500/30 text-slate-400' },
          ]).map(({ label, count, color }) => (
            <div key={label} className={`border rounded-lg px-4 py-2.5 cursor-pointer hover:opacity-80 transition-opacity ${color}`}
              onClick={() => setFilterStatus(label === 'Total' ? 'All' : label as ProjectStatus)}>
              <div className="text-xl font-bold">{count}</div>
              <div className="text-xs opacity-80">{label}</div>
            </div>
          ))}
        </div>

        {/* Table */}
        <div className="bg-[#0d1829] border border-slate-700/50 rounded-xl overflow-hidden">
          {/* Filters bar */}
          <div className="p-4 border-b border-slate-700/50 flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-48">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input type="text" value={effectiveSearch}
                onChange={(e) => { setLocalSearch(e.target.value); setGlobalSearch(e.target.value) }}
                placeholder="Search by name, ID, location or manager…"
                className="w-full pl-9 pr-4 py-2 bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 transition-all" />
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Filter className="w-4 h-4 text-slate-400 shrink-0" />
              <select value={effectiveCat} onChange={(e) => setFilterCat(e.target.value as ProjectCategory | 'All')}
                className="bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-300 px-3 py-2 focus:outline-none focus:border-blue-500">
                <option value="All">All Categories</option>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
              <select value={effectiveStatus} onChange={(e) => setFilterStatus(e.target.value as ProjectStatus | 'All')}
                className="bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-300 px-3 py-2 focus:outline-none focus:border-blue-500">
                <option value="All">All Statuses</option>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
              <select value={effectiveState} onChange={(e) => setFilterState(e.target.value)}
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
                      Project <SortIcon col="name" />
                    </button>
                  </th>
                  <th className="text-left px-4 py-3 font-medium">Category</th>
                  <th className="text-left px-4 py-3 font-medium">Location</th>
                  <th className="text-left px-4 py-3 font-medium">Manager</th>
                  <th className="text-right px-4 py-3 font-medium">
                    <button className="flex items-center gap-1 hover:text-slate-200 ml-auto" onClick={() => toggleSort('allocatedBudget')}>
                      Budget <SortIcon col="allocatedBudget" />
                    </button>
                  </th>
                  <th className="text-right px-4 py-3 font-medium">
                    <button className="flex items-center gap-1 hover:text-slate-200 ml-auto" onClick={() => toggleSort('actualExpenditure')}>
                      Spent <SortIcon col="actualExpenditure" />
                    </button>
                  </th>
                  <th className="text-left px-4 py-3 font-medium">
                    <button className="flex items-center gap-1 hover:text-slate-200" onClick={() => toggleSort('completionPercentage')}>
                      Progress <SortIcon col="completionPercentage" />
                    </button>
                  </th>
                  <th className="text-left px-4 py-3 font-medium">Status</th>
                  <th className="text-left px-4 py-3 font-medium">Risk</th>
                  <th className="text-center px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={10} className="text-center py-12 text-slate-500">No projects match the current filters.</td></tr>
                ) : filtered.map((p) => (
                  <tr key={p.id}
                    className="border-b border-slate-700/30 hover:bg-slate-800/30 transition-colors cursor-pointer group"
                    onClick={() => setModal({ type: 'detail', project: p })}>
                    <td className="px-4 py-3">
                      <div className="text-blue-400 font-medium max-w-[200px] truncate group-hover:underline underline-offset-2" title={p.name}>{p.name}</div>
                      <div className="text-slate-500 text-xs mt-0.5">{p.id}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-slate-300 text-xs bg-slate-800 border border-slate-700 rounded px-2 py-0.5">{p.category}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-xs whitespace-nowrap">{p.location}</td>
                    <td className="px-4 py-3 text-slate-400 text-xs whitespace-nowrap">{p.projectManager || '—'}</td>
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
                      <span className={`text-xs font-medium px-2 py-0.5 rounded ${STATUS_BADGE[p.status]}`}>{p.status}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded border ${RISK_BADGE[p.risk]}`}>{p.risk}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => setModal({ type: 'edit', project: p })}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 transition-all"
                          title="Edit">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setModal({ type: 'delete', project: p })}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
                          title="Delete">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  )
}
