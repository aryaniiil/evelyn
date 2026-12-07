'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  House, MessageSquareText, ListTodo, FolderGit2, Monitor, FileText,
  Brain, Workflow, FlaskConical, Settings, Code2, Rocket, Layers,
  Palette, CircleUserRound, FileUp, Image as ImageIcon,
} from 'lucide-react'
import Sidebar, { type NavItem } from '@/components/Sidebar'
import TopNav from '@/components/TopNav'
import HistoryPanel from '@/components/HistoryPanel'
import ChatTranscript, { type ChatMessage } from '@/components/ChatTranscript'
import Home from '@/screens/Home'
import PlaceholderScreen from '@/screens/PlaceholderScreen'
import RuixenMoonChat, { type QuickActionItem } from '@/components/ui/ruixen-moon-chat'
import { createThread, listThreads, runTurn, type Thread } from '@/lib/api'

const NAV: NavItem[] = [
  { id: 'home', label: 'Home', icon: <House className="h-[18px] w-[18px]" /> },
  { id: 'chat', label: 'Chat', icon: <MessageSquareText className="h-[18px] w-[18px]" /> },
  { id: 'tasks', label: 'Tasks', icon: <ListTodo className="h-[18px] w-[18px]" /> },
  { id: 'projects', label: 'Projects', icon: <FolderGit2 className="h-[18px] w-[18px]" /> },
  { id: 'computer', label: 'Computer', icon: <Monitor className="h-[18px] w-[18px]" /> },
  { id: 'files', label: 'Files', icon: <FileText className="h-[18px] w-[18px]" /> },
  { id: 'memory', label: 'Memory', icon: <Brain className="h-[18px] w-[18px]" /> },
  { id: 'automations', label: 'Automations', icon: <Workflow className="h-[18px] w-[18px]" /> },
  { id: 'research', label: 'Research', icon: <FlaskConical className="h-[18px] w-[18px]" /> },
  { id: 'profile', label: 'Settings', icon: <Settings className="h-[18px] w-[18px]" /> },
]

const GROUPS = [
  { title: 'Workspace', ids: ['home', 'chat', 'tasks', 'projects'] },
  { title: 'Intelligence', ids: ['computer', 'files', 'memory', 'automations', 'research'] },
  { title: 'System', ids: ['profile'] },
]

const PLACEHOLDERS: Record<string, { title: string; subtitle: string; rows: { title: string; meta: string; status: string }[] }> = {
  tasks: {
    title: 'Tasks', subtitle: 'Active work and scheduled jobs',
    rows: [
      { title: 'Audit OAuth2 token refresh', meta: 'Inspecting session expiry edge cases', status: 'Running · 4m' },
      { title: 'Prepare Q4 research brief', meta: '8 sources collected', status: 'Running · 11m' },
      { title: 'Refactor billing worker', meta: 'Waiting for local PC', status: 'Queued' },
    ],
  },
  projects: {
    title: 'Projects', subtitle: 'Workspaces and repositories',
    rows: [
      { title: 'Evelyn', meta: 'E:\\Evelyn', status: '12 sessions' },
      { title: 'Personal site', meta: 'E:\\Work\\site', status: '4 sessions' },
    ],
  },
  computer: {
    title: 'Computer', subtitle: 'Applications, browser and desktop',
    rows: [
      { title: 'Desktop control', meta: 'Mouse, keyboard and screenshots', status: 'Planned' },
      { title: 'Browser automation', meta: 'Navigate and interact with web apps', status: 'Planned' },
      { title: 'Approvals', meta: 'Human confirmation for sensitive actions', status: 'Planned' },
    ],
  },
  files: {
    title: 'Files', subtitle: 'Workspace files',
    rows: [
      { title: 'README.md', meta: '4.2 KB', status: 'Today' },
      { title: 'pyproject.toml', meta: '312 B', status: 'Yesterday' },
    ],
  },
  memory: {
    title: 'Memory', subtitle: 'Durable knowledge',
    rows: [
      { title: 'User profile', meta: 'Name, email and preferences', status: 'Empty' },
      { title: 'Episodic memory', meta: 'Decisions and experiences', status: 'Empty' },
    ],
  },
  automations: {
    title: 'Automations', subtitle: 'Recurring workflows',
    rows: [
      { title: 'Scheduled tasks', meta: 'Run work at a fixed time', status: 'Planned' },
      { title: 'Event triggers', meta: 'React to email, files and webhooks', status: 'Planned' },
    ],
  },
  research: {
    title: 'Research', subtitle: 'Sources and findings',
    rows: [
      { title: 'Web research', meta: 'Search and summarise with citations', status: 'Planned' },
      { title: 'Document analysis', meta: 'Extract facts from documents', status: 'Planned' },
    ],
  },
  profile: {
    title: 'Profile & settings', subtitle: 'Your preferences',
    rows: [
      { title: 'Account', meta: 'Stored locally in this browser', status: 'Local' },
      { title: 'Workspace', meta: 'E:\\Evelyn', status: 'Active' },
    ],
  },
}

