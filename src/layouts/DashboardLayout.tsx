import {
  Activity, AlertTriangle, BarChart3, Bell, BrainCircuit, Building2,
  CheckCircle2, ChevronDown, FileText, Gauge, LayoutDashboard,
  LogOut, Menu, Search, Settings, ShieldAlert, Shuffle, TrendingDown, X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useFilter } from '../context/FilterContext'
import { useProjects } from '../context/ProjectContext'
import { getAllAnalytics } from '../modules/phase2/analytics/engine'
import { formatCrore } from '../data/projects'

const NAV = [
  { to: '/dashboard/overview', icon: LayoutDashboard, label: 'Overview' },
  { to: '/dashboard/projects', icon: Building2, label: 'Infrastructure Projects' },
  { to: '/dashboard/analytics', icon: BarChart3, label: 'Predictive Analytics' },
  { to: '/dashboard/risk', icon: ShieldAlert, label: 'Risk Monitoring' },
  { to: '/dashboard/simulation', icon: Shuffle, label: 'What-if Simulation' },
  { to: '/dashboard/ai', icon: BrainCircuit, label: 'AI Recommendations' },
  { to: '/dashboard/reports', icon: FileText, label: 'Reports' },
  { to: '/dashboard/settings', icon: Settings, label: 'Settings' },
]

const PERIODS = ['FY 2025–26', 'FY 2024–25', 'FY 2023–24', 'All Years']

