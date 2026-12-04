import { useMemo, useState, useCallback } from 'react'
import { useAppStore } from '../stores/appStore'
import { TEMPLATE_PRESETS } from '../templates/presets'
import { extractFields } from '../lib/mergeEngine'
import { TemplateEditor } from './TemplateEditor'
import { LayoutTemplate, Plus, Code2 } from 'lucide-react'
import clsx from 'clsx'

export function TemplateView() {
  const { getCurrentProject, setTemplateHtml, loadPreset, showToast } =
    useAppStore()
  const project = getCurrentProject()
  const [insertToken, setInsertToken] = useState<string | null>(null)
  const [showHtml, setShowHtml] = useState(false)

  const availableFields = useMemo(() => {
    if (!project) return []
    const fromMapping = Object.values(project.fieldMapping).filter(Boolean)
    const fromCols = project.columns
      .filter((c) => c.selected)
      .map((c) => project.fieldMapping[c.key] || c.key)
    const fromTemplate = extractFields(project.templateHtml)
    return Array.from(
      new Set([...fromMapping, ...fromCols, ...fromTemplate])
    ).sort()
  }, [project])

  const onInsertDone = useCallback(() => setInsertToken(null), [])

  if (!project) {
    return (
      <div className="p-8 text-center text-slate-500">
        Selecciona un proyecto.
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0">
      <div className="w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-y-auto p-4 space-y-6">
        <div>
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
            Plantillas prediseñadas
          </p>
          <div className="space-y-1">
            {TEMPLATE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                onClick={() => {
                  loadPreset(preset.id)
                  showToast(`Plantilla «${preset.name}» cargada`, 'success')
                }}
                className={clsx(
                  'w-full text-left px-3 py-2 rounded-lg text-sm transition-colors',
                  project.selectedTemplateId === preset.id
                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                )}
              >
                <span className="font-medium block truncate">{preset.name}</span>
                <span className="text-[10px] text-slate-400">
                  {preset.category}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
            Insertar campo
          </p>
          {availableFields.length === 0 ? (
            <p className="text-xs text-slate-400">
              Importa datos y mapea columnas para ver campos.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {availableFields.map((f) => (
                <button
                  key={f}
                  onClick={() => {
                    if (showHtml) {
                      setTemplateHtml(
                        project.templateHtml +
                          (project.templateHtml.endsWith('\n') ? '' : ' ') +
                          `{{${f}}}`
                      )
                    } else {
                      setInsertToken(f)
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-xs font-mono text-brand-700 dark:text-brand-300 hover:bg-brand-50 dark:hover:bg-brand-950"
                  title={`Insertar {{${f}}}`}
                >
                  <Plus size={10} />
                  {f}
                </button>
              ))}
            </div>
          )}
        </div>

        {availableFields.length > 0 && (
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
              Codigo QR desde campo
            </p>
            <div className="flex flex-wrap gap-1.5">
              {availableFields.map((f) => (
                <button
                  key={`qr-${f}`}
                  onClick={() => {
                    if (showHtml) {
                      setTemplateHtml(
                        project.templateHtml +
                          (project.templateHtml.endsWith('\n') ? '' : ' ') +
                          `{{qr:${f}}}`
                      )
                    } else {
                      setInsertToken(`qr:${f}`)
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-violet-50 dark:bg-violet-950 text-xs font-mono text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900"
                  title={`Insertar QR de {{${f}}}`}
                >
                  QR:{f}
                </button>
              ))}
            </div>
          </div>
        )}

        {availableFields.length > 0 && (
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
              Codigo de barras
            </p>
            <div className="flex flex-wrap gap-1.5">
              {availableFields.map((f) => (
                <button
                  key={`bc-${f}`}
                  onClick={() => {
                    if (showHtml) {
                      setTemplateHtml(
                        project.templateHtml +
                          (project.templateHtml.endsWith('\n') ? '' : ' ') +
                          `{{barcode:${f}}}`
                      )
                    } else {
                      setInsertToken(`barcode:${f}`)
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-xs font-mono text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  title={`Insertar barcode de {{${f}}}`}
                >
                  BC:{f}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="text-[11px] text-slate-400 space-y-1.5">
          <p className="font-medium text-slate-500">Sintaxis avanzada</p>
          <p>
            <code className="bg-slate-100 dark:bg-slate-800 px-1 rounded">
              {'{{nombre}}'}
            </code>
          </p>
          <p>
            <code className="bg-slate-100 dark:bg-slate-800 px-1 rounded text-[10px]">
              {'{{#if importe > 1000}}…{{/if}}'}
            </code>
          </p>
          <p>
            <code className="bg-slate-100 dark:bg-slate-800 px-1 rounded">
              {'{{nombre | upper}}'}
            </code>
          </p>
          <p>
            <code className="bg-slate-100 dark:bg-slate-800 px-1 rounded text-[10px]">
              {'{{ciudad | default:N/D}}'}
            </code>
          </p>
          <p>
            <code className="bg-slate-100 dark:bg-slate-800 px-1 rounded text-[10px]">
              {'{{qr:expediente}}'}
            </code>
          </p>
          <p>
            <code className="bg-slate-100 dark:bg-slate-800 px-1 rounded text-[10px]">
              {'{{barcode:expediente}}'}
            </code>
          </p>
          <p>
            <code className="bg-slate-100 dark:bg-slate-800 px-1 rounded text-[10px]">
              {'{{importe * 1.21}}'}
            </code>
          </p>
          <p>
            <code className="bg-slate-100 dark:bg-slate-800 px-1 rounded text-[10px]">
              {'{{nombre & " " & apellidos}}'}
            </code>
          </p>
        </div>
      </div>

      <div className="flex-1 flex flex-col min-w-0 p-4 gap-3">
        <div className="flex items-center gap-2 shrink-0">
          <LayoutTemplate size={16} className="text-slate-400" />
          <span className="text-sm font-medium flex-1">Editor de plantilla</span>
          <button
            type="button"
            onClick={() => setShowHtml((v) => !v)}
            className={clsx(
              'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs border transition-colors',
              showHtml
                ? 'border-brand-300 bg-brand-50 text-brand-700 dark:border-brand-700 dark:bg-brand-950 dark:text-brand-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'
            )}
          >
            <Code2 size={14} />
            {showHtml ? 'Vista visual' : 'Código HTML'}
          </button>
        </div>

        {showHtml ? (
          <textarea
            value={project.templateHtml}
            onChange={(e) => setTemplateHtml(e.target.value)}
            className="flex-1 w-full p-4 font-mono text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 resize-none focus:outline-none focus:ring-2 focus:ring-brand-500 leading-relaxed"
            spellCheck={false}
          />
        ) : (
          <div className="flex-1 min-h-0">
            <TemplateEditor
              content={project.templateHtml}
              onChange={setTemplateHtml}
              insertToken={insertToken}
              onInsertDone={onInsertDone}
              availableFields={availableFields}
            />
          </div>
        )}
      </div>
    </div>
  )
}
