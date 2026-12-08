'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  Check, ChevronRight, ExternalLink, Folder, HardDrive, Home, Loader2, Search, Star, X,
} from 'lucide-react'
import {
  browseFolders, listWorkspaces, openInExplorer, type FolderListing, type WorkspaceItem,
} from '@/lib/api'

interface WorkspacePickerProps {
  open: boolean
  current: string
  onSelect: (path: string) => void
  onClose: () => void
  onSetDefault?: (path: string) => void
}

export default function WorkspacePicker({
  open, current, onSelect, onClose, onSetDefault,
}: WorkspacePickerProps) {
  const [path, setPath] = useState<string | null>(null)
  const [input, setInput] = useState(current)
  const [listing, setListing] = useState<FolderListing | null>(null)
  const [workspaces, setWorkspaces] = useState<WorkspaceItem[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [notice, setNotice] = useState<string | null>(null)

  const load = useCallback(async (target?: string | null) => {
    setLoading(true)
    setError(null)
    try {
      const result = await browseFolders(target ?? null)
      setListing(result)
      setPath(result.path)
      setInput(result.path ?? '')
    } catch (err) {
      setError(String(err instanceof Error ? err.message : err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    setQuery('')
    void load(current || null)
    void listWorkspaces().then((body) => setWorkspaces(body.workspaces ?? [])).catch(() => {})
  }, [open, current, load])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const showInExplorer = async () => {
    if (!selected) return
    try {
      await openInExplorer(selected)
      setNotice('Opened in Explorer.')
    } catch (error) {
      setNotice(String(error instanceof Error ? error.message : error))
    }
    setTimeout(() => setNotice(null), 3000)
  }

  const visibleFolders = (listing?.folders ?? []).filter(
    (folder) => !query.trim() || folder.name.toLowerCase().includes(query.trim().toLowerCase()),
  )
  const roots = listing?.roots ?? []
  const selected = path ?? current

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[82vh] w-full max-w-[640px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#151517] shadow-2xl shadow-black/70"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex shrink-0 items-center gap-2 border-b border-white/[0.06] px-4 py-3">
          <Folder className="h-4 w-4 text-[#d4d4d8]" />
          <div className="min-w-0 flex-1">
            <h2 className="text-[13px] font-semibold text-white">Select workspace folder</h2>
            <p className="truncate text-[11px] text-[#73737c]">
              Codex reads and writes files inside the selected folder.
            </p>
          </div>
          <button onClick={onClose} title="Close" className="grid h-7 w-7 place-items-center rounded-lg text-[#8b8b94] hover:bg-white/[0.06] hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="shrink-0 space-y-2 border-b border-white/[0.06] p-3">
          <div className="flex gap-1.5">
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter') void load(input.trim() || null) }}
              placeholder="Paste an absolute folder path"
              className="h-8 min-w-0 flex-1 rounded-lg border border-white/[0.08] bg-[#1d1d21] px-2.5 font-mono text-[11px] text-white outline-none placeholder:text-[#5e5e67] focus:border-white/20"
            />
            <button
              onClick={() => void load(input.trim() || null)}
              className="rounded-lg border border-white/[0.08] px-3 text-[11.5px] text-[#d4d4d8] hover:bg-white/[0.06]"
            >
              Go
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {roots.map((root) => (
              <button
                key={root.path}
                onClick={() => void load(root.path)}
                title={root.path}
                className="flex items-center gap-1.5 rounded-md border border-white/[0.07] px-2 py-1 font-mono text-[10px] text-[#a1a1aa] hover:bg-white/[0.06] hover:text-white"
              >
                <HardDrive className="h-3 w-3" /> {root.name}
              </button>
            ))}
            {workspaces.slice(0, 6).map((workspace) => (
              <button
                key={workspace.path}
                onClick={() => void load(workspace.path)}
                title={workspace.path}
                className="flex items-center gap-1.5 rounded-md border border-white/[0.07] px-2 py-1 text-[10px] text-[#a1a1aa] hover:bg-white/[0.06] hover:text-white"
              >
                {workspace.source === 'shortcut' ? <Home className="h-3 w-3" /> : <Star className="h-3 w-3" />}
                {workspace.name}
              </button>
            ))}
          </div>

          {listing?.parent && (
            <button
              onClick={() => void load(listing.parent)}
              className="flex items-center gap-1.5 text-[11px] text-[#a1a1aa] hover:text-white"
            >
              <ChevronRight className="h-3 w-3 rotate-180" /> Up one level
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 border-b border-white/[0.06] px-3 py-2">
          <Search className="h-3.5 w-3.5 text-[#6f6f78]" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filter folders"
            className="min-w-0 flex-1 bg-transparent text-[12px] text-white outline-none placeholder:text-[#6f6f78]"
          />
          {loading && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#8b8b94]" />}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          {error && (
            <p className="mx-1 mb-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-[11px] text-[#d4d4d8]">{error}</p>
          )}
          {!loading && visibleFolders.length === 0 && (
            <p className="px-2 py-8 text-center text-[12px] text-[#6f6f78]">No subfolders here.</p>
          )}
          {visibleFolders.map((folder) => (
            <button
              key={folder.path}
              onClick={() => void load(folder.path)}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12px] text-[#d4d4d8] hover:bg-white/[0.06] hover:text-white"
            >
              <Folder className="h-3.5 w-3.5 shrink-0 text-[#8b8b94]" />
              <span className="min-w-0 flex-1 truncate">{folder.name}</span>
              <ChevronRight className="h-3 w-3 shrink-0 text-[#5e5e67]" />
            </button>
          ))}
        </div>

        <footer className="flex shrink-0 flex-wrap items-center gap-2 border-t border-white/[0.06] px-4 py-3">
          <span className="min-w-0 flex-1 truncate font-mono text-[10px] text-[#8b8b94]" title={selected}>
            {notice ?? selected ?? 'No folder selected'}
          </span>
          {selected && (
            <button
              onClick={() => void showInExplorer()}
              title="Open folder in Explorer"
              className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] px-2.5 py-1.5 text-[11px] text-[#d4d4d8] hover:bg-white/[0.06]"
            >
              <ExternalLink className="h-3 w-3" /> Open in Explorer
            </button>
          )}
          {onSetDefault && selected && (
            <button
              onClick={() => onSetDefault(selected)}
              className="rounded-lg border border-white/[0.08] px-2.5 py-1.5 text-[11px] text-[#d4d4d8] hover:bg-white/[0.06]"
            >
              Set as default
            </button>
          )}
          <button
            disabled={!selected}
            onClick={() => { onSelect(selected); onClose() }}
            className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-[11.5px] font-semibold text-black hover:bg-white/85 disabled:opacity-40"
          >
            <Check className="h-3.5 w-3.5" /> Use this folder
          </button>
        </footer>
      </div>
    </div>
  )
}
