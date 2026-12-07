import type { ReactNode } from 'react'
import { Search, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface NavItem {
  id: string
  label: string
  icon: ReactNode
}

interface TopNavProps {
  items: NavItem[]
  current: string
  onNavigate: (id: string) => void
  onNew: () => void
  profileName: string
  onProfile: () => void
  query: string
  onQuery: (value: string) => void
}

export default function TopNav({
  items, current, onNavigate, onNew, profileName, onProfile, query, onQuery,
}: TopNavProps) {
  const visible = items.filter((item) => item.label.toLowerCase().includes(query.trim().toLowerCase()))
  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-white/5 bg-[#0d0d0f] px-4">
      <img src="/assets/wordmark.png" alt="Evelyn" className="h-7 w-auto shrink-0 object-contain invert" />
      <div className="h-5 w-px bg-white/10" />

      <nav className="ml-auto flex min-w-0 items-center gap-1 overflow-x-auto">
        {visible.map((item) => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            title={item.label}
            aria-label={item.label}
            className={cn(
              'grid h-9 w-9 shrink-0 place-items-center rounded-xl transition-colors',
              current === item.id ? 'bg-white/10 text-white' : 'text-[#a1a4a5] hover:bg-white/5 hover:text-white',
            )}
          >
            {item.icon}
          </button>
        ))}
      </nav>

      <label className="flex h-9 w-44 shrink-0 items-center gap-2 rounded-xl bg-[#18181b] px-3">
        <Search className="h-4 w-4 text-[#6e727a]" />
        <input
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="Search"
          className="min-w-0 flex-1 bg-transparent text-[13px] text-white outline-none placeholder:text-[#6e727a]"
        />
      </label>

      <button
        onClick={onNew}
        title="New chat"
        aria-label="New chat"
        className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/10 text-white hover:bg-white/15"
      >
        <Plus className="h-4 w-4" />
      </button>

      <div className="relative shrink-0">
        <button onClick={onProfile} title={profileName} aria-label="Profile" className="grid h-9 w-9 place-items-center rounded-full bg-white/5 text-[11px] font-semibold text-white hover:bg-white/10">
          {profileName.slice(0, 2).toUpperCase()}
        </button>
        <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border-2 border-[#0d0d0f] bg-[#3ad389]" />
      </div>
    </header>
  )
}
