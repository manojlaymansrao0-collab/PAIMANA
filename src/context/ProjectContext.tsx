/**
 * ProjectContext – single source of truth for the live project list.
 *
 * All pages (Overview, Infrastructure Projects, Predictive Analytics,
 * Risk Monitoring) consume projects from here so edits propagate everywhere.
 *
 * Data is persisted to localStorage via saveProjects().
 */

import React, {
  createContext, useCallback, useContext, useState,
} from 'react'
import {
  generateProjectId, loadProjects, resetProjects, saveProjects,
  type Project,
} from '../data/projects'

interface ProjectContextType {
  projects: Project[]
  addProject: (p: Omit<Project, 'id'>) => Project
  updateProject: (updated: Project) => void
  deleteProject: (id: string) => void
  resetToSeed: () => void
}

const ProjectContext = createContext<ProjectContextType | null>(null)

export function ProjectProvider({ children }: { children: React.ReactNode }) {
  const [projects, setProjects] = useState<Project[]>(() => loadProjects())

  const persist = useCallback((list: Project[]) => {
    saveProjects(list)
    setProjects(list)
  }, [])

  const addProject = useCallback((p: Omit<Project, 'id'>): Project => {
    let created: Project | null = null
    setProjects((prev) => {
      created = { ...p, id: generateProjectId(prev) }
      const next = [...prev, created]
      saveProjects(next)
      return next
    })
    return created!
  }, [])

  const updateProject = useCallback((updated: Project) => {
    setProjects((prev) => {
      const next = prev.map((p) => (p.id === updated.id ? updated : p))
      saveProjects(next)
      return next
    })
  }, [])

  const deleteProject = useCallback((id: string) => {
    setProjects((prev) => {
      const next = prev.filter((p) => p.id !== id)
      saveProjects(next)
      return next
    })
  }, [])

  const resetToSeed = useCallback(() => {
    persist(resetProjects())
  }, [persist])

  return (
    <ProjectContext.Provider value={{ projects, addProject, updateProject, deleteProject, resetToSeed }}>
      {children}
    </ProjectContext.Provider>
  )
}

export function useProjects() {
  const ctx = useContext(ProjectContext)
  if (!ctx) throw new Error('useProjects must be used within ProjectProvider')
  return ctx
}
