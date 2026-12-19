import React from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { FilterProvider } from './context/FilterContext'
import { ProjectProvider } from './context/ProjectContext'
import { RecommendationProvider } from './context/RecommendationContext'
import { SimulationProvider } from './context/SimulationContext'
import DashboardLayout from './layouts/DashboardLayout'
import PredictiveAnalyticsPage from './modules/phase2/pages/PredictiveAnalyticsPage'
import RiskMonitoringPage from './modules/phase2/pages/RiskMonitoringPage'
import WhatIfSimulationPage from './modules/phase3/pages/WhatIfSimulationPage'
import AIRecommendationsPage from './modules/phase4/pages/AIRecommendationsPage'
import ReportsPage from './modules/phase5/pages/ReportsPage'
import InfrastructureProjectsPage from './pages/InfrastructureProjectsPage'
import LoginPage from './pages/LoginPage'
import OverviewPage from './pages/OverviewPage'
import SettingsPage from './pages/SettingsPage'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />
}

function AppRoutes() {
  const { isAuthenticated } = useAuth()
  return (
    <Routes>
      <Route path="/login" element={isAuthenticated ? <Navigate to="/dashboard/overview" replace /> : <LoginPage />} />
      <Route path="/dashboard" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="overview" replace />} />
        <Route path="overview" element={<OverviewPage />} />
        <Route path="projects" element={<InfrastructureProjectsPage />} />
        <Route path="analytics" element={<PredictiveAnalyticsPage />} />
        <Route path="risk" element={<RiskMonitoringPage />} />
        <Route path="simulation" element={<WhatIfSimulationPage />} />
        <Route path="ai" element={<AIRecommendationsPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard/overview" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <ProjectProvider>
        <FilterProvider>
          <SimulationProvider>
            <RecommendationProvider>
              <AppRoutes />
            </RecommendationProvider>
          </SimulationProvider>
        </FilterProvider>
      </ProjectProvider>
    </AuthProvider>
  )
}
