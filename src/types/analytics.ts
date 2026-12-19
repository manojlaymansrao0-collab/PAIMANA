import type { Project, ProjectCategory } from '../data/projects'

// ─── Computed analytics for a single project ─────────────────────────────────

export interface ProjectAnalytics {
  project: Project

  // Cost predictions
  predictedFinalCost: number       // ₹ Crore – Actual Expenditure / (Actual% / 100)
  costOverrun: number              // ₹ Crore – Predicted Final Cost - Original Budget
  costOverrunPct: number           // %        – (Cost Overrun / Budget) × 100

  // Schedule predictions
  elapsedDays: number              // days elapsed since startDate
  plannedDurationDays: number      // days from startDate to targetEndDate
  predictedDurationDays: number    // elapsedDays / (Actual% / 100)
  scheduleDelayDays: number        // predictedDuration - plannedDuration
  predictedCompletionDate: string  // ISO date string

  // Progress
  progressVariance: number         // Actual% - Planned%

  // Risk score (0–100)
  riskScore: number
  riskCategory: 'Low' | 'Medium' | 'High'
  riskFactors: RiskFactor[]

  // Recommendations
  recommendations: Recommendation[]
}

export interface RiskFactor {
  label: string
  contribution: number   // 0–100 portion of total score
  description: string
}

export interface Recommendation {
  priority: 'High' | 'Medium' | 'Low'
  title: string
  detail: string
}

// ─── Portfolio-level rollups ──────────────────────────────────────────────────

export interface PortfolioSummary {
  totalBudget: number
  predictedTotalCost: number
  expectedOverrun: number
  avgScheduleDelayDays: number
  highRiskCount: number
}

// ─── Chart data shapes ────────────────────────────────────────────────────────

export interface BudgetVsPredictedItem {
  name: string
  budget: number
  predicted: number
}

export interface DurationCompareItem {
  name: string
  planned: number   // months
  predicted: number // months
}

export interface OverrunPctItem {
  name: string
  overrunPct: number
  fill: string
}

export interface RiskDistItem {
  name: string
  value: number
  color: string
}

export interface CategoryRiskItem {
  category: ProjectCategory
  low: number
  medium: number
  high: number
}
