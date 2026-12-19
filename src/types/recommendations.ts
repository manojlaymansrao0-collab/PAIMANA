// ─── Recommendation types (Phase 4) ──────────────────────────────────────────

export type RecommendationPriority = 'Critical' | 'High' | 'Medium' | 'Low'
export type RecommendationStatus = 'Open' | 'In Progress' | 'Resolved' | 'Dismissed'

export interface ActionableRecommendation {
  id: string
  projectId: string
  projectName: string
  projectCategory: string
  riskCategory: 'Low' | 'Medium' | 'High'
  riskScore: number
  priority: RecommendationPriority
  issue: string
  rootCause: string
  action: string
  expectedImpact: string
  timeline: string
  status: RecommendationStatus
  statusNote?: string
  createdAt: string
  updatedAt: string
}
