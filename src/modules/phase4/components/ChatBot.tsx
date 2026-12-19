/**
 * PAIMANA AI Assistant – rule-based chatbot
 * Answers questions about the live project portfolio using pattern matching.
 * No external API. Responses are generated from actual project data.
 */

import { BrainCircuit, ChevronDown, Send, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useProjects } from '../../../context/ProjectContext'
import { useRecommendations } from '../../../context/RecommendationContext'
import { formatCrore } from '../../../data/projects'
import { getAllAnalytics, getPortfolioSummary } from '../../phase2/analytics/engine'

interface Message {
  id: string
  role: 'user' | 'bot'
  text: string
  time: string
}

function now() {
  return new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
}

// ─── Response engine ──────────────────────────────────────────────────────────

function generateResponse(input: string, ctx: ReturnType<typeof buildContext>): string {
  const q = input.toLowerCase().trim()

  // Greetings
  if (/^(hi|hello|hey|namaste|good\s*(morning|afternoon|evening))/.test(q)) {
    return `Hello! I'm PAIMANA AI Assistant. I can answer questions about your infrastructure portfolio — projects, risk scores, budget overruns, delays, and recommendations. Try asking:\n• "How many high-risk projects?"\n• "Which projects are delayed?"\n• "Show AP projects"\n• "What is the total budget?"`
  }

  // Help
  if (/help|what can you|capabilities|commands/.test(q)) {
    return `I can answer questions like:\n• Portfolio summary (budget, overrun, risk)\n• High / medium / low risk projects\n• Delayed or at-risk projects\n• State-wise or category-wise breakdown\n• Specific project details (type a project name)\n• Open recommendations count\n• Predicted costs and schedule delays`
  }

  // Total budget
  if (/total\s*budget|portfolio\s*budget|approved\s*budget/.test(q)) {
    return `The total approved portfolio budget is **${formatCrore(ctx.summary.totalBudget)}** across ${ctx.projects.length} projects.`
  }

  // Predicted cost / overrun
  if (/predicted|forecast|overrun|cost\s*overrun/.test(q)) {
    const pct = ((ctx.summary.predictedTotalCost / ctx.summary.totalBudget - 1) * 100).toFixed(1)
    return `Predicted final portfolio cost is **${formatCrore(ctx.summary.predictedTotalCost)}**, representing a **+${pct}%** overrun of **${formatCrore(ctx.summary.expectedOverrun)}** above the approved budget.`
  }

  // High risk count
  if (/high.risk|critical\s*project|most\s*risky/.test(q)) {
    const list = ctx.analytics.filter((a) => a.riskCategory === 'High').sort((a, b) => b.riskScore - a.riskScore)
    if (list.length === 0) return 'No projects are currently classified as High Risk.'
    return `**${list.length} High-Risk project${list.length > 1 ? 's' : ''}:**\n` +
      list.map((a) => `• ${a.project.name} (Score: ${a.riskScore}/100, ${a.project.state})`).join('\n')
  }

  // Delayed
  if (/delay|behind\s*schedule|late/.test(q)) {
    const list = ctx.projects.filter((p) => p.status === 'Delayed')
    if (list.length === 0) return 'No projects are currently delayed. Great news!'
    return `**${list.length} delayed project${list.length > 1 ? 's' : ''}:**\n` +
      list.map((p) => `• ${p.name} (${p.state})`).join('\n')
  }

  // At risk
  if (/at.risk|at risk/.test(q)) {
    const list = ctx.projects.filter((p) => p.status === 'At Risk')
    if (list.length === 0) return 'No projects are currently flagged as At Risk.'
    return `**${list.length} At-Risk project${list.length > 1 ? 's' : ''}:**\n` +
      list.map((p) => `• ${p.name} (${p.state})`).join('\n')
  }

  // Completed
  if (/complet/.test(q) && !/overall|percent|progress|completion\s*rate/.test(q)) {
    const list = ctx.projects.filter((p) => p.status === 'Completed')
    if (list.length === 0) return 'No projects are marked as Completed yet.'
    return `**${list.length} completed project${list.length > 1 ? 's' : ''}:**\n` +
      list.map((p) => `• ${p.name}`).join('\n')
  }

  // Overall completion
  if (/overall\s*completion|average\s*progress|completion\s*rate/.test(q)) {
    const avg = Math.round(ctx.projects.reduce((s, p) => s + p.completionPercentage, 0) / ctx.projects.length)
    return `The budget-weighted average completion across all ${ctx.projects.length} projects is **${avg}%**.`
  }

  // State-wise — AP specifically
  if (/andhra|andhra\s*pradesh|ap\s*projects/.test(q)) {
    const list = ctx.projects.filter((p) => p.state === 'Andhra Pradesh')
    if (list.length === 0) return 'No projects found for Andhra Pradesh in the current dataset.'
    const budget = list.reduce((s, p) => s + p.allocatedBudget, 0)
    return `**${list.length} Andhra Pradesh projects** (Total budget: ${formatCrore(budget)}):\n` +
      list.map((p) => `• ${p.name} — ${p.status} (${p.completionPercentage}% done)`).join('\n')
  }

  // State-wise — generic
  if (/projects? in |projects? from |state/.test(q)) {
    const states = [...new Set(ctx.projects.map((p) => p.state))].sort()
    const stateCounts = states.map((s) => {
      const ps = ctx.projects.filter((p) => p.state === s)
      return `• ${s}: ${ps.length} project${ps.length > 1 ? 's' : ''}`
    })
    return `**Projects by state:**\n${stateCounts.join('\n')}`
  }

  // Category
  if (/highway|railway|bridge|airport|water\s*infra/.test(q)) {
    const catMap: Record<string, string> = {
      highway: 'Highways', railway: 'Railways', bridge: 'Bridges',
      airport: 'Airports', water: 'Water Infrastructure',
    }
    const matched = Object.entries(catMap).find(([k]) => q.includes(k))
    if (matched) {
      const list = ctx.projects.filter((p) => p.category === matched[1])
      const budget = list.reduce((s, p) => s + p.allocatedBudget, 0)
      return `**${matched[1]} projects (${list.length})** — Budget: ${formatCrore(budget)}\n` +
        list.map((p) => `• ${p.name} (${p.state}) — ${p.completionPercentage}%`).join('\n')
    }
  }

  // Total projects count
  if (/how many|total\s*project|number\s*of\s*project|count/.test(q)) {
    return `There are **${ctx.projects.length} infrastructure projects** in the portfolio across ${new Set(ctx.projects.map((p) => p.state)).size} states and 5 categories.`
  }

  // Avg delay
  if (/average\s*delay|avg\s*delay|schedule\s*delay/.test(q)) {
    const months = Math.round(ctx.summary.avgScheduleDelayDays / 30)
    return `The average predicted schedule delay across the portfolio is **${months} months** (${Math.round(ctx.summary.avgScheduleDelayDays)} days).`
  }

  // Recommendations count
  if (/recommendation|how many rec|open rec/.test(q)) {
    const open = ctx.openRecs
    const total = ctx.totalRecs
    return `There are **${open} open recommendation${open !== 1 ? 's' : ''}** out of ${total} total. Visit the recommendations table above to review and act on them.`
  }

  // Specific project lookup by name
  const matchedProject = ctx.projects.find((p) =>
    p.name.toLowerCase().includes(q) || p.id.toLowerCase() === q
  )
  if (matchedProject) {
    const a = ctx.analytics.find((a) => a.project.id === matchedProject.id)
    return `**${matchedProject.name}**\n` +
      `📍 ${matchedProject.location}, ${matchedProject.state}\n` +
      `📁 ${matchedProject.category} · ${matchedProject.status}\n` +
      `💰 Budget: ${formatCrore(matchedProject.allocatedBudget)} · Spent: ${formatCrore(matchedProject.actualExpenditure)}\n` +
      `📊 Progress: ${matchedProject.completionPercentage}% (planned ${matchedProject.plannedCompletion}%)\n` +
      (a ? `⚠️ Risk Score: ${a.riskScore}/100 (${a.riskCategory})\n📅 Predicted end: ${a.predictedCompletionDate}` : '')
  }

  // Polavaram specifically
  if (/polavaram/.test(q)) {
    const p = ctx.projects.find((p) => p.name.toLowerCase().includes('polavaram'))
    if (p) {
      const a = ctx.analytics.find((a) => a.project.id === p.id)
      return `**${p.name}**\n📍 ${p.location}\n💰 Budget: ${formatCrore(p.allocatedBudget)}\n📊 Progress: ${p.completionPercentage}%\n⚠️ ${a ? `Risk: ${a.riskScore}/100 (${a.riskCategory})` : p.risk}`
    }
  }

  // Fallback
  return `I didn't quite catch that. Try asking:\n• "Show high-risk projects"\n• "AP projects"\n• "Total budget"\n• "Delayed projects"\n• "How many recommendations are open?"\n\nOr type part of a project name to look it up.`
}

