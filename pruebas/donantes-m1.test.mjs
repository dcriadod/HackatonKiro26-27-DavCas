import test from 'node:test';
import assert from 'node:assert/strict';
import { eliminarDonante, exportarDonante, donacionesDeDonante } from '../src/modulos/donantes-validacion.js';

// Datos ficticios (M1: portabilidad y supresión)
const crearEstado = () => ({
  version: 1,
  entidad: { denominacion: 'Entidad Ficticia', nif: 'G00000000', domicilio: 'Calle Ficticia, 1', acogidaLey49: true },
  donantes: [
    { id: 'don-1', nombre: 'Ana Ejemplo Uno', nif: '00000000T', domicilioFiscal: 'Calle A, 1',
      consentimiento: { aceptado: true, fechaHora: '2025-01-01T10:00:00.000Z', versionPolitica: 'v1.0' } },
    { id: 'don-2', nombre: 'Carlos Muestra Dos', nif: '00000001R', domicilioFiscal: 'Calle B, 2',
      consentimiento: { aceptado: true, fechaHora: '2025-01-02T10:00:00.000Z', versionPolitica: 'v1.0' } },
  ],
  donaciones: [
    { id: 'dna-1', donanteId: 'don-1', fecha: '2025-01-10', importe: 50, formaPago: 'transferencia' },
    { id: 'dna-2', donanteId: 'don-2', fecha: '2025-01-11', importe: 75, formaPago: 'tarjeta' },
    { id: 'dna-3', donanteId: 'don-1', fecha: '2025-02-10', importe: 20, formaPago: 'transferencia' },
  ],
});

test('M1.1 exportarDonante incluye datos, NIF completo, consentimiento y solo sus donaciones', () => {
  const r = exportarDonante('don-1', crearEstado(), new Date('2025-03-01T00:00:00Z'));
  assert.equal(r.donante.nif, '00000000T');
  assert.equal(r.donante.consentimiento.versionPolitica, 'v1.0');
  assert.deepEqual(r.donaciones.map((d) => d.id), ['dna-1', 'dna-3']);
  assert.equal(r.exportadoEn, '2025-03-01T00:00:00.000Z');
  assert.doesNotThrow(() => JSON.parse(JSON.stringify(r)));
});

test('M1.1 exportarDonante de un donante inexistente devuelve null', () => {
  assert.equal(exportarDonante('don-99', crearEstado()), null);
});

test('M1.3 eliminarDonante borra al donante y sus donaciones y deja intactas las demás', () => {
  const r = eliminarDonante('don-1', crearEstado());
  assert.equal(r.ok, true);
  assert.equal(r.donacionesEliminadas, 2);
  assert.deepEqual(r.estado.donantes.map((d) => d.id), ['don-2']);
  assert.deepEqual(r.estado.donaciones.map((d) => d.id), ['dna-2']);
  assert.equal(donacionesDeDonante('don-1', r.estado).length, 0);
});

test('M1.4 eliminarDonante no modifica el estado original', () => {
  const estado = crearEstado();
  eliminarDonante('don-1', estado);
  assert.deepEqual(estado, crearEstado());
});

test('M1 eliminar un donante inexistente devuelve ok: false', () => {
  assert.deepEqual(eliminarDonante('don-99', crearEstado()), { ok: false });
});
