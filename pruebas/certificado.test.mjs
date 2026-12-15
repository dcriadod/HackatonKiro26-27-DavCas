import test from 'node:test';
import assert from 'node:assert/strict';
import { construirCertificado, MOTIVO_SIN_ACOGIDA } from '../src/modulos/certificado.js';

const ENTIDAD = {
  denominacion: 'Fundación Ayuda Inventada',
  nif: 'G00000000',
  domicilio: 'Calle Ficticia, 1, 28000 Madrid',
  acogidaLey49: true,
};
const DONANTE = { id: 'don-1', nombre: 'Ana Ejemplo Uno', nif: '00000000T', domicilioFiscal: 'Calle Ficticia, 2' };
const DONACION = { id: 'dna-1', donanteId: 'don-1', fecha: '2025-03-01', importe: 1250.5, formaPago: 'transferencia' };
const HOY = '2025-06-15';
const estadoBase = () => ({
  entidad: { ...ENTIDAD },
  donantes: [{ ...DONANTE }],
  donaciones: [{ ...DONACION }],
});

test('R4.1 R4.2 R4.3 R4.4 R4.5 R4.10 certificado completo', () => {
  const r = construirCertificado('dna-1', estadoBase(), HOY);
  assert.equal(r.ok, true);
  const c = r.certificado;
  assert.equal(c.entidad.nif, 'G00000000');
  assert.equal(c.donante.nif, '00000000T'); // NIF completo
  assert.equal(c.donacion.importeTexto, '1.250,50 €');
  assert.equal(c.donacion.fechaTexto, '1 de marzo de 2025');
  assert.equal(c.fechaEmision, HOY);
  assert.match(c.textos.mencionMecenazgo, /beneficiarias del mecenazgo.*Ley 49\/2002/);
  assert.match(c.textos.irrevocable, /irrevocable/);
  assert.match(c.textos.orientativo, /orientativo/i);
});

test('R4.11 donación inexistente', () => {
  const r = construirCertificado('dna-99', estadoBase(), HOY);
  assert.equal(r.ok, false);
  assert.equal(r.noExiste, true);
});

test('R4.7 entidad no acogida: no se emite y se indica la causa', () => {
  const e = estadoBase();
  e.entidad.acogidaLey49 = false;
  const r = construirCertificado('dna-1', e, HOY);
  assert.equal(r.ok, false);
  assert.equal(r.motivo, MOTIVO_SIN_ACOGIDA);
  assert.ok(r.faltan.some((f) => /Ley 49\/2002/.test(f)));
});

test('Propiedad 2 (R1.6, R4.7): sin acogida nunca se emite, para cualquier donación', () => {
  for (let n = 0; n < 300; n++) {
    const e = estadoBase();
    e.entidad.acogidaLey49 = [false, undefined, null, 'true', 0][n % 5];
    e.donaciones[0].importe = 1 + n * 3.37;
    const r = construirCertificado('dna-1', e, HOY);
    assert.notEqual(r.ok, true);
    assert.ok(r.faltan.some((f) => /Ley 49\/2002/.test(f)));
  }
});

test('R4.6 faltan datos: se nombran todos y no se emite', () => {
  const e = estadoBase();
  e.entidad.nif = '';
  e.donantes[0].domicilioFiscal = '  ';
  e.donaciones[0].importe = 0;
  const r = construirCertificado('dna-1', e, HOY);
  assert.equal(r.ok, false);
  assert.deepEqual(r.faltan, ['NIF de la entidad', 'Domicilio fiscal del donante', 'Importe de la donación']);
  assert.equal(r.certificado, undefined);
});

test('R4.6 donante inexistente', () => {
  const e = estadoBase();
  e.donantes = [];
  const r = construirCertificado('dna-1', e, HOY);
  assert.equal(r.ok, false);
  assert.ok(r.faltan.includes('Donante de la donación'));
});

test('Propiedad 8 (R4.6): cada dato ausente se nombra y nunca se emite incompleto', () => {
  const huecos = [
    ['entidad', 'denominacion', 'Denominación de la entidad'],
    ['entidad', 'nif', 'NIF de la entidad'],
    ['entidad', 'domicilio', 'Domicilio de la entidad'],
    ['donante', 'nombre', 'Nombre o razón social del donante'],
    ['donante', 'nif', 'NIF del donante'],
    ['donante', 'domicilioFiscal', 'Domicilio fiscal del donante'],
    ['donacion', 'importe', 'Importe de la donación'],
    ['donacion', 'fecha', 'Fecha de la donación'],
    ['donacion', 'formaPago', 'Forma de pago de la donación'],
  ];
  const vacios = [undefined, null, '', '   '];
  for (const [parte, campo, etiqueta] of huecos) {
    for (const v of vacios) {
      const e = estadoBase();
      const objetivo = parte === 'entidad' ? e.entidad : parte === 'donante' ? e.donantes[0] : e.donaciones[0];
      if (parte === 'donacion' && campo === 'importe' && typeof v === 'string' && v === '') continue;
      objetivo[campo] = v;
      const r = construirCertificado('dna-1', e, HOY);
      assert.equal(r.ok, false, `${campo}=${v}`);
      assert.ok(r.faltan.includes(etiqueta), `${campo}=${v}: ${r.faltan}`);
    }
  }
});

test('Propiedad 3 (R4.2, R4.3, R4.4): certificado emitido siempre con los contenidos del art. 24', () => {
  for (let n = 0; n < 300; n++) {
    const e = estadoBase();
    e.donaciones[0].importe = Math.round((1 + n * 17.13) * 100) / 100;
    e.donaciones[0].fecha = new Date(Date.UTC(2024, 0, 1 + n)).toISOString().slice(0, 10);
    e.donaciones[0].formaPago = ['transferencia', 'tarjeta', 'bizum', 'efectivo'][n % 4];
    const r = construirCertificado('dna-1', e, HOY);
    assert.equal(r.ok, true);
    const c = r.certificado;
    for (const v of [c.entidad.denominacion, c.entidad.nif, c.entidad.domicilio, c.donante.nombre, c.donante.nif,
      c.donacion.fechaTexto, c.donacion.importeTexto, c.fechaEmisionTexto]) {
      assert.ok(typeof v === 'string' && v.trim() !== '');
    }
    assert.match(c.textos.mencionMecenazgo, /mecenazgo.*Ley 49\/2002/);
    assert.match(c.textos.irrevocable, /irrevocable/);
  }
});
