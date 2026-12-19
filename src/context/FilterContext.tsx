/**
 * FilterContext – carries the global search query and preset filters
 * typed from the header search bar or KPI card clicks on the Overview page.
 * Consumed by ProjectTable and InfrastructureProjectsPage.
 */
import React, { createContext, useCallback, useContext, useState } from 'react'
import type { ProjectCategory, ProjectStatus, RiskLevel } from '../data/projects'

export interface GlobalFilter {
  search: string
  status: ProjectStatus | 'All'
  risk: RiskLevel | 'All'
  category: ProjectCategory | 'All'
  state: string   // state name or 'All'
}

const DEFAULT: GlobalFilter = {
  search: '', status: 'All', risk: 'All', category: 'All', state: 'All',
}

interface FilterContextType {
  filter: GlobalFilter
  setSearch: (q: string) => void
  setPreset: (f: Partial<GlobalFilter>) => void
  clearFilter: () => void
}

const FilterContext = createContext<FilterContextType | null>(null)

export function FilterProvider({ children }: { children: React.ReactNode }) {
  const [filter, setFilter] = useState<GlobalFilter>({ ...DEFAULT })

  const setSearch = useCallback((q: string) => {
    setFilter((f) => ({ ...f, search: q }))
  }, [])

  const setPreset = useCallback((f: Partial<GlobalFilter>) => {
    setFilter({ ...DEFAULT, ...f })
  }, [])

  const clearFilter = useCallback(() => setFilter({ ...DEFAULT }), [])

  return (
    <FilterContext.Provider value={{ filter, setSearch, setPreset, clearFilter }}>
      {children}
    </FilterContext.Provider>
  )
}

export function useFilter() {
  const ctx = useContext(FilterContext)
  if (!ctx) throw new Error('useFilter must be used within FilterProvider')
  return ctx
}
