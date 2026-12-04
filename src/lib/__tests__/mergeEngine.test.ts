import { describe, it, expect } from 'vitest'
import {
  buildFilename,
  evaluateExpression,
  extractFields,
  mergeTemplate,
  parseLooseNumber,
} from '../mergeEngine'

describe('evaluateExpression — math', () => {
  const raw = { importe: '100', iva: '21', cantidad: '3', precio: '10,5' }

  it('multiplies fields and literals', () => {
    expect(evaluateExpression('importe * 1.21', raw)).toBe('121')
  })

  it('adds fields', () => {
    expect(evaluateExpression('importe + iva', raw)).toBe('121')
  })

  it('supports parentheses', () => {
    expect(evaluateExpression('(precio * cantidad)', raw)).toBe('31.5')
  })

  it('handles european decimal comma in values', () => {
    expect(evaluateExpression('precio * 2', raw)).toBe('21')
  })

  it('returns null for invalid tokens', () => {
    expect(evaluateExpression('importe + alert(1)', raw)).toBeNull()
  })
})

describe('evaluateExpression — text concat', () => {
  const raw = { nombre: 'Ana', apellidos: 'García', expediente: 'EXP-1' }

  it('concatenates fields with &', () => {
    expect(evaluateExpression('nombre & apellidos', raw)).toBe('AnaGarcía')
  })

  it('concatenates with string literals', () => {
    expect(evaluateExpression('nombre & " " & apellidos', raw)).toBe('Ana García')
  })

  it('supports single-quoted literals', () => {
    expect(evaluateExpression("nombre & ' - ' & expediente", raw)).toBe(
      'Ana - EXP-1'
    )
  })

  it('returns empty for missing field', () => {
    expect(evaluateExpression('nombre & " " & missing', raw)).toBe('Ana ')
  })
})

describe('extractFields', () => {
  it('extracts simple fields and ignores qr/barcode/conditionals', () => {
    const html =
      '{{nombre}} {{qr:dni}} {{barcode:exp}} {{#if x}}y{{/if}} {{importe | upper}}'
    const fields = extractFields(html)
    expect(fields).toContain('nombre')
    expect(fields).toContain('importe')
    expect(fields).not.toContain('dni')
    expect(fields).not.toContain('qr')
  })
})

describe('mergeTemplate', () => {
  it('replaces fields and evaluates calc + concat', async () => {
    const html =
      '<p>{{nombre}} {{apellidos}}</p><p>{{importe * 1.21}}</p><p>{{nombre & " " & apellidos}}</p>'
    const record = {
      id: '1',
      Nombre: 'Luis',
      Apellidos: 'Pérez',
      Importe: '200',
    }
    const mapping = {
      Nombre: 'nombre',
      Apellidos: 'apellidos',
      Importe: 'importe',
    }
    const out = await mergeTemplate(html, record, mapping)
    expect(out).toContain('Luis')
    expect(out).toContain('Pérez')
    expect(out).toContain('242')
    expect(out).toContain('Luis Pérez')
  })

  it('handles conditionals', async () => {
    const html =
      '{{#if importe > 100}}ALTO{{else}}BAJO{{/if}}'
    const out = await mergeTemplate(
      html,
      { id: '1', Imp: '150' },
      { Imp: 'importe' }
    )
    expect(out).toContain('ALTO')
  })

  it('handles TipTap-encoded operators, quoted strings, and nested conditionals', async () => {
    const html =
      '{{#if importe &gt; 100}}{{#if estado == &quot;En proceso&quot;}}OK{{else}}NO{{/if}}{{else}}BAJO{{/if}}'
    const out = await mergeTemplate(
      html,
      { id: '1', importe: '150', estado: 'En proceso' },
      { importe: 'importe', estado: 'estado' }
    )
    expect(out).toBe('OK')
  })

  it('escapes HTML in interpolated data values and preserves &amp; outside placeholders', async () => {
    const html = '<p>I+D &amp; Innovación: {{nombre}}</p>'
    const out = await mergeTemplate(
      html,
      { id: '1', nombre: '<script>alert(1)</script>' },
      { nombre: 'nombre' }
    )
    expect(out).toContain('I+D &amp; Innovación:')
    expect(out).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(out).not.toContain('<script>')
  })

  it('does not format empty currency values as 0,00 €', async () => {
    const html = '<p>{{importe}}</p>'
    const out = await mergeTemplate(html, { id: '1', importe: '' }, { importe: 'importe' })
    expect(out).not.toContain('0,00')
  })

  it('excludes {{else}} from extractFields', () => {
    const fields = extractFields('{{#if a}}{{nombre}}{{else}}{{apellido}}{{/if}}')
    expect(fields).toEqual(['nombre', 'apellido'])
  })

  it('parses negative european numbers and rejects alphanumeric codes', () => {
    expect(parseLooseNumber('-1.234,56 €')).toBe(-1234.56)
    expect(parseLooseNumber('EXP-2026')).toBeNull()
    expect(parseLooseNumber('')).toBeNull()
  })

  it('builds safe filenames and avoids empty .pdf', () => {
    expect(buildFilename('', { id: '1' }, {}, 0)).toBe('documento_1.pdf')
    expect(
      buildFilename('Doc_{{nombre}}_{{index}}', { id: '1', Nombre: 'Ana $1' }, { Nombre: 'nombre' }, 2)
    ).toBe('Doc_Ana $1_3.pdf')
  })
})
