// Pruebas con base en memoria: API real, restricciones de SQLite, sembrado con --reset
// y rutas no públicas. Cada grupo crea su propio servidor con crearServidor(':memory:')
// en un puerto efímero de 127.0.0.1. No toca data/huella.db. Todos los datos son ficticios.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { crearServidor, abrirBd } from '../server.js';
import { sembrar } from '../scripts/sembrar.mjs';

const semilla = JSON.parse(readFileSync(new URL('../data/donaciones.json', import.meta.url), 'utf8'));

/** Petición de bajo nivel: la ruta se envía tal cual, sin normalizarla. */
function pedir(puerto, metodo, ruta, cuerpo) {
  return new Promise((resolver, rechazar) => {
    const texto = cuerpo === undefined ? undefined : JSON.stringify(cuerpo);
    const req = request(
      { host: '127.0.0.1', port: puerto, method: metodo, path: ruta, headers: texto ? { 'Content-Type': 'application/json' } : {} },
      (res) => {
        const trozos = [];
        res.on('data', (t) => trozos.push(t));
        res.on('end', () => {
          const crudo = Buffer.concat(trozos).toString('utf8');
          let json;
          try { json = JSON.parse(crudo); } catch { /* respuesta no JSON (estático) */ }
          resolver({ estado: res.statusCode, json, cabeceras: res.headers });
        });
      },
    );
    req.on('error', rechazar);
    req.end(texto);
  });
}

const DONANTE = { nombre: 'Ana Ejemplo Uno', nif: '00000000T', domicilioFiscal: 'Calle Ficticia 1, Zaragoza', consentimiento: true };
const DONACION = { fecha: '2025-03-01', importe: '150,50', formaPago: 'transferencia' };

let servidor;
let puerto;

before(async () => {
  servidor = crearServidor(':memory:');
  await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
  puerto = servidor.address().port;
});

after(async () => {
  await new Promise((ok) => servidor.close(ok));
});

// ---------------------------------------------------------------------------
// API: crearDonante y crearDonacion
// ---------------------------------------------------------------------------

test('R2 POST /api/donantes crea el donante (201), el servidor fija id y consentimiento', async () => {
  const r = await pedir(puerto, 'POST', '/api/donantes', DONANTE);
  assert.equal(r.estado, 201);
  assert.match(r.json.id, /^don-\d+$/);
  assert.equal(r.json.consentimiento.aceptado, true);
  assert.ok(r.json.consentimiento.fechaHora);
  assert.ok(r.json.consentimiento.versionPolitica);
});

test('R2.9 POST /api/donantes con NIF duplicado devuelve 409', async () => {
  const r = await pedir(puerto, 'POST', '/api/donantes', { ...DONANTE, nombre: 'Otra Persona' });
  assert.equal(r.estado, 409);
  assert.ok(r.json.errores.nif);
});

test('R2 POST /api/donantes sin consentimiento devuelve 400 y no guarda nada', async () => {
  const antes = (await pedir(puerto, 'GET', '/api/donantes')).json.length;
  const r = await pedir(puerto, 'POST', '/api/donantes', { ...DONANTE, nif: '00000001R', consentimiento: false });
  assert.equal(r.estado, 400);
  assert.ok(r.json.errores.consentimiento);
  assert.equal((await pedir(puerto, 'GET', '/api/donantes')).json.length, antes);
});

test('R3 POST /api/donaciones crea la donación (201) con el importe en euros', async () => {
  const donante = (await pedir(puerto, 'GET', '/api/donantes')).json[0];
  const r = await pedir(puerto, 'POST', '/api/donaciones', { ...DONACION, donanteId: donante.id });
  assert.equal(r.estado, 201);
  assert.match(r.json.id, /^dna-\d+$/);
  assert.equal(r.json.importe, 150.5);
});

test('R3 POST /api/donaciones con donante inexistente devuelve 404', async () => {
  const r = await pedir(puerto, 'POST', '/api/donaciones', { ...DONACION, donanteId: 'don-999' });
  assert.equal(r.estado, 404);
  assert.ok(r.json.errores.donanteId);
});

test('R3 POST /api/donaciones con importe 0 o negativo devuelve 400', async () => {
  const donante = (await pedir(puerto, 'GET', '/api/donantes')).json[0];
  for (const importe of ['0', '-5']) {
    const r = await pedir(puerto, 'POST', '/api/donaciones', { ...DONACION, importe, donanteId: donante.id });
    assert.equal(r.estado, 400, importe);
    assert.ok(r.json.errores.importe, importe);
  }
});

// ---------------------------------------------------------------------------
// Restricciones de la base
// ---------------------------------------------------------------------------

const insertarDonante = (db, id, nif, consentimiento = 1) =>
  db.prepare(
    `INSERT INTO donantes (id, nombre, nif, domicilio_fiscal, consentimiento, consentimiento_fecha_hora, version_politica)
     VALUES (?, 'Ana Ejemplo Uno', ?, 'Calle Ficticia 1', ?, '2025-01-01T00:00:00.000Z', 'v1.0')`,
  ).run(id, nif, consentimiento);

