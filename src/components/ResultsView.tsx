import { useAppStore } from '../stores/appStore'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { History, CheckCircle, AlertTriangle, XCircle } from 'lucide-react'
import clsx from 'clsx'

function formatSafeDateTime(iso: string): string {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return '—'
  return format(d, "d MMM yyyy · HH:mm", { locale: es })
}

export function ResultsView() {
  const { generationResults } = useAppStore()

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-8">
        <h2 className="text-xl font-semibold mb-1">Historial de generaciones</h2>
        <p className="text-sm text-slate-500">
          Resumen de las últimas generaciones realizadas en esta sesión
          (los archivos PDF no se almacenan de forma permanente).
        </p>
      </div>

      {generationResults.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-16 text-center">
          <History
            className="mx-auto text-slate-300 dark:text-slate-600 mb-4"
            size={48}
          />
          <h3 className="text-lg font-medium mb-2">Sin generaciones aún</h3>
          <p className="text-sm text-slate-500">
            Cuando generes documentos, el resumen aparecerá aquí.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {generationResults.map((r) => (
            <div
              key={r.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center gap-4"
            >
              <div
                className={clsx(
                  'w-10 h-10 rounded-full flex items-center justify-center shrink-0',
                  r.status === 'completed' &&
                    'bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400',
                  r.status === 'partial' &&
                    'bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-400',
                  r.status === 'failed' &&
                    'bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-400'
                )}
              >
                {r.status === 'completed' && <CheckCircle size={20} />}
                {r.status === 'partial' && <AlertTriangle size={20} />}
                {r.status === 'failed' && <XCircle size={20} />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{r.projectName}</p>
                <p className="text-xs text-slate-500">
                  {formatSafeDateTime(r.createdAt)}
                </p>
              </div>
              <div className="text-sm text-right">
                <p>
                  <strong>{r.successCount}</strong> / {r.totalDocuments} OK
                </p>
                {r.errorCount > 0 && (
                  <p className="text-xs text-red-500">
                    {r.errorCount} error{r.errorCount !== 1 ? 'es' : ''}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
