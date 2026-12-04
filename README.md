# Document CombinAitor

**Generador profesional de documentos personalizados** — alternativa moderna a la combinación de correspondencia de Microsoft Word.

Aplicación web 100 % local (navegador): importa Excel/CSV, diseña o elige plantillas con campos `{{variable}}`, previsualiza, valida y genera PDFs individuales, en ZIP o combinados. Sin cuentas, sin servidores externos, sin APIs de pago.

## Características

- **Proyectos** con guardado automático en el navegador (localStorage)
- **Importación** de Excel (`.xlsx` / `.xls`) y CSV (detección de hojas, tipos y encabezados)
- **Tabla editable** de datos + mapeo de columnas → campos de plantilla (sinónimos en español)
- **Biblioteca de plantillas** prediseñadas (carta, certificado, factura, notificación, etc.)
- **Editor SunEditor** (WYSIWYG): fuentes, tamaños, colores, saltos de línea, negrita, listas, alineación, **tablas**, **imágenes/logos**, deshacer/rehacer
- **Campos variables** `{{nombre}}`, condiciones `{{#if}}…{{/if}}`, filtros `upper` / `lower` / `default`
- **Códigos QR** desde campos: `{{qr:expediente}}`
- **Códigos de barras** (CODE128, etc.): `{{barcode:expediente}}` o `{{barcode:ean|EAN13}}`
- **Campos calculados**: `{{importe * 1.21}}`, `{{cantidad + 10}}`
- **Concatenación de texto**: `{{nombre & " " & apellidos}}`
- **Vista previa** en tiempo real (página A4) con navegación y búsqueda de registros
- **Validación** de campos vacíos, formatos y posibles duplicados, con exclusión de filas
- **Generación masiva** de PDF por lotes:
  - ZIP (un PDF por registro)
  - PDF combinado multipágina
  - Documento individual
- **Nombres de archivo** personalizados con variables (`Carta_{{nombre}}_{{expediente}}.pdf`)
- **Modo claro / oscuro**, interfaz responsive y flujo guiado por asistente
- Procesamiento local — los archivos nunca salen del dispositivo

## Limitaciones y capacidad

### Almacenamiento (localStorage)

Los proyectos se guardan en **localStorage** (límite típico del origen: ~5 MB).

| Registros por proyecto | Recomendación |
|------------------------|---------------|
| **&lt; 500** | localStorage suele bastar |
| **500 – 1.500** | Zona gris: vigilar tamaño del proyecto y logos en base64 |
| **&gt; 1.500 – 2.000** | Conviene migrar a **IndexedDB** |
| **&gt; 5.000** | IndexedDB casi obligatorio; revisar también la generación |

- Un registro con 10–15 campos: aprox. 0,3–1 KB en JSON.
- Logos e imágenes en base64 dentro de la plantilla reducen el margen disponible.
- **Regla práctica:** si un proyecto (datos + plantilla) se acerca a ~2–3 MB en JSON, pasar a IndexedDB.

### Generación de PDF

No hay un contador máximo fijo. El techo lo marcan la **memoria del navegador**, el **tiempo** y el diseño actual del motor (html2canvas + jsPDF en el hilo principal, lotes de 2 documentos, sin Web Workers).

| Modo | Rango razonable (equipo medio) | A partir de aquí suelen aparecer problemas |
|------|--------------------------------|--------------------------------------------|
| **ZIP** (PDF sueltos) | **50 – 200** documentos | 300–500+: picos de memoria, pestaña lenta o cierre |
| **PDF combinado** | **20 – 80** documentos | 100–150+: un PDF muy grande en RAM; más frágil que el ZIP |
| **Calidad alta** | Reduce esos números ~30–50 % | Canvas a escala 2× consume mucho más |

En un equipo potente y con plantillas simples (poco HTML, sin imágenes grandes) a veces se pueden generar varios cientos en modo ZIP. Con plantillas pesadas (logos, tablas, QR) el límite baja.

**Qué suele fallar primero**

1. Memoria (canvas + blobs + ZIP o PDF combinado)
2. Interfaz congelada (todo en el hilo principal)
3. Tiempo (minutos con cientos de documentos)

El modo **PDF combinado** procesa de uno en uno, libera canvas tras cada página y usa escala/JPEG más bajos para reducir picos de memoria. Aun así, para volúmenes muy altos el modo ZIP sigue siendo preferible. Para cientos/miles de forma habitual harían falta Web Workers e IndexedDB.

## Requisitos

- Node.js 18+ (recomendado 20+)
- npm 9+ o pnpm / yarn

## Instalación y ejecución

```bash
cd document-combinaitor
npm install --registry https://registry.npmjs.org/
npm run dev
```

Abre `http://localhost:5173`.

### Build de producción (estático, listo para Cloudflare Pages / Netlify / Vercel)

```bash
npm run build
```

La carpeta `dist/` contiene la aplicación estática. En Cloudflare Pages:

- Build command: `npm run build`
- Output directory: `dist`
- Framework preset: Vite

## Flujo de uso

1. **Crear proyecto**
2. **Importar** Excel o CSV
3. **Mapear** columnas a campos `{{nombre}}`, `{{expediente}}`, …
4. **Elegir o editar** plantilla (campos, tablas, imágenes, QR)
5. **Vista previa** con datos reales
6. **Validar** (y excluir filas problemáticas si hace falta)
7. **Configurar** exportación (ZIP / combinado / individual, patrón de nombre)
8. **Generar** y descargar

## Sintaxis de plantillas

```
{{nombre}}
{{apellidos}}
{{fecha}}
{{importe}}

{{#if importe > 1000}}
  <p>Importe elevado. Se requiere autorización.</p>
{{else}}
  <p>Importe estándar.</p>
{{/if}}

{{nombre | upper}}
{{ciudad | default:No especificada}}

{{qr:expediente}}
{{barcode:expediente}}
{{barcode:codigo|CODE128}}
{{importe * 1.21}}
{{base + iva}}
{{nombre & " " & apellidos}}
```

Los campos no mapeados aparecen resaltados en la vista previa. Los códigos QR se generan a partir del valor del campo indicado.

## Estructura del código

```
src/
  components/     # UI (Sidebar, datos, plantilla SunEditor, preview, generate…)
  stores/         # Zustand + persistencia local
  lib/            # Importación, motor de merge (QR), PDF, validación
  templates/      # Plantillas prediseñadas
  types/          # TypeScript
```

## Privacidad

Todo el procesamiento (lectura de Excel/CSV, renderizado de plantillas y generación de PDF) ocurre en el navegador. No hay backend ni llamadas a servicios externos de IA o de documentos.

## PWA / Offline

Incluye `manifest.json` y un service worker mínimo. Las funcionalidades principales (proyectos ya cargados, generación) funcionan sin red una vez cargada la aplicación.

## Tests

```bash
npm test
```

Cubre el motor de merge (cálculos, concatenación, condiciones) y la importación CSV.

## Roadmap / extensiones posibles

- IndexedDB para proyectos con muchos registros
- Web Workers para lotes muy grandes y UI más fluida
- Filas de tabla dinámicas (detalle por registro hijo)

## Licencia

Uso libre para proyectos personales y comerciales. Sin garantías.