const QUICK_ACTIONS: QuickActionItem[] = [
  { label: 'Generate Code', icon: <Code2 className="h-4 w-4" /> },
  { label: 'Launch App', icon: <Rocket className="h-4 w-4" /> },
  { label: 'UI Components', icon: <Layers className="h-4 w-4" /> },
  { label: 'Theme Ideas', icon: <Palette className="h-4 w-4" /> },
  { label: 'User Dashboard', icon: <CircleUserRound className="h-4 w-4" /> },
  { label: 'Landing Page', icon: <Monitor className="h-4 w-4" /> },
  { label: 'Upload Docs', icon: <FileUp className="h-4 w-4" /> },
  { label: 'Image Assets', icon: <ImageIcon className="h-4 w-4" /> },
]

export default function App() {
  const [view, setView] = useState('home')
  const [threadId, setThreadId] = useState<string | null>(null)
  const [threads, setThreads] = useState<Thread[]>([])
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [busy, setBusy] = useState(false)
  const [query, setQuery] = useState('')
  const [profileName, setProfileName] = useState('Clara Vance')

  const refreshThreads = useCallback(() => {
    listThreads().then((body) => setThreads(body.threads ?? [])).catch(() => {})
  }, [])

  useEffect(() => {
    refreshThreads()
    const saved = localStorage.getItem('evelyn.name')
    if (saved) setProfileName(saved)
  }, [refreshThreads])

  const newChat = useCallback(async () => {
    try {
      const { thread_id } = await createThread()
      setThreadId(thread_id)
      setMessages([])
      refreshThreads()
    } catch {
      setMessages([{ role: 'assistant', text: 'Could not create a thread. Is the local API running?' }])
    }
  }, [refreshThreads])

  const send = useCallback(async (text: string) => {
    if (busy) return
    setBusy(true)
    setMessages((current) => [...current, { role: 'user', text }])
    try {
      let id = threadId
      if (!id) {
        id = (await createThread()).thread_id
        setThreadId(id)
        refreshThreads()
      }
      const result = await runTurn(id, text)
      setMessages((current) => [...current, { role: 'assistant', text: result.final_response ?? '(no final response)' }])
    } catch (error) {
      setMessages((current) => [...current, { role: 'assistant', text: String(error) }])
    } finally {
      setBusy(false)
    }
  }, [busy, threadId, refreshThreads])

  const quickActions = QUICK_ACTIONS.map((action) => ({
    ...action,
    onClick: () => send(`Help me with ${action.label.toLowerCase()}.`),
  }))

  const shellProps = {
    items: NAV,
    current: view,
    onNavigate: setView,
    onNew: newChat,
    profileName,
    onProfile: () => setView('profile'),
    query,
    onQuery: setQuery,
  }

  const isChat = view === 'chat'
  const placeholder = PLACEHOLDERS[view]

  const normalShell = (
    <div className="flex h-full bg-[#000000]">
      <Sidebar {...shellProps} groups={GROUPS} />
      <main className="flex min-w-0 flex-1 flex-col bg-[#121214]">
        <header className="flex h-14 shrink-0 items-center justify-between px-6 text-[13px]">
          <span className="text-[#a1a4a5]">{NAV.find((item) => item.id === view)?.label}</span>
          <span className="font-mono text-[11px] text-[#6e727a]">Codex SDK · Local</span>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {view === 'home' ? (
            <Home onRun={send} messages={messages} onOpenChat={() => setView('chat')} />
          ) : placeholder ? (
            <PlaceholderScreen title={placeholder.title} subtitle={placeholder.subtitle} rows={placeholder.rows} />
          ) : null}
        </div>
      </main>
    </div>
  )

  const chatShell = (
    <div className="flex h-full flex-col bg-[#121214]">
      <TopNav {...shellProps} />
      <div className="flex min-h-0 flex-1">
        <HistoryPanel
          threads={threads}
          activeId={threadId}
          onSelect={(id) => { setThreadId(id); setMessages([]) }}
          onNew={newChat}
        />
        <main className="min-w-0 flex-1">
          {messages.length === 0 ? (
            <RuixenMoonChat onSend={send} busy={busy} quickActions={quickActions} />
          ) : (
            <ChatTranscript messages={messages} busy={busy} onSend={send} />
          )}
        </main>
      </div>
    </div>
  )

  return (
    <div className="relative h-full overflow-hidden bg-[#000000]">
      <div
        aria-hidden={isChat}
        className={`absolute inset-0 transition-all duration-300 ease-out ${isChat ? 'pointer-events-none -translate-x-3 opacity-0' : 'translate-x-0 opacity-100'}`}
      >
        {normalShell}
      </div>
      <div
        aria-hidden={!isChat}
        className={`absolute inset-0 transition-all duration-300 ease-out ${isChat ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-3 opacity-0'}`}
      >
        {chatShell}
      </div>
    </div>
  )
}
