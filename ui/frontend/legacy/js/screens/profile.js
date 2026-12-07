/** Profile and settings. */

import { h } from '../core/dom.js'
import { store, savePreferences } from '../core/store.js'

export default function renderProfile() {
  const name = h('input', { value: store.profile.name, 'aria-label': 'Name' })
  const email = h('input', { value: store.profile.email, 'aria-label': 'Email' })
  const workspace = h('input', { value: store.workspace, 'aria-label': 'Workspace' })
  const status = h('span', { class: 'font-mono text-mono-sm text-muted', text: 'Saved locally' })

  const form = h('form', {},
    field('Name', name), field('Email', email), field('Workspace', workspace),
    h('button', { class: 'button primary', type: 'submit' }, h('span', { class: 'font-label text-label', text: 'Save changes' })),
  )
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    store.profile.name = name.value.trim() || 'You'
    store.profile.email = email.value.trim()
    store.workspace = workspace.value.trim() || 'E:\\Evelyn'
    savePreferences()
    status.textContent = 'Saved'
  })

  return h('div', { class: 'screen' },
    h('div', { class: 'screen-header' }, h('h1', { class: 'font-display text-display', text: 'Profile & settings' }), status),
    h('div', { class: 'section-group' },
      h('section', {}, h('div', { class: 'section-title' }, h('h2', { class: 'font-title text-title', text: 'User profile' })), form),
    ),
  )
}

function field(label, input) {
  return h('div', { class: 'field' }, h('label', { text: label }), input)
}
