/**
 * PAIMANA – Predictive Analytics Engine (Phase 2)
 *
 * All calculations are rule-based and fully transparent.
 * No black-box models. Every formula is documented inline.
 *
 * ─── RISK SCORE WEIGHTS ───────────────────────────────────────────────────────
 *  Factor                        Max pts   Rationale
 *  ─────────────────────────────────────────────────────────────────────────────
 *  Cost overrun %                   35     Budget overruns are the primary KPI
 *  Schedule delay (months)          25     Time overruns compound cost overruns
 *  Progress variance (plan vs act)  20     Execution gap signals future delays
 *  Material price pressure          10     Proxy: cost overrun rate vs elapsed %
 *  Resource utilisation             10     Proxy: spend rate vs progress rate
 *  ─────────────────────────────────────────────────────────────────────────────
 *  Total                           100
 *
 * Risk categories:
 *   0 – 30  → Low
 *  31 – 60  → Medium
 *  61 – 100 → High
 */

import type { Project, ProjectCategory } from '../../../data/projects'
import type {
  BudgetVsPredictedItem,
  CategoryRiskItem,
  DurationCompareItem,
  OverrunPctItem,
  PortfolioSummary,
  ProjectAnalytics,
  Recommendation,
  RiskDistItem,
  RiskFactor,
} from '../../../types/analytics'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function daysBetween(a: string, b: string): number {
  const ms = new Date(b).getTime() - new Date(a).getTime()
  return Math.max(0, Math.round(ms / 86400000))
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr)
  d.setDate(d.getDate() + Math.round(days))
  return d.toISOString().slice(0, 10)
}

function safe(n: number, fallback = 0): number {
  return isFinite(n) && !isNaN(n) ? n : fallback
}

// ─── Core prediction for one project ─────────────────────────────────────────

