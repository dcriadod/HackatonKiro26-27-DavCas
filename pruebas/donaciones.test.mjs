import test from 'node:test';
import assert from 'node:assert/strict';
import { validarDonacion, ordenarPorFechaDescendente, FORMAS_PAGO } from '../src/modulos/donaciones-validacion.js';
import { formatearImporte, formatearFecha } from '../src/modulos/formato.js';

const DONANTES = [{ id: 'don-1' }];
const HOY = '2025-06-15';
const OK = { donanteId: 'don-1', fecha: '2025-03-01', importe: '25,50', formaPago: 'bizum' };
const validar = (cambios) => validarDonacion({ ...OK, ...cambios }, DONANTES, HOY);

test('R3.1 R3.4 donación válida', () => {
  assert.deepEqual(validar({}), { valido: true, errores: {} });
});

test('R3.4 donante inexistente o vacío', () => {
  assert.ok(validar({ donanteId: '' }).errores.donanteId);
  assert.ok(validar({ donanteId: 'don-99' }).errores.donanteId);
});

test('R3.5 R3.6 importe cero, negativo, no numérico, vacío o con 3 decimales', () => {
  for (const i of ['', '   ', 'abc', '0', '0,00', '-5', '10,123', '1e3', '1.250']) {
    if (i === '1.250') continue; // "1.250" se interpreta como 1,250 (3 decimales)
    assert.ok(validar({ importe: i }).errores.importe, `importe "${i}"`);
  }
  assert.ok(validar({ importe: '1.250' }).errores.importe);
});

test('Propiedad 4 (R3.5, R3.6): importes inválidos se rechazan y positivos con ≤2 decimales se aceptan', () => {
  for (let n = 1; n < 800; n++) {
    const entero = (n * 37) % 100000;
    const dec = ['', `,${n % 10}`, `.${String(n % 100).padStart(2, '0')}`][n % 3];
    const texto = `${entero + 1}${dec}`;
    assert.equal(validar({ importe: texto }).errores.importe, undefined, texto);
    assert.ok(validar({ importe: `${entero}.${String(n % 1000).padStart(3, '1')}` }).errores.importe);
    assert.ok(validar({ importe: `-${entero + 1}` }).errores.importe);
    assert.ok(validar({ importe: `${'x'.repeat(1 + (n % 3))}${entero}` }).errores.importe);
  }
  assert.ok(validar({ importe: '0' }).errores.importe);
  assert.ok(validar({ importe: '' }).errores.importe);
});

test('R3.7 fecha vacía, mal formada, inexistente o futura', () => {
  for (const f of ['', '2025-13-01', '2025-02-30', '15/06/2025', 'ayer', '2025-06-16']) {
    assert.ok(validar({ fecha: f }).errores.fecha, `fecha "${f}"`);
  }
  assert.equal(validar({ fecha: HOY }).errores.fecha, undefined);
});

test('Propiedad 10 (R3.7): fechas posteriores a hoy o vacías se rechazan', () => {
  for (let d = 1; d <= 400; d++) {
    const f = new Date(Date.UTC(2025, 5, 15 + d)).toISOString().slice(0, 10);
    assert.ok(validar({ fecha: f }).errores.fecha, f);
    const pasada = new Date(Date.UTC(2025, 5, 15 - d)).toISOString().slice(0, 10);
    assert.equal(validar({ fecha: pasada }).errores.fecha, undefined, pasada);
  }
  assert.ok(validar({ fecha: '' }).errores.fecha);
});

test('R3.8 forma de pago no permitida', () => {
  assert.ok(validar({ formaPago: 'cheque' }).errores.formaPago);
  assert.ok(validar({ formaPago: undefined }).errores.formaPago);
});

test('Propiedad 11 (R3.8): solo se aceptan las cuatro formas de pago', () => {
  for (const f of FORMAS_PAGO) assert.equal(validar({ formaPago: f }).errores.formaPago, undefined);
  const raras = ['', 'Bizum', 'TARJETA', 'paypal', 'cheque', ' efectivo', null, 0, 'transferencia '];
  for (let n = 0; n < 200; n++) raras.push(`pago${n}`);
  for (const f of raras) assert.ok(validar({ formaPago: f }).errores.formaPago, String(f));
});

test('Propiedad 12 (R5.4): orden descendente por fecha sin modificar el original', () => {
  for (let n = 1; n < 100; n++) {
    const lista = [];
    for (let i = 0; i < n % 15; i++) {
      const dia = (i * 7919 + n * 31) % 365;
      lista.push({ id: `dna-${i}`, fecha: new Date(Date.UTC(2024, 0, 1 + dia)).toISOString().slice(0, 10) });
    }
    const copia = JSON.parse(JSON.stringify(lista));
    const orden = ordenarPorFechaDescendente(lista);
    assert.deepEqual(lista, copia);
    assert.equal(orden.length, lista.length);
    assert.deepEqual(orden.map((d) => d.id).sort(), lista.map((d) => d.id).sort());
    for (let i = 1; i < orden.length; i++) assert.ok(orden[i - 1].fecha >= orden[i].fecha);
  }
});

test('R3.9 formato de importe', () => {
  assert.equal(formatearImporte(1250.5), '1.250,50 €');
  assert.equal(formatearImporte(0.5), '0,50 €');
  assert.equal(formatearImporte(1000000), '1.000.000,00 €');
  assert.equal(formatearImporte('abc'), '');
});

test('Propiedad 13 (R3.9): importe con miles, coma decimal, 2 decimales y €', () => {
  for (let c = 1; c < 5000; c++) {
    const centimos = c * 9973;
    const importe = centimos / 100;
    const s = formatearImporte(importe);
    assert.match(s, /^\d{1,3}(\.\d{3})*,\d{2} €$/, s);
    const num = Number(s.replace(' €', '').replaceAll('.', '').replace(',', '.'));
    assert.equal(Math.round(num * 100), centimos, s);
  }
});

test('R3.9 formato de fecha en español', () => {
  assert.equal(formatearFecha('2025-03-05'), '5 de marzo de 2025');
  assert.equal(formatearFecha('2025-02-30'), '');
  assert.equal(formatearFecha('xx'), '');
  assert.equal(formatearFecha(null), '');
});
