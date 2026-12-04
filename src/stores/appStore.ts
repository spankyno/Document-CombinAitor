import { create } from 'zustand'
import { persist, createJSONStorage, type StateStorage } from 'zustand/middleware'
import { v4 as uuidv4 } from 'uuid'
import type { Project, DataRecord, ColumnDef, ExportConfig, GenerationResult, AppView, ValidationIssue } from '../types'
import { TEMPLATE_PRESETS } from '../templates/presets'

let toastTimer: ReturnType<typeof setTimeout> | null = null

const safeStorage: StateStorage = {
  getItem: (name) => {
    try {
      return localStorage.getItem(name)
    } catch {
      return null
    }
  },
  setItem: (name, value) => {
    try {
      localStorage.setItem(name, value)
    } catch {
      // Ignore QuotaExceededError so in-memory edits continue working
    }
  },
  removeItem: (name) => {
    try {
      localStorage.removeItem(name)
    } catch {
      // ignore
    }
  },
}

interface AppState {
  darkMode: boolean
  toggleDarkMode: () => void
  currentView: AppView
  setView: (view: AppView) => void
  wizardStep: number
  setWizardStep: (step: number) => void
  projects: Project[]
  currentProjectId: string | null
  createProject: (name: string, description?: string) => string
  updateProject: (id: string, updates: Partial<Project>) => void
  deleteProject: (id: string) => void
  duplicateProject: (id: string) => string
  setCurrentProject: (id: string | null) => void
  getCurrentProject: () => Project | null
  setData: (data: DataRecord[], columns: ColumnDef[]) => void
  toggleColumnSelected: (colKey: string) => void
  updateRecord: (recordId: string, updates: Partial<DataRecord>) => void
  addRecord: () => void
  deleteRecords: (ids: string[]) => void
  setFieldMapping: (mapping: Record<string, string>) => void
  setTemplateHtml: (html: string) => void
  loadPreset: (presetId: string) => void
  setExportConfig: (config: Partial<ExportConfig>) => void
  validationIssues: ValidationIssue[]
  setValidationIssues: (issues: ValidationIssue[]) => void
  generationResults: GenerationResult[]
  addGenerationResult: (result: GenerationResult) => void
  isGenerating: boolean
  generationProgress: { total: number; done: number; errors: number; current: string }
  setGenerating: (v: boolean) => void
  setProgress: (p: Partial<AppState['generationProgress']>) => void
  sidebarOpen: boolean
  setSidebarOpen: (v: boolean) => void
  toast: { message: string; type: 'success' | 'error' | 'info' } | null
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void
  clearToast: () => void
  previewRecordIndex: number
  setPreviewRecordIndex: (i: number) => void
  setExcludedRecords: (ids: string[]) => void
  toggleExcludedRecord: (id: string) => void
  clearExcludedRecords: () => void
}

