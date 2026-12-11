export const API = 'http://127.0.0.1:8787'

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: { 'content-type': 'application/json', ...(options.headers ?? {}) },
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error((body as { detail?: string }).detail ?? `request failed (${res.status})`)
  return body as T
}

export interface ModelInfo {
  id: string
  name: string
  provider: string
  provider_name: string
  engine: 'codex' | 'litellm'
  available: boolean
  reason: string | null
  description: string
  custom: boolean
}

export interface ProviderInfo {
  id: string
  name: string
  kind: 'codex' | 'litellm'
  configured: boolean
  requires_key: boolean
  key_hint: string | null
  key_source: 'settings' | 'env' | null
  base_url: string | null
  hint: string
  logo_url: string
  has_logo: boolean
  api_base: string | null
  model_count: number
}

export interface CustomModelInfo {
  id: string
  name: string
  model: string
  provider: string
  api_base: string | null
  key_hint: string | null
  has_api_key: boolean
}

export interface Settings {
  default_model: string | null
  default_workspace: string | null
  model_selection: Record<string, string[]>
  profile_name: string | null
  providers: ProviderInfo[]
  custom_models: CustomModelInfo[]
  workspace: string
  config_dir: string
}

export interface FolderEntry {
  name: string
  path: string
}

export interface FolderListing {
  path: string | null
  parent: string | null
  home: string
  roots: FolderEntry[]
  folders: FolderEntry[]
}

export interface WorkspaceItem {
  path: string
  name: string
  source: 'default' | 'shortcut' | 'runtime' | 'recent'
}

export interface ModelListing {
  models: ModelInfo[]
  default_model: string | null
  providers: ProviderInfo[]
  codex_authenticated: boolean
}

export interface ThreadSummary {
  id: string
  model: string | null
  title: string
  engine: string
  workspace: string | null
  message_count: number
  created_at: number
  updated_at: number
}

export interface ActivityEvent {
  kind: string
  text: string
  status: string
  id?: string
}

export interface ThreadMessage {
  id?: string
  role: 'user' | 'assistant'
  text: string
  time?: string
  model?: string
  error?: boolean
  thinking?: string
  activities?: ActivityEvent[]
  streaming?: boolean
}

export interface StreamEvent {
  type: 'meta' | 'token' | 'thinking' | 'activity' | 'done' | 'error'
  text?: string
  title?: string
  model?: string
  model_name?: string
  final_response?: string
  status?: string
  error?: string | null
  message?: string
  kind?: string
  id?: string
}

export interface ThreadDetail extends ThreadSummary {
  remote_id: string | null
  messages: ThreadMessage[]
}

export interface TurnResult {
  thread_id: string
  status: string
  final_response: string | null
  error: string | null
  usage: string | null
  model: string
  model_name: string
  workspace: string | null
}

export interface CodexLoginState {
  login_id?: string
  verification_url?: string
  user_code?: string
  status: 'idle' | 'pending' | 'complete' | 'error'
  error?: string | null
}

export interface CodexStatus {
  authenticated: boolean
  login: CodexLoginState
}

export const health = () => request<{ status: string; engine: string }>('/api/health')

export const listModels = () => request<ModelListing>('/api/models')

export const getSettings = () => request<Settings>('/api/settings')

export const updateSettings = (body: {
  default_model?: string | null
  default_workspace?: string | null
  model_selection?: Record<string, string[]>
  profile_name?: string
}) => request<Settings>('/api/settings', { method: 'PATCH', body: JSON.stringify(body) })

export interface FetchedModel {
  id: string
  name: string
}

export const fetchProviderModels = (
  providerId: string,
  body: { api_key?: string; base_url?: string },
) => request<{ models: FetchedModel[]; source: 'live' | 'registry'; api_base: string | null }>(
  `/api/providers/${encodeURIComponent(providerId)}/models/fetch`,
  { method: 'POST', body: JSON.stringify(body) },
)

