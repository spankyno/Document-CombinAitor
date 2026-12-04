import { useAppStore } from '../stores/appStore'
import {
  FileSpreadsheet,
  Columns3,
  FileText,
  Eye,
  ShieldCheck,
  Download,
  Check,
  ArrowRight,
} from 'lucide-react'
import clsx from 'clsx'
import type { AppView } from '../types'

const STEPS: {
  key: AppView
  title: string
  description: string
  icon: typeof FileSpreadsheet
}[] = [
  {
    key: 'data',
    title: 'Importar datos',
    description: 'Sube un Excel o CSV',
    icon: FileSpreadsheet,
  },
  {
    key: 'data',
    title: 'Mapear columnas',
    description: 'Relaciona campos',
    icon: Columns3,
  },
  {
    key: 'template',
    title: 'Plantilla',
    description: 'Diseña o elige plantilla',
    icon: FileText,
  },
  {
    key: 'preview',
    title: 'Vista previa',
    description: 'Revisa con datos reales',
    icon: Eye,
  },
  {
    key: 'validate',
    title: 'Validar',
    description: 'Comprueba errores',
    icon: ShieldCheck,
  },
  {
    key: 'generate',
    title: 'Generar',
    description: 'Exporta PDFs o ZIP',
    icon: Download,
  },
]

export function WizardView() {
  const { getCurrentProject, setView, setWizardStep } = useAppStore()
  const project = getCurrentProject()

  if (!project) {
    return (
      <div className="p-8 text-center text-slate-500">
        Selecciona o crea un proyecto para continuar.
      </div>
    )
  }

  const hasData = project.data.length > 0
  const mappedCount = Object.values(project.fieldMapping).filter((v) => v.trim() !== '').length
  const hasMapping = mappedCount > 0
  const hasTemplate = project.templateHtml.trim().length > 0
  const progress = [
    hasData,
    hasData && hasMapping,
    hasTemplate,
    hasData && hasTemplate,
    hasData && hasTemplate, // validate ready when data+template exist
    hasData && hasTemplate,
  ]

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-8">
        <h2 className="text-xl font-semibold mb-1">Asistente de combinación</h2>
        <p className="text-sm text-slate-500">
          Sigue estos pasos para generar documentos personalizados a partir de
          tus datos.
        </p>
      </div>

      <div className="space-y-3">
        {STEPS.map((step, i) => {
          const Icon = step.icon
          const done = progress[i]
          return (
            <button
              key={i}
              onClick={() => {
                setWizardStep(i)
                setView(step.key)
              }}
              className={clsx(
                'w-full flex items-center gap-4 p-4 rounded-xl border text-left transition-all',
                done
                  ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900 dark:bg-emerald-950/30'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-brand-300 dark:hover:border-brand-700'
              )}
            >
              <div
                className={clsx(
                  'w-10 h-10 rounded-full flex items-center justify-center shrink-0',
                  done
                    ? 'bg-emerald-500 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                )}
              >
                {done ? <Check size={18} /> : <Icon size={18} />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm">
                  {i + 1}. {step.title}
                </p>
                <p className="text-xs text-slate-500">{step.description}</p>
              </div>
              <ArrowRight size={16} className="text-slate-400 shrink-0" />
            </button>
          )
        })}
      </div>

      <div className="mt-8 p-4 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <p className="text-xs text-slate-500 mb-1">Resumen del proyecto</p>
        <div className="flex flex-wrap gap-4 text-sm">
          <span>
            <strong>{project.data.length}</strong> registros
          </span>
          <span>
            <strong>
              {project.columns.filter((c) => c.selected).length}
            </strong>{' '}
            columnas
          </span>
          <span>
            <strong>{mappedCount}</strong> campos
            mapeados
          </span>
        </div>
      </div>
    </div>
  )
}
