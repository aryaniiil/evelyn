import { MessageSquare, Plus, Settings } from 'lucide-react'
import type { Thread } from '@/lib/api'
import { cn } from '@/lib/utils'

interface HistoryPanelProps {
  threads: Thread[]
  activeId: string | null
  onSelect: (id: string) => void
  onNew: () => void
}

export default function HistoryPanel({ threads, activeId, onSelect, onNew }: HistoryPanelProps) {
  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-white/5 bg-[#0d0d0f] p-3">
      <button
        onClick={onNew}
        className="mb-3 flex w-full items-center gap-2 rounded-xl bg-white/5 px-3 py-2.5 text-[13px] text-white hover:bg-white/10"
      >
        <Plus className="h-3.5 w-3.5" /> New conversation
      </button>
      <p className="mb-2 px-2 font-mono text-[10px] uppercase tracking-wider text-[#6e727a]">Recent</p>
      <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto">
        {threads.length === 0 && (
          <p className="px-2 py-3 text-[12px] text-[#6e727a]">No conversations yet.</p>
        )}
        {threads.map((thread) => (
          <button
            key={thread.id}
            onClick={() => onSelect(thread.id)}
            className={cn(
              'flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left font-mono text-[12px] transition-colors',
              activeId === thread.id ? 'bg-[#202024] text-white' : 'text-[#a1a4a5] hover:bg-[#202024] hover:text-white',
            )}
          >
            <MessageSquare className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{thread.id.slice(0, 8)}</span>
          </button>
        ))}
      </div>
      <button className="mt-2 flex items-center gap-2 border-t border-white/5 px-2 pt-3 text-[12px] text-[#a1a4a5] hover:text-white">
        <Settings className="h-3.5 w-3.5" /> Settings
      </button>
    </aside>
  )
}