export const listWorkspaces = () =>
  request<{ workspaces: WorkspaceItem[]; current: string }>('/api/workspaces')

export const browseFolders = (path?: string | null) =>
  request<FolderListing>(`/api/folders${path ? `?path=${encodeURIComponent(path)}` : ''}`)

export const openInExplorer = (path: string) =>
  request<{ opened: string }>('/api/workspaces/open', {
    method: 'POST',
    body: JSON.stringify({ path }),
  })

export const saveProvider = (providerId: string, body: { api_key?: string; base_url?: string }) =>
  request<ProviderInfo>(`/api/providers/${encodeURIComponent(providerId)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  })

export const clearProvider = (providerId: string) =>
  request<ProviderInfo>(`/api/providers/${encodeURIComponent(providerId)}`, { method: 'DELETE' })

export const addCustomModel = (body: {
  name?: string
  model: string
  provider?: string
  api_base?: string | null
  api_key?: string | null
}) => request<CustomModelInfo>('/api/models/custom', { method: 'POST', body: JSON.stringify(body) })

export const removeCustomModel = (modelId: string) => {
  const encoded = modelId.split('/').map(encodeURIComponent).join('/')
  return request<{ status: string }>(`/api/models/custom/${encoded}`, { method: 'DELETE' })
}

export const codexStatus = () => request<CodexStatus>('/api/codex/status')

export const codexLoginDevice = () =>
  request<CodexLoginState>('/api/codex/login/device', { method: 'POST', body: '{}' })

export const codexLoginApiKey = (apiKey: string) =>
  request<{ authenticated: boolean }>('/api/codex/login/api-key', {
    method: 'POST',
    body: JSON.stringify({ api_key: apiKey }),
  })

export const codexLogout = () => request<{ authenticated: boolean }>('/api/codex/logout', { method: 'POST', body: '{}' })

export const createThread = (model?: string | null, workspace?: string | null) =>
  request<ThreadSummary>('/api/threads', {
    method: 'POST',
    body: JSON.stringify({ model: model || null, workspace: workspace || null }),
  })

export const listThreads = () => request<{ threads: ThreadSummary[] }>('/api/threads')

export const getThread = (threadId: string) => request<ThreadDetail>(`/api/threads/${encodeURIComponent(threadId)}`)

export const updateThread = (threadId: string, body: { title?: string; model?: string; workspace?: string }) =>
  request<ThreadSummary>(`/api/threads/${encodeURIComponent(threadId)}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  })

export const deleteThread = (threadId: string) =>
  request<{ status: string }>(`/api/threads/${encodeURIComponent(threadId)}`, { method: 'DELETE' })

export const runTurn = (threadId: string, prompt: string, model?: string | null, workspace?: string | null) =>
  request<TurnResult>(`/api/threads/${encodeURIComponent(threadId)}/run`, {
    method: 'POST',
    body: JSON.stringify({ prompt, model: model || null, workspace: workspace || null }),
  })

export const runTurnStream = async (
  threadId: string,
  prompt: string,
  model: string | null | undefined,
  workspace: string | null | undefined,
  onEvent: (event: StreamEvent) => void,
) => {
  const response = await fetch(`${API}/api/threads/${encodeURIComponent(threadId)}/run/stream`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ prompt, model: model || null, workspace: workspace || null }),
  })
  if (!response.ok || !response.body) {
    const body = await response.json().catch(() => ({}))
    throw new Error((body as { detail?: string }).detail ?? `request failed (${response.status})`)
  }
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const parts = buffer.split('\n\n')
    buffer = parts.pop() ?? ''
    for (const part of parts) {
      const line = part.split('\n').find((entry) => entry.startsWith('data: '))
      if (!line) continue
      try {
        onEvent(JSON.parse(line.slice(6)) as StreamEvent)
      } catch {
        // Ignore malformed fragments.
      }
    }
  }
}
