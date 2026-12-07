/** HTTP client for the local Evelyn API. */

export const API = 'http://127.0.0.1:8787'

async function request(path, options = {}) {
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: { 'content-type': 'application/json', ...(options.headers ?? {}) },
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.detail ?? `request failed (${res.status})`)
  return body
}

export function health() {
  return request('/api/health')
}

export function createThread() {
  return request('/api/threads', { method: 'POST', body: '{}' })
}

export function listThreads() {
  return request('/api/threads')
}

export function runTurn(threadId, prompt) {
  return request(`/api/threads/${encodeURIComponent(threadId)}/run`, {
    method: 'POST',
    body: JSON.stringify({ prompt }),
  })
}
