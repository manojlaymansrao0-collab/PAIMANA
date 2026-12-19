import {
  AlertCircle, Bell, ChevronRight, Database,
  Eye, EyeOff, Lock, LogOut, Moon,
  RefreshCw, Save, Shield, Trash2, User,
} from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useProjects } from '../context/ProjectContext'

const PREFS_KEY = 'paimana_settings_v1'

interface Prefs {
  notifHighRisk: boolean; notifDelays: boolean; notifBudget: boolean; notifReports: boolean
  compactMode: boolean; showAnimations: boolean; autoRefresh: boolean
  riskThreshold: number; delayThresholdMonths: number; overrunThresholdPct: number
}
const DEFAULTS: Prefs = {
  notifHighRisk: true, notifDelays: true, notifBudget: true, notifReports: false,
  compactMode: false, showAnimations: true, autoRefresh: false,
  riskThreshold: 60, delayThresholdMonths: 3, overrunThresholdPct: 10,
}
function loadPrefs(): Prefs {
  try { const r = localStorage.getItem(PREFS_KEY); return r ? { ...DEFAULTS, ...JSON.parse(r) } : { ...DEFAULTS } } catch { return { ...DEFAULTS } }
}

type Tab = 'profile' | 'notifications' | 'display' | 'thresholds' | 'data' | 'about'
const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'display', label: 'Display', icon: Moon },
  { id: 'thresholds', label: 'Alert Thresholds', icon: AlertCircle },
  { id: 'data', label: 'Data & Storage', icon: Database },
  { id: 'about', label: 'About', icon: Shield },
]

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!value)} role="switch" aria-checked={value}
      className={`relative shrink-0 w-11 h-6 rounded-full transition-colors ${value ? 'bg-blue-600' : 'bg-slate-700'}`}>
      <span className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${value ? 'translate-x-6' : 'translate-x-1'}`} />
    </button>
  )
}
function Row({ label, sub, value, onChange }: { label: string; sub?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <div><div className="text-slate-200 text-sm">{label}</div>{sub && <div className="text-slate-500 text-xs mt-0.5">{sub}</div>}</div>
      <Toggle value={value} onChange={onChange} />
    </div>
  )
}
function Card({ children }: { children: React.ReactNode }) {
  return <div className="bg-[#0d1829] border border-slate-700/50 rounded-xl p-6 space-y-4">{children}</div>
}
function CardTitle({ icon: Icon, label }: { icon: React.ElementType; label: string }) {
  return <h3 className="text-white font-semibold text-sm flex items-center gap-2"><Icon className="w-4 h-4 text-blue-400" />{label}</h3>
}
function Toast({ msg, ok }: { msg: string; ok: boolean }) {
  return (
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-2xl text-sm font-medium border
      ${ok ? 'bg-emerald-600/20 border-emerald-500/40 text-emerald-300' : 'bg-red-600/20 border-red-500/40 text-red-300'}`}>
      {ok ? '✓' : '✕'} {msg}
    </div>
  )
}

const inp = "w-full px-3 py-2 bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 transition-all"

