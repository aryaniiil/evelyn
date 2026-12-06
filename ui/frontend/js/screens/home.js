/** Home dashboard: greeting, command box, active work, recent activity. */

import { h, icon } from '../core/dom.js'
import { createThread, runTurn } from '../core/api.js'
import { store } from '../core/store.js'
import { openView } from '../core/router.js'

export default function renderHome() {
  const date = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date())
  const input = h('textarea', { rows: '3', placeholder: 'What would you like me to do?', 'aria-label': 'Command Evelyn' })
  const state = h('span', { class: 'font-mono text-mono-sm text-muted', text: 'Local · PC' })
  const form = h('form', { class: 'command-box' },
    input,
    h('div', { class: 'command-foot' },
      h('div', { class: 'left' },
        h('button', { class: 'button icon', type: 'button', title: 'Attach file' }, icon('attach_file')),
        h('button', { class: 'button icon', type: 'button', title: 'Voice input' }, icon('mic')),
        state,
      ),
      h('button', { class: 'button primary', type: 'submit' }, h('span', { class: 'font-label text-label', text: 'Run task' })),
    ),
  )
  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    const text = input.value.trim()
    if (!text) return
    state.textContent = 'Running…'
    try {
      if (!store.threadId) store.threadId = (await createThread()).thread_id
      store.lastResult = await runTurn(store.threadId, text)
      openView('chat')
    } catch (error) {
      state.textContent = String(error)
    }
  })

  const shortcuts = h('div', { class: 'chip-row' })
  for (const [label, glyph, view] of [
    ['Write code', 'code', 'chat'],
    ['Control computer', 'desktop_windows', 'computer'],
    ['Research', 'biotech', 'research'],
    ['Create automation', 'account_tree', 'automations'],
  ]) {
    shortcuts.append(h('button', {
      class: 'chip',
      type: 'button',
      onClick: () => openView(view),
    }, icon(glyph), h('span', { text: label })))
  }

  const active = h('section', { class: 'section-group' },
    h('div', { class: 'section-title' }, h('h2', { class: 'font-title text-title', text: 'Currently working' }), h('span', { class: 'font-mono text-mono-sm text-muted tabular-nums', text: '2 active' })),
    row('Audit OAuth2 token refresh', '03 — Modifying components · Inspecting session expiry edge cases', 'Local · PC', 'Running · 4m'),
    row('Prepare Q4 research brief', '02 — Collecting sources · 8 documents reviewed', 'Local · PC', 'Running · 11m'),
  )

  const recent = h('section', { class: 'section-group' },
    h('div', { class: 'section-title' }, h('h2', { class: 'font-title text-title', text: 'Recent activity' }), h('button', { class: 'chip', type: 'button', onClick: () => openView('chat'), text: 'View all' })),
    row('Migrated auth tests', 'Conversation · Saved 4 operational notes to Memory', 'Local · PC', 'Completed · 18m'),
    row('Generated project roadmap', 'Projects · Created 6 milestones', 'Cloud · Standby', 'Completed · yesterday'),
  )

  return h('div', { class: 'screen' },
    h('section', { class: 'screen-header' },
      h('div', {}, h('p', { class: 'screen-eyebrow tabular-nums', text: date }), h('h1', { class: 'font-display text-display', text: `Good evening, ${store.profile.name.split(' ')[0]}.` })),
    ),
    h('div', { class: 'section-group' }, form, shortcuts, active, recent),
  )
}

function row(title, meta, where, when) {
  return h('div', { class: 'data-row' },
    h('div', {}, h('div', { class: 'title' }, icon('pending'), h('span', { text: title })), h('div', { class: 'meta', text: meta })),
    h('div', { class: 'aside' }, h('div', { class: 'font-mono text-mono-sm', text: where }), h('div', { class: 'font-mono text-mono-sm text-muted tabular-nums', text: when })),
  )
}
