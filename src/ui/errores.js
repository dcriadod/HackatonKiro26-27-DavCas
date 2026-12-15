/**
 * Errores de formulario accesibles.
 *
 * Muestra cada error como texto junto a su campo, lo vincula con
 * `aria-describedby`, marca `aria-invalid="true"` y lleva el foco al primer
 * campo con error. Nunca borra los valores que la persona ha escrito.
 */

const CLASE_ERROR = 'mensaje-error';
const ATRIBUTO_ORIGINAL = 'data-describedby-original';

/**
 * Devuelve el campo de un formulario por su atributo `name`.
 * @param {HTMLFormElement} formulario Formulario donde buscar.
 * @param {string} nombre Nombre del campo.
 * @returns {HTMLElement|null} El campo o null si no existe.
 */
function buscarCampo(formulario, nombre) {
  const campo = formulario.elements.namedItem(nombre);
  // Un grupo de radios devuelve una lista: se usa el primero.
  if (campo && campo.length !== undefined && !campo.tagName) return campo[0] ?? null;
  return campo;
}

/**
 * Identificador del párrafo de error de un campo.
 * @param {HTMLElement} campo Campo del formulario.
 * @returns {string} Identificador del mensaje.
 */
function idError(campo) {
  return `${campo.id || campo.name}-error`;
}

/**
 * Elimina el error de un campo y restaura su `aria-describedby` original.
 * @param {HTMLElement} campo Campo del formulario.
 */
function limpiarCampo(campo) {
  document.getElementById(idError(campo))?.remove();
  campo.removeAttribute('aria-invalid');
  const original = campo.getAttribute(ATRIBUTO_ORIGINAL);
  if (original) campo.setAttribute('aria-describedby', original);
  else campo.removeAttribute('aria-describedby');
  campo.removeAttribute(ATRIBUTO_ORIGINAL);
}

/**
 * Quita todos los errores mostrados en un formulario.
 * @param {HTMLFormElement} formulario Formulario a limpiar.
 */
export function limpiarErrores(formulario) {
  formulario.querySelectorAll('[aria-invalid="true"]').forEach(limpiarCampo);
  formulario.querySelectorAll(`.${CLASE_ERROR}`).forEach((p) => p.remove());
}

/**
 * Crea el párrafo de texto de error.
 * @param {string} id Identificador del párrafo.
 * @param {string} mensaje Texto del error, en español.
 * @returns {HTMLParagraphElement} Párrafo listo para insertar.
 */
function crearMensaje(id, mensaje) {
  const p = document.createElement('p');
  p.id = id;
  p.className = CLASE_ERROR;
  // El prefijo en texto evita comunicar el error solo con color.
  p.textContent = `Error: ${mensaje}`;
  return p;
}

/**
 * Muestra el error de un único campo y lo vincula con él.
 * @param {HTMLElement} campo Campo del formulario.
 * @param {string} mensaje Texto del error.
 */
function mostrarErrorCampo(campo, mensaje) {
  const id = idError(campo);
  const original = campo.getAttribute('aria-describedby') ?? '';
  campo.setAttribute(ATRIBUTO_ORIGINAL, original);
  campo.setAttribute('aria-describedby', `${original} ${id}`.trim());
  campo.setAttribute('aria-invalid', 'true');
  campo.insertAdjacentElement('afterend', crearMensaje(id, mensaje));
}

/**
 * Lleva el foco al primer campo con error en el orden visual del formulario.
 * @param {HTMLElement[]} campos Campos con error.
 */
function enfocarPrimero(campos) {
  const enOrden = [...campos].sort((a, b) =>
    a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
  enOrden[0]?.focus();
}

/**
 * Muestra los errores de validación en un formulario.
 * Sustituye los errores anteriores, conserva los valores escritos y
 * enfoca el primer campo con error.
 * @param {HTMLFormElement} formulario Formulario validado.
 * @param {Record<string, string>} errores Mensajes por nombre de campo.
 * @returns {boolean} true si había errores.
 */
export function mostrarErrores(formulario, errores) {
  limpiarErrores(formulario);
  const campos = [];
  for (const [nombre, mensaje] of Object.entries(errores ?? {})) {
    const campo = buscarCampo(formulario, nombre);
    if (!campo) continue;
    mostrarErrorCampo(campo, mensaje);
    campos.push(campo);
  }
  if (campos.length > 0) enfocarPrimero(campos);
  return campos.length > 0;
}
