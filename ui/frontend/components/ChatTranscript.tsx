import { useEffect, useRef, useState } from 'react'
import { ArrowUp, Paperclip } from 'lucide-react'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export interface ChatMessage {
  role: 'user' | 'assistant'
  text: string
}

interface ChatTranscriptProps {
  messages: ChatMessage[]
  busy: boolean
  onSend: (text: string) => void
}

export default function ChatTranscript({ messages, busy, onSend }: ChatTranscriptProps) {
  const [draft, setDraft] = useState('')
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const send = () => {
    const text = draft.trim()
    if (!text || busy) return
    onSend(text)
    setDraft('')
  }

  return (
    <div className="screen-enter flex h-full min-h-0 flex-col bg-[#121214]">
      <div className="flex-1 space-y-6 overflow-y-auto px-8 py-6">
        {messages.map((message, index) => (
          <div key={index} className={cn('max-w-[680px]', message.role === 'user' && 'ml-auto')}>
            <p className="mb-1 font-mono text-[11px] uppercase tracking-wider text-[#6e727a]">
              {message.role === 'user' ? 'You' : 'Evelyn'}
            </p>
            <div
              className={cn(
                'whitespace-pre-wrap text-[15px] leading-relaxed text-[#f0f0f0]',
                message.role === 'user' && 'rounded-2xl bg-[#202024] px-4 py-3',
              )}
            >
              {message.text}
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <div className="shrink-0 bg-[#18181b] px-6 py-4">
        <div className="rounded-xl bg-black/50 backdrop-blur-md">
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
            placeholder="Message Evelyn..."
            className="min-h-[48px] resize-none border-0 bg-transparent px-4 py-3 text-[15px] text-white focus-visible:ring-0 focus-visible:ring-offset-0 placeholder:text-[#6e727a]"
          />
          <div className="flex items-center justify-between p-2">
            <Button variant="ghost" size="icon" className="text-[#a1a4a5] hover:bg-white/10">
              <Paperclip className="h-4 w-4" />
            </Button>
            <Button onClick={send} disabled={!draft.trim() || busy} className="rounded-lg bg-[#202024] text-white hover:bg-[#26262b]">
              <ArrowUp className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
