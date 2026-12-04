import { useMemo, useState, useEffect } from 'react'
import { useAppStore } from '../stores/appStore'
import { escapeHtml, mergeTemplate } from '../lib/mergeEngine'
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
        Object.entries(r).some(([k, v]) => k !== 'id' && String(v ?? '').toLowerCase().includes(q))
      )
      .map(({ i }) => i)
  }, [project, search])

  const safeIndex = useMemo(() => {
    if (!project || project.data.length === 0) return 0
    const clamped = Math.min(Math.max(0, previewRecordIndex), project.data.length - 1)
    if (filteredIndexes.length > 0 && !filteredIndexes.includes(clamped)) {
      return filteredIndexes[0]
    }
    return clamped
  }, [project, previewRecordIndex, filteredIndexes])

  // Stable keys so effect re-runs when template/data/mapping change
  const templateKey = project?.templateHtml ?? ''
  const mappingKey = JSON.stringify(project?.fieldMapping ?? {})
  const dataKey = project?.data?.[safeIndex]?.id ?? safeIndex
  const recordSnapshot = project?.data?.[safeIndex]

  useEffect(() => {
    if (!project || !recordSnapshot || (search.trim() && filteredIndexes.length === 0)) {
      setMergedHtml('')
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    mergeTemplate(templateKey, recordSnapshot, project.fieldMapping || {})
      .then((html) => {
        if (!cancelled) {
          setMergedHtml(html)
          setLoading(false)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setMergedHtml(
            `<p style="color:red">Error al renderizar vista previa: ${
              escapeHtml(String(err?.message || err))
            }</p>`
          )
          setLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [templateKey, mappingKey, dataKey, recordSnapshot, project, search, filteredIndexes.length])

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

  const filteredPos = filteredIndexes.indexOf(safeIndex)
  const hasMatches = filteredIndexes.length > 0
  const canGoPrev = hasMatches && filteredPos > 0
  const canGoNext = hasMatches && filteredPos >= 0 && filteredPos < filteredIndexes.length - 1

  const goPrev = () => {
    if (canGoPrev) setPreviewRecordIndex(filteredIndexes[filteredPos - 1])
  }

  const goNext = () => {
    if (canGoNext) setPreviewRecordIndex(filteredIndexes[filteredPos + 1])
  }

  const { pageSize, orientation } = project.exportConfig
  const pageDimensions =
    pageSize === 'letter'
      ? orientation === 'landscape'
        ? { width: '279.4mm', minHeight: '215.9mm' }
        : { width: '215.9mm', minHeight: '279.4mm' }
      : orientation === 'landscape'
        ? { width: '297mm', minHeight: '210mm' }
        : { width: '210mm', minHeight: '297mm' }

  return (
    <div className="flex flex-col h-full">
      <div className="flex flex-wrap items-center gap-3 p-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <button
          onClick={goPrev}
          disabled={!canGoPrev}
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <ChevronLeft size={16} />
        </button>
        <span className="text-sm tabular-nums">
          {search.trim() ? (
            hasMatches ? (
              <>
                Registro <strong>{safeIndex + 1}</strong> ({filteredPos + 1} de{' '}
                <strong>{filteredIndexes.length}</strong> coincidencias)
              </>
            ) : (
              'Sin coincidencias'
            )
          ) : (
            <>
              Registro <strong>{safeIndex + 1}</strong> de{' '}
              <strong>{project.data.length}</strong>
            </>
          )}
        </span>
        <button
          onClick={goNext}
          disabled={!canGoNext}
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
        {!hasMatches ? (
          <div className="p-8 text-center text-slate-500">
            No hay registros que coincidan con «{search}».
          </div>
        ) : (
          <div
            className="a4-page"
            style={pageDimensions}
            dangerouslySetInnerHTML={{ __html: mergedHtml }}
          />
        )}
      </div>
    </div>
  )
}
