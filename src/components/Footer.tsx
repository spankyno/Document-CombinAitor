import { useAppStore } from '../stores/appStore'

export function Footer() {
  const { setView } = useAppStore()

  const linkClass =
    'text-slate-500 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-400 transition-colors'

  return (
    <footer className="shrink-0 border-t border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur">
      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <button type="button" onClick={() => setView('about')} className={linkClass}>
              Acerca de
            </button>
            <a
              href="https://aitorsanchez.pages.dev/"
              target="_blank"
              rel="noopener noreferrer"
              className={linkClass}
            >
              Blog
            </a>
            <a
              href="https://aitorhub.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className={linkClass}
            >
              Aitor Hub
            </a>
            <a
              href="https://aitorsanchez.pages.dev/contacto/"
              target="_blank"
              rel="noopener noreferrer"
              className={linkClass}
            >
              Contacto
            </a>
            <button type="button" onClick={() => setView('privacy')} className={linkClass}>
              Privacidad
            </button>
          </div>
          <p className="text-xs text-slate-400 max-w-md sm:text-right">
            Autor: Aitor Sánchez Gutiérrez. © 2026 — Todos los derechos reservados.
          </p>
        </div>
      </div>
    </footer>
  )
}
