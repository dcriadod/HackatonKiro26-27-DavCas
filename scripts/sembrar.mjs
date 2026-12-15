// Siembra la base SQLite con los datos ficticios de data/donaciones.json.
//
// Uso:
//   node scripts/sembrar.mjs           carga la semilla (idempotente, no pisa datos existentes)
//   node scripts/sembrar.mjs --reset   borra donaciones, donantes y entidad y vuelve a sembrar
//
// Todos los datos de la semilla son ficticios.

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { ESQUEMA, abrirBd } from '../server.js';
import { validarEntidad, normalizarEntidad } from '../src/modulos/entidad-validacion.js';
import { validarDonante, normalizarNif } from '../src/modulos/donantes-validacion.js';
import { validarDonacion } from '../src/modulos/donaciones-validacion.js';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const RUTA_BD = resolve(RAIZ, 'data', 'huella.db');
const RUTA_SEMILLA = resolve(RAIZ, 'data', 'donaciones.json');

/** Error de validación de la semilla: indica el registro y los campos erróneos. */
class ErrorSemilla extends Error {}

/** Convierte importes en euros a céntimos enteros. */
const aCentimos = (euros) => Math.round(Number(euros) * 100);

/** Lanza ErrorSemilla si el resultado de una validación no es válido. */
function exigirValido(resultado, descripcion) {
  if (resultado.valido) return;
  const detalle = Object.entries(resultado.errores)
    .map(([campo, mensaje]) => `${campo}: ${mensaje}`)
    .join('; ');
  throw new ErrorSemilla(`${descripcion}: datos no válidos (${detalle}).`);
}

/** Valida la entidad de la semilla. */
function validarRegistroEntidad(entidad) {
  exigirValido(validarEntidad(entidad), 'La entidad');
}

/** Valida un donante de la semilla (el consentimiento debe constar como aceptado). */
function validarRegistroDonante(d) {
  if (!d?.id || typeof d.id !== 'string') throw new ErrorSemilla('Hay un donante sin identificador.');
  const datos = { ...d, consentimiento: d.consentimiento?.aceptado === true };
  exigirValido(validarDonante(datos, []), `El donante ${d.id}`);
  if (!d.consentimiento.fechaHora || !d.consentimiento.versionPolitica) {
    throw new ErrorSemilla(`El donante ${d.id} tiene un consentimiento incompleto.`);
  }
}

/** Valida una donación de la semilla contra los donantes de la propia semilla. */
function validarRegistroDonacion(d, donantes) {
  if (!d?.id || typeof d.id !== 'string') throw new ErrorSemilla('Hay una donación sin identificador.');
  exigirValido(validarDonacion(d, donantes, new Date()), `La donación ${d.id}`);
}

/** Valida toda la semilla antes de escribir nada en las tablas. */
function validarSemilla(semilla) {
  if (!semilla || typeof semilla !== 'object') throw new ErrorSemilla('La semilla no tiene un formato válido.');
  const { entidad, donantes = [], donaciones = [] } = semilla;
  if (entidad) validarRegistroEntidad(entidad);
  donantes.forEach(validarRegistroDonante);
  donaciones.forEach((d) => validarRegistroDonacion(d, donantes));
}

/** Borra las tres tablas, primero las que dependen de otras. */
function vaciarTablas(db) {
  db.exec('DELETE FROM donaciones');
  db.exec('DELETE FROM donantes');
  db.exec('DELETE FROM entidad');
}

/** Inserta la entidad (fila única) sin sobrescribir una existente. */
function insertarEntidad(db, entidad) {
  const e = normalizarEntidad(entidad);
  return db
    .prepare(
      `INSERT INTO entidad (id, denominacion, nif, domicilio, acogida_ley49)
       VALUES (1, ?, ?, ?, ?) ON CONFLICT DO NOTHING`,
    )
    .run(e.denominacion, e.nif, e.domicilio, e.acogidaLey49 ? 1 : 0).changes;
}

/** Inserta los donantes sin duplicar por id ni por NIF. */
function insertarDonantes(db, donantes) {
  const sentencia = db.prepare(
    `INSERT INTO donantes (id, nombre, nif, domicilio_fiscal, consentimiento, consentimiento_fecha_hora, version_politica)
     VALUES (?, ?, ?, ?, 1, ?, ?) ON CONFLICT DO NOTHING`,
  );
  let insertados = 0;
  for (const d of donantes) {
    insertados += Number(
      sentencia.run(
        d.id,
        String(d.nombre).trim(),
        normalizarNif(d.nif),
        String(d.domicilioFiscal).trim(),
        d.consentimiento.fechaHora,
        d.consentimiento.versionPolitica,
      ).changes,
    );
  }
  return insertados;
}

/** Inserta las donaciones (importe en céntimos) sin duplicar por id. */
function insertarDonaciones(db, donaciones) {
  const sentencia = db.prepare(
    `INSERT INTO donaciones (id, donante_id, fecha, importe, forma_pago)
     VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING`,
  );
  let insertadas = 0;
  for (const d of donaciones) {
    insertadas += Number(sentencia.run(d.id, d.donanteId, String(d.fecha).trim(), aCentimos(d.importe), d.formaPago).changes);
  }
  return insertadas;
}

/**
 * Carga la semilla en la base dentro de una única transacción.
 *
 * Es idempotente: los registros que ya existen no se duplican ni se sobrescriben.
 * Con `reset: true` se borran antes donaciones, donantes y entidad. Si algún registro
 * no es válido o falla la escritura, se revierte todo y se lanza un error.
 *
 * @param db Base abierta (`DatabaseSync`), por ejemplo `:memory:` en las pruebas.
 * @param semilla Contenido de `data/donaciones.json`.
 * @param opciones `{ reset }`: solo con `true` se borran datos.
 * @returns Recuento de registros insertados.
 */
export function sembrar(db, semilla, { reset = false } = {}) {
  db.exec('PRAGMA foreign_keys = ON');
  db.exec(ESQUEMA);
  db.exec('BEGIN IMMEDIATE');
  try {
    validarSemilla(semilla);
    if (reset === true) vaciarTablas(db);
    const resultado = {
      entidad: semilla.entidad ? insertarEntidad(db, semilla.entidad) : 0,
      donantes: insertarDonantes(db, semilla.donantes ?? []),
      donaciones: insertarDonaciones(db, semilla.donaciones ?? []),
    };
    db.exec('COMMIT');
    return resultado;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

/** Ejecución por línea de comandos. */
function main() {
  const reset = process.argv.includes('--reset');
  const db = abrirBd(RUTA_BD);
  try {
    const semilla = JSON.parse(readFileSync(RUTA_SEMILLA, 'utf8'));
    const r = sembrar(db, semilla, { reset });
    console.log(`Sembrado completado${reset ? ' (con --reset)' : ''}: entidad ${r.entidad}, donantes ${r.donantes}, donaciones ${r.donaciones} insertados.`);
  } catch (e) {
    const mensaje = e instanceof ErrorSemilla ? e.message : 'No se ha podido sembrar la base.';
    console.error(`Error: ${mensaje} Se ha revertido la transacción; no se ha cambiado nada.`);
    if (!(e instanceof ErrorSemilla)) console.error(e);
    process.exitCode = 1;
  } finally {
    db.close();
  }
}

// La ejecución por CLI solo ocurre si el script se lanza directamente.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
