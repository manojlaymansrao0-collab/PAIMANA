/**
 * Shared UI primitives reused across Phase 2 pages.
 */

import type { RiskFactor, Recommendation } from '../../../types/analytics'

// ─── Risk category badge ──────────────────────────────────────────────────────

const RISK_STYLES: Record<string, { badge: string; bar: string; ring: string }> = {
  Low:    { badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30', bar: 'bg-emerald-500', ring: 'bg-emerald-500/20' },
  Medium: { badge: 'bg-amber-500/15  text-amber-400  border-amber-500/30',    bar: 'bg-amber-500',   ring: 'bg-amber-500/20'   },
  High:   { badge: 'bg-red-500/15    text-red-400    border-red-500/30',       bar: 'bg-red-500',     ring: 'bg-red-500/20'     },
}

export function RiskBadge({ category, score }: { category: 'Low' | 'Medium' | 'High'; score?: number }) {
  const s = RISK_STYLES[category] ?? RISK_STYLES.Low
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2 py-0.5 rounded border ${s.badge}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.bar}`} />
      {category}{score !== undefined ? ` · ${score}` : ''}
    </span>
  )
}

// ─── Risk score gauge ─────────────────────────────────────────────────────────

export function RiskGauge({ score }: { score: number }) {
  const pct = Math.min(score, 100)
  const color = score <= 30 ? '#10b981' : score <= 60 ? '#f59e0b' : '#ef4444'
  const category = score <= 30 ? 'Low' : score <= 60 ? 'Medium' : 'High'

  // Simple arc using SVG viewBox 0 0 100 60, semicircle
  const r = 42
  const cx = 50, cy = 54
  const arc = (pct / 100) * Math.PI
  const x = cx - r * Math.cos(arc)
  const y = cy - r * Math.sin(arc)
  const pathD = `M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`
  const fillD = `M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)}`

  return (
    <div className="flex flex-col items-center gap-1">
      <svg viewBox="0 0 100 60" className="w-32 h-20">
        <path d={pathD} fill="none" stroke="#1e3a5f" strokeWidth="10" strokeLinecap="round" />
        <path d={fillD} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" />
        <text x="50" y="52" textAnchor="middle" fill="white" fontSize="16" fontWeight="bold">{score}</text>
      </svg>
      <span className="text-xs font-semibold" style={{ color }}>{category} Risk</span>
    </div>
  )
}

// ─── Risk factor breakdown bars ───────────────────────────────────────────────

export function RiskFactorBars({ factors }: { factors: RiskFactor[] }) {
  return (
    <div className="space-y-3">
      {factors.map((f) => {
        const pct = Math.round((f.contribution / 100) * 100)
        const color = f.contribution >= 20 ? '#ef4444' : f.contribution >= 10 ? '#f59e0b' : '#3b82f6'
        return (
          <div key={f.label}>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-300 font-medium">{f.label}</span>
              <span className="text-slate-400">{f.contribution} pts</span>
            </div>
            <div className="w-full bg-slate-700/50 rounded-full h-1.5">
              <div className="h-1.5 rounded-full transition-all" style={{ width: `${pct}%`, background: color }} />
            </div>
            <div className="text-slate-500 text-[10px] mt-0.5">{f.description}</div>
          </div>
        )
      })}
    </div>
  )
}

// ─── Recommendation card ──────────────────────────────────────────────────────

const REC_STYLE: Record<string, string> = {
  High:   'border-red-500/30 bg-red-500/5',
  Medium: 'border-amber-500/30 bg-amber-500/5',
  Low:    'border-emerald-500/30 bg-emerald-500/5',
}
const REC_BADGE: Record<string, string> = {
  High:   'bg-red-500/20 text-red-400',
  Medium: 'bg-amber-500/20 text-amber-400',
  Low:    'bg-emerald-500/20 text-emerald-400',
}

export function RecommendationCard({ rec }: { rec: Recommendation }) {
  return (
    <div className={`border rounded-xl p-4 ${REC_STYLE[rec.priority]}`}>
      <div className="flex items-start gap-3">
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded mt-0.5 shrink-0 ${REC_BADGE[rec.priority]}`}>
          {rec.priority}
        </span>
        <div>
          <div className="text-white text-sm font-semibold mb-1">{rec.title}</div>
          <div className="text-slate-400 text-xs leading-relaxed">{rec.detail}</div>
        </div>
      </div>
    </div>
  )
}

// ─── Section title ────────────────────────────────────────────────────────────

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-white font-semibold text-base mb-4 flex items-center gap-2">
      <span className="w-1 h-5 bg-blue-500 rounded-full inline-block" />
      {children}
    </h2>
  )
}

// ─── KPI card ─────────────────────────────────────────────────────────────────

export function KpiCard({
  icon: Icon, label, value, sub, accent, warning,
}: {
  icon: React.ElementType; label: string; value: string; sub?: string; accent: string; warning?: boolean
}) {
  return (
    <div className={`bg-[#0d1829] border rounded-xl p-5 hover:border-slate-600/70 transition-all duration-200 ${warning ? 'border-red-500/30' : 'border-slate-700/50'}`}>
      <div className="mb-4">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${accent}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
      <div className={`text-2xl font-bold mb-1 ${warning ? 'text-red-400' : 'text-white'}`}>{value}</div>
      <div className="text-slate-400 text-sm">{label}</div>
      {sub && <div className="text-slate-500 text-xs mt-1">{sub}</div>}
    </div>
  )
}

// ─── Custom recharts tooltip ──────────────────────────────────────────────────

export function ChartTooltip({ active, payload, label, isCurrency = false }: {
  active?: boolean
  payload?: Array<{ name: string; value: number; color: string }>
  label?: string
  isCurrency?: boolean
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[#0d1829] border border-slate-700 rounded-lg px-3 py-2.5 shadow-xl text-xs">
      {label && <p className="text-slate-400 mb-1.5 font-medium truncate max-w-[200px]">{label}</p>}
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2 mb-0.5">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ background: p.color }} />
          <span className="text-slate-300">{p.name}:</span>
          <span className="text-white font-semibold">
            {isCurrency
              ? `₹${Number(p.value).toLocaleString('en-IN')} Cr`
              : typeof p.value === 'number' && Math.abs(p.value) < 500
              ? `${p.value}%`
              : `${p.value}`}
          </span>
        </div>
      ))}
    </div>
  )
}
