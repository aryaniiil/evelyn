/** Tasks board placeholder with real structure for later wiring. */

import { h, icon } from '../core/dom.js'

export default function renderTasks() {
  const filters = h('div', { class: 'chip-row' })
  for (const [label, active] of [['All', true], ['Running', false], ['Queued', false], ['Completed', false]]) {
    filters.append(h('button', { class: `chip${active ? ' active' : ''}`, type: 'button', text: label }))
  }
  return h('div', { class: 'screen' },
    h('div', { class: 'screen-header' }, h('h1', { class: 'font-display text-display', text: 'Tasks' }), h('span', { class: 'font-mono text-mono-sm text-muted tabular-nums', text: '2 active · 1 queued' })),
    h('div', { class: 'section-group' }, filters,
      h('section', {}, h('div', { class: 'section-title' }, h('h2', { class: 'font-title text-title', text: 'Active' }), h('span', { class: 'font-mono text-mono-sm text-muted', text: '02' })),
        row('Audit OAuth2 token refresh', 'Inspecting session expiry edge cases in auth/refresh.ts', 'Running', '4m'),
        row('Prepare Q4 research brief', 'Collecting sources · 8 documents reviewed', 'Running', '11m'),
      ),
      h('section', {}, h('div', { class: 'section-title' }, h('h2', { class: 'font-title text-title', text: 'Queued' }), h('span', { class: 'font-mono text-mono-sm text-muted', text: '01' })),
        row('Refactor billing worker', 'Waiting for local PC to become available', 'Queued', '—'),
      ),
    ),
  )
}

function row(title, meta, status, duration) {
  return h('div', { class: 'data-row' },
    h('div', {}, h('div', { class: 'title' }, icon('pending'), h('span', { text: title })), h('div', { class: 'meta', text: meta })),
    h('div', { class: 'aside' }, h('div', { class: 'font-mono text-mono-sm', text: status }), h('div', { class: 'font-mono text-mono-sm text-muted', text: duration })),
  )
}
