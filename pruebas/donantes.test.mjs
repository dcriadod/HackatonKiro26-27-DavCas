import test from 'node:test';
import assert from 'node:assert/strict';
import { enmascararNif, validarDonante, normalizarNif } from '../src/modulos/donantes-validacion.js';
import { validarDocumento } from '../src/modulos/validacion-nif.js';

const LETRAS = 'TRWAGMYFPDXBNJZSQVHLCKE';
const BASE = { nombre: 'Ana Ejemplo Uno', nif: '00000000T', domicilioFiscal: 'Calle Ficticia, 1', consentimiento: true };

/** Genera un NIF válido a partir de un número. */
const nifDe = (n) => String(n).padStart(8, '0') + LETRAS[n % 23];

test('R2.1 R2.3 donante completo y válido', () => {
  assert.deepEqual(validarDonante(BASE, []), { valido: true, errores: {} });
});

test('R2.4 campos obligatorios vacíos', () => {
  const r = validarDonante({ nombre: ' ', nif: '', domicilioFiscal: '', consentimiento: true }, []);
  assert.equal(r.valido, false);
  assert.deepEqual(Object.keys(r.errores).sort(), ['domicilioFiscal', 'nif', 'nombre']);
});

test('R2.6 R2.7 NIF con letra errónea o formato inválido se rechaza', () => {
  assert.ok(validarDonante({ ...BASE, nif: '00000000A' }, []).errores.nif);
  assert.ok(validarDonante({ ...BASE, nif: 'hola' }, []).errores.nif);
});

test('R2.9 NIF duplicado (con minúsculas y espacios) se rechaza', () => {
  const r = validarDonante({ ...BASE, nif: ' 00000000t ' }, [{ id: 'don-1', nif: '00000000T' }]);
  assert.equal(r.valido, false);
  assert.match(r.errores.nif, /Ya existe/);
});

test('R2.8 sin consentimiento se rechaza', () => {
  for (const c of [false, undefined, null, 'true', 1]) {
    const r = validarDonante({ ...BASE, consentimiento: c }, []);
    assert.equal(r.valido, false);
    assert.ok(r.errores.consentimiento);
  }
});

test('Propiedad 9 (R2.8): sin consentimiento siempre inválido aunque el resto sea válido', () => {
  for (let n = 0; n < 500; n++) {
    const datos = { nombre: `Donante ${n}`, nif: nifDe(n * 7919), domicilioFiscal: `Calle ${n}`, consentimiento: false };
    assert.equal(validarDonante({ ...datos, consentimiento: true }, []).valido, true);
    assert.equal(validarDonante(datos, []).valido, false);
  }
});

test('Propiedad 6 (R2.9): el NIF nunca se repite en una secuencia de altas', () => {
  const estado = [];
  for (let i = 0; i < 600; i++) {
    const nif = nifDe((i * 13) % 150); // repite NIF a propósito
    const variante = i % 2 ? nif.toLowerCase() : ` ${nif} `;
    const antes = estado.length;
    const r = validarDonante({ ...BASE, nif: variante }, estado);
    const existia = estado.some((d) => d.nif === nif);
    assert.equal(r.valido, !existia, nif);
    if (r.valido) estado.push({ id: `don-${i}`, nif: normalizarNif(variante) });
    else assert.equal(estado.length, antes);
  }
  assert.equal(new Set(estado.map((d) => d.nif)).size, estado.length);
});

test('R5.1 enmascarado: NIF típico y cortos', () => {
  assert.equal(enmascararNif('12345623T'), '******23T');
  assert.equal(enmascararNif('abc'), '***');
  assert.equal(enmascararNif(''), '');
  assert.equal(enmascararNif('1234'), '*234');
});

test('Propiedad 1 (R5.1, R5.2, R5.7): enmascarado conserva longitud y solo 3 últimos', () => {
  const docs = [];
  for (let n = 0; n < 400; n++) {
    docs.push(nifDe(n * 104729 % 100000000));
    const nie = 'XYZ'[n % 3] + String(n * 31 % 10000000).padStart(7, '0');
    docs.push(nie + LETRAS[Number('XYZ'.indexOf(nie[0]) + nie.slice(1)) % 23]);
    docs.push('B' + String(n * 17 % 10000000).padStart(7, '0') + '0');
  }
  for (const d of docs) {
    const m = enmascararNif(d);
    assert.equal(m.length, d.length, d);
    assert.notEqual(m, d);
    assert.equal(m.slice(-3), d.slice(-3));
    assert.match(m.slice(0, -3), /^\*+$/);
  }
});

test('R1.4 R2.6 CIF válido con dígito o letra de control (serie generada)', () => {
  // Para CIF de tipo B (exige dígito), el único carácter de control válido es el dígito calculado.
  let validos = 0;
  for (let n = 0; n < 300; n++) {
    const cuerpo = String(n * 3331 % 10000000).padStart(7, '0');
    const aceptados = [...'0123456789'].filter((c) => validarDocumento(`B${cuerpo}${c}`).valido);
    assert.equal(aceptados.length, 1, cuerpo);
    validos++;
  }
  assert.equal(validos, 300);
});
