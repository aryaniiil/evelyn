'use client'

import { useEffect, useState } from 'react'
import { Check, Loader2, Plus, Trash2, X } from 'lucide-react'
import {
  addCustomModel, clearProvider, removeCustomModel, saveProvider, updateSettings,
  type ModelInfo, type Settings,
} from '@/lib/api'
import ModelPicker from '@/components/chat/ModelPicker'
import ProviderLogo from '@/components/chat/ProviderLogo'
import { cn } from '@/lib/utils'

interface ChatSettingsDialogProps {
  open: boolean
  onClose: () => void
  settings: Settings | null
  models: ModelInfo[]
  currentModel: string
  onDefaultModelChange: (id: string) => void
  onRefresh: () => Promise<void> | void
}

export default function ChatSettingsDialog({
  open, onClose, settings, models, currentModel, onDefaultModelChange, onRefresh,
}: ChatSettingsDialogProps) {
  const [notice, setNotice] = useState<string | null>(null)
  const [saving, setSaving] = useState<string | null>(null)
  const [drafts, setDrafts] = useState<Record<string, { api_key: string; base_url: string }>>({})
  const [providerQuery, setProviderQuery] = useState('')
  const [custom, setCustom] = useState({ name: '', model: '', provider: 'custom', api_base: '', api_key: '' })

  const providers = (settings?.providers ?? [])
    .filter((provider) => provider.id !== 'codex')
    .filter((provider) => !providerQuery.trim() || provider.name.toLowerCase().includes(providerQuery.trim().toLowerCase()))
    .sort((a, b) => Number(b.configured) - Number(a.configured) || a.name.localeCompare(b.name))

  useEffect(() => {
    setDrafts((current) => {
      const next = { ...current }
      for (const provider of providers) {
        next[provider.id] = next[provider.id] ?? { api_key: '', base_url: provider.base_url ?? '' }
      }
      return next
    })
  }, [settings])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const flash = (text: string) => {
    setNotice(text)
    setTimeout(() => setNotice(null), 3500)
  }

  const run = async (id: string, action: () => Promise<void>) => {
    setSaving(id)
    try {
      await action()
    } catch (error) {
      flash(String(error instanceof Error ? error.message : error))
    } finally {
      setSaving(null)
    }
  }

  const changeDefault = (id: string) => {
    void run('default', async () => {
      await updateSettings({ default_model: id })
      onDefaultModelChange(id)
      await onRefresh()
      flash('Default chat model saved.')
    })
  }

  const changeProvider = (providerId: string) => {
    const draft = drafts[providerId] ?? { api_key: '', base_url: '' }
    void run(providerId, async () => {
      await saveProvider(providerId, { api_key: draft.api_key, base_url: draft.base_url })
      setDrafts((current) => ({ ...current, [providerId]: { ...draft, api_key: '' } }))
      await onRefresh()
      flash('Provider saved.')
    })
  }

  const removeProvider = (providerId: string) => {
    void run(providerId, async () => {
      await clearProvider(providerId)
      await onRefresh()
      flash('Saved key cleared.')
    })
  }

  const submitCustom = () => {
    if (!custom.model.trim()) { flash('Enter a LiteLLM model id.'); return }
    void run('custom', async () => {
      await addCustomModel({
        name: custom.name,
        model: custom.model,
        provider: custom.provider,
        api_base: custom.api_base || null,
        api_key: custom.api_key || null,
      })
      setCustom({ name: '', model: '', provider: 'custom', api_base: '', api_key: '' })
      await onRefresh()
      flash('Custom model added.')
    })
  }

  const deleteCustom = (id: string) => {
    void run(id, async () => {
      await removeCustomModel(id)
      await onRefresh()
      flash('Custom model removed.')
    })
  }

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        className="flex max-h-[82vh] w-full max-w-[560px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#151517] shadow-2xl shadow-black/70"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex shrink-0 items-center gap-2 border-b border-white/[0.06] px-4 py-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-[13px] font-semibold text-white">Chat settings</h2>
            <p className="text-[11px] text-[#73737c]">Models and providers for this workspace.</p>
          </div>
          <button onClick={onClose} title="Close" className="grid h-7 w-7 place-items-center rounded-lg text-[#8b8b94] hover:bg-white/[0.06] hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </header>

        {notice && (
          <div className="mx-3 mt-2 flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-2 text-[11px] text-[#d4d4d8]">
            <Check className="h-3 w-3" /> {notice}
          </div>
        )}

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          <section className="rounded-xl border border-white/[0.07] bg-[#1a1a1d] p-3">
            <p className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#6f6f78]">Default model</p>
            <div className="mt-2 flex items-center gap-2">
              <div className="rounded-lg border border-white/[0.08] bg-[#202024]">
                <ModelPicker
                  models={models}
                  providers={settings?.providers ?? []}
                  value={currentModel}
                  onChange={changeDefault}
                />
              </div>
              {saving === 'default' && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#8b8b94]" />}
            </div>
          </section>

          <section>
            <div className="mb-2 flex items-center gap-2">
              <p className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#6f6f78]">Providers</p>
              <span className="font-mono text-[9.5px] text-[#5e5e67]">{(settings?.providers ?? []).filter((p) => p.configured).length} connected</span>
            </div>
            <input
              value={providerQuery}
              onChange={(event) => setProviderQuery(event.target.value)}
              placeholder="Search 190+ LiteLLM providers"
              className="mb-2 h-7 w-full rounded-md border border-white/[0.08] bg-[#202024] px-2 text-[11px] text-white outline-none placeholder:text-[#5e5e67] focus:border-white/20"
            />
            <div className="space-y-1.5">
              {providers.map((provider) => {
                const draft = drafts[provider.id] ?? { api_key: '', base_url: provider.base_url ?? '' }
                return (
                  <div key={provider.id} className="rounded-xl border border-white/[0.07] bg-[#1a1a1d] px-3 py-2">
                    <div className="flex items-center gap-2">
                      <ProviderLogo provider={provider} size={22} />
                      <span className={cn('truncate text-[12px]', provider.configured ? 'text-white' : 'text-[#a1a1aa]')}>
                        {provider.name}
                      </span>
                      <span className="ml-auto shrink-0 font-mono text-[9.5px] text-[#6f6f78]">
                        {provider.key_hint ?? `${provider.model_count} models`}
                      </span>
                    </div>
                    <div className="mt-1.5 flex gap-1.5">
                      <input
                        type="password"
                        value={draft.api_key}
                        onChange={(event) => setDrafts((current) => ({ ...current, [provider.id]: { ...draft, api_key: event.target.value } }))}
                        placeholder={provider.requires_key ? 'API key' : 'API key (optional)'}
                        className="h-7 min-w-0 flex-1 rounded-md border border-white/[0.08] bg-[#202024] px-2 text-[11px] text-white outline-none placeholder:text-[#5e5e67] focus:border-white/20"
                      />
                      <button onClick={() => changeProvider(provider.id)} className="rounded-md bg-white/[0.08] px-2 text-[11px] text-white hover:bg-white/[0.14]">Save</button>
                      {provider.key_source === 'settings' && (
                        <button onClick={() => removeProvider(provider.id)} title="Clear key" className="rounded-md px-1.5 text-[#8b8b94] hover:bg-white/[0.06] hover:text-white">
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                    {(provider.id === 'ollama' || provider.id === 'lmstudio' || provider.id === 'custom' || provider.base_url) && (
                      <input
                        value={draft.base_url}
                        onChange={(event) => setDrafts((current) => ({ ...current, [provider.id]: { ...draft, base_url: event.target.value } }))}
                        placeholder={provider.base_url ?? 'Base URL (optional)'}
                        className="mt-1.5 h-7 w-full rounded-md border border-white/[0.06] bg-transparent px-2 font-mono text-[10px] text-[#a1a1aa] outline-none placeholder:text-[#4d4d55] focus:border-white/15"
                      />
                    )}
                  </div>
                )
              })}
            </div>
          </section>

          <section className="rounded-xl border border-white/[0.07] bg-[#1a1a1d] p-3">
            <p className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#6f6f78]">Custom models</p>
            <div className="mt-2 space-y-1">
              {(settings?.custom_models ?? []).map((entry) => (
                <div key={entry.id} className="flex items-center gap-2 rounded-lg bg-white/[0.03] px-2.5 py-1.5">
                  <span className="min-w-0 flex-1 truncate text-[11.5px] text-[#ededf0]">{entry.name}</span>
                  <span className="truncate font-mono text-[9.5px] text-[#73737c]">{entry.model}</span>
                  <button onClick={() => deleteCustom(entry.id)} className="text-[#73737c] hover:text-white">
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              <input
                value={custom.name}
                onChange={(event) => setCustom({ ...custom, name: event.target.value })}
                placeholder="Name (optional)"
                className="h-7 rounded-md border border-white/[0.08] bg-[#202024] px-2 text-[11px] text-white outline-none placeholder:text-[#5e5e67] focus:border-white/20"
              />
              <input
                value={custom.model}
                onChange={(event) => setCustom({ ...custom, model: event.target.value })}
                placeholder="LiteLLM model id"
                className="h-7 rounded-md border border-white/[0.08] bg-[#202024] px-2 font-mono text-[10.5px] text-white outline-none placeholder:text-[#5e5e67] focus:border-white/20"
              />
              <input
                value={custom.api_base}
                onChange={(event) => setCustom({ ...custom, api_base: event.target.value })}
                placeholder="API base (optional)"
                className="h-7 rounded-md border border-white/[0.08] bg-[#202024] px-2 font-mono text-[10px] text-white outline-none placeholder:text-[#5e5e67] focus:border-white/20"
              />
              <input
                type="password"
                value={custom.api_key}
                onChange={(event) => setCustom({ ...custom, api_key: event.target.value })}
                placeholder="API key (optional)"
                className="h-7 rounded-md border border-white/[0.08] bg-[#202024] px-2 text-[11px] text-white outline-none placeholder:text-[#5e5e67] focus:border-white/20"
              />
              <button
                onClick={submitCustom}
                className="flex h-7 items-center justify-center gap-1.5 rounded-md border border-white/[0.08] text-[11px] text-white hover:bg-white/[0.06] sm:col-span-2"
              >
                {saving === 'custom' ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />} Add model
              </button>
            </div>
          </section>
          <a
            href="https://logo.dev"
            target="_blank"
            rel="noreferrer"
            className="block pt-1 text-center text-[10px] text-[#5e5e67] hover:text-[#a1a1aa]"
          >
            Logos provided by Logo.dev
          </a>
        </div>
      </div>
    </div>
  )
}