export function computeProjectAnalytics(p: Project): ProjectAnalytics {
  const today = new Date().toISOString().slice(0, 10)
  const actual = p.completionPercentage
  const planned = p.plannedCompletion

  // ── Cost prediction ──────────────────────────────────────────────────────
  const predictedFinalCost =
    actual >= 100
      ? p.actualExpenditure
      : safe(p.actualExpenditure / (actual / 100), p.allocatedBudget)

  const costOverrun = predictedFinalCost - p.allocatedBudget
  const costOverrunPct = safe((costOverrun / p.allocatedBudget) * 100, 0)

  // ── Schedule prediction ──────────────────────────────────────────────────
  const plannedDurationDays = daysBetween(p.startDate, p.targetEndDate)
  const elapsedDays = daysBetween(p.startDate, today)

  const predictedDurationDays =
    actual >= 100
      ? elapsedDays
      : safe(elapsedDays / (actual / 100), plannedDurationDays)

  const scheduleDelayDays = Math.max(0, predictedDurationDays - plannedDurationDays)
  const predictedCompletionDate =
    actual >= 100 ? today : addDays(p.startDate, predictedDurationDays)

  const progressVariance = actual - planned

  // ── Risk scoring ──────────────────────────────────────────────────────────

  // Factor 1: Cost overrun % → max 35 pts (0% → 0, ≥40% → 35)
  const f1_pts = Math.round(Math.min(Math.max(costOverrunPct, 0), 40) / 40 * 35)

  // Factor 2: Schedule delay → max 25 pts (0 days → 0, ≥365 days → 25)
  const f2_pts = Math.round(Math.min(scheduleDelayDays, 365) / 365 * 25)

  // Factor 3: Progress variance → max 20 pts (≥0 → 0, ≤-20% → 20)
  const f3_pts = Math.round(Math.min(Math.max(-progressVariance, 0), 20) / 20 * 20)

  // Factor 4: Material price pressure → max 10 pts
  const spendPct = safe((p.actualExpenditure / p.allocatedBudget) * 100, 0)
  const costGap = Math.max(spendPct - actual, 0)
  const f4_pts = Math.round(Math.min(costGap, 30) / 30 * 10)

  // Factor 5: Resource utilisation → max 10 pts
  const actualEff = actual > 0 && p.actualExpenditure > 0 ? actual / p.actualExpenditure : 0
  const plannedEff = planned > 0 && p.allocatedBudget > 0 ? planned / p.allocatedBudget : 0
  const effDrop = plannedEff > 0 ? Math.max(1 - actualEff / plannedEff, 0) : 0
  const f5_pts = Math.round(Math.min(effDrop, 1) * 10)

  const riskScore = Math.min(f1_pts + f2_pts + f3_pts + f4_pts + f5_pts, 100)
  const riskCategory: 'Low' | 'Medium' | 'High' =
    riskScore <= 30 ? 'Low' : riskScore <= 60 ? 'Medium' : 'High'

  const riskFactors: RiskFactor[] = [
    {
      label: 'Cost Overrun',
      contribution: f1_pts,
      description: `${costOverrunPct >= 0 ? '+' : ''}${costOverrunPct.toFixed(1)}% over original budget`,
    },
    {
      label: 'Schedule Delay',
      contribution: f2_pts,
      description: `${Math.round(scheduleDelayDays / 30)} months behind planned completion`,
    },
    {
      label: 'Progress Variance',
      contribution: f3_pts,
      description: `${progressVariance >= 0 ? '+' : ''}${progressVariance}% vs planned progress`,
    },
    {
      label: 'Material Price Pressure',
      contribution: f4_pts,
      description: `Spend rate is ${costGap.toFixed(1)}% ahead of physical progress`,
    },
    {
      label: 'Resource Utilisation',
      contribution: f5_pts,
      description: `Efficiency at ${(actualEff > 0 && plannedEff > 0
        ? (actualEff / plannedEff) * 100
        : 100
      ).toFixed(0)}% of planned rate`,
    },
  ].sort((a, b) => b.contribution - a.contribution)

  // ── Recommendations ───────────────────────────────────────────────────────
  const recommendations: Recommendation[] = []

  if (costOverrunPct > 15) {
    recommendations.push({
      priority: 'High',
      title: 'Review Procurement & Budget Allocation',
      detail: `Predicted cost overrun of ${costOverrunPct.toFixed(1)}% (₹${Math.abs(costOverrun).toFixed(0)} Cr) requires immediate budget review. Audit procurement contracts and renegotiate rates where possible.`,
    })
  } else if (costOverrunPct > 5) {
    recommendations.push({
      priority: 'Medium',
      title: 'Monitor Budget Utilisation',
      detail: `Cost trajectory is ${costOverrunPct.toFixed(1)}% above plan. Tighten expenditure controls and conduct monthly budget reconciliation.`,
    })
  }

  if (scheduleDelayDays > 180) {
    recommendations.push({
      priority: 'High',
      title: 'Revise Project Schedule & Reallocate Resources',
      detail: `Predicted delay of ${Math.round(scheduleDelayDays / 30)} months. Commission a schedule recovery plan with critical path re-baselining and surge resource deployment.`,
    })
  } else if (scheduleDelayDays > 60) {
    recommendations.push({
      priority: 'Medium',
      title: 'Accelerate Critical Activities',
      detail: `${Math.round(scheduleDelayDays / 30)}-month delay forecast. Identify critical path bottlenecks and deploy additional workforce on key milestones.`,
    })
  }

  if (progressVariance < -10) {
    recommendations.push({
      priority: 'High',
      title: 'Investigate Execution Bottlenecks',
      detail: `Actual progress is ${Math.abs(progressVariance)}% below plan. Conduct site-level root cause analysis to identify and resolve execution blockers.`,
    })
  } else if (progressVariance < -5) {
    recommendations.push({
      priority: 'Medium',
      title: 'Review Execution Plan',
      detail: `Progress is ${Math.abs(progressVariance)}% behind schedule. Strengthen supervision and weekly milestone tracking.`,
    })
  }

  if (f4_pts >= 6) {
    recommendations.push({
      priority: 'Medium',
      title: 'Review Procurement Contracts for Price Escalation',
      detail: `Spend is outpacing physical progress by ${costGap.toFixed(1)}%, indicating material price inflation. Review rate schedules and explore alternative sourcing or price-variation clauses.`,
    })
  }

  if (f5_pts >= 6) {
    recommendations.push({
      priority: 'Medium',
      title: 'Optimise Resource Deployment',
      detail: `Resource efficiency is below planned levels. Consider redistribution of equipment and labour from lower-priority activities to this project.`,
    })
  }

  if (recommendations.length === 0) {
    recommendations.push({
      priority: 'Low',
      title: 'Maintain Current Performance',
      detail: 'Project is performing within acceptable parameters. Continue standard monitoring cadence and preserve current resource deployment.',
    })
  }

  return {
    project: p,
    predictedFinalCost,
    costOverrun,
    costOverrunPct,
    elapsedDays,
    plannedDurationDays,
    predictedDurationDays,
    scheduleDelayDays,
    predictedCompletionDate,
    progressVariance,
    riskScore,
    riskCategory,
    riskFactors,
    recommendations,
  }
}

