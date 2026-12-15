// Donantes: funciones puras (validación, enmascarado, exportar y eliminar sobre un estado).
// No importa almacenamiento.js: lo usan server.js, scripts y pruebas (R2, R5.1).

import { validarDocumento } from './validacion-nif.js';

/** Versión de la política de privacidad que acepta el donante (R2.11). */
export const VERSION_POLITICA = 'v1.0';

/** Normaliza un NIF/NIE/CIF: sin espacios y en mayúsculas. */
export function normalizarNif(nif) {
  return String(nif ?? '').replace(/\s+/g, '').toUpperCase();
}

/**
 * Oculta el NIF dejando visibles solo los 3 últimos caracteres (R5.1, R5.7).
 * Si el texto tiene 3 caracteres o menos, se oculta entero.
 * Ejemplo: "12345623T" → "******23T".
 */
export function enmascararNif(nif) {
  const t = normalizarNif(nif);
  const visibles = t.length > 3 ? 3 : 0;
  return '*'.repeat(t.length - visibles) + t.slice(t.length - visibles);
}

/**
 * Valida los datos del alta. Devuelve { valido, errores: { campo: mensaje } }.
 * `datos`: { nombre, nif, domicilioFiscal, consentimiento: boolean }.
 * `existentes`: lista de donantes ya registrados (para detectar NIF duplicado).
 */
export function validarDonante(datos, existentes = []) {
  const errores = {};
  const nombre = String(datos?.nombre ?? '').trim();
  const domicilio = String(datos?.domicilioFiscal ?? '').trim();
  const nif = normalizarNif(datos?.nif);

  if (!nombre) errores.nombre = 'Indique el nombre y apellidos o la razón social.';
  if (!nif) {
    errores.nif = 'Indique el NIF, NIE o CIF del donante.';
  } else {
    const r = validarDocumento(nif);
    if (!r.valido) errores.nif = r.motivo;
    else if (existentes.some((d) => normalizarNif(d.nif) === nif)) {
      errores.nif = 'Ya existe un donante con este NIF.';
    }
  }
  if (!domicilio) errores.domicilioFiscal = 'Indique el domicilio fiscal.';
  if (datos?.consentimiento !== true) {
    errores.consentimiento = 'Debe marcar la casilla de consentimiento para guardar los datos.';
  }
  return { valido: Object.keys(errores).length === 0, errores };
}

// Mejora M1: portabilidad (art. 20 RGPD) y supresión (art. 17 RGPD) sobre un estado en memoria.

/** Devuelve las donaciones de un donante (las de otros donantes no se incluyen). */
export function donacionesDeDonante(donanteId, estado) {
  return estado.donaciones.filter((d) => d.donanteId === donanteId);
}

/**
 * Prepara los datos de un donante para exportarlos (M1, art. 20 RGPD).
 * Devuelve { donante, donaciones, exportadoEn } o null si el donante no existe.
 */
export function exportarDonante(donanteId, estado, ahora = new Date()) {
  const donante = estado.donantes.find((d) => d.id === donanteId);
  if (!donante) return null;
  return {
    donante: structuredClone(donante),
    donaciones: structuredClone(donacionesDeDonante(donanteId, estado)),
    exportadoEn: ahora.toISOString(),
  };
}

/**
 * Elimina un donante y todas sus donaciones de un estado (M1, art. 17 RGPD).
 * Devuelve { ok: true, estado, donacionesEliminadas } con un estado nuevo,
 * o { ok: false } si el donante no existe. No modifica el estado recibido.
 */
export function eliminarDonante(donanteId, estado) {
  if (!estado.donantes.some((d) => d.id === donanteId)) return { ok: false };
  const donacionesEliminadas = donacionesDeDonante(donanteId, estado).length;
  return {
    ok: true,
    donacionesEliminadas,
    estado: {
      ...estado,
      donantes: estado.donantes.filter((d) => d.id !== donanteId),
      donaciones: estado.donaciones.filter((d) => d.donanteId !== donanteId),
    },
  };
}
