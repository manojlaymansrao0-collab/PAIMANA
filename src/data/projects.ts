// ─── Types ────────────────────────────────────────────────────────────────────

export type RiskLevel = 'Low' | 'Medium' | 'High' | 'Critical'
export type ProjectStatus = 'On Track' | 'At Risk' | 'Delayed' | 'Completed' | 'On Hold'
export type ProjectCategory = 'Highways' | 'Railways' | 'Bridges' | 'Airports' | 'Water Infrastructure'

export interface Project {
  id: string
  name: string
  category: ProjectCategory
  location: string
  state: string
  projectManager: string
  allocatedBudget: number    // ₹ Crore
  actualExpenditure: number  // ₹ Crore
  completionPercentage: number
  plannedCompletion: number
  risk: RiskLevel
  status: ProjectStatus
  startDate: string
  targetEndDate: string
}

// ─── Seed data ────────────────────────────────────────────────────────────────

export const SEED_PROJECTS: Project[] = [
  {
    id: 'P001', name: 'Mumbai–Pune Expressway Widening Phase III',
    category: 'Highways', location: 'Mumbai, Maharashtra', state: 'Maharashtra',
    projectManager: 'Rajesh Kumar',
    allocatedBudget: 4850, actualExpenditure: 5620,
    completionPercentage: 72, plannedCompletion: 80,
    risk: 'High', status: 'At Risk', startDate: '2021-04-01', targetEndDate: '2025-03-31',
  },
  {
    id: 'P002', name: 'Delhi–Meerut Regional Rapid Transit System',
    category: 'Railways', location: 'Delhi / Meerut, UP', state: 'Delhi',
    projectManager: 'Priya Sharma',
    allocatedBudget: 30274, actualExpenditure: 28100,
    completionPercentage: 88, plannedCompletion: 90,
    risk: 'Low', status: 'On Track', startDate: '2019-03-08', targetEndDate: '2025-06-30',
  },
  {
    id: 'P003', name: 'Bogibeel Bridge Approach Road Upgrade',
    category: 'Bridges', location: 'Dibrugarh, Assam', state: 'Assam',
    projectManager: 'Ankit Das',
    allocatedBudget: 980, actualExpenditure: 740,
    completionPercentage: 55, plannedCompletion: 70,
    risk: 'Medium', status: 'Delayed', startDate: '2022-01-15', targetEndDate: '2024-12-31',
  },
  {
    id: 'P004', name: 'Navi Mumbai International Airport',
    category: 'Airports', location: 'Navi Mumbai, Maharashtra', state: 'Maharashtra',
    projectManager: 'Sunita Patel',
    allocatedBudget: 16700, actualExpenditure: 9200,
    completionPercentage: 42, plannedCompletion: 50,
    risk: 'Medium', status: 'On Track', startDate: '2020-11-01', targetEndDate: '2026-12-31',
  },
  {
    id: 'P005', name: 'Ken–Betwa River Interlinking Project',
    category: 'Water Infrastructure', location: 'Bundelkhand, MP & UP', state: 'Madhya Pradesh',
    projectManager: 'Vikram Singh',
    allocatedBudget: 44605, actualExpenditure: 12300,
    completionPercentage: 18, plannedCompletion: 25,
    risk: 'High', status: 'At Risk', startDate: '2021-12-25', targetEndDate: '2029-03-31',
  },
  {
    id: 'P006', name: 'Bangalore–Mysore Expressway',
    category: 'Highways', location: 'Bengaluru–Mysuru, Karnataka', state: 'Karnataka',
    projectManager: 'Meera Nair',
    allocatedBudget: 8480, actualExpenditure: 8480,
    completionPercentage: 100, plannedCompletion: 100,
    risk: 'Low', status: 'Completed', startDate: '2018-07-01', targetEndDate: '2023-11-15',
  },
  {
    id: 'P007', name: 'Dedicated Freight Corridor – Western Segment',
    category: 'Railways', location: 'Mumbai–Delhi Corridor', state: 'Gujarat',
    projectManager: 'Arun Mehta',
    allocatedBudget: 32500, actualExpenditure: 31800,
    completionPercentage: 95, plannedCompletion: 98,
    risk: 'Low', status: 'On Track', startDate: '2016-09-15', targetEndDate: '2025-03-31',
  },
  {
    id: 'P008', name: 'Zojila Pass Tunnel',
    category: 'Highways', location: 'Jammu & Kashmir', state: 'J&K',
    projectManager: 'Deepak Thakur',
    allocatedBudget: 2519, actualExpenditure: 1980,
    completionPercentage: 60, plannedCompletion: 55,
    risk: 'Medium', status: 'On Track', startDate: '2020-05-15', targetEndDate: '2026-09-30',
  },
  {
    id: 'P009', name: 'Kolkata East–West Metro Corridor',
    category: 'Railways', location: 'Kolkata, West Bengal', state: 'West Bengal',
    projectManager: 'Sanjay Bose',
    allocatedBudget: 8575, actualExpenditure: 9340,
    completionPercentage: 80, plannedCompletion: 95,
    risk: 'Critical', status: 'Delayed', startDate: '2009-02-15', targetEndDate: '2024-12-31',
  },
  {
    id: 'P010', name: 'Sardar Sarovar Canal Network Expansion',
    category: 'Water Infrastructure', location: 'Vadodara, Gujarat', state: 'Gujarat',
    projectManager: 'Hema Joshi',
    allocatedBudget: 6200, actualExpenditure: 4850,
    completionPercentage: 65, plannedCompletion: 72,
    risk: 'Medium', status: 'At Risk', startDate: '2019-06-01', targetEndDate: '2025-06-30',
  },
  {
    id: 'P011', name: 'Hyderabad Outer Ring Road Phase II',
    category: 'Highways', location: 'Hyderabad, Telangana', state: 'Telangana',
    projectManager: 'Ravi Reddy',
    allocatedBudget: 5600, actualExpenditure: 2100,
    completionPercentage: 30, plannedCompletion: 35,
    risk: 'Low', status: 'On Track', startDate: '2022-08-01', targetEndDate: '2027-03-31',
  },
  {
    id: 'P012', name: 'Pamban Bridge Replacement',
    category: 'Bridges', location: 'Rameswaram, Tamil Nadu', state: 'Tamil Nadu',
    projectManager: 'Lakshmi Iyer',
    allocatedBudget: 535, actualExpenditure: 480,
    completionPercentage: 85, plannedCompletion: 90,
    risk: 'Low', status: 'On Track', startDate: '2019-02-01', targetEndDate: '2024-12-31',
  },
  {
    id: 'P013', name: 'Amaravati Capital City Road Network',
    category: 'Highways', location: 'Amaravati, Andhra Pradesh', state: 'Andhra Pradesh',
    projectManager: 'Suresh Babu',
    allocatedBudget: 3200, actualExpenditure: 1850,
    completionPercentage: 45, plannedCompletion: 60,
    risk: 'High', status: 'At Risk', startDate: '2020-06-01', targetEndDate: '2026-03-31',
  },
  {
    id: 'P014', name: 'Visakhapatnam Metro Rail Phase I',
    category: 'Railways', location: 'Visakhapatnam, Andhra Pradesh', state: 'Andhra Pradesh',
    projectManager: 'Padma Rao',
    allocatedBudget: 14130, actualExpenditure: 4200,
    completionPercentage: 22, plannedCompletion: 30,
    risk: 'Medium', status: 'On Track', startDate: '2021-11-01', targetEndDate: '2028-03-31',
  },
  {
    id: 'P015', name: 'Polavaram Irrigation Project',
    category: 'Water Infrastructure', location: 'West Godavari, Andhra Pradesh', state: 'Andhra Pradesh',
    projectManager: 'Ramana Murthy',
    allocatedBudget: 55548, actualExpenditure: 28000,
    completionPercentage: 70, plannedCompletion: 85,
    risk: 'High', status: 'Delayed', startDate: '2010-04-01', targetEndDate: '2024-12-31',
  },
  {
    id: 'P016', name: 'AP Greenfield Highways – Cluster II',
    category: 'Highways', location: 'Nellore–Kurnool, Andhra Pradesh', state: 'Andhra Pradesh',
    projectManager: 'Venkateswara Reddy',
    allocatedBudget: 7400, actualExpenditure: 2100,
    completionPercentage: 25, plannedCompletion: 28,
    risk: 'Low', status: 'On Track', startDate: '2022-09-15', targetEndDate: '2027-06-30',
  },
  {
    id: 'P017', name: 'Bhavanapadu Port Development',
    category: 'Airports', location: 'Srikakulam, Andhra Pradesh', state: 'Andhra Pradesh',
    projectManager: 'Anand Kumar',
    allocatedBudget: 4100, actualExpenditure: 980,
    completionPercentage: 18, plannedCompletion: 20,
    risk: 'Medium', status: 'On Track', startDate: '2023-01-01', targetEndDate: '2028-12-31',
  },
]

