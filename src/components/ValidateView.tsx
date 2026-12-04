import { useEffect, useMemo } from 'react'
import { useAppStore } from '../stores/appStore'
import { validateProject, getValidationSummary } from '../lib/validation'
import {
  ShieldCheck,
  AlertTriangle,
  XCircle,
  CheckCircle,
  Ban,
  RotateCcw,
} from 'lucide-react'
import clsx from 'clsx'

export function ValidateView() {
  const {
    getCurrentProject,
    validationIssues,
    setValidationIssues,
    setView,
    toggleExcludedRecord,
    setExcludedRecords,
    clearExcludedRecords,
    showToast,
  } = useAppStore()
  const project = getCurrentProject()

  useEffect(() => {
    if (project) {
      setValidationIssues(validateProject(project))
    }
  }, [
    project?.id,
    project?.data,
    project?.columns,
    project?.templateHtml,
    project?.fieldMapping,
    setValidationIssues,
  ])

  const excluded = useMemo(
    () => new Set(project?.excludedRecordIds || []),
    [project?.excludedRecordIds]
  )

  const summary = useMemo(
    () => getValidationSummary(validationIssues),
    [validationIssues]
  )

  const problemRowIndexes = useMemo(() => {
    const set = new Set<number>()
    validationIssues.forEach((i) => {
      if (i.rowIndex >= 0) set.add(i.rowIndex)
    })
    return set
  }, [validationIssues])

  if (!project) {
    return (
      <div className="p-8 text-center text-slate-500">
        Selecciona un proyecto.
      </div>
    )
  }

  const excludeAllProblematic = () => {
    const ids = Array.from(problemRowIndexes)
      .map((idx) => project.data[idx]?.id)
      .filter(Boolean) as string[]
    setExcludedRecords(
      Array.from(new Set([...(project.excludedRecordIds || []), ...ids]))
    )
    showToast(`${ids.length} registros excluidos de la generacion`, 'info')
  }

  const excludedCount = project.data.filter((r) => excluded.has(r.id)).length
  const includedCount = project.data.length - excludedCount
  const remainingErrorCount = validationIssues.filter((issue) => {
    if (issue.type !== 'error') return false
    if (issue.rowIndex < 0) return true
    const rec = project.data[issue.rowIndex]
    return rec ? !excluded.has(rec.id) : false
  }).length
  const canGenerate = includedCount > 0 && project.templateHtml.trim().length > 0

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl font-semibold mb-1">Validacion previa</h2>
        <p className="text-sm text-slate-500">
          Revisa avisos y errores. Puedes excluir registros problematicos antes
          de generar.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 mb-1">
            <CheckCircle size={16} />
            <span className="text-[10px] font-medium uppercase">Sin incidencias</span>
          </div>
          <p className="text-2xl font-semibold">
            {Math.max(0, project.data.length - summary.affectedRowCount)}
          </p>
        </div>
        <div className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/50 dark:bg-amber-950/20 p-4">
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 mb-1">
            <AlertTriangle size={16} />
            <span className="text-[10px] font-medium uppercase">Avisos</span>
          </div>
          <p className="text-2xl font-semibold">{summary.warningCount}</p>
        </div>
        <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50/50 dark:bg-red-950/20 p-4">
          <div className="flex items-center gap-2 text-red-600 dark:text-red-400 mb-1">
            <XCircle size={16} />
            <span className="text-[10px] font-medium uppercase">Errores</span>
          </div>
          <p className="text-2xl font-semibold">{summary.errorCount}</p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center gap-2 text-slate-500 mb-1">
            <Ban size={16} />
            <span className="text-[10px] font-medium uppercase">Excluidos</span>
          </div>
          <p className="text-2xl font-semibold">
            {excludedCount}
          </p>
        </div>
      </div>

      {validationIssues.length === 0 ? (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/20 p-8 text-center">
          <ShieldCheck className="mx-auto text-emerald-500 mb-3" size={40} />
          <p className="font-medium text-emerald-800 dark:text-emerald-200">
            Todo parece correcto
          </p>
          <p className="text-sm text-emerald-600 dark:text-emerald-400 mt-1">
            Puedes continuar a la generacion de documentos.
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {problemRowIndexes.size > 0 && (
              <button
                onClick={excludeAllProblematic}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs hover:bg-amber-50 dark:hover:bg-amber-950"
              >
                <Ban size={14} />
                Excluir todos los registros con incidencias
              </button>
            )}
            {excludedCount > 0 && (
              <button
                onClick={() => {
                  clearExcludedRecords()
                  showToast('Exclusiones eliminadas', 'info')
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <RotateCcw size={14} />
                Restaurar todos
              </button>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-sm font-medium">
              Detalle de incidencias ({validationIssues.length})
            </div>
            <ul className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {validationIssues.map((issue, i) => {
                const recordId =
                  issue.rowIndex >= 0
                    ? project.data[issue.rowIndex]?.id
                    : null
                const isExcluded = recordId ? excluded.has(recordId) : false
                return (
                  <li
                    key={i}
                    className={clsx(
                      'px-4 py-2.5 text-sm flex gap-3 items-start',
                      issue.type === 'error'
                        ? 'bg-red-50/50 dark:bg-red-950/10'
                        : 'bg-amber-50/30 dark:bg-amber-950/10',
                      isExcluded && 'opacity-50'
                    )}
                  >
                    {issue.type === 'error' ? (
                      <XCircle
                        size={16}
                        className="text-red-500 shrink-0 mt-0.5"
                      />
                    ) : (
                      <AlertTriangle
                        size={16}
                        className="text-amber-500 shrink-0 mt-0.5"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p>{issue.message}</p>
                      {issue.rowIndex >= 0 && (
                        <p className="text-xs text-slate-400 mt-0.5">
                          Fila {issue.rowIndex + 1}
                          {issue.field !== '_duplicate' &&
                            ` · Campo: ${issue.field}`}
                          {isExcluded && ' · Excluido'}
                        </p>
                      )}
                    </div>
                    {recordId && (
                      <button
                        onClick={() => toggleExcludedRecord(recordId)}
                        className={clsx(
                          'text-xs px-2 py-1 rounded-md shrink-0',
                          isExcluded
                            ? 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                            : 'bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200'
                        )}
                      >
                        {isExcluded ? 'Incluir' : 'Excluir'}
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        </>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={() => setView('data')}
          className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          Corregir datos
        </button>
        <button
          onClick={() => {
            if (remainingErrorCount > 0) {
              if (
                !confirm(
                  `Hay ${remainingErrorCount} error(es). ¿Continuar de todos modos?`
                )
              )
                return
            }
            setView('generate')
          }}
          disabled={!canGenerate}
          className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 disabled:opacity-50"
        >
          Continuar a generar ({includedCount} docs)
        </button>
      </div>
    </div>
  )
}
