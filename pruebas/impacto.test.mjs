// Pruebas de GET /api/impacto con base en memoria. Datos ficticios.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { crearServidor } from '../server.js';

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
          try { json = JSON.parse(crudo); } catch { /* no JSON */ }
          resolver({ estado: res.statusCode, json, crudo });
        });
      },
    );
    req.on('error', rechazar);
    req.end(texto);
  });
}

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

test('impacto con base vacía: ceros y entidad vacía, sin sesión', async () => {
  const r = await pedir(puerto, 'GET', '/api/impacto');
  assert.equal(r.estado, 200);
  assert.deepEqual(r.json, {
    entidad: { denominacion: '', domicilio: '' },
    totalDonaciones: 0,
    totalDonantes: 0,
    totalRecaudado: 0,
  });
});

test('impacto con datos: totales exactos, suma en céntimos y sin datos personales', async () => {
  const entidad = { denominacion: 'Entidad Ficticia', nif: 'G00000000', domicilio: 'Calle Ficticia 1, Zaragoza', acogidaLey49: true };
  assert.equal((await pedir(puerto, 'PUT', '/api/entidad', entidad)).estado, 200);
  const d1 = await pedir(puerto, 'POST', '/api/donantes', { nombre: 'Ana Ejemplo Uno', nif: '00000000T', domicilioFiscal: 'Calle Ficticia 2', consentimiento: true });
  const d2 = await pedir(puerto, 'POST', '/api/donantes', { nombre: 'Carlos Muestra Dos', nif: '00000001R', domicilioFiscal: 'Calle Ficticia 3', consentimiento: true });
  assert.equal(d1.estado, 201);
  assert.equal(d2.estado, 201);
  for (const [id, importe] of [[d1.json.id, '0,10'], [d1.json.id, '0,20'], [d2.json.id, '100,05']]) {
    const r = await pedir(puerto, 'POST', '/api/donaciones', { donanteId: id, fecha: '2025-03-01', importe, formaPago: 'bizum' });
    assert.equal(r.estado, 201);
  }
  const r = await pedir(puerto, 'GET', '/api/impacto');
  assert.equal(r.estado, 200);
  assert.deepEqual(r.json, {
    entidad: { denominacion: 'Entidad Ficticia', domicilio: 'Calle Ficticia 1, Zaragoza' },
    totalDonaciones: 3,
    totalDonantes: 2,
    totalRecaudado: 100.35, // 10 + 20 + 10005 céntimos; en coma flotante 0,1 + 0,2 no daría exacto
  });
  for (const prohibido of ['00000000T', '00000001R', 'G00000000', 'Ana', 'Carlos']) {
    assert.ok(!r.crudo.includes(prohibido), `la respuesta no debe contener ${prohibido}`);
  }
});

test('impacto solo admite GET: POST y DELETE devuelven 405', async () => {
  for (const metodo of ['POST', 'DELETE']) {
    const r = await pedir(puerto, metodo, '/api/impacto', metodo === 'POST' ? {} : undefined);
    assert.equal(r.estado, 405, metodo);
  }
});
