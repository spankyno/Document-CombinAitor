import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import TextAlign from '@tiptap/extension-text-align'
import Placeholder from '@tiptap/extension-placeholder'
import Image from '@tiptap/extension-image'
import Table from '@tiptap/extension-table'
import TableRow from '@tiptap/extension-table-row'
import TableCell from '@tiptap/extension-table-cell'
import TableHeader from '@tiptap/extension-table-header'
import { useEffect, useCallback, useRef } from 'react'
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Undo2,
  Redo2,
  Heading2,
  Pilcrow,
  Table as TableIcon,
  Image as ImageIcon,
  QrCode,
  Barcode,
  Trash2,
  Plus,
  Minus,
} from 'lucide-react'
import clsx from 'clsx'

interface TemplateEditorProps {
  content: string
  onChange: (html: string) => void
  insertToken?: string | null
  onInsertDone?: () => void
  availableFields?: string[]
}

export function TemplateEditor({
  content,
  onChange,
  insertToken,
  onInsertDone,
  availableFields = [],
}: TemplateEditorProps) {
  const fileRef = useRef<HTMLInputElement>(null)

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Placeholder.configure({
        placeholder:
          'Escribe la plantilla… Inserta campos, tablas, imagenes, QR o codigos de barras.',
      }),
      Image.configure({
        inline: true,
        allowBase64: true,
        HTMLAttributes: { class: 'editor-image' },
      }),
      Table.configure({
        resizable: true,
        HTMLAttributes: { class: 'editor-table' },
      }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content,
    editorProps: {
      attributes: {
        class:
          'ProseMirror focus:outline-none min-h-[420px] px-6 py-4 text-[15px] leading-relaxed text-slate-800 dark:text-slate-100',
      },
    },
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getHTML())
    },
  })

  useEffect(() => {
    if (!editor) return
    const current = editor.getHTML()
    if (content && content !== current && !editor.isFocused) {
      editor.commands.setContent(content, false)
    }
  }, [content, editor])

  useEffect(() => {
    if (!editor || !insertToken) return
    if (insertToken.startsWith('qr:')) {
      const field = insertToken.slice(3)
      editor
        .chain()
        .focus()
        .insertContent(
          `<span class="merge-field merge-qr" data-field="qr:${field}">{{qr:${field}}}</span>\u00A0`
        )
        .run()
    } else if (insertToken.startsWith('barcode:')) {
      const field = insertToken.slice(8)
      editor
        .chain()
        .focus()
        .insertContent(
          `<span class="merge-field merge-barcode" data-field="barcode:${field}">{{barcode:${field}}}</span>\u00A0`
        )
        .run()
    } else {
      editor
        .chain()
        .focus()
        .insertContent(
          `<span class="merge-field" data-field="${insertToken}">{{${insertToken}}}</span>\u00A0`
        )
        .run()
    }
    onInsertDone?.()
  }, [insertToken, editor, onInsertDone])

  const onImageFile = (file: File) => {
    if (!editor) return
    const reader = new FileReader()
    reader.onload = () => {
      const src = reader.result as string
      editor.chain().focus().setImage({ src, alt: file.name }).run()
    }
    reader.readAsDataURL(file)
  }

  const insertQrPrompt = () => {
    if (!editor) return
    const field =
      availableFields[0] ||
      prompt('Campo para el QR (ej: expediente, dni):', 'expediente')
    if (!field) return
    editor
      .chain()
      .focus()
      .insertContent(
        `<span class="merge-field merge-qr" data-field="qr:${field}">{{qr:${field}}}</span>\u00A0`
      )
      .run()
  }

  const insertBarcodePrompt = () => {
    if (!editor) return
    const field =
      availableFields[0] ||
      prompt('Campo para el codigo de barras (ej: expediente, dni):', 'expediente')
    if (!field) return
    editor
      .chain()
      .focus()
      .insertContent(
        `<span class="merge-field merge-barcode" data-field="barcode:${field}">{{barcode:${field}}}</span>\u00A0`
      )
      .run()
  }

  const btn = useCallback(
    (
      active: boolean,
      onClick: () => void,
      icon: React.ReactNode,
      title: string,
      disabled = false
    ) => (
      <button
        type="button"
        title={title}
        disabled={disabled}
        onClick={onClick}
        className={clsx(
          'p-1.5 rounded-md transition-colors disabled:opacity-40',
          active
            ? 'bg-brand-100 text-brand-700 dark:bg-brand-900 dark:text-brand-300'
            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
        )}
      >
        {icon}
      </button>
    ),
    []
  )

  if (!editor) return null

  const inTable = editor.isActive('table')

  return (
    <div className="flex flex-col h-full border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-950">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) onImageFile(f)
          e.target.value = ''
        }}
      />

      <div className="flex flex-wrap items-center gap-0.5 px-2 py-1.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 shrink-0">
        {btn(false, () => editor.chain().focus().undo().run(), <Undo2 size={16} />, 'Deshacer')}
        {btn(false, () => editor.chain().focus().redo().run(), <Redo2 size={16} />, 'Rehacer')}
        <span className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />
        {btn(
          editor.isActive('heading', { level: 2 }),
          () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
          <Heading2 size={16} />,
          'Titulo'
        )}
        {btn(
          editor.isActive('paragraph'),
          () => editor.chain().focus().setParagraph().run(),
          <Pilcrow size={16} />,
          'Parrafo'
        )}
        <span className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />
        {btn(
          editor.isActive('bold'),
          () => editor.chain().focus().toggleBold().run(),
          <Bold size={16} />,
          'Negrita'
        )}
        {btn(
          editor.isActive('italic'),
          () => editor.chain().focus().toggleItalic().run(),
          <Italic size={16} />,
          'Cursiva'
        )}
        {btn(
          editor.isActive('underline'),
          () => editor.chain().focus().toggleUnderline().run(),
          <UnderlineIcon size={16} />,
          'Subrayado'
        )}
        <span className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />
        {btn(
          editor.isActive('bulletList'),
          () => editor.chain().focus().toggleBulletList().run(),
          <List size={16} />,
          'Lista'
        )}
        {btn(
          editor.isActive('orderedList'),
          () => editor.chain().focus().toggleOrderedList().run(),
          <ListOrdered size={16} />,
          'Lista numerada'
        )}
        <span className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />
        {btn(
          editor.isActive({ textAlign: 'left' }),
          () => editor.chain().focus().setTextAlign('left').run(),
          <AlignLeft size={16} />,
          'Izquierda'
        )}
        {btn(
          editor.isActive({ textAlign: 'center' }),
          () => editor.chain().focus().setTextAlign('center').run(),
          <AlignCenter size={16} />,
          'Centro'
        )}
        {btn(
          editor.isActive({ textAlign: 'right' }),
          () => editor.chain().focus().setTextAlign('right').run(),
          <AlignRight size={16} />,
          'Derecha'
        )}
        <span className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />
        {btn(
          inTable,
          () =>
            editor
              .chain()
              .focus()
              .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
              .run(),
          <TableIcon size={16} />,
          'Insertar tabla 3x3'
        )}
        {btn(
          false,
          () => editor.chain().focus().addColumnAfter().run(),
          <Plus size={14} />,
          'Anadir columna',
          !inTable
        )}
        {btn(
          false,
          () => editor.chain().focus().deleteColumn().run(),
          <Minus size={14} />,
          'Eliminar columna',
          !inTable
        )}
        {btn(
          false,
          () => editor.chain().focus().addRowAfter().run(),
          <Plus size={14} />,
          'Anadir fila',
          !inTable
        )}
        {btn(
          false,
          () => editor.chain().focus().deleteRow().run(),
          <Minus size={14} />,
          'Eliminar fila',
          !inTable
        )}
        {btn(
          false,
          () => editor.chain().focus().deleteTable().run(),
          <Trash2 size={14} />,
          'Eliminar tabla',
          !inTable
        )}
        <span className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />
        {btn(
          false,
          () => fileRef.current?.click(),
          <ImageIcon size={16} />,
          'Insertar imagen / logo'
        )}
        {btn(false, insertQrPrompt, <QrCode size={16} />, 'Insertar codigo QR')}
        {btn(false, insertBarcodePrompt, <Barcode size={16} />, 'Insertar codigo de barras')}
      </div>

      <div className="flex-1 overflow-y-auto">
        <EditorContent editor={editor} />
      </div>
    </div>
  )
}