// ─── localStorage persistence helpers ────────────────────────────────────────

const STORAGE_KEY = 'paimana_projects_v2'

// Clean up any old version keys on load
const OLD_KEYS = ['paimana_projects_v1']
OLD_KEYS.forEach((k) => localStorage.removeItem(k))

export function loadProjects(): Project[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Project[]
      // If stored data has fewer projects than seed, re-seed (catches stale cache)
      if (Array.isArray(parsed) && parsed.length >= SEED_PROJECTS.length) return parsed
    }
  } catch {
    // ignore corrupt storage
  }
  // first load or stale — seed and persist
  localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_PROJECTS))
  return [...SEED_PROJECTS]
}

export function saveProjects(list: Project[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
}

export function resetProjects(): Project[] {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_PROJECTS))
  return SEED_PROJECTS
}

// ─── ID generator ─────────────────────────────────────────────────────────────

export function generateProjectId(existing: Project[]): string {
  const nums = existing
    .map((p) => parseInt(p.id.replace(/\D/g, ''), 10))
    .filter((n) => !isNaN(n))
  const next = nums.length ? Math.max(...nums) + 1 : 1
  return `P${String(next).padStart(3, '0')}`
}

// ─── Utility ─────────────────────────────────────────────────────────────────

export const formatCrore = (v: number): string => {
  if (v >= 100000) return `₹${(v / 100000).toFixed(1)}L Cr`
  if (v >= 1000) return `₹${(v / 1000).toFixed(1)}K Cr`
  return `₹${v.toLocaleString('en-IN')} Cr`
}

