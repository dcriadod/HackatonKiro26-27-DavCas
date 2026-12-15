// Certificado de donación: comprobación de datos y construcción del modelo. Sin DOM (R4).
// El certificado se calcula cada vez y no se guarda.

import { ETIQUETAS_PAGO } from './donaciones-validacion.js';
import { formatearFecha, formatearImporte } from './formato.js';

export const MOTIVO_SIN_ACOGIDA =
  'La entidad no está acogida al régimen de la Ley 49/2002, por lo que no puede emitir certificados de donación. Márquelo en la ficha de la entidad.';

/** Textos fijos del certificado (R4.3, R4.4, R4.5). */
export const TEXTOS = {
  mencionMecenazgo:
    'La entidad donataria está incluida entre las entidades beneficiarias del mecenazgo según la Ley 49/2002, de 23 de diciembre, de régimen fiscal de las entidades sin fines lucrativos y de los incentivos fiscales al mecenazgo.',
  irrevocable:
    'La donación se realiza con carácter irrevocable, conforme al artículo 24 de la Ley 49/2002.',
  orientativo: 'Texto orientativo, revisar con asesoría jurídica.',
};

/** Indica si el valor es un texto con contenido. */
function hayTexto(valor) {
  return typeof valor === 'string' && valor.trim() !== '';
}

/** Convierte `hoy` (Date o 'AAAA-MM-DD') en 'AAAA-MM-DD' con la fecha local. */
function fechaComoTexto(hoy) {
  if (typeof hoy === 'string') return hoy;
  const f = hoy instanceof Date ? hoy : new Date();
  const mes = String(f.getMonth() + 1).padStart(2, '0');
  const dia = String(f.getDate()).padStart(2, '0');
  return `${f.getFullYear()}-${mes}-${dia}`;
}

/** Datos obligatorios de la entidad que faltan. */
function faltanEntidad(entidad) {
  const faltan = [];
  if (!hayTexto(entidad?.denominacion)) faltan.push('Denominación de la entidad');
  if (!hayTexto(entidad?.nif)) faltan.push('NIF de la entidad');
  if (!hayTexto(entidad?.domicilio)) faltan.push('Domicilio de la entidad');
  return faltan;
}

/** Datos obligatorios del donante que faltan. */
function faltanDonante(donante) {
  if (!donante) return ['Donante de la donación'];
  const faltan = [];
  if (!hayTexto(donante.nombre)) faltan.push('Nombre o razón social del donante');
  if (!hayTexto(donante.nif)) faltan.push('NIF del donante');
  if (!hayTexto(donante.domicilioFiscal)) faltan.push('Domicilio fiscal del donante');
  return faltan;
}

/** Datos obligatorios de la donación que faltan. */
function faltanDonacion(donacion) {
  const faltan = [];
  if (!(typeof donacion.importe === 'number' && Number.isFinite(donacion.importe) && donacion.importe > 0)) {
    faltan.push('Importe de la donación');
  }
  if (!formatearFecha(donacion.fecha)) faltan.push('Fecha de la donación');
  if (!ETIQUETAS_PAGO[donacion.formaPago]) faltan.push('Forma de pago de la donación');
  return faltan;
}

/**
 * Construye el certificado de una donación (R4.2 a R4.7, R4.10).
 * Devuelve { ok: true, certificado } o { ok: false, faltan: string[], motivo?, noExiste? }.
 * - Donación inexistente: noExiste true (R4.11).
 * - Entidad no acogida a la Ley 49/2002: `faltan` y `motivo` indican la causa (R4.7).
 */
export function construirCertificado(donacionId, estado, hoy = new Date()) {
  const donacion = (estado?.donaciones ?? []).find((d) => d.id === donacionId);
  if (!donacion) {
    return { ok: false, noExiste: true, faltan: ['Donación solicitada'] };
  }
  const entidad = estado.entidad ?? {};
  const donante = (estado.donantes ?? []).find((d) => d.id === donacion.donanteId);

  const faltan = [...faltanEntidad(entidad), ...faltanDonante(donante), ...faltanDonacion(donacion)];
  const resultado = { ok: false, faltan };
  if (entidad.acogidaLey49 !== true) {
    faltan.unshift('Acogida de la entidad al régimen de la Ley 49/2002');
    resultado.motivo = MOTIVO_SIN_ACOGIDA;
  }
  if (faltan.length > 0) return resultado;

  return {
    ok: true,
    certificado: {
      entidad: {
        denominacion: entidad.denominacion.trim(),
        nif: entidad.nif.trim(),
        domicilio: entidad.domicilio.trim(),
      },
      donante: {
        nombre: donante.nombre.trim(),
        nif: donante.nif.trim(), // NIF completo (R4.10)
        domicilioFiscal: donante.domicilioFiscal.trim(),
      },
      donacion: {
        id: donacion.id,
        fecha: donacion.fecha,
        fechaTexto: formatearFecha(donacion.fecha),
        importe: donacion.importe,
        importeTexto: formatearImporte(donacion.importe),
        formaPago: donacion.formaPago,
        formaPagoTexto: ETIQUETAS_PAGO[donacion.formaPago],
      },
      fechaEmision: fechaComoTexto(hoy),
      fechaEmisionTexto: formatearFecha(fechaComoTexto(hoy)),
      textos: { ...TEXTOS },
    },
  };
}