const defaultExportConfig: ExportConfig = {
  format: 'zip',
  filenamePattern: 'Documento_{{nombre}}_{{expediente}}',
  pageSize: 'a4',
  orientation: 'portrait',
  quality: 'standard',
  includeMetadata: true,
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      darkMode: false,
      toggleDarkMode: () => {
        const next = !get().darkMode
        set({ darkMode: next })
        document.documentElement.classList.toggle('dark', next)
      },
      currentView: 'projects',
      setView: (view) => set({ currentView: view }),
      wizardStep: 0,
      setWizardStep: (step) => set({ wizardStep: step }),
      projects: [],
      currentProjectId: null,
      createProject: (name, description = '') => {
        const id = uuidv4()
        const now = new Date().toISOString()
        const project: Project = {
          id, name, description, createdAt: now, updatedAt: now,
          templateHtml: TEMPLATE_PRESETS[0]?.html || '<p>Escribe tu plantilla aquí. Usa {{nombre}} para campos.</p>',
          data: [], columns: [], fieldMapping: {}, exportConfig: { ...defaultExportConfig },
          excludedRecordIds: [],
        }
        set((s) => ({ projects: [project, ...s.projects], currentProjectId: id, currentView: 'wizard', wizardStep: 0 }))
        return id
      },
      updateProject: (id, updates) => {
        set((s) => ({
          projects: s.projects.map((p) => p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p),
        }))
      },
      deleteProject: (id) => {
        set((s) => ({
          projects: s.projects.filter((p) => p.id !== id),
          currentProjectId: s.currentProjectId === id ? null : s.currentProjectId,
        }))
      },
      duplicateProject: (id) => {
        const original = get().projects.find((p) => p.id === id)
        if (!original) return ''
        const newId = uuidv4()
        const now = new Date().toISOString()
        const copy: Project = {
          ...original,
          id: newId,
          name: `${original.name} (copia)`,
          createdAt: now,
          updatedAt: now,
          data: original.data.map((r) => ({ ...r })),
          columns: original.columns.map((c) => ({ ...c })),
          fieldMapping: { ...original.fieldMapping },
          exportConfig: { ...original.exportConfig },
          excludedRecordIds: [...(original.excludedRecordIds || [])],
        }
        set((s) => ({ projects: [copy, ...s.projects] }))
        return newId
      },
      setCurrentProject: (id) => set({ currentProjectId: id, previewRecordIndex: 0 }),
      getCurrentProject: () => {
        const { projects, currentProjectId } = get()
        return projects.find((p) => p.id === currentProjectId) || null
      },
      setData: (data, columns) => {
        const project = get().getCurrentProject()
        if (!project) return
        const validColKeys = new Set(columns.map((c) => c.key))
        const mapping: Record<string, string> = {}
        Object.entries(project.fieldMapping).forEach(([k, v]) => {
          if (validColKeys.has(k)) mapping[k] = v
        })
        const synonyms: Record<string, string> = {
          'nombre completo': 'nombre',
          'nombre_completo': 'nombre',
          'apellidos': 'apellidos',
          'apellido': 'apellidos',
          'email': 'email',
          'correo': 'email',
          'e-mail': 'email',
          'direccion': 'direccion',
          'dirección': 'direccion',
          'dir': 'direccion',
          'codigo postal': 'codigo_postal',
          'código postal': 'codigo_postal',
          'cp': 'codigo_postal',
          'c.p.': 'codigo_postal',
          'ciudad': 'ciudad',
          'poblacion': 'ciudad',
          'población': 'ciudad',
          'localidad': 'ciudad',
          'provincia': 'provincia',
          'telefono': 'telefono',
          'teléfono': 'telefono',
          'tel': 'telefono',
          'dni': 'dni',
          'nif': 'dni',
          'nie': 'dni',
          'expediente': 'expediente',
          'n expediente': 'expediente',
          'nº expediente': 'expediente',
          'n.º expediente': 'expediente',
          'num expediente': 'expediente',
          'fecha': 'fecha',
          'importe': 'importe',
          'total': 'total',
          'cantidad': 'importe',
        }
        columns.forEach((col) => {
          if (!(col.key in mapping)) {
            const keyLower = col.key.toLowerCase().trim()
            const suggested =
              synonyms[keyLower] ||
              col.key
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/\s+/g, '_')
                .replace(/[^a-z0-9_]/g, '')
            mapping[col.key] = suggested
          }
        })
        const validRecordIds = new Set(data.map((r) => r.id))
        const filteredExcluded = (project.excludedRecordIds || []).filter((id) =>
          validRecordIds.has(id)
        )
        const dataReplaced = data !== project.data
        get().updateProject(project.id, {
          data,
          columns,
          fieldMapping: mapping,
          excludedRecordIds: filteredExcluded,
        })
        if (dataReplaced) set({ previewRecordIndex: 0 })
      },
      toggleColumnSelected: (colKey) => {
        const project = get().getCurrentProject()
        if (!project) return
        const columns = project.columns.map((c) =>
          c.key === colKey ? { ...c, selected: !c.selected } : c
        )
        get().updateProject(project.id, { columns })
      },
      updateRecord: (recordId, updates) => {
        const project = get().getCurrentProject()
        if (!project) return
        get().updateProject(project.id, {
          data: project.data.map((r) =>
            r.id === recordId ? ({ ...r, ...updates } as DataRecord) : r
          ),
        })
      },
      addRecord: () => {
        const project = get().getCurrentProject()
        if (!project) return
        const newRecord: DataRecord = { id: uuidv4() }
        project.columns.forEach((c) => { newRecord[c.key] = '' })
        get().updateProject(project.id, { data: [...project.data, newRecord] })
      },
      deleteRecords: (ids) => {
        const project = get().getCurrentProject()
        if (!project) return
        const idSet = new Set(ids)
        get().updateProject(project.id, {
          data: project.data.filter((r) => !idSet.has(r.id)),
          excludedRecordIds: (project.excludedRecordIds || []).filter((id) => !idSet.has(id)),
        })
      },
      setFieldMapping: (mapping) => {
        const project = get().getCurrentProject()
        if (!project) return
        get().updateProject(project.id, { fieldMapping: mapping })
      },
      setTemplateHtml: (html) => {
        const project = get().getCurrentProject()
        if (!project) return
        get().updateProject(project.id, { templateHtml: html })
      },
      loadPreset: (presetId) => {
        const preset = TEMPLATE_PRESETS.find((t) => t.id === presetId)
        const project = get().getCurrentProject()
        if (!preset || !project) return
        get().updateProject(project.id, { templateHtml: preset.html, selectedTemplateId: presetId })
      },
      setExportConfig: (config) => {
        const project = get().getCurrentProject()
        if (!project) return
        get().updateProject(project.id, { exportConfig: { ...project.exportConfig, ...config } })
      },
      validationIssues: [],
      setValidationIssues: (issues) => set({ validationIssues: issues }),
      generationResults: [],
      addGenerationResult: (result) => set((s) => ({ generationResults: [result, ...s.generationResults].slice(0, 50) })),
      isGenerating: false,
      generationProgress: { total: 0, done: 0, errors: 0, current: '' },
      setGenerating: (v) => set({ isGenerating: v }),
      setProgress: (p) => set((s) => ({ generationProgress: { ...s.generationProgress, ...p } })),
      sidebarOpen: true,
      setSidebarOpen: (v) => set({ sidebarOpen: v }),
      toast: null,
      showToast: (message, type = 'info') => {
        if (toastTimer) clearTimeout(toastTimer)
        set({ toast: { message, type } })
        toastTimer = setTimeout(() => {
          toastTimer = null
          set({ toast: null })
        }, 4000)
      },
      clearToast: () => {
        if (toastTimer) {
          clearTimeout(toastTimer)
          toastTimer = null
        }
        set({ toast: null })
      },
      previewRecordIndex: 0,
      setPreviewRecordIndex: (i) => set({ previewRecordIndex: i }),

      setExcludedRecords: (ids) => {
        const project = get().getCurrentProject()
        if (!project) return
        get().updateProject(project.id, { excludedRecordIds: ids })
      },
      toggleExcludedRecord: (id) => {
        const project = get().getCurrentProject()
        if (!project) return
        const current = new Set(project.excludedRecordIds || [])
        if (current.has(id)) current.delete(id)
        else current.add(id)
        get().updateProject(project.id, { excludedRecordIds: Array.from(current) })
      },
      clearExcludedRecords: () => {
        const project = get().getCurrentProject()
        if (!project) return
        get().updateProject(project.id, { excludedRecordIds: [] })
      },
    }),
    {
      name: 'document-combinaitor-storage',
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => ({
        projects: state.projects,
        currentProjectId: state.currentProjectId,
        darkMode: state.darkMode,
        generationResults: state.generationResults,
      }),
    }
  )
)
