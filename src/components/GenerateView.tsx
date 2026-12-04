import { useEffect, useRef, useState } from 'react'
import { useAppStore } from '../stores/appStore'
import {
  generateDocuments,
  downloadAsZip,
  downloadSingle,
  createGenerationId,
} from '../lib/pdfGenerator'
import { Download, Loader2, Settings2 } from 'lucide-react'
import type { ExportConfig } from '../types'

export function GenerateView() {
  const {
    getCurrentProject,
    setExportConfig,
    isGenerating,
    setGenerating,
    generationProgress,
    setProgress,
    addGenerationResult,
    showToast,
    setView,
  } = useAppStore()
  const project = getCurrentProject()
  const abortRef = useRef<AbortController | null>(null)
  const [lastFiles, setLastFiles] = useState<
    { name: string; blob: Blob }[]
  >([])

  useEffect(() => {
    setLastFiles([])
  }, [project?.id])

  useEffect(() => {
    return () => {
      abortRef.current?.abort()
    }
  }, [])

  if (!project) {
    return (
      <div className="p-8 text-center text-slate-500">
        Selecciona un proyecto.
      </div>
    )
  }

  const config = project.exportConfig
  const excludedSet = new Set(project.excludedRecordIds || [])
  const recordsToGenerate = project.data.filter((r) => !excludedSet.has(r.id))

  const updateConfig = (partial: Partial<ExportConfig>) => {
    setExportConfig(partial)
  }

  const handleGenerate = async () => {
    if (project.data.length === 0) {
      showToast('No hay registros para generar', 'error')
      return
    }
    if (!project.templateHtml.trim()) {
      showToast('La plantilla está vacía', 'error')
      return
    }
    if (recordsToGenerate.length === 0) {
      showToast('Todos los registros están excluidos', 'error')
      return
    }

    const controller = new AbortController()
    abortRef.current = controller
    setGenerating(true)
    setProgress({ total: recordsToGenerate.length, done: 0, errors: 0, current: '' })
    setLastFiles([])

    let errorCount = 0

    try {
      const result = await generateDocuments({
        project,
        records: recordsToGenerate,
        signal: controller.signal,
        onProgress: (done, total, current) => {
          setProgress({ done, total, current })
        },
        onError: () => {
          errorCount += 1
          setProgress({ errors: errorCount })
        },
      })

      if (controller.signal.aborted) {
        showToast('Generación cancelada', 'info')
        return
      }

      setLastFiles(result.files)

      const status =
        result.errors.length === 0
          ? 'completed'
          : result.success > 0
            ? 'partial'
            : 'failed'

      addGenerationResult({
        id: createGenerationId(),
        projectId: project.id,
        projectName: project.name,
        createdAt: new Date().toISOString(),
        totalDocuments: recordsToGenerate.length,
        successCount: result.success,
        errorCount: result.errors.length,
        status,
        errors: result.errors.map((e) => ({
          row: e.index,
          message: e.message,
        })),
      })

      const safeProjectName = (project.name || 'documentos').replace(/[<>:"/\\|?*\s]+/g, '_')

      if (result.files.length > 0) {
        if (config.format === 'combined' && result.combinedBlob) {
          downloadSingle(
            result.combinedBlob,
            `${safeProjectName}_combinado.pdf`
          )
          showToast(
            `${result.success} documentos en un PDF combinado`,
            'success'
          )
        } else if (config.format === 'zip' || result.files.length > 1) {
          await downloadAsZip(
            result.files,
            `${safeProjectName}_documentos.zip`
          )
          showToast(
            `${result.success} documentos generados y descargados en ZIP`,
            'success'
          )
        } else {
          downloadSingle(result.files[0].blob, result.files[0].name)
          showToast('Documento generado y descargado', 'success')
        }
      } else {
        showToast('No se generó ningún documento', 'error')
      }
    } catch (e: any) {
      if (e?.name !== 'AbortError') {
        showToast(e?.message || 'Error durante la generación', 'error')
      }
    } finally {
      setGenerating(false)
      abortRef.current = null
    }
  }

  const pct =
    generationProgress.total > 0
      ? Math.round(
          (generationProgress.done / generationProgress.total) * 100
        )
      : 0

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl font-semibold mb-1">Generar documentos</h2>
        <p className="text-sm text-slate-500">
          {project.data.length} registros · Plantilla lista
        </p>
      </div>

      {/* Export config */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Settings2 size={16} className="text-slate-400" />
          Configuración de exportación
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <label className="block text-sm">
            <span className="text-slate-500 text-xs">Formato</span>
            <select
              value={config.format}
              onChange={(e) =>
                updateConfig({
                  format: e.target.value as ExportConfig['format'],
                })
              }
              className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            >
              <option value="zip">ZIP (un PDF por registro)</option>
              <option value="combined">PDF combinado (todas las paginas)</option>
              <option value="individual">Individual (un solo registro)</option>
            </select>
          </label>

          <label className="block text-sm">
            <span className="text-slate-500 text-xs">Patrón de nombre</span>
            <input
              value={config.filenamePattern}
              onChange={(e) =>
                updateConfig({ filenamePattern: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-sm font-mono"
              placeholder="Documento_{{nombre}}"
            />
          </label>

          <label className="block text-sm">
            <span className="text-slate-500 text-xs">Tamaño de página</span>
            <select
              value={config.pageSize}
              onChange={(e) =>
                updateConfig({
                  pageSize: e.target.value as ExportConfig['pageSize'],
                })
              }
              className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            >
              <option value="a4">A4</option>
              <option value="letter">Letter</option>
            </select>
          </label>

          <label className="block text-sm">
            <span className="text-slate-500 text-xs">Orientación</span>
            <select
              value={config.orientation}
              onChange={(e) =>
                updateConfig({
                  orientation: e.target.value as ExportConfig['orientation'],
                })
              }
              className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            >
              <option value="portrait">Vertical</option>
              <option value="landscape">Horizontal</option>
            </select>
          </label>

          <label className="block text-sm">
            <span className="text-slate-500 text-xs">Calidad</span>
            <select
              value={config.quality}
              onChange={(e) =>
                updateConfig({
                  quality: e.target.value as ExportConfig['quality'],
                })
              }
              className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            >
              <option value="standard">Estándar</option>
              <option value="high">Alta</option>
            </select>
          </label>
        </div>
      </div>

      {/* Progress */}
      {isGenerating && (
        <div className="rounded-xl border border-brand-200 dark:border-brand-900 bg-brand-50/50 dark:bg-brand-950/20 p-5 space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2">
              <Loader2 size={16} className="animate-spin" />
              Generando…
            </span>
            <span className="tabular-nums">
              {generationProgress.done} / {generationProgress.total} ({pct}%)
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-brand-600 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          {generationProgress.current && (
            <p className="text-xs text-slate-500 truncate">
              {generationProgress.current}
            </p>
          )}
          <button
            onClick={() => abortRef.current?.abort()}
            className="text-xs text-red-600 hover:underline"
          >
            Cancelar
          </button>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap gap-3">
        <button
          onClick={handleGenerate}
          disabled={isGenerating || recordsToGenerate.length === 0}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 disabled:opacity-50 shadow-sm"
        >
          {isGenerating ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Download size={16} />
          )}
          {isGenerating
            ? 'Generando…'
            : `Generar ${recordsToGenerate.length} documento${recordsToGenerate.length !== 1 ? 's' : ''}`}
        </button>

        {lastFiles.length > 0 && !isGenerating && (
          <button
            onClick={() => {
              if (lastFiles.length === 1 && config.format !== 'zip') {
                downloadSingle(lastFiles[0].blob, lastFiles[0].name)
              } else {
                const safeProjectName = (project.name || 'documentos').replace(/[<>:"/\\|?*\s]+/g, '_')
                downloadAsZip(lastFiles, `${safeProjectName}_documentos.zip`)
              }
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download size={16} />
            {lastFiles.length === 1 && config.format !== 'zip'
              ? 'Volver a descargar PDF'
              : 'Volver a descargar ZIP'}
          </button>
        )}

        <button
          onClick={() => setView('results')}
          className="px-4 py-2.5 rounded-lg text-sm text-slate-500 hover:underline"
        >
          Ver historial
        </button>
      </div>
    </div>
  )
}