export default function DashboardLayout() {
  const { user, logout } = useAuth()
  const { projects } = useProjects()
  const { setSearch, filter } = useFilter()
  const navigate = useNavigate()

  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [periodOpen, setPeriodOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [period, setPeriod] = useState(PERIODS[0])
  const [readIds, setReadIds] = useState<Set<string>>(new Set())

  function handleLogout() { logout(); navigate('/login') }

  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })

  // ── Generate live notifications from analytics ────────────────────────────
  const notifications = useMemo(() => {
    const analytics = getAllAnalytics(projects)
    const items: { id: string; type: 'critical' | 'warning' | 'info'; title: string; detail: string; link: string }[] = []

    analytics
      .filter((a) => a.riskScore >= 60)
      .sort((a, b) => b.riskScore - a.riskScore)
      .slice(0, 4)
      .forEach((a) => {
        items.push({
          id: `risk-${a.project.id}`,
          type: 'critical',
          title: `High Risk: ${a.project.name.slice(0, 35)}…`,
          detail: `Risk score ${a.riskScore}/100 · ${a.riskCategory} risk`,
          link: '/dashboard/risk',
        })
      })

    analytics
      .filter((a) => a.costOverrunPct > 10)
      .sort((a, b) => b.costOverrunPct - a.costOverrunPct)
      .slice(0, 3)
      .forEach((a) => {
        items.push({
          id: `overrun-${a.project.id}`,
          type: 'warning',
          title: `Budget Overrun: ${a.project.name.slice(0, 30)}…`,
          detail: `+${a.costOverrunPct.toFixed(1)}% · Predicted ${formatCrore(a.predictedFinalCost)}`,
          link: '/dashboard/analytics',
        })
      })

    analytics
      .filter((a) => a.scheduleDelayDays > 90)
      .sort((a, b) => b.scheduleDelayDays - a.scheduleDelayDays)
      .slice(0, 3)
      .forEach((a) => {
        items.push({
          id: `delay-${a.project.id}`,
          type: 'warning',
          title: `Schedule Delay: ${a.project.name.slice(0, 30)}…`,
          detail: `+${Math.round(a.scheduleDelayDays / 30)} months behind plan`,
          link: '/dashboard/risk',
        })
      })

    // Completed project info
    analytics
      .filter((a) => a.project.status === 'Completed')
      .forEach((a) => {
        items.push({
          id: `done-${a.project.id}`,
          type: 'info',
          title: `Completed: ${a.project.name.slice(0, 35)}…`,
          detail: `Final cost ${formatCrore(a.project.actualExpenditure)} · 100%`,
          link: '/dashboard/projects',
        })
      })

    return items
  }, [projects])

  const unreadCount = notifications.filter((n) => !readIds.has(n.id)).length

  function handleNotifClick(link: string) {
    // Mark all as read
    setReadIds(new Set(notifications.map((n) => n.id)))
    setNotifOpen(false)
    navigate(link)
  }

  function markAllRead() {
    setReadIds(new Set(notifications.map((n) => n.id)))
  }

  const NOTIF_ICON: Record<string, React.ElementType> = {
    critical: AlertTriangle,
    warning: TrendingDown,
    info: CheckCircle2,
  }
  const NOTIF_COLOR: Record<string, string> = {
    critical: 'text-red-400 bg-red-500/15',
    warning: 'text-amber-400 bg-amber-500/15',
    info: 'text-emerald-400 bg-emerald-500/15',
  }

  return (
    <div className="flex h-screen bg-[#0B1220] text-slate-200 overflow-hidden">
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/60 z-20 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}
      {/* Close dropdowns on outside click */}
      {(notifOpen || profileOpen || periodOpen) && (
        <div className="fixed inset-0 z-10" onClick={() => { setNotifOpen(false); setProfileOpen(false); setPeriodOpen(false) }} />
      )}

      {/* Sidebar */}
      <aside className={`fixed lg:static inset-y-0 left-0 z-30 w-64 bg-[#0d1829] border-r border-slate-700/50 flex flex-col transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="flex items-center justify-between px-5 py-5 border-b border-slate-700/50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center shadow-lg">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="text-white font-bold text-base tracking-wide">PAIMANA</div>
              <div className="text-slate-400 text-[10px] leading-tight">Predictive Intelligence</div>
            </div>
          </div>
          <button className="lg:hidden text-slate-400 hover:text-white" onClick={() => setSidebarOpen(false)}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
          {NAV.map(({ to, icon: Icon, label }) => (
            <NavLink key={to} to={to} onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${isActive
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/40'}`
              }>
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-700/50">
          <button onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all">
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="bg-[#0d1829] border-b border-slate-700/50 px-4 lg:px-6 py-3 flex items-center gap-4 shrink-0">
          <button className="lg:hidden text-slate-400 hover:text-white" onClick={() => setSidebarOpen(true)}>
            <Menu className="w-5 h-5" />
          </button>

          <div className="hidden sm:block">
            <div className="text-white font-semibold text-sm">Welcome back, {user?.name}</div>
            <div className="text-slate-400 text-xs">{today}</div>
          </div>

          <div className="flex-1" />

          {/* Search */}
          <div className="relative hidden md:flex items-center">
            <Search className="absolute left-3 w-4 h-4 text-slate-400" />
            <input type="text" value={filter.search}
              onChange={(e) => { setSearch(e.target.value); if (e.target.value) navigate('/dashboard/projects') }}
              placeholder="Search projects…"
              className="pl-9 pr-4 py-1.5 bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 w-52 transition-all" />
          </div>

          {/* Period selector */}
          <div className="relative z-20">
            <button onClick={() => { setPeriodOpen(!periodOpen); setNotifOpen(false); setProfileOpen(false) }}
              className="flex items-center gap-2 px-3 py-1.5 bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-300 hover:border-blue-500/50 transition-all">
              <Gauge className="w-4 h-4 text-blue-400" />
              <span className="hidden sm:inline">{period}</span>
              <ChevronDown className="w-3 h-3" />
            </button>
            {periodOpen && (
              <div className="absolute right-0 top-full mt-1 bg-[#0d1829] border border-slate-700 rounded-lg shadow-xl z-50 min-w-[160px]">
                {PERIODS.map((p) => (
                  <button key={p} onClick={() => { setPeriod(p); setPeriodOpen(false) }}
                    className={`w-full text-left px-4 py-2 text-sm transition-colors ${p === period ? 'text-blue-400 bg-blue-600/10' : 'text-slate-300 hover:bg-slate-700/40'}`}>
                    {p}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Notifications */}
          <div className="relative z-20">
            <button
              onClick={() => { setNotifOpen(!notifOpen); setProfileOpen(false); setPeriodOpen(false) }}
              className="relative p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700/40 transition-all">
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-red-500 rounded-full text-white text-[10px] font-bold flex items-center justify-center px-1">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {/* Notification panel */}
            {notifOpen && (
              <div className="absolute right-0 top-full mt-2 w-96 bg-[#0d1829] border border-slate-700 rounded-xl shadow-2xl z-50 max-h-[480px] flex flex-col">
                {/* Panel header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700/50">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-blue-400" />
                    <span className="text-white font-semibold text-sm">Notifications</span>
                    {unreadCount > 0 && (
                      <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{unreadCount}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {unreadCount > 0 && (
                      <button onClick={markAllRead} className="text-blue-400 text-xs hover:text-blue-300 transition-colors">
                        Mark all read
                      </button>
                    )}
                    <button onClick={() => setNotifOpen(false)} className="text-slate-400 hover:text-white p-0.5">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Notification list */}
                <div className="overflow-y-auto flex-1">
                  {notifications.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-10 text-slate-500">
                      <Bell className="w-8 h-8 mb-2 opacity-30" />
                      <p className="text-sm">No notifications</p>
                    </div>
                  ) : (
                    notifications.map((n) => {
                      const Icon = NOTIF_ICON[n.type] ?? Bell
                      const isUnread = !readIds.has(n.id)
                      return (
                        <button key={n.id}
                          onClick={() => handleNotifClick(n.link)}
                          className={`w-full flex items-start gap-3 px-4 py-3 hover:bg-slate-800/50 transition-colors border-b border-slate-700/30 text-left ${isUnread ? 'bg-blue-600/5' : ''}`}>
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${NOTIF_COLOR[n.type]}`}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <span className={`text-xs font-semibold leading-tight ${isUnread ? 'text-white' : 'text-slate-300'}`}>{n.title}</span>
                              {isUnread && <span className="w-2 h-2 bg-blue-500 rounded-full shrink-0 mt-1" />}
                            </div>
                            <p className="text-slate-500 text-[11px] mt-0.5 truncate">{n.detail}</p>
                          </div>
                        </button>
                      )
                    })
                  )}
                </div>

                {/* Footer */}
                <div className="border-t border-slate-700/50 px-4 py-2.5">
                  <button onClick={() => { navigate('/dashboard/risk'); setNotifOpen(false) }}
                    className="text-blue-400 text-xs hover:text-blue-300 transition-colors w-full text-center">
                    View all in Risk Monitoring →
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Profile */}
          <div className="relative z-20">
            <button onClick={() => { setProfileOpen(!profileOpen); setNotifOpen(false); setPeriodOpen(false) }}
              className="flex items-center gap-2 p-1 rounded-lg hover:bg-slate-700/40 transition-all">
              <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold">
                {user?.avatar}
              </div>
              <div className="hidden sm:block text-left">
                <div className="text-white text-xs font-medium">{user?.name}</div>
                <div className="text-slate-400 text-[10px]">{user?.role}</div>
              </div>
              <ChevronDown className="w-3 h-3 text-slate-400 hidden sm:block" />
            </button>
            {profileOpen && (
              <div className="absolute right-0 top-full mt-1 bg-[#0d1829] border border-slate-700 rounded-lg shadow-xl z-50 w-48">
                <div className="px-4 py-3 border-b border-slate-700">
                  <div className="text-white text-sm font-medium">{user?.name}</div>
                  <div className="text-slate-400 text-xs mt-0.5">{user?.email}</div>
                </div>
                <button onClick={() => { navigate('/dashboard/settings'); setProfileOpen(false) }}
                  className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-700/40 transition-colors">
                  <Settings className="w-4 h-4" /> Settings
                </button>
                <button onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-red-400 hover:bg-red-500/10 transition-colors">
                  <LogOut className="w-4 h-4" /> Sign out
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
