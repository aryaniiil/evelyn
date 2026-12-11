'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  House, MessageSquareText, ListTodo, FolderGit2, Monitor, FileText,
  Brain, Workflow, FlaskConical, Settings,
} from 'lucide-react'
import Sidebar, { type NavItem } from '@/components/Sidebar'
import ChatView from '@/components/chat/ChatView'
import Home from '@/screens/Home'
import SettingsScreen from '@/screens/Settings'
import PlaceholderScreen from '@/screens/PlaceholderScreen'
import ConfirmDialog from '@/components/ConfirmDialog'
import {
  createThread, deleteThread as deleteThreadRequest, getSettings, getThread,
  listModels, listThreads, runTurnStream, updateSettings, updateThread,
  type ModelInfo, type Settings as SettingsBody, type ThreadMessage, type ThreadSummary,
} from '@/lib/api'
import { cn } from '@/lib/utils'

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
}

function timeLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export default function App() {
  const [view, setView] = useState('home')
  const [models, setModels] = useState<ModelInfo[]>([])
  const [settings, setSettings] = useState<SettingsBody | null>(null)
  const [currentModel, setCurrentModel] = useState('')
  const [threads, setThreads] = useState<ThreadSummary[]>([])
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ThreadMessage[]>([])
  const [busy, setBusy] = useState(false)
  const [profileName, setProfileName] = useState('Clara Vance')
  const [query, setQuery] = useState('')
  const [workspace, setWorkspace] = useState('')
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)

  const refreshThreads = useCallback(async () => {
    try {
      const body = await listThreads()
      setThreads(body.threads ?? [])
    } catch {
      // The local API may be starting; retry on the next refresh.
    }
  }, [])

  const refresh = useCallback(async () => {
    try {
      const [listing, settingsBody, threadsBody] = await Promise.all([listModels(), getSettings(), listThreads()])
      setModels(listing.models)
      setSettings(settingsBody)
      setThreads(threadsBody.threads ?? [])
      setProfileName(settingsBody.profile_name ?? 'Clara Vance')
      setWorkspace((current) => current || settingsBody.workspace || '')
      setCurrentModel((current) => current || listing.default_model || listing.models[0]?.id || '')
    } catch {
      // Leave the last known state; the user can retry from the UI.
    }
  }, [])

  useEffect(() => { void refresh() }, [refresh])

  const activeThread = threads.find((thread) => thread.id === activeThreadId) ?? null

  const newChat = useCallback(() => {
    setActiveThreadId(null)
    setMessages([])
    setView('chat')
  }, [])

  const selectThread = useCallback(async (id: string) => {
    setActiveThreadId(id)
    setView('chat')
    try {
      const detail = await getThread(id)
      setMessages(detail.messages ?? [])
      if (detail.model) setCurrentModel(detail.model)
      if (detail.workspace) setWorkspace(detail.workspace)
    } catch {
      setMessages([])
    }
  }, [])

  const requestDelete = useCallback((id: string) => setPendingDeleteId(id), [])

  const confirmDelete = useCallback(async () => {
    const id = pendingDeleteId
    if (!id) return
    setPendingDeleteId(null)
    try {
      await deleteThreadRequest(id)
      setThreads((current) => current.filter((thread) => thread.id !== id))
      if (activeThreadId === id) {
        setActiveThreadId(null)
        setMessages([])
      }
    } catch {
      void refreshThreads()
    }
  }, [pendingDeleteId, activeThreadId, refreshThreads])

  const renameThread = useCallback(async (id: string, title: string) => {
    setThreads((current) => current.map((thread) => thread.id === id ? { ...thread, title } : thread))
    try {
      await updateThread(id, { title })
    } catch {
      void refreshThreads()
    }
  }, [refreshThreads])

  const send = useCallback(async (text: string) => {
    const prompt = text.trim()
    if (!prompt || busy) return
    const model = currentModel
    const modelName = models.find((item) => item.id === model)?.name ?? model
    const replyId = `reply-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    setBusy(true)
    setMessages((current) => [
      ...current,
      { id: `user-${replyId}`, role: 'user', text: prompt, time: timeLabel(), model: modelName },
      {
        id: replyId,
        role: 'assistant',
        text: '',
        thinking: '',
        activities: [],
        streaming: true,
        time: timeLabel(),
        model: modelName,
      },
    ])

    const updateReply = (change: (message: ThreadMessage) => ThreadMessage) => {
      setMessages((current) => current.map((message) => (
        message.id === replyId ? change(message) : message
      )))
    }
    let terminal = false

    try {
      let id = activeThreadId
      if (!id) {
        const thread = await createThread(model, workspace)
        id = thread.id
        setActiveThreadId(id)
        setThreads((current) => [thread, ...current])
      }
      await runTurnStream(id, prompt, model, workspace, (event) => {
        if (event.type === 'meta') {
          if (event.title) {
            const threadId = id
            setThreads((current) => current.map((thread) => (
              thread.id === threadId ? { ...thread, title: event.title ?? thread.title } : thread
            )))
          }
          if (event.model_name) updateReply((message) => ({ ...message, model: event.model_name }))
        } else if (event.type === 'token') {
          updateReply((message) => ({ ...message, text: message.text + (event.text ?? '') }))
        } else if (event.type === 'thinking') {
          updateReply((message) => ({ ...message, thinking: (message.thinking ?? '') + (event.text ?? '') }))
        } else if (event.type === 'activity') {
          updateReply((message) => ({
            ...message,
            activities: [
              ...(message.activities ?? []),
              {
                kind: event.kind ?? 'tool',
                text: event.text ?? '',
                status: event.status ?? '',
                id: event.id,
              },
            ],
          }))
        } else if (event.type === 'error') {
          terminal = true
          updateReply((message) => ({
            ...message, text: message.text || event.message || 'Request failed',
            error: true, streaming: false,
          }))
        } else if (event.type === 'done') {
          terminal = true
          updateReply((message) => ({
            ...message,
            text: event.final_response || message.text || '(no response)',
            error: Boolean(event.error && !event.final_response),
            streaming: false,
          }))
        }
      })
    } catch (error) {
      updateReply((message) => ({
        ...message,
        text: message.text || String(error instanceof Error ? error.message : error),
        error: true,
        streaming: false,
      }))
    } finally {
      // A dropped stream can end without a done/error event; never leave an
      // assistant bubble stuck in the "thinking" state.
      if (!terminal) {
        updateReply((message) => ({
          ...message,
          text: message.text || 'The response ended before it completed. Please retry.',
          error: true,
          streaming: false,
        }))
      }
      setBusy(false)
      void refreshThreads()
    }
  }, [busy, currentModel, models, activeThreadId, workspace, refreshThreads])

  const changeModel = useCallback((id: string) => {
    setCurrentModel(id)
    if (activeThreadId) {
      updateThread(activeThreadId, { model: id }).then(refreshThreads).catch(() => {})
    }
  }, [activeThreadId, refreshThreads])

  const changeWorkspace = useCallback((path: string) => {
    setWorkspace(path)
    if (activeThreadId) {
      updateThread(activeThreadId, { workspace: path }).then(refreshThreads).catch(() => {})
    }
  }, [activeThreadId, refreshThreads])

  const setDefaultWorkspace = useCallback((path: string) => {
    setWorkspace(path)
    void updateSettings({ default_workspace: path }).then(refresh).catch(() => {})
  }, [refresh])

  const changeProfileName = useCallback((name: string) => setProfileName(name), [])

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

  const chatShell = (
    <ChatView
      threads={threads}
      activeThread={activeThread}
      messages={messages}
      models={models}
      model={currentModel}
      onModelChange={changeModel}
      onSend={send}
      busy={busy}
      onNew={newChat}
      onSelect={selectThread}
      onDelete={requestDelete}
      onRename={renameThread}
      onNavigate={setView}
      settings={settings}
      onRefresh={refresh}
      navItems={NAV}
      navGroups={GROUPS}
      workspace={workspace}
      onWorkspaceChange={changeWorkspace}
      onSetDefaultWorkspace={setDefaultWorkspace}
      profileName={profileName}
      active={isChat}
    />
  )

  const normalShell = (
    <div className="flex h-full bg-[#000000]">
      <Sidebar {...shellProps} groups={GROUPS} />
      <main className="flex min-w-0 flex-1 flex-col bg-[#121214]">
        <header className="flex h-14 shrink-0 items-center justify-between px-6 text-[13px]">
          <span className="text-[#a1a4a5]">{NAV.find((item) => item.id === view)?.label}</span>
          <span className="font-mono text-[11px] text-[#6e727a]">Codex SDK · LiteLLM · Local</span>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {view === 'home' ? (
            <Home
              onRun={send}
              messages={messages}
              onOpenChat={() => setView('chat')}
              workspace={workspace}
              onWorkspaceChange={changeWorkspace}
            />
          ) : view === 'profile' ? (
            <SettingsScreen
              settings={settings}
              models={models}
              currentModel={currentModel}
              profileName={profileName}
              onDefaultModelChange={setCurrentModel}
              onDefaultWorkspaceChange={setDefaultWorkspace}
              onProfileName={changeProfileName}
              onRefresh={refresh}
            />
          ) : placeholder ? (
            <PlaceholderScreen title={placeholder.title} subtitle={placeholder.subtitle} rows={placeholder.rows} />
          ) : null}
        </div>
      </main>
    </div>
  )

  return (
    <div className="relative h-full overflow-hidden bg-[#000000]">
      <div
        aria-hidden={isChat}
        className={cn(
          'absolute inset-0 transition-all duration-[380ms] ease-out',
          isChat ? 'pointer-events-none -translate-x-6 opacity-0' : 'translate-x-0 opacity-100',
        )}
      >
        {normalShell}
      </div>
      <div
        aria-hidden={!isChat}
        className={cn(
          'absolute inset-0 transition-all duration-[380ms] ease-out',
          isChat ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-6 opacity-0',
        )}
      >
        {chatShell}
      </div>

      <ConfirmDialog
        open={pendingDeleteId !== null}
        title="Delete this chat?"
        message="This conversation and its messages will be removed from this device. This cannot be undone."
        confirmLabel="Delete chat"
        onConfirm={() => void confirmDelete()}
        onCancel={() => setPendingDeleteId(null)}
      />
    </div>
  )
}
