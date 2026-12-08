'use client'

import { useState } from 'react'
import { AlertTriangle, ChevronLeft, ChevronRight, FolderOpen, Menu, Plus } from 'lucide-react'
import type { ModelInfo, Settings, ThreadMessage, ThreadSummary } from '@/lib/api'
import type { NavItem } from '@/components/Sidebar'
import ConversationSidebar from '@/components/chat/ConversationSidebar'
import MessageList from '@/components/chat/MessageList'
import Composer from '@/components/chat/Composer'
import NavDrawer from '@/components/chat/NavDrawer'
import WorkspacePicker from '@/components/chat/WorkspacePicker'
import ChatSettingsDialog from '@/components/chat/ChatSettingsDialog'
import { cn } from '@/lib/utils'

interface ChatViewProps {
  threads: ThreadSummary[]
  activeThread: ThreadSummary | null
  messages: ThreadMessage[]
  models: ModelInfo[]
  model: string
  onModelChange: (id: string) => void
  onSend: (text: string) => void
  busy: boolean
  onNew: () => void
  onSelect: (id: string) => void
  onDelete: (id: string) => void
  onRename: (id: string, title: string) => void
  onNavigate: (id: string) => void
  settings: Settings | null
  onRefresh: () => Promise<void> | void
  navItems: NavItem[]
  navGroups: { title: string; ids: string[] }[]
  workspace: string
  onWorkspaceChange: (path: string) => void
  onSetDefaultWorkspace: (path: string) => void
  profileName: string
  active: boolean
}

function folderName(path: string | null | undefined): string {
  if (!path) return 'No folder'
  return path.split(/[\\/]/).filter(Boolean).pop() ?? path
}

