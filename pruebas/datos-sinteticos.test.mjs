// Integridad de los datos sintéticos de data/donaciones.json y de su sembrado.
// Todos los datos son ficticios.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { validarDocumento } from '../src/modulos/validacion-nif.js';
import { sembrar } from '../scripts/sembrar.mjs';

const semilla = JSON.parse(readFileSync(new URL('../data/donaciones.json', import.meta.url), 'utf8'));
const { entidad, donantes, donaciones } = semilla;

test('documentos de donantes y entidad válidos, sin NIF duplicados', () => {
  for (const d of [...donantes, entidad]) assert.equal(validarDocumento(d.nif).valido, true, d.nif);
  assert.equal(validarDocumento(entidad.nif).tipo, 'CIF');
  assert.equal(new Set(donantes.map((d) => d.nif)).size, donantes.length);
});

test('12 donantes: 10 personas y 2 empresas', () => {
  assert.equal(donantes.length, 12);
  const tipos = donantes.map((d) => validarDocumento(d.nif).tipo);
  assert.equal(tipos.filter((t) => t === 'NIF' || t === 'NIE').length, 10);
  assert.equal(tipos.filter((t) => t === 'CIF').length, 2);
});

test('consentimiento con fecha y versión, sin email ni teléfono', () => {
  for (const d of donantes) {
    assert.equal(d.consentimiento.aceptado, true);
    assert.ok(!Number.isNaN(Date.parse(d.consentimiento.fechaHora)));
    assert.equal(d.consentimiento.versionPolitica, 'v1.0');
    assert.equal('email' in d || 'telefono' in d, false);
  }
});

test('entre 40 y 50 donaciones con importes y fechas en rango', () => {
  assert.ok(donaciones.length >= 40 && donaciones.length <= 50);
  for (const d of donaciones) {
    assert.ok(d.fecha >= '2025-01-01' && d.fecha <= '2026-12-31', d.fecha);
    assert.ok(d.importe >= 10 && d.importe <= 500, String(d.importe));
    assert.equal(Math.round(d.importe * 100) / 100, d.importe);
  }
});

test('ids consecutivos y toda donación con donante existente', () => {
  donantes.forEach((d, i) => assert.equal(d.id, `don-${i + 1}`));
  donaciones.forEach((d, i) => assert.equal(d.id, `dna-${i + 1}`));
  const ids = new Set(donantes.map((d) => d.id));
  for (const d of donaciones) assert.ok(ids.has(d.donanteId), d.id);
});

test('cuatro formas de pago, un donante sin donaciones y varios con repetidas', () => {
  assert.deepEqual([...new Set(donaciones.map((d) => d.formaPago))].sort(), ['bizum', 'efectivo', 'tarjeta', 'transferencia']);
  const cuenta = new Map(donantes.map((d) => [d.id, 0]));
  for (const d of donaciones) cuenta.set(d.donanteId, cuenta.get(d.donanteId) + 1);
  const valores = [...cuenta.values()];
  assert.equal(valores.filter((n) => n === 0).length, 1);
  assert.ok(valores.filter((n) => n > 1).length >= 3);
});

test('sembrar carga la semilla en :memory: sin errores y es idempotente', () => {
  const db = new DatabaseSync(':memory:');
  try {
    const r1 = sembrar(db, semilla);
    assert.deepEqual(r1, { entidad: 1, donantes: 12, donaciones: donaciones.length });
    const r2 = sembrar(db, semilla);
    assert.deepEqual(r2, { entidad: 0, donantes: 0, donaciones: 0 });
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM donaciones').get().n, donaciones.length);
  } finally {
    db.close();
  }
});
