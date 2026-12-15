// Servidor local de Huella Solidaria: estáticos + API JSON sobre SQLite.
// Solo módulos integrados de Node, sin dependencias npm. Escucha solo en 127.0.0.1.

import { createServer } from 'node:http';
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

import { validarDonante, normalizarNif, VERSION_POLITICA } from './src/modulos/donantes-validacion.js';
import { validarDonacion } from './src/modulos/donaciones-validacion.js';
import { validarEntidad, normalizarEntidad } from './src/modulos/entidad-validacion.js';

const RAIZ = dirname(fileURLToPath(import.meta.url));
const HOST = '127.0.0.1';
const LIMITE_CUERPO = 64 * 1024;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
};

// Exportado para que `scripts/sembrar.mjs` reutilice el esquema sin duplicarlo.
export const ESQUEMA = `
CREATE TABLE IF NOT EXISTS entidad (
  id            INTEGER PRIMARY KEY CHECK (id = 1),
  denominacion  TEXT    NOT NULL CHECK (length(trim(denominacion)) > 0),
  nif           TEXT    NOT NULL CHECK (length(trim(nif)) > 0),
  domicilio     TEXT    NOT NULL CHECK (length(trim(domicilio)) > 0),
  acogida_ley49 INTEGER NOT NULL CHECK (acogida_ley49 IN (0, 1))
);
CREATE TABLE IF NOT EXISTS donantes (
  id                 TEXT PRIMARY KEY,
  nombre             TEXT NOT NULL CHECK (length(trim(nombre)) > 0),
  nif                TEXT NOT NULL UNIQUE,
  domicilio_fiscal   TEXT NOT NULL CHECK (length(trim(domicilio_fiscal)) > 0),
  consentimiento     INTEGER NOT NULL CHECK (consentimiento = 1),
  consentimiento_fecha_hora TEXT NOT NULL,
  version_politica   TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS donaciones (
  id          TEXT PRIMARY KEY,
  donante_id  TEXT NOT NULL REFERENCES donantes(id) ON DELETE CASCADE,
  fecha       TEXT NOT NULL CHECK (fecha GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  importe     INTEGER NOT NULL CHECK (importe > 0),
  forma_pago  TEXT NOT NULL CHECK (forma_pago IN ('transferencia', 'tarjeta', 'bizum', 'efectivo'))
);
CREATE INDEX IF NOT EXISTS idx_donaciones_donante ON donaciones(donante_id);
`;

/** Error con código HTTP y mensaje en español, apto para enviarse al cliente. */
class ErrorHttp extends Error {
  constructor(estado, mensaje, errores) {
    super(mensaje);
    this.estado = estado;
    this.errores = errores;
  }
}

// ---------------------------------------------------------------------------
// Base de datos
// ---------------------------------------------------------------------------

/** Abre la base (o ':memory:'), activa claves foráneas y crea el esquema. */
export function abrirBd(rutaBd) {
  if (rutaBd !== ':memory:') mkdirSync(dirname(resolve(rutaBd)), { recursive: true });
  const db = new DatabaseSync(rutaBd);
  db.exec('PRAGMA foreign_keys = ON');
  if (rutaBd !== ':memory:') db.exec('PRAGMA journal_mode = WAL');
  db.exec(ESQUEMA);
  return db;
}

