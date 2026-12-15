import test from 'node:test';
import assert from 'node:assert/strict';
import { validarDocumento } from '../src/modulos/validacion-nif.js';

const LETRAS = 'TRWAGMYFPDXBNJZSQVHLCKE';

test('R2.6 NIF válido, con minúsculas y espacios', () => {
  assert.deepEqual(validarDocumento('12345678Z'), { valido: true, tipo: 'NIF' });
  assert.equal(validarDocumento(' 12345678 z ').valido, true);
});

test('R2.6 NIE válido', () => {
  assert.deepEqual(validarDocumento('X1234567L'), { valido: true, tipo: 'NIE' });
  assert.equal(validarDocumento('x 1234567 l').valido, true);
});

test('R1.4 CIF válido (dígito y letra de control)', () => {
  assert.deepEqual(validarDocumento('B12345674'), { valido: true, tipo: 'CIF' });
  assert.equal(validarDocumento('A58818501').valido, true);
  assert.equal(validarDocumento('Q2826000H').valido, true);
  assert.equal(validarDocumento('b1234567d').valido, false); // B exige dígito
});

test('R2.7 letra de control incorrecta en NIF, NIE y CIF', () => {
  assert.equal(validarDocumento('12345678A').valido, false);
  assert.equal(validarDocumento('12345678A').tipo, 'NIF');
  assert.equal(validarDocumento('X1234567A').valido, false);
  assert.equal(validarDocumento('B12345675').valido, false);
  assert.equal(validarDocumento('Q2826000A').valido, false);
});

test('R2.7 formato inválido indica los formatos admitidos', () => {
  for (const t of ['', '123', 'ABCDEFGHI', '1234567Z', 'I12345678', 12345678, null]) {
    const r = validarDocumento(t);
    assert.equal(r.valido, false);
    assert.equal(r.tipo, null);
    assert.match(r.motivo, /NIF.*8 dígitos y letra.*NIE.*X, Y o Z.*CIF/);
  }
});

test('Propiedad 5 (R2.7): cambiar la letra de control de un NIF/NIE válido lo rechaza', () => {
  for (let n = 0; n < 3000; n++) {
    const num = (n * 33331) % 100000000;
    const cuerpo = String(num).padStart(8, '0');
    const nif = cuerpo + LETRAS[num % 23];
    assert.equal(validarDocumento(nif).valido, true, nif);
    const cuerpoNie = 'XYZ'[n % 3] + String(num % 10000000).padStart(7, '0');
    const valor = Number('XYZ'.indexOf(cuerpoNie[0]) + cuerpoNie.slice(1));
    const nie = cuerpoNie + LETRAS[valor % 23];
    assert.equal(validarDocumento(nie).valido, true, nie);
    for (const doc of [nif, nie]) {
      const buena = doc.slice(-1);
      for (const l of LETRAS) {
        if (l === buena) continue;
        assert.equal(validarDocumento(doc.slice(0, -1) + l).valido, false, doc.slice(0, -1) + l);
      }
    }
  }
});

test('Propiedad 7 (R2.7): texto sin formato válido se rechaza', () => {
  const alfabeto = 'ABCXYZ0123456789-_.,/ ñ';
  let semilla = 12345;
  const rnd = (k) => (semilla = (semilla * 1103515245 + 12345) % 2147483648) % k;
  const formatoValido = /^(\d{8}[A-Z]|[XYZ]\d{7}[A-Z]|[ABCDEFGHJNPQRSUVW]\d{7}[0-9A-J])$/;
  let probados = 0;
  for (let i = 0; i < 5000; i++) {
    let t = '';
    const len = rnd(14);
    for (let j = 0; j < len; j++) t += alfabeto[rnd(alfabeto.length)];
    if (formatoValido.test(t.replace(/\s+/g, '').toUpperCase())) continue;
    probados++;
    const r = validarDocumento(t);
    assert.equal(r.valido, false, t);
    assert.equal(r.tipo, null, t);
    assert.ok(r.motivo.includes('8 dígitos y letra'), t);
  }
  assert.ok(probados > 1000);
});
