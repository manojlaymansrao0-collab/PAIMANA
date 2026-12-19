/**
 * PAIMANA – Report Generation Engine (Phase 5)
 *
 * Generates structured report data from live project/analytics data.
 * PDF export is handled by jsPDF + html2canvas in the page component.
 * CSV export is handled inline.
 */

import type { Project } from '../../../data/projects'
import { formatCrore } from '../../../data/projects'
import type { ProjectAnalytics, PortfolioSummary } from '../../../types/analytics'
import type { ActionableRecommendation } from '../../../types/recommendations'
import type { SavedScenario } from '../../../types/simulation'

// ─── CSV Export ───────────────────────────────────────────────────────────────

export function exportProjectsCSV(projects: Project[]): void {
  const headers = [
    'ID', 'Name', 'Category', 'Location', 'State', 'Project Manager',
    'Allocated Budget (Cr)', 'Actual Expenditure (Cr)',
    'Planned Completion %', 'Actual Completion %',
    'Risk Level', 'Status', 'Start Date', 'Target End Date',
  ]
  const rows = projects.map((p) => [
    p.id, `"${p.name}"`, p.category, `"${p.location}"`, p.state,
    `"${p.projectManager}"`,
    p.allocatedBudget, p.actualExpenditure,
    p.plannedCompletion, p.completionPercentage,
    p.risk, p.status, p.startDate, p.targetEndDate,
  ])
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
  downloadText(csv, 'paimana_projects.csv', 'text/csv')
}

export function exportAnalyticsCSV(analytics: ProjectAnalytics[]): void {
  const headers = [
    'ID', 'Name', 'Category',
    'Budget (Cr)', 'Predicted Cost (Cr)', 'Cost Overrun (Cr)', 'Overrun %',
    'Planned Duration (days)', 'Predicted Duration (days)', 'Delay (days)',
    'Predicted Completion', 'Risk Score', 'Risk Category',
  ]
  const rows = analytics.map((a) => [
    a.project.id, `"${a.project.name}"`, a.project.category,
    a.project.allocatedBudget.toFixed(2),
    a.predictedFinalCost.toFixed(2),
    a.costOverrun.toFixed(2),
    a.costOverrunPct.toFixed(1),
    a.plannedDurationDays,
    Math.round(a.predictedDurationDays),
    Math.round(a.scheduleDelayDays),
    a.predictedCompletionDate,
    a.riskScore,
    a.riskCategory,
  ])
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
  downloadText(csv, 'paimana_analytics.csv', 'text/csv')
}

function downloadText(content: string, filename: string, mime: string): void {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = filename; a.click()
  URL.revokeObjectURL(url)
}

// ─── Report data builders ─────────────────────────────────────────────────────

export interface ExecutiveReportData {
  generatedAt: string
  portfolio: PortfolioSummary
  projectCount: number
  categoryBreakdown: { category: string; count: number; budget: number }[]
  statusBreakdown: { status: string; count: number }[]
  riskBreakdown: { category: string; count: number }[]
  topOverrunProjects: ProjectAnalytics[]
  topRiskProjects: ProjectAnalytics[]
  keyFindings: string[]
}

export function buildExecutiveReport(
  projects: Project[],
  analytics: ProjectAnalytics[],
  summary: PortfolioSummary,
): ExecutiveReportData {
  const catMap: Record<string, { count: number; budget: number }> = {}
  const statusMap: Record<string, number> = {}
  const riskMap: Record<string, number> = {}

  projects.forEach((p) => {
    if (!catMap[p.category]) catMap[p.category] = { count: 0, budget: 0 }
    catMap[p.category].count++
    catMap[p.category].budget += p.allocatedBudget
    statusMap[p.status] = (statusMap[p.status] ?? 0) + 1
  })
  analytics.forEach((a) => {
    riskMap[a.riskCategory] = (riskMap[a.riskCategory] ?? 0) + 1
  })

  const topOverrun = [...analytics].sort((a, b) => b.costOverrunPct - a.costOverrunPct).slice(0, 5)
  const topRisk = [...analytics].sort((a, b) => b.riskScore - a.riskScore).slice(0, 5)

  const overrunPct = ((summary.predictedTotalCost / summary.totalBudget) * 100 - 100).toFixed(1)
  const avgDelayMonths = Math.round(summary.avgScheduleDelayDays / 30)

  const keyFindings: string[] = [
    `Portfolio predicted cost is ${overrunPct}% above approved budget (${formatCrore(summary.expectedOverrun)} overrun).`,
    `${summary.highRiskCount} of ${projects.length} projects are classified as High Risk.`,
    `Average predicted schedule delay across the portfolio is ${avgDelayMonths} months.`,
    ...(topOverrun[0]?.costOverrunPct > 0
      ? [`Highest cost overrun: ${topOverrun[0].project.name} at ${topOverrun[0].costOverrunPct.toFixed(1)}%.`]
      : []),
    ...(statusMap['Delayed'] ? [`${statusMap['Delayed']} project(s) are currently delayed.`] : []),
  ]

  return {
    generatedAt: new Date().toLocaleString('en-IN'),
    portfolio: summary,
    projectCount: projects.length,
    categoryBreakdown: Object.entries(catMap).map(([category, v]) => ({ category, ...v })),
    statusBreakdown: Object.entries(statusMap).map(([status, count]) => ({ status, count })),
    riskBreakdown: Object.entries(riskMap).map(([category, count]) => ({ category, count })),
    topOverrunProjects: topOverrun,
    topRiskProjects: topRisk,
    keyFindings,
  }
}

export interface ProjectReportData {
  generatedAt: string
  analytics: ProjectAnalytics
  recommendations: ActionableRecommendation[]
}

export function buildProjectReport(
  analytics: ProjectAnalytics,
  recommendations: ActionableRecommendation[],
): ProjectReportData {
  const recs = recommendations.filter((r) => r.projectId === analytics.project.id)
  return { generatedAt: new Date().toLocaleString('en-IN'), analytics, recommendations: recs }
}

export interface SimulationReportData {
  generatedAt: string
  scenario: SavedScenario
}

export function buildSimulationReport(scenario: SavedScenario): SimulationReportData {
  return { generatedAt: new Date().toLocaleString('en-IN'), scenario }
}
