import { useEffect, useRef, useState } from 'react'
import { Upload, Plus, Trash2, Search } from 'lucide-react'
import { useAppStore } from '../stores/appStore'
import { importFile, getExcelSheets } from '../lib/dataImport'
import clsx from 'clsx'

export function DataView() {
  const {
    getCurrentProject,
    setData,
    toggleColumnSelected,
    updateRecord,
    addRecord,
    deleteRecords,
    setFieldMapping,
    showToast,
  } = useAppStore()
  const project = getCurrentProject()
  const fileRef = useRef<HTMLInputElement>(null)
  const [search, setSearch] = useState('')
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [sheets, setSheets] = useState<string[]>([])
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setSelectedIds((prev) => {
      if (!project || prev.size === 0) return prev.size === 0 ? prev : new Set()
      const validIds = new Set(project.data.map((r) => r.id))
      const next = new Set(Array.from(prev).filter((id) => validIds.has(id)))
      return next.size === prev.size ? prev : next
    })
  }, [project?.id, project?.data])

  if (!project) {
    return <div className="p-8 text-center text-slate-500">Selecciona un proyecto.</div>
  }

  const handleFile = async (file: File) => {
    setLoading(true)
    try {
      if (file.name.toLowerCase().match(/\.xlsx?$/)) {
        const sheetList = await getExcelSheets(file)
        if (sheetList.length > 1) {
          setPendingFile(file)
          setSheets(sheetList)
          setLoading(false)
          return
        }
      }
      const result = await importFile(file)
      setData(result.data, result.columns)
      showToast(`${result.data.length} registros importados`, 'success')
    } catch (e: any) {
      showToast(e.message || 'Error al importar', 'error')
    } finally {
      setLoading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const handleSheetSelect = async (sheet: string) => {
    if (!pendingFile) return
    setLoading(true)
    try {
      const result = await importFile(pendingFile, sheet)
      setData(result.data, result.columns)
      showToast(`${result.data.length} registros de "${sheet}"`, 'success')
    } catch (e: any) {
      showToast(e.message || 'Error', 'error')
    } finally {
      setLoading(false)
      setPendingFile(null)
      setSheets([])
    }
  }

  const filtered = project.data.filter((r) => {
    if (!search) return true
    const q = search.toLowerCase()
    return Object.values(r).some((v) => String(v).toLowerCase().includes(q))
  })

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const updateMapping = (colKey: string, fieldName: string) => {
    setFieldMapping({ ...project.fieldMapping, [colKey]: fieldName })
  }

  const visibleColumns = project.columns.filter((c) => c.selected)

  return (
    <div className="flex flex-col h-full">
      <div className="flex flex-wrap items-center gap-3 p-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <input
          ref={fileRef}
          type="file"
          accept=".xlsx,.xls,.csv,.tsv,.txt"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
        />
        <button
          onClick={() => fileRef.current?.click()}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 disabled:opacity-50"
        >
          <Upload size={16} />
          {loading ? 'Importando…' : 'Importar Excel / CSV'}
        </button>
        <button
          onClick={addRecord}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <Plus size={16} />
          Añadir fila
        </button>
        {selectedIds.size > 0 && (
          <button
            onClick={() => {
              deleteRecords(Array.from(selectedIds))
              setSelectedIds(new Set())
              showToast('Registros eliminados', 'info')
            }}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-red-200 text-red-600 text-sm hover:bg-red-50"
          >
            <Trash2 size={16} />
            Eliminar ({selectedIds.size})
          </button>
        )}
        <div className="flex-1" />
        <div className="relative">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar…"
            className="pl-8 pr-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent w-48 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <span className="text-xs text-slate-500">{project.data.length} registros</span>
      </div>

      {sheets.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white dark:bg-slate-900 rounded-xl p-6 shadow-xl max-w-sm w-full mx-4">
            <h3 className="font-semibold mb-3">Seleccionar hoja</h3>
            <div className="space-y-2">
              {sheets.map((s) => (
                <button
                  key={s}
                  onClick={() => handleSheetSelect(s)}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-sm"
                >
                  {s}
                </button>
              ))}
            </div>
            <button
              onClick={() => {
                setSheets([])
                setPendingFile(null)
              }}
              className="mt-4 text-sm text-slate-500 hover:underline"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {project.columns.length > 0 && (
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 overflow-x-auto">
          <p className="text-xs font-medium text-slate-500 mb-2">
            Mapeo de columnas → campos de plantilla (&#123;&#123;campo&#125;&#125;)
          </p>
          <div className="flex gap-3 flex-wrap">
            {project.columns.map((col) => (
              <div key={col.key} className="flex items-center gap-2 text-sm">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={col.selected}
                    onChange={() => toggleColumnSelected(col.key)}
                    className="rounded border-slate-300"
                  />
                  <span className="font-medium">{col.label}</span>
                  <span className="text-[10px] text-slate-400 uppercase">{col.type}</span>
                </label>
                <span className="text-slate-400">→</span>
                <input
                  value={project.fieldMapping[col.key] || ''}
                  onChange={(e) =>
                    updateMapping(col.key, e.target.value.replace(/\s+/g, '_').toLowerCase())
                  }
                  placeholder="campo"
                  className="w-28 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex-1 overflow-auto">
        {project.data.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-slate-400">
            <Upload size={40} className="mb-3 opacity-50" />
            <p className="text-sm">Importa un archivo Excel o CSV para comenzar</p>
          </div>
        ) : (
          <table className="w-full text-sm border-collapse">
            <thead className="sticky top-0 bg-slate-100 dark:bg-slate-900 z-10">
              <tr>
                <th className="w-10 p-2 border-b border-slate-200 dark:border-slate-800">
                  <input
                    type="checkbox"
                    checked={filtered.length > 0 && filtered.every((r) => selectedIds.has(r.id))}
                    onChange={() => {
                      const allSelected =
                        filtered.length > 0 && filtered.every((r) => selectedIds.has(r.id))
                      setSelectedIds((prev) => {
                        const next = new Set(prev)
                        if (allSelected) {
                          filtered.forEach((r) => next.delete(r.id))
                        } else {
                          filtered.forEach((r) => next.add(r.id))
                        }
                        return next
                      })
                    }}
                  />
                </th>
                <th className="p-2 text-left text-xs font-medium text-slate-500 border-b border-slate-200 dark:border-slate-800 w-12">
                  #
                </th>
                {visibleColumns.map((c) => (
                  <th
                    key={c.key}
                    className="p-2 text-left text-xs font-medium text-slate-500 border-b border-slate-200 dark:border-slate-800 whitespace-nowrap"
                  >
                    {c.label}
                    {project.fieldMapping[c.key] && (
                      <span className="ml-1 font-mono text-brand-600 dark:text-brand-400">
                        {`{{${project.fieldMapping[c.key]}}}`}
                      </span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((record, idx) => (
                <tr
                  key={record.id}
                  className={clsx(
                    'hover:bg-slate-50 dark:hover:bg-slate-900/50',
                    selectedIds.has(record.id) && 'bg-brand-50/50 dark:bg-brand-950/20'
                  )}
                >
                  <td className="p-2 border-b border-slate-100 dark:border-slate-800/50">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(record.id)}
                      onChange={() => toggleSelect(record.id)}
                    />
                  </td>
                  <td className="p-2 border-b border-slate-100 dark:border-slate-800/50 text-slate-400 text-xs">
                    {idx + 1}
                  </td>
                  {visibleColumns.map((c) => (
                    <td key={c.key} className="p-1 border-b border-slate-100 dark:border-slate-800/50">
                      <input
                        value={String(record[c.key] ?? '')}
                        onChange={(e) => updateRecord(record.id, { [c.key]: e.target.value })}
                        className="w-full px-2 py-1 text-sm bg-transparent rounded focus:outline-none focus:ring-1 focus:ring-brand-500 min-w-[80px]"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
