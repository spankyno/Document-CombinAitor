import { useEffect, useRef, useState } from 'react'
import { useAppStore } from '../stores/appStore'
import {
  FileSpreadsheet,
  FileText,
  Eye,
  ShieldCheck,
  Download,
  QrCode,
  Table2,
  Image as ImageIcon,
  Calculator,
  WifiOff,
  ChevronDown,
  ExternalLink,
  Mail,
  Globe,
} from 'lucide-react'
import clsx from 'clsx'

const FEATURES = [
  {
    icon: FileSpreadsheet,
    title: 'Importación Excel / CSV',
    body: 'Detecta hojas, tipos de columna y encabezados. Edita registros y mapea columnas a campos de plantilla con sinónimos en español.',
  },
  {
    icon: FileText,
    title: 'Editor SunEditor',
    body: 'Plantillas WYSIWYG con fuentes, tamaños, colores, saltos de línea, tablas, imágenes, campos {{variable}}, condiciones y filtros.',
  },
  {
    icon: Calculator,
    title: 'Cálculos y texto',
    body: 'Expresiones como {{importe * 1.21}} y concatenación {{nombre & " " & apellidos}}.',
  },
  {
    icon: QrCode,
    title: 'QR y códigos de barras',
    body: 'Genera {{qr:expediente}} y {{barcode:codigo}} a partir de tus datos en la vista previa y en el PDF.',
  },
  {
    icon: Eye,
    title: 'Vista previa A4',
    body: 'Navega entre registros y comprueba el documento final antes de generar.',
  },
  {
    icon: ShieldCheck,
    title: 'Validación',
    body: 'Detecta vacíos, formatos incorrectos y posibles duplicados. Excluye filas problemáticas.',
  },
  {
    icon: Download,
    title: 'Generación masiva',
    body: 'ZIP (un PDF por registro), PDF combinado multipágina o documento individual, con nombres personalizados.',
  },
  {
    icon: WifiOff,
    title: '100 % local y PWA',
    body: 'Los datos no salen del navegador. Instalable y usable offline tras la primera carga.',
  },
]

const STACK = [
  { name: 'React 18 + TypeScript', role: 'UI tipada y componentes' },
  { name: 'Vite', role: 'Build y desarrollo rápidos' },
  { name: 'Tailwind CSS', role: 'Diseño responsive y temas' },
  { name: 'Zustand', role: 'Estado y persistencia local' },
  { name: 'SunEditor', role: 'Editor de plantillas enriquecido' },
  { name: 'SheetJS + PapaParse', role: 'Excel y CSV' },
  { name: 'jsPDF + html2canvas', role: 'Generación de PDF' },
  { name: 'JSZip + FileSaver', role: 'Descargas ZIP' },
  { name: 'qrcode + JsBarcode', role: 'QR y códigos de barras' },
  { name: 'Service Worker', role: 'PWA offline' },
]

const USE_CASES = [
  { label: 'Contratos', icon: FileText },
  { label: 'Certificados', icon: ShieldCheck },
  { label: 'Facturas', icon: Table2 },
  { label: 'Cartas', icon: Mail },
  { label: 'Notificaciones', icon: Eye },
  { label: 'Credenciales', icon: ImageIcon },
]

function useReveal<T extends HTMLElement>() {
  const ref = useRef<T | null>(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setVisible(true)
          io.disconnect()
        }
      },
      { threshold: 0.12 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return { ref, visible }
}