// ─── Portfolio-level functions — accept live list from context ────────────────

export function getAllAnalytics(projectList: Project[]): ProjectAnalytics[] {
  return projectList.map(computeProjectAnalytics)
}

export function getPortfolioSummary(projectList: Project[]): PortfolioSummary {
  const all = getAllAnalytics(projectList)
  const totalBudget = all.reduce((s, a) => s + a.project.allocatedBudget, 0)
  const predictedTotalCost = all.reduce((s, a) => s + a.predictedFinalCost, 0)
  const expectedOverrun = predictedTotalCost - totalBudget
  const avgScheduleDelayDays = all.reduce((s, a) => s + a.scheduleDelayDays, 0) / (all.length || 1)
  const highRiskCount = all.filter((a) => a.riskCategory === 'High').length
  return { totalBudget, predictedTotalCost, expectedOverrun, avgScheduleDelayDays, highRiskCount }
}

export function getBudgetVsPredictedData(projectList: Project[]): BudgetVsPredictedItem[] {
  return getAllAnalytics(projectList).map((a) => ({
    name: a.project.name.length > 22 ? a.project.name.slice(0, 22) + '…' : a.project.name,
    budget: Math.round(a.project.allocatedBudget),
    predicted: Math.round(a.predictedFinalCost),
  }))
}

export function getDurationCompareData(projectList: Project[]): DurationCompareItem[] {
  return getAllAnalytics(projectList).map((a) => ({
    name: a.project.name.length > 22 ? a.project.name.slice(0, 22) + '…' : a.project.name,
    planned: Math.round(a.plannedDurationDays / 30),
    predicted: Math.round(a.predictedDurationDays / 30),
  }))
}

export function getOverrunPctData(projectList: Project[]): OverrunPctItem[] {
  return getAllAnalytics(projectList)
    .map((a) => ({
      name: a.project.name.length > 22 ? a.project.name.slice(0, 22) + '…' : a.project.name,
      overrunPct: parseFloat(a.costOverrunPct.toFixed(1)),
      fill:
        a.costOverrunPct > 15 ? '#ef4444'
          : a.costOverrunPct > 5 ? '#f59e0b'
            : a.costOverrunPct > 0 ? '#3b82f6'
              : '#10b981',
    }))
    .sort((a, b) => b.overrunPct - a.overrunPct)
}

export function getPhase2RiskDistribution(projectList: Project[]): RiskDistItem[] {
  const all = getAllAnalytics(projectList)
  const counts = { Low: 0, Medium: 0, High: 0 }
  all.forEach((a) => counts[a.riskCategory]++)
  return [
    { name: 'Low', value: counts.Low, color: '#10b981' },
    { name: 'Medium', value: counts.Medium, color: '#f59e0b' },
    { name: 'High', value: counts.High, color: '#ef4444' },
  ]
}

export function getCategoryRiskData(projectList: Project[]): CategoryRiskItem[] {
  const map: Record<string, { low: number; medium: number; high: number }> = {}
  getAllAnalytics(projectList).forEach((a) => {
    const cat = a.project.category
    if (!map[cat]) map[cat] = { low: 0, medium: 0, high: 0 }
    if (a.riskCategory === 'Low') map[cat].low++
    else if (a.riskCategory === 'Medium') map[cat].medium++
    else map[cat].high++
  })
  return Object.entries(map).map(([category, v]) => ({
    category: category as ProjectCategory,
    ...v,
  }))
}