export default function ChatView({
  threads, activeThread, messages, models, model, onModelChange, onSend, busy,
  onNew, onSelect, onDelete, onRename, onNavigate, settings, onRefresh, navItems, navGroups,
  workspace, onWorkspaceChange, onSetDefaultWorkspace, profileName, active,
}: ChatViewProps) {
  const [navOpen, setNavOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [setupProviderId, setSetupProviderId] = useState<string | null>(null)
  const openChatSettings = () => setSettingsOpen(true)
  const closeChatSettings = () => { setSettingsOpen(false); setSetupProviderId(null) }
  const openProviderSetup = (id: string) => { setSetupProviderId(id); setSettingsOpen(true) }
  const providers = settings?.providers ?? []
  const selectedModel = models.find((item) => item.id === model)
  const empty = messages.length === 0

  const warning = selectedModel && !selectedModel.available && (
    <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-[11.5px] text-[#d4d4d8]">
      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
      <span className="min-w-0 flex-1 truncate">{selectedModel.reason ?? 'This model needs setup.'}</span>
      <button onClick={openChatSettings} className="shrink-0 text-white underline underline-offset-2">
        Open settings
      </button>
    </div>
  )

  return (
    <div className="relative flex h-full overflow-hidden bg-[#0f0f11]">
      <div
        className={cn(
          'hidden shrink-0 overflow-hidden transition-[width] duration-300 ease-out md:block',
          sidebarOpen ? 'w-[264px]' : 'w-0',
        )}
      >
        <ConversationSidebar
          threads={threads}
          activeId={activeThread?.id ?? null}
          onSelect={onSelect}
          onNew={onNew}
          onDelete={onDelete}
          onRename={onRename}
          onChatSettings={openChatSettings}
          profileName={profileName}
          active={active}
        />
      </div>

      <button
        onClick={() => setSidebarOpen((current) => !current)}
        title={sidebarOpen ? 'Collapse conversations' : 'Expand conversations'}
        className="absolute top-1/2 z-30 hidden h-9 w-5 -translate-y-1/2 place-items-center rounded-r-lg border border-l-0 border-white/10 bg-[#1b1b1f] text-[#a1a1aa] shadow-lg shadow-black/40 transition-all hover:text-white md:grid"
        style={{ left: sidebarOpen ? 264 : 0 }}
      >
        {sidebarOpen ? <ChevronLeft className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
      </button>

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="relative flex h-[54px] shrink-0 items-center gap-2 border-b border-white/[0.06] bg-[#0f0f11] px-3">
          <button
            onClick={() => setNavOpen(true)}
            title="Menu"
            aria-label="Open navigation"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[#c7c7cd] hover:bg-white/[0.06] hover:text-white"
          >
            <Menu className="h-4 w-4" />
          </button>

          <img src="/assets/wordmark.png" alt="Evelyn" className="hidden h-6 w-auto shrink-0 object-contain invert lg:block" />

          <span className="truncate text-[13px] font-medium text-[#ededf0]">
            {activeThread?.title ?? 'New chat'}
          </span>

          <button
            onClick={() => setPickerOpen(true)}
            title={`Workspace: ${workspace}`}
            className="hidden max-w-[180px] items-center gap-1.5 rounded-lg px-2 py-1 font-mono text-[10px] text-[#a1a1aa] hover:bg-white/[0.06] hover:text-white sm:flex"
          >
            <FolderOpen className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{folderName(workspace)}</span>
          </button>

          <div className="flex shrink-0 items-center gap-1.5">
            <button onClick={onNew} title="New chat" className="grid h-8 w-8 place-items-center rounded-lg text-[#9a9aa3] hover:bg-white/[0.06] hover:text-white md:hidden">
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </header>

        {empty ? (
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-8">
            <div className="w-full max-w-[760px]">
              <div className="mb-7 text-center">
                <span className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-white/[0.08] ring-1 ring-white/10">
                  <img src="/assets/mark.png" alt="" className="h-6 w-6 object-contain invert" />
                </span>
                <h1 className="text-[24px] font-semibold tracking-tight text-[#f1f1f4]">Hi, I&apos;m Evelyn.</h1>
                <p className="mt-1.5 text-[13px] text-[#8b8b94]">
                  Your local agent for code, research and computer work.
                </p>
              </div>

              <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                <FolderOpen className="h-3.5 w-3.5 shrink-0 text-[#8b8b94]" />
                <span className="min-w-0 flex-1 truncate font-mono text-[10.5px] text-[#a1a1aa]" title={workspace}>
                  {workspace}
                </span>
                <button onClick={() => setPickerOpen(true)} className="shrink-0 text-[11px] text-white underline underline-offset-2">
                  Change folder
                </button>
              </div>

              {warning && <div className="mb-3">{warning}</div>}

              <Composer
                onSend={onSend}
                busy={busy}
                models={models}
                providers={providers}
                model={model}
                onModelChange={onModelChange}
                onManageModels={openChatSettings}
                onConfigureProvider={openProviderSetup}
                onPickWorkspace={() => setPickerOpen(true)}
              />
            </div>
          </div>
        ) : (
          <>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <MessageList
                messages={messages}
                busy={busy}
                onRegenerate={() => {
                  const lastUser = [...messages].reverse().find((entry) => entry.role === 'user')
                  if (lastUser) onSend(lastUser.text)
                }}
              />
            </div>
            <div className="shrink-0 px-4 pb-4 pt-1">
              <div className="mx-auto w-full max-w-[820px]">
                {warning && <div className="mb-2">{warning}</div>}
                <Composer
                  onSend={onSend}
                  busy={busy}
                  models={models}
                  providers={providers}
                  model={model}
                  onModelChange={onModelChange}
                  onManageModels={openChatSettings}
                  onConfigureProvider={openProviderSetup}
                  onPickWorkspace={() => setPickerOpen(true)}
                />
              </div>
            </div>
          </>
        )}
      </main>

      <NavDrawer
        open={navOpen}
        items={navItems}
        groups={navGroups}
        current="chat"
        threads={threads}
        activeId={activeThread?.id ?? null}
        onNavigate={onNavigate}
        onSelect={onSelect}
        onDelete={onDelete}
        onNew={onNew}
        onClose={() => setNavOpen(false)}
      />

      <WorkspacePicker
        open={pickerOpen}
        current={workspace}
        onSelect={onWorkspaceChange}
        onClose={() => setPickerOpen(false)}
        onSetDefault={onSetDefaultWorkspace}
      />

      <ChatSettingsDialog
        open={settingsOpen}
        onClose={closeChatSettings}
        settings={settings}
        models={models}
        currentModel={model}
        onDefaultModelChange={onModelChange}
        onRefresh={onRefresh}
        initialProviderId={setupProviderId}
      />
    </div>
  )
}
