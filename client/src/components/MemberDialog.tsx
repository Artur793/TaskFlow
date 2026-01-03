import { useEffect } from "react"
import { createPortal } from "react-dom"
import type { ReactNode } from 'react';

interface ModalProps {
  open: boolean
  onClose: () => void
  title?: string
  children: ReactNode
}

export function Modal({ open, onClose, title, children }: ModalProps) {
  // Close on ESC
  useEffect(() => {
    if (!open) return

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }

    document.addEventListener("keydown", handleKey)
    return () => document.removeEventListener("keydown", handleKey)
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={() => onClose()}
      />

      {/* Modal */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className="
          relative z-10
          w-full max-w-md
          rounded-lg bg-white
          p-6 shadow-lg
        "
        onClick={(e) => e.stopPropagation()}
      >
        {title && (
          <h2
            id="modal-title"
            className="mb-4 text-lg font-semibold"
          >
            {title}
          </h2>
        )}

        <div className="space-y-2">
          {children}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={ () => onClose() }
            className="
              rounded-md bg-gray-200 px-4 py-2
              hover:bg-gray-300
            "
          >
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}