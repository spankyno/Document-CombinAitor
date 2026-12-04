import type { Project, ValidationIssue } from '../types'
import { extractFields, parseLooseNumber } from './mergeEngine'

export function validateProject(project: Project): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  const templateFields = extractFields(project.templateHtml)
  const selectedColumns = project.columns
    .filter((c) => c.selected)
    .map((c) => c.key)
  const selectedSet = new Set(selectedColumns)
  const mappedTemplateFields = new Set(
    Object.entries(project.fieldMapping)
      .filter(([colKey, field]) => selectedSet.has(colKey) && Boolean(field))
      .map(([, field]) => field)
  )

  // Unmapped template fields
  templateFields.forEach((f) => {
    if (!mappedTemplateFields.has(f)) {
      issues.push({
        rowIndex: -1,
        field: f,
        type: 'warning',
        message: `El campo de plantilla {{${f}}} no está mapeado a ninguna columna`,
      })
    }
  })

  // Important fields heuristic
  const important = ['nombre', 'email', 'expediente', 'dni']
  important.forEach((f) => {
    if (templateFields.includes(f) && !mappedTemplateFields.has(f)) {
      issues.push({
        rowIndex: -1,
        field: f,
        type: 'error',
        message: `Campo importante {{${f}}} sin mapeo`,
      })
    }
  })

  project.data.forEach((record, idx) => {
    Object.entries(project.fieldMapping).forEach(([colKey, templateField]) => {
      if (!templateFields.includes(templateField)) return
      if (!selectedSet.has(colKey)) return
      const val = record[colKey]
      if (val === null || val === undefined || String(val).trim() === '') {
        issues.push({
          rowIndex: idx,
          field: colKey,
          type: 'warning',
          message: `Valor vacío en "${colKey}" (fila ${idx + 1})`,
        })
      }
    })

    project.columns
      .filter((c) => c.type === 'email' && c.selected)
      .forEach((c) => {
        const val = String(record[c.key] || '').trim()
        if (val && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
          issues.push({
            rowIndex: idx,
            field: c.key,
            type: 'error',
            message: `Email inválido en fila ${idx + 1}: "${val}"`,
          })
        }
      })

    project.columns
      .filter((c) => c.type === 'number' && c.selected)
      .forEach((c) => {
        const val = String(record[c.key] || '').trim()
        if (val && parseLooseNumber(val) === null) {
          issues.push({
            rowIndex: idx,
            field: c.key,
            type: 'warning',
            message: `Número inválido en fila ${idx + 1}: "${val}"`,
          })
        }
      })
  })

  // Duplicates
  const dupKeys = Object.keys(project.fieldMapping)
    .filter((k) => selectedSet.has(k))
    .slice(0, 3)
  const keysToUse = dupKeys.length > 0 ? dupKeys : selectedColumns.slice(0, 3)
  const seen = new Map<string, number>()
  if (keysToUse.length > 0) {
    project.data.forEach((record, idx) => {
      const keyParts = keysToUse.map((k) => String(record[k] || '').toLowerCase().trim())
      if (keyParts.some(Boolean)) {
        const key = keyParts.join('|')
        if (seen.has(key)) {
          issues.push({
            rowIndex: idx,
            field: '_duplicate',
            type: 'warning',
            message: `Posible registro duplicado (similar a fila ${seen.get(key)! + 1})`,
          })
        } else {
          seen.set(key, idx)
        }
      }
    })
  }

  return issues
}

export function getValidationSummary(issues: ValidationIssue[]) {
  const errors = issues.filter((i) => i.type === 'error')
  const warnings = issues.filter((i) => i.type === 'warning')
  const affectedRows = new Set(
    issues.filter((i) => i.rowIndex >= 0).map((i) => i.rowIndex)
  )
  return {
    errorCount: errors.length,
    warningCount: warnings.length,
    affectedRowCount: affectedRows.size,
    errors,
    warnings,
  }
}
