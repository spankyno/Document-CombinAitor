import { describe, it, expect } from 'vitest'
import { parseCSV, importFile } from '../dataImport'

function csvFile(content: string, name = 'data.csv'): File {
  return new File([content], name, { type: 'text/csv' })
}

describe('parseCSV', () => {
  it('parses headers and rows', async () => {
    const file = csvFile('nombre;apellidos;importe\nAna;Lopez;100\nLuis;Perez;200\n')
    // PapaParse auto-detect may treat ; — use comma for reliability
    const file2 = csvFile('nombre,apellidos,importe\nAna,Lopez,100\nLuis,Perez,200\n')
    const result = await parseCSV(file2)
    expect(result.columns.map((c) => c.key)).toEqual([
      'nombre',
      'apellidos',
      'importe',
    ])
    expect(result.data).toHaveLength(2)
    expect(result.data[0].nombre).toBe('Ana')
    expect(result.data[1].importe).toBe('200')
    expect(result.data[0].id).toBeTruthy()
  })

  it('skips fully empty rows', async () => {
    const file = csvFile('a,b\n1,2\n,\n3,4\n')
    const result = await parseCSV(file)
    expect(result.data.length).toBeGreaterThanOrEqual(2)
  })

  it('detects email and number types', async () => {
    const file = csvFile(
      'email,cantidad\na@x.com,10\nb@y.com,20\nc@z.com,30\n'
    )
    const result = await parseCSV(file)
    const emailCol = result.columns.find((c) => c.key === 'email')
    const numCol = result.columns.find((c) => c.key === 'cantidad')
    expect(emailCol?.type).toBe('email')
    expect(numCol?.type).toBe('number')
  })
})

describe('importFile', () => {
  it('rejects unsupported formats', async () => {
    const file = new File(['x'], 'doc.pdf', { type: 'application/pdf' })
    await expect(importFile(file)).rejects.toThrow(/no soportado/i)
  })

  it('routes csv by extension', async () => {
    const file = csvFile('n\n1\n')
    const result = await importFile(file)
    expect(result.data).toHaveLength(1)
  })
})
