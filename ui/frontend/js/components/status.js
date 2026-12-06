/** Connection status polling shared by the sidebar and top bar. */

import { health } from '../core/api.js'

export async function refreshStatus() {
  let online = false
  let engine = 'codex'
  try {
    const body = await health()
    online = true
    engine = body.engine ?? engine
  } catch {
    online = false
  }
  for (const dot of document.querySelectorAll('[data-status="local-dot"]')) {
    dot.className = `material-symbols-outlined ${online ? '' : 'text-muted'}`.trim()
    dot.textContent = online ? 'check_circle' : 'error'
  }
  for (const label of document.querySelectorAll('[data-status="local-state"]')) {
    label.textContent = online ? 'Local' : 'Offline'
    label.classList.toggle('text-muted', !online)
    label.classList.toggle('online', online)
  }
  for (const label of document.querySelectorAll('[data-status="engine"]')) {
    label.textContent = `Codex SDK · ${engine}`
  }
}

export function startStatusPolling() {
  refreshStatus()
  setInterval(refreshStatus, 15000)
}
