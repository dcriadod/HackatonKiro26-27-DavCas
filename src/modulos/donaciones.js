// Donaciones: validación, alta y ordenación. Sin DOM (R3, R5.4).

import { cargarEstado, generarIdDonacion, guardarEstado } from './almacenamiento.js';

/** Formas de pago admitidas (R3.1, R3.8). */
export const FORMAS_PAGO = ['transferencia', 'tarjeta', 'bizum', 'efectivo'];

/** Etiquetas en español de cada forma de pago. */
export const ETIQUETAS_PAGO = {
  transferencia: 'Transferencia',
  tarjeta: 'Tarjeta',
  bizum: 'Bizum',
  efectivo: 'Efectivo',
};

/** Convierte `hoy` (Date o 'AAAA-MM-DD') en 'AAAA-MM-DD' con la fecha local. */
function fechaComoTexto(hoy) {
  if (typeof hoy === 'string') return hoy;
  const f = hoy instanceof Date ? hoy : new Date();
  const mes = String(f.getMonth() + 1).padStart(2, '0');
  const dia = String(f.getDate()).padStart(2, '0');
  return `${f.getFullYear()}-${mes}-${dia}`;
}

/** Indica si 'AAAA-MM-DD' es una fecha de calendario real. */
function esFechaReal(texto) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto);
  if (!m) return false;
  const [anio, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const f = new Date(Date.UTC(2000, mes - 1, dia));
  f.setUTCFullYear(anio);
  return f.getUTCFullYear() === anio && f.getUTCMonth() === mes - 1 && f.getUTCDate() === dia;
}

/**
 * Interpreta el importe. Admite coma o punto decimal, sin separador de miles.
 * Devuelve { numero } o { error } con el mensaje en español.
 */
function interpretarImporte(valor) {
  const texto = String(valor ?? '').trim().replace(',', '.');
  if (!texto) return { error: 'Indique el importe de la donación.' };
  if (!/^\d+(\.\d+)?$/.test(texto)) {
    return { error: 'El importe debe ser un número positivo, por ejemplo 25,50.' };
  }
  if (/\.\d{3,}$/.test(texto)) return { error: 'El importe admite como máximo dos decimales.' };
  const numero = Number(texto);
  if (!(numero > 0)) return { error: 'El importe debe ser mayor que cero.' };
  return { numero };
}

/**
 * Valida los datos de una donación (R3.4 a R3.8).
 * `datos`: { donanteId, fecha, importe, formaPago }.
 * `donantes`: donantes registrados. `hoy`: Date o 'AAAA-MM-DD'.
 * Devuelve { valido, errores: { campo: mensaje } }.
 */
export function validarDonacion(datos, donantes = [], hoy = new Date()) {
  const errores = {};
  const donanteId = String(datos?.donanteId ?? '');
  const fecha = String(datos?.fecha ?? '').trim();

  if (!donanteId || !donantes.some((d) => d.id === donanteId)) {
    errores.donanteId = 'Seleccione un donante de la lista.';
  }
  if (!fecha) errores.fecha = 'Indique la fecha de la donación.';
  else if (!esFechaReal(fecha)) errores.fecha = 'La fecha no es válida.';
  else if (fecha > fechaComoTexto(hoy)) errores.fecha = 'La fecha no puede ser posterior a hoy.';

  const importe = interpretarImporte(datos?.importe);
  if (importe.error) errores.importe = importe.error;

  if (!FORMAS_PAGO.includes(datos?.formaPago)) {
    errores.formaPago = 'Seleccione una forma de pago: transferencia, tarjeta, bizum o efectivo.';
  }
  return { valido: Object.keys(errores).length === 0, errores };
}

/**
 * Devuelve una copia ordenada por fecha, de la más reciente a la más antigua (R5.4).
 * No modifica la lista original.
 */
export function ordenarPorFechaDescendente(donaciones) {
  return [...donaciones].sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
}

/** Construye la donación a guardar con solo los campos necesarios. */
function construirDonacion(datos, id) {
  return {
    id,
    donanteId: String(datos.donanteId),
    fecha: String(datos.fecha).trim(),
    importe: interpretarImporte(datos.importe).numero,
    formaPago: datos.formaPago,
  };
}

/**
 * Valida y guarda una donación nueva (R3.2).
 * Devuelve { ok: true, donacion, avisos } o { ok: false, errores, aviso? }.
 * No modifica el estado si hay errores.
 */
export async function crearDonacion(datos, hoy = new Date()) {
  const { estado, avisos } = await cargarEstado();
  const { valido, errores } = validarDonacion(datos, estado.donantes, hoy);
  if (!valido) return { ok: false, errores };

  const donacion = construirDonacion(datos, generarIdDonacion(estado));
  const r = guardarEstado({ ...estado, donaciones: [...estado.donaciones, donacion] });
  if (!r.ok) return { ok: false, errores: {}, aviso: r.aviso };
  return { ok: true, donacion, avisos };
}
