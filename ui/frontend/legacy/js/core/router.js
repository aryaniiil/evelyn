/** Section registry and client-side navigation. */

import { store } from './store.js'

export const SECTIONS = [
  { id: 'home', label: 'Home', icon: 'home', title: 'Home', subtitle: 'Overview' },
  { id: 'chat', label: 'Chat', icon: 'chat_bubble_outline', title: 'Chat', subtitle: 'Conversation workspace' },
  { id: 'tasks', label: 'Tasks', icon: 'checklist', title: 'Tasks', subtitle: 'Active work and scheduled jobs' },
  { id: 'projects', label: 'Projects', icon: 'folder_code', title: 'Projects', subtitle: 'Workspaces and repositories' },
  { id: 'computer', label: 'Computer', icon: 'desktop_windows', title: 'Computer', subtitle: 'Applications, browser and desktop' },
  { id: 'files', label: 'Files', icon: 'description', title: 'Files', subtitle: 'Workspace files' },
  { id: 'memory', label: 'Memory', icon: 'neurology', title: 'Memory', subtitle: 'Durable knowledge' },
  { id: 'automations', label: 'Automations', icon: 'account_tree', title: 'Automations', subtitle: 'Recurring workflows' },
  { id: 'research', label: 'Research', icon: 'biotech', title: 'Research', subtitle: 'Sources and findings' },
  { id: 'profile', label: 'Settings', icon: 'settings', title: 'Profile & settings', subtitle: 'Your preferences' },
]

export function openView(id) {
  if (!SECTIONS.some((section) => section.id === id)) return
  store.view = id
  window.dispatchEvent(new CustomEvent('evelyn:navigate', { detail: { id } }))
}

export function currentSection() {
  return SECTIONS.find((section) => section.id === store.view) ?? SECTIONS[0]
}
