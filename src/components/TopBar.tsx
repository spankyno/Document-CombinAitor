import { Moon, Sun, Menu } from 'lucide-react'
import { useAppStore } from '../stores/appStore'

const VIEW_TITLES: Record<string, string> = {
  projects: 'Proyectos',
  wizard: 'Asistente de combinación',
  data: 'Datos e importación',
  template: 'Editor de plantilla',
  preview: 'Vista previa',
  validate: 'Validación',
  generate: 'Generar documentos',
  results: 'Historial de generaciones',
  about: 'Acerca de',
  privacy: 'Privacidad',
}

export function TopBar() {
  const {
    currentView,
    darkMode,
    toggleDarkMode,
    getCurrentProject,
    setSidebarOpen,
    sidebarOpen,
  } = useAppStore()
  const project = getCurrentProject()

  return (
    <header className="h-14 shrink-0 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur flex items-center gap-3 px-4">
      <button
        className="lg:hidden p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800"
        onClick={() => setSidebarOpen(!sidebarOpen)}
      >
        <Menu size={18} />
      </button>
      <div className="flex-1 min-w-0">
        <h1 className="text-sm font-semibold truncate">
          {VIEW_TITLES[currentView] || 'Document CombinAitor'}
        </h1>
        {project && currentView !== 'projects' && (
          <p className="text-xs text-slate-500 truncate">{project.name}</p>
        )}
      </div>
      <button
        onClick={toggleDarkMode}
        className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
        title={darkMode ? 'Modo claro' : 'Modo oscuro'}
      >
        {darkMode ? <Sun size={18} /> : <Moon size={18} />}
      </button>
    </header>
  )
}
