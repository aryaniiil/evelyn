import type { ReactNode } from 'react'
import { Search, ChevronDown, Plus } from 'lucide-react'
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
    <header className="chat-enter flex h-14 shrink-0 items-center gap-3 border-b border-white/5 bg-[#0d0d0f] px-4">
      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/5">
        <img src="/assets/mark.png" alt="Evelyn" className="h-5 w-5 object-contain" />
      </div>
      <div className="h-5 w-px bg-white/10" />

      <nav className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto">
        {visible.map((item) => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={cn(
              'flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] transition-colors',
              current === item.id ? 'bg-[#202024] text-white' : 'text-[#a1a4a5] hover:bg-[#202024] hover:text-white',
            )}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>

      <label className="flex h-9 w-48 shrink-0 items-center gap-2 rounded-lg bg-[#18181b] px-3">
        <Search className="h-3.5 w-3.5 text-[#6e727a]" />
        <input
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="Search"
          className="min-w-0 flex-1 bg-transparent text-[13px] text-white outline-none placeholder:text-[#6e727a]"
        />
      </label>

      <button
        onClick={onNew}
        className="flex shrink-0 items-center gap-1.5 rounded-lg bg-[#202024] px-3 py-2 text-[13px] text-white hover:bg-[#26262b]"
      >
        <Plus className="h-3.5 w-3.5" /> New chat
      </button>

      <button onClick={onProfile} className="flex shrink-0 items-center gap-2">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-[#202024] text-[10px] font-semibold text-white">
          {profileName.slice(0, 2).toUpperCase()}
        </span>
        <span className="hidden text-[11px] text-white lg:block">{profileName}</span>
        <ChevronDown className="hidden h-3 w-3 text-[#6e727a] lg:block" />
      </button>
    </header>
  )
}
