'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft, Check, Download, Loader2, Plus, Search, Trash2, X,
} from 'lucide-react'
import {
  addCustomModel, clearProvider, fetchProviderModels, removeCustomModel, saveProvider,
  updateSettings, type FetchedModel, type ModelInfo, type ProviderInfo, type Settings,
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
  initialProviderId?: string | null
}

const ENDPOINT_PROVIDERS = new Set([
  'custom', 'openai_like', 'lm_studio', 'lmstudio', 'ollama', 'ollama_chat',
  'vllm', 'hosted_vllm', 'litellm_proxy', 'custom_openai',
])

export default function ChatSettingsDialog({
  open, onClose, settings, models, currentModel, onDefaultModelChange, onRefresh, initialProviderId,
}: ChatSettingsDialogProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [modelQuery, setModelQuery] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [baseUrl, setBaseUrl] = useState('')
  const [fetched, setFetched] = useState<FetchedModel[]>([])
  const [source, setSource] = useState<'live' | 'registry' | null>(null)
  const [checked, setChecked] = useState<Set<string>>(new Set())
  const [customModelId, setCustomModelId] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  const providers = settings?.providers ?? []
  const provider = providers.find((item) => item.id === selectedId) ?? null
  const selection = settings?.model_selection ?? {}

  useEffect(() => {
    if (open && initialProviderId) setSelectedId(initialProviderId)
  }, [open, initialProviderId])

  useEffect(() => {
    if (!open) {
      setSelectedId(null)
      setNotice(null)
    }
  }, [open])

  useEffect(() => {
    if (!selectedId || !settings) return
    setApiKey('')
    const item = providers.find((entry) => entry.id === selectedId)
    setBaseUrl(item?.base_url || item?.api_base || '')
    const saved = selection[selectedId] ?? []
    setChecked(new Set(saved))
    setFetched(saved.map((id) => ({ id, name: models.find((model) => model.id === id)?.name ?? id })))
    setSource(null)
    setNotice(null)
    // Reset only when the provider itself changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const visibleProviders = useMemo(() => providers
    .filter((item) => !query.trim() || item.name.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => Number(b.configured) - Number(a.configured) || a.name.localeCompare(b.name)), [providers, query])

  if (!open) return null

  const flash = (text: string) => {
    setNotice(text)
    setTimeout(() => setNotice(null), 3500)
  }

  const needsEndpoint = provider ? ENDPOINT_PROVIDERS.has(provider.id) || Boolean(provider.base_url) : false

  const doFetch = async () => {
    if (!provider) return
    setLoading(true)
    try {
      const result = await fetchProviderModels(provider.id, {
        api_key: apiKey || undefined,
        base_url: baseUrl || undefined,
      })
      setFetched(result.models)
      setSource(result.source)
      const saved = new Set(selection[provider.id] ?? [])
      setChecked(new Set(result.models.filter((model) => saved.has(model.id)).map((model) => model.id)))
      flash(result.source === 'live' ? `Fetched ${result.models.length} models from the API.` : `Found ${result.models.length} models in the LiteLLM catalog.`)
    } catch (error) {
      flash(String(error instanceof Error ? error.message : error))
    } finally {
      setLoading(false)
    }
  }

  const toggle = (id: string) => {
    setChecked((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const doSave = async () => {
    if (!provider) return
    setSaving(true)
    try {
      if (apiKey.trim() || (needsEndpoint && baseUrl.trim())) {
        await saveProvider(provider.id, { api_key: apiKey || undefined, base_url: baseUrl || undefined })
      }
      const ids = fetched.filter((model) => checked.has(model.id)).map((model) => model.id)
      let savedIds = ids
      // Custom endpoints return bare ids; turn them into bundled custom models
      // so they survive a refresh and can be selected in the composer.
      if (provider.id === 'custom' || provider.id === 'openai_like') {
        const existing = settings?.custom_models ?? []
        savedIds = []
        for (const id of ids) {
          const found = existing.find((entry) => entry.model === id)
          if (found) {
            savedIds.push(found.id)
          } else {
            const created = await addCustomModel({
              name: id,
              model: id,
              provider: provider.id,
              api_base: baseUrl || undefined,
              api_key: apiKey || undefined,
            })
            savedIds.push(created.id)
          }
        }
      }
      const nextDefault = savedIds[0]
      await updateSettings({
        model_selection: { ...selection, [provider.id]: savedIds },
        ...(nextDefault ? { default_model: nextDefault } : {}),
      })
      if (nextDefault) onDefaultModelChange(nextDefault)
      await onRefresh()
      flash(`${provider.name} saved with ${savedIds.length} models.`)
      setSelectedId(null)
    } catch (error) {
      flash(String(error instanceof Error ? error.message : error))
    } finally {
      setSaving(false)
    }
  }

  const removeSaved = async () => {
    if (!provider) return
    setSaving(true)
    try {
      await clearProvider(provider.id)
      await updateSettings({ model_selection: { ...selection, [provider.id]: [] } })
      await onRefresh()
      flash(`${provider.name} disconnected.`)
      setSelectedId(null)
    } catch (error) {
      flash(String(error instanceof Error ? error.message : error))
    } finally {
      setSaving(false)
    }
  }

  const addCustom = async () => {
    if (!provider || !customModelId.trim()) return
    setSaving(true)
    try {
      await addCustomModel({
        name: customModelId.trim().split('/').pop() ?? customModelId.trim(),
        model: customModelId.trim(),
        provider: provider.id,
        api_base: baseUrl || undefined,
        api_key: apiKey || undefined,
      })
      setCustomModelId('')
      await onRefresh()
      flash('Custom model added.')
    } catch (error) {
      flash(String(error instanceof Error ? error.message : error))
    } finally {
      setSaving(false)
    }
  }

  const filteredModels = fetched.filter((model) =>
    !modelQuery.trim() || `${model.name} ${model.id}`.toLowerCase().includes(modelQuery.trim().toLowerCase()))

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/75 p-4" onClick={onClose}>
      <div
        className="flex max-h-[82vh] w-full max-w-[620px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#151517] shadow-2xl shadow-black/70"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex shrink-0 items-center gap-2 border-b border-white/[0.06] px-4 py-3">
          {provider && (
            <button onClick={() => setSelectedId(null)} title="Back to providers" className="grid h-7 w-7 place-items-center rounded-lg text-[#8b8b94] hover:bg-white/[0.06] hover:text-white">
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <div className="min-w-0 flex-1">
            <h2 className="text-[13px] font-semibold text-white">
              {provider ? `Configure ${provider.name}` : 'Chat models'}
            </h2>
            <p className="truncate text-[11px] text-[#73737c]">
              {provider ? 'Only the fields this provider needs.' : 'Connect a provider, then choose its models.'}
            </p>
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

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {!provider ? (
            <>
              <section className="mb-4 rounded-xl border border-white/[0.07] bg-[#1a1a1d] p-3">
                <p className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#6f6f78]">Default model</p>
                <div className="mt-2 flex items-center gap-2">
                  <div className="rounded-lg border border-white/[0.08] bg-[#202024]">
                    <ModelPicker
                      models={models}
                      providers={providers}
                      value={currentModel}
                      onChange={onDefaultModelChange}
                      onConfigureProvider={setSelectedId}
                    />
                  </div>
                </div>
              </section>

              <div className="mb-2 flex items-center gap-2">
                <p className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#6f6f78]">Providers</p>
                <span className="font-mono text-[9.5px] text-[#5e5e67]">{providers.filter((item) => item.configured).length} connected</span>
              </div>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search all LiteLLM providers"
                className="mb-2 h-8 w-full rounded-lg border border-white/[0.08] bg-[#1f1f23] px-2.5 text-[12px] text-white outline-none placeholder:text-[#5e5e67] focus:border-white/20"
              />
              <div className="space-y-1.5">
                {visibleProviders.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setSelectedId(item.id)}
                    className="flex w-full items-center gap-2.5 rounded-xl border border-white/[0.07] bg-[#1a1a1d] px-3 py-2 text-left transition-colors hover:bg-white/[0.06]"
                  >
                    <ProviderLogo provider={item} size={24} />
                    <span className="min-w-0 flex-1">
                      <span className={cn('block truncate text-[12.5px]', item.configured ? 'text-white' : 'text-[#a1a1aa]')}>{item.name}</span>
                      <span className="block truncate text-[10px] text-[#73737c]">
                        {item.configured ? `${(selection[item.id] ?? []).length} models enabled` : `${item.model_count} available models`}
                      </span>
                    </span>
                    <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', item.configured ? 'bg-white/80' : 'bg-[#5b5b63]')} />
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="mb-4 flex items-center gap-3 rounded-xl border border-white/[0.07] bg-[#1a1a1d] p-3">
                <ProviderLogo provider={provider} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-white">{provider.name}</p>
                  <p className="truncate text-[10.5px] text-[#8b8b94]">
                    {provider.configured ? provider.key_hint ?? 'Connected' : 'Not connected'}
                  </p>
                </div>
                {provider.configured && (
                  <button onClick={removeSaved} disabled={saving} className="rounded-md px-2 py-1 text-[10.5px] text-[#a1a1aa] hover:bg-white/[0.06] hover:text-white">
                    Disconnect
                  </button>
                )}
              </div>

              <div className="space-y-2">
                <label className="block font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#6f6f78]">API key</label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(event) => setApiKey(event.target.value)}
                  placeholder={provider.configured ? 'Leave blank to keep the current key' : provider.requires_key ? 'Paste API key' : 'Optional for local models'}
                  className="h-9 w-full rounded-lg border border-white/[0.08] bg-[#1f1f23] px-3 text-[12px] text-white outline-none placeholder:text-[#5e5e67] focus:border-white/20"
                />
                {needsEndpoint && (
                  <>
                    <label className="block pt-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#6f6f78]">
                      API endpoint {provider.api_base ? '(from LiteLLM)' : ''}
                    </label>
                    <input
                      value={baseUrl}
                      onChange={(event) => setBaseUrl(event.target.value)}
                      placeholder={provider.base_url ?? 'https://your-endpoint/v1'}
                      className="h-9 w-full rounded-lg border border-white/[0.08] bg-[#1f1f23] px-3 font-mono text-[11px] text-white outline-none placeholder:text-[#5e5e67] focus:border-white/20"
                    />
                  </>
                )}
                <button
                  onClick={() => void doFetch()}
                  disabled={loading}
                  className="flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/[0.06] text-[12px] text-white hover:bg-white/[0.12] disabled:opacity-50"
                >
                  {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                  Fetch models
                </button>
              </div>

              {source && (
                <div className="mt-4">
                  <div className="mb-2 flex items-center gap-2">
                    <p className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#6f6f78]">
                      {source === 'live' ? 'Models from the API' : 'Models from LiteLLM'}
                    </p>
                    <span className="font-mono text-[9.5px] text-[#5e5e67]">{checked.size} selected</span>
                    <div className="ml-auto flex gap-2 text-[10.5px] text-[#a1a1aa]">
                      <button onClick={() => setChecked(new Set(fetched.map((model) => model.id)))} className="hover:text-white">All</button>
                      <button onClick={() => setChecked(new Set())} className="hover:text-white">None</button>
                    </div>
                  </div>
                  <input
                    value={modelQuery}
                    onChange={(event) => setModelQuery(event.target.value)}
                    placeholder="Filter models"
                    className="mb-2 h-8 w-full rounded-lg border border-white/[0.08] bg-[#1f1f23] px-2.5 text-[11.5px] text-white outline-none placeholder:text-[#5e5e67] focus:border-white/20"
                  />
                  <div className="max-h-[260px] space-y-1 overflow-y-auto rounded-lg border border-white/[0.06] p-1.5">
                    {filteredModels.map((model) => (
                      <button
                        key={model.id}
                        onClick={() => toggle(model.id)}
                        className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left hover:bg-white/[0.06]"
                      >
                        <span className={cn(
                          'grid h-4 w-4 shrink-0 place-items-center rounded border',
                          checked.has(model.id) ? 'border-white bg-white text-black' : 'border-white/20',
                        )}>
                          {checked.has(model.id) && <Check className="h-3 w-3" />}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[11.5px] text-[#d4d4d8]">{model.name}</span>
                        <span className="max-w-[45%] truncate font-mono text-[9.5px] text-[#5e5e67]">{model.id}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {(provider.id === 'custom' || provider.id === 'openai_like') && (
                <div className="mt-4 flex gap-1.5">
                  <input
                    value={customModelId}
                    onChange={(event) => setCustomModelId(event.target.value)}
                    placeholder="Custom model id, e.g. my-model"
                    className="h-8 min-w-0 flex-1 rounded-lg border border-white/[0.08] bg-[#1f1f23] px-2.5 font-mono text-[11px] text-white outline-none placeholder:text-[#5e5e67]"
                  />
                  <button onClick={() => void addCustom()} className="flex h-8 items-center gap-1 rounded-lg border border-white/[0.08] px-2 text-[11px] text-white hover:bg-white/[0.06]">
                    <Plus className="h-3 w-3" /> Add
                  </button>
                </div>
              )}

              <p className="mt-4 text-[10px] text-[#5e5e67]">Keys are stored locally on this machine, never in Git.</p>
            </>
          )}
        </div>

        {provider && (
          <footer className="flex shrink-0 items-center gap-2 border-t border-white/[0.06] px-4 py-3">
            <span className="min-w-0 flex-1 truncate font-mono text-[10px] text-[#8b8b94]">{provider.name}</span>
            <button
              onClick={() => void doSave()}
              disabled={saving}
              className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-[11.5px] font-semibold text-black hover:bg-white/85 disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />} Save models
            </button>
          </footer>
        )}
        {!provider && (
          <div className="flex shrink-0 justify-center border-t border-white/[0.06] py-2">
            <a href="https://logo.dev" target="_blank" rel="noreferrer" className="text-[10px] text-[#5e5e67] hover:text-[#a1a1aa]">
              Logos provided by Logo.dev
            </a>
          </div>
        )}
      </div>
    </div>
  )
}
