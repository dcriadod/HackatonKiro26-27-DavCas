// Flujo completo con los módulos reales: carga inicial → alta de donante → donación → certificado.
// Solo se sustituyen el almacén (localStorage en memoria) y fetch (lee data/donaciones.json del disco).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cargarEstado, configurarAlmacen } from '../src/modulos/almacenamiento.js';
import { crearDonante, enmascararNif } from '../src/modulos/donantes.js';
import { crearDonacion } from '../src/modulos/donaciones.js';
import { construirCertificado } from '../src/modulos/certificado.js';
import { guardarEntidad } from '../src/modulos/entidad.js';

const datos = readFileSync(new URL('../data/donaciones.json', import.meta.url), 'utf8');
globalThis.fetch = async () => ({ ok: true, json: async () => JSON.parse(datos) });

function almacenEnMemoria() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}

test('R2 R3 R4 R5 flujo: alta de donante → donación → certificado, y persistencia', async () => {
  const almacen = almacenEnMemoria();
  configurarAlmacen(almacen);
  const inicial = await cargarEstado();
  assert.equal(inicial.avisos.length, 0);
  assert.equal(inicial.estado.donantes.length, 4); // R3.10

  const d = await crearDonante({ nombre: 'Ana Ejemplo Uno', nif: '00000000t', domicilioFiscal: 'Calle Ficticia 1, Zaragoza', consentimiento: true });
  assert.equal(d.ok, true);
  assert.ok(d.donante.consentimiento.fechaHora); // R2.11
  assert.equal(enmascararNif(d.donante.nif), '******00T'); // R5.1

  const dup = await crearDonante({ nombre: 'Otra', nif: '00000000T', domicilioFiscal: 'x', consentimiento: true });
  assert.ok(dup.errores.nif); // R2.9

  const n = await crearDonacion({ donanteId: d.donante.id, fecha: '2025-03-01', importe: '1250,50', formaPago: 'bizum' }, '2025-06-15');
  assert.equal(n.ok, true);

  // Se reabre la aplicación: los datos siguen en el almacén (R7.9)
  configurarAlmacen(almacen);
  const { estado } = await cargarEstado();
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
});

test('R1.6 R4.7 sin acogida a la Ley 49/2002 no se emite certificado', async () => {
  configurarAlmacen(almacenEnMemoria());
  const { estado } = await cargarEstado();
  const g = await guardarEntidad({ ...estado.entidad, acogidaLey49: false });
  assert.equal(g.ok, true);
  const { estado: nuevo } = await cargarEstado();
  const r = construirCertificado('dna-1', nuevo, '2025-06-15');
  assert.equal(r.ok, false);
  assert.ok(r.motivo);
});