function buildContext(projects: ReturnType<typeof useProjects>['projects'], recs: { status: string }[]) {
  const analytics = getAllAnalytics(projects)
  const summary = getPortfolioSummary(projects)
  return {
    projects,
    analytics,
    summary,
    openRecs: recs.filter((r) => r.status === 'Open').length,
    totalRecs: recs.length,
  }
}

// ─── Suggested prompts ────────────────────────────────────────────────────────

const SUGGESTIONS = [
  'Show AP projects',
  'High-risk projects',
  'Delayed projects',
  'Total budget',
  'Avg schedule delay',
  'How many recommendations?',
]

// ─── Component ────────────────────────────────────────────────────────────────

export default function ChatBot() {
  const { projects } = useProjects()
  const { recommendations } = useRecommendations()
  const [open, setOpen] = useState(false)
  const [minimized, setMinimized] = useState(false)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '0', role: 'bot', time: now(),
      text: `Hi! I'm PAIMANA Assistant 🤖\nAsk me anything about your infrastructure portfolio — budgets, risks, delays, or specific projects.`,
    },
  ])
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open && !minimized) bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, open, minimized])

  function send(text?: string) {
    const q = (text ?? input).trim()
    if (!q) return
    const ctx = buildContext(projects, recommendations)
    const userMsg: Message = { id: Date.now().toString(), role: 'user', text: q, time: now() }
    const botText = generateResponse(q, ctx)
    const botMsg: Message = { id: (Date.now() + 1).toString(), role: 'bot', text: botText, time: now() }
    setMessages((prev) => [...prev, userMsg, botMsg])
    setInput('')
  }

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  // Format bot text: bold **text**, newlines
  function formatText(text: string) {
    return text.split('\n').map((line, i) => {
      const parts = line.split(/\*\*(.*?)\*\*/g)
      return (
        <span key={i} className="block">
          {parts.map((part, j) =>
            j % 2 === 1 ? <strong key={j} className="text-white font-semibold">{part}</strong> : part
          )}
        </span>
      )
    })
  }

  return (
    <>
      {/* Floating button */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-6 right-6 z-50 w-14 h-14 bg-blue-600 hover:bg-blue-500 rounded-full shadow-2xl shadow-blue-600/40 flex items-center justify-center transition-all hover:scale-110 group">
          <BrainCircuit className="w-6 h-6 text-white" />
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-[#0B1220] animate-pulse" />
          <span className="absolute right-16 bg-[#0d1829] border border-slate-700 text-slate-200 text-xs px-2.5 py-1.5 rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
            PAIMANA Assistant
          </span>
        </button>
      )}

      {/* Chat window */}
      {open && (
        <div className={`fixed bottom-6 right-6 z-50 w-80 sm:w-96 bg-[#0d1829] border border-slate-700/60 rounded-2xl shadow-2xl flex flex-col transition-all duration-200 ${minimized ? 'h-14' : 'h-[520px]'}`}>

          {/* Header */}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-700/50 shrink-0 cursor-pointer"
            onClick={() => setMinimized(!minimized)}>
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shrink-0">
              <BrainCircuit className="w-4 h-4 text-white" />
            </div>
            <div className="flex-1">
              <div className="text-white text-sm font-semibold">PAIMANA Assistant</div>
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                <span className="text-emerald-400 text-[10px]">Online · Rule-Based AI</span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={(e) => { e.stopPropagation(); setMinimized(!minimized) }}
                className="p-1 text-slate-400 hover:text-white transition-colors">
                <ChevronDown className={`w-4 h-4 transition-transform ${minimized ? 'rotate-180' : ''}`} />
              </button>
              <button onClick={(e) => { e.stopPropagation(); setOpen(false) }}
                className="p-1 text-slate-400 hover:text-white transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {!minimized && (
            <>
              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
                {messages.map((m) => (
                  <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    {m.role === 'bot' && (
                      <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center shrink-0 mt-0.5 mr-2">
                        <BrainCircuit className="w-3 h-3 text-white" />
                      </div>
                    )}
                    <div className={`max-w-[80%] rounded-xl px-3 py-2.5 text-xs leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-blue-600 text-white rounded-br-sm'
                        : 'bg-slate-800/60 border border-slate-700/50 text-slate-300 rounded-bl-sm'
                    }`}>
                      {m.role === 'bot' ? formatText(m.text) : m.text}
                      <div className={`text-[10px] mt-1 ${m.role === 'user' ? 'text-blue-200/60' : 'text-slate-600'}`}>{m.time}</div>
                    </div>
                  </div>
                ))}
                <div ref={bottomRef} />
              </div>

              {/* Suggestions */}
              {messages.length <= 2 && (
                <div className="px-4 pb-2 flex flex-wrap gap-1.5">
                  {SUGGESTIONS.map((s) => (
                    <button key={s} onClick={() => send(s)}
                      className="text-[11px] bg-slate-800/60 border border-slate-700/60 text-blue-400 hover:border-blue-500/50 hover:bg-blue-600/10 px-2.5 py-1 rounded-lg transition-all">
                      {s}
                    </button>
                  ))}
                </div>
              )}

              {/* Input */}
              <div className="p-3 border-t border-slate-700/50 flex items-end gap-2 shrink-0">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKey}
                  rows={1}
                  placeholder="Ask about your portfolio…"
                  className="flex-1 bg-slate-800/60 border border-slate-700/60 rounded-xl px-3 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 resize-none transition-all"
                />
                <button
                  onClick={() => send()}
                  disabled={!input.trim()}
                  className="w-8 h-8 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg flex items-center justify-center shrink-0 transition-all">
                  <Send className="w-3.5 h-3.5 text-white" />
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </>
  )
}
