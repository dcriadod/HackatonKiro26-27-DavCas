/**
 * Construcción de tablas accesibles.
 *
 * Cada tabla lleva `<caption>`, cabeceras `<th scope="col">` y va dentro de
 * un contenedor `div.tabla-scroll` con scroll horizontal interno. Si no hay
 * filas se muestra un mensaje de texto en lugar de la tabla.
 */

/**
 * Crea un elemento con texto.
 * @param {string} etiqueta Nombre de la etiqueta HTML.
 * @param {string} texto Contenido de texto.
 * @returns {HTMLElement} Elemento creado.
 */
function crearConTexto(etiqueta, texto) {
  const elemento = document.createElement(etiqueta);
  elemento.textContent = texto;
  return elemento;
}

/**
 * Crea la cabecera de la tabla.
 * @param {{titulo: string}[]} columnas Definición de columnas.
 * @returns {HTMLTableSectionElement} Elemento `<thead>`.
 */
function crearCabecera(columnas) {
  const thead = document.createElement('thead');
  const fila = document.createElement('tr');
  for (const columna of columnas) {
    const th = crearConTexto('th', columna.titulo);
    th.scope = 'col';
    fila.append(th);
  }
  thead.append(fila);
  return thead;
}

/**
 * Añade el contenido de una celda: texto o nodo (p. ej. un enlace o botón).
 * @param {HTMLTableCellElement} celda Celda destino.
 * @param {string|number|Node} valor Valor a mostrar.
 */
function rellenarCelda(celda, valor) {
  if (valor instanceof Node) celda.append(valor);
  else celda.textContent = String(valor ?? '');
}

/**
 * Crea el cuerpo de la tabla.
 * @param {{valor: function(object): (string|number|Node)}[]} columnas Columnas.
 * @param {object[]} filas Registros a mostrar.
 * @returns {HTMLTableSectionElement} Elemento `<tbody>`.
 */
function crearCuerpo(columnas, filas) {
  const tbody = document.createElement('tbody');
  for (const registro of filas) {
    const tr = document.createElement('tr');
    for (const columna of columnas) {
      const td = document.createElement('td');
      rellenarCelda(td, columna.valor(registro));
      tr.append(td);
    }
    tbody.append(tr);
  }
  return tbody;
}

/**
 * Crea el mensaje que sustituye a una tabla sin registros.
 * @param {string} mensaje Texto del mensaje.
 * @returns {HTMLParagraphElement} Párrafo con el aviso.
 */
function crearMensajeVacio(mensaje) {
  const p = crearConTexto('p', mensaje);
  p.className = 'mensaje-info tabla-vacia';
  return p;
}

/**
 * Construye una tabla accesible dentro de un contenedor con scroll interno.
 * @param {object} opciones Opciones de la tabla.
 * @param {string} opciones.titulo Texto del `<caption>`.
 * @param {{titulo: string, valor: function(object): (string|number|Node)}[]} opciones.columnas
 *   Columnas: título de cabecera y función que devuelve el valor de cada fila.
 * @param {object[]} opciones.filas Registros a mostrar.
 * @param {string} [opciones.mensajeVacio] Texto si no hay registros.
 * @returns {HTMLElement} Contenedor `div.tabla-scroll` o mensaje de tabla vacía.
 */
export function construirTabla({ titulo, columnas, filas, mensajeVacio }) {
  if (!filas || filas.length === 0) {
    return crearMensajeVacio(mensajeVacio ?? 'No hay datos que mostrar.');
  }
  const tabla = document.createElement('table');
  tabla.append(crearConTexto('caption', titulo), crearCabecera(columnas), crearCuerpo(columnas, filas));
  const contenedor = document.createElement('div');
  contenedor.className = 'tabla-scroll';
  contenedor.append(tabla);
  return contenedor;
}

/**
 * Pinta una tabla en un elemento, sustituyendo su contenido anterior.
 * @param {HTMLElement} destino Elemento donde insertar la tabla.
 * @param {object} opciones Mismas opciones que `construirTabla`.
 */
export function pintarTabla(destino, opciones) {
  destino.replaceChildren(construirTabla(opciones));
}
