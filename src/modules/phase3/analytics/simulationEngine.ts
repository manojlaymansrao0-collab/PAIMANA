/**
 * PAIMANA – What-if Simulation Engine (Phase 3)
 *
 * Cost breakdown assumptions (documented, not presented as actual data):
 *   Material costs  = 40% of actual expenditure
 *   Labour costs    = 35% of actual expenditure
 *   Other costs     = 25% of actual expenditure
 *
 * Workforce productivity model:
 *   At 100% availability → no schedule change from workforce factor
 *   At <100%            → schedule extends proportionally
 *   At >100%            → schedule compresses (capped at 20% compression)
 *
 * Weather delay model:
 *   Additional delay days added directly to predicted duration
 *
 * Budget change model:
 *   Changes the approved budget; recalculates overrun % against new budget
 *
 * Progress adjustment:
 *   Simulation only – never touches actual project record
 */

import type { Project } from '../../../data/projects'
import { computeProjectAnalytics } from '../../phase2/analytics/engine'
import type { SimulationImpact, SimulationInputs, SimulationResult } from '../../../types/simulation'

function safe(n: number, fallback = 0): number {
  return isFinite(n) && !isNaN(n) ? n : fallback
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr)
  d.setDate(d.getDate() + Math.round(days))
  return d.toISOString().slice(0, 10)
}

function clampRiskScore(s: number): number {
  return Math.min(100, Math.max(0, Math.round(s)))
}

function riskCategory(score: number): 'Low' | 'Medium' | 'High' {
  return score <= 30 ? 'Low' : score <= 60 ? 'Medium' : 'High'
}

