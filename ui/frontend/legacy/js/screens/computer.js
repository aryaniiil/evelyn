/** Computer control placeholder. */

import { h, icon } from '../core/dom.js'

export default function renderComputer() {
  return h('div', { class: 'screen' },
    h('div', { class: 'screen-header' }, h('h1', { class: 'font-display text-display', text: 'Computer' }), h('span', { class: 'font-mono text-mono-sm text-muted', text: 'Local · PC' })),
    h('div', { class: 'section-group' },
      row('Desktop control', 'Mouse, keyboard, screenshots and window management', 'Planned'),
      row('Browser automation', 'Navigate, read and interact with web applications', 'Planned'),
      row('Approvals', 'Human confirmation before sensitive actions', 'Planned'),
    ),
  )
}

function row(title, meta, status) {
  return h('div', { class: 'data-row' },
    h('div', {}, h('div', { class: 'title' }, icon('desktop_windows'), h('span', { text: title })), h('div', { class: 'meta', text: meta })),
    h('div', { class: 'aside font-mono text-mono-sm text-muted', text: status }),
  )
}
