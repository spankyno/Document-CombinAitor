import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'
import JSZip from 'jszip'
import { saveAs } from 'file-saver'
import type { DataRecord, ExportConfig, Project } from '../types'
import { mergeTemplate, buildFilename, getPageStyle } from './mergeEngine'
import { v4 as uuidv4 } from 'uuid'

export interface GenerateOptions {
  project: Project
  records: DataRecord[]
  onProgress?: (done: number, total: number, current: string) => void
  onError?: (index: number, error: string) => void
  signal?: AbortSignal
}

function releaseCanvas(canvas: HTMLCanvasElement | null) {
  if (!canvas) return
  try {
    const ctx = canvas.getContext('2d')
    ctx?.clearRect(0, 0, canvas.width, canvas.height)
  } catch {
    /* ignore */
  }
  canvas.width = 0
  canvas.height = 0
}

function getContainerWidthMm(config: ExportConfig): string {
  if (config.pageSize === 'letter') {
    return config.orientation === 'landscape' ? '279.4mm' : '215.9mm'
  }
  return config.orientation === 'landscape' ? '297mm' : '210mm'
}

async function htmlToCanvas(
  html: string,
  config: ExportConfig,
  options?: { scale?: number }
): Promise<HTMLCanvasElement> {
  const container = document.createElement('div')
  container.style.position = 'fixed'
  container.style.left = '-9999px'
  container.style.top = '0'
  container.style.width = getContainerWidthMm(config)
  container.style.padding = '15mm'
  container.style.background = '#fff'
  container.style.boxSizing = 'border-box'
  container.style.fontFamily = 'Arial, Helvetica, sans-serif'
  container.style.fontSize = '11pt'
  container.style.lineHeight = '1.5'
  container.style.color = '#111'
  container.innerHTML = `<style>${getPageStyle(config)}</style><div class="page">${html}</div>`
  document.body.appendChild(container)

  const scale =
    options?.scale ??
    (config.quality === 'high' ? 2 : 1.5)

  try {
    return await html2canvas(container, {
      scale,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      windowWidth: container.scrollWidth,
      windowHeight: container.scrollHeight,
    })
  } finally {
    container.innerHTML = ''
    document.body.removeChild(container)
  }
}

function addCanvasToPdf(
  pdf: jsPDF,
  canvas: HTMLCanvasElement,
  isFirstPage: boolean,
  jpegQuality = 0.88
) {
  if (canvas.width <= 0 || canvas.height <= 0) {
    throw new Error('El lienzo generado está vacío')
  }
  const imgData = canvas.toDataURL('image/jpeg', jpegQuality)
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const imgWidth = pageWidth
  const imgHeight = (canvas.height * imgWidth) / canvas.width

  let heightLeft = imgHeight
  let position = 0

  if (!isFirstPage) {
    pdf.addPage()
  }
  pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight)
  heightLeft -= pageHeight

  while (heightLeft > 5) {
    position = heightLeft - imgHeight
    pdf.addPage()
    pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight)
    heightLeft -= pageHeight
  }
}

async function renderHtmlToPdf(
  html: string,
  config: ExportConfig
): Promise<Blob> {
  const canvas = await htmlToCanvas(html, config)
  try {
    const orientation = config.orientation === 'landscape' ? 'l' : 'p'
    const format = config.pageSize === 'letter' ? 'letter' : 'a4'
    const pdf = new jsPDF({
      orientation,
      unit: 'mm',
      format,
      compress: true,
    })
    addCanvasToPdf(pdf, canvas, true, config.quality === 'high' ? 0.92 : 0.88)
    if (config.includeMetadata) {
      pdf.setProperties({
        title: 'Documento generado con Document CombinAitor',
        creator: 'Document CombinAitor',
      })
    }
    return pdf.output('blob')
  } finally {
    releaseCanvas(canvas)
  }
}

function yieldToMain(ms = 50): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

