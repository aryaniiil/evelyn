'use client'

import { Plus, Trash2 } from 'lucide-react'
import type { NavItem } from '@/components/Sidebar'
import type { ThreadSummary } from '@/lib/api'
import { cn } from '@/lib/utils'

interface NavDrawerProps {
  open: boolean
  items: NavItem[]
  groups: { title: string; ids: string[] }[]
  current: string
  threads: ThreadSummary[]
  activeId: string | null
  onNavigate: (id: string) => void
  onSelect: (id: string) => void
  onDelete: (id: string) => void
  onNew: () => void
  onClose: () => void
}

export default function NavDrawer({
  open, items, groups, current, threads, activeId, onNavigate, onSelect, onDelete, onNew, onClose,
}: NavDrawerProps) {
  if (!open) return null

  const go = (id: string) => { onNavigate(id); onClose() }

  return (
    <>
      <div className="fixed inset-0 z-[84]" onClick={onClose} aria-hidden="true" />
      <div className="nav-shift-in absolute left-3 top-[58px] z-[85] max-h-[72vh] w-[320px] overflow-y-auto rounded-xl border border-white/10 bg-[#18181b] p-2 shadow-2xl shadow-black/70">
        <button
          onClick={() => { onNew(); onClose() }}
          className="mb-2 flex w-full items-center justify-center gap-2 rounded-lg bg-white py-2 text-[12.5px] font-semibold text-black hover:bg-white/85"
        >
          <Plus className="h-4 w-4" /> New chat
        </button>

        {groups.map((group) => (
          <div key={group.title} className="mb-1">
            <p className="px-2 pb-1 pt-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-[#5e5e67]">{group.title}</p>
            <div className="grid grid-cols-2 gap-1">
              {group.ids.map((id) => {
                const item = items.find((nav) => nav.id === id)
                if (!item) return null
                return (
                  <button
                    key={id}
                    onClick={() => go(id)}
                    className={cn(
                      'flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-left text-[11.5px] transition-colors',
                      current === id ? 'bg-white/[0.1] text-white' : 'text-[#a1a1aa] hover:bg-white/[0.06] hover:text-white',
                    )}
                  >
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        ))}

        {threads.length > 0 && (
          <div className="mt-1 border-t border-white/[0.06] pt-1">
            <p className="px-2 pb-1 pt-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-[#5e5e67]">Conversations</p>
            {threads.slice(0, 8).map((thread) => (
              <div key={thread.id} className="group flex items-center gap-1">
                <button
                  onClick={() => { onSelect(thread.id); onClose() }}
                  className={cn(
                    'min-w-0 flex-1 truncate rounded-lg px-2 py-1.5 text-left text-[11.5px] transition-colors',
                    activeId === thread.id ? 'bg-white/[0.08] text-white' : 'text-[#8b8b94] hover:bg-white/[0.05] hover:text-white',
                  )}
                >
                  {thread.title}
                </button>
                <button
                  onClick={() => onDelete(thread.id)}
                  title="Delete chat"
                  className="rounded-md p-1.5 text-[#6f6f78] hover:bg-white/[0.08] hover:text-white"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
