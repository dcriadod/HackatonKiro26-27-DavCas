// Entidad: ficha de la ONG donataria. Sin DOM (R1).

import { cargarEstado, guardarEstado } from './almacenamiento.js';
import { validarDocumento } from './validacion-nif.js';

/** Normaliza los datos de la ficha (recorta textos, NIF en mayúsculas sin espacios). */
export function normalizarEntidad(datos) {
  return {
    denominacion: String(datos?.denominacion ?? '').trim(),
    nif: String(datos?.nif ?? '').replace(/\s+/g, '').toUpperCase(),
    domicilio: String(datos?.domicilio ?? '').trim(),
    acogidaLey49: datos?.acogidaLey49 === true,
  };
}

/**
 * Valida la ficha. Devuelve { valido, errores: { campo: mensaje } }.
 * R1.3 denominación, R1.4 CIF válido, R1.7 domicilio obligatorio.
 */
export function validarEntidad(datos) {
  const e = normalizarEntidad(datos);
  const errores = {};
  if (!e.denominacion) errores.denominacion = 'Indique la denominación de la entidad.';
  if (!e.nif) {
    errores.nif = 'Indique el NIF de la entidad.';
  } else {
    const r = validarDocumento(e.nif);
    if (!r.valido || r.tipo !== 'CIF') {
      errores.nif = 'El NIF de la entidad debe ser un CIF válido (una letra, siete números y un carácter de control).';
    }
  }
  if (!e.domicilio) errores.domicilio = 'Indique el domicilio de la entidad.';
  return { valido: Object.keys(errores).length === 0, errores };
}

/** Lee la ficha guardada. Devuelve { entidad, avisos }. */
export async function leerEntidad() {
  const { estado, avisos } = await cargarEstado();
  return { entidad: normalizarEntidad(estado.entidad), avisos };
}

/**
 * Valida y guarda la ficha (R1.2, R1.5).
 * Devuelve { ok, errores?, aviso? }; no guarda si hay errores.
 */
export async function guardarEntidad(datos) {
  const { valido, errores } = validarEntidad(datos);
  if (!valido) return { ok: false, errores };
  const { estado } = await cargarEstado();
  const resultado = guardarEstado({ ...estado, entidad: normalizarEntidad(datos) });
  return resultado.ok ? { ok: true } : { ok: false, errores: {}, aviso: resultado.aviso };
}

/** Indica si la entidad puede emitir certificados (R1.5, R1.6). */
export function puedeEmitirCertificados(entidad) {
  return normalizarEntidad(entidad).acogidaLey49 === true;
}