// ─── Legacy chart helpers (used by OverviewPage – static snapshot) ────────────
// These read from localStorage each time so they stay consistent after edits.

export const getTotalAllocatedBudget = (list?: Project[]) =>
  (list ?? loadProjects()).reduce((s, p) => s + p.allocatedBudget, 0)

export const getTotalExpenditure = (list?: Project[]) =>
  (list ?? loadProjects()).reduce((s, p) => s + p.actualExpenditure, 0)

export const getHighRiskCount = (list?: Project[]) =>
  (list ?? loadProjects()).filter((p) => p.risk === 'High' || p.risk === 'Critical').length

export const getDelayedCount = (list?: Project[]) =>
  (list ?? loadProjects()).filter((p) => p.status === 'Delayed').length

export const getOverallCompletion = (list?: Project[]) => {
  const src = list ?? loadProjects()
  const total = getTotalAllocatedBudget(src)
  if (total === 0) return 0
  const weighted = src.reduce((s, p) => s + p.completionPercentage * p.allocatedBudget, 0)
  return Math.round(weighted / total)
}

export const getBudgetVsExpenditureData = () => [
  { quarter: 'Q1 FY23', allocated: 18400, actual: 15200 },
  { quarter: 'Q2 FY23', allocated: 22500, actual: 20100 },
  { quarter: 'Q3 FY23', allocated: 26800, actual: 25300 },
  { quarter: 'Q4 FY23', allocated: 31200, actual: 29800 },
  { quarter: 'Q1 FY24', allocated: 35600, actual: 34100 },
  { quarter: 'Q2 FY24', allocated: 40200, actual: 39600 },
  { quarter: 'Q3 FY24', allocated: 45800, actual: 47200 },
  { quarter: 'Q4 FY24', allocated: 52000, actual: 54800 },
]

export const getProgressData = (list?: Project[]) =>
  (list ?? loadProjects()).slice(0, 8).map((p) => ({
    name: p.name.length > 28 ? p.name.slice(0, 28) + '…' : p.name,
    planned: p.plannedCompletion,
    actual: p.completionPercentage,
  }))

export const getRiskDistribution = (list?: Project[]) => {
  const c: Record<string, number> = { Low: 0, Medium: 0, High: 0, Critical: 0 }
    ; (list ?? loadProjects()).forEach((p) => c[p.risk]++)
  return [
    { name: 'Low', value: c.Low, color: '#10b981' },
    { name: 'Medium', value: c.Medium, color: '#f59e0b' },
    { name: 'High', value: c.High, color: '#ef4444' },
    { name: 'Critical', value: c.Critical, color: '#7c3aed' },
  ]
}

export const getCategoryData = (list?: Project[]) => {
  const cats: Record<string, { budget: number; count: number }> = {}
    ; (list ?? loadProjects()).forEach((p) => {
      if (!cats[p.category]) cats[p.category] = { budget: 0, count: 0 }
      cats[p.category].budget += p.allocatedBudget
      cats[p.category].count += 1
    })
  return Object.entries(cats).map(([name, v]) => ({ name, budget: v.budget, count: v.count }))
}

// Keep a named export `projects` for any legacy import that uses it directly
// (components that haven't been updated yet). It reads from localStorage so it
// stays consistent, but note it is NOT reactive — use ProjectContext for live data.
export const projects: Project[] = loadProjects()
