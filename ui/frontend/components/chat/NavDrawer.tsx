'use client'

import { MessageSquare, Plus, X } from 'lucide-react'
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
  onNew: () => void
  onClose: () => void
}

export default function NavDrawer({
  open, items, groups, current, threads, activeId, onNavigate, onSelect, onNew, onClose,
}: NavDrawerProps) {
  if (!open) return null

  const go = (id: string) => { onNavigate(id); onClose() }

  return (
    <div className="fixed inset-0 z-[65] flex bg-black/70" onClick={onClose}>
      <aside
        className="flex h-full w-[280px] shrink-0 flex-col border-r border-white/[0.08] bg-[#101012] shadow-2xl shadow-black/60"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex h-[54px] shrink-0 items-center gap-2 border-b border-white/[0.06] px-4">
          <img src="/assets/wordmark.png" alt="Evelyn" className="h-6 w-auto object-contain invert" />
          <button onClick={onClose} title="Close menu" className="ml-auto grid h-7 w-7 place-items-center rounded-lg text-[#8b8b94] hover:bg-white/[0.06] hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="shrink-0 p-3">
          <button
            onClick={() => { onNew(); onClose() }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.08] py-2 text-[12.5px] font-medium text-white hover:bg-white/[0.14]"
          >
            <Plus className="h-4 w-4" /> New chat
          </button>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
          {groups.map((group) => (
            <div key={group.title} className="mb-1">
              <p className="px-2 pb-1 pt-3 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#5e5e67]">{group.title}</p>
              {group.ids.map((id) => {
                const item = items.find((nav) => nav.id === id)
                if (!item) return null
                return (
                  <button
                    key={id}
                    onClick={() => go(id)}
                    className={cn(
                      'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12.5px] transition-colors',
                      current === id ? 'bg-white/[0.1] text-white' : 'text-[#a1a1aa] hover:bg-white/[0.05] hover:text-white',
                    )}
                  >
                    {item.icon}
                    {item.label}
                  </button>
                )
              })}
            </div>
          ))}

          {threads.length > 0 && (
            <div className="mt-2">
              <p className="px-2 pb-1 pt-3 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#5e5e67]">Conversations</p>
              {threads.slice(0, 10).map((thread) => (
                <button
                  key={thread.id}
                  onClick={() => { onSelect(thread.id); onClose() }}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12px] transition-colors',
                    activeId === thread.id ? 'bg-white/[0.08] text-white' : 'text-[#8b8b94] hover:bg-white/[0.05] hover:text-white',
                  )}
                >
                  <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{thread.title}</span>
                </button>
              ))}
            </div>
          )}
        </nav>
      </aside>
      <div className="min-w-0 flex-1" />
    </div>
  )
}
