const API = 'http://127.0.0.1:8787'
const form = document.querySelector('#composer')
const prompt = document.querySelector('#prompt')
const status = document.querySelector('#status')
const result = document.querySelector('#result')
let threadId = null

async function ensureThread() {
  if (threadId) return
  const res = await fetch(`${API}/api/threads`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{}',
  })
  if (!res.ok) throw new Error(await res.text())
  threadId = (await res.json()).thread_id
}

form.addEventListener('submit', async (event) => {
  event.preventDefault()
  const text = prompt.value.trim()
  if (!text) return
  status.textContent = 'Working…'
  form.querySelector('button').disabled = true
  result.hidden = true
  try {
    await ensureThread()
    const res = await fetch(`${API}/api/threads/${encodeURIComponent(threadId)}/run`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ prompt: text }),
    })
    const body = await res.json()
    if (!res.ok) throw new Error(body.detail ?? 'request failed')
    result.textContent = body.final_response ?? '(no final response)'
    result.hidden = false
    status.textContent = 'Done'
  } catch (error) {
    result.textContent = String(error)
    result.hidden = false
    status.textContent = 'Error'
  } finally {
    form.querySelector('button').disabled = false
  }
})

fetch(`${API}/api/health`)
  .then((res) => res.json())
  .then((body) => { document.querySelector('#engine').textContent = `Codex SDK · ${body.engine}` })
  .catch(() => { document.querySelector('#engine').textContent = 'API offline' })
