import { useEffect, useRef, useState } from 'react'
import suneditor from 'suneditor'
import plugins from 'suneditor/src/plugins'
import es from 'suneditor/src/lang/es'
import 'suneditor/dist/css/suneditor.min.css'
import { CornerDownLeft, QrCode, Barcode, FileText, Moon } from 'lucide-react'
import clsx from 'clsx'
import { useAppStore } from '../stores/appStore'

type SunEditorInstance = ReturnType<typeof suneditor.create>

interface TemplateEditorProps {
  content: string
  onChange: (html: string) => void
  insertToken?: string | null
  onInsertDone?: () => void
  availableFields?: string[]
}

function focusAndInsert(editor: SunEditorInstance, html: string) {
  const anyEditor = editor as any
  if (typeof anyEditor.core?.focus === 'function') {
    anyEditor.core.focus()
  } else {
    anyEditor.core?.context?.element?.wysiwyg?.focus?.()
  }
  editor.insertHTML(html, true, false)
}

export function TemplateEditor({
  content,
  onChange,
  insertToken,
  onInsertDone,
  availableFields = [],
}: TemplateEditorProps) {
  const { darkMode } = useAppStore()
  const [paperLight, setPaperLight] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const editorRef = useRef<SunEditorInstance | null>(null)
  const onChangeRef = useRef(onChange)
  const lastHtmlRef = useRef(content)
  const isSyncingRef = useRef(false)

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => {
    if (!textareaRef.current) return

    const editor = suneditor.create(textareaRef.current, {
      plugins: plugins as any,
      lang: es as any,
      width: '100%',
      height: '100%',
      minHeight: '380px',
      defaultTag: 'p',
      fontSizeUnit: 'pt',
      font: [
        'Arial',
        'Calibri',
        'Georgia',
        'Helvetica',
        'Times New Roman',
        'Trebuchet MS',
        'Verdana',
        'Courier New',
      ],
      fontSize: [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 36, 48],
      colorList: [
        '#111827', '#334155', '#64748b', '#94a3b8', '#ffffff',
        '#dc2626', '#ea580c', '#d97706', '#16a34a', '#0284c7',
        '#2563eb', '#4f46e5', '#7c3aed', '#db2777', '#003366',
        '#fee2e2', '#fef3c7', '#dcfce7', '#dbeafe', '#ede9fe',
      ],
      lineHeights: [
        { text: '1.0', value: 1 },
        { text: '1.15', value: 1.15 },
        { text: '1.5', value: 1.5 },
        { text: '1.75', value: 1.75 },
        { text: '2.0', value: 2 },
      ],
      defaultStyle:
        'font-family: Arial, Helvetica, sans-serif; font-size: 11pt; line-height: 1.5;',
      placeholder:
        'Escribe la plantilla… Inserta campos, tablas, imágenes, saltos de línea, QR o códigos de barras.',
      strictMode: false,
      addTagsWhitelist: '*',
      attributesWhitelist: {
        all: 'style|class|data-.+',
      },
      pasteTagsWhitelist:
        'p|div|span|br|hr|h[1-6]|strong|b|em|i|u|s|sub|sup|ul|ol|li|table|thead|tbody|tr|th|td|img|a|blockquote',
      buttonList: [
        ['undo', 'redo'],
        ['font', 'fontSize', 'formatBlock'],
        ['bold', 'underline', 'italic', 'strike', 'subscript', 'superscript'],
        ['fontColor', 'hiliteColor'],
        ['removeFormat'],
        ['align', 'lineHeight', 'horizontalRule', 'list', 'outdent', 'indent'],
        ['table', 'link', 'image'],
        ['fullScreen', 'showBlocks'],
      ],
    })

    editorRef.current = editor

    if (content) {
      isSyncingRef.current = true
      lastHtmlRef.current = content
      editor.setContents(content)
      isSyncingRef.current = false
    }

    editor.onChange = (contents: string) => {
      if (isSyncingRef.current) return
      if (contents === lastHtmlRef.current) return
      lastHtmlRef.current = contents
      onChangeRef.current(contents)
    }

    return () => {
      editorRef.current = null
      editor.destroy()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const editor = editorRef.current
    if (!editor) return
    if (content === lastHtmlRef.current) return
    isSyncingRef.current = true
    lastHtmlRef.current = content
    editor.setContents(content || '')
    isSyncingRef.current = false
  }, [content])

  useEffect(() => {
    const editor = editorRef.current
    if (!editor || !insertToken) return

    let tokenHtml = ''
    if (insertToken.startsWith('qr:')) {
      tokenHtml = `{{qr:${insertToken.slice(3)}}}`
    } else if (insertToken.startsWith('barcode:')) {
      tokenHtml = `{{barcode:${insertToken.slice(8)}}}`
    } else {
      tokenHtml = `{{${insertToken}}}`
    }

    focusAndInsert(editor, tokenHtml)
    onInsertDone?.()
  }, [insertToken, onInsertDone])

  const insertLineBreak = () => {
    const editor = editorRef.current
    if (!editor) return
    focusAndInsert(editor, '<br>')
  }

  const insertQrPrompt = () => {
    const editor = editorRef.current
    if (!editor) return
    const field = prompt(
      'Campo para el QR (ej: expediente, dni):',
      availableFields[0] || 'expediente'
    )?.trim()
    if (!field) return
    focusAndInsert(editor, `{{qr:${field}}}`)
  }

  const insertBarcodePrompt = () => {
    const editor = editorRef.current
    if (!editor) return
    const field = prompt(
      'Campo para el código de barras (ej: expediente, dni):',
      availableFields[0] || 'expediente'
    )?.trim()
    if (!field) return
    focusAndInsert(editor, `{{barcode:${field}}}`)
  }

  return (
    <div className="flex flex-col h-full border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-950">
      <div className="flex flex-wrap items-center gap-1.5 px-2.5 py-1.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 shrink-0">
        <button
          type="button"
          onClick={insertLineBreak}
          title="Insertar salto de línea (<br>) · También Shift + Enter"
          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
        >
          <CornerDownLeft size={14} />
          Salto de línea
        </button>
        <span className="w-px h-4 bg-slate-200 dark:bg-slate-700" />
        <button
          type="button"
          onClick={insertQrPrompt}
          title="Insertar código QR"
          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
        >
          <QrCode size={14} />
          Insertar QR
        </button>
        <button
          type="button"
          onClick={insertBarcodePrompt}
          title="Insertar código de barras"
          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
        >
          <Barcode size={14} />
          Código de barras
        </button>
        <div className="ml-auto flex items-center gap-2">
          {darkMode && (
            <button
              type="button"
              onClick={() => setPaperLight((v) => !v)}
              title={paperLight ? 'Usar lienzo oscuro' : 'Ver lienzo como papel blanco'}
              className={clsx(
                'inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs border transition-colors',
                paperLight
                  ? 'border-brand-300 bg-brand-50 text-brand-700 dark:border-brand-700 dark:bg-brand-950 dark:text-brand-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
              )}
            >
              {paperLight ? <Moon size={13} /> : <FileText size={13} />}
              {paperLight ? 'Lienzo oscuro' : 'Papel claro'}
            </button>
          )}
          <span className="text-[11px] text-slate-400 hidden sm:inline">
            Shift + Enter para salto de línea
          </span>
        </div>
      </div>

      <div
        className={clsx(
          'flex-1 min-h-0 flex flex-col suneditor-host',
          paperLight && 'se-paper-light'
        )}
      >
        <textarea ref={textareaRef} className="hidden" />
      </div>
    </div>
  )
}
