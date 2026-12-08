'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, Search, Settings2, X } from 'lucide-react'
import type { ModelInfo, ProviderInfo } from '@/lib/api'
import ProviderLogo from '@/components/chat/ProviderLogo'
import { cn } from '@/lib/utils'

interface ModelPickerProps {
  models: ModelInfo[]
  providers: ProviderInfo[]
  value: string
  onChange: (id: string) => void
  onManage?: () => void
  onManageLabel?: string
  onConfigureProvider?: (id: string) => void
  className?: string
}

interface Placement {
  left: number
  top?: number
  bottom?: number
  maxHeight: number
}

const WIDTH = 360

function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

export default function ModelPicker({
  models, providers, value, onChange, onManage, onManageLabel = 'Configure models',
  onConfigureProvider, className,
}: ModelPickerProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [placement, setPlacement] = useState<Placement | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)

  const selected = models.find((model) => model.id === value)
  const selectedProvider = providers.find((provider) => provider.id === selected?.provider)

  const updatePlacement = useCallback(() => {
    if (!buttonRef.current) return
    const rect = buttonRef.current.getBoundingClientRect()
    const spaceBelow = window.innerHeight - rect.bottom
    const spaceAbove = rect.top
    const openUp = spaceBelow < 400 && spaceAbove > spaceBelow
    const available = openUp ? spaceAbove : spaceBelow
    setPlacement({
      left: Math.min(Math.max(8, rect.left), window.innerWidth - WIDTH - 8),
      top: openUp ? undefined : rect.bottom + 6,
      bottom: openUp ? window.innerHeight - rect.top + 6 : undefined,
      maxHeight: Math.max(180, Math.min(420, available - 16)),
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
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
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
    const source = [...providers].sort((a, b) =>
      Number(b.configured) - Number(a.configured) || a.name.localeCompare(b.name),
    )
    return source
      .filter((provider) => !needle
        || provider.name.toLowerCase().includes(needle)
        || models.some((model) => model.provider === provider.id
          && `${model.name} ${model.id}`.toLowerCase().includes(needle)))
      .map((provider) => ({
        provider,
        models: models.filter((model) => model.provider === provider.id
          && (!needle || `${model.name} ${model.id}`.toLowerCase().includes(needle))),
      }))
  }, [models, providers, query])

  const anyConfigured = providers.some((provider) => provider.configured)
  const choose = (id: string) => { onChange(id); setOpen(false); setQuery('') }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((current) => !current)}
        title={selected ? `${selected.name} · ${selectedProvider?.name ?? ''}` : 'Select model'}
        className={cn(
          'flex h-8 max-w-[230px] items-center gap-2 rounded-lg px-2 text-[12px] text-[#c7c7cd] transition-colors hover:bg-white/[0.06] hover:text-white',
          className,
        )}
      >
        {selectedProvider
          ? <ProviderLogo provider={selectedProvider} />
          : <span className="grid h-6 w-6 place-items-center rounded-md bg-white/[0.08] text-[9px] text-white">?</span>}
        <span className="truncate">{selected?.name ?? 'Select model'}</span>
        <ChevronDown className={cn('h-3 w-3 shrink-0 transition-transform', open && 'rotate-180')} />
      </button>

      {open && placement && typeof document !== 'undefined' && createPortal(
        <div
          ref={popoverRef}
          style={{
            position: 'fixed', left: placement.left, top: placement.top,
            bottom: placement.bottom, width: WIDTH,
          }}
          className="z-[80] overflow-hidden rounded-xl border border-white/10 bg-[#17171a] shadow-2xl shadow-black/70"
        >
          <div className="flex items-center gap-2 border-b border-white/[0.06] px-3 py-2.5">
            <Search className="h-3.5 w-3.5 shrink-0 text-[#73737c]" />
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search providers and models"
              className="min-w-0 flex-1 bg-transparent text-[12px] text-white outline-none placeholder:text-[#6f6f78]"
            />
            <button onClick={() => setOpen(false)} title="Close" className="grid h-6 w-6 place-items-center rounded-md text-[#73737c] hover:bg-white/[0.06] hover:text-white">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="overflow-y-auto p-1.5" style={{ maxHeight: placement.maxHeight }}>
            {!anyConfigured && (
              <div className="mx-1 mb-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2.5">
                <p className="text-[11.5px] text-[#d4d4d8]">Connect a provider to see its models.</p>
                {onManage && (
                  <button onClick={() => { setOpen(false); onManage() }} className="mt-1 text-[11px] text-white underline underline-offset-2">
                    Configure a provider
                  </button>
                )}
              </div>
            )}
            {groups.length === 0 && <p className="px-3 py-8 text-center text-[12px] text-[#73737c]">No providers found.</p>}
            {groups.map(({ provider, models: providerModels }) => (
              <div key={provider.id} className="mb-1">
                <button
                  type="button"
                  onClick={() => {
                    if (!provider.configured) {
                      setOpen(false)
                      if (onConfigureProvider) onConfigureProvider(provider.id)
                      else if (onManage) onManage()
                    }
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left transition-colors hover:bg-white/[0.06]"
                >
                  <ProviderLogo provider={provider} />
                  <span className="min-w-0 flex-1">
                    <span className={cn('block truncate text-[12.5px]', provider.configured ? 'text-white' : 'text-[#a1a1aa]')}>
                      {provider.name}
                    </span>
                    <span className="block truncate text-[10px] text-[#73737c]">
                      {provider.configured ? `${providerModels.length} models ready` : 'Not configured'}
                    </span>
                  </span>
                  <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', provider.configured ? 'bg-white/80' : 'bg-[#5b5b63]')} />
                </button>
                {providerModels.length > 0 && (
                  <div className="ml-4 border-l border-white/[0.08] pl-2">
                    {providerModels.map((model) => (
                      <button
                        key={model.id}
                        type="button"
                        onClick={() => choose(model.id)}
                        className={cn(
                          'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/[0.06]',
                          model.id === value && 'bg-white/[0.06]',
                        )}
                      >
                        <span className="min-w-0 flex-1 truncate text-[12px] text-[#d4d4d8]">{model.name}</span>
                        {model.id === value && <Check className="h-3.5 w-3.5 shrink-0 text-white" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {onManage && (
            <button
              type="button"
              onClick={() => { setOpen(false); onManage() }}
              className="flex w-full items-center gap-2 border-t border-white/[0.06] px-3 py-2.5 text-[11.5px] text-[#a1a1aa] transition-colors hover:bg-white/[0.04] hover:text-white"
            >
              <Settings2 className="h-3.5 w-3.5" /> {onManageLabel}
              <span className="ml-auto font-mono text-[9.5px] text-[#5e5e67]">{providers.filter((p) => p.configured).length} connected</span>
            </button>
          )}
        </div>,
        document.body,
      )}
    </>
  )
}
