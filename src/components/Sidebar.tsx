import {
  FolderOpen,
  FileSpreadsheet,
  FileText,
  Eye,
  ShieldCheck,
  Download,
  History,
  ChevronLeft,
  ChevronRight,
  LayoutTemplate,
  Plus,
  Info,
} from 'lucide-react'
import { useAppStore } from '../stores/appStore'
import type { AppView } from '../types'
import clsx from 'clsx'

const NAV: {
  view: AppView
  icon: typeof FolderOpen
  label: string
  projectRequired?: boolean
}[] = [
  { view: 'projects', icon: FolderOpen, label: 'Proyectos' },
  { view: 'wizard', icon: LayoutTemplate, label: 'Asistente', projectRequired: true },
  { view: 'data', icon: FileSpreadsheet, label: 'Datos', projectRequired: true },
  { view: 'template', icon: FileText, label: 'Plantilla', projectRequired: true },
  { view: 'preview', icon: Eye, label: 'Vista previa', projectRequired: true },
  { view: 'validate', icon: ShieldCheck, label: 'Validar', projectRequired: true },
  { view: 'generate', icon: Download, label: 'Generar', projectRequired: true },
  { view: 'results', icon: History, label: 'Resultados' },
  { view: 'about', icon: Info, label: 'Acerca de' },
]

export function Sidebar() {
  const {
    currentView,
    setView,
    sidebarOpen,
    setSidebarOpen,
    currentProjectId,
    getCurrentProject,
    createProject,
    showToast,
  } = useAppStore()

  const project = getCurrentProject()

  return (
    <aside
      className={clsx(
        'flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-all duration-200 shrink-0',
        sidebarOpen ? 'w-56' : 'w-14'
      )}
    >
      <div className="flex items-center gap-2 h-14 px-3 border-b border-slate-200 dark:border-slate-800">
        {sidebarOpen ? (
          <>
            <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center text-white font-bold text-sm">
              DC
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold truncate">CombinAitor</p>
              <p className="text-[10px] text-slate-500 truncate">Documentos</p>
            </div>
          </>
        ) : (
          <div className="w-8 h-8 mx-auto rounded-lg bg-brand-600 flex items-center justify-center text-white font-bold text-sm">
            DC
          </div>
        )}
      </div>

      <nav className="flex-1 py-3 space-y-0.5 px-2 overflow-y-auto">
        {NAV.map(({ view, icon: Icon, label, projectRequired }) => {
          const disabled = projectRequired && !currentProjectId
          const active = currentView === view
          return (
            <button
              key={view}
              disabled={disabled}
              onClick={() => !disabled && setView(view)}
              className={clsx(
                'w-full flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors',
                active
                  ? 'bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300 font-medium'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800',
                disabled && 'opacity-40 cursor-not-allowed'
              )}
              title={label}
            >
              <Icon size={18} className="shrink-0" />
              {sidebarOpen && <span className="truncate">{label}</span>}
            </button>
          )
        })}
      </nav>

      <div className="p-2 border-t border-slate-200 dark:border-slate-800 space-y-1">
        {sidebarOpen && project && (
          <div className="px-2 py-1.5 mb-1">
            <p className="text-[10px] uppercase tracking-wider text-slate-400">
              Proyecto
            </p>
            <p className="text-xs font-medium truncate">{project.name}</p>
          </div>
        )}
        <button
          onClick={() => {
            const name = prompt('Nombre del nuevo proyecto:', 'Nuevo proyecto')
            if (name?.trim()) {
              createProject(name.trim())
              showToast('Proyecto creado', 'success')
            }
          }}
          className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-brand-600 dark:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-950"
        >
          <Plus size={18} />
          {sidebarOpen && <span>Nuevo proyecto</span>}
        </button>
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          {sidebarOpen ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
          {sidebarOpen && <span>Colapsar</span>}
        </button>
      </div>
    </aside>
  )
}
