/** Minimal home: date, greeting, one command, quiet activity list. */

import { h, icon } from '../core/dom.js'
import { createThread, runTurn } from '../core/api.js'
import { store } from '../core/store.js'
import { openView } from '../core/router.js'

export default function renderHome() {
  const date = new Intl.DateTimeFormat('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
  }).format(new Date())

  const input = h('textarea', {
    rows: '2',
    placeholder: 'What would you like me to do?',
    'aria-label': 'Command Evelyn',
  })
  const status = h('span', { class: 'font-mono text-mono-sm text-muted', text: 'Local · PC' })
  const form = h('form', { class: 'command-box' },
    input,
    h('div', { class: 'command-foot' },
      h('div', { class: 'left' },
        h('button', { class: 'button icon', type: 'button', title: 'Attach file' }, icon('attach_file')),
        h('button', { class: 'button icon', type: 'button', title: 'Voice input' }, icon('mic')),
        status,
      ),
      h('button', { class: 'button', type: 'submit', text: 'Run task' }),
    ),
  )
  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    const text = input.value.trim()
    if (!text) return
    input.value = ''
    status.textContent = 'Running…'
    try {
      if (!store.threadId) store.threadId = (await createThread()).thread_id
      store.lastResult = await runTurn(store.threadId, text)
      openView('chat')
    } catch (error) {
      status.textContent = String(error)
    }
  })

  const shortcuts = h('div', { class: 'shortcuts' })
  for (const [label, view] of [
    ['Write code', 'chat'],
    ['Control computer', 'computer'],
    ['Research', 'research'],
    ['Create automation', 'automations'],
  ]) {
    shortcuts.append(h('button', { class: 'text-link', type: 'button', text: label, onClick: () => openView(view) }))
  }

  const activity = h('section', { class: 'home-section' },
    h('div', { class: 'section-title' },
      h('h2', { class: 'font-title text-title', text: 'Activity' }),
      h('button', { class: 'text-link', type: 'button', text: 'View all', onClick: () => openView('tasks') }),
    ),
    h('div', { class: 'activity-row' },
      h('span', { class: 'font-mono text-mono-sm index', text: '01' }),
      h('div', { class: 'activity-copy' },
        h('div', { class: 'title', text: 'Audit OAuth2 token refresh' }),
        h('div', { class: 'meta', text: 'Inspecting session expiry edge cases' }),
      ),
      h('span', { class: 'font-mono text-mono-sm text-muted', text: '4m' }),
    ),
    h('div', { class: 'activity-row' },
      h('span', { class: 'font-mono text-mono-sm index', text: '02' }),
      h('div', { class: 'activity-copy' },
        h('div', { class: 'title', text: 'Prepare Q4 research brief' }),
        h('div', { class: 'meta', text: '8 sources collected' }),
      ),
      h('span', { class: 'font-mono text-mono-sm text-muted', text: '11m' }),
    ),
  )

  return h('div', { class: 'screen home-screen' },
    h('header', { class: 'home-heading' },
      h('p', { class: 'screen-eyebrow tabular-nums', text: date }),
      h('h1', { class: 'font-display text-display', text: `Good evening, ${store.profile.name.split(' ')[0]}.` }),
    ),
    form,
    shortcuts,
    activity,
  )
}
