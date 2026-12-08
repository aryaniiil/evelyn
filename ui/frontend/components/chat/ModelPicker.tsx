'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, Search, Settings2, X } from 'lucide-react'
import type { ModelInfo } from '@/lib/api'
import { cn } from '@/lib/utils'

interface ModelPickerProps {
  models: ModelInfo[]
  value: string
  onChange: (id: string) => void
  onManage?: () => void
  onManageLabel?: string
  className?: string
}

interface Placement {
  left: number
  top?: number
  bottom?: number
  maxHeight: number
}

const WIDTH = 340

function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

export default function ModelPicker({
  models, value, onChange, onManage, onManageLabel = 'Manage chat models', className,
}: ModelPickerProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [placement, setPlacement] = useState<Placement | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)

  const selected = models.find((model) => model.id === value)

  const updatePlacement = useCallback(() => {
    if (!buttonRef.current) return
    const rect = buttonRef.current.getBoundingClientRect()
    const spaceBelow = window.innerHeight - rect.bottom
    const spaceAbove = rect.top
    const openUp = spaceBelow < 380 && spaceAbove > spaceBelow
    const available = openUp ? spaceAbove : spaceBelow
    setPlacement({
      left: Math.min(Math.max(8, rect.left), window.innerWidth - WIDTH - 8),
      top: openUp ? undefined : rect.bottom + 6,
      bottom: openUp ? window.innerHeight - rect.top + 6 : undefined,
      maxHeight: Math.max(160, Math.min(370, available - 16)),
    })
  }, [])

  useEffect(() => {
    if (open) updatePlacement()
  }, [open, updatePlacement])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (buttonRef.current?.contains(target) || popoverRef.current?.contains(target)) return
      setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    // Scrolling inside the picker must not close it; only reposition it when
    // the page itself scrolls or the window resizes.
    const onViewportChange = (event: Event) => {
      const target = event.target
      if (event.type === 'scroll' && target instanceof Node && popoverRef.current?.contains(target)) return
      updatePlacement()
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', onViewportChange, true)
    window.addEventListener('resize', onViewportChange)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', onViewportChange, true)
      window.removeEventListener('resize', onViewportChange)
    }
  }, [open, updatePlacement])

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
    return [...map.entries()].sort(([nameA, modelsA], [nameB, modelsB]) => {
      const configuredA = modelsA.some((model) => model.available)
      const configuredB = modelsB.some((model) => model.available)
      if (configuredA !== configuredB) return configuredA ? -1 : 1
      return nameA.localeCompare(nameB)
    })
  }, [models, query])

  const choose = (id: string) => {
    onChange(id)
    setOpen(false)
    setQuery('')
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((current) => !current)}
        title={selected?.name ?? 'Select model'}
        className={cn(
          'flex h-7 max-w-[220px] items-center gap-1.5 rounded-lg px-2 text-[12px] text-[#c7c7cd] transition-colors hover:bg-white/[0.06] hover:text-white',
          className,
        )}
      >
        <span className="grid h-4 w-4 shrink-0 place-items-center rounded bg-white/[0.08] font-mono text-[8px] font-semibold text-white">
          {initials(selected?.provider_name ?? 'Model')}
        </span>
        <span className="truncate">{selected?.name ?? 'Select model'}</span>
        <ChevronDown className={cn('h-3 w-3 shrink-0 transition-transform', open && 'rotate-180')} />
      </button>

      {open && placement && typeof document !== 'undefined' && createPortal(
        <div
          ref={popoverRef}
          style={{
            position: 'fixed',
            left: placement.left,
            top: placement.top,
            bottom: placement.bottom,
            width: WIDTH,
          }}
          className="z-[80] overflow-hidden rounded-xl border border-white/10 bg-[#17171a] shadow-2xl shadow-black/70"
        >
          <div className="flex items-center gap-2 border-b border-white/[0.06] px-3 py-2.5">
            <Search className="h-3.5 w-3.5 shrink-0 text-[#73737c]" />
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  const first = groups[0]?.[1][0]
                  if (first) choose(first.id)
                }
              }}
              placeholder="Search models or providers"
              className="min-w-0 flex-1 bg-transparent text-[12px] text-white outline-none placeholder:text-[#6f6f78]"
            />
            <button
              onClick={() => setOpen(false)}
              title="Close"
              className="grid h-6 w-6 place-items-center rounded-md text-[#73737c] hover:bg-white/[0.06] hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="overflow-y-auto p-1.5" style={{ maxHeight: placement.maxHeight }}>
            {groups.length === 0 && (
              <p className="px-3 py-8 text-center text-[12px] text-[#73737c]">No models found.</p>
            )}
            {groups.map(([providerName, providerModels]) => {
              const configured = providerModels.some((model) => model.available)
              return (
              <div key={providerName} className="mb-1">
                <div className="flex items-center gap-2 px-2 pb-1 pt-2">
                  <span className={cn(
                    'grid h-4 w-4 place-items-center rounded font-mono text-[8px] font-semibold',
                    configured ? 'bg-white/15 text-white' : 'bg-white/[0.08] text-[#d4d4d8]',
                  )}>
                    {initials(providerName)}
                  </span>
                  <span className={cn(
                    'font-mono text-[9.5px] uppercase tracking-[0.12em]',
                    configured ? 'text-white' : 'text-[#8b8b94]',
                  )}>
                    {providerName}
                    {configured && <span className="ml-1.5 normal-case tracking-normal text-[#8b8b94]">configured</span>}
                  </span>
                  <span className="ml-auto font-mono text-[9.5px] text-[#5e5e67]">{providerModels.length}</span>
                </div>
                {providerModels.map((model) => (
                  <button
                    key={model.id}
                    type="button"
                    onClick={() => choose(model.id)}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors hover:bg-white/[0.07]',
                      !model.available && 'opacity-50',
                    )}
                  >
                    <span className={cn(
                      'h-1.5 w-1.5 shrink-0 rounded-full',
                      model.available ? 'bg-white/80' : 'bg-[#5b5b63]',
                    )} />
                    <span className="min-w-0 flex-1">
                      <span className={cn('block truncate text-[12.5px]', configured ? 'text-white' : 'text-[#ececf0]')}>{model.name}</span>
                      <span className="block truncate text-[10.5px] text-[#73737c]">
                        {model.available
                          ? (model.description || model.id)
                          : (model.reason ?? 'Needs setup')}
                      </span>
                    </span>
                    {model.id === value && <Check className="h-3.5 w-3.5 shrink-0 text-white" />}
                  </button>
                ))}
              </div>
              )
            })}
          </div>

          {onManage && (
            <button
              type="button"
              onClick={() => { setOpen(false); onManage() }}
              className="flex w-full items-center gap-2 border-t border-white/[0.06] px-3 py-2.5 text-[11.5px] text-[#a1a1aa] transition-colors hover:bg-white/[0.04] hover:text-white"
            >
              <Settings2 className="h-3.5 w-3.5" /> {onManageLabel}
            </button>
          )}
        </div>,
        document.body,
      )}
    </>
  )
}