export async function generateDocuments(options: GenerateOptions): Promise<{
  success: number
  errors: { index: number; message: string }[]
  files: { name: string; blob: Blob }[]
  combinedBlob?: Blob
}> {
  const { project, records, onProgress, onError, signal } = options
  const config = project.exportConfig
  const files: { name: string; blob: Blob }[] = []
  const errors: { index: number; message: string }[] = []
  let success = 0

  const wantCombined = config.format === 'combined'
  // Combined: lower scale/quality to reduce peak memory
  const combinedScale = config.quality === 'high' ? 1.5 : 1.25
  const combinedJpeg = config.quality === 'high' ? 0.9 : 0.82

  let combinedPdf: jsPDF | null = null
  if (wantCombined) {
    const orientation = config.orientation === 'landscape' ? 'l' : 'p'
    const format = config.pageSize === 'letter' ? 'letter' : 'a4'
    combinedPdf = new jsPDF({
      orientation,
      unit: 'mm',
      format,
      compress: true,
    })
    if (config.includeMetadata) {
      combinedPdf.setProperties({
        title: `${project.name} — documentos combinados`,
        creator: 'Document CombinAitor',
      })
    }
  }

  // Combined must be sequential (1 at a time) to keep memory flat.
  // ZIP/individual can do small parallel batches.
  const BATCH = wantCombined ? 1 : 2
  let combinedPageCount = 0
  const orderedFiles: ({ name: string; blob: Blob } | undefined)[] = new Array(records.length)

  for (let i = 0; i < records.length; i += BATCH) {
    if (signal?.aborted) break

    const batch = records.slice(i, i + BATCH)

    if (wantCombined && combinedPdf) {
      for (let batchIdx = 0; batchIdx < batch.length; batchIdx++) {
        const record = batch[batchIdx]
        const idx = i + batchIdx
        if (signal?.aborted) break
        try {
          const merged = await mergeTemplate(
            project.templateHtml,
            record,
            project.fieldMapping
          )
          const name = buildFilename(
            config.filenamePattern,
            record,
            project.fieldMapping,
            idx
          )
          const canvas = await htmlToCanvas(merged, config, {
            scale: combinedScale,
          })
          try {
            addCanvasToPdf(
              combinedPdf,
              canvas,
              combinedPageCount === 0,
              combinedJpeg
            )
            combinedPageCount++
          } finally {
            releaseCanvas(canvas)
          }
          success++
          onProgress?.(success + errors.length, records.length, name)
        } catch (err: any) {
          const msg = err?.message || 'Error de generacion'
          errors.push({ index: idx, message: msg })
          onError?.(idx, msg)
          onProgress?.(
            success + errors.length,
            records.length,
            `Error fila ${idx + 1}`
          )
        }
        // Let the browser reclaim memory between documents
        await yieldToMain(80)
      }
    } else {
      // Parallel small batch for ZIP / individual
      await Promise.all(
        batch.map(async (record, batchIdx) => {
          const idx = i + batchIdx
          if (signal?.aborted) return
          try {
            const merged = await mergeTemplate(
              project.templateHtml,
              record,
              project.fieldMapping
            )
            if (signal?.aborted) return
            const blob = await renderHtmlToPdf(merged, config)
            const name = buildFilename(
              config.filenamePattern,
              record,
              project.fieldMapping,
              idx
            )
            orderedFiles[idx] = { name, blob }
            success++
            onProgress?.(success + errors.length, records.length, name)
          } catch (err: any) {
            const msg = err?.message || 'Error de generacion'
            errors.push({ index: idx, message: msg })
            onError?.(idx, msg)
            onProgress?.(
              success + errors.length,
              records.length,
              `Error fila ${idx + 1}`
            )
          }
        })
      )
      await yieldToMain(40)
    }
  }

  for (const f of orderedFiles) {
    if (f) files.push(f)
  }

  let combinedBlob: Blob | undefined
  if (wantCombined && combinedPdf && combinedPageCount > 0 && !signal?.aborted) {
    combinedBlob = combinedPdf.output('blob')
    const safeProjectName = (project.name || 'documentos').replace(/[<>:"/\\|?*\s]+/g, '_')
    files.push({
      name: `${safeProjectName}_combinado.pdf`,
      blob: combinedBlob,
    })
  }
  // Drop internal PDF structure reference for GC
  combinedPdf = null

  return { success, errors, files, combinedBlob }
}

export async function downloadAsZip(
  files: { name: string; blob: Blob }[],
  zipName = 'documentos.zip'
) {
  const zip = new JSZip()
  const usedNames = new Set<string>()

  files.forEach(({ name, blob }) => {
    let finalName = name
    let counter = 1
    while (usedNames.has(finalName.toLowerCase())) {
      const base = name.replace(/\.pdf$/i, '')
      finalName = `${base}_${counter}.pdf`
      counter++
    }
    usedNames.add(finalName.toLowerCase())
    zip.file(finalName, blob)
  })

  const content = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  })
  saveAs(content, zipName)
}

export function downloadSingle(blob: Blob, filename: string) {
  saveAs(blob, filename)
}

export function createGenerationId() {
  return uuidv4()
}
