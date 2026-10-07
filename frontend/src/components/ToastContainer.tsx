import { useUIStore } from '../stores/uiStore'

export default function ToastContainer() {
  const toasts = useUIStore((s) => s.toasts)
  const dismissToast = useUIStore((s) => s.dismissToast)

  if (toasts.length === 0) return null

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 pointer-events-none"
    >
      {toasts.map((toast) => {
        // Spec: success = brass left border, error = signal-cyan left border (NOT red — keep the brand)
        const borderLeftClass =
          toast.variant === 'success'
            ? 'border-l-4 border-l-brass'
            : toast.variant === 'error'
            ? 'border-l-4 border-l-signal-cyan'
            : 'border-l-4 border-l-chalk-line/50'

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto bg-blueprint-ink border border-chalk-line/25 ${borderLeftClass} rounded-sm px-4 py-3 font-mono text-xs text-chalk-line flex items-center justify-between gap-4 min-w-[280px] max-w-sm`}
          >
            <span className="leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="text-chalk-line/40 hover:text-chalk-line text-xs font-mono shrink-0 ml-2"
            >
              ✕
            </button>
          </div>
        )
      })}
    </div>
  )
}
