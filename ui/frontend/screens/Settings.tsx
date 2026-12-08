'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Check, ChevronRight, Cpu, FolderOpen, FolderGit2, Info, KeyRound, Loader2, LogOut,
  Plus, RefreshCw, Trash2, UserRound,
} from 'lucide-react'
import {
  addCustomModel, clearProvider, codexLoginApiKey, codexLoginDevice, codexLogout,
  codexStatus, removeCustomModel, saveProvider, updateSettings,
  type CodexStatus, type ModelInfo, type Settings,
} from '@/lib/api'
import ModelPicker from '@/components/chat/ModelPicker'
import ProviderLogo from '@/components/chat/ProviderLogo'
import WorkspacePicker from '@/components/chat/WorkspacePicker'
import { cn } from '@/lib/utils'

interface SettingsScreenProps {
  settings: Settings | null
  models: ModelInfo[]
  currentModel: string
  profileName: string
  onDefaultModelChange: (id: string) => void
  onDefaultWorkspaceChange?: (path: string) => void
  onProfileName: (name: string) => void
  onRefresh: () => Promise<void> | void
}

type Section = 'models' | 'profile' | 'workspace' | 'about'

const SECTIONS: { id: Section; label: string; icon: typeof Cpu }[] = [
  { id: 'models', label: 'Models', icon: Cpu },
  { id: 'profile', label: 'Profile', icon: UserRound },
  { id: 'workspace', label: 'Workspace', icon: FolderGit2 },
  { id: 'about', label: 'About', icon: Info },
]

export default function SettingsScreen({
  settings, models, currentModel, profileName, onDefaultModelChange,
  onDefaultWorkspaceChange, onProfileName, onRefresh,
}: SettingsScreenProps) {
  const [section, setSection] = useState<Section>('models')
  const [pickerOpen, setPickerOpen] = useState(false)
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [saving, setSaving] = useState<string | null>(null)
  const [drafts, setDrafts] = useState<Record<string, { api_key: string; base_url: string }>>({})
  const [providerQuery, setProviderQuery] = useState('')
  const [codex, setCodex] = useState<CodexStatus | null>(null)
  const [codexKey, setCodexKey] = useState('')
  const [nameDraft, setNameDraft] = useState(profileName)
  const [custom, setCustom] = useState({ name: '', model: '', provider: 'custom', api_base: '', api_key: '' })

  const providers = useMemo(
    () => (settings?.providers ?? [])
      .filter((provider) => provider.id !== 'codex')
      .filter((provider) => !providerQuery.trim() || provider.name.toLowerCase().includes(providerQuery.trim().toLowerCase()))
      .sort((a, b) => Number(b.configured) - Number(a.configured) || a.name.localeCompare(b.name)),
    [settings, providerQuery],
  )

  useEffect(() => { setNameDraft(profileName) }, [profileName])

  useEffect(() => {
    setDrafts((current) => {
      const next = { ...current }
      for (const provider of providers) {
        next[provider.id] = next[provider.id] ?? { api_key: '', base_url: provider.base_url ?? '' }
      }
      return next
    })
  }, [providers])

  const refreshCodex = async () => {
    try { setCodex(await codexStatus()) } catch { /* API offline */ }
  }

  useEffect(() => { void refreshCodex() }, [])

  useEffect(() => {
    if (codex?.login.status !== 'pending') return
    const timer = setInterval(() => { void refreshCodex() }, 3000)
    return () => clearInterval(timer)
  }, [codex?.login.status])

  const defaultModel = settings?.default_model ?? currentModel

  const flash = (kind: 'ok' | 'error', text: string) => {
    setNotice({ kind, text })
    setTimeout(() => setNotice(null), 4000)
  }

  const run = async (id: string, action: () => Promise<void>) => {
    setSaving(id)
    try {
      await action()
    } catch (error) {
      flash('error', String(error instanceof Error ? error.message : error))
    } finally {
      setSaving(null)
    }
  }

  const changeDefault = (id: string) => {
    void run('default', async () => {
      await updateSettings({ default_model: id })
      onDefaultModelChange(id)
      await onRefresh()
      flash('ok', 'Default model updated.')
    })
  }

  const changeProvider = (providerId: string) => {
    const draft = drafts[providerId] ?? { api_key: '', base_url: '' }
    void run(providerId, async () => {
      await saveProvider(providerId, { api_key: draft.api_key, base_url: draft.base_url })
      setDrafts((current) => ({ ...current, [providerId]: { ...draft, api_key: '' } }))
      await onRefresh()
      flash('ok', 'Provider settings saved.')
    })
  }

  const removeProvider = (providerId: string) => {
    void run(providerId, async () => {
      await clearProvider(providerId)
      await onRefresh()
      flash('ok', 'Provider key cleared.')
    })
  }

  const saveDefaultWorkspace = (path: string) => {
    void run('workspace', async () => {
      await updateSettings({ default_workspace: path })
      onDefaultWorkspaceChange?.(path)
      await onRefresh()
      flash('ok', 'Default workspace updated.')
    })
  }

  const startCodexLogin = () => {
    void run('codex-login', async () => {
      const state = await codexLoginDevice()
      setCodex({ authenticated: false, login: state })
    })
  }

  const submitCodexKey = () => {
    if (!codexKey.trim()) return
    void run('codex-key', async () => {
      await codexLoginApiKey(codexKey.trim())
      setCodexKey('')
      await refreshCodex()
      await onRefresh()
      flash('ok', 'Codex API key saved.')
    })
  }

  const signOutCodex = () => {
    void run('codex-logout', async () => {
      await codexLogout()
      await refreshCodex()
      await onRefresh()
      flash('ok', 'Signed out of Codex.')
    })
  }

  const submitCustom = () => {
    if (!custom.model.trim()) { flash('error', 'Enter a LiteLLM model id.'); return }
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
      flash('ok', 'Custom model added.')
    })
  }

  const deleteCustom = (id: string) => {
    void run(id, async () => {
      await removeCustomModel(id)
      await onRefresh()
      flash('ok', 'Custom model removed.')
    })
  }

  return (
    <div className="mx-auto flex w-full max-w-[1040px] gap-8 px-8 py-8">
      <nav className="w-[168px] shrink-0">
        <p className="mb-2 px-2 font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#5e5e67]">Settings</p>
        {SECTIONS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setSection(id)}
            className={cn(
              'mb-0.5 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[12.5px] transition-colors',
              section === id ? 'bg-white/[0.08] text-white' : 'text-[#a1a1aa] hover:bg-white/[0.04] hover:text-white',
            )}
          >
            <Icon className="h-3.5 w-3.5" /> {label}
            {section === id && <ChevronRight className="ml-auto h-3 w-3 text-[#6f6f78]" />}
          </button>
        ))}
      </nav>

      <div className="min-w-0 flex-1 pb-16">
        {notice && (
          <div
            className={cn(
              'mb-4 flex items-center gap-2 rounded-xl border px-3 py-2 text-[12px]',
              notice.kind === 'ok'
                ? 'border-white/10 bg-white/[0.05] text-[#d4d4d8]'
                : 'border-white/10 bg-white/[0.04] text-[#d4d4d8]',
            )}
          >
            {notice.kind === 'ok' ? <Check className="h-3.5 w-3.5" /> : <Info className="h-3.5 w-3.5" />}
            {notice.text}
          </div>
        )}

        {section === 'models' && (
          <div className="space-y-6">
            <header>
              <h1 className="text-[20px] font-semibold tracking-tight text-white">Models</h1>
              <p className="mt-1 text-[12.5px] text-[#8b8b94]">
                Pick the default model, connect providers and add any model LiteLLM can reach.
              </p>
            </header>

            <section className="rounded-2xl border border-white/[0.07] bg-[#17171a] p-4">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-[#d4d4d8]" />
                <h2 className="text-[13px] font-semibold text-white">Default model</h2>
              </div>
              <p className="mt-1 text-[11.5px] text-[#73737c]">Used for new conversations and the chat composer.</p>
              <div className="mt-3 flex items-center gap-2">
                <div className="rounded-lg border border-white/[0.08] bg-[#1f1f23]">
                  <ModelPicker
                    models={models}
                    providers={settings?.providers ?? []}
                    value={defaultModel}
                    onChange={changeDefault}
                  />
                </div>
                {saving === 'default' && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#73737c]" />}
                <button onClick={() => void onRefresh()} className="ml-auto flex items-center gap-1.5 text-[11px] text-[#8b8b94] hover:text-white">
                  <RefreshCw className="h-3 w-3" /> Refresh
                </button>
              </div>
            </section>

            <section className="rounded-2xl border border-white/[0.07] bg-[#17171a] p-4">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-[#d4d4d8]" />
                <h2 className="text-[13px] font-semibold text-white">Codex account</h2>
                <span className={cn('ml-auto flex items-center gap-1.5 font-mono text-[10px]', codex?.authenticated ? 'text-white' : 'text-[#73737c]')}>
                  <span className={cn('h-1.5 w-1.5 rounded-full', codex?.authenticated ? 'bg-white/80' : 'bg-[#5b5b63]')} />
                  {codex?.authenticated ? 'signed in' : 'not signed in'}
                </span>
              </div>
              <p className="mt-1 text-[11.5px] text-[#73737c]">
                Codex models run the full agent with workspace tools. Sign in with ChatGPT, or paste an OpenAI API key.
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  onClick={startCodexLogin}
                  disabled={saving === 'codex-login'}
                  className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-[11.5px] font-semibold text-black hover:bg-white/85 disabled:opacity-50"
                >
                  {saving === 'codex-login' ? <Loader2 className="h-3 w-3 animate-spin" /> : <KeyRound className="h-3 w-3" />}
                  Sign in with ChatGPT
                </button>
                {codex?.authenticated && (
                  <button onClick={signOutCodex} className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] px-3 py-1.5 text-[11.5px] text-[#a1a1aa] hover:bg-white/[0.04] hover:text-white">
                    <LogOut className="h-3 w-3" /> Sign out
                  </button>
                )}
              </div>

              {codex?.login.status === 'pending' && codex.login.user_code && (
                <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-3">
                  <p className="text-[11.5px] text-[#d4d4d8]">Enter this code at the ChatGPT login page:</p>
                  <p className="mt-1 font-mono text-[18px] font-semibold tracking-[0.18em] text-white">{codex.login.user_code}</p>
                  {codex.login.verification_url && (
                    <a href={codex.login.verification_url} target="_blank" rel="noreferrer" className="mt-1 inline-block text-[11.5px] text-white underline underline-offset-2">
                      {codex.login.verification_url}
                    </a>
                  )}
                  <p className="mt-1.5 flex items-center gap-1.5 font-mono text-[10px] text-[#73737c]">
                    <Loader2 className="h-3 w-3 animate-spin" /> waiting for approval…
                  </p>
                </div>
              )}
              {codex?.login.status === 'error' && (
                <p className="mt-2 text-[11.5px] text-[#d4d4d8]">{codex.login.error ?? 'Codex login failed.'}</p>
              )}

              <div className="mt-3 flex gap-1.5">
                <input
                  type="password"
                  value={codexKey}
                  onChange={(event) => setCodexKey(event.target.value)}
                  placeholder="sk-… Codex / OpenAI API key"
                  className="h-8 min-w-0 flex-1 rounded-lg border border-white/[0.08] bg-[#1f1f23] px-2.5 text-[12px] text-white outline-none placeholder:text-[#5e5e67] focus:border-white/[0.18]"
                />
                <button onClick={submitCodexKey} disabled={!codexKey.trim() || saving === 'codex-key'} className="rounded-lg border border-white/[0.08] px-3 text-[11.5px] text-[#c7c7cd] hover:bg-white/[0.05] disabled:opacity-40">
                  Save key
                </button>
              </div>
            </section>

            <section>
              <div className="mb-2 flex items-baseline justify-between gap-3">
                <h2 className="text-[13px] font-semibold text-white">Providers</h2>
                <span className="font-mono text-[10px] text-[#5e5e67]">
                  {(settings?.providers ?? []).filter((p) => p.configured).length} connected · keys in {settings?.config_dir ?? '~/.evelyn'}
                </span>
              </div>
              <input
                value={providerQuery}
                onChange={(event) => setProviderQuery(event.target.value)}
                placeholder="Search all LiteLLM providers"
                className="mb-2 h-8 w-full rounded-lg border border-white/[0.08] bg-[#1f1f23] px-2.5 text-[12px] text-white outline-none placeholder:text-[#5e5e67] focus:border-white/20"
              />
              <div className="grid grid-cols-1 gap-2 xl:grid-cols-2">
                {providers.map((provider) => {
                  const draft = drafts[provider.id] ?? { api_key: '', base_url: provider.base_url ?? '' }
                  return (
                    <div key={provider.id} className="rounded-xl border border-white/[0.07] bg-[#17171a] p-3">
                      <div className="flex items-center gap-2">
                        <ProviderLogo provider={provider} size={24} />
                        <span className={cn('truncate text-[12.5px] font-medium', provider.configured ? 'text-white' : 'text-[#a1a1aa]')}>
                          {provider.name}
                        </span>
                        <span className="ml-auto shrink-0 font-mono text-[9.5px] text-[#5e5e67]">
                          {provider.key_hint
                            ? `${provider.key_hint}${provider.key_source === 'env' ? ' · env' : ''}`
                            : `${provider.model_count} models`}
                        </span>
                      </div>

                      <div className="mt-2 flex gap-1.5">
                        <input
                          type="password"
                          value={draft.api_key}
                          onChange={(event) => setDrafts((current) => ({ ...current, [provider.id]: { ...draft, api_key: event.target.value } }))}
                          placeholder={provider.requires_key ? (provider.configured ? 'Replace API key' : 'API key') : 'API key (optional)'}
                          className="h-7.5 min-w-0 flex-1 rounded-md border border-white/[0.08] bg-[#1f1f23] px-2 text-[11.5px] text-white outline-none placeholder:text-[#5e5e67] focus:border-white/[0.18]"
                        />
                        <button
                          onClick={() => changeProvider(provider.id)}
                          disabled={saving === provider.id}
                          className="rounded-md bg-white/[0.07] px-2.5 text-[11px] text-white hover:bg-white/[0.12] disabled:opacity-40"
                        >
                          {saving === provider.id ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Save'}
                        </button>
                        {provider.configured && provider.key_source === 'settings' && (
                          <button onClick={() => removeProvider(provider.id)} title="Clear saved key" className="rounded-md px-1.5 text-[#73737c] hover:bg-white/[0.06] hover:text-white">
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>

                      <input
                        value={draft.base_url}
                        onChange={(event) => setDrafts((current) => ({ ...current, [provider.id]: { ...draft, base_url: event.target.value } }))}
                        placeholder={provider.base_url ?? 'Base URL (optional)'}
                        className="mt-1.5 h-7 w-full rounded-md border border-white/[0.06] bg-transparent px-2 font-mono text-[10.5px] text-[#a1a1aa] outline-none placeholder:text-[#4d4d55] focus:border-white/[0.14]"
                      />
                      {provider.configured && models.filter((model) => model.provider === provider.id).length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {models.filter((model) => model.provider === provider.id).slice(0, 5).map((model) => (
                            <span key={model.id} className="max-w-[140px] truncate rounded border border-white/[0.07] bg-white/[0.03] px-1.5 py-0.5 font-mono text-[9px] text-[#a1a1aa]">
                              {model.name}
                            </span>
                          ))}
                        </div>
                      )}
                      {provider.hint && <p className="mt-1.5 text-[10.5px] leading-relaxed text-[#5e5e67]">{provider.hint}</p>}
                    </div>
                  )
                })}
              </div>
            </section>

            <section className="rounded-2xl border border-white/[0.07] bg-[#17171a] p-4">
              <h2 className="text-[13px] font-semibold text-white">Custom models</h2>
              <p className="mt-1 text-[11.5px] text-[#73737c]">
                Add anything LiteLLM supports, e.g. <code className="font-mono text-[#a1a1aa]">azure/gpt-4o</code>,{' '}
                <code className="font-mono text-[#a1a1aa]">bedrock/anthropic.claude-sonnet</code> or{' '}
                <code className="font-mono text-[#a1a1aa]">lm_studio/qwen2.5-coder</code>.
              </p>

              {(settings?.custom_models ?? []).length > 0 && (
                <div className="mt-3 space-y-1">
                  {settings?.custom_models.map((entry) => (
                    <div key={entry.id} className="flex items-center gap-2 rounded-lg bg-white/[0.03] px-2.5 py-1.5">
                      <span className="text-[12px] text-[#ededf0]">{entry.name}</span>
                      <span className="truncate font-mono text-[10px] text-[#6f6f78]">{entry.model}</span>
                      <button onClick={() => deleteCustom(entry.id)} className="ml-auto text-[#73737c] hover:text-white">
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                <input
                  value={custom.name}
                  onChange={(event) => setCustom({ ...custom, name: event.target.value })}
                  placeholder="Display name (optional)"
                  className="h-8 rounded-lg border border-white/[0.08] bg-[#1f1f23] px-2.5 text-[11.5px] text-white outline-none placeholder:text-[#5e5e67] focus:border-white/[0.18]"
                />
                <input
                  value={custom.model}
                  onChange={(event) => setCustom({ ...custom, model: event.target.value })}
                  placeholder="LiteLLM model id, e.g. anthropic/claude-sonnet-4-5"
                  className="h-8 rounded-lg border border-white/[0.08] bg-[#1f1f23] px-2.5 font-mono text-[11px] text-white outline-none placeholder:text-[#5e5e67] focus:border-white/[0.18]"
                />
                <select
                  value={custom.provider}
                  onChange={(event) => setCustom({ ...custom, provider: event.target.value })}
                  className="h-8 rounded-lg border border-white/[0.08] bg-[#1f1f23] px-2 text-[11.5px] text-white outline-none"
                >
                  {(settings?.providers ?? []).filter((provider) => provider.id !== 'codex').map((provider) => (
                    <option key={provider.id} value={provider.id}>{provider.name}</option>
                  ))}
                </select>
                <input
                  value={custom.api_base}
                  onChange={(event) => setCustom({ ...custom, api_base: event.target.value })}
                  placeholder="API base URL (optional)"
                  className="h-8 rounded-lg border border-white/[0.08] bg-[#1f1f23] px-2.5 font-mono text-[10.5px] text-white outline-none placeholder:text-[#5e5e67] focus:border-white/[0.18]"
                />
                <input
                  type="password"
                  value={custom.api_key}
                  onChange={(event) => setCustom({ ...custom, api_key: event.target.value })}
                  placeholder="API key (optional; uses provider key otherwise)"
                  className="h-8 rounded-lg border border-white/[0.08] bg-[#1f1f23] px-2.5 text-[11.5px] text-white outline-none placeholder:text-[#5e5e67] focus:border-white/[0.18]"
                />
                <button
                  onClick={submitCustom}
                  disabled={saving === 'custom'}
                  className="flex h-8 items-center justify-center gap-1.5 rounded-lg bg-white/[0.07] text-[11.5px] text-white hover:bg-white/[0.12] disabled:opacity-40"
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
        )}

        {section === 'profile' && (
          <div className="max-w-[560px]">
            <header>
              <h1 className="text-[20px] font-semibold tracking-tight text-white">Profile</h1>
              <p className="mt-1 text-[12.5px] text-[#8b8b94]">Stored locally on this computer.</p>
            </header>
            <section className="mt-5 rounded-2xl border border-white/[0.07] bg-[#17171a] p-4">
              <label className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#5e5e67]">Display name</label>
              <div className="mt-1.5 flex gap-1.5">
                <input
                  value={nameDraft}
                  onChange={(event) => setNameDraft(event.target.value)}
                  className="h-8 min-w-0 flex-1 rounded-lg border border-white/[0.08] bg-[#1f1f23] px-2.5 text-[12.5px] text-white outline-none focus:border-white/[0.18]"
                />
                <button
                  onClick={() => { onProfileName(nameDraft); void updateSettings({ profile_name: nameDraft }); flash('ok', 'Profile name saved.') }}
                  className="rounded-lg bg-white/[0.07] px-3 text-[11.5px] text-white hover:bg-white/[0.12]"
                >
                  Save
                </button>
              </div>
            </section>
          </div>
        )}

        {section === 'workspace' && (
          <div className="max-w-[640px]">
            <header>
              <h1 className="text-[20px] font-semibold tracking-tight text-white">Workspace</h1>
              <p className="mt-1 text-[12.5px] text-[#8b8b94]">Where Evelyn reads, writes and runs commands.</p>
            </header>
            <div className="mt-5 space-y-2">
              {[
                ['Current workspace', settings?.workspace],
                ['Default workspace', settings?.default_workspace ?? 'Not set'],
                ['Config & history', settings?.config_dir],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-[#17171a] px-3.5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#5e5e67]">{label}</p>
                    <p className="mt-1 break-all font-mono text-[11.5px] text-[#c7c7cd]">{value ?? '…'}</p>
                  </div>
                  {label === 'Current workspace' && (
                    <button
                      onClick={() => setPickerOpen(true)}
                      className="flex shrink-0 items-center gap-1.5 rounded-lg border border-white/[0.08] px-2.5 py-1.5 text-[11px] text-white hover:bg-white/[0.06]"
                    >
                      <FolderOpen className="h-3 w-3" /> Change folder
                    </button>
                  )}
                </div>
              ))}
            </div>
            <p className="mt-3 text-[11px] text-[#5e5e67]">
              The chosen folder is used as the agent&apos;s working directory. Set <code className="font-mono">EVELYN_WORKSPACE</code> to override the startup default.
            </p>
          </div>
        )}

        {section === 'about' && (
          <div className="max-w-[560px]">
            <header>
              <h1 className="text-[20px] font-semibold tracking-tight text-white">About</h1>
            </header>
            <div className="mt-5 rounded-2xl border border-white/[0.07] bg-[#17171a] p-4 text-[12px] text-[#a1a1aa]">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-white">
                <img src="/assets/mark.png" alt="" className="h-5 w-5 invert" /> Evelyn
              </div>
              <p className="mt-2">Local agent runtime with a Next.js + Tauri interface.</p>
              <dl className="mt-4 space-y-1.5 font-mono text-[11px]">
                <div className="flex justify-between"><dt className="text-[#5e5e67]">Agent engines</dt><dd>Codex SDK · LiteLLM</dd></div>
                <div className="flex justify-between"><dt className="text-[#5e5e67]">Models ready</dt><dd>{models.filter((model) => model.available).length} of {models.length}</dd></div>
                <div className="flex justify-between"><dt className="text-[#5e5e67]">API</dt><dd>127.0.0.1:8787</dd></div>
              </dl>
            </div>
          </div>
        )}
      </div>

      <WorkspacePicker
        open={pickerOpen}
        current={settings?.workspace ?? ''}
        onSelect={saveDefaultWorkspace}
        onClose={() => setPickerOpen(false)}
        onSetDefault={saveDefaultWorkspace}
      />
    </div>
  )
}
