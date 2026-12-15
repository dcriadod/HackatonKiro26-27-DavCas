// Entidad: funciones puras (reexportadas) y lectura/guardado contra la API (R1).
// Server.js y las pruebas de dominio importan `entidad-validacion.js`.

import { guardarEntidad as guardarEntidadApi, leerEstado, resultadoDeError } from './almacenamiento.js';
import { normalizarEntidad, validarEntidad } from './entidad-validacion.js';

export { normalizarEntidad, validarEntidad, puedeEmitirCertificados } from './entidad-validacion.js';

/** Lee la ficha guardada. Devuelve { entidad }. */
export async function leerEntidad() {
  const { entidad } = await leerEstado();
  return { entidad: normalizarEntidad(entidad) };
}

/**
 * Valida y guarda la ficha (R1.2, R1.5).
 * Devuelve { ok: true } o { ok: false, errores, aviso }; no llama a la API si hay errores.
 */
export async function guardarEntidad(datos) {
  const { valido, errores } = validarEntidad(datos);
  if (!valido) return { ok: false, errores, aviso: '' };
  try {
    await guardarEntidadApi(normalizarEntidad(datos));
    return { ok: true };
  } catch (e) {
    return resultadoDeError(e);
  }
}
