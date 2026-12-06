/** Persistent left navigation rail. */

import { h, icon } from '../core/dom.js'
import { SECTIONS, openView } from '../core/router.js'
import { store, applyTheme, savePreferences } from '../core/store.js'

function navButton(section) {
  const button = h('button', {
    class: 'nav-item',
    type: 'button',
    dataset: { view: section.id },
    onClick: () => openView(section.id),
  }, icon(section.icon), h('span', { text: section.label }))
  return button
}

export function createSidebar() {
  const nav = h('nav', { class: 'nav', 'aria-label': 'Primary' })
  for (const section of SECTIONS) nav.append(navButton(section))

  const search = h('input', {
    type: 'search',
    placeholder: 'Search',
    autocomplete: 'off',
    'aria-label': 'Search sections',
    onInput: () => {
      const query = search.value.trim().toLowerCase()
      for (const button of nav.querySelectorAll('.nav-item')) {
        button.hidden = query.length > 0 && !button.textContent.toLowerCase().includes(query)
      }
    },
  })

  const themeButton = h('button', {
    class: 'button icon',
    type: 'button',
    title: 'Toggle theme',
    'aria-label': 'Toggle theme',
    onClick: () => {
      store.theme = store.theme === 'dark' ? 'light' : 'dark'
      applyTheme()
      savePreferences()
      themeButton.firstChild.textContent = store.theme === 'dark' ? 'light_mode' : 'dark_mode'
    },
  }, icon(store.theme === 'dark' ? 'light_mode' : 'dark_mode'))

  const profileName = h('strong', { text: store.profile.name })

  return h('aside', { class: 'sidebar glass', id: 'sidebar' },
    h('div', { class: 'sidebar-top' },
      h('div', { class: 'brand-row' },
        h('img', { src: '/assets/mark.png', alt: '' }),
        h('span', { text: 'Evelyn' }),
      ),
      h('div', { class: 'sidebar-actions' },
        h('button', {
          class: 'button primary',
          type: 'button',
          onClick: () => {
            store.threadId = null
            openView('chat')
          },
        }, icon('add'), h('span', { text: 'New conversation' })),
        h('label', { class: 'search-field' }, icon('search'), search),
      ),
      nav,
    ),
    h('div', { class: 'sidebar-foot' },
      h('div', { class: 'status-line' },
        h('div', { class: 'name' }, icon('laptop_mac'), h('span', { class: 'text-label', text: 'Local PC' })),
        h('span', { class: 'state', dataset: { status: 'local-state' }, text: 'Connecting…' }),
      ),
      h('div', { class: 'status-line' },
        h('div', { class: 'name' }, icon('cloud_queue'), h('span', { class: 'text-label text-muted', text: 'Cloud' })),
        h('span', { class: 'state text-muted', text: 'Standby' }),
      ),
      h('div', { class: 'avatar-row' },
        h('div', { class: 'avatar', text: initials(store.profile.name) }),
        h('div', { class: 'avatar-copy' }, profileName, h('span', { text: 'Personal workspace' })),
        themeButton,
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
