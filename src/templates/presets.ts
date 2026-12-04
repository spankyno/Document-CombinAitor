import type { TemplatePreset } from '../types'

export const TEMPLATE_PRESETS: TemplatePreset[] = [
  {
    id: 'carta-formal',
    name: 'Carta formal',
    description: 'Carta oficial con membrete y estructura clásica',
    category: 'Correspondencia',
    fields: ['empresa', 'direccion_empresa', 'ciudad', 'fecha', 'nombre', 'apellidos', 'direccion', 'codigo_postal', 'ciudad_destinatario', 'asunto', 'cuerpo', 'firmante', 'cargo'],
    html: `<div style="font-family: Georgia, serif; font-size: 12pt; line-height: 1.6; color: #1a1a1a;">
  <div style="text-align: right; margin-bottom: 24px;">
    <p style="margin: 0; font-weight: 600;">{{empresa}}</p>
    <p style="margin: 0; font-size: 10pt; color: #555;">{{direccion_empresa}}</p>
  </div>
  <p style="margin-bottom: 8px;">{{ciudad}}, {{fecha}}</p>
  <p style="margin-bottom: 24px;">
    <strong>{{nombre}} {{apellidos}}</strong><br/>
    {{direccion}}<br/>
    {{codigo_postal}} {{ciudad_destinatario}}
  </p>
  <p style="margin-bottom: 16px;"><strong>Asunto:</strong> {{asunto}}</p>
  <p style="margin-bottom: 12px;">Estimado/a {{nombre}}:</p>
  <p style="margin-bottom: 16px;">{{cuerpo}}</p>
  <p style="margin-bottom: 32px;">Atentamente,</p>
  <p style="margin: 0;">{{firmante}}</p>
  <p style="margin: 0; font-size: 10pt; color: #555;">{{cargo}}</p>
</div>`,
  },
  {
    id: 'comunicacion-admin',
    name: 'Comunicación administrativa',
    description: 'Notificación oficial de administración pública',
    category: 'Administración',
    fields: ['organismo', 'expediente', 'fecha', 'nombre', 'apellidos', 'dni', 'contenido'],
    html: `<div style="font-family: Arial, sans-serif; font-size: 11pt; line-height: 1.5; color: #222;">
  <div style="border-bottom: 2px solid #003366; padding-bottom: 12px; margin-bottom: 20px;">
    <p style="margin: 0; font-size: 14pt; font-weight: 700; color: #003366;">{{organismo}}</p>
    <p style="margin: 4px 0 0; font-size: 9pt; color: #666;">Comunicación oficial</p>
  </div>
  <table style="width: 100%; margin-bottom: 20px; font-size: 10pt;">
    <tr><td style="width: 140px; color: #555;">N.º expediente:</td><td><strong>{{expediente}}</strong></td></tr>
    <tr><td style="color: #555;">Fecha:</td><td>{{fecha}}</td></tr>
    <tr><td style="color: #555;">Interesado/a:</td><td>{{nombre}} {{apellidos}}</td></tr>
    <tr><td style="color: #555;">DNI/NIE:</td><td>{{dni}}</td></tr>
  </table>
  <div style="margin-bottom: 24px;">{{contenido}}</div>
  <p style="margin-top: 32px; font-size: 10pt; color: #666;">Documento generado automáticamente. Para cualquier consulta, indique el número de expediente.</p>
</div>`,
  },
  {
    id: 'certificado',
    name: 'Certificado',
    description: 'Certificado o constancia formal',
    category: 'Certificados',
    fields: ['organismo', 'firmante', 'nombre', 'apellidos', 'dni', 'concepto', 'fecha'],
    html: `<div style="font-family: 'Times New Roman', serif; font-size: 12pt; line-height: 1.7; text-align: center; color: #111;">
  <p style="font-size: 16pt; font-weight: 700; letter-spacing: 2px; margin-bottom: 8px; text-transform: uppercase;">{{organismo}}</p>
  <p style="font-size: 14pt; margin-bottom: 32px; border-bottom: 1px solid #ccc; padding-bottom: 12px;">CERTIFICADO</p>
  <p style="text-align: justify; margin-bottom: 24px;">D./Dña. <strong>{{firmante}}</strong>, en calidad de representante de {{organismo}},</p>
  <p style="font-size: 13pt; font-weight: 600; margin-bottom: 24px;">CERTIFICA</p>
  <p style="text-align: justify; margin-bottom: 24px;">Que D./Dña. <strong>{{nombre}} {{apellidos}}</strong>, con DNI/NIE <strong>{{dni}}</strong>, {{concepto}}.</p>
  <p style="text-align: justify; margin-bottom: 40px;">Y para que así conste, se expide el presente certificado a {{fecha}}.</p>
  <p style="margin-top: 48px;">________________________</p>
  <p style="margin: 4px 0 0;">{{firmante}}</p>
</div>`,
  },
  {
    id: 'justificante',
    name: 'Justificante',
    description: 'Justificante de presentación o asistencia',
    category: 'Administración',
    fields: ['nombre', 'apellidos', 'dni', 'concepto', 'fecha', 'hora', 'lugar'],
    html: `<div style="font-family: Arial, sans-serif; font-size: 11pt; line-height: 1.5; color: #222; border: 1px solid #ddd; padding: 24px;">
  <p style="text-align: center; font-size: 14pt; font-weight: 700; margin-bottom: 20px;">JUSTIFICANTE</p>
  <p style="margin-bottom: 16px;">Se hace constar que <strong>{{nombre}} {{apellidos}}</strong>, con documento de identidad <strong>{{dni}}</strong>, ha {{concepto}} el día <strong>{{fecha}}</strong> a las <strong>{{hora}}</strong> en <strong>{{lugar}}</strong>.</p>
  <p style="margin-top: 32px; font-size: 10pt; color: #666;">Fecha de emisión: {{fecha}}</p>
</div>`,
  },
  {
    id: 'notificacion',
    name: 'Notificación',
    description: 'Notificación formal a destinatario',
    category: 'Correspondencia',
    fields: ['fecha', 'nombre', 'apellidos', 'direccion', 'asunto', 'contenido', 'plazo'],
    html: `<div style="font-family: Arial, sans-serif; font-size: 11pt; line-height: 1.55; color: #1a1a1a;">
  <p style="font-weight: 700; font-size: 13pt; margin-bottom: 4px;">NOTIFICACIÓN</p>
  <p style="font-size: 10pt; color: #666; margin-bottom: 20px;">Fecha: {{fecha}}</p>
  <p style="margin-bottom: 8px;"><strong>Destinatario:</strong> {{nombre}} {{apellidos}}</p>
  <p style="margin-bottom: 16px;">{{direccion}}</p>
  <p style="margin-bottom: 12px;"><strong>Asunto:</strong> {{asunto}}</p>
  <div style="margin-bottom: 20px;">{{contenido}}</div>
  <p style="font-size: 10pt; color: #555;">Plazo de respuesta: {{plazo}} días hábiles a partir de la recepción de la presente.</p>
</div>`,
  },
  {
    id: 'presupuesto',
    name: 'Presupuesto',
    description: 'Presupuesto comercial sencillo',
    category: 'Comercial',
    fields: ['numero_presupuesto', 'fecha', 'validez', 'cliente', 'concepto', 'importe', 'iva', 'total'],
    html: `<div style="font-family: Arial, sans-serif; font-size: 11pt; color: #222;">
  <div style="border-bottom: 2px solid #0c8ee9; padding-bottom: 12px; margin-bottom: 20px;">
    <p style="margin: 0; font-size: 16pt; font-weight: 700; color: #0c8ee9;">PRESUPUESTO</p>
    <p style="margin: 4px 0 0; font-size: 10pt; color: #666;">N.º {{numero_presupuesto}} · Fecha: {{fecha}} · Validez: {{validez}} días</p>
  </div>
  <p style="margin-bottom: 16px;"><strong>Cliente:</strong> {{cliente}}</p>
  <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
    <thead>
      <tr style="background: #f5f8fc;">
        <th style="text-align: left; padding: 8px; border-bottom: 1px solid #ddd;">Concepto</th>
        <th style="text-align: right; padding: 8px; border-bottom: 1px solid #ddd;">Importe</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td style="padding: 8px; border-bottom: 1px solid #eee;">{{concepto}}</td>
        <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: right;">{{importe}} €</td>
      </tr>
    </tbody>
  </table>
  <div style="text-align: right;">
    <p style="margin: 4px 0;">Base imponible: {{importe}} €</p>
    <p style="margin: 4px 0;">IVA ({{iva}}%): —</p>
    <p style="margin: 8px 0 0; font-size: 13pt; font-weight: 700;">Total: {{total}} €</p>
  </div>
</div>`,
  },
  {
    id: 'factura',
    name: 'Factura sencilla',
    description: 'Factura básica con datos de cliente e importe',
    category: 'Comercial',
    fields: ['numero_factura', 'empresa', 'direccion_empresa', 'nif_empresa', 'cliente', 'nif', 'fecha', 'concepto', 'importe', 'iva', 'total'],
    html: `<div style="font-family: Arial, sans-serif; font-size: 11pt; color: #222;">
  <div style="margin-bottom: 24px;">
    <p style="margin: 0; font-size: 18pt; font-weight: 700;">FACTURA</p>
    <p style="margin: 4px 0 0; color: #666;">N.º {{numero_factura}}</p>
    <p style="margin: 8px 0 0; font-weight: 600;">{{empresa}}</p>
    <p style="margin: 2px 0 0; font-size: 10pt; color: #555;">{{direccion_empresa}} · NIF: {{nif_empresa}}</p>
  </div>
  <div style="background: #f8fafc; padding: 12px; margin-bottom: 20px; border-radius: 4px;">
    <p style="margin: 0; font-size: 10pt; color: #666;">Cliente</p>
    <p style="margin: 4px 0 0; font-weight: 600;">{{cliente}}</p>
    <p style="margin: 2px 0 0; font-size: 10pt;">NIF: {{nif}}</p>
  </div>
  <p style="margin-bottom: 12px;">Fecha de emisión: {{fecha}}</p>
  <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
    <thead>
      <tr style="border-bottom: 2px solid #333;">
        <th style="text-align: left; padding: 8px 4px;">Descripción</th>
        <th style="text-align: right; padding: 8px 4px;">Importe</th>
      </tr>
    </thead>
    <tbody>
      <tr style="border-bottom: 1px solid #eee;">
        <td style="padding: 10px 4px;">{{concepto}}</td>
        <td style="padding: 10px 4px; text-align: right;">{{importe}} €</td>
      </tr>
    </tbody>
  </table>
  <div style="text-align: right; margin-top: 16px;">
    <p style="margin: 4px 0;">Base: {{importe}} €</p>
    <p style="margin: 4px 0;">IVA {{iva}}%:</p>
    <p style="margin: 8px 0 0; font-size: 14pt; font-weight: 700; border-top: 2px solid #333; padding-top: 8px; display: inline-block;">TOTAL: {{total}} €</p>
  </div>
</div>`,
  },
  {
    id: 'etiquetas',
    name: 'Etiquetas postales',
    description: 'Etiqueta de dirección para envíos',
    category: 'Utilidades',
    fields: ['nombre', 'apellidos', 'direccion', 'codigo_postal', 'ciudad', 'provincia', 'pais'],
    html: `<div style="font-family: Arial, sans-serif; font-size: 12pt; line-height: 1.4; color: #111; padding: 8px;">
  <p style="margin: 0; font-weight: 700; font-size: 13pt;">{{nombre}} {{apellidos}}</p>
  <p style="margin: 6px 0 0;">{{direccion}}</p>
  <p style="margin: 2px 0 0;">{{codigo_postal}} {{ciudad}}</p>
  <p style="margin: 2px 0 0;">{{provincia}}</p>
  <p style="margin: 2px 0 0;">{{pais}}</p>
</div>`,
  },
  {
    id: 'credencial',
    name: 'Credencial',
    description: 'Credencial o carnet sencillo',
    category: 'Utilidades',
    fields: ['nombre', 'apellidos', 'cargo', 'empresa', 'id_empleado', 'validez'],
    html: `<div style="font-family: Arial, sans-serif; font-size: 11pt; color: #222; border: 2px solid #0c8ee9; border-radius: 8px; padding: 20px; max-width: 320px; text-align: center;">
  <p style="margin: 0 0 8px; font-size: 10pt; color: #0c8ee9; font-weight: 600; letter-spacing: 1px;">CREDENCIAL</p>
  <p style="margin: 0; font-size: 16pt; font-weight: 700;">{{nombre}} {{apellidos}}</p>
  <p style="margin: 6px 0 0; color: #555;">{{cargo}}</p>
  <p style="margin: 4px 0 0; font-size: 10pt; color: #888;">{{empresa}}</p>
  <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 16px 0;" />
  <p style="margin: 0; font-size: 10pt;">ID: <strong>{{id_empleado}}</strong></p>
  <p style="margin: 4px 0 0; font-size: 9pt; color: #888;">Válida hasta: {{validez}}</p>
</div>`,
  },
]
