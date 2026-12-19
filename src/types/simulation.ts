// ─── Simulation types ─────────────────────────────────────────────────────────

export interface SimulationInputs {
  materialPriceChangePct: number   // -30 to +50
  workforceAvailabilityPct: number // 50 to 150
  labourCostChangePct: number      // -20 to +40
  weatherDelayDays: number         // 0 to 180
  budgetChangePct: number          // -20 to +30
  progressAdjustmentPct: number    // -10 to +10 (simulation only, never overwrites)
}

export const DEFAULT_SIMULATION_INPUTS: SimulationInputs = {
  materialPriceChangePct: 0,
  workforceAvailabilityPct: 100,
  labourCostChangePct: 0,
  weatherDelayDays: 0,
  budgetChangePct: 0,
  progressAdjustmentPct: 0,
}

export interface SimulationResult {
  // Cost breakdown
  baseMaterialCost: number       // ₹ Crore – estimated 40% of expenditure
  baseLabourCost: number         // ₹ Crore – estimated 35% of expenditure
  baseOtherCost: number          // ₹ Crore – estimated 25% of expenditure

  simMaterialCost: number
  simLabourCost: number
  simOtherCost: number
  simTotalExpenditure: number    // simulated total cost so far

  // Forecast
  originalPredictedCost: number  // from Phase 2 engine
  simulatedFinalCost: number
  simulatedCostOverrun: number
  simulatedCostOverrunPct: number
  simulatedBudget: number        // budget after change

  // Schedule
  originalDelayDays: number
  additionalDelayDays: number    // weather + workforce-driven
  simulatedTotalDelayDays: number
  simulatedCompletionDate: string
  originalCompletionDate: string

  // Risk
  originalRiskScore: number
  simulatedRiskScore: number
  originalRiskCategory: 'Low' | 'Medium' | 'High'
  simulatedRiskCategory: 'Low' | 'Medium' | 'High'

  // Impact attribution
  impacts: SimulationImpact[]
}

export interface SimulationImpact {
  factor: string
  costImpact: number    // ₹ Crore (positive = worse)
  delayImpact: number   // days (positive = worse)
  description: string
}

export interface SavedScenario {
  id: string
  name: string
  description: string
  projectId: string
  projectName: string
  inputs: SimulationInputs
  result: SimulationResult
  createdAt: string
}
