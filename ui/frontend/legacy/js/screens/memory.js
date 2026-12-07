/** Memory browser placeholder. */

import { h, icon } from '../core/dom.js'

export default function renderMemory() {
  return h('div', { class: 'screen' },
    h('div', { class: 'screen-header' }, h('h1', { class: 'font-display text-display', text: 'Memory' }), h('span', { class: 'font-mono text-mono-sm text-muted', text: '0 notes' })),
    h('div', { class: 'section-group' },
      row('User profile', 'Name, email, skills and preferences'),
      row('Episodic memory', 'Decisions and experiences from past sessions'),
      row('Semantic knowledge', 'Attributed facts with confidence and expiry'),
    ),
  )
}

function row(title, meta) {
  return h('div', { class: 'data-row' },
    h('div', {}, h('div', { class: 'title' }, icon('neurology'), h('span', { text: title })), h('div', { class: 'meta', text: meta })),
    h('div', { class: 'aside font-mono text-mono-sm text-muted', text: 'Empty' }),
  )
}
