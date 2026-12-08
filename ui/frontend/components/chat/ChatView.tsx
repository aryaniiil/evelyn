'use client'

import { AlertTriangle, BookOpen, Code2, FlaskConical, Plus, Settings2, Workflow } from 'lucide-react'
import type { ModelInfo, ThreadMessage, ThreadSummary } from '@/lib/api'
import ConversationSidebar from '@/components/chat/ConversationSidebar'
import MessageList from '@/components/chat/MessageList'
import Composer from '@/components/chat/Composer'
import { cn } from '@/lib/utils'

interface ChatViewProps {
  threads: ThreadSummary[]
  activeThread: ThreadSummary | null
  messages: ThreadMessage[]
  models: ModelInfo[]
  model: string
  onModelChange: (id: string) => void
  onSend: (text: string) => void
  busy: boolean
  onNew: () => void
  onSelect: (id: string) => void
  onDelete: (id: string) => void
  onNavigate: (id: string) => void
  onManageModels: () => void
  profileName: string
  online: boolean
}

const SUGGESTIONS = [
  { icon: Code2, title: 'Write code', prompt: 'Help me write a small feature. Ask me what I am building first.', hint: 'Build or refactor a component' },
  { icon: BookOpen, title: 'Explain something', prompt: 'Explain how this codebase is organised and where I should start.', hint: 'Read and summarise a codebase' },
  { icon: FlaskConical, title: 'Research a topic', prompt: 'Research a topic for me. Ask me which topic and how deep you should go.', hint: 'Gather sources and findings' },
  { icon: Workflow, title: 'Automate a task', prompt: 'Help me automate a recurring task. Ask what I do repeatedly.', hint: 'Turn repetition into a workflow' },
]

export default function ChatView({
  threads, activeThread, messages, models, model, onModelChange, onSend, busy,
  onNew, onSelect, onDelete, onNavigate, onManageModels, profileName, online,
}: ChatViewProps) {
  const selectedModel = models.find((item) => item.id === model)
  const empty = messages.length === 0

  return (
    <div className="flex h-full overflow-hidden bg-[#0f0f11]">
      <div className="hidden md:flex">
        <ConversationSidebar
          threads={threads}
          activeId={activeThread?.id ?? null}
          onSelect={onSelect}
          onNew={onNew}
          onDelete={onDelete}
          onNavigate={onNavigate}
          profileName={profileName}
          online={online}
        />
      </div>

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[54px] shrink-0 items-center gap-2.5 border-b border-white/[0.06] bg-[#0f0f11] px-4">
          <span className="truncate text-[13px] font-medium text-[#ededf0]">
            {activeThread?.title ?? 'New chat'}
          </span>
          {selectedModel && (
            <span className="hidden rounded-md bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-[#8b8b94] sm:inline">
              {selectedModel.name}
            </span>
          )}
          <div className="ml-auto flex items-center gap-1.5">
            <span className={cn('h-1.5 w-1.5 rounded-full', online ? 'bg-[#9fe870]' : 'bg-[#5b5b63]')} />
            <span className="mr-1 font-mono text-[10px] text-[#5e5e67]">{online ? 'online' : 'offline'}</span>
            <button onClick={onNew} title="New chat" className="grid h-8 w-8 place-items-center rounded-lg text-[#9a9aa3] hover:bg-white/[0.06] hover:text-white md:hidden">
              <Plus className="h-4 w-4" />
            </button>
            <button onClick={() => onNavigate('profile')} title="Settings" className="grid h-8 w-8 place-items-center rounded-lg text-[#9a9aa3] hover:bg-white/[0.06] hover:text-white">
              <Settings2 className="h-4 w-4" />
            </button>
          </div>
        </header>

        {empty ? (
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-8">
            <div className="w-full max-w-[760px]">
              <div className="mb-7 text-center">
                <span className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-[#9fe870]/10 ring-1 ring-[#9fe870]/20">
                  <img src="/assets/mark.png" alt="" className="h-6 w-6 object-contain invert" />
                </span>
                <h1 className="text-[24px] font-semibold tracking-tight text-[#f1f1f4]">Hi, I&apos;m Evelyn.</h1>
                <p className="mt-1.5 text-[13px] text-[#8b8b94]">
                  Your local agent for code, research and computer work.
                </p>
              </div>

              <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {SUGGESTIONS.map(({ icon: Icon, title, prompt, hint }) => (
                  <button
                    key={title}
                    onClick={() => onSend(prompt)}
                    disabled={busy}
                    className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-[#17171a] px-3.5 py-3 text-left transition-colors hover:border-white/[0.12] hover:bg-[#1d1d21] disabled:opacity-50"
                  >
                    <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white/[0.05] text-[#c7c7cd]">
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[12.5px] font-medium text-[#ededf0]">{title}</span>
                      <span className="mt-0.5 block text-[11px] leading-relaxed text-[#73737c]">{hint}</span>
                    </span>
                  </button>
                ))}
              </div>

              {selectedModel && !selectedModel.available && (
                <div className="mb-3 flex items-center gap-2 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-3 py-2 text-[11.5px] text-amber-200/80">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span className="min-w-0 flex-1 truncate">{selectedModel.reason ?? 'This model needs setup.'}</span>
                  <button onClick={onManageModels} className="shrink-0 underline underline-offset-2 hover:text-amber-100">
                    Open settings
                  </button>
                </div>
              )}

              <Composer
                onSend={onSend}
                busy={busy}
                models={models}
                model={model}
                onModelChange={onModelChange}
                onManageModels={onManageModels}
              />
            </div>
          </div>
        ) : (
          <>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <MessageList
                messages={messages}
                busy={busy}
                onRegenerate={() => {
                  const lastUser = [...messages].reverse().find((message) => message.role === 'user')
                  if (lastUser) onSend(lastUser.text)
                }}
              />
            </div>
            <div className="shrink-0 px-4 pb-4 pt-1">
              <div className="mx-auto w-full max-w-[820px]">
                {selectedModel && !selectedModel.available && (
                  <div className="mb-2 flex items-center gap-2 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-3 py-2 text-[11.5px] text-amber-200/80">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span className="min-w-0 flex-1 truncate">{selectedModel.reason ?? 'This model needs setup.'}</span>
                    <button onClick={onManageModels} className="shrink-0 underline underline-offset-2 hover:text-amber-100">
                      Open settings
                    </button>
                  </div>
                )}
                <Composer
                  onSend={onSend}
                  busy={busy}
                  models={models}
                  model={model}
                  onModelChange={onModelChange}
                  onManageModels={onManageModels}
                />
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
