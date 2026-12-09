'use client'

import { useEffect, useRef, useState } from 'react'
import { parseToolMarkup } from '@/lib/model-output'
import { AlertCircle, Check, Copy, RotateCcw, ThumbsDown, ThumbsUp } from 'lucide-react'
import type { ThreadMessage } from '@/lib/api'
import Markdown from '@/components/chat/Markdown'
import { cn } from '@/lib/utils'

interface MessageListProps {
  messages: ThreadMessage[]
  busy: boolean
  onRegenerate: () => void
}

function Avatar() {
  return (
    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white/[0.08] ring-1 ring-white/10">
      <img src="/assets/mark.png" alt="" className="h-4 w-4 object-contain invert" />
    </span>
  )
}

function ThinkDots() {
  return (
    <span className="flex items-center gap-1">
      <span className="think-dot" /><span className="think-dot" /><span className="think-dot" />
    </span>
  )
}

export default function MessageList({ messages, busy, onRegenerate }: MessageListProps) {
  const endRef = useRef<HTMLDivElement>(null)
  const [copied, setCopied] = useState<number | null>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, busy])

  const copy = async (text: string, index: number) => {
    try { await navigator.clipboard.writeText(text) } catch { /* clipboard unavailable */ }
    setCopied(index)
    setTimeout(() => setCopied(null), 1200)
  }

  const actions = (message: ThreadMessage, index: number) => (
    <div className="mt-1 flex items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-within:opacity-100">
      {message.time && <span className="mr-1.5 font-mono text-[10px] text-[#5e5e67]">{message.time}</span>}
      <button onClick={() => copy(message.text, index)} title="Copy" className="grid h-6.5 w-6.5 place-items-center rounded-md p-1 text-[#73737c] hover:bg-white/[0.06] hover:text-white">
        {copied === index ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      </button>
      <button title="Good response" className="grid h-6.5 w-6.5 place-items-center rounded-md p-1 text-[#73737c] hover:bg-white/[0.06] hover:text-white"><ThumbsUp className="h-3.5 w-3.5" /></button>
      <button title="Bad response" className="grid h-6.5 w-6.5 place-items-center rounded-md p-1 text-[#73737c] hover:bg-white/[0.06] hover:text-white"><ThumbsDown className="h-3.5 w-3.5" /></button>
      <button title="Regenerate" onClick={onRegenerate} className="grid h-6.5 w-6.5 place-items-center rounded-md p-1 text-[#73737c] hover:bg-white/[0.06] hover:text-white"><RotateCcw className="h-3.5 w-3.5" /></button>
    </div>
  )

  return (
    <div className="mx-auto flex w-full max-w-[820px] flex-col gap-6 px-4 py-6 sm:px-6">
      {messages.map((message, index) => {
        const parsed = message.role === 'assistant'
          ? parseToolMarkup(message.text)
          : { text: message.text, activities: [] as { kind: string; text: string }[] }
        const shownActivities = [
          ...(message.activities ?? []),
          ...parsed.activities.map((activity, activityIndex) => ({
            kind: activity.kind,
            text: activity.text,
            status: 'model',
            id: `model-${activityIndex}`,
          })),
        ]
        return (
        <div key={message.id ?? index} className="group chat-enter">
          {message.role === 'user' ? (
            <div className="flex flex-col items-end gap-1">
              <div className="max-w-[80%] rounded-2xl rounded-br-md bg-[#26262b] px-4 py-2.5 text-[14px] text-[#ededf0]">
                <p className="whitespace-pre-wrap break-words">{message.text}</p>
              </div>
              {actions(message, index)}
            </div>
          ) : (
            <div className="flex gap-3">
              <Avatar />
              <div className="min-w-0 flex-1">
                <div className="mb-1.5 flex items-center gap-2">
                  <span className="text-[12.5px] font-semibold text-[#ededf0]">Evelyn</span>
                  {message.model && (
                    <span className="rounded-md bg-white/[0.05] px-1.5 py-0.5 font-mono text-[9.5px] text-[#8b8b94]">{message.model}</span>
                  )}
                  {message.streaming && !message.text && <ThinkDots />}
                </div>

                {message.thinking && (
                  <details className="mb-2 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                    <summary className="cursor-pointer text-[11px] text-[#8b8b94]">
                      Thinking{message.streaming ? '…' : ''}
                    </summary>
                    <p className="mt-2 whitespace-pre-wrap break-words font-mono text-[10.5px] leading-relaxed text-[#73737c]">
                      {message.thinking}
                    </p>
                  </details>
                )}

                {shownActivities.length > 0 && (
                  <div className="mb-2 space-y-1">
                    {shownActivities.map((activity, activityIndex) => (
                      <div
                        key={`${activity.id ?? activityIndex}-${activityIndex}`}
                        className="flex items-center gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-1.5"
                      >
                        <span className="shrink-0 font-mono text-[9px] uppercase tracking-wide text-[#6f6f78]">
                          {activity.kind}
                        </span>
                        <span className="min-w-0 flex-1 truncate font-mono text-[10.5px] text-[#a1a1aa]">
                          {activity.text}
                        </span>
                        <span className="shrink-0 font-mono text-[9px] text-[#5e5e67]">{activity.status}</span>
                      </div>
                    ))}
                  </div>
                )}

                {message.error ? (
                  <div className="flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-3 text-[13px] text-[#d4d4d8]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div className="min-w-0 whitespace-pre-wrap break-words">{parsed.text || message.text}</div>
                  </div>
                ) : (
                  <Markdown text={parsed.text} />
                )}
                {actions(message, index)}
              </div>
            </div>
          )}
        </div>
        )
      })}

      {busy && (
        <div className="flex gap-3 chat-enter">
          <Avatar />
          <div className="flex items-center gap-2.5 pt-1">
            <span className="text-[12.5px] font-semibold text-[#ededf0]">Evelyn</span>
            <ThinkDots />
          </div>
        </div>
      )}
      <div ref={endRef} className={cn('h-px w-full')} />
    </div>
  )
}
