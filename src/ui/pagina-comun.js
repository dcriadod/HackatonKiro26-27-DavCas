/**
 * Elementos comunes de página.
 *
 * Solo marca con `aria-current="page"` el enlace de la navegación que apunta
 * a la página actual. La cabecera, la navegación y el pie están escritos en
 * el HTML de cada página, así que si este módulo falla la navegación sigue
 * completa.
 */

/**
 * Normaliza una ruta para compararla (sin barra final y `index.html` implícito).
 * @param {string} ruta Ruta de una URL.
 * @returns {string} Ruta normalizada.
 */
function normalizarRuta(ruta) {
  return ruta.replace(/\/index\.html$/, '/').replace(/\/+$/, '') || '/';
}

/**
 * Indica si un enlace apunta a la página actual.
 * @param {HTMLAnchorElement} enlace Enlace de la navegación.
 * @param {Location} ubicacion Ubicación actual.
 * @returns {boolean} true si coincide con la página actual.
 */
function apuntaAPaginaActual(enlace, ubicacion) {
  const destino = new URL(enlace.getAttribute('href'), ubicacion.href);
  return destino.origin === ubicacion.origin
    && normalizarRuta(destino.pathname) === normalizarRuta(ubicacion.pathname);
}

/**
 * Marca el enlace activo de la navegación principal.
 * @param {Document} [documento] Documento a recorrer.
 * @param {Location} [ubicacion] Ubicación actual.
 */
export function marcarEnlaceActivo(documento = document, ubicacion = window.location) {
  documento.querySelectorAll('nav a[href]').forEach((enlace) => {
    if (apuntaAPaginaActual(enlace, ubicacion)) enlace.setAttribute('aria-current', 'page');
    else enlace.removeAttribute('aria-current');
  });
}

marcarEnlaceActivo();
