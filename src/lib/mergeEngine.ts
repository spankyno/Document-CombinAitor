import type { DataRecord, ExportConfig } from '../types'
import { format as formatDate } from 'date-fns'
import { es } from 'date-fns/locale'
import QRCode from 'qrcode'
import JsBarcode from 'jsbarcode'

/** Extract simple {{field}} placeholders (excluding qr/barcode/conditionals/expressions) */
export function extractFields(html: string): string[] {
  const matches = html.matchAll(
    /\{\{\s*(?!#|\/|qr:|barcode:)([a-zA-Z0-9_]+)\s*(?:\|[^}]*)?\}\}/g
  )
  const set = new Set<string>()
  for (const m of matches) set.add(m[1])
  return Array.from(set)
}

function formatValue(
  value: string | number | boolean | null | undefined,
  field: string
): string {
  if (value === null || value === undefined) return ''
  const str = String(value)

  if (
    field.includes('importe') ||
    field.includes('total') ||
    field.includes('precio')
  ) {
    const num = Number(str.replace(',', '.'))
    if (!isNaN(num)) {
      return new Intl.NumberFormat('es-ES', {
        style: 'currency',
        currency: 'EUR',
      }).format(num)
    }
  }

  if (field.includes('fecha') || field.includes('date')) {
    const d = new Date(str)
    if (!isNaN(d.getTime())) {
      try {
        return formatDate(d, "d 'de' MMMM 'de' yyyy", { locale: es })
      } catch {
        return str
      }
    }
  }

  return str
}

/** Raw numeric-friendly values for expressions */
function buildRawValues(
  record: DataRecord,
  fieldMapping: Record<string, string>
): Record<string, string> {
  const raw: Record<string, string> = {}
  const set = (key: string, v: unknown) => {
    if (!key) return
    const s = v == null ? '' : String(v)
    raw[key] = s
    raw[key.toLowerCase()] = s
  }
  Object.entries(fieldMapping).forEach(([colKey, templateField]) => {
    set(templateField, record[colKey])
    set(colKey, record[colKey])
  })
  Object.keys(record).forEach((k) => {
    if (k !== 'id') set(k, record[k])
  })
  return raw
}

function buildValues(
  record: DataRecord,
  fieldMapping: Record<string, string>
): Record<string, string> {
  const values: Record<string, string> = {}
  Object.entries(fieldMapping).forEach(([colKey, templateField]) => {
    values[templateField] = formatValue(record[colKey] as any, templateField)
  })
  Object.keys(record).forEach((k) => {
    if (k !== 'id' && values[k] === undefined) {
      values[k] = formatValue(record[k] as any, k)
    }
  })
  return values
}

/**
 * Evaluate expression with field values.
 * - Math: {{importe * 1.21}} {{a + b}}
 * - Text concat: {{nombre & " " & apellidos}}  (operator & ; literals in "..." or '...')
 */
export function evaluateExpression(
  expr: string,
  rawValues: Record<string, string>
): string | null {
  let cleaned = expr.trim()
  if (!cleaned) return null

  const isConcat = /&/.test(cleaned) || /['"]/.test(cleaned)

  if (isConcat) {
    const literals: string[] = []
    cleaned = cleaned.replace(/"([^"]*)"|'([^']*)'/g, (_m, d, s) => {
      const lit = d !== undefined ? d : s
      const idx = literals.length
      literals.push(lit)
      return `__LIT${idx}__`
    })

    const names = Object.keys(rawValues).sort((a, b) => b.length - a.length)
    for (const name of names) {
      const re = new RegExp(`\\b${name}\\b`, 'g')
      cleaned = cleaned.replace(re, `__VAL:${name}__`)
    }

    const parts = cleaned.split('&').map((p) => p.trim()).filter(Boolean)
    if (parts.length === 0) return null

    const resolved: string[] = []
    for (const part of parts) {
      const litMatch = part.match(/^__LIT(\d+)__$/)
      if (litMatch) {
        resolved.push(literals[Number(litMatch[1])] ?? '')
        continue
      }
      const valMatch = part.match(/^__VAL:([a-zA-Z0-9_]+)__$/)
      if (valMatch) {
        resolved.push(rawValues[valMatch[1]] ?? '')
        continue
      }
      if (/^[a-zA-Z0-9_]+$/.test(part)) {
        resolved.push(rawValues[part] ?? '')
        continue
      }
      return null
    }
    return resolved.join('')
  }

  // Math mode — resolve field names (case-insensitive) to numbers
  cleaned = cleaned
    .replace(/[×∗∙·]/g, '*')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const names = Object.keys(rawValues).sort((a, b) => b.length - a.length)
  const lowerMap: Record<string, string> = {}
  for (const name of names) {
    lowerMap[name.toLowerCase()] = name
  }

  // Replace longest field names first (case-insensitive)
  for (const name of names) {
    const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const re = new RegExp('\\b' + escapedName + '\\b', 'gi')
    cleaned = cleaned.replace(re, (match) => {
      const key = lowerMap[match.toLowerCase()] ?? name
      const raw = rawValues[key] ?? ''
      const num = parseLooseNumber(raw)
      return num === null ? '0' : String(num)
    })
  }

  // Any remaining identifiers → treat as 0 (unknown field)
  cleaned = cleaned.replace(/\b[a-zA-Z_][a-zA-Z0-9_]*\b/g, '0')

  if (!/^[\d\s+\-*/().,]+$/.test(cleaned)) return null
  cleaned = cleaned.replace(/,/g, '.')

  try {
    // eslint-disable-next-line no-new-func
    const result = Function(`"use strict"; return (${cleaned})`)()
    if (typeof result !== 'number' || !isFinite(result)) return null
    if (Number.isInteger(result)) return String(result)
    return String(Math.round(result * 10000) / 10000)
  } catch {
    return null
  }
}

/** Parse numbers from EU/US formats, strip currency symbols */
function parseLooseNumber(raw: string): number | null {
  if (raw === null || raw === undefined) return null
  let s = String(raw).trim()
  if (!s) return null
  // Remove currency and letters
  s = s.replace(/[€$£¥\s]/g, '').replace(/[a-zA-Z]/g, '')
  // European: 1.234,56 → 1234.56
  if (/^\d{1,3}(\.\d{3})+,\d+$/.test(s)) {
    s = s.replace(/\./g, '').replace(',', '.')
  } else if (s.includes(',') && !s.includes('.')) {
    s = s.replace(',', '.')
  } else if (s.includes(',') && s.includes('.')) {
    // 1,234.56 US style
    s = s.replace(/,/g, '')
  }
  const n = Number(s)
  return isNaN(n) ? null : n
}
function barcodeDataUrl(
  value: string,
  format: string = 'CODE128'
): string {
  if (!value) return ''
  const canvas = document.createElement('canvas')
  const fmt = format.toUpperCase().replace(/[^A-Z0-9]/g, '')
  try {
    JsBarcode(canvas, value, {
      format: fmt || 'CODE128',
      width: 1.5,
      height: 50,
      displayValue: true,
      fontSize: 12,
      margin: 4,
      background: '#ffffff',
      lineColor: '#000000',
    })
    return canvas.toDataURL('image/png')
  } catch {
    // Fallback CODE128 if format invalid
    try {
      JsBarcode(canvas, value, {
        format: 'CODE128',
        width: 1.5,
        height: 50,
        displayValue: true,
        fontSize: 12,
        margin: 4,
      })
      return canvas.toDataURL('image/png')
    } catch {
      return ''
    }
  }
}

/**
 * Merge a single record into template HTML.
 * Supports:
 * - {{field}}
 * - {{#if field}}...{{/if}} and comparisons
 * - {{field | upper|lower|default:x}}
 * - {{qr:field}}
 * - {{barcode:field}} or {{barcode:field|CODE128}}
 * - {{importe * 1.21}} calculated expressions
 */
export async function mergeTemplate(
  templateHtml: string,
  record: DataRecord,
  fieldMapping: Record<string, string>
): Promise<string> {
  const values = buildValues(record, fieldMapping)
  const rawValues = buildRawValues(record, fieldMapping)
  let html = templateHtml

  // 1) Convert editor helper spans back to plain {{field}} (old templates)
  html = html.replace(
    /<span[^>]*data-field=["']([^"']+)["'][^>]*>[\s\S]*?<\/span>/gi,
    (_m, field) => `{{${field}}}`
  )
  html = html.replace(
    /<span[^>]*class=["'][^"']*merge-field[^"']*["'][^>]*>[\s\S]*?<\/span>/gi,
    (m) => {
      const dm = m.match(/data-field=["']([^"']+)["']/)
      if (dm) return `{{${dm[1]}}}`
      const tm = m.match(/\{\{([^}]+)\}\}/)
      if (tm) return `{{${tm[1]}}}`
      return m.replace(/<[^>]+>/g, '')
    }
  )

  // 2) Decode common entities
  html = html
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#160;/g, ' ')
    .replace(/&amp;/g, '&')

  // 3) Normalize content inside {{ ... }}
  html = html.replace(/\{\{([\s\S]*?)\}\}/g, (_m, inner) => {
    const clean = String(inner)
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/\u00a0/g, ' ')
      .replace(/[×∗∙·]/g, '*')
      .replace(/\s+/g, ' ')
      .trim()
    return `{{${clean}}}`
  })

  // Conditionals first
  const ifRegex =
    /\{\{#if\s+([a-zA-Z0-9_]+)(?:\s*(>=|<=|>|<|==|!=)\s*([^\s}]+))?\s*\}\}([\s\S]*?)(?:\{\{else\}\}([\s\S]*?))?\{\{\/if\}\}/gi

  html = html.replace(
    ifRegex,
    (_match, field, op, cmp, content, elseContent = '') => {
      const raw = rawValues[field] ?? ''
      const val = values[field] ?? raw
      let show = false
      if (!op) {
        show =
          raw !== '' &&
          raw !== '0' &&
          String(raw).toLowerCase() !== 'no' &&
          String(raw).toLowerCase() !== 'false'
      } else {
        const numVal = Number(String(raw).replace(',', '.').replace(/[^0-9.\-]/g, '') || raw.replace(',', '.'))
        const numCmp = Number(String(cmp).replace(',', '.'))
        if (!isNaN(numVal) && !isNaN(numCmp)) {
          switch (op) {
            case '>': show = numVal > numCmp; break
            case '>=': show = numVal >= numCmp; break
            case '<': show = numVal < numCmp; break
            case '<=': show = numVal <= numCmp; break
            case '==': show = numVal === numCmp; break
            case '!=': show = numVal !== numCmp; break
          }
        } else {
          switch (op) {
            case '==': show = String(val) === String(cmp); break
            case '!=': show = String(val) !== String(cmp); break
            default: show = false
          }
        }
      }
      return show ? content : elseContent
    }
  )

  // QR codes: {{qr:field}}
  const qrRegex = /\{\{\s*qr:([^}]+?)\s*\}\}/gi
  const qrMatches = [...html.matchAll(qrRegex)]
  for (const m of qrMatches) {
    const full = m[0]
    const raw = m[1].trim()
    const payload = rawValues[raw] !== undefined ? rawValues[raw] : raw
    let imgTag = ''
    try {
      if (payload) {
        const dataUrl = await QRCode.toDataURL(String(payload), {
          width: 120,
          margin: 1,
          errorCorrectionLevel: 'M',
        })
        imgTag = `<img src="${dataUrl}" alt="QR" width="100" height="100" style="display:inline-block;vertical-align:middle;" />`
      } else {
        imgTag =
          '<span style="display:inline-block;width:100px;height:100px;border:1px dashed #ccc;font-size:9px;text-align:center;line-height:100px;color:#999;">QR vacio</span>'
      }
    } catch {
      imgTag = '<span style="color:#b91c1c;font-size:10px;">[QR error]</span>'
    }
    html = html.split(full).join(imgTag)
  }

  // Barcodes: {{barcode:field}} or {{barcode:field|CODE128}}
  const bcRegex = /\{\{\s*barcode:([^}|]+?)(?:\|([a-zA-Z0-9_]+))?\s*\}\}/gi
  const bcMatches = [...html.matchAll(bcRegex)]
  for (const m of bcMatches) {
    const full = m[0]
    const raw = m[1].trim()
    const format = (m[2] || 'CODE128').trim()
    const payload = rawValues[raw] !== undefined ? rawValues[raw] : raw
    let imgTag = ''
    if (payload) {
      const dataUrl = barcodeDataUrl(String(payload), format)
      if (dataUrl) {
        imgTag = `<img src="${dataUrl}" alt="Barcode" style="display:inline-block;vertical-align:middle;max-height:60px;" />`
      } else {
        imgTag =
          '<span style="color:#b91c1c;font-size:10px;">[Barcode error]</span>'
      }
    } else {
      imgTag =
        '<span style="display:inline-block;padding:8px 12px;border:1px dashed #ccc;font-size:9px;color:#999;">Barcode vacio</span>'
    }
    html = html.split(full).join(imgTag)
  }

  // Single pass for remaining {{ ... }}: expressions, filters, simple fields
  html = html.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (full, inner) => {
    let trimmed = String(inner).trim()
    if (!trimmed) return full
    // Skip conditionals leftovers
    if (/^(#if|\/if|else)\b/i.test(trimmed)) return full
    // Skip qr/barcode (already processed; if still here, leave)
    if (/^(qr|barcode):/i.test(trimmed)) return full

    // Filters: {{field | upper}}
    const filterMatch = trimmed.match(
      /^([a-zA-Z0-9_]+)\s*\|\s*(upper|lower|default:(.*))$/i
    )
    if (filterMatch) {
      const field = filterMatch[1]
      const filter = filterMatch[2].toLowerCase()
      let val =
        values[field] ??
        values[field.toLowerCase()] ??
        rawValues[field] ??
        rawValues[field.toLowerCase()] ??
        ''
      if (filter.startsWith('default:')) {
        return val || (filterMatch[3] || '').trim()
      }
      if (filter === 'upper') return String(val).toUpperCase()
      if (filter === 'lower') return String(val).toLowerCase()
      return val
    }

    // Normalize unicode operators then detect expression
    const forExpr = trimmed.replace(/[×∗∙·]/g, '*').replace(/\u00a0/g, ' ')
    if (/[+\-*/&]/.test(forExpr) || /["']/.test(forExpr)) {
      const result = evaluateExpression(forExpr, rawValues)
      if (result === null) {
        return `<span style="background:#fee2e2;padding:0 2px;border-radius:2px;color:#991b1b;" title="No se pudo calcular">{{${trimmed}}}</span>`
      }
      return result
    }

    // Simple field {{nombre}}
    if (/^[a-zA-Z0-9_]+$/.test(trimmed)) {
      const v =
        values[trimmed] ??
        values[trimmed.toLowerCase()] ??
        rawValues[trimmed] ??
        rawValues[trimmed.toLowerCase()]
      if (v !== undefined && v !== '') return v
      return `<span style="background:#fef3c7;padding:0 2px;border-radius:2px;color:#92400e;">{{${trimmed}}}</span>`
    }

    return full
  })

  // Remove editor helper spans (.merge-field) — keep only inner content
  html = html.replace(/<span[^>]*merge-field[^>]*>([\s\S]*?)<\/span>/gi, '$1')

  return html
}

export function buildFilename(
  pattern: string,
  record: DataRecord,
  fieldMapping: Record<string, string>,
  index: number
): string {
  let name = pattern
  Object.entries(fieldMapping).forEach(([colKey, templateField]) => {
    const val = String(record[colKey] ?? '')
      .replace(/[<>:"/\\|?*]/g, '_')
      .trim()
    name = name.replace(
      new RegExp(`\\{\\{\\s*${templateField}\\s*\\}\\}`, 'gi'),
      val || 'sin_dato'
    )
  })
  name = name.replace(/\{\{\s*index\s*\}\}/gi, String(index + 1))
  name = name.replace(/\{\{[^}]+\}\}/g, 'x')
  name = name.replace(/_+/g, '_').replace(/^_|_$/g, '')
  if (!name.toLowerCase().endsWith('.pdf')) name += '.pdf'
  return name || `documento_${index + 1}.pdf`
}

export function getPageStyle(config: ExportConfig): string {
  const size = config.pageSize === 'letter' ? 'letter' : 'A4'
  const orient = config.orientation === 'landscape' ? 'landscape' : 'portrait'
  return `
    @page { size: ${size} ${orient}; margin: 15mm; }
    body { margin: 0; padding: 0; font-family: Arial, Helvetica, sans-serif; }
    .page { width: 100%; min-height: 100%; box-sizing: border-box; padding: 0; }
    .editor-table, table { border-collapse: collapse; width: 100%; margin: 12px 0; }
    .editor-table td, .editor-table th, table td, table th {
      border: 1px solid #cbd5e1; padding: 6px 10px; vertical-align: top;
    }
    .editor-table th, table th { background: #f1f5f9; font-weight: 600; }
    .editor-image, img.editor-image { max-width: 100%; height: auto; }
  `
}