const insertarDonacion = (db, id, donanteId, importe = 1000, formaPago = 'bizum') =>
  db.prepare('INSERT INTO donaciones (id, donante_id, fecha, importe, forma_pago) VALUES (?, ?, ?, ?, ?)')
    .run(id, donanteId, '2025-03-01', importe, formaPago);

test('R2.9 la base rechaza un NIF duplicado (UNIQUE)', () => {
  const db = abrirBd(':memory:');
  try {
    insertarDonante(db, 'don-1', '00000000T');
    assert.throws(() => insertarDonante(db, 'don-2', '00000000T'), /UNIQUE/);
  } finally {
    db.close();
  }
});

test('R2 la base rechaza un donante sin consentimiento (CHECK)', () => {
  const db = abrirBd(':memory:');
  try {
    assert.throws(() => insertarDonante(db, 'don-1', '00000000T', 0), /CHECK/);
  } finally {
    db.close();
  }
});

test('R3 la base rechaza una donación de un donante inexistente (clave foránea)', () => {
  const db = abrirBd(':memory:');
  try {
    assert.throws(() => insertarDonacion(db, 'dna-1', 'don-999'), /FOREIGN KEY/);
  } finally {
    db.close();
  }
});

test('R3 la base rechaza importe 0 o negativo y forma de pago desconocida (CHECK)', () => {
  const db = abrirBd(':memory:');
  try {
    insertarDonante(db, 'don-1', '00000000T');
    assert.throws(() => insertarDonacion(db, 'dna-1', 'don-1', 0), /CHECK/);
    assert.throws(() => insertarDonacion(db, 'dna-2', 'don-1', -100), /CHECK/);
    assert.throws(() => insertarDonacion(db, 'dna-3', 'don-1', 1000, 'cheque'), /CHECK/);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM donaciones').get().n, 0);
  } finally {
    db.close();
  }
});

test('R8 borrar un donante borra sus donaciones en cascada', () => {
  const db = abrirBd(':memory:');
  try {
    insertarDonante(db, 'don-1', '00000000T');
    insertarDonante(db, 'don-2', '00000001R');
    insertarDonacion(db, 'dna-1', 'don-1');
    insertarDonacion(db, 'dna-2', 'don-2');
    db.prepare('DELETE FROM donantes WHERE id = ?').run('don-1');
    const restantes = db.prepare('SELECT id FROM donaciones').all().map((f) => f.id);
    assert.deepEqual(restantes, ['dna-2']);
  } finally {
    db.close();
  }
});

// ---------------------------------------------------------------------------
// Sembrado
// ---------------------------------------------------------------------------

test('R3.10 R3.11 sembrar con reset deja los mismos datos y no duplica', () => {
  const db = new DatabaseSync(':memory:');
  try {
    sembrar(db, semilla);
    db.prepare("DELETE FROM donaciones WHERE id = 'dna-1'").run();
    const r = sembrar(db, semilla, { reset: true });
    assert.deepEqual(r, { entidad: 1, donantes: semilla.donantes.length, donaciones: semilla.donaciones.length });
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM donaciones').get().n, semilla.donaciones.length);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM donantes').get().n, semilla.donantes.length);
  } finally {
    db.close();
  }
});

test('R3.11 sembrar sin reset no borra datos existentes', () => {
  const db = new DatabaseSync(':memory:');
  try {
    sembrar(db, { donantes: [], donaciones: [] });
    sembrar(db, semilla);
    sembrar(db, { donantes: [], donaciones: [] });
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM donantes').get().n, semilla.donantes.length);
  } finally {
    db.close();
  }
});

// ---------------------------------------------------------------------------
// Rutas no públicas y métodos no permitidos
// ---------------------------------------------------------------------------

test('R7.8 rutas no públicas devuelven 404', async () => {
  const rutas = [
    '/data/huella.db',
    '/server.js',
    '/../package.json', // enviada sin normalizar
    '/%2e%2e/package.json',
    '/.kiro/',
    '/package.json',
    '/data/donaciones.json',
    '/scripts/sembrar.mjs',
  ];
  for (const ruta of rutas) {
    const r = await pedir(puerto, 'GET', ruta);
    assert.equal(r.estado, 404, ruta);
  }
});

test('R7.8 rutas públicas devuelven 200', async () => {
  for (const ruta of ['/index.html', '/src/estilos/base.css']) {
    const r = await pedir(puerto, 'GET', ruta);
    assert.equal(r.estado, 200, ruta);
  }
});

test('R7.9 no hay borrados masivos: DELETE /api/donantes y /api/donaciones devuelven 405', async () => {
  for (const ruta of ['/api/donantes', '/api/donaciones']) {
    const r = await pedir(puerto, 'DELETE', ruta);
    assert.equal(r.estado, 405, ruta);
  }
});