export default function SettingsPage() {
  const { user, logout } = useAuth()
  const { projects, resetToSeed } = useProjects()
  const navigate = useNavigate()

  const [tab, setTab] = useState<Tab>('profile')
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs)
  const [dirty, setDirty] = useState(false)
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null)

  // Profile
  const [name, setName] = useState(user?.name ?? '')
  const [role, setRole] = useState(user?.role ?? '')
  const [org, setOrg] = useState('Ministry of Road Transport')

  // Password
  const [curPw, setCurPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [conPw, setConPw] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [pwErr, setPwErr] = useState('')

  // Confirm
  const [confReset, setConfReset] = useState(false)
  const [confScen, setConfScen] = useState(false)
  const [confRec, setConfRec] = useState(false)

  function flash(msg: string, ok = true) {
    setToast({ msg, ok })
    setTimeout(() => setToast(null), 3000)
  }

  function set<K extends keyof Prefs>(k: K, v: Prefs[K]) {
    setPrefs(p => ({ ...p, [k]: v })); setDirty(true)
  }

  function saveAll() {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
    setDirty(false)
    flash('Preferences saved successfully.')
  }

  function changePassword(e: React.FormEvent) {
    e.preventDefault(); setPwErr('')
    if (curPw !== 'Paimana@2024') { setPwErr('Current password is incorrect.'); return }
    if (newPw.length < 8) { setPwErr('New password must be at least 8 characters.'); return }
    if (newPw !== conPw) { setPwErr('Passwords do not match.'); return }
    setCurPw(''); setNewPw(''); setConPw('')
    flash('Password updated. (Demo — not persisted to auth.)')
  }

  function handleReset() { resetToSeed(); setConfReset(false); flash('Projects reset to 17 seed projects.') }
  function clearScenarios() { localStorage.removeItem('paimana_scenarios_v1'); setConfScen(false); flash('Scenarios cleared.') }
  function clearRecs() { localStorage.removeItem('paimana_recommendations_v1'); setConfRec(false); flash('Recommendations cleared. Reload to regenerate.') }
  function handleLogout() { logout(); navigate('/login') }

  const storageKeys = ['paimana_projects_v2', 'paimana_scenarios_v1', 'paimana_recommendations_v1', PREFS_KEY]
  const totalBytes = storageKeys.reduce((s, k) => s + new Blob([localStorage.getItem(k) ?? '']).size, 0)

  return (
    <div className="p-5 lg:p-7 max-w-4xl">
      {toast && <Toast msg={toast.msg} ok={toast.ok} />}

      <div className="mb-6">
        <h1 className="text-white text-xl font-bold">Settings</h1>
        <p className="text-slate-400 text-sm mt-0.5">Manage your profile, preferences, notifications and application data</p>
      </div>

      <div className="flex gap-6">
        {/* Sidebar */}
        <nav className="shrink-0 w-48 space-y-0.5">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setTab(id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-left transition-all ${tab === id ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/40'}`}>
              <Icon className="w-4 h-4 shrink-0" />{label}
              {tab === id && <ChevronRight className="w-3 h-3 ml-auto" />}
            </button>
          ))}
          <div className="pt-3 mt-3 border-t border-slate-700/50">
            <button onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all">
              <LogOut className="w-4 h-4 shrink-0" /> Sign Out
            </button>
          </div>
        </nav>

        {/* Content */}
        <div className="flex-1 min-w-0 space-y-4">

          {/* ── PROFILE ── */}
          {tab === 'profile' && <>
            <Card>
              <CardTitle icon={User} label="Account Information" />
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-blue-600 flex items-center justify-center text-white text-xl font-bold shrink-0">
                  {name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'U'}
                </div>
                <div>
                  <div className="text-white font-semibold">{name}</div>
                  <div className="text-slate-400 text-sm">{user?.email}</div>
                  <div className="text-slate-500 text-xs">{role}</div>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 text-xs mb-1.5">Display Name</label>
                  <input className={inp} value={name} onChange={e => setName(e.target.value)} placeholder="Your full name" />
                </div>
                <div>
                  <label className="block text-slate-400 text-xs mb-1.5">Role / Designation</label>
                  <input className={inp} value={role} onChange={e => setRole(e.target.value)} placeholder="e.g. Portfolio Director" />
                </div>
                <div>
                  <label className="block text-slate-400 text-xs mb-1.5">Email Address</label>
                  <input className={`${inp} opacity-50 cursor-not-allowed`} value={user?.email ?? ''} disabled />
                </div>
                <div>
                  <label className="block text-slate-400 text-xs mb-1.5">Organisation</label>
                  <input className={inp} value={org} onChange={e => setOrg(e.target.value)} />
                </div>
              </div>
              <button onClick={() => flash('Profile saved locally.')}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-white text-sm font-semibold transition-all">
                <Save className="w-4 h-4" /> Save Profile
              </button>
              <div className="bg-amber-500/5 border border-amber-500/20 rounded-lg px-4 py-3 text-xs text-amber-300/80 flex items-center gap-2">
                <Shield className="w-3.5 h-3.5 shrink-0" />
                Demo mode — profile changes are stored locally and do not affect authentication.
              </div>
            </Card>

            <Card>
              <CardTitle icon={Lock} label="Change Password" />
              <form onSubmit={changePassword} className="space-y-3">
                <div>
                  <label className="block text-slate-400 text-xs mb-1.5">Current Password</label>
                  <div className="relative">
                    <input type={showPw ? 'text' : 'password'} value={curPw} onChange={e => { setCurPw(e.target.value); setPwErr('') }}
                      className={`${inp} pr-10`} placeholder="Current password" />
                    <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200">
                      {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 text-xs mb-1.5">New Password</label>
                    <input type={showPw ? 'text' : 'password'} value={newPw} onChange={e => { setNewPw(e.target.value); setPwErr('') }} className={inp} placeholder="Min 8 chars" />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-xs mb-1.5">Confirm Password</label>
                    <input type={showPw ? 'text' : 'password'} value={conPw} onChange={e => { setConPw(e.target.value); setPwErr('') }} className={inp} placeholder="Repeat new password" />
                  </div>
                </div>
                {pwErr && <div className="text-red-400 text-xs flex items-center gap-1.5 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2"><AlertCircle className="w-3.5 h-3.5 shrink-0" />{pwErr}</div>}
                <div className="text-slate-500 text-xs">Demo current password: <span className="font-mono text-slate-400">Paimana@2024</span></div>
                <button type="submit" className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-white text-sm font-semibold transition-all">
                  <Lock className="w-3.5 h-3.5" /> Update Password
                </button>
              </form>
            </Card>
          </>}

          {/* ── NOTIFICATIONS ── */}
          {tab === 'notifications' && <Card>
            <CardTitle icon={Bell} label="Notification Preferences" />
            <Row label="High-risk project alerts" sub="Alert when risk score exceeds threshold" value={prefs.notifHighRisk} onChange={v => set('notifHighRisk', v)} />
            <Row label="Schedule delay alerts" sub="Alert when predicted delay exceeds threshold" value={prefs.notifDelays} onChange={v => set('notifDelays', v)} />
            <Row label="Budget overrun alerts" sub="Alert when predicted overrun exceeds threshold" value={prefs.notifBudget} onChange={v => set('notifBudget', v)} />
            <Row label="Weekly report reminders" sub="Reminder to generate weekly portfolio report" value={prefs.notifReports} onChange={v => set('notifReports', v)} />
            <div className="bg-blue-600/5 border border-blue-500/20 rounded-lg px-4 py-3 text-xs text-slate-400">
              Notifications appear as badges in the header. Email/push requires Supabase integration.
            </div>
          </Card>}

          {/* ── DISPLAY ── */}
          {tab === 'display' && <Card>
            <CardTitle icon={Moon} label="Display Preferences" />
            <Row label="Compact table rows" sub="Reduce padding in tables" value={prefs.compactMode} onChange={v => set('compactMode', v)} />
            <Row label="UI animations" sub="Smooth transitions and hover effects" value={prefs.showAnimations} onChange={v => set('showAnimations', v)} />
            <Row label="Auto-refresh analytics" sub="Recalculate predictions on every page load" value={prefs.autoRefresh} onChange={v => set('autoRefresh', v)} />
            <div className="border-t border-slate-700/50 pt-3 space-y-3">
              <div className="flex items-center justify-between"><div className="text-slate-200 text-sm">Currency</div><span className="text-slate-300 text-sm bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-lg">₹ Crore (INR)</span></div>
              <div className="flex items-center justify-between"><div className="text-slate-200 text-sm">Locale</div><span className="text-slate-300 text-sm bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-lg">en-IN</span></div>
              <div className="flex items-center justify-between"><div className="text-slate-200 text-sm">Theme</div><span className="text-slate-300 text-sm bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-lg flex items-center gap-2"><Moon className="w-3.5 h-3.5 text-blue-400" />Dark Navy</span></div>
            </div>
          </Card>}

          {/* ── THRESHOLDS ── */}
          {tab === 'thresholds' && <Card>
            <CardTitle icon={AlertCircle} label="Alert Thresholds" />
            <p className="text-slate-500 text-xs">Controls when projects get flagged in notifications and risk views.</p>
            {[
              { label: 'Risk score threshold', sub: 'Projects above this score flagged as high risk (0–100)', key: 'riskThreshold' as const, min: 10, max: 90, unit: '/ 100' },
              { label: 'Schedule delay threshold', sub: 'Alert when predicted delay exceeds this', key: 'delayThresholdMonths' as const, min: 1, max: 24, unit: 'months' },
              { label: 'Budget overrun threshold', sub: 'Alert when overrun exceeds this percentage', key: 'overrunThresholdPct' as const, min: 1, max: 50, unit: '%' },
            ].map(({ label, sub, key, min, max, unit }) => (
              <div key={key} className="flex items-center justify-between gap-4 py-2 border-b border-slate-700/30 last:border-0">
                <div><div className="text-slate-200 text-sm">{label}</div><div className="text-slate-500 text-xs mt-0.5">{sub}</div></div>
                <div className="flex items-center gap-2 shrink-0">
                  <input type="number" min={min} max={max} value={prefs[key]}
                    onChange={e => { const v = Number(e.target.value); if (v >= min && v <= max) set(key, v) }}
                    className="w-20 px-3 py-1.5 bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-200 text-center focus:outline-none focus:border-blue-500" />
                  <span className="text-slate-400 text-xs">{unit}</span>
                </div>
              </div>
            ))}
            {/* Live preview */}
            <div className="bg-slate-800/40 rounded-xl p-4">
              <div className="text-slate-400 text-xs font-medium mb-3">Live preview — projects currently triggering:</div>
              {[
                { label: `Delayed projects`, count: projects.filter(p => p.status === 'Delayed').length, color: 'text-amber-400' },
                { label: `Overspend > ${prefs.overrunThresholdPct}%`, count: projects.filter(p => ((p.actualExpenditure / p.allocatedBudget) - 1) * 100 > prefs.overrunThresholdPct).length, color: 'text-red-400' },
                { label: `High-risk (risk ≥ ${prefs.riskThreshold})`, count: projects.filter(p => p.risk === 'High' || p.risk === 'Critical').length, color: 'text-red-400' },
              ].map(({ label, count, color }) => (
                <div key={label} className="flex items-center justify-between text-xs py-1">
                  <span className="text-slate-400">{label}</span>
                  <span className={`font-bold ${color}`}>{count} project{count !== 1 ? 's' : ''}</span>
                </div>
              ))}
            </div>
          </Card>}

          {/* ── DATA ── */}
          {tab === 'data' && <>
            <Card>
              <CardTitle icon={Database} label="Storage Usage" />
              <div className="grid grid-cols-2 gap-3">
                {storageKeys.map(k => {
                  const bytes = new Blob([localStorage.getItem(k) ?? '']).size
                  return (
                    <div key={k} className="bg-slate-800/40 rounded-lg px-3 py-2.5">
                      <div className="text-slate-500 text-[10px] font-mono truncate">{k}</div>
                      <div className="text-slate-200 text-sm font-medium mt-0.5">{bytes > 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${bytes} B`}</div>
                    </div>
                  )
                })}
              </div>
              <div className="text-slate-500 text-xs">Total: <span className="text-slate-300 font-medium">{totalBytes > 1024 ? `${(totalBytes / 1024).toFixed(1)} KB` : `${totalBytes} B`}</span></div>
            </Card>

            <Card>
              <CardTitle icon={RefreshCw} label="Reset Project Data" />
              <p className="text-slate-400 text-sm">Restores all 17 original seed projects. Any added/edited projects will be lost.</p>
              {!confReset
                ? <button onClick={() => setConfReset(true)} className="flex items-center gap-2 px-4 py-2 bg-red-600/15 border border-red-500/30 rounded-lg text-red-400 text-sm hover:bg-red-600/25 transition-all"><RefreshCw className="w-4 h-4" /> Reset to Seed Data</button>
                : <div className="flex items-center gap-3"><span className="text-amber-400 text-sm">Cannot be undone. Confirm?</span><button onClick={handleReset} className="px-4 py-2 bg-red-600 hover:bg-red-500 rounded-lg text-white text-sm font-semibold">Yes, Reset</button><button onClick={() => setConfReset(false)} className="px-4 py-2 bg-slate-700/60 rounded-lg text-slate-300 text-sm">Cancel</button></div>
              }
            </Card>

            <Card>
              <CardTitle icon={Trash2} label="Clear Stored Data" />
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-700/40">
                  <div><div className="text-slate-200 text-sm">Simulation Scenarios</div><div className="text-slate-500 text-xs mt-0.5">Remove all saved What-if scenarios.</div></div>
                  {!confScen
                    ? <button onClick={() => setConfScen(true)} className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800/60 border border-slate-700/60 rounded-lg text-slate-400 text-xs hover:border-red-500/40 hover:text-red-400 transition-all shrink-0"><Trash2 className="w-3.5 h-3.5" /> Clear</button>
                    : <div className="flex gap-2 shrink-0"><button onClick={clearScenarios} className="px-3 py-1.5 bg-red-600 hover:bg-red-500 rounded-lg text-white text-xs font-semibold">Confirm</button><button onClick={() => setConfScen(false)} className="px-3 py-1.5 bg-slate-700/60 rounded-lg text-slate-300 text-xs">Cancel</button></div>
                  }
                </div>
                <div className="flex items-start justify-between gap-4">
                  <div><div className="text-slate-200 text-sm">Recommendation History</div><div className="text-slate-500 text-xs mt-0.5">Remove all saved recommendations.</div></div>
                  {!confRec
                    ? <button onClick={() => setConfRec(true)} className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800/60 border border-slate-700/60 rounded-lg text-slate-400 text-xs hover:border-red-500/40 hover:text-red-400 transition-all shrink-0"><Trash2 className="w-3.5 h-3.5" /> Clear</button>
                    : <div className="flex gap-2 shrink-0"><button onClick={clearRecs} className="px-3 py-1.5 bg-red-600 hover:bg-red-500 rounded-lg text-white text-xs font-semibold">Confirm</button><button onClick={() => setConfRec(false)} className="px-3 py-1.5 bg-slate-700/60 rounded-lg text-slate-300 text-xs">Cancel</button></div>
                  }
                </div>
              </div>
            </Card>

            <Card>
              <CardTitle icon={Shield} label="Supabase Integration" />
              <p className="text-slate-400 text-sm">Connect to production database for multi-user auth and cloud persistence.</p>
              <div className="bg-slate-800/60 border border-slate-700/40 rounded-xl p-4 font-mono text-xs space-y-1 text-slate-400">
                <div><span className="text-blue-400">VITE_SUPABASE_URL</span>=https://your-project.supabase.co</div>
                <div><span className="text-blue-400">VITE_SUPABASE_ANON_KEY</span>=your-anon-key</div>
              </div>
              <div className="flex items-center gap-2 text-slate-500 text-xs bg-slate-800/40 border border-slate-700/40 rounded-lg px-3 py-2">
                <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" /> Status: Not configured — running in demo mode
              </div>
            </Card>
          </>}

          {/* ── ABOUT ── */}
          {tab === 'about' && <Card>
            <div className="flex items-center gap-4 pb-4 border-b border-slate-700/40">
              <div className="w-14 h-14 rounded-xl bg-blue-600 flex items-center justify-center shrink-0">
                <span className="text-white font-black text-xl">P</span>
              </div>
              <div>
                <div className="text-white font-bold text-lg">PAIMANA</div>
                <div className="text-blue-400 text-xs">Predictive Infrastructure Intelligence</div>
                <div className="text-slate-500 text-xs mt-1">Phases 1–5 MVP · Hackathon Build</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                ['Version', 'Phase 5 MVP'], ['Framework', 'React 19 + Vite 8'], ['Language', 'TypeScript 7'],
                ['Styling', 'Tailwind CSS v4'], ['Charts', 'Recharts 3'], ['Icons', 'Lucide React'],
                ['PDF Export', 'jsPDF + html2canvas'], ['Persistence', 'localStorage'],
                ['Auth', 'Demo mode'], ['Analytics', 'Rule-based (Phase 2)'],
                ['Simulation', 'Rule-based (Phase 3)'], ['Recommendations', 'Rule-based (Phase 4)'],
              ].map(([l, v]) => (
                <div key={l} className="bg-slate-800/40 rounded-lg px-3 py-2.5">
                  <div className="text-slate-500 text-xs">{l}</div>
                  <div className="text-slate-200 text-sm font-medium mt-0.5">{v}</div>
                </div>
              ))}
            </div>
            <div className="bg-blue-600/5 border border-blue-500/20 rounded-lg px-4 py-3 text-xs text-slate-400 leading-relaxed">
              PAIMANA is a predictive analytics platform for government infrastructure portfolio management. All predictions use transparent, rule-based formulas — no black-box models.
            </div>
          </Card>}

          {/* Save button for pref tabs */}
          {(['notifications', 'display', 'thresholds'] as Tab[]).includes(tab) && (
            <div className="flex items-center gap-3 pt-1">
              <button onClick={saveAll} disabled={!dirty}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${dirty ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/20' : 'bg-slate-800/60 border border-slate-700/60 text-slate-500 cursor-default'}`}>
                <Save className="w-4 h-4" /> {dirty ? 'Save Changes' : 'All Saved'}
              </button>
              {dirty && <span className="text-amber-400 text-xs">Unsaved changes</span>}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
