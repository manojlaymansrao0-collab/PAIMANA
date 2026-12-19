import React, { createContext, useCallback, useContext, useState } from 'react'
import type { SavedScenario } from '../types/simulation'

const STORAGE_KEY = 'paimana_scenarios_v1'

function loadScenarios(): SavedScenario[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as SavedScenario[]) : []
  } catch { return [] }
}

function persistScenarios(list: SavedScenario[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
}

interface SimulationContextType {
  scenarios: SavedScenario[]
  saveScenario: (s: Omit<SavedScenario, 'id' | 'createdAt'>) => void
  deleteScenario: (id: string) => void
}

const SimulationContext = createContext<SimulationContextType | null>(null)

export function SimulationProvider({ children }: { children: React.ReactNode }) {
  const [scenarios, setScenarios] = useState<SavedScenario[]>(loadScenarios)

  const saveScenario = useCallback((s: Omit<SavedScenario, 'id' | 'createdAt'>) => {
    setScenarios((prev) => {
      const next = [...prev, { ...s, id: `SC${Date.now()}`, createdAt: new Date().toISOString() }]
      persistScenarios(next)
      return next
    })
  }, [])

  const deleteScenario = useCallback((id: string) => {
    setScenarios((prev) => {
      const next = prev.filter((s) => s.id !== id)
      persistScenarios(next)
      return next
    })
  }, [])

  return (
    <SimulationContext.Provider value={{ scenarios, saveScenario, deleteScenario }}>
      {children}
    </SimulationContext.Provider>
  )
}

export function useSimulation() {
  const ctx = useContext(SimulationContext)
  if (!ctx) throw new Error('useSimulation must be used within SimulationProvider')
  return ctx
}
