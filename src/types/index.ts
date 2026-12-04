export interface Project {
  id: string
  name: string
  description: string
  createdAt: string
  updatedAt: string
  templateHtml: string
  data: DataRecord[]
  columns: ColumnDef[]
  fieldMapping: Record<string, string>
  exportConfig: ExportConfig
  selectedTemplateId?: string
  /** Record IDs excluded from generation after validation */
  excludedRecordIds?: string[]
}

export interface ColumnDef {
  key: string
  label: string
  type: 'text' | 'number' | 'date' | 'email' | 'boolean'
  selected: boolean
}

export interface DataRecord {
  id: string
  [key: string]: string | number | boolean | null
}

export interface ExportConfig {
  format: 'individual' | 'combined' | 'zip'
  filenamePattern: string
  pageSize: 'a4' | 'letter'
  orientation: 'portrait' | 'landscape'
  quality: 'standard' | 'high'
  includeMetadata: boolean
}

export interface GenerationResult {
  id: string
  projectId: string
  projectName: string
  createdAt: string
  totalDocuments: number
  successCount: number
  errorCount: number
  status: 'completed' | 'partial' | 'failed'
  errors: { row: number; message: string }[]
}

export interface ValidationIssue {
  rowIndex: number
  field: string
  type: 'error' | 'warning'
  message: string
}

export interface TemplatePreset {
  id: string
  name: string
  description: string
  category: string
  html: string
  fields: string[]
}

export type AppView =
  | 'projects'
  | 'wizard'
  | 'data'
  | 'template'
  | 'preview'
  | 'validate'
  | 'generate'
  | 'results'
  | 'about'
  | 'privacy'
