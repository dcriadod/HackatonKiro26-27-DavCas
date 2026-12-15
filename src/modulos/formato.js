// Formato de importes y fechas en español de España. Sin DOM ni dependencias.
// Implementación manual para que el resultado sea idéntico en navegador y en Node sin ICU completo.

const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

/**
 * Formatea un importe en euros: separador de miles '.', coma decimal,
 * siempre dos decimales y símbolo €. Ejemplo: 1250.5 -> "1.250,50 €".
 * Devuelve '' si el valor no es un número finito.
 */
export function formatearImporte(n) {
  const valor = typeof n === 'string' && n.trim() !== '' ? Number(n) : n;
  if (typeof valor !== 'number' || !Number.isFinite(valor)) return '';
  const centimos = Math.round((Math.abs(valor) + Number.EPSILON) * 100);
  const enteros = String(Math.floor(centimos / 100));
  const decimales = String(centimos % 100).padStart(2, '0');
  const miles = enteros.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const signo = valor < 0 && centimos > 0 ? '-' : '';
  return `${signo}${miles},${decimales} €`;
}

/**
 * Convierte 'AAAA-MM-DD' en "5 de marzo de 2025".
 * Devuelve '' si el texto no es una fecha de calendario válida.
 */
export function formatearFecha(texto) {
  if (typeof texto !== 'string') return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto.trim());
  if (!m) return '';
  const anio = Number(m[1]);
  const mes = Number(m[2]);
  const dia = Number(m[3]);
  if (mes < 1 || mes > 12 || dia < 1) return '';
  const f = new Date(Date.UTC(anio, mes - 1, dia));
  f.setUTCFullYear(anio); // años < 100 no se reinterpretan como 19xx
  if (f.getUTCFullYear() !== anio || f.getUTCMonth() !== mes - 1 || f.getUTCDate() !== dia) return '';
  return `${dia} de ${MESES[mes - 1]} de ${anio}`;
}
