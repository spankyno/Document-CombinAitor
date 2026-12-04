import * as XLSX from 'xlsx'
import Papa from 'papaparse'
import { v4 as uuidv4 } from 'uuid'
import type { DataRecord, ColumnDef } from '../types'
import { parseLooseNumber } from './mergeEngine'

export interface ImportResult {
  data: DataRecord[]
  columns: ColumnDef[]
  sheetNames?: string[]
  selectedSheet?: string
}

function detectType(values: unknown[]): ColumnDef['type'] {
  const nonEmpty = values.filter((v) => v !== null && v !== undefined && String(v).trim() !== '')
  if (nonEmpty.length === 0) return 'text'
  if (nonEmpty.every((v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v).trim()))) return 'email'
  if (nonEmpty.filter((v) => parseLooseNumber(String(v)) !== null).length / nonEmpty.length > 0.8) return 'number'
  return 'text'
}

function rowsToRecords(rows: Record<string, unknown>[]): ImportResult {
  if (rows.length === 0) return { data: [], columns: [] }
  const keySet = new Set<string>()
  rows.forEach((row) => {
    Object.keys(row).forEach((k) => {
      if (k !== '__parsed_extra') keySet.add(k)
    })
  })
  const keys = Array.from(keySet)
  if (keys.length === 0) return { data: [], columns: [] }
  const columns: ColumnDef[] = keys.map((key) => ({
    key, label: key, type: detectType(rows.map((r) => r[key])), selected: true,
  }))
  const data: DataRecord[] = rows.map((row) => {
    const record: DataRecord = { id: uuidv4() }
    keys.forEach((k) => { record[k] = row[k] == null ? '' : String(row[k]) })
    return record
  })
  return { data, columns }
}

export async function parseExcel(file: File, sheetName?: string): Promise<ImportResult> {
  const buffer = await file.arrayBuffer()
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true })
  const sheetNames = workbook.SheetNames
  const targetSheet = sheetName && sheetNames.includes(sheetName) ? sheetName : sheetNames[0]
  if (!targetSheet || !workbook.Sheets[targetSheet]) {
    return { data: [], columns: [], sheetNames, selectedSheet: targetSheet }
  }
  const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[targetSheet], { defval: '', raw: false })
  return { ...rowsToRecords(json), sheetNames, selectedSheet: targetSheet }
}

export function parseCSV(file: File): Promise<ImportResult> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: 'greedy',
      encoding: 'UTF-8',
      transformHeader: (header) => header.replace(/^\uFEFF/, ''),
      complete: (results) => {
        if (results.errors.length && !results.data.length) return reject(new Error(results.errors[0]?.message || 'CSV error'))
        const rows = (results.data as Record<string, unknown>[]).filter((r) => Object.values(r).some((v) => String(v).trim()))
        resolve(rowsToRecords(rows))
      },
      error: (err) => reject(err),
    })
  })
}

export async function importFile(file: File, sheetName?: string): Promise<ImportResult> {
  const name = file.name.toLowerCase()
  if (name.endsWith('.xlsx') || name.endsWith('.xls')) return parseExcel(file, sheetName)
  if (name.endsWith('.csv') || name.endsWith('.tsv') || name.endsWith('.txt')) return parseCSV(file)
  throw new Error('Formato no soportado. Use Excel o CSV.')
}

export function getExcelSheets(file: File): Promise<string[]> {
  return file.arrayBuffer().then((buffer) => XLSX.read(buffer, { type: 'array', bookSheets: true }).SheetNames)
}
