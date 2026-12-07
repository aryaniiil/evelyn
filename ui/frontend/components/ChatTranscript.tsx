'use client'

import { useEffect, useRef, useState } from 'react'
import {
  ArrowUp, Check, Copy, Paperclip, RotateCcw, ThumbsDown, ThumbsUp, ChevronDown,
} from 'lucide-react'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export interface ChatMessage {
  role: 'user' | 'assistant'
  text: string
  time?: string
}

interface ChatTranscriptProps {
  messages: ChatMessage[]
  busy: boolean
  onSend: (text: string) => void
}

function MessageBody({ text }: { text: string }) {
  const blocks = text.split(/```/)
  return (
    <>
      {blocks.map((block, index) => {
        if (!block.trim()) return null
        if (index % 2 === 1) {
          const code = block.replace(/^[a-zA-Z]+\n/, '')
          return (
            <pre key={index} className="my-3 overflow-x-auto rounded-lg border border-white/10 bg-[#0b0b0e] p-4 font-mono text-[12px] leading-relaxed text-[#c7d2fe]">
              <code>{code}</code>
            </pre>
          )
        }
        return <p key={index} className="whitespace-pre-wrap text-[14px] leading-[1.7] text-[#f0f0f0]">{block}</p>
      })}
    </>
  )
}

export default function ChatTranscript({ messages, busy, onSend }: ChatTranscriptProps) {
  const [draft, setDraft] = useState('')
  const [copied, setCopied] = useState<number | null>(null)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const send = () => {
    const text = draft.trim()
    if (!text || busy) return
    onSend(text)
    setDraft('')
  }

  const regenerate = () => {
    const lastUser = [...messages].reverse().find((message) => message.role === 'user')
    if (lastUser) onSend(lastUser.text)
  }

  const copy = async (text: string, index: number) => {
    try { await navigator.clipboard.writeText(text) } catch { /* clipboard unavailable */ }
    setCopied(index)
    setTimeout(() => setCopied(null), 1200)
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#121214]">
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto flex max-w-[748px] flex-col gap-3">
          {messages.length === 0 && (
            <div className="py-20 text-center text-[13px] text-[#6e727a]">No messages yet. Send a task to begin.</div>
          )}
          {messages.map((message, index) => (
            <div key={index} className={cn('flex flex-col gap-1.5', message.role === 'user' ? 'items-end' : 'items-start')}>
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-[#6e727a]">
                {message.role === 'user' ? 'You' : 'Evelyn'}
                {message.time && <span className="normal-case tracking-normal">{message.time}</span>}
              </div>

              {message.role === 'user' ? (
                <>
                  <div className="max-w-[72%] rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                    <MessageBody text={message.text} />
                  </div>
                  <div className="flex items-center gap-1 pr-1">
                    <button onClick={() => copy(message.text, index)} title="Copy" className="grid h-6 w-6 place-items-center rounded-md text-[#6e727a] hover:bg-white/5 hover:text-white">
                      {copied === index ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="w-full"><MessageBody text={message.text} /></div>
                  <div className="flex items-center gap-1 pt-1">
                    <button onClick={() => copy(message.text, index)} title="Copy" className="grid h-7 w-7 place-items-center rounded-md text-[#6e727a] hover:bg-white/5 hover:text-white">
                      {copied === index ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    </button>
                    <button title="Good response" className="grid h-7 w-7 place-items-center rounded-md text-[#6e727a] hover:bg-white/5 hover:text-white"><ThumbsUp className="h-4 w-4" /></button>
                    <button title="Bad response" className="grid h-7 w-7 place-items-center rounded-md text-[#6e727a] hover:bg-white/5 hover:text-white"><ThumbsDown className="h-4 w-4" /></button>
                    <button title="Regenerate" onClick={regenerate} className="grid h-7 w-7 place-items-center rounded-md text-[#6e727a] hover:bg-white/5 hover:text-white"><RotateCcw className="h-4 w-4" /></button>
                  </div>
                </>
              )}
            </div>
          ))}
          {busy && <div className="py-2 font-mono text-[11px] text-[#a1a4a5]">Evelyn is working…</div>}
          <div ref={endRef} />
        </div>
      </div>

      <div className="shrink-0 border-t border-white/5 bg-[#101012] px-6 py-4">
        <div className="mx-auto max-w-[748px]">
          <div className="rounded-2xl border border-white/10 bg-[#18181b]">
            <Textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
              rows={2}
              placeholder="Message Evelyn..."
              className="min-h-[52px] resize-none border-0 bg-transparent px-4 py-3 text-[15px] text-white outline-none focus-visible:ring-0 focus-visible:ring-offset-0 placeholder:text-[#6e727a]"
            />
            <div className="flex items-center justify-between gap-3 px-3 pb-3">
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" title="Attach file" className="text-[#a1a4a5] hover:bg-white/5"><Paperclip className="h-4 w-4" /></Button>
                <button className="flex items-center gap-1.5 rounded-lg bg-white/5 px-3 py-1.5 text-[12px] text-[#a1a4a5] hover:bg-white/10">
                  Workspace write <ChevronDown className="h-3 w-3" />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button className="flex items-center gap-1.5 rounded-lg bg-white/5 px-3 py-1.5 text-[12px] text-[#a1a4a5] hover:bg-white/10">
                  Codex <ChevronDown className="h-3 w-3" />
                </button>
                <Button onClick={send} disabled={!draft.trim() || busy} title="Send" className="grid h-9 w-9 place-items-center rounded-xl bg-white text-black hover:bg-white/90 disabled:opacity-40">
                  <ArrowUp className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
