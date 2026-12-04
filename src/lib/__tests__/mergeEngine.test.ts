import { describe, it, expect } from 'vitest'
import {
  evaluateExpression,
  extractFields,
  mergeTemplate,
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
})
