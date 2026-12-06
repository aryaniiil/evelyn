/** Application shell: mounts shared chrome and swaps modular screens. */

import { h, clear } from './core/dom.js'
import { applyTheme, store } from './core/store.js'
import { currentSection } from './core/router.js'
import { createSidebar, syncSidebar } from './components/sidebar.js'
import { createTopbar, syncTopbar } from './components/topbar.js'
import { startStatusPolling } from './components/status.js'

import home from './screens/home.js'
import chat from './screens/chat.js'
import tasks from './screens/tasks.js'
import projects from './screens/projects.js'
import computer from './screens/computer.js'
import files from './screens/files.js'
import memory from './screens/memory.js'
import automations from './screens/automations.js'
import research from './screens/research.js'
import profile from './screens/profile.js'

const SCREENS = { home, chat, tasks, projects, computer, files, memory, automations, research, profile }

store.theme = 'dark'
applyTheme()

const root = document.querySelector('#app')
const sidebar = createSidebar()
const topbar = createTopbar()
const workspace = h('div', { class: 'workspace' }, h('div', { class: 'workspace-scroll', id: 'screen-root' }))
root.append(sidebar, h('main', { class: 'main' }, topbar, workspace))

function render() {
  const screen = SCREENS[store.view] ?? home
  const host = document.querySelector('#screen-root')
  clear(host)
  host.classList.toggle('chat-host', store.view === 'chat')
  host.append(screen())
  syncSidebar()
  syncTopbar()
}

window.addEventListener('evelyn:navigate', render)
render()
startStatusPolling()
