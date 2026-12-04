import type { DataRecord, ExportConfig } from '../types'
import { format as formatDate } from 'date-fns'
import { es } from 'date-fns/locale'
import QRCode from 'qrcode'
import JsBarcode from 'jsbarcode'

/** Extract simple {{field}} placeholders (excluding qr/barcode/conditionals/expressions) */
export function extractFields(html: string): string[] {
  const matches = html.matchAll(
    /\{\{\s*(?!#|\/|else\b|qr:|barcode:)([a-zA-Z0-9_]+)\s*(?:\|[^}]*)?\}\}/g
  )
  const set = new Set<string>()
  for (const m of matches) set.add(m[1])
  return Array.from(set)
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function parseDateValue(str: string): Date | null {
  const s = str.trim()
  if (!s) return null

  // DD/MM/YYYY or DD-MM-YYYY (with optional time)
  const dmy = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/)
  if (dmy) {
    const day = Number(dmy[1])
    const month = Number(dmy[2])
    const year = Number(dmy[3])
    const d = new Date(year, month - 1, day)
    if (
      d.getFullYear() === year &&
      d.getMonth() === month - 1 &&
      d.getDate() === day
    ) {
      return d
    }
    return null
  }

  // YYYY-MM-DD (date only -> parse as local date to avoid UTC day shift)
  const ymd = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
  if (ymd) {
    const year = Number(ymd[1])
    const month = Number(ymd[2])
    const day = Number(ymd[3])
    const d = new Date(year, month - 1, day)
    if (
      d.getFullYear() === year &&
      d.getMonth() === month - 1 &&
      d.getDate() === day
    ) {
      return d
    }
    return null
  }

  // ISO datetime or RFC date string (avoid plain numbers like "1" or "2026")
  if (/[T:\s]/.test(s) && /[-/:]/.test(s)) {
    const d = new Date(s)
    if (!isNaN(d.getTime())) return d
  }

  return null
}

function formatValue(
  value: string | number | boolean | null | undefined,
  field: string
): string {
  if (value === null || value === undefined) return ''
  const str = String(value)
  if (str.trim() === '') return ''

  const fLower = field.toLowerCase()
  if (
    fLower.includes('importe') ||
    fLower.includes('total') ||
    fLower.includes('precio')
  ) {
    const num = parseLooseNumber(str)
    if (num !== null) {
      return new Intl.NumberFormat('es-ES', {
        style: 'currency',
        currency: 'EUR',
      }).format(num)
    }
  }

  if (fLower.includes('fecha') || fLower.includes('date')) {
    const d = parseDateValue(str)
    if (d) {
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
  const set = (key: string, v: string) => {
    if (!key) return
    values[key] = v
    const lower = key.toLowerCase()
    if (values[lower] === undefined) values[lower] = v
  }
  Object.entries(fieldMapping).forEach(([colKey, templateField]) => {
    if (templateField) {
      set(templateField, formatValue(record[colKey], templateField))
    }
  })
  Object.keys(record).forEach((k) => {
    if (k !== 'id' && values[k] === undefined) {
      set(k, formatValue(record[k], k))
    }
  })
  return values
}

function getLookupValue(
  map: Record<string, string>,
  key: string
): string | undefined {
  return map[key] ?? map[key.toLowerCase()]
}

/** Safe recursive-descent arithmetic evaluator (CSP-compliant, no eval/Function) */
function evaluateArithmetic(expr: string): number | null {
  type Token =
    | { type: 'num'; value: number }
    | { type: 'op'; value: '+' | '-' | '*' | '/' | '(' | ')' }

  const tokens: Token[] = []
  let i = 0
  while (i < expr.length) {
    const ch = expr[i]
    if (/\s/.test(ch)) {
      i++
      continue
    }
    if ((ch >= '0' && ch <= '9') || ch === '.') {
      let numStr = ''
      let dotCount = 0
      while (i < expr.length && ((expr[i] >= '0' && expr[i] <= '9') || expr[i] === '.')) {
        if (expr[i] === '.') dotCount++
        numStr += expr[i]
        i++
      }
      if (dotCount > 1 || numStr === '.') return null
      const num = Number(numStr)
      if (!isFinite(num)) return null
      tokens.push({ type: 'num', value: num })
      continue
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '(' || ch === ')') {
      tokens.push({ type: 'op', value: ch })
      i++
      continue
    }
    return null
  }

  if (tokens.length === 0) return null
  let pos = 0

  const peek = () => tokens[pos]
  const consume = () => tokens[pos++]

  function parseExpr(): number | null {
    let left = parseTerm()
    if (left === null) return null
    while (peek()?.type === 'op' && (peek()!.value === '+' || peek()!.value === '-')) {
      const op = (consume() as { type: 'op'; value: '+' | '-' }).value
      const right = parseTerm()
      if (right === null) return null
      left = op === '+' ? left + right : left - right
    }
    return left
  }

  function parseTerm(): number | null {
    let left = parseUnary()
    if (left === null) return null
    while (peek()?.type === 'op' && (peek()!.value === '*' || peek()!.value === '/')) {
      const op = (consume() as { type: 'op'; value: '*' | '/' }).value
      const right = parseUnary()
      if (right === null) return null
      left = op === '*' ? left * right : left / right
    }
    return left
  }

  function parseUnary(): number | null {
    if (peek()?.type === 'op' && (peek()!.value === '+' || peek()!.value === '-')) {
      const op = (consume() as { type: 'op'; value: '+' | '-' }).value
      const val = parseUnary()
      if (val === null) return null
      return op === '-' ? -val : val
    }
    return parsePrimary()
  }

  function parsePrimary(): number | null {
    const tok = peek()
    if (!tok) return null
    if (tok.type === 'num') {
      consume()
      return tok.value
    }
    if (tok.type === 'op' && tok.value === '(') {
      consume()
      const val = parseExpr()
      if (val === null) return null
      const close = peek()
      if (!close || close.type !== 'op' || close.value !== ')') return null
      consume()
      return val
    }
    return null
  }

  const result = parseExpr()
  if (result === null || pos !== tokens.length) return null
  return result
}

function evaluateConcat(
  expr: string,
  rawValues: Record<string, string>
): string | null {
  const parts: string[] = []
  let i = 0
  let expectOperand = true

  while (i < expr.length) {
    const ch = expr[i]
    if (/\s/.test(ch)) {
      i++
      continue
    }
    if (expectOperand) {
      if (ch === '"' || ch === "'") {
        const quote = ch
        i++
        let lit = ''
        let closed = false
        while (i < expr.length) {
          if (expr[i] === quote) {
            closed = true
            i++
            break
          }
          lit += expr[i]
          i++
        }
        if (!closed) return null
        parts.push(lit)
        expectOperand = false
        continue
      }
      if (/[a-zA-Z0-9_]/.test(ch)) {
        let name = ''
        while (i < expr.length && /[a-zA-Z0-9_]/.test(expr[i])) {
          name += expr[i]
          i++
        }
        parts.push(getLookupValue(rawValues, name) ?? '')
        expectOperand = false
        continue
      }
      return null
    } else {
      if (ch === '&') {
        i++
        expectOperand = true
        continue
      }
      return null
    }
  }

  if (parts.length === 0 || expectOperand) return null
  return parts.join('')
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
    return evaluateConcat(cleaned, rawValues)
  }

  // Math mode — resolve field names (case-insensitive) to numbers
  cleaned = cleaned
    .replace(/[×∗∙·]/g, '*')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  const lowerMap: Record<string, string> = {}
  for (const name of Object.keys(rawValues)) {
    lowerMap[name.toLowerCase()] = name
  }

  cleaned = cleaned.replace(/\b([a-zA-Z_][a-zA-Z0-9_]*)\b/g, (match) => {
    const key = lowerMap[match.toLowerCase()]
    if (!key) return '0'
    const num = parseLooseNumber(rawValues[key] ?? '')
    return num === null ? '0' : String(num)
  })

  if (!/^[\d\s+\-*/().,]+$/.test(cleaned)) return null
  cleaned = cleaned.replace(/,/g, '.')

  const result = evaluateArithmetic(cleaned)
  if (result === null || !isFinite(result)) return null
  if (Number.isInteger(result)) return String(result)
  return String(Math.round(result * 10000) / 10000)
}

/** Parse numbers from EU/US formats, strip currency symbols */
export function parseLooseNumber(raw: string): number | null {
  if (raw === null || raw === undefined) return null
  let s = String(raw).trim()
  if (!s) return null
  // Strip whitespace and currency/percent symbols only (not arbitrary letters)
  s = s.replace(/[€$£¥%\s]/g, '')
  if (!s || /[a-zA-Z]/.test(s)) return null

  const lastComma = s.lastIndexOf(',')
  const lastDot = s.lastIndexOf('.')

  if (lastComma !== -1 && lastDot !== -1) {
    if (lastComma > lastDot) {
      // European: -1.234,56 -> -1234.56
      s = s.replace(/\./g, '').replace(',', '.')
    } else {
      // US: 1,234.56 -> 1234.56
      s = s.replace(/,/g, '')
    }
  } else if (lastComma !== -1) {
    // Only commas: if multiple commas (1,234,567), remove; otherwise decimal comma
    if ((s.match(/,/g) || []).length > 1) {
      s = s.replace(/,/g, '')
    } else {
      s = s.replace(',', '.')
    }
  }

  const n = Number(s)
  return isNaN(n) || !isFinite(n) ? null : n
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

  // 2) Decode non-breaking spaces outside/inside, and HTML entities ONLY inside {{ ... }}
  html = html.replace(/&nbsp;/gi, ' ').replace(/&#160;/g, ' ')

  // 3) Normalize content inside {{ ... }} (decode TipTap-encoded entities like &gt;, &lt;, &amp;, &quot;)
  html = html.replace(/\{\{([\s\S]*?)\}\}/g, (_m, inner) => {
    const clean = String(inner)
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&#x27;/gi, "'")
      .replace(/\u00a0/g, ' ')
      .replace(/[×∗∙·]/g, '*')
      .replace(/\s+/g, ' ')
      .trim()
    return `{{${clean}}}`
  })

  // Conditionals first (resolve innermost blocks first to support nesting)
  const innerIfRegex =
    /\{\{#if\s+([a-zA-Z0-9_]+)(?:\s*(>=|<=|>|<|==|!=)\s*("[^"]*"|'[^']*'|[^\s}]+))?\s*\}\}((?:(?!\{\{#if\b)[\s\S])*?)(?:\{\{else\}\}((?:(?!\{\{#if\b)[\s\S])*?))?\{\{\/if\}\}/gi

  for (let pass = 0; pass < 20; pass++) {
    let changed = false
    html = html.replace(
      innerIfRegex,
      (_match, field, op, cmp, content, elseContent = '') => {
        changed = true
        const raw = getLookupValue(rawValues, field) ?? ''
        const val = getLookupValue(values, field) ?? raw
        let show = false
        if (!op) {
          show =
            raw !== '' &&
            raw !== '0' &&
            String(raw).toLowerCase() !== 'no' &&
            String(raw).toLowerCase() !== 'false'
        } else {
          const isQuoted = typeof cmp === 'string' && (/^".*"$/.test(cmp) || /^'.*'$/.test(cmp))
          const cleanCmp =
            cmp === undefined
              ? ''
              : isQuoted
                ? cmp.slice(1, -1)
                : String(cmp)
          const numVal = parseLooseNumber(raw)
          const numCmp = parseLooseNumber(cleanCmp)
          const useStringEq = isQuoted && (op === '==' || op === '!=')

          if (!useStringEq && numVal !== null && numCmp !== null) {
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
              case '==': show = String(raw) === cleanCmp || String(val) === cleanCmp; break
              case '!=': show = String(raw) !== cleanCmp && String(val) !== cleanCmp; break
              default: show = false
            }
          }
        }
        return show ? content : elseContent
      }
    )
    if (!changed) break
  }

  // QR codes: {{qr:field}}
  const qrRegex = /\{\{\s*qr:([^}]+?)\s*\}\}/gi
  const qrMatches = [...html.matchAll(qrRegex)]
  for (const m of qrMatches) {
    const full = m[0]
    const raw = m[1].trim()
    const lookedUp = getLookupValue(rawValues, raw)
    const payload = lookedUp !== undefined ? lookedUp : raw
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
    const lookedUp = getLookupValue(rawValues, raw)
    const payload = lookedUp !== undefined ? lookedUp : raw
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
    const trimmed = String(inner).trim()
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
      const val =
        getLookupValue(values, field) ??
        getLookupValue(rawValues, field) ??
        ''
      if (filter.startsWith('default:')) {
        return escapeHtml(val || (filterMatch[3] || '').trim())
      }
      if (filter === 'upper') return escapeHtml(String(val).toUpperCase())
      if (filter === 'lower') return escapeHtml(String(val).toLowerCase())
      return escapeHtml(String(val))
    }

    // Normalize unicode operators then detect expression
    const forExpr = trimmed.replace(/[×∗∙·]/g, '*').replace(/\u00a0/g, ' ')
    if (/[+\-*/&]/.test(forExpr) || /["']/.test(forExpr)) {
      const result = evaluateExpression(forExpr, rawValues)
      if (result === null) {
        return `<span style="background:#fee2e2;padding:0 2px;border-radius:2px;color:#991b1b;" title="No se pudo calcular">{{${escapeHtml(trimmed)}}}</span>`
      }
      return escapeHtml(result)
    }

    // Simple field {{nombre}}
    if (/^[a-zA-Z0-9_]+$/.test(trimmed)) {
      const v =
        getLookupValue(values, trimmed) ??
        getLookupValue(rawValues, trimmed)
      if (v !== undefined && v !== '') return escapeHtml(v)
      return `<span style="background:#fef3c7;padding:0 2px;border-radius:2px;color:#92400e;">{{${escapeHtml(trimmed)}}}</span>`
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
  const lookup = new Map<string, string>()
  Object.keys(record).forEach((colKey) => {
    if (colKey !== 'id') {
      lookup.set(colKey.toLowerCase(), String(record[colKey] ?? ''))
    }
  })
  Object.entries(fieldMapping).forEach(([colKey, templateField]) => {
    if (templateField) {
      lookup.set(templateField.toLowerCase(), String(record[colKey] ?? ''))
    }
  })

  let name = pattern.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_m, key) => {
    const k = String(key).trim().toLowerCase()
    if (k === 'index') return String(index + 1)
    if (lookup.has(k)) {
      const val = (lookup.get(k) || '')
        .replace(/[<>:"/\\|?*]/g, '_')
        .trim()
      return val || 'sin_dato'
    }
    return 'x'
  })

  name = name
    .replace(/[<>:"/\\|?*]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
  if (!name) name = `documento_${index + 1}`
  if (!name.toLowerCase().endsWith('.pdf')) name += '.pdf'
  return name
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
    .editor-image, img.editor-image, .page img { max-width: 100%; height: auto; }
    .se-image-container figure, figure { margin: 0; }
    .__se__float-left { float: left; margin-right: 12px; }
    .__se__float-right { float: right; margin-left: 12px; }
    .__se__float-center { text-align: center; }
  `
}
