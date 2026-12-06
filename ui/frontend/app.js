const API = 'http://127.0.0.1:8787'

const SECTIONS = [
  { id: 'home', label: 'Home', icon: '⌂', title: 'Home', subtitle: 'Overview' },
  { id: 'chat', label: 'Chat', icon: '✦', title: 'Chat', subtitle: 'Talk to Evelyn' },
  { id: 'tasks', label: 'Tasks', icon: '☑', title: 'Tasks', subtitle: 'Work in progress and scheduled jobs' },
  { id: 'projects', label: 'Projects', icon: '▤', title: 'Projects', subtitle: 'Workspaces and repositories' },
  { id: 'computer', label: 'Computer', icon: '▣', title: 'Computer', subtitle: 'Desktop and browser control' },
  { id: 'files', label: 'Files', icon: '▧', title: 'Files', subtitle: 'Browse your workspace' },
  { id: 'memory', label: 'Memory', icon: '◈', title: 'Memory', subtitle: 'What Evelyn remembers' },
  { id: 'automations', label: 'Automations', icon: '⟳', title: 'Automations', subtitle: 'Recurring workflows' },
  { id: 'research', label: 'Research', icon: '⌕', title: 'Research', subtitle: 'Web and document research' },
]

const state = { view: 'home', threadId: null, profile: { name: 'You', email: '' } }
const nav = document.querySelector('#nav')
const content = document.querySelector('#content')
const search = document.querySelector('#search')

function el(tag, cls, text) {
  const node = document.createElement(tag)
  if (cls) node.className = cls
  if (text !== undefined) node.textContent = text
  return node
}

function placeholder(title, description, badge) {
  const card = el('div', 'card placeholder')
  const top = el('div', 'placeholder-top')
  top.append(el('span', 'placeholder-icon', badge ?? '◆'), el('h2', null, title))
  card.append(top, el('p', null, description), el('span', 'soon', 'Coming soon'))
  return card
}

function renderNav() {
  nav.replaceChildren()
  const query = search.value.trim().toLowerCase()
  for (const section of SECTIONS) {
    if (query && !section.label.toLowerCase().includes(query)) continue
    const button = el('button', `nav-item${state.view === section.id ? ' active' : ''}`)
    button.dataset.view = section.id
    button.append(el('span', 'nav-icon', section.icon), el('span', null, section.label))
    button.addEventListener('click', () => openView(section.id))
    nav.append(button)
  }
}

function openView(id) {
  state.view = id
  const section = SECTIONS.find((s) => s.id === id) ?? SECTIONS[0]
  document.querySelector('#view-title').textContent = section.title
  document.querySelector('#view-subtitle').textContent = section.subtitle
  renderNav()
  renderContent()
}

function renderContent() {
  content.replaceChildren()
  switch (state.view) {
    case 'home': renderHome(); break
    case 'chat': renderChat(); break
    case 'profile': renderProfile(); break
    default: {
      const copy = {
        tasks: 'Track active jobs, plans and scheduled runs in one place.',
        projects: 'Group sessions by workspace, repository or goal.',
        computer: 'Control the desktop, browser and applications with approval.',
        files: 'Read, edit and organise files in the active workspace.',
        memory: 'Durable facts, preferences and conversation history.',
        automations: 'Recurring tasks, reminders and event-triggered workflows.',
        research: 'Collect sources, summarise findings and keep citations.',
      }
      content.append(placeholder(SECTIONS.find((s) => s.id === state.view).label, copy[state.view] ?? '', null))
    }
  }
}

function renderHome() {
  const hero = el('div', 'hero')
  hero.append(el('img', 'hero-mark'))
  hero.querySelector('img').src = '/assets/mark.png'
  hero.append(el('h2', null, 'Into the Unknown'), el('p', null, 'What should Evelyn work on today?'))
  const cards = el('div', 'quick-grid')
  for (const [id, label, icon] of [
    ['chat', 'New conversation', '✦'],
    ['tasks', 'Tasks', '☑'],
    ['projects', 'Projects', '▤'],
    ['research', 'Research', '⌕'],
  ]) {
    const card = el('button', 'quick-card')
    card.append(el('span', 'quick-icon', icon), el('span', null, label))
    card.addEventListener('click', () => openView(id))
    cards.append(card)
  }
  content.append(hero, cards)
}

