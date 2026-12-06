/** Top utility bar with breadcrumb and execution contexts. */

import { h, icon } from '../core/dom.js'
import { currentSection } from '../core/router.js'

export function createTopbar() {
  const crumb = h('span', { class: 'text-label text-muted', text: 'Home' })
  return h('header', { class: 'topbar glass', id: 'topbar' },
    h('div', { class: 'topbar-left' }, icon('chevron_right'), crumb),
    h('div', { class: 'topbar-right' },
      h('div', { class: 'topbar-left' }, icon('terminal'), h('span', { class: 'font-mono text-mono-sm', dataset: { status: 'local-state' }, text: 'Local' })),
      h('span', { class: 'text-muted', text: '|' }),
      h('div', { class: 'topbar-left' }, icon('cloud_done'), h('span', { class: 'font-mono text-mono-sm text-muted', text: 'Cloud · Standby' })),
    ),
  )
}

export function syncTopbar() {
  const crumb = document.querySelector('#topbar .topbar-left .text-label')
  if (crumb) crumb.textContent = currentSection().title
}
