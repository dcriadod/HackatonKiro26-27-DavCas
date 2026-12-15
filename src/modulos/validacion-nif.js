// Validación de NIF, NIE y CIF. Sin DOM ni dependencias.

const LETRAS_NIF = 'TRWAGMYFPDXBNJZSQVHLCKE';
const LETRAS_CIF = 'JABCDEFGHI';
const RE_NIF = /^(\d{8})([A-Z])$/;
const RE_NIE = /^([XYZ])(\d{7})([A-Z])$/;
const RE_CIF = /^([ABCDEFGHJNPQRSUVW])(\d{7})([0-9A-J])$/;

const MOTIVO_FORMATO =
  'Formato no válido. Formatos admitidos: NIF (8 dígitos y letra), ' +
  'NIE (X, Y o Z, 7 dígitos y letra) o CIF (letra, 7 dígitos y dígito o letra de control).';

function rechazo(tipo, motivo) {
  return { valido: false, tipo, motivo };
}

function validarCif(m) {
  const [, inicial, digitos, control] = m;
  let suma = 0;
  for (let i = 0; i < 7; i++) {
    const d = Number(digitos[i]);
    if (i % 2 === 0) {
      const doble = d * 2;
      suma += Math.floor(doble / 10) + (doble % 10);
    } else {
      suma += d;
    }
  }
  const cifra = (10 - (suma % 10)) % 10;
  const letra = LETRAS_CIF[cifra];
  const exigeLetra = 'PQRSNW'.includes(inicial);
  const exigeDigito = 'ABEH'.includes(inicial);
  const esLetra = /[A-J]/.test(control);
  if (exigeLetra && !esLetra) return rechazo('CIF', 'El carácter de control del CIF debe ser una letra.');
  if (exigeDigito && esLetra) return rechazo('CIF', 'El carácter de control del CIF debe ser un dígito.');
  if (control !== String(cifra) && control !== letra) {
    return rechazo('CIF', 'El carácter de control del CIF no es correcto.');
  }
  return { valido: true, tipo: 'CIF' };
}

/**
 * Valida un NIF, NIE o CIF. Admite minúsculas y espacios.
 * Devuelve { valido, tipo, motivo? }.
 */
export function validarDocumento(texto) {
  if (typeof texto !== 'string') return rechazo(null, MOTIVO_FORMATO);
  const t = texto.replace(/\s+/g, '').toUpperCase();

  let m = RE_NIF.exec(t);
  if (m) {
    return LETRAS_NIF[Number(m[1]) % 23] === m[2]
      ? { valido: true, tipo: 'NIF' }
      : rechazo('NIF', 'La letra de control del NIF no es correcta.');
  }
  m = RE_NIE.exec(t);
  if (m) {
    const n = Number('XYZ'.indexOf(m[1]) + m[2]);
    return LETRAS_NIF[n % 23] === m[3]
      ? { valido: true, tipo: 'NIE' }
      : rechazo('NIE', 'La letra de control del NIE no es correcta.');
  }
  m = RE_CIF.exec(t);
  if (m) return validarCif(m);
  return rechazo(null, MOTIVO_FORMATO);
}
