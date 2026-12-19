import { Construction } from 'lucide-react'

export default function PlaceholderPage({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] p-8 text-center">
      <div className="w-16 h-16 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center mb-6">
        <Construction className="w-8 h-8 text-slate-400" />
      </div>
      <h1 className="text-white text-2xl font-bold mb-3">{title}</h1>
      <p className="text-slate-400 max-w-sm text-sm leading-relaxed mb-8">{description}</p>
      <div className="bg-blue-600/10 border border-blue-500/30 rounded-lg px-5 py-3">
        <p className="text-blue-400 text-sm font-medium">Phase 2 — Coming Soon</p>
        <p className="text-slate-500 text-xs mt-1">This module will be built in the next development phase.</p>
      </div>
    </div>
  )
}
