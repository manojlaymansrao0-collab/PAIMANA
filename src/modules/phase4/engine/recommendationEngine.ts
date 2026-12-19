/**
 * PAIMANA – AI Recommendations Engine (Phase 4)
 *
 * Rule-based recommendation generation. No black-box model.
 * Rules are documented inline. Upgrade path: replace rule evaluation
 * with an API call to an LLM or trained classifier.
 *
 * Priority logic:
 *   Critical: riskScore ≥ 75 OR costOverrun > 20% OR delay > 12 months
 *   High    : riskScore ≥ 50 OR costOverrun > 10% OR delay > 6 months
 *   Medium  : riskScore ≥ 30 OR costOverrun > 5%  OR delay > 2 months
 *   Low     : all other projects (maintenance reminders)
 */

import type { ProjectAnalytics } from '../../../types/analytics'
import type { ActionableRecommendation, RecommendationPriority } from '../../../types/recommendations'

function determinePriority(a: ProjectAnalytics): RecommendationPriority {
  const { riskScore, costOverrunPct, scheduleDelayDays } = a
  const delayMonths = scheduleDelayDays / 30
  if (riskScore >= 75 || costOverrunPct > 20 || delayMonths > 12) return 'Critical'
  if (riskScore >= 50 || costOverrunPct > 10 || delayMonths > 6)  return 'High'
  if (riskScore >= 30 || costOverrunPct > 5  || delayMonths > 2)  return 'Medium'
  return 'Low'
}

function timeline(priority: RecommendationPriority): string {
  switch (priority) {
    case 'Critical': return 'Immediate (within 1 week)'
    case 'High':     return 'Short-term (within 1 month)'
    case 'Medium':   return 'Near-term (within 3 months)'
    default:         return 'Ongoing (next review cycle)'
  }
}

export function generateRecommendations(
  analytics: ProjectAnalytics[],
  existingIds: Set<string>,
): ActionableRecommendation[] {
  const recs: ActionableRecommendation[] = []
  const now = new Date().toISOString()

  for (const a of analytics) {
    const p = a.project
    const priority = determinePriority(a)
    const delayMonths = Math.round(a.scheduleDelayDays / 30)
    const tl = timeline(priority)

    // ── Cost overrun rule ────────────────────────────────────────────────
    if (a.costOverrunPct > 5) {
      const id = `REC-${p.id}-COST`
      if (!existingIds.has(id)) {
        recs.push({
          id, projectId: p.id, projectName: p.name, projectCategory: p.category,
          riskCategory: a.riskCategory, riskScore: a.riskScore, priority,
          issue: 'Predicted Cost Overrun',
          rootCause: `Actual expenditure trajectory indicates a ${a.costOverrunPct.toFixed(1)}% overrun above the approved budget of ₹${p.allocatedBudget.toLocaleString('en-IN')} Cr.`,
          action: a.costOverrunPct > 15
            ? 'Conduct emergency budget review. Audit all active contracts for price escalation. Identify and suspend non-critical expenditure. Submit revised cost estimate to approving authority within 10 days.'
            : 'Initiate monthly budget reconciliation. Review procurement contracts for rate revisions. Identify activities generating above-plan costs and implement corrective controls.',
          expectedImpact: `Potential cost saving of ₹${(a.costOverrun * 0.3).toFixed(0)} Cr (30% reduction in overrun) through improved procurement and expenditure controls.`,
          timeline: tl, status: 'Open', createdAt: now, updatedAt: now,
        })
      }
    }

    // ── Schedule delay rule ───────────────────────────────────────────────
    if (a.scheduleDelayDays > 60) {
      const id = `REC-${p.id}-SCHED`
      if (!existingIds.has(id)) {
        recs.push({
          id, projectId: p.id, projectName: p.name, projectCategory: p.category,
          riskCategory: a.riskCategory, riskScore: a.riskScore,
          priority: delayMonths > 12 ? 'Critical' : delayMonths > 6 ? 'High' : 'Medium',
          issue: 'Predicted Schedule Overrun',
          rootCause: `Predicted completion date of ${a.predictedCompletionDate} is ${delayMonths} month(s) beyond the planned end date of ${p.targetEndDate}.`,
          action: delayMonths > 12
            ? 'Commission a full schedule recovery plan. Engage independent project management consultant. Re-baseline critical path and deploy surge resources on critical activities immediately.'
            : 'Review critical path activities. Reallocate workforce from delayed non-critical activities. Increase site supervision frequency to weekly. Set intermediate milestone targets.',
          expectedImpact: `Schedule compression of 2–4 months achievable through critical path optimisation and resource reallocation.`,
          timeline: tl, status: 'Open', createdAt: now, updatedAt: now,
        })
      }
    }

    // ── Progress variance rule ────────────────────────────────────────────
    if (a.progressVariance < -5) {
      const id = `REC-${p.id}-PROG`
      if (!existingIds.has(id)) {
        recs.push({
          id, projectId: p.id, projectName: p.name, projectCategory: p.category,
          riskCategory: a.riskCategory, riskScore: a.riskScore,
          priority: a.progressVariance < -15 ? 'High' : 'Medium',
          issue: 'Execution Progress Below Plan',
          rootCause: `Actual progress (${p.completionPercentage}%) is ${Math.abs(a.progressVariance)}% below the planned progress (${p.plannedCompletion}%), indicating execution delays.`,
          action: 'Conduct site-level root cause analysis to identify execution bottlenecks. Increase daily monitoring. Prioritise incomplete critical activities. Review contractor performance and issue performance improvement notice if warranted.',
          expectedImpact: `Recovery of ${Math.min(Math.abs(a.progressVariance), 8)}% progress gap within 60 days with focused intervention.`,
          timeline: tl, status: 'Open', createdAt: now, updatedAt: now,
        })
      }
    }

    // ── Material price pressure rule ──────────────────────────────────────
    const spendPct = p.actualExpenditure > 0 ? (p.actualExpenditure / p.allocatedBudget) * 100 : 0
    const costGap = Math.max(spendPct - p.completionPercentage, 0)
    if (costGap > 15) {
      const id = `REC-${p.id}-MAT`
      if (!existingIds.has(id)) {
        recs.push({
          id, projectId: p.id, projectName: p.name, projectCategory: p.category,
          riskCategory: a.riskCategory, riskScore: a.riskScore,
          priority: costGap > 25 ? 'High' : 'Medium',
          issue: 'Material Price Inflation Detected',
          rootCause: `Expenditure rate (${spendPct.toFixed(1)}% of budget spent) is ${costGap.toFixed(1)}% ahead of physical progress, indicating material cost escalation beyond plan.`,
          action: 'Review material procurement contracts for price escalation clauses. Obtain competitive quotes from alternative suppliers. Consider bulk procurement for remaining work. Renegotiate rates with existing vendors.',
          expectedImpact: 'Reduction of material cost gap by 10–15% through competitive procurement and contract renegotiation.',
          timeline: tl, status: 'Open', createdAt: now, updatedAt: now,
        })
      }
    }

    // ── Low risk / on-track reminder ──────────────────────────────────────
    if (priority === 'Low' && a.riskScore <= 20) {
      const id = `REC-${p.id}-MAINT`
      if (!existingIds.has(id)) {
        recs.push({
          id, projectId: p.id, projectName: p.name, projectCategory: p.category,
          riskCategory: a.riskCategory, riskScore: a.riskScore, priority: 'Low',
          issue: 'Routine Performance Monitoring',
          rootCause: `Project is performing within acceptable parameters. Risk score ${a.riskScore}/100 is in the Low category.`,
          action: 'Maintain current monitoring cadence. Conduct quarterly performance review. Ensure procurement plans are locked for next phase. Document current best practices for portfolio knowledge transfer.',
          expectedImpact: 'Sustained on-track performance and timely project completion.',
          timeline: 'Ongoing (next review cycle)', status: 'Open', createdAt: now, updatedAt: now,
        })
      }
    }
  }

  return recs
}
