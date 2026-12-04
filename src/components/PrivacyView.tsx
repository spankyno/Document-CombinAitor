import { useAppStore } from '../stores/appStore'

export function PrivacyView() {
  const { setView } = useAppStore()

  return (
    <div className="h-full overflow-y-auto">
      <article className="max-w-3xl mx-auto px-4 py-10 text-slate-700 dark:text-slate-300">
        <button
          type="button"
          onClick={() => setView('about')}
          className="text-sm text-brand-600 dark:text-brand-400 hover:underline mb-6 not-prose"
        >
          ← Volver a Acerca de
        </button>

        <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">Política de Privacidad</h1>
        <p className="text-slate-500">Última actualización: 25/11/2026</p>

        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mt-8 mb-3">1. Responsable del tratamiento</h2>
        <p className="text-sm leading-relaxed mb-3">
          El responsable del tratamiento de los datos personales es:
        </p>
        <p className="text-sm leading-relaxed mb-3">
          <strong className="text-slate-900 dark:text-white">Aitor Sánchez Gutiérrez</strong>
          <br />
          Correo:{' '}
          <a className="text-brand-600 dark:text-brand-400 hover:underline" href="mailto:blog.cottage627@passinbox.com">
            blog.cottage627@passinbox.com
          </a>
          <br />
          Sitio web:{' '}
          <a
            href="https://aitorsanchez.pages.dev/contacto"
            target="_blank"
            rel="noopener noreferrer"
          >
            https://aitorsanchez.pages.dev/contacto
          </a>
        </p>

        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mt-8 mb-3">2. Datos que recogemos</h2>
        <p className="text-sm leading-relaxed mb-3">
          Cuando visitas este sitio web, se recoge la siguiente información
          mediante el script de analítica privada alojado en Cloudflare Workers:
        </p>
        <ul className="list-disc pl-5 text-sm space-y-1 mb-3">
          <li>Dirección IP</li>
          <li>Navegador y sistema operativo (extraídos del User-Agent)</li>
          <li>URL de la página visitada</li>
          <li>Fecha y hora de la visita / última actividad</li>
          <li>
            Identificador de sesión generado a partir de un hash (SHA-256 de{' '}
            <code className="text-xs bg-slate-100 dark:bg-slate-800 px-1 rounded">app_id + IP + User-Agent</code>)
          </li>
        </ul>
        <p className="text-sm leading-relaxed mb-3">
          No se recogen nombres, correos electrónicos, datos de formularios ni
          ninguna otra información identificativa directa, salvo que el usuario
          la facilite voluntariamente a través de formularios de contacto u
          otros medios.
        </p>
        <p className="text-sm leading-relaxed mb-3">
          <strong className="text-slate-900 dark:text-white">Document CombinAitor</strong> procesa Excel, CSV y PDF{' '}
          <em>únicamente en tu navegador</em>. Esos archivos no se envían a
          servidores del responsable ni a terceros.
        </p>

        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mt-8 mb-3">3. Finalidad del tratamiento</h2>
        <ul className="list-disc pl-5 text-sm space-y-1 mb-3">
          <li>
            Elaborar estadísticas de uso del sitio web (visitas, páginas,
            navegadores, sistemas operativos y países de origen).
          </li>
          <li>Detectar y prevenir abusos o usos indebidos.</li>
          <li>Mejorar el funcionamiento y la experiencia del sitio.</li>
        </ul>
        <p className="text-sm leading-relaxed mb-3">No se utilizan con fines publicitarios ni se venden a terceros.</p>

        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mt-8 mb-3">4. Base legal</h2>
        <p className="text-sm leading-relaxed mb-3">
          El tratamiento se basa en el <strong className="text-slate-900 dark:text-white">interés legítimo</strong> del
          responsable (artículo 6.1.f del RGPD) para conocer el uso de su sitio
          web y mejorar el servicio, siempre que no prevalezcan los derechos e
          intereses del interesado.
        </p>

        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mt-8 mb-3">5. Conservación de los datos</h2>
        <p className="text-sm leading-relaxed mb-3">
          Los datos de visitas se conservan durante el tiempo necesario para
          cumplir las finalidades descritas y, como máximo,{' '}
          <strong className="text-slate-900 dark:text-white">24 meses</strong> desde la última actividad registrada.
          Transcurrido ese plazo se eliminan o se anonimizan de forma
          irreversible.
        </p>

        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mt-8 mb-3">6. Destinatarios y encargados del tratamiento</h2>
        <p className="text-sm leading-relaxed mb-3">
          Los datos de analítica se almacenan y procesan en la infraestructura
          de <strong className="text-slate-900 dark:text-white">Cloudflare, Inc.</strong> (Workers y base de datos D1),
          que actúa como encargado del tratamiento, con las garantías adecuadas
          conforme al RGPD.
        </p>
        <p className="text-sm leading-relaxed mb-3">
          No se ceden datos a otros terceros, salvo obligación legal.
        </p>

        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mt-8 mb-3">7. Transferencias internacionales</h2>
        <p className="text-sm leading-relaxed mb-3">
          Cloudflare tiene servidores en Estados Unidos y en otros países. Las
          transferencias se realizan con las garantías previstas en el RGPD
          (Cláusulas Contractuales Tipo de la Comisión Europea y medidas
          complementarias).
        </p>

        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mt-8 mb-3">8. Derechos de los interesados</h2>
        <p className="text-sm leading-relaxed mb-3">Puedes ejercer en cualquier momento:</p>
        <ul className="list-disc pl-5 text-sm space-y-1 mb-3">
          <li>Acceso</li>
          <li>Rectificación</li>
          <li>Supresión («derecho al olvido»)</li>
          <li>Limitación del tratamiento</li>
          <li>Oposición</li>
          <li>Portabilidad</li>
        </ul>
        <p className="text-sm leading-relaxed mb-3">
          Envía un correo a{' '}
          <a className="text-brand-600 dark:text-brand-400 hover:underline" href="mailto:blog.cottage627@passinbox.com">
            blog.cottage627@passinbox.com
          </a>{' '}
          indicando el derecho que deseas ejercer y la información necesaria
          para localizar tus datos (por ejemplo, IP o periodo aproximado de la
          visita).
        </p>
        <p className="text-sm leading-relaxed mb-3">
          También puedes reclamar ante la Agencia Española de Protección de
          Datos (
          <a className="text-brand-600 dark:text-brand-400 hover:underline" href="https://www.aepd.es/" target="_blank" rel="noopener noreferrer">
            www.aepd.es
          </a>
          ).
        </p>

        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mt-8 mb-3">9. Cookies y tecnologías similares</h2>
        <p className="text-sm leading-relaxed mb-3">
          Este sitio utiliza un script de seguimiento propio cargado desde el
          dominio del panel de analítica. No instala cookies de terceros ni
          realiza seguimiento publicitario.
        </p>
        <p className="text-sm leading-relaxed mb-3">
          Los proyectos de Document CombinAitor se guardan en{' '}
          <code className="text-xs bg-slate-100 dark:bg-slate-800 px-1 rounded">localStorage</code> del navegador (datos locales del usuario, no
          enviados al servidor de analítica).
        </p>

        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mt-8 mb-3">10. Seguridad</h2>
        <p className="text-sm leading-relaxed mb-3">
          Se aplican medidas técnicas y organizativas adecuadas para proteger
          los datos (API keys de alta entropía, sentencias preparadas, rate
          limiting y cabeceras de seguridad, entre otras).
        </p>

        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mt-8 mb-3">11. Cambios en la política</h2>
        <p className="text-sm leading-relaxed mb-3">
          Nos reservamos el derecho a modificar esta Política de Privacidad.
          La versión actualizada se publicará en esta página con la fecha de
          la última revisión.
        </p>
      </article>
    </div>
  )
}
