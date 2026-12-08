'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Cpu, Search, Settings2 } from 'lucide-react'
import type { ModelInfo } from '@/lib/api'
import { cn } from '@/lib/utils'

interface ModelPickerProps {
  models: ModelInfo[]
  value: string
  onChange: (id: string) => void
  onManage?: () => void
  align?: 'left' | 'right'
  side?: 'top' | 'bottom'
  className?: string
}

export default function ModelPicker({ models, value, onChange, onManage, align = 'left', side = 'top', className }: ModelPickerProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const selected = models.find((model) => model.id === value)
  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const filtered = models.filter((model) =>
      !needle || `${model.name} ${model.provider_name} ${model.id}`.toLowerCase().includes(needle),
    )
    const map = new Map<string, ModelInfo[]>()
    for (const model of filtered) {
      const list = map.get(model.provider_name) ?? []
      list.push(model)
      map.set(model.provider_name, list)
    }
    return [...map.entries()]
  }, [models, query])

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        title={selected?.name ?? 'Select model'}
        className="flex h-7 max-w-[220px] items-center gap-1.5 rounded-lg px-2 text-[12px] text-[#c7c7cd] transition-colors hover:bg-white/[0.06] hover:text-white"
      >
        <Cpu className="h-3.5 w-3.5 shrink-0 text-[#9fe870]" />
        <span className="truncate">{selected?.name ?? 'Select model'}</span>
        <ChevronDown className={cn('h-3 w-3 shrink-0 transition-transform', open && 'rotate-180')} />
      </button>

      {open && (
        <div
          className={cn(
            'absolute z-50 w-[330px] overflow-hidden rounded-xl border border-white/10 bg-[#1b1b1f] shadow-2xl shadow-black/60',
            side === 'top' ? 'bottom-full mb-2' : 'top-full mt-2',
            align === 'right' ? 'right-0' : 'left-0',
          )}
        >
          <div className="flex items-center gap-2 border-b border-white/[0.06] px-3 py-2.5">
            <Search className="h-3.5 w-3.5 text-[#73737c]" />
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search models"
              className="min-w-0 flex-1 bg-transparent text-[12px] text-white outline-none placeholder:text-[#73737c]"
            />
          </div>

          <div className="max-h-[320px] overflow-y-auto p-1.5">
            {groups.length === 0 && <p className="px-3 py-6 text-center text-[12px] text-[#73737c]">No models found.</p>}
            {groups.map(([providerName, providerModels]) => (
              <div key={providerName} className="mb-1">
                <p className="px-2 pb-1 pt-2 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#73737c]">{providerName}</p>
                {providerModels.map((model) => (
                  <button
                    key={model.id}
                    type="button"
                    onClick={() => { onChange(model.id); setOpen(false); setQuery('') }}
                    title={model.available ? model.description : (model.reason ?? undefined)}
                    className={cn(
                      'flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left transition-colors hover:bg-white/[0.06]',
                      !model.available && 'opacity-45',
                    )}
                  >
                    <span
                      className={cn(
                        'h-1.5 w-1.5 shrink-0 rounded-full',
                        model.available ? 'bg-[#9fe870]' : 'bg-[#5b5b63]',
                      )}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] text-[#ececf0]">{model.name}</span>
                      <span className="block truncate text-[10.5px] text-[#73737c]">
                        {model.available ? (model.engine === 'codex' ? 'Codex agent' : model.description || model.id) : model.reason}
                      </span>
                    </span>
                    {model.id === value && <Check className="h-3.5 w-3.5 shrink-0 text-[#9fe870]" />}
                  </button>
                ))}
              </div>
            ))}
          </div>

          {onManage && (
            <button
              type="button"
              onClick={() => { setOpen(false); onManage() }}
              className="flex w-full items-center gap-2 border-t border-white/[0.06] px-3 py-2.5 text-[12px] text-[#a1a1aa] hover:bg-white/[0.04] hover:text-white"
            >
              <Settings2 className="h-3.5 w-3.5" /> Manage models & providers
            </button>
          )}
        </div>
      )}
    </div>
  )
}