function renderChat() {
  const wrap = el('div', 'chat-wrap')
  const thread = el('div', 'thread')
  thread.id = 'thread'
  const welcome = el('div', 'assistant-message')
  welcome.append(el('div', 'message-label', 'Evelyn'), el('div', 'message-body', 'Ready when you are. Send a task to begin.'))
  thread.append(welcome)
  const form = el('form', 'composer')
  form.id = 'composer'
  const input = el('textarea')
  input.id = 'prompt'
  input.rows = 2
  input.placeholder = 'Describe a task…'
  input.required = true
  const actions = el('div', 'composer-actions')
  const status = el('span', 'status', 'Ready')
  status.id = 'status'
  const send = el('button', 'send', 'Send')
  send.type = 'submit'
  actions.append(status, send)
  form.append(input, actions)
  form.addEventListener('submit', sendTurn)
  wrap.append(thread, form)
  content.append(wrap)
}

function renderProfile() {
  const card = el('div', 'card')
  card.append(el('h2', null, 'User profile'))
  const form = el('form', 'profile-form')
  form.id = 'profile-form'
  for (const [key, label, value] of [
    ['name', 'Name', state.profile.name],
    ['email', 'Email', state.profile.email],
  ]) {
    const field = el('label', 'field')
    field.append(el('span', null, label))
    const input = el('input')
    input.name = key
    input.value = value
    field.append(input)
    form.append(field)
  }
  const save = el('button', 'send', 'Save')
  save.type = 'submit'
  form.append(save)
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    const data = new FormData(form)
    state.profile.name = data.get('name') || 'You'
    state.profile.email = data.get('email') || ''
    document.querySelector('#profile-name').textContent = state.profile.name
    save.textContent = 'Saved ✓'
  })
  card.append(form, el('p', 'muted', 'Stored locally in this browser. No account or sign-in required.'))
  content.append(card)
}

async function ensureThread() {
  if (state.threadId) return
  const res = await fetch(`${API}/api/threads`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model: null }),
  })
  if (!res.ok) throw new Error(await res.text())
  state.threadId = (await res.json()).thread_id
}

async function sendTurn(event) {
  event.preventDefault()
  const input = document.querySelector('#prompt')
  const text = input.value.trim()
  if (!text) return
  const status = document.querySelector('#status')
  const button = document.querySelector('.send')
  const thread = document.querySelector('#thread')
  const user = el('div', 'user-message')
  user.append(el('div', 'message-label', 'You'), el('div', 'message-body', text))
  thread.append(user)
  input.value = ''
  status.textContent = 'Working…'
  button.disabled = true
  try {
    await ensureThread()
    const res = await fetch(`${API}/api/threads/${encodeURIComponent(state.threadId)}/run`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ prompt: text }),
    })
    const body = await res.json()
    if (!res.ok) throw new Error(body.detail ?? 'request failed')
    const answer = el('div', 'assistant-message')
    answer.append(
      el('div', 'message-label', 'Evelyn'),
      el('div', 'message-body', body.final_response ?? '(no final response)'),
    )
    thread.append(answer)
    status.textContent = 'Done'
  } catch (error) {
    const failed = el('div', 'assistant-message error')
    failed.append(el('div', 'message-label', 'Evelyn'), el('div', 'message-body', String(error)))
    thread.append(failed)
    status.textContent = 'Error'
  } finally {
    button.disabled = false
    thread.scrollTop = thread.scrollHeight
  }
}

async function refreshStatus() {
  const localDot = document.querySelector('#local-dot')
  const localStatus = document.querySelector('#local-status')
  const cloudDot = document.querySelector('#cloud-dot')
  const cloudStatus = document.querySelector('#cloud-status')
  const engine = document.querySelector('#engine')
  try {
    const res = await fetch(`${API}/api/health`)
    const body = await res.json()
    localDot.className = 'dot ok'
    localStatus.textContent = 'Connected'
    engine.textContent = `Codex SDK · ${body.engine}`
  } catch {
    localDot.className = 'dot bad'
    localStatus.textContent = 'Offline'
    engine.textContent = 'API offline'
  }
  cloudDot.className = 'dot idle'
  cloudStatus.textContent = 'Not configured'
}

search.addEventListener('input', renderNav)
document.querySelector('#rail-toggle').addEventListener('click', () => {
  document.querySelector('#sidebar').classList.toggle('collapsed')
})
document.querySelector('#new-conversation').addEventListener('click', () => {
  state.threadId = null
  openView('chat')
})
document.querySelector('#profile-button').addEventListener('click', () => {
  const section = { id: 'profile', label: 'Profile', title: 'Profile & settings', subtitle: 'Your preferences' }
  SECTIONS.push(section)
  document.querySelector('#view-title').textContent = section.title
  document.querySelector('#view-subtitle').textContent = section.subtitle
  renderContent()
})

renderNav()
openView('home')
refreshStatus()
setInterval(refreshStatus, 15000)
