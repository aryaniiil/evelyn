/** Research workspace placeholder. */

import { h, icon } from '../core/dom.js'

export default function renderResearch() {
  return h('div', { class: 'screen' },
    h('div', { class: 'screen-header' }, h('h1', { class: 'font-display text-display', text: 'Research' }), h('span', { class: 'font-mono text-mono-sm text-muted', text: '0 sources' })),
    h('div', { class: 'section-group' },
      row('Web research', 'Search, read and summarise sources with citations'),
      row('Document analysis', 'Extract facts from PDFs and documents'),
      row('Findings', 'Collect answers into a durable brief'),
    ),
  )
}

function row(title, meta) {
  return h('div', { class: 'data-row' },
    h('div', {}, h('div', { class: 'title' }, icon('biotech'), h('span', { text: title })), h('div', { class: 'meta', text: meta })),
    h('div', { class: 'aside font-mono text-mono-sm text-muted', text: 'Planned' }),
  )
}