function Reveal({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  const { ref, visible } = useReveal<HTMLDivElement>()
  return (
    <div
      ref={ref}
      className={clsx(
        'transition-all duration-700 ease-out',
        visible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-6 scale-[0.98]',
        className
      )}
    >
      {children}
    </div>
  )
}

function Accordion({
  title,
  children,
  defaultOpen = false,
}: {
  title: string
  children: React.ReactNode
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="border-b border-slate-200 dark:border-slate-800">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-4 py-4 text-left"
      >
        <span className="font-medium text-slate-800 dark:text-slate-100">{title}</span>
        <ChevronDown
          size={18}
          className={clsx(
            'text-slate-400 transition-transform shrink-0',
            open && 'rotate-180'
          )}
        />
      </button>
      <div
        className={clsx(
          'overflow-hidden transition-all duration-300',
          open ? 'max-h-[800px] pb-4 opacity-100' : 'max-h-0 opacity-0'
        )}
      >
        <div className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          {children}
        </div>
      </div>
    </div>
  )
}

export function AboutView() {
  const { setView } = useAppStore()

  return (
    <div className="h-full overflow-y-auto">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-50 via-white to-brand-50 dark:from-slate-950 dark:via-slate-900 dark:to-brand-950/40">
        <div className="max-w-5xl mx-auto px-4 pt-10 pb-12">
          <Reveal>
            <p className="text-xs font-semibold tracking-widest uppercase text-brand-600 dark:text-brand-400 mb-3">
              Plantillas + datos = documentos reales
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white mb-4">
              Document CombinAitor
            </h1>
            <p className="text-lg text-slate-600 dark:text-slate-300 max-w-2xl mb-6">
              Convierte Excel o CSV en documentos PDF personalizados, de forma
              individual o masiva, sin subir tus datos a ningún servidor.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setView('projects')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 shadow-sm"
              >
                Ir a proyectos
              </button>
              <a
                href="https://aitorsanchez.pages.dev/contacto/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Contacto <ExternalLink size={14} />
              </a>
            </div>
          </Reveal>

          <Reveal className="mt-8">
            <img
              src="/og-image.png"
              width={1200}
              height={630}
              alt="Document CombinAitor — de datos a documentos profesionales"
              className="w-full max-w-lg h-auto rounded-2xl shadow-soft border border-slate-200/80 dark:border-slate-700 object-contain"
              loading="lazy"
              decoding="async"
            />
          </Reveal>
        </div>
      </section>

      {/* Horizontal scroll use cases */}
      <section className="py-10 border-y border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="max-w-5xl mx-auto px-4 mb-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
            Casos de uso
          </h2>
        </div>
        <div className="overflow-x-auto pb-2 snap-x snap-mandatory">
          <div className="flex gap-3 px-4 min-w-max max-w-5xl mx-auto sm:px-[max(1rem,calc((100vw-64rem)/2+1rem))]">
            {USE_CASES.map(({ label, icon: Icon }) => (
              <div
                key={label}
                className="snap-start w-40 shrink-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-4 flex flex-col items-center gap-2 text-center"
              >
                <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950 text-brand-600 dark:text-brand-400 flex items-center justify-center">
                  <Icon size={20} />
                </div>
                <span className="text-sm font-medium">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features accordion full width */}
      <section className="py-12">
        <div className="max-w-3xl mx-auto px-4">
          <Reveal>
            <h2 className="text-2xl font-semibold mb-2">Características</h2>
            <p className="text-sm text-slate-500 mb-6">
              Todo lo necesario para un flujo de combinación de correspondencia
              moderno, privado y usable.
            </p>
          </Reveal>
          <Reveal>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5">
              {FEATURES.map((f, i) => (
                <Accordion key={f.title} title={f.title} defaultOpen={i === 0}>
                  <div className="flex gap-3">
                    <f.icon size={18} className="text-brand-500 shrink-0 mt-0.5" />
                    <p>{f.body}</p>
                  </div>
                </Accordion>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Stack */}
      <section className="py-12 bg-slate-50 dark:bg-slate-900/50">
        <div className="max-w-5xl mx-auto px-4">
          <Reveal>
            <h2 className="text-2xl font-semibold mb-2">Stack tecnológico</h2>
            <p className="text-sm text-slate-500 mb-8">
              Tecnologías modernas, mantenibles y sin servicios de pago
              obligatorios.
            </p>
          </Reveal>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {STACK.map((s, i) => (
              <Reveal key={s.name}>
                <div
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 h-full"
                  style={{ transitionDelay: `${i * 40}ms` }}
                >
                  <p className="font-medium text-sm">{s.name}</p>
                  <p className="text-xs text-slate-500 mt-1">{s.role}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Privacy & local */}
      <section className="py-12">
        <div className="max-w-3xl mx-auto px-4">
          <Reveal>
            <h2 className="text-2xl font-semibold mb-3">Privacidad por diseño</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
              Excel, CSV y PDF se procesan en tu navegador. No hay cuenta ni
              backend de documentos. El almacenamiento de proyectos usa
              localStorage del dispositivo.
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-6">
              El sitio puede usar un script de analítica propia (visitas,
              navegador, página) descrito en la política de privacidad. No se
              venden datos ni se hace publicidad comportamental.
            </p>
            <button
              type="button"
              onClick={() => setView('privacy')}
              className="text-sm font-medium text-brand-600 dark:text-brand-400 hover:underline"
            >
              Leer política de privacidad →
            </button>
          </Reveal>
        </div>
      </section>

      {/* Author */}
      <section className="py-12 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="max-w-3xl mx-auto px-4">
          <Reveal>
            <h2 className="text-2xl font-semibold mb-3">Autor</h2>
            <p className="text-slate-800 dark:text-slate-100 font-medium">
              Aitor Sánchez Gutiérrez
            </p>
            <p className="text-sm text-slate-500 mt-1 mb-6">
              Desarrollo de herramientas web orientadas a productividad y
              privacidad.
            </p>
            <div className="flex flex-wrap gap-3 text-sm">
              <a
                href="https://aitorsanchez.pages.dev/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Globe size={14} /> Blog
              </a>
              <a
                href="https://aitorhub.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <ExternalLink size={14} /> Aitor Hub
              </a>
              <a
                href="https://aitorsanchez.pages.dev/contacto/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Mail size={14} /> Contacto
              </a>
              <a
                href="mailto:blog.cottage627@passinbox.com"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Mail size={14} /> Email
              </a>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  )
}
