'use client'

import { useMemo, useState } from 'react'
import { MessageSquare, Plus, Search, Settings, Trash2 } from 'lucide-react'
import type { ThreadSummary } from '@/lib/api'
import { cn } from '@/lib/utils'

interface ConversationSidebarProps {
  threads: ThreadSummary[]
  activeId: string | null
  onSelect: (id: string) => void
  onNew: () => void
  onDelete: (id: string) => void
  onNavigate: (id: string) => void
  profileName: string
  online: boolean
}

function groupLabel(timestamp: number): string {
  const date = new Date(timestamp * 1000)
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const time = date.getTime()
  if (time >= startOfToday) return 'Today'
  if (time >= startOfToday - 86400000) return 'Yesterday'
  if (time >= startOfToday - 7 * 86400000) return 'Previous 7 days'
  return 'Older'
}

export default function ConversationSidebar({
  threads, activeId, onSelect, onNew, onDelete, onNavigate, profileName, online,
}: ConversationSidebarProps) {
  const [query, setQuery] = useState('')

  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const filtered = threads.filter((thread) => !needle || thread.title.toLowerCase().includes(needle))
    const map = new Map<string, ThreadSummary[]>()
    for (const thread of filtered) {
      const label = groupLabel(thread.updated_at)
      const list = map.get(label) ?? []
      list.push(thread)
      map.set(label, list)
    }
    return [...map.entries()]
  }, [threads, query])

  return (
    <aside className="flex h-full w-[264px] shrink-0 flex-col border-r border-white/[0.06] bg-[#141416]">
      <div className="flex h-[54px] shrink-0 items-center gap-2 px-4">
        <img src="/assets/wordmark.png" alt="Evelyn" className="h-6 w-auto object-contain invert" />
      </div>

      <div className="shrink-0 px-3 pb-2">
        <button
          onClick={onNew}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-white py-2.5 text-[13px] font-semibold text-black transition-colors hover:bg-white/85"
        >
          <Plus className="h-4 w-4" /> New chat
        </button>
      </div>

      <div className="shrink-0 px-3 pb-1">
        <label className="flex h-8 items-center gap-2 rounded-lg bg-white/[0.04] px-2.5">
          <Search className="h-3.5 w-3.5 text-[#6f6f78]" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search chats"
            className="min-w-0 flex-1 bg-transparent text-[12px] text-white outline-none placeholder:text-[#6f6f78]"
          />
        </label>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {threads.length === 0 && (
          <div className="px-3 py-8 text-center">
            <MessageSquare className="mx-auto mb-2 h-5 w-5 text-[#4d4d55]" />
            <p className="text-[12px] text-[#6f6f78]">No conversations yet.</p>
            <p className="mt-1 text-[11px] text-[#56565e]">Start a new chat to see it here.</p>
          </div>
        )}
        {groups.map(([label, groupThreads]) => (
          <div key={label} className="mb-1">
            <p className="px-2 pb-1 pt-3 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#5e5e67]">{label}</p>
            {groupThreads.map((thread) => (
              <div key={thread.id} className="group relative">
                <button
                  onClick={() => onSelect(thread.id)}
                  className={cn(
                    'flex w-full flex-col gap-0.5 rounded-lg py-2 pl-2.5 pr-8 text-left transition-colors',
                    activeId === thread.id
                      ? 'bg-white/[0.08] text-white'
                      : 'text-[#b8b8bf] hover:bg-white/[0.04] hover:text-white',
                  )}
                >
                  <span className="truncate text-[12.5px]">{thread.title}</span>
                  <span className="truncate font-mono text-[9.5px] text-[#63636c]">
                    {thread.workspace ? `${thread.workspace.split(/[\\/]/).pop()} · ` : ''}
                    {thread.model?.split('/').slice(-1)[0] ?? 'default'} · {thread.message_count} msg
                  </span>
                </button>
                <button
                  onClick={(event) => { event.stopPropagation(); onDelete(thread.id) }}
                  title="Delete chat"
                  className="absolute right-1.5 top-1/2 hidden -translate-y-1/2 rounded-md p-1.5 text-[#6f6f78] hover:bg-white/[0.08] hover:text-white group-hover:block"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="shrink-0 border-t border-white/[0.06] p-2.5">
        <button
          onClick={() => onNavigate('profile')}
          className="flex w-full items-center gap-2 rounded-lg px-1.5 py-1.5 text-left hover:bg-white/[0.04]"
        >
          <span className="grid h-7 w-7 place-items-center rounded-full bg-[#2a2a2f] text-[10.5px] font-semibold text-white">
            {profileName.slice(0, 2).toUpperCase()}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12.5px] text-[#ededf0]">{profileName}</span>
            <span className="flex items-center gap-1.5 text-[10px] text-[#6f6f78]">
              <span className={cn('h-1.5 w-1.5 rounded-full', online ? 'bg-white/80' : 'bg-[#5b5b63]')} />
              {online ? 'Local API online' : 'Local API offline'}
            </span>
          </span>
          <Settings className="h-3.5 w-3.5 text-[#6f6f78]" />
        </button>
      </div>
    </aside>
  )
}
