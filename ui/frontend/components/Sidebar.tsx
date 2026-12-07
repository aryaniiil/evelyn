import { Search, ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface NavItem {
  id: string
  label: string
  icon: ReactNode
}

interface SidebarProps {
  items: NavItem[]
  groups: { title: string; ids: string[] }[]
  current: string
  onNavigate: (id: string) => void
  onNew: () => void
  profileName: string
  onProfile: () => void
  query: string
  onQuery: (value: string) => void
}

export default function Sidebar({
  items, groups, current, onNavigate, onNew, profileName, onProfile, query, onQuery,
}: SidebarProps) {
  const visible = (id: string) => {
    const item = items.find((i) => i.id === id)
    return !query.trim() || item?.label.toLowerCase().includes(query.trim().toLowerCase())
  }

  return (
    <aside className="rail-enter flex h-full w-60 shrink-0 flex-col overflow-hidden bg-[#0d0d0f]">
      <div className="flex h-14 items-center px-4">
        <div className="grid h-9 w-9 place-items-center rounded-xl bg-white/5">
          <img src="/assets/mark.png" alt="Evelyn" className="h-5 w-5 object-contain" />
        </div>
      </div>

      <div className="px-3 pb-2">
        <label className="flex h-8 items-center gap-2 rounded-lg bg-[#18181b] px-2.5">
          <Search className="h-3.5 w-3.5 text-[#6e727a]" />
          <input
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder="Search"
            className="min-w-0 flex-1 bg-transparent text-[12px] text-white outline-none placeholder:text-[#6e727a]"
          />
        </label>
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        <button
          onClick={onNew}
          className="mb-2 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] text-[#a1a4a5] hover:bg-[#202024] hover:text-white"
        >
          <span className="text-base leading-none">+</span> New conversation
        </button>
        {groups.map((group) => (
          <div key={group.title}>
            <p className="px-2.5 pb-1 pt-3 font-mono text-[10px] uppercase tracking-wider text-[#6e727a]">{group.title}</p>
            {group.ids.filter(visible).map((id) => {
              const item = items.find((i) => i.id === id)!
              return (
                <button
                  key={id}
                  onClick={() => onNavigate(id)}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] transition-colors',
                    current === id ? 'bg-[#202024] text-white' : 'text-[#a1a4a5] hover:bg-[#202024] hover:text-white',
                  )}
                >
                  {item.icon}
                  {item.label}
                </button>
              )
            })}
          </div>
        ))}
      </nav>

      <div className="border-t border-white/5 p-3">
        <button onClick={onProfile} className="mb-3 flex w-full items-center gap-2 rounded-lg px-1 text-left hover:bg-white/5">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-[#202024] text-[11px] font-semibold text-white">
            {profileName.slice(0, 2).toUpperCase()}
          </span>
          <span className="min-w-0 flex-1 truncate text-[13px] text-white">{profileName}</span>
          <ChevronDown className="h-3.5 w-3.5 text-[#6e727a]" />
        </button>
        <div className="flex items-center gap-2 px-1 font-mono text-[11px] text-[#6e727a]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#3ad389]" />
          Local · Cloud standby
        </div>
      </div>
    </aside>
  )
}
