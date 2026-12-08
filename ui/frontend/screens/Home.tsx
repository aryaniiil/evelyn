'use client'

import { useState } from 'react'
import { FolderOpen, Paperclip, Mic } from 'lucide-react'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import WorkspacePicker from '@/components/chat/WorkspacePicker'
import type { ThreadMessage } from '@/lib/api'

interface HomeProps {
  onRun: (text: string) => void
  messages: ThreadMessage[]
  onOpenChat: () => void
  workspace: string
  onWorkspaceChange: (path: string) => void
}

export default function Home({ onRun, messages, onOpenChat, workspace, onWorkspaceChange }: HomeProps) {
  const [draft, setDraft] = useState('')
  const [pickerOpen, setPickerOpen] = useState(false)
  const date = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date())

  return (
    <div className="mx-auto max-w-[760px] px-10 py-12">
      <header className="mb-7">
        <p className="font-mono text-[11px] text-[#6e727a]">{date}</p>
        <h1 className="mt-2 text-[32px] leading-tight text-white [font-family:var(--font-display)]">Good evening, Clara.</h1>
      </header>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          const text = draft.trim()
          if (!text) return
          setDraft('')
          onRun(text)
          onOpenChat()
        }}
        className="overflow-hidden rounded-2xl bg-[#18181b]"
      >
        <Textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={2}
          placeholder="What would you like me to do?"
          className="resize-none border-0 bg-transparent px-4 py-4 text-[16px] text-[#f0f0f0] focus-visible:ring-0 focus-visible:ring-offset-0 placeholder:text-[#6e727a]"
        />
        <div className="flex items-center justify-between bg-[#202024] px-3 py-2">
          <div className="flex items-center gap-1">
            <Button type="button" variant="ghost" size="icon" className="text-[#a1a4a5]"><Paperclip className="h-4 w-4" /></Button>
            <Button type="button" variant="ghost" size="icon" className="text-[#a1a4a5]"><Mic className="h-4 w-4" /></Button>
            <span className="ml-2 font-mono text-[11px] text-[#6e727a]">Local · PC</span>
          </div>
          <Button type="submit" className="bg-[#202024] text-white hover:bg-[#26262b]">Run task</Button>
        </div>
      </form>

      <div className="mt-3 flex items-center gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2">
        <FolderOpen className="h-3.5 w-3.5 shrink-0 text-[#8b8b94]" />
        <span className="min-w-0 flex-1 truncate font-mono text-[10.5px] text-[#a1a1aa]" title={workspace}>
          {workspace || 'No folder selected'}
        </span>
        <button onClick={() => setPickerOpen(true)} className="shrink-0 text-[11px] text-white underline underline-offset-2">
          Change folder
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
        {['Write code', 'Control computer', 'Research', 'Create automation'].map((label) => (
          <button key={label} onClick={onOpenChat} className="text-[12px] text-[#a1a4a5] hover:text-white">{label}</button>
        ))}
      </div>

      <section className="mt-10">
        <div className="flex items-baseline justify-between border-b border-white/5 pb-2">
          <h2 className="text-[14px] font-semibold text-white">Activity</h2>
          <button onClick={onOpenChat} className="text-[12px] text-[#a1a4a5] hover:text-white">View all</button>
        </div>
        <div className="mt-1">
          {[
            ['01', 'Audit OAuth2 token refresh', 'Inspecting session expiry edge cases', '4m'],
            ['02', 'Prepare Q4 research brief', '8 sources collected', '11m'],
          ].map(([index, title, meta, time]) => (
            <div key={index} className="flex items-baseline gap-4 rounded-lg p-3 hover:bg-[#18181b]">
              <span className="w-5 font-mono text-[11px] text-[#6e727a]">{index}</span>
              <div className="min-w-0 flex-1">
                <div className="text-[13px] text-[#f0f0f0]">{title}</div>
                <div className="mt-0.5 text-[11px] text-[#a1a4a5]">{meta}</div>
              </div>
              <span className="font-mono text-[11px] text-[#6e727a]">{time}</span>
            </div>
          ))}
        </div>
      </section>
      {messages.length > 0 && <span className="sr-only">{messages.length} messages in this thread</span>}

      <WorkspacePicker
        open={pickerOpen}
        current={workspace}
        onSelect={onWorkspaceChange}
        onClose={() => setPickerOpen(false)}
      />
    </div>
  )
}