export function runSimulation(project: Project, inputs: SimulationInputs): SimulationResult {
  const base = computeProjectAnalytics(project)

  // ── Cost breakdown (estimated proportions) ──────────────────────────────
  const baseMaterialCost = project.actualExpenditure * 0.40
  const baseLabourCost   = project.actualExpenditure * 0.35
  const baseOtherCost    = project.actualExpenditure * 0.25

  const simMaterialCost = baseMaterialCost * (1 + inputs.materialPriceChangePct / 100)
  const simLabourCost   = baseLabourCost   * (1 + inputs.labourCostChangePct    / 100)
  const simOtherCost    = baseOtherCost    // other costs unchanged by these inputs

  const simTotalExpenditure = simMaterialCost + simLabourCost + simOtherCost

  // ── Simulated completion % (simulation only) ─────────────────────────────
  const simActual = Math.min(100, Math.max(0,
    project.completionPercentage + inputs.progressAdjustmentPct,
  ))

  // ── Simulated final cost ─────────────────────────────────────────────────
  const simulatedFinalCost =
    simActual >= 100
      ? simTotalExpenditure
      : safe(simTotalExpenditure / (simActual / 100), simTotalExpenditure)

  const simulatedBudget = project.allocatedBudget * (1 + inputs.budgetChangePct / 100)
  const simulatedCostOverrun = simulatedFinalCost - simulatedBudget
  const simulatedCostOverrunPct = safe((simulatedCostOverrun / simulatedBudget) * 100, 0)

  // ── Simulated schedule ───────────────────────────────────────────────────
  // Workforce factor: deviation from 100% availability stretches or compresses duration
  const workforceFactor = safe(100 / inputs.workforceAvailabilityPct, 1)
  // Cap compression at 20% (can't go faster than 80% of original duration)
  const workforceAdjFactor = Math.max(0.80, workforceFactor)
  const workforceExtraDays = Math.max(0,
    base.predictedDurationDays * workforceAdjFactor - base.predictedDurationDays,
  )

  const additionalDelayDays = workforceExtraDays + inputs.weatherDelayDays
  const simulatedTotalDelayDays = base.scheduleDelayDays + additionalDelayDays
  const simulatedDurationDays = base.plannedDurationDays + simulatedTotalDelayDays
  const simulatedCompletionDate = addDays(project.startDate, simulatedDurationDays)

  // ── Simulated risk score ─────────────────────────────────────────────────
  // Recalculate factors using simulated values
  const f1_pts = Math.round(Math.min(Math.max(simulatedCostOverrunPct, 0), 40) / 40 * 35)
  const f2_pts = Math.round(Math.min(simulatedTotalDelayDays, 365) / 365 * 25)
  const simProgressVariance = simActual - project.plannedCompletion
  const f3_pts = Math.round(Math.min(Math.max(-simProgressVariance, 0), 20) / 20 * 20)
  const spendPct = safe((simTotalExpenditure / simulatedBudget) * 100, 0)
  const costGap = Math.max(spendPct - simActual, 0)
  const f4_pts = Math.round(Math.min(costGap, 30) / 30 * 10)
  // Resource factor: low workforce availability = high resource pressure
  const resourcePressure = Math.max(0, (100 - inputs.workforceAvailabilityPct) / 50)
  const f5_pts = Math.round(Math.min(resourcePressure, 1) * 10)
  const simulatedRiskScore = clampRiskScore(f1_pts + f2_pts + f3_pts + f4_pts + f5_pts)

  // ── Impact attribution ───────────────────────────────────────────────────
  const impacts: SimulationImpact[] = []

  const matImpact = simMaterialCost - baseMaterialCost
  if (Math.abs(matImpact) > 0.01) {
    impacts.push({
      factor: 'Material Price Change',
      costImpact: matImpact,
      delayImpact: 0,
      description: `${inputs.materialPriceChangePct >= 0 ? '+' : ''}${inputs.materialPriceChangePct}% material price → ${matImpact >= 0 ? '+' : ''}₹${Math.abs(matImpact).toFixed(1)} Cr`,
    })
  }

  const labImpact = simLabourCost - baseLabourCost
  if (Math.abs(labImpact) > 0.01) {
    impacts.push({
      factor: 'Labour Cost Change',
      costImpact: labImpact,
      delayImpact: 0,
      description: `${inputs.labourCostChangePct >= 0 ? '+' : ''}${inputs.labourCostChangePct}% labour cost → ${labImpact >= 0 ? '+' : ''}₹${Math.abs(labImpact).toFixed(1)} Cr`,
    })
  }

  if (workforceExtraDays > 0.5) {
    impacts.push({
      factor: 'Workforce Availability',
      costImpact: 0,
      delayImpact: workforceExtraDays,
      description: `${inputs.workforceAvailabilityPct}% workforce → +${Math.round(workforceExtraDays)} day schedule extension`,
    })
  }

  if (inputs.weatherDelayDays > 0) {
    impacts.push({
      factor: 'Weather Delays',
      costImpact: 0,
      delayImpact: inputs.weatherDelayDays,
      description: `${inputs.weatherDelayDays} additional weather delay days`,
    })
  }

  if (inputs.budgetChangePct !== 0) {
    const budgetImpact = simulatedBudget - project.allocatedBudget
    impacts.push({
      factor: 'Budget Adjustment',
      costImpact: -budgetImpact, // negative = budget increased (reduces overrun)
      delayImpact: 0,
      description: `Budget ${inputs.budgetChangePct >= 0 ? '+' : ''}${inputs.budgetChangePct}% → new budget ₹${simulatedBudget.toFixed(0)} Cr`,
    })
  }

  if (inputs.progressAdjustmentPct !== 0) {
    impacts.push({
      factor: 'Progress Adjustment (Simulation)',
      costImpact: 0,
      delayImpact: 0,
      description: `Simulated progress adjusted by ${inputs.progressAdjustmentPct >= 0 ? '+' : ''}${inputs.progressAdjustmentPct}% (actual record unchanged)`,
    })
  }

  return {
    baseMaterialCost,
    baseLabourCost,
    baseOtherCost,
    simMaterialCost,
    simLabourCost,
    simOtherCost,
    simTotalExpenditure,
    originalPredictedCost: base.predictedFinalCost,
    simulatedFinalCost,
    simulatedCostOverrun,
    simulatedCostOverrunPct,
    simulatedBudget,
    originalDelayDays: base.scheduleDelayDays,
    additionalDelayDays,
    simulatedTotalDelayDays,
    simulatedCompletionDate,
    originalCompletionDate: base.predictedCompletionDate,
    originalRiskScore: base.riskScore,
    simulatedRiskScore,
    originalRiskCategory: base.riskCategory,
    simulatedRiskCategory: riskCategory(simulatedRiskScore),
    impacts,
  }
}
