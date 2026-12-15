// Almacenamiento: único módulo que usa localStorage y fetch.
// Sin DOM ni dependencias; se puede importar desde Node.

export const CLAVE = 'huellaSolidaria.v1';
const URL_DATOS_INICIALES = new URL('../../data/donaciones.json', import.meta.url);

export const AVISO_SIN_ALMACENAMIENTO =
  'No se puede usar el almacenamiento del navegador. Los datos se mantendrán solo durante esta sesión y se perderán al cerrar o recargar la página.';
export const AVISO_SIN_DATOS_INICIALES =
  'No se han podido cargar los datos iniciales de ejemplo. Se empieza con datos vacíos.';
export const AVISO_DATOS_CORRUPTOS =
  'Los datos guardados están dañados y no se han podido leer. No se ha borrado nada. Puede restaurar los datos iniciales, lo que sustituirá los datos guardados.';

let almacenInyectado; // undefined = usar globalThis.localStorage
let memoria = null; // copia en memoria del estado
let avisoAlmacenamiento = '';
let corruptoPendiente = false;

/** Solo para pruebas: sustituye localStorage (objeto con getItem/setItem) o null para simular que no existe. */
export function configurarAlmacen(almacen) {
  almacenInyectado = almacen;
  memoria = null;
  avisoAlmacenamiento = '';
  corruptoPendiente = false;
}

function obtenerAlmacen() {
  try {
    const a = almacenInyectado !== undefined ? almacenInyectado : globalThis.localStorage;
    if (!a) return null;
    const sonda = CLAVE + '.sonda';
    a.setItem(sonda, '1');
    a.removeItem?.(sonda);
    return a;
  } catch {
    return null;
  }
}

export function estadoVacio() {
  return {
    version: 1,
    entidad: { denominacion: '', nif: '', domicilio: '', acogidaLey49: false },
    donantes: [],
    donaciones: [],
  };
}

function esEstadoValido(e) {
  return (
    e !== null &&
    typeof e === 'object' &&
    e.version === 1 &&
    Array.isArray(e.donantes) &&
    Array.isArray(e.donaciones) &&
    e.entidad !== null &&
    typeof e.entidad === 'object'
  );
}

async function leerDatosIniciales() {
  try {
    const r = await fetch(URL_DATOS_INICIALES);
    if (!r.ok) return null;
    const datos = await r.json();
    return esEstadoValido(datos) ? datos : null;
  } catch {
    return null;
  }
}

/**
 * Carga el estado. Devuelve { estado, avisos: string[], corrupto: boolean }.
 * - Sin clave: carga data/donaciones.json y lo guarda (R3.10). Si falla, estado vacío y aviso (R3.11).
 * - Sin localStorage: estado en memoria y aviso (R7.10).
 * - JSON corrupto: aviso y estado vacío en memoria; no se borra nada (ver restaurarDatosIniciales).
 */
export async function cargarEstado() {
  const avisos = [];
  const almacen = obtenerAlmacen();
  avisoAlmacenamiento = almacen ? '' : AVISO_SIN_ALMACENAMIENTO;
  if (!almacen) avisos.push(AVISO_SIN_ALMACENAMIENTO);
  corruptoPendiente = false;

  if (memoria && !almacen) return { estado: memoria, avisos, corrupto: false };

  const crudo = almacen ? almacen.getItem(CLAVE) : null;
  if (crudo !== null && crudo !== undefined) {
    try {
      const estado = JSON.parse(crudo);
      if (!esEstadoValido(estado)) throw new Error('formato');
      memoria = estado;
      return { estado, avisos, corrupto: false };
    } catch {
      corruptoPendiente = true;
      memoria = estadoVacio();
      avisos.push(AVISO_DATOS_CORRUPTOS);
      return { estado: memoria, avisos, corrupto: true };
    }
  }

  // Primer arranque
  let estado = await leerDatosIniciales();
  if (!estado) {
    estado = estadoVacio();
    avisos.push(AVISO_SIN_DATOS_INICIALES);
  }
  memoria = estado;
  if (almacen) guardarEstado(estado);
  return { estado, avisos, corrupto: false };
}

/** Guarda el estado. Devuelve { ok, aviso? }. En memoria si no hay localStorage. */
export function guardarEstado(estado) {
  if (corruptoPendiente) {
    return {
      ok: false,
      aviso: 'No se guardan cambios mientras los datos guardados dañados no se restauren, para no sobrescribirlos.',
    };
  }
  memoria = estado;
  const almacen = obtenerAlmacen();
  if (!almacen) {
    avisoAlmacenamiento = AVISO_SIN_ALMACENAMIENTO;
    return { ok: false, aviso: AVISO_SIN_ALMACENAMIENTO };
  }
  try {
    almacen.setItem(CLAVE, JSON.stringify(estado));
    return { ok: true };
  } catch {
    avisoAlmacenamiento = 'No se han podido guardar los datos (almacenamiento lleno o bloqueado). Se mantienen solo durante esta sesión.';
    return { ok: false, aviso: avisoAlmacenamiento };
  }
}

/** Aviso vigente sobre el almacenamiento ('' si todo va bien). */
export function obtenerAvisoAlmacenamiento() {
  return avisoAlmacenamiento;
}

/**
 * Restaura los datos iniciales sustituyendo los guardados.
 * Solo actúa si confirmado === true; si no, no cambia nada.
 */
export async function restaurarDatosIniciales(confirmado) {
  if (confirmado !== true) {
    return { restaurado: false, estado: memoria ?? estadoVacio(), avisos: [] };
  }
  const avisos = [];
  let estado = await leerDatosIniciales();
  if (!estado) {
    estado = estadoVacio();
    avisos.push(AVISO_SIN_DATOS_INICIALES);
  }
  corruptoPendiente = false;
  memoria = estado;
  const r = guardarEstado(estado);
  if (!r.ok && r.aviso) avisos.push(r.aviso);
  return { restaurado: true, estado, avisos };
}

/** Siguiente id libre: prefijo 'don' o 'dna' → 'don-<n>' / 'dna-<n>'. */
export function generarId(estado, prefijo) {
  const lista = prefijo === 'don' ? estado.donantes : estado.donaciones;
  let max = 0;
  for (const el of lista) {
    const m = new RegExp('^' + prefijo + '-(\\d+)$').exec(el?.id ?? '');
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `${prefijo}-${max + 1}`;
}

export const generarIdDonante = (estado) => generarId(estado, 'don');
export const generarIdDonacion = (estado) => generarId(estado, 'dna');

/**
 * Estado actual para las páginas de listado, alta y certificado.
 * Carga (o inicializa con data/donaciones.json) y devuelve solo el estado.
 */
export async function leerEstado() {
  const { estado } = await cargarEstado();
  return estado;
}