import { useAppStore } from '../stores/appStore'
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react'
import clsx from 'clsx'

export function Toast() {
  const { toast, clearToast } = useAppStore()
  if (!toast) return null

  const Icon =
    toast.type === 'success'
      ? CheckCircle
      : toast.type === 'error'
        ? AlertCircle
        : Info
  const colors = {
    success:
      'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950 dark:border-emerald-800 dark:text-emerald-200',
    error:
      'bg-red-50 border-red-200 text-red-800 dark:bg-red-950 dark:border-red-800 dark:text-red-200',
    info: 'bg-sky-50 border-sky-200 text-sky-800 dark:bg-sky-950 dark:border-sky-800 dark:text-sky-200',
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 animate-fade-in">
      <div
        className={clsx(
          'flex items-center gap-3 px-4 py-3 rounded-xl border shadow-soft max-w-sm',
          colors[toast.type]
        )}
      >
        <Icon size={18} className="shrink-0" />
        <p className="text-sm flex-1">{toast.message}</p>
        <button
          onClick={clearToast}
          className="p-0.5 opacity-60 hover:opacity-100"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  )
}
