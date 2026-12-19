import { Activity, AlertCircle, Eye, EyeOff, Lock, Mail, Shield } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const DEMO_EMAIL = 'demo@paimana.gov.in'
const DEMO_PASSWORD = 'Paimana@2024'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim()) { setError('Email is required.'); return }
    if (!password) { setError('Password is required.'); return }
    setError(null)
    setLoading(true)
    const result = await login(email, password)
    setLoading(false)
    if (result.success) navigate('/dashboard/overview')
    else setError(result.error ?? 'Login failed.')
  }

  return (
    <div className="min-h-screen bg-[#0B1220] flex">
      {/* Left branding panel */}
      <div className="hidden lg:flex lg:w-1/2 xl:w-3/5 bg-[#0d1829] flex-col justify-between p-12 relative overflow-hidden border-r border-slate-700/40">
        <div className="absolute inset-0 opacity-[0.03]"
          style={{ backgroundImage: 'linear-gradient(#3b82f6 1px,transparent 1px),linear-gradient(90deg,#3b82f6 1px,transparent 1px)', backgroundSize: '60px 60px' }} />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-600/8 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-indigo-600/6 rounded-full blur-3xl" />

        <div className="relative flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/30">
            <Activity className="w-7 h-7 text-white" />
          </div>
          <div>
            <div className="text-white text-2xl font-bold tracking-widest">PAIMANA</div>
            <div className="text-blue-400 text-xs font-medium tracking-wider uppercase">Predictive Infrastructure Intelligence</div>
          </div>
        </div>

        <div className="relative space-y-10">
          <div className="space-y-4">
            <h1 className="text-4xl xl:text-5xl font-bold text-white leading-tight">
              Anticipate Risks.<br />Optimize Investments.<br />
              <span className="text-blue-400">Deliver Infrastructure.</span>
            </h1>
            <p className="text-slate-400 text-lg leading-relaxed max-w-md">
              A unified platform for governments and agencies to monitor, forecast, and manage large-scale infrastructure portfolios with predictive intelligence.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 max-w-sm">
            {[
              { icon: '📊', label: 'Portfolio Analytics' },
              { icon: '⚠️', label: 'Risk Forecasting' },
              { icon: '🤖', label: 'AI Recommendations' },
              { icon: '📋', label: 'Automated Reports' },
            ].map(({ icon, label }) => (
              <div key={label} className="flex items-center gap-2 bg-slate-800/50 border border-slate-700/50 rounded-lg px-3 py-2">
                <span className="text-base">{icon}</span>
                <span className="text-slate-300 text-sm font-medium">{label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex items-center gap-2 text-slate-500 text-xs">
          <Shield className="w-4 h-4" />
          <span>Government-grade security · ISO 27001 compliant · Data residency in India</span>
        </div>
      </div>

      {/* Right login panel */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="text-white font-bold text-lg tracking-wide">PAIMANA</div>
              <div className="text-blue-400 text-xs">Predictive Infrastructure Intelligence</div>
            </div>
          </div>

          <div className="bg-[#0d1829] border border-slate-700/60 rounded-2xl p-8 shadow-2xl">
            <div className="mb-7">
              <h2 className="text-white text-2xl font-bold">Sign in</h2>
              <p className="text-slate-400 text-sm mt-1">Access your portfolio intelligence dashboard</p>
            </div>

            {/* Demo banner */}
            {/* /* { <div className="mb-5 bg-blue-600/10 border border-blue-500/30 rounded-lg px-4 py-3">
              <div className="text-blue-300 text-xs font-semibold uppercase tracking-wide mb-1.5">?? Demo Access</div>
              <div className="text-slate-300 text-xs space-y-0.5">
                <div>Email: <span className="text-blue-300 font-mono">{DEMO_EMAIL}</span></div>
                <div>Password: <span className="text-blue-300 font-mono">{DEMO_PASSWORD}</span></div>
              </div>
              <button type="button"
                onClick={() => { setEmail(DEMO_EMAIL); setPassword(DEMO_PASSWORD); setError(null) }}
                className="mt-2.5 text-xs text-blue-400 hover:text-blue-300 underline">
                Auto-fill credentials
              </button>
            </div> } */ */}

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <div>
                <label className="block text-slate-300 text-sm font-medium mb-1.5">Email address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type="email" value={email}
                    onChange={(e) => { setEmail(e.target.value); setError(null) }}
                    placeholder="you@organization.gov.in"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 transition-all" />
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-1.5">
                  <label className="text-slate-300 text-sm font-medium">Password</label>
                  <button type="button" className="text-blue-400 text-xs hover:text-blue-300">Forgot password?</button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type={showPassword ? 'text' : 'password'} value={password}
                    onChange={(e) => { setPassword(e.target.value); setError(null) }}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 transition-all" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200">
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input id="remember" type="checkbox" checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-600 bg-slate-800 accent-blue-500" />
                <label htmlFor="remember" className="text-slate-400 text-sm select-none cursor-pointer">Remember me</label>
              </div>

              {error && (
                <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2.5">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span className="text-red-400 text-xs">{error}</span>
                </div>
              )}

              <button type="submit" disabled={loading}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 disabled:cursor-not-allowed rounded-lg text-white text-sm font-semibold transition-all shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2">
                {loading ? (
                  <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Signing in…</>
                ) : 'Sign in to PAIMANA'}
              </button>
            </form>
          </div>
          <p className="text-center text-slate-600 text-xs mt-6">DEMO MODE — Not connected to production systems.</p>
        </div>
      </div>
    </div>
  )
}

