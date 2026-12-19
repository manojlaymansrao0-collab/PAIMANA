import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { useProjects } from './ProjectContext'
import { getAllAnalytics } from '../modules/phase2/analytics/engine'
import { generateRecommendations } from '../modules/phase4/engine/recommendationEngine'
import type { ActionableRecommendation, RecommendationStatus } from '../types/recommendations'

const STORAGE_KEY = 'paimana_recommendations_v1'

function load(): ActionableRecommendation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as ActionableRecommendation[]) : []
  } catch { return [] }
}

function persist(list: ActionableRecommendation[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
}

interface RecommendationContextType {
  recommendations: ActionableRecommendation[]
  refreshRecommendations: () => void
  updateStatus: (id: string, status: RecommendationStatus, note?: string) => void
  dismissRecommendation: (id: string) => void
}

const RecommendationContext = createContext<RecommendationContextType | null>(null)

export function RecommendationProvider({ children }: { children: React.ReactNode }) {
  const { projects } = useProjects()
  const [recommendations, setRecommendations] = useState<ActionableRecommendation[]>(load)

  const refreshRecommendations = useCallback(() => {
    const analytics = getAllAnalytics(projects)
    const existingIds = new Set(recommendations.map((r) => r.id))
    const newRecs = generateRecommendations(analytics, existingIds)
    if (newRecs.length > 0) {
      setRecommendations((prev) => {
        const next = [...prev, ...newRecs]
        persist(next)
        return next
      })
    }
  }, [projects, recommendations])

  // Seed on first load
  useEffect(() => {
    if (recommendations.length === 0) {
      const analytics = getAllAnalytics(projects)
      const initial = generateRecommendations(analytics, new Set())
      setRecommendations(initial)
      persist(initial)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const updateStatus = useCallback((id: string, status: RecommendationStatus, note?: string) => {
    setRecommendations((prev) => {
      const next = prev.map((r) =>
        r.id === id ? { ...r, status, statusNote: note ?? r.statusNote, updatedAt: new Date().toISOString() } : r,
      )
      persist(next)
      return next
    })
  }, [])

  const dismissRecommendation = useCallback((id: string) => {
    setRecommendations((prev) => {
      const next = prev.map((r) =>
        r.id === id ? { ...r, status: 'Dismissed' as RecommendationStatus, updatedAt: new Date().toISOString() } : r,
      )
      persist(next)
      return next
    })
  }, [])

  return (
    <RecommendationContext.Provider value={{ recommendations, refreshRecommendations, updateStatus, dismissRecommendation }}>
      {children}
    </RecommendationContext.Provider>
  )
}

export function useRecommendations() {
  const ctx = useContext(RecommendationContext)
  if (!ctx) throw new Error('useRecommendations must be used within RecommendationProvider')
  return ctx
}
