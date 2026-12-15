// Flujo completo con los módulos reales y el servidor real con base SQLite en memoria:
// guardar entidad → alta de donante → donación → certificado → exportar y eliminar.
// No se sustituye nada: almacenamiento.js llama por HTTP al servidor de la prueba.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { crearServidor } from '../server.js';
import { configurarApi, leerEstado, ErrorApi } from '../src/modulos/almacenamiento.js';
import { crearDonante, enmascararNif, exportarDonante, eliminarDonante } from '../src/modulos/donantes.js';
import { crearDonacion } from '../src/modulos/donaciones.js';
import { construirCertificado } from '../src/modulos/certificado.js';
import { guardarEntidad, leerEntidad } from '../src/modulos/entidad.js';

const ENTIDAD = {
  denominacion: 'Fundación Ayuda Inventada',
  nif: 'G00000000',
  domicilio: 'Calle Ficticia, 1, 28000 Madrid',
  acogidaLey49: true,
};

let servidor;

before(async () => {
  servidor = crearServidor(':memory:');
  await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
  configurarApi(`http://127.0.0.1:${servidor.address().port}`);
});

after(async () => {
  await new Promise((ok) => servidor.close(ok));
});

test('R1 R2 R3 R4 R5 flujo: entidad → donante → donación → certificado → exportar y eliminar', async () => {
  const g = await guardarEntidad(ENTIDAD);
  assert.equal(g.ok, true);
  assert.deepEqual((await leerEntidad()).entidad, ENTIDAD);

  const d = await crearDonante({ nombre: 'Ana Ejemplo Uno', nif: '00000000t', domicilioFiscal: 'Calle Ficticia 1, Zaragoza', consentimiento: true });
  assert.equal(d.ok, true);
  assert.match(d.donante.id, /^don-\d+$/); // lo genera el servidor
  assert.ok(d.donante.consentimiento.fechaHora); // R2.11
  assert.equal(enmascararNif(d.donante.nif), '******00T'); // R5.1

  const dup = await crearDonante({ nombre: 'Otra', nif: '00000000T', domicilioFiscal: 'x', consentimiento: true });
  assert.equal(dup.ok, false);
  assert.ok(dup.errores.nif); // R2.9

  const sinConsentimiento = await crearDonante({ nombre: 'Otra', nif: '00000001R', domicilioFiscal: 'x', consentimiento: false });
  assert.ok(sinConsentimiento.errores.consentimiento);

  const n = await crearDonacion({ donanteId: d.donante.id, fecha: '2025-03-01', importe: '1250,50', formaPago: 'bizum' });
  assert.equal(n.ok, true);
  assert.equal(n.donacion.importe, 1250.5); // en euros
  assert.match(n.donacion.id, /^dna-\d+$/);

  const estado = await leerEstado();
  const r = construirCertificado(n.donacion.id, estado, '2025-06-15');
  assert.equal(r.ok, true);
  const c = r.certificado;
  assert.equal(c.donante.nif, '00000000T'); // R4.10 NIF completo
  assert.equal(c.donacion.importeTexto, '1.250,50 €');
  assert.equal(c.donacion.fechaTexto, '1 de marzo de 2025');
  assert.equal(c.fechaEmision, '2025-06-15');
  assert.match(c.textos.mencionMecenazgo, /beneficiarias del mecenazgo.*Ley 49\/2002/);
  assert.match(c.textos.irrevocable, /irrevocable/);
  assert.match(c.textos.orientativo, /orientativo/);
  assert.equal(construirCertificado('dna-999', estado).noExiste, true); // R4.11

  const malaDonacion = await crearDonacion({ donanteId: 'don-999', fecha: '2025-03-01', importe: '10', formaPago: 'bizum' });
  assert.equal(malaDonacion.ok, false);
  assert.ok(malaDonacion.errores.donanteId);

  const exp = await exportarDonante(d.donante.id);
  assert.equal(exp.donaciones.length, 1);
  assert.equal(await exportarDonante('don-999'), null);

  const del = await eliminarDonante(d.donante.id);
  assert.deepEqual(del, { ok: true, donacionesEliminadas: 1 });
  assert.equal((await eliminarDonante(d.donante.id)).ok, false);
  assert.equal((await leerEstado()).donaciones.length, 0);
});

test('R1.6 R4.7 sin acogida a la Ley 49/2002 no se emite certificado', async () => {
  const d = await crearDonante({ nombre: 'Lucía Demo Tres', nif: '00000002W', domicilioFiscal: 'Calle Ficticia 2', consentimiento: true });
  const n = await crearDonacion({ donanteId: d.donante.id, fecha: '2025-03-01', importe: 75, formaPago: 'tarjeta' });
  assert.equal((await guardarEntidad({ ...ENTIDAD, acogidaLey49: false })).ok, true);
  const r = construirCertificado(n.donacion.id, await leerEstado(), '2025-06-15');
  assert.equal(r.ok, false);
  assert.ok(r.motivo);
});

test('sin red o con respuesta no JSON, almacenamiento lanza ErrorApi con estado 0', async () => {
  configurarApi('http://127.0.0.1:1'); // puerto sin servidor
  await assert.rejects(leerEstado(), (e) => e instanceof ErrorApi && e.estado === 0 && /servidor/.test(e.message));

  configurarApi(`http://127.0.0.1:${servidor.address().port}/src/estilos`); // devuelve 404 JSON de la API en /api/..., pero aquí HTML/CSS
  await assert.rejects(leerEstado(), (e) => e instanceof ErrorApi && e.message.length > 0);

  configurarApi(`http://127.0.0.1:${servidor.address().port}`);
});