/** Ejecuta `fn` dentro de una transacción. */
function enTransaccion(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const r = fn();
    db.exec('COMMIT');
    return r;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

/** Siguiente identificador libre con el prefijo dado ('don' o 'dna'). */
function siguienteId(db, tabla, prefijo) {
  const filas = db.prepare(`SELECT id FROM ${tabla}`).all(); // `tabla` es una constante interna
  let max = 0;
  for (const { id } of filas) {
    const m = new RegExp(`^${prefijo}-(\\d+)$`).exec(id);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `${prefijo}-${max + 1}`;
}

// Conversión entre columnas (snake_case, céntimos) y API (camelCase, euros).

const aEuros = (centimos) => centimos / 100;
const aCentimos = (euros) => Math.round(Number(String(euros).trim().replace(',', '.')) * 100);

function filaDonante(f) {
  return {
    id: f.id,
    nombre: f.nombre,
    nif: f.nif,
    domicilioFiscal: f.domicilio_fiscal,
    consentimiento: {
      aceptado: f.consentimiento === 1,
      fechaHora: f.consentimiento_fecha_hora,
      versionPolitica: f.version_politica,
    },
  };
}

function filaDonacion(f) {
  return {
    id: f.id,
    donanteId: f.donante_id,
    fecha: f.fecha,
    importe: aEuros(f.importe),
    formaPago: f.forma_pago,
  };
}

function leerEntidad(db) {
  const f = db.prepare('SELECT * FROM entidad WHERE id = 1').get();
  if (!f) return null;
  return {
    denominacion: f.denominacion,
    nif: f.nif,
    domicilio: f.domicilio,
    acogidaLey49: f.acogida_ley49 === 1,
  };
}

const listarDonantes = (db) =>
  db.prepare('SELECT * FROM donantes ORDER BY CAST(substr(id, 5) AS INTEGER)').all().map(filaDonante);
const listarDonaciones = (db) =>
  db.prepare('SELECT * FROM donaciones ORDER BY CAST(substr(id, 5) AS INTEGER)').all().map(filaDonacion);

// ---------------------------------------------------------------------------
// Casos de uso de la API
// ---------------------------------------------------------------------------

function obtenerEstado(db) {
  const vacia = { denominacion: '', nif: '', domicilio: '', acogidaLey49: false };
  return { entidad: leerEntidad(db) ?? vacia, donantes: listarDonantes(db), donaciones: listarDonaciones(db) };
}

function guardarEntidad(db, datos) {
  const { valido, errores } = validarEntidad(datos);
  if (!valido) throw new ErrorHttp(400, 'Los datos de la entidad no son válidos.', errores);
  const e = normalizarEntidad(datos);
  db.prepare(
    `INSERT INTO entidad (id, denominacion, nif, domicilio, acogida_ley49) VALUES (1, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET denominacion = excluded.denominacion, nif = excluded.nif,
       domicilio = excluded.domicilio, acogida_ley49 = excluded.acogida_ley49`,
  ).run(e.denominacion, e.nif, e.domicilio, e.acogidaLey49 ? 1 : 0);
  return leerEntidad(db);
}

function crearDonante(db, datos) {
  const { valido, errores } = validarDonante(datos, []);
  if (!valido) throw new ErrorHttp(400, 'Los datos del donante no son válidos.', errores);
  const nif = normalizarNif(datos.nif);
  const duplicado = { nif: 'Ya existe un donante con este NIF.' };
  if (db.prepare('SELECT 1 FROM donantes WHERE nif = ?').get(nif)) {
    throw new ErrorHttp(409, 'Ya existe un donante con este NIF.', duplicado);
  }
  // El servidor decide la fecha y la versión de la política del consentimiento.
  return enTransaccion(db, () => {
    const id = siguienteId(db, 'donantes', 'don');
    db.prepare(
      `INSERT INTO donantes (id, nombre, nif, domicilio_fiscal, consentimiento, consentimiento_fecha_hora, version_politica)
       VALUES (?, ?, ?, ?, 1, ?, ?)`,
    ).run(id, String(datos.nombre).trim(), nif, String(datos.domicilioFiscal).trim(), new Date().toISOString(), VERSION_POLITICA);
    return filaDonante(db.prepare('SELECT * FROM donantes WHERE id = ?').get(id));
  });
}

function crearDonacion(db, datos) {
  const donanteId = String(datos?.donanteId ?? '');
  const donante = db.prepare('SELECT id FROM donantes WHERE id = ?').get(donanteId);
  if (!donante) {
    throw new ErrorHttp(404, 'El donante no existe.', { donanteId: 'Seleccione un donante de la lista.' });
  }
  const { valido, errores } = validarDonacion(datos, [donante], new Date());
  if (!valido) throw new ErrorHttp(400, 'Los datos de la donación no son válidos.', errores);
  return enTransaccion(db, () => {
    const id = siguienteId(db, 'donaciones', 'dna');
    db.prepare('INSERT INTO donaciones (id, donante_id, fecha, importe, forma_pago) VALUES (?, ?, ?, ?, ?)')
      .run(id, donanteId, String(datos.fecha).trim(), aCentimos(datos.importe), datos.formaPago);
    return filaDonacion(db.prepare('SELECT * FROM donaciones WHERE id = ?').get(id));
  });
}

function exportarDonante(db, id) {
  const f = db.prepare('SELECT * FROM donantes WHERE id = ?').get(id);
  if (!f) throw new ErrorHttp(404, 'El donante no existe.');
  const donaciones = db.prepare('SELECT * FROM donaciones WHERE donante_id = ? ORDER BY fecha').all(id);
  return { donante: filaDonante(f), donaciones: donaciones.map(filaDonacion), exportadoEn: new Date().toISOString() };
}

function eliminarDonante(db, id) {
  return enTransaccion(db, () => {
    if (!db.prepare('SELECT 1 FROM donantes WHERE id = ?').get(id)) throw new ErrorHttp(404, 'El donante no existe.');
    const n = db.prepare('SELECT COUNT(*) AS n FROM donaciones WHERE donante_id = ?').get(id).n;
    db.prepare('DELETE FROM donantes WHERE id = ?').run(id); // las donaciones caen por ON DELETE CASCADE
    return { donacionesEliminadas: n };
  });
}

/** Agregados públicos para la portada: sin NIF ni nombres de personas. */
function leerImpacto(db) {
  const entidad = db.prepare('SELECT denominacion, domicilio FROM entidad WHERE id = ?').get(1);
  const { n: totalDonaciones, suma } = db
    .prepare('SELECT COUNT(*) AS n, COALESCE(SUM(importe), 0) AS suma FROM donaciones')
    .get();
  const { n: totalDonantes } = db.prepare('SELECT COUNT(*) AS n FROM donantes').get();
  return {
    entidad: { denominacion: entidad?.denominacion ?? '', domicilio: entidad?.domicilio ?? '' },
    totalDonaciones,
    totalDonantes,
    totalRecaudado: aEuros(suma),
  };
}

function comprobarSalud(db) {
  try {
    db.prepare('SELECT 1').get();
    return { estado: 'ok' };
  } catch {
    throw new ErrorHttp(503, 'La base de datos no está disponible');
  }
}

// ---------------------------------------------------------------------------
// HTTP: respuestas, cuerpo y enrutado de la API
// ---------------------------------------------------------------------------

const CABECERAS_BASE = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };

function enviarJson(res, estado, cuerpo, extra = {}) {
  const texto = JSON.stringify(cuerpo);
  res.writeHead(estado, {
    ...CABECERAS_BASE,
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(texto),
    ...extra,
  });
  res.end(texto);
}

function enviarError(res, estado, mensaje, errores, extra) {
  enviarJson(res, estado, errores ? { error: mensaje, errores } : { error: mensaje }, extra);
}

/** Lee el cuerpo JSON (máx. 64 KB). Devuelve un objeto o lanza ErrorHttp 400. */
function leerCuerpoJson(req) {
  return new Promise((resolver, rechazar) => {
    const trozos = [];
    let total = 0;
    req.on('data', (t) => {
      total += t.length;
      if (total > LIMITE_CUERPO) {
        rechazar(new ErrorHttp(400, 'El cuerpo de la petición es demasiado grande.'));
        req.destroy();
      } else trozos.push(t);
    });
    req.on('end', () => {
      try {
        const v = JSON.parse(Buffer.concat(trozos).toString('utf8'));
        if (v === null || typeof v !== 'object' || Array.isArray(v)) throw new Error('forma');
        resolver(v);
      } catch {
        rechazar(new ErrorHttp(400, 'El cuerpo de la petición no es un JSON válido.'));
      }
    });
    req.on('error', () => rechazar(new ErrorHttp(400, 'No se ha podido leer la petición.')));
  });
}

/**
 * Tabla de rutas: [método, patrón, manejador(db, params, cuerpo) → [estado, datos]].
 * `necesitaCuerpo` indica si hay que leer el JSON antes.
 */
const RUTAS = [
  ['GET', /^\/api\/salud$/, (db) => [200, comprobarSalud(db)]],
  ['GET', /^\/api\/impacto$/, (db) => [200, leerImpacto(db)]],
  ['GET', /^\/api\/estado$/, (db) => [200, obtenerEstado(db)]],
  ['GET', /^\/api\/entidad$/, (db) => [200, leerEntidad(db)]],
  ['PUT', /^\/api\/entidad$/, (db, _p, c) => [200, guardarEntidad(db, c)], true],
  ['GET', /^\/api\/donantes$/, (db) => [200, listarDonantes(db)]],
  ['POST', /^\/api\/donantes$/, (db, _p, c) => [201, crearDonante(db, c)], true],
  ['GET', /^\/api\/donantes\/([^/]+)\/exportacion$/, (db, p) => [200, exportarDonante(db, p[0])]],
  ['DELETE', /^\/api\/donantes\/([^/]+)$/, (db, p) => [200, eliminarDonante(db, p[0])]],
  ['GET', /^\/api\/donaciones$/, (db) => [200, listarDonaciones(db)]],
  ['POST', /^\/api\/donaciones$/, (db, _p, c) => [201, crearDonacion(db, c)], true],
];

/** Atiende una petición de `/api/...`. */
async function atenderApi(db, req, res, ruta) {
  const coincidentes = RUTAS.filter(([, patron]) => patron.test(ruta));
  if (coincidentes.length === 0) throw new ErrorHttp(404, 'Recurso no encontrado.');
  const r = coincidentes.find(([metodo]) => metodo === req.method);
  if (!r) {
    const permitidos = coincidentes.map(([m]) => m).join(', ');
    return enviarError(res, 405, 'Método no permitido.', undefined, { Allow: permitidos });
  }
  const [, patron, manejador, necesitaCuerpo] = r;
  const cuerpo = necesitaCuerpo ? await leerCuerpoJson(req) : undefined;
  const params = patron.exec(ruta).slice(1).map(decodeURIComponent);
  const [estado, datos] = manejador(db, params, cuerpo);
  enviarJson(res, estado, datos);
}

// ---------------------------------------------------------------------------
// Estáticos: lista cerrada de rutas públicas
// ---------------------------------------------------------------------------

const INDEX = resolve(RAIZ, 'index.html');
const DIRECTORIOS_PUBLICOS = [resolve(RAIZ, 'src') + sep, resolve(RAIZ, 'images') + sep];

/**
 * Traduce la ruta de la petición a un fichero público o devuelve null (404).
 * Decodifica una sola vez; rechaza byte nulo, `\`, segmentos `..` y ocultos;
 * y comprueba la lista cerrada sobre la ruta ya resuelta.
 */
function resolverEstatico(rutaCruda) {
  let ruta;
  try {
    ruta = decodeURIComponent(rutaCruda);
  } catch {
    return null;
  }
  if (ruta.includes('\0') || ruta.includes('\\')) return null;
  const segmentos = ruta.split('/');
  if (segmentos.some((s) => s === '..' || s.startsWith('.'))) return null;
  if (ruta === '/') return INDEX;
  const resuelta = resolve(RAIZ, '.' + ruta);
  if (resuelta === INDEX || DIRECTORIOS_PUBLICOS.some((d) => resuelta.startsWith(d))) return resuelta;
  return null;
}

/** Sirve un fichero estático de la lista cerrada, o 404. */
function servirEstatico(req, res, rutaCruda) {
  const fichero = resolverEstatico(rutaCruda);
  const tipo = fichero ? MIME[extname(fichero).toLowerCase()] : undefined;
  try {
    if (!fichero || !tipo || !statSync(fichero).isFile()) throw new Error('no público');
    const contenido = readFileSync(fichero);
    res.writeHead(200, { ...CABECERAS_BASE, 'Content-Type': tipo, 'Content-Length': contenido.length });
    res.end(req.method === 'HEAD' ? undefined : contenido);
  } catch {
    enviarError(res, 404, 'Recurso no encontrado.');
  }
}

// ---------------------------------------------------------------------------
// Servidor
// ---------------------------------------------------------------------------

/** Traduce un fallo inesperado a una respuesta genérica; el detalle solo va a la consola. */
function responderFallo(res, e) {
  if (res.headersSent) return res.end();
  if (e instanceof ErrorHttp) return enviarError(res, e.estado, e.message, e.errores);
  if (e?.code === 'ERR_SQLITE_ERROR' && /UNIQUE/.test(String(e.message))) {
    return enviarError(res, 409, 'El registro ya existe.');
  }
  console.error('Error interno:', e);
  enviarError(res, 500, 'Error interno del servidor.');
}

/**
 * Crea el servidor HTTP (sin ponerlo a escuchar) sobre la base `rutaBd`.
 * `':memory:'` usa una base en memoria. Al cerrar el servidor se cierra la base.
 */
export function crearServidor(rutaBd = resolve(RAIZ, 'data', 'huella.db')) {
  const db = abrirBd(rutaBd);
  const servidor = createServer(async (req, res) => {
    try {
      const ruta = (req.url ?? '/').split('?')[0].split('#')[0];
      if (ruta.startsWith('/api/')) return await atenderApi(db, req, res, ruta);
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        return enviarError(res, 405, 'Método no permitido.', undefined, { Allow: 'GET, HEAD' });
      }
      servirEstatico(req, res, ruta);
    } catch (e) {
      responderFallo(res, e);
    }
  });
  servidor.on('close', () => db.close());
  return servidor;
}

// Arranque solo si se ejecuta directamente (`node server.js`).
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const puerto = Number(process.env.PORT) || 3000;
  crearServidor().listen(puerto, HOST, () => {
    console.log(`Huella Solidaria en http://${HOST}:${puerto}`);
  });
}
