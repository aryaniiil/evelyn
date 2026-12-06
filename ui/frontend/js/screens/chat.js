/** Chat workspace: thread list, conversation, and session context. */

import { h, icon } from '../core/dom.js'
import { createThread, runTurn, listThreads } from '../core/api.js'
import { store } from '../core/store.js'

export default function renderChat() {
  const thread = h('div', { class: 'chat-thread', id: 'chat-thread' })
  if (store.lastResult?.final_response) {
    thread.append(message('Evelyn', store.lastResult.final_response, false))
    store.lastResult = null
  } else {
    thread.append(message('Evelyn', 'Ready when you are. Send a task to begin.', false))
  }

  const input = h('textarea', { rows: '3', placeholder: 'Message Evelyn…', 'aria-label': 'Message Evelyn' })
  const status = h('span', { class: 'font-mono text-mono-sm text-muted', text: 'Local · PC' })
  const form = h('form', { class: 'command-box chat-form' },
    input,
    h('div', { class: 'command-foot' },
      h('div', { class: 'left' },
        h('button', { class: 'button icon', type: 'button', title: 'Attach file' }, icon('attach_file')),
        status,
      ),
      h('button', { class: 'button primary', type: 'submit' }, h('span', { class: 'font-label text-label', text: 'Run task' })),
    ),
  )
  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    const text = input.value.trim()
    if (!text) return
    input.value = ''
    thread.append(message('You', text, true))
    status.textContent = 'Working…'
    try {
      if (!store.threadId) store.threadId = (await createThread()).thread_id
      const result = await runTurn(store.threadId, text)
      thread.append(message('Evelyn', result.final_response ?? '(no final response)', false))
    } catch (error) {
      thread.append(message('Evelyn', String(error), false, true))
    } finally {
      status.textContent = 'Local · PC'
      thread.scrollTop = thread.scrollHeight
    }
  })

  const threads = h('div', { class: 'section-group' })
  listThreads().then((body) => {
    for (const item of body.threads ?? []) {
      threads.append(h('button', {
        class: 'nav-item',
        type: 'button',
        onClick: () => { store.threadId = item.id; status.textContent = `Thread ${item.id.slice(0, 8)}` },
      }, icon('chat_bubble_outline'), h('span', { class: 'font-mono text-mono-sm', text: item.id.slice(0, 8) })))
    }
  }).catch(() => {})

  const center = h('div', { class: 'chat-center' }, thread, form)
  const left = h('aside', { class: 'left-panel' },
    h('p', { class: 'context-title', text: 'Conversations' }),
    h('button', { class: 'button', type: 'button', onClick: async () => { store.threadId = (await createThread()).thread_id; status.textContent = 'New thread' } }, icon('add'), h('span', { text: 'New' })),
    threads,
  )
  const right = h('aside', { class: 'right-panel' },
    h('p', { class: 'context-title', text: 'Session' }),
    context('Model', 'Codex default'),
    context('Workspace', store.workspace),
    context('Approvals', 'Auto review'),
    context('Thread', store.threadId?.slice(0, 8) ?? 'Not started'),
  )
  return h('div', { class: 'chat-layout' }, left, center, right)
}

function message(who, text, user, error = false) {
  return h('div', { class: `message${user ? ' user' : ''}${error ? ' error' : ''}` },
    h('div', { class: 'who', text: who }),
    h('div', { class: 'body', text }),
  )
}

function context(title, value) {
  const accent = ['Workspace', 'Thread', 'Model'].includes(title)
  return h('div', { class: 'context-block' }, h('h3', { text: title }), h('p', { class: `font-mono text-mono-sm${accent ? ' path' : ''}`, text: value }))
}
