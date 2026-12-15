// Almacenamiento: único módulo del frontend que llama a la API (fetch).
// No guarda nada en el navegador (no se usan almacenamiento local, de sesión ni cookies).
// Los importes viajan en euros; el servidor los guarda en céntimos.

/** Error de la API: `estado` es el código HTTP, o 0 si no hay red o la respuesta no es válida. */
export class ErrorApi extends Error {
  constructor(estado, mensaje, errores) {
    super(mensaje);
    this.name = 'ErrorApi';
    this.estado = estado;
    if (errores) this.errores = errores;
  }
}

export const MENSAJE_SIN_RED =
  'No se ha podido conectar con el servidor. Compruebe que la aplicación está en marcha e inténtelo de nuevo.';
export const MENSAJE_RESPUESTA_INVALIDA = 'El servidor ha devuelto una respuesta que no se puede interpretar.';
const MENSAJE_GENERICO = 'El servidor no ha podido completar la operación.';

let urlBase = '';

/** Solo para pruebas: prefijo de las rutas (p. ej. 'http://127.0.0.1:3456'). Por defecto, rutas `/api/...`. */
export function configurarApi(nuevaUrlBase = '') {
  urlBase = String(nuevaUrlBase ?? '').replace(/\/+$/, '');
}

/** Hace la petición y devuelve el JSON, o lanza ErrorApi. */
async function peticion(metodo, ruta, cuerpo) {
  const opciones = { method: metodo, headers: { Accept: 'application/json' } };
  if (cuerpo !== undefined) {
    opciones.headers['Content-Type'] = 'application/json';
    opciones.body = JSON.stringify(cuerpo);
  }
  let respuesta;
  try {
    respuesta = await fetch(urlBase + ruta, opciones);
  } catch {
    throw new ErrorApi(0, MENSAJE_SIN_RED);
  }
  let datos;
  try {
    datos = await respuesta.json();
  } catch {
    throw new ErrorApi(respuesta.ok ? 0 : respuesta.status || 0, MENSAJE_RESPUESTA_INVALIDA);
  }
  if (!respuesta.ok) {
    const mensaje = typeof datos?.error === 'string' && datos.error ? datos.error : MENSAJE_GENERICO;
    const errores = datos?.errores && typeof datos.errores === 'object' ? datos.errores : undefined;
    throw new ErrorApi(respuesta.status, mensaje, errores);
  }
  return datos;
}

const idEnRuta = (id) => encodeURIComponent(String(id ?? ''));

/** Lee entidad, donantes y donaciones: `{ entidad, donantes, donaciones }`. */
export const leerEstado = () => peticion('GET', '/api/estado');

/** Lee los agregados públicos de la portada: `{ entidad, totalDonaciones, totalDonantes, totalRecaudado }`. */
export const leerImpacto = () => peticion('GET', '/api/impacto');

/** Guarda la ficha de la entidad y devuelve la ficha guardada. */
export const guardarEntidad = (entidad) => peticion('PUT', '/api/entidad', entidad);

/** Crea un donante. Lanza ErrorApi con `errores` por campo (400) o 409 si el NIF ya existe. */
export const crearDonanteApi = (datos) => peticion('POST', '/api/donantes', datos);

/** Crea una donación (importe en euros). Lanza ErrorApi con `errores` (400) o 404 si el donante no existe. */
export const crearDonacionApi = (datos) => peticion('POST', '/api/donaciones', datos);

/** Devuelve `{ donante, donaciones, exportadoEn }` de un donante. */
export const exportarDonanteApi = (id) => peticion('GET', `/api/donantes/${idEnRuta(id)}/exportacion`);

/** Elimina un donante y sus donaciones. Devuelve `{ donacionesEliminadas }`. */
export const eliminarDonanteApi = (id) => peticion('DELETE', `/api/donantes/${idEnRuta(id)}`);

/**
 * Convierte un ErrorApi en `{ ok: false, errores, aviso }` para los módulos de dominio.
 * Con errores por campo, `aviso` queda vacío; si no, `aviso` lleva el mensaje. Otros errores se relanzan.
 */
export function resultadoDeError(e) {
  if (!(e instanceof ErrorApi)) throw e;
  const errores = e.errores ?? {};
  return { ok: false, errores, aviso: Object.keys(errores).length ? '' : e.message, estado: e.estado };
}
