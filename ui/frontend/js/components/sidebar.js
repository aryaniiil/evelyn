/** Compact left rail: account, grouped navigation, minimal footer. */

import { h, icon } from '../core/dom.js'
import { SECTIONS, openView } from '../core/router.js'
import { store } from '../core/store.js'

const GROUPS = [
  { title: 'Workspace', sections: ['home', 'chat', 'tasks', 'projects'] },
  { title: 'Intelligence', sections: ['computer', 'files', 'memory', 'automations', 'research'] },
  { title: 'System', sections: ['profile'] },
]

function navButton(section) {
  return h('button', {
    class: 'nav-item',
    type: 'button',
    dataset: { view: section.id },
    onClick: () => openView(section.id),
  }, icon(section.icon), h('span', { text: section.label }))
}

export function createSidebar() {
  const nav = h('nav', { class: 'nav', 'aria-label': 'Primary' })

  const newChat = h('button', {
    class: 'nav-item',
    type: 'button',
    onClick: () => { store.threadId = null; openView('chat') },
  }, icon('add'), h('span', { text: 'New conversation' }))
  nav.append(newChat)

  for (const group of GROUPS) {
    nav.append(h('div', { class: 'nav-label', text: group.title }))
    for (const id of group.sections) {
      const section = SECTIONS.find((item) => item.id === id)
      if (section) nav.append(navButton(section))
    }
  }

  const search = h('input', {
    type: 'search',
    placeholder: 'Search',
    'aria-label': 'Search sections',
    onInput: () => {
      const query = search.value.trim().toLowerCase()
      for (const button of nav.querySelectorAll('.nav-item')) {
        button.hidden = query.length > 0 && !button.textContent.toLowerCase().includes(query)
      }
    },
  })

  const account = h('button', {
    class: 'account-row',
    type: 'button',
    onClick: () => openView('profile'),
  },
    h('span', { class: 'avatar', text: initials(store.profile.name) }),
    h('span', { class: 'account-copy' },
      h('strong', { text: store.profile.name }),
      h('span', { text: 'Personal workspace' }),
    ),
    icon('chevron_down', 'chevron'),
  )

  return h('aside', { class: 'sidebar', id: 'sidebar' },
    h('div', { class: 'sidebar-top' },
      account,
      h('div', { class: 'sidebar-search' }, h('label', { class: 'search-field' }, icon('search'), search)),
      nav,
    ),
    h('div', { class: 'sidebar-foot' },
      h('div', { class: 'foot-status' },
        h('span', { class: 'status-dot', dataset: { status: 'local-dot' } }),
        h('span', { class: 'font-mono text-mono-sm', text: 'Local' }),
        h('span', { class: 'font-mono text-mono-sm text-muted', text: '· Cloud standby' }),
      ),
      h('div', { class: 'foot-actions' },
        h('button', { class: 'button icon', type: 'button', title: 'Help', onClick: () => openView('profile') }, icon('help')),
        h('button', { class: 'button icon', type: 'button', title: 'Tips', onClick: () => openView('home') }, icon('lightbulb')),
        h('button', { class: 'button icon', type: 'button', title: 'Status', onClick: () => openView('computer') }, icon('terminal')),
      ),
    ),
  )
}

function initials(name) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('')
}

export function syncSidebar() {
  for (const button of document.querySelectorAll('.nav-item')) {
    button.classList.toggle('active', button.dataset.view === store.view)
  }
}
