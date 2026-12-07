/** Workspace browser placeholder. */

import { h } from '../core/dom.js'

export default function renderFiles() {
  const files = [
    ['README.md', '4.2 KB', 'Today'],
    ['pyproject.toml', '312 B', 'Yesterday'],
    ['src', 'directory', '—'],
  ]
  const table = h('table', { class: 'table' },
    h('thead', {}, h('tr', {}, h('th', { text: 'Name' }), h('th', { class: 'mono', text: 'Size' }), h('th', { class: 'mono', text: 'Modified' }))),
    h('tbody', {}, ...files.map(([name, size, modified]) => h('tr', {},
      h('td', { class: 'font-mono text-mono-sm', text: name }),
      h('td', { class: 'mono text-muted', text: size }),
      h('td', { class: 'mono text-muted', text: modified }),
    ))),
  )
  return h('div', { class: 'screen' },
    h('div', { class: 'screen-header' }, h('h1', { class: 'font-display text-display', text: 'Files' }), h('span', { class: 'font-mono text-mono-sm text-muted', text: 'E:\\Evelyn' })),
    table,
  )
}
