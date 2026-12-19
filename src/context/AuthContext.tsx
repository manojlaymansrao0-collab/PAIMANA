import React, { createContext, useCallback, useContext, useState } from 'react'

interface User {
  email: string
  name: string
  role: string
  avatar: string
}

interface AuthContextType {
  isAuthenticated: boolean
  user: User | null
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | null>(null)

// DEMO credentials – not for production use
export const DEMO_EMAIL = 'demo@paimana.charan.gov'
export const DEMO_PASSWORD = 'Paimana@2026'

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const stored = sessionStorage.getItem('paimana_user')
    return stored ? JSON.parse(stored) : null
  })

  const isAuthenticated = user !== null

  const login = useCallback(async (email: string, password: string) => {
    await new Promise((r) => setTimeout(r, 1200))
    if (email.trim().toLowerCase() === DEMO_EMAIL && password === DEMO_PASSWORD) {
      const u: User = { email: DEMO_EMAIL, name: 'Charan venkat sai', role: 'Portfolio Director', avatar: 'AS' }
      setUser(u)
      sessionStorage.setItem('paimana_user', JSON.stringify(u))
      return { success: true }
    }
    return { success: false, error: 'Invalid credentials. Use the demo credentials shown below.' }
  }, [])

  const logout = useCallback(() => {
    setUser(null)
    sessionStorage.removeItem('paimana_user')
  }, [])

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
