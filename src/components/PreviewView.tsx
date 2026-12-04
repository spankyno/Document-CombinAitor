import { useMemo, useState, useEffect } from 'react'
import { useAppStore } from '../stores/appStore'
import { mergeTemplate } from '../lib/mergeEngine'
import { ChevronLeft, ChevronRight, Search } from 'lucide-react'

export function PreviewView() {
  const {
    getCurrentProject,
    previewRecordIndex,
    setPreviewRecordIndex,
  } = useAppStore()
  const project = getCurrentProject()
  const [search, setSearch] = useState('')
  const [mergedHtml, setMergedHtml] = useState('')
  const [loading, setLoading] = useState(false)

  const filteredIndexes = useMemo(() => {
    if (!project) return []
    if (!search.trim()) return project.data.map((_, i) => i)
    const q = search.toLowerCase()
    return project.data
      .map((r, i) => ({ r, i }))
      .filter(({ r }) =>
        Object.values(r).some((v) => String(v).toLowerCase().includes(q))
      )
      .map(({ i }) => i)
  }, [project, search])

  const safeIndex = project
    ? Math.min(previewRecordIndex, Math.max(0, project.data.length - 1))
    : 0

  useEffect(() => {
    if (!project || project.data.length === 0) {
      setMergedHtml('')
      return
    }
    let cancelled = false
    setLoading(true)
    const record = project.data[safeIndex]
    mergeTemplate(project.templateHtml, record, project.fieldMapping)
      .then((html) => {
        if (!cancelled) {
          setMergedHtml(html)
          setLoading(false)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMergedHtml('<p style="color:red">Error al renderizar vista previa</p>')
          setLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [
    project?.templateHtml,
    project?.fieldMapping,
    project?.data,
    safeIndex,
  ])

  if (!project) {
    return (
      <div className="p-8 text-center text-slate-500">
        Selecciona un proyecto.
      </div>
    )
  }

  if (project.data.length === 0) {
    return (
      <div className="p-8 text-center text-slate-500">
        Importa datos primero para previsualizar.
      </div>
    )
  }

  const goPrev = () => {
    const pos = filteredIndexes.indexOf(safeIndex)
    if (pos > 0) setPreviewRecordIndex(filteredIndexes[pos - 1])
    else if (safeIndex > 0) setPreviewRecordIndex(safeIndex - 1)
  }

  const goNext = () => {
    const pos = filteredIndexes.indexOf(safeIndex)
    if (pos >= 0 && pos < filteredIndexes.length - 1) {
      setPreviewRecordIndex(filteredIndexes[pos + 1])
    } else if (safeIndex < project.data.length - 1) {
      setPreviewRecordIndex(safeIndex + 1)
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex flex-wrap items-center gap-3 p-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <button
          onClick={goPrev}
          disabled={safeIndex <= 0}
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <ChevronLeft size={16} />
        </button>
        <span className="text-sm tabular-nums">
          Registro <strong>{safeIndex + 1}</strong> de{' '}
          <strong>{project.data.length}</strong>
        </span>
        <button
          onClick={goNext}
          disabled={safeIndex >= project.data.length - 1}
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <ChevronRight size={16} />
        </button>
        {loading && (
          <span className="text-xs text-slate-400">Actualizando…</span>
        )}
        <div className="relative ml-auto">
          <Search
            size={14}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar registro…"
            className="pl-8 pr-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent w-48 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      </div>

      <div className="flex-1 overflow-auto p-6 bg-slate-200/60 dark:bg-slate-900/80">
        <div
          className="a4-page"
          dangerouslySetInnerHTML={{ __html: mergedHtml }}
        />
      </div>
    </div>
  )
}
