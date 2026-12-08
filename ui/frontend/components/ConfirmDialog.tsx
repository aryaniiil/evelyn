'use client'

import { AlertTriangle } from 'lucide-react'

interface ConfirmDialogProps {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmDialog({
  open, title, message, confirmLabel = 'Delete', onConfirm, onCancel,
}: ConfirmDialogProps) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/75 p-4" onClick={onCancel}>
      <div
        className="w-full max-w-[420px] rounded-2xl border border-white/10 bg-[#17171a] p-5 shadow-2xl shadow-black/70"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-3 flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-red-500/15 text-red-400">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <h2 className="text-[14px] font-semibold text-white">{title}</h2>
        </div>
        <p className="text-[12.5px] leading-relaxed text-[#a1a1aa]">{message}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            onClick={onCancel}
            className="rounded-lg border border-white/10 px-3 py-2 text-[12px] text-[#d4d4d8] hover:bg-white/[0.06]"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-[12px] font-semibold text-white hover:bg-red-500"
          >
            <AlertTriangle className="h-3.5 w-3.5" /> {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
