/** Chat workspace: conversation list, focused thread, session context. */

import { h, icon } from '../core/dom.js'
import { createThread, runTurn, listThreads } from '../core/api.js'
import { store } from '../core/store.js'

export default function renderChat() {
  const thread = h('div', { class: 'chat-thread', id: 'chat-thread' })
  const empty = h('div', { class: 'chat-empty', text: 'No messages yet. Send a task to begin.' })
  thread.append(empty)
  if (store.lastResult?.final_response) {
    empty.remove()
    thread.append(message('Evelyn', store.lastResult.final_response))
    store.lastResult = null
  }

  const threadValue = h('span', { class: 'path', text: store.threadId?.slice(0, 8) ?? '—' })
  const status = h('span', { class: 'font-mono text-mono-sm text-muted', text: 'Local · PC' })
  const input = h('textarea', { rows: '2', placeholder: 'Message Evelyn…', 'aria-label': 'Message Evelyn' })

  const form = h('form', { class: 'chat-composer' },
    input,
    h('div', { class: 'chat-composer-foot' },
      h('div', { class: 'left' },
        h('button', { class: 'button icon', type: 'button', title: 'Attach file' }, icon('attach_file')),
        status,
      ),
      h('button', { class: 'button', type: 'submit', text: 'Run task' }),
    ),
  )

  const scrollToBottom = () => { thread.scrollTop = thread.scrollHeight }

  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    const text = input.value.trim()
    if (!text) return
    input.value = ''
    empty.remove()
    thread.append(message('You', text, true))
    scrollToBottom()
    status.textContent = 'Working…'
    try {
      if (!store.threadId) {
        store.threadId = (await createThread()).thread_id
        threadValue.textContent = store.threadId.slice(0, 8)
      }
      const result = await runTurn(store.threadId, text)
      thread.append(message('Evelyn', result.final_response ?? '(no final response)'))
    } catch (error) {
      thread.append(message('Evelyn', String(error), false, true))
    } finally {
      status.textContent = 'Local · PC'
      scrollToBottom()
    }
  })

  const threadList = h('div', { class: 'thread-list' })
  const loadThreads = () => {
    threadList.replaceChildren()
    listThreads().then((body) => {
      for (const item of body.threads ?? []) {
        const active = item.id === store.threadId
        threadList.append(h('button', {
          class: `thread-item${active ? ' active' : ''}`,
          type: 'button',
          onClick: () => {
            store.threadId = item.id
            threadValue.textContent = item.id.slice(0, 8)
            status.textContent = 'Thread selected'
          },
        }, icon('chat_bubble_outline'), h('span', { class: 'font-mono text-mono-sm', text: item.id.slice(0, 8) })))
      }
    }).catch(() => {})
  }
  loadThreads()

  const left = h('aside', { class: 'left-panel' },
    h('div', { class: 'panel-title', text: 'Conversations' }),
    h('button', {
      class: 'button thread-new',
      type: 'button',
      onClick: async () => {
        store.threadId = (await createThread()).thread_id
        threadValue.textContent = store.threadId.slice(0, 8)
        thread.replaceChildren(h('div', { class: 'chat-empty', text: 'No messages yet. Send a task to begin.' }))
        status.textContent = 'New thread'
        loadThreads()
      },
    }, icon('add'), h('span', { text: 'New chat' })),
    threadList,
  )

  const center = h('div', { class: 'chat-center' },
    h('div', { class: 'chat-header' },
      h('span', { class: 'font-title text-title', text: 'Evelyn' }),
      h('span', { class: 'font-mono text-mono-sm text-muted', text: 'Codex · workspace write' }),
    ),
    thread,
    form,
  )

  const right = h('aside', { class: 'right-panel' },
    h('div', { class: 'panel-title', text: 'Session' }),
    context('Model', 'Codex default', true),
    context('Workspace', store.workspace, true),
    context('Approvals', 'Auto review', false),
    h('div', { class: 'context-block' }, h('h3', { text: 'Thread' }), threadValue),
  )

  return h('div', { class: 'chat-layout' }, left, center, right)
}

function message(who, text, user = false, error = false) {
  return h('div', { class: `message${user ? ' from-user' : ''}${error ? ' error' : ''}` },
    h('div', { class: 'who', text: user ? 'You' : who }),
    h('div', { class: 'body', text }),
  )
}

function context(title, value, accent) {
  return h('div', { class: 'context-block' },
    h('h3', { text: title }),
    h('p', { class: accent ? 'path' : '', text: value }),
  )
}
