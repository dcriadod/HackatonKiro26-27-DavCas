// Donaciones: funciones puras (reexportadas) y alta contra la API (R3, R5.4).
// Server.js, certificado.js y las pruebas de dominio importan `donaciones-validacion.js`.

import { crearDonacionApi, resultadoDeError } from './almacenamiento.js';

export {
  FORMAS_PAGO,
  ETIQUETAS_PAGO,
  validarDonacion,
  ordenarPorFechaDescendente,
} from './donaciones-validacion.js';

/**
 * Crea una donación (R3.2). El servidor valida el donante, la fecha, el importe (en euros)
 * y la forma de pago, y genera el identificador.
 * Devuelve { ok: true, donacion } o { ok: false, errores, aviso }.
 */
export async function crearDonacion(datos) {
  try {
    return { ok: true, donacion: await crearDonacionApi(datos) };
  } catch (e) {
    return resultadoDeError(e);
  }
}
