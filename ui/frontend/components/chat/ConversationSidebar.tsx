'use client'

import { useMemo, useState } from 'react'
import { FolderGit2, MessageSquare, Pencil, Plus, Search, Settings, Trash2 } from 'lucide-react'
import type { ThreadSummary } from '@/lib/api'
import { cn } from '@/lib/utils'

interface ConversationSidebarProps {
  threads: ThreadSummary[]
  activeId: string | null
  onSelect: (id: string) => void
  onNew: () => void
  onDelete: (id: string) => void
  onRename: (id: string, title: string) => void
  onChatSettings: () => void
  profileName: string
  active: boolean
}

export default function ConversationSidebar({
  threads, activeId, onSelect, onNew, onDelete, onRename, onChatSettings, profileName, active,
}: ConversationSidebarProps) {
  const [query, setQuery] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState('')

  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const filtered = threads.filter((thread) => !needle || thread.title.toLowerCase().includes(needle))
    const map = new Map<string, ThreadSummary[]>()
    for (const thread of filtered) {
      const key = thread.workspace || ''
      const list = map.get(key) ?? []
      list.push(thread)
      map.set(key, list)
    }
    return [...map.entries()]
      .map(([path, list]) => ({
        path,
        name: path ? (path.split(/[\\/]/).filter(Boolean).pop() ?? path) : 'No workspace',
        threads: [...list].sort((a, b) => b.updated_at - a.updated_at),
      }))
      .sort((a, b) => b.threads[0].updated_at - a.threads[0].updated_at)
  }, [threads, query])

  const startRename = (thread: ThreadSummary) => {
    setEditingId(thread.id)
    setDraft(thread.title)
  }

  const commitRename = (id: string) => {
    const title = draft.trim()
    if (title) onRename(id, title)
    setEditingId(null)
  }

  return (
    <aside className="flex h-full w-[264px] shrink-0 flex-col border-r border-white/[0.06] bg-[#141416]">
      <div
        className={cn('flex h-[54px] shrink-0 items-center gap-2 px-4', active && 'sidebar-in')}
        style={{ animationDelay: '40ms' }}
      >
        <img src="/assets/wordmark.png" alt="Evelyn" className="h-6 w-auto object-contain invert" />
      </div>

      <div
        className={cn('shrink-0 px-3 pb-2', active && 'sidebar-in')}
        style={{ animationDelay: '90ms' }}
      >
        <button
          onClick={onNew}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-white py-2.5 text-[13px] font-semibold text-black transition-colors hover:bg-white/85"
        >
          <Plus className="h-4 w-4" /> New chat
        </button>
      </div>

      <div
        className={cn('shrink-0 px-3 pb-1', active && 'sidebar-in')}
        style={{ animationDelay: '140ms' }}
      >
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

      <div
        className={cn('min-h-0 flex-1 overflow-y-auto px-2 pb-3', active && 'sidebar-in')}
        style={{ animationDelay: '190ms' }}
      >
        {threads.length === 0 && (
          <div className="px-3 py-8 text-center">
            <MessageSquare className="mx-auto mb-2 h-5 w-5 text-[#4d4d55]" />
            <p className="text-[12px] text-[#6f6f78]">No conversations yet.</p>
            <p className="mt-1 text-[11px] text-[#56565e]">Start a new chat to see it here.</p>
          </div>
        )}
        {groups.map((group) => (
          <div key={group.path || '__none'} className="mb-2">
            <div className="flex items-center gap-1.5 px-2 pb-1 pt-3" title={group.path || undefined}>
              <FolderGit2 className="h-3 w-3 shrink-0 text-[#6f6f78]" />
              <span className="min-w-0 flex-1 truncate font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#6f6f78]">
                {group.name}
              </span>
              <span className="font-mono text-[9.5px] text-[#56565e]">{group.threads.length}</span>
            </div>
            {group.threads.map((thread) => (
              <div key={thread.id} className="group relative">
                {editingId === thread.id ? (
                  <input
                    autoFocus
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onBlur={() => commitRename(thread.id)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') commitRename(thread.id)
                      if (event.key === 'Escape') setEditingId(null)
                    }}
                    className="mb-0.5 w-full rounded-lg border border-white/15 bg-[#202024] px-2.5 py-1.5 text-[12.5px] text-white outline-none"
                  />
                ) : (
                  <button
                    onClick={() => onSelect(thread.id)}
                    onDoubleClick={() => startRename(thread)}
                    title={thread.title}
                    className={cn(
                      'flex w-full items-center rounded-lg py-2 pl-2.5 pr-14 text-left text-[12.5px] transition-colors',
                      activeId === thread.id
                        ? 'bg-white/[0.08] text-white'
                        : 'text-[#b8b8bf] hover:bg-white/[0.04] hover:text-white',
                    )}
                  >
                    <span className="truncate">{thread.title}</span>
                  </button>
                )}
                <div className="absolute right-1.5 top-1/2 flex -translate-y-1/2 items-center gap-0.5 rounded-md bg-[#141416]/90 opacity-50 transition-opacity group-hover:opacity-100">
                  <button
                    onClick={() => startRename(thread)}
                    title="Rename chat"
                    className="rounded-md p-1.5 text-[#6f6f78] hover:bg-white/[0.08] hover:text-white"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  <button
                    onClick={() => onDelete(thread.id)}
                    title="Delete chat"
                    className="rounded-md p-1.5 text-[#6f6f78] hover:bg-white/[0.08] hover:text-white"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>

      <div
        className={cn('shrink-0 border-t border-white/[0.06] p-2.5', active && 'sidebar-in')}
        style={{ animationDelay: '250ms' }}
      >
        <button
          onClick={onChatSettings}
          title="Chat settings"
          className="flex w-full items-center gap-2 rounded-lg px-1.5 py-1.5 text-left hover:bg-white/[0.04]"
        >
          <span className="grid h-7 w-7 place-items-center rounded-full bg-[#2a2a2f] text-[10.5px] font-semibold text-white">
            {profileName.slice(0, 2).toUpperCase()}
          </span>
          <span className="min-w-0 flex-1 truncate text-[12.5px] text-[#ededf0]">{profileName}</span>
          <Settings className="h-3.5 w-3.5 text-[#6f6f78]" />
        </button>
      </div>
    </aside>
  )
}
