// Donantes: funciones puras (reexportadas) y operaciones asíncronas contra la API (R2, R5.1, M1).
// Server.js y las pruebas de dominio importan `donantes-validacion.js`, que no depende de almacenamiento.js.

import {
  crearDonanteApi,
  eliminarDonanteApi,
  exportarDonanteApi,
  resultadoDeError,
} from './almacenamiento.js';
import { validarDonante } from './donantes-validacion.js';

export {
  VERSION_POLITICA,
  normalizarNif,
  enmascararNif,
  validarDonante,
  donacionesDeDonante,
} from './donantes-validacion.js';

/**
 * Valida y guarda un donante nuevo (R2.3, R2.9, R2.11). El identificador y el consentimiento
 * (fecha y versión de la política) los fija el servidor.
 * Devuelve { ok: true, donante } o { ok: false, errores, aviso }.
 */
export async function crearDonante(datos) {
  const { valido, errores } = validarDonante(datos, []);
  if (!valido) return { ok: false, errores, aviso: '' };
  try {
    return { ok: true, donante: await crearDonanteApi(datos) };
  } catch (e) {
    return resultadoDeError(e);
  }
}

/** Datos de un donante y sus donaciones para exportarlos (M1). Devuelve null si no existe. */
export async function exportarDonante(id) {
  try {
    return await exportarDonanteApi(id);
  } catch (e) {
    if (e?.estado === 404) return null;
    throw e;
  }
}

/** Elimina un donante y sus donaciones (M1). Devuelve { ok, donacionesEliminadas }. */
export async function eliminarDonante(id) {
  try {
    const { donacionesEliminadas } = await eliminarDonanteApi(id);
    return { ok: true, donacionesEliminadas };
  } catch (e) {
    if (e?.estado === 404) return { ok: false, donacionesEliminadas: 0 };
    throw e;
  }
}
