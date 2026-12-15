/**
 * Comprobación de rutas y enlaces de las páginas HTML.
 * Uso: node pruebas/comprobar-enlaces.mjs
 * - Cada href/src relativo debe existir en disco.
 * - Cada página debe tener enlaces a aviso legal y política de privacidad dentro del <footer>.
 */
import { readdirSync, existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const carpetaPaginas = join(raiz, 'src', 'paginas');

const paginas = [
  join(raiz, 'index.html'),
  ...readdirSync(carpetaPaginas)
    .filter((f) => f.endsWith('.html'))
    .map((f) => join(carpetaPaginas, f)),
];

const errores = [];

function esExterno(ruta) {
  return /^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(ruta);
}

function extraerRutas(html) {
  const rutas = [];
  const patron = /\s(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
  for (const m of html.matchAll(patron)) rutas.push(m[1] ?? m[2]);
  return rutas;
}

function comprobarRutas(pagina, html) {
  for (const ruta of extraerRutas(html)) {
    if (!ruta || esExterno(ruta)) continue;
    const limpia = decodeURI(ruta.split('#')[0].split('?')[0]);
    if (!limpia) continue;
    if (!existsSync(resolve(dirname(pagina), limpia))) {
      errores.push(`${pagina}: la ruta "${ruta}" no existe`);
    }
  }
}

function comprobarPieLegal(pagina, html) {
  const pie = html.match(/<footer[\s\S]*?<\/footer>/i);
  if (!pie) {
    errores.push(`${pagina}: no tiene <footer>`);
    return;
  }
  const destinos = extraerRutas(pie[0]).map((r) => r.split('#')[0]);
  for (const nombre of ['aviso-legal.html', 'politica-privacidad.html']) {
    if (!destinos.some((d) => d.endsWith(nombre))) {
      errores.push(`${pagina}: falta el enlace a ${nombre} en el <footer>`);
    }
  }
}

for (const pagina of paginas) {
  const html = readFileSync(pagina, 'utf8');
  comprobarRutas(pagina, html);
  comprobarPieLegal(pagina, html);
}

if (errores.length) {
  console.error(`Fallos (${errores.length}):\n- ${errores.join('\n- ')}`);
  process.exit(1);
}
console.log(`OK: ${paginas.length} páginas comprobadas, rutas y enlaces legales correctos.`);
