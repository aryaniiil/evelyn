/** Automations list placeholder. */

import { h, icon } from '../core/dom.js'

export default function renderAutomations() {
  return h('div', { class: 'screen' },
    h('div', { class: 'screen-header' }, h('h1', { class: 'font-display text-display', text: 'Automations' }), h('span', { class: 'font-mono text-mono-sm text-muted', text: '0 active' })),
    h('div', { class: 'section-group' },
      row('Scheduled tasks', 'Run recurring work at a fixed time'),
      row('Event triggers', 'React to email, files and webhooks'),
      row('Background monitoring', 'Watch a condition and report changes'),
    ),
  )
}

function row(title, meta) {
  return h('div', { class: 'data-row' },
    h('div', {}, h('div', { class: 'title' }, icon('account_tree'), h('span', { text: title })), h('div', { class: 'meta', text: meta })),
    h('div', { class: 'aside font-mono text-mono-sm text-muted', text: 'Planned' }),
  )
}
