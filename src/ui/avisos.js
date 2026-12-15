/**
 * Avisos de error de la API para las páginas.
 *
 * Muestra el aviso como texto con `role="alert"` y, en las páginas de lectura,
 * un botón «Reintentar». No llama a la API: solo recibe el error ya capturado.
 */

export const MENSAJE_SERVIDOR_CAIDO =
  'No se puede conectar con el servidor. Compruebe que `node server.js` está en marcha.';

/**
 * Indica si el error es de conexión (estado 0) o de base no disponible (503).
 * @param {unknown} e Error capturado.
 * @returns {boolean} true si es un fallo de disponibilidad.
 */
export function esErrorDisponibilidad(e) {
  return e?.estado === 0 || e?.estado === 503;
}

/**
 * Texto que se enseña a la persona para un error de la API.
 * @param {unknown} e Error capturado.
 * @returns {string} Mensaje en español.
 */
export function textoDeError(e) {
  if (e?.estado === 0) return MENSAJE_SERVIDOR_CAIDO;
  return e?.message || 'El servidor no ha podido completar la operación.';
}

/**
 * Pinta un aviso de error accesible en el contenedor indicado.
 * @param {HTMLElement} destino Contenedor donde se pinta el aviso.
 * @param {unknown} e Error capturado.
 * @param {(() => void)} [alReintentar] Si se indica, se añade el botón «Reintentar».
 */
export function mostrarErrorApi(destino, e, alReintentar) {
  const caja = document.createElement('div');
  caja.className = 'mensaje-error';
  caja.setAttribute('role', 'alert');
  const p = document.createElement('p');
  p.textContent = `Error: ${textoDeError(e)}`;
  caja.append(p);
  if (alReintentar && esErrorDisponibilidad(e)) {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'boton boton-secundario';
    boton.textContent = 'Reintentar';
    boton.addEventListener('click', alReintentar);
    caja.append(boton);
  }
  destino.replaceChildren(caja);
}

/** Vacía el contenedor de avisos. */
export function limpiarAvisos(destino) {
  destino.replaceChildren();
}
