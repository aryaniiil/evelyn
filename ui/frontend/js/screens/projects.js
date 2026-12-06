/** Projects table. */

import { h } from '../core/dom.js'

export default function renderProjects() {
  const rows = [
    ['Evelyn', 'E:\\Evelyn', '12', 'Today, 21:40'],
    ['Personal site', 'E:\\Work\\site', '4', 'Yesterday'],
    ['Research notes', 'E:\\Notes', '7', '3 days ago'],
  ]
  const table = h('table', { class: 'table' },
    h('thead', {}, h('tr', {}, h('th', { text: 'Project' }), h('th', { text: 'Workspace' }), h('th', { class: 'mono', text: 'Sessions' }), h('th', { class: 'mono', text: 'Last active' }))),
    h('tbody', {}, ...rows.map(([name, path, sessions, last]) => h('tr', {},
      h('td', { text: name }), h('td', { class: 'font-mono text-mono-sm text-muted', text: path }),
      h('td', { class: 'mono tabular-nums', text: sessions }), h('td', { class: 'mono', text: last }),
    ))),
  )
  return h('div', { class: 'screen' },
    h('div', { class: 'screen-header' }, h('h1', { class: 'font-display text-display', text: 'Projects' }), h('span', { class: 'font-mono text-mono-sm text-muted', text: '03 workspaces' })),
    table,
  )
}
