'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowUp, FolderOpen, Loader2, Paperclip } from 'lucide-react'
import type { ModelInfo, ProviderInfo } from '@/lib/api'
import ModelPicker from '@/components/chat/ModelPicker'

interface ComposerProps {
  onSend: (text: string) => void
  busy: boolean
  models: ModelInfo[]
  providers: ProviderInfo[]
  model: string
  onModelChange: (id: string) => void
  onManageModels?: () => void
  onConfigureProvider?: (id: string) => void
  onPickWorkspace?: () => void
  placeholder?: string
}

export default function Composer({
  onSend, busy, models, providers, model, onModelChange, onManageModels,
  onConfigureProvider, onPickWorkspace,
  placeholder = 'Send a message, upload files, or create a task…',
}: ComposerProps) {
  const [draft, setDraft] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return
    textarea.style.height = 'auto'
    textarea.style.height = `${Math.min(textarea.scrollHeight, 180)}px`
  }, [draft])

  const send = () => {
    const text = draft.trim()
    if (!text || busy) return
    onSend(text)
    setDraft('')
  }

  return (
    <div className="w-full">
      <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#1b1b1f] shadow-[0_12px_40px_rgba(0,0,0,0.45)] transition-colors focus-within:border-white/[0.16]">
        <textarea
          ref={textareaRef}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault()
              send()
            }
          }}
          rows={1}
          placeholder={placeholder}
          className="max-h-[180px] min-h-[54px] w-full resize-none bg-transparent px-4 pb-1 pt-3.5 text-[14px] leading-relaxed text-[#ededf0] outline-none placeholder:text-[#6f6f78]"
        />
        <div className="flex items-center gap-1 px-2.5 pb-2.5 pt-1">
          <button type="button" title="Attach files" className="grid h-8 w-8 place-items-center rounded-lg text-[#9a9aa3] hover:bg-white/[0.06] hover:text-white">
            <Paperclip className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onPickWorkspace}
            title="Select workspace folder"
            className="grid h-8 w-8 place-items-center rounded-lg text-[#9a9aa3] hover:bg-white/[0.06] hover:text-white"
          >
            <FolderOpen className="h-4 w-4" />
          </button>

          <ModelPicker
            models={models}
            providers={providers}
            value={model}
            onChange={onModelChange}
            onManage={onManageModels}
            onConfigureProvider={onConfigureProvider}
            className="ml-1"
          />

          <button
            type="button"
            onClick={send}
            disabled={!draft.trim() || busy}
            title={busy ? 'Working…' : 'Send'}
            className="ml-auto grid h-8 w-8 place-items-center rounded-full bg-white text-black transition-all hover:bg-white/85 disabled:cursor-not-allowed disabled:bg-white/[0.08] disabled:text-[#6f6f78]"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </div>
  )
}
