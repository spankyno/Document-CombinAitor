import { Plus, Copy, Trash2, FolderOpen, FileSpreadsheet, Clock } from 'lucide-react'
import { useAppStore } from '../stores/appStore'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

function formatSafeDate(iso: string): string {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return '—'
  return format(d, 'd MMM yyyy', { locale: es })
}

export function ProjectsView() {
  const {
    projects,
    createProject,
    deleteProject,
    duplicateProject,
    setCurrentProject,
    setView,
    showToast,
  } = useAppStore()

  const handleCreate = () => {
    const name = prompt(
      'Nombre del proyecto:',
      `Proyecto ${projects.length + 1}`
    )
    if (name?.trim()) {
      createProject(name.trim())
      showToast('Proyecto creado', 'success')
    }
  }

  const openProject = (id: string) => {
    setCurrentProject(id)
    setView('wizard')
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Proyectos</h2>
          <p className="text-sm text-slate-500 mt-1">
            Gestiona tus combinaciones de correspondencia. Todo se guarda
            localmente en tu navegador.
          </p>
        </div>
        <button
          onClick={handleCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 shadow-sm"
        >
          <Plus size={16} />
          Nuevo proyecto
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-16 text-center">
          <FolderOpen
            className="mx-auto text-slate-300 dark:text-slate-600 mb-4"
            size={48}
          />
          <h3 className="text-lg font-medium mb-2">No hay proyectos</h3>
          <p className="text-sm text-slate-500 mb-6 max-w-md mx-auto">
            Crea un proyecto, importa un Excel o CSV, diseña o elige una
            plantilla y genera documentos PDF personalizados.
          </p>
          <button
            onClick={handleCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700"
          >
            <Plus size={16} />
            Crear primer proyecto
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <div
              key={p.id}
              className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-panel hover:border-brand-300 dark:hover:border-brand-700 transition-colors cursor-pointer"
              onClick={() => openProject(p.id)}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 rounded-lg bg-brand-50 dark:bg-brand-950 flex items-center justify-center text-brand-600 dark:text-brand-400">
                  <FileSpreadsheet size={20} />
                </div>
                <div
                  className="flex gap-1 sm:opacity-0 sm:group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={() => {
                      duplicateProject(p.id)
                      showToast('Proyecto duplicado', 'success')
                    }}
                    className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
                    title="Duplicar"
                  >
                    <Copy size={14} />
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`¿Eliminar el proyecto "${p.name}"?`)) {
                        deleteProject(p.id)
                        showToast('Proyecto eliminado', 'info')
                      }
                    }}
                    className="p-1.5 rounded-md hover:bg-red-50 dark:hover:bg-red-950 text-slate-500 hover:text-red-600"
                    title="Eliminar"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <h3 className="font-semibold truncate mb-1">{p.name}</h3>
              {p.description && (
                <p className="text-xs text-slate-500 line-clamp-2 mb-3">
                  {p.description}
                </p>
              )}
              <div className="flex items-center gap-3 text-xs text-slate-400">
                <span className="flex items-center gap-1">
                  <Clock size={12} />
                  {formatSafeDate(p.updatedAt)}
                </span>
                <span>{p.data.length} registros</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
