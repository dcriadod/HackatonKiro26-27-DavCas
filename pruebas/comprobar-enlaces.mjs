/**
 * Comprobación de rutas y enlaces de las páginas HTML.
 * Uso: node pruebas/comprobar-enlaces.mjs
 * - Cada href/src relativo debe existir en disco.
 * - Cada página debe tener enlaces a aviso legal y política de privacidad dentro del <footer>.
 * - index.html, src/ e images/ no cargan recursos externos (http://, https:// o // en src/href,
 *   @import, url(), fetch e import). Excepción: el espacio de nombres SVG, que no se descarga.
 * - Los enlaces <a href> externos se permiten solo si no se cargan; hoy no hay ninguno y se avisa si aparece.
 */
import { readdirSync, existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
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

// Excepción documentada: el espacio de nombres de SVG es un identificador, no un recurso que se cargue.
const ESPACIO_SVG = 'http://www.w3.org/2000/svg';
const EXTENSIONES_TEXTO = new Set(['.html', '.css', '.js', '.mjs', '.svg']);
const URL_EXTERNA = '(?:https?:)?//[^\\s"\'`)<>]+';
const PATRONES_EXTERNOS = [
  [new RegExp(`\\b(?:src|href|action|poster|srcset)\\s*=\\s*["']\\s*(${URL_EXTERNA})`, 'gi'), 'atributo'],
  [new RegExp(`@import\\s+(?:url\\(\\s*)?["']?\\s*(${URL_EXTERNA})`, 'gi'), '@import'],
  [new RegExp(`url\\(\\s*["']?\\s*(${URL_EXTERNA})`, 'gi'), 'url()'],
  [new RegExp(`\\bfetch\\(\\s*["'\`]\\s*(${URL_EXTERNA})`, 'gi'), 'fetch'],
  [new RegExp(`\\bimport\\s*(?:\\(\\s*)?(?:[^'"\`;]*?\\bfrom\\s*)?["'\`]\\s*(${URL_EXTERNA})`, 'gi'), 'import'],
];

function listarFicheros(carpeta) {
  const lista = [];
  for (const nombre of readdirSync(carpeta)) {
    const ruta = join(carpeta, nombre);
    if (statSync(ruta).isDirectory()) lista.push(...listarFicheros(ruta));
    else if (EXTENSIONES_TEXTO.has(extname(nombre).toLowerCase())) lista.push(ruta);
  }
  return lista;
}

function comprobarRecursosExternos() {
  const ficheros = [join(raiz, 'index.html'), ...listarFicheros(join(raiz, 'src')), ...listarFicheros(join(raiz, 'images'))];
  let enlacesExternos = 0;
  for (const fichero of ficheros) {
    const contenido = readFileSync(fichero, 'utf8');
    for (const [patron, tipo] of PATRONES_EXTERNOS) {
      for (const m of contenido.matchAll(patron)) {
        if (m[1] === ESPACIO_SVG) continue;
        errores.push(`${fichero}: recurso externo en ${tipo}: ${m[1]}`);
      }
    }
    for (const m of contenido.matchAll(/<a\b[^>]*\bhref\s*=\s*["'](?:https?:)?\/\/[^"']*["']/gi)) {
      enlacesExternos += 1;
      errores.push(`${fichero}: enlace externo <a href>: ${m[0]}`);
    }
  }
  return { ficheros: ficheros.length, enlacesExternos };
}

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

const externos = comprobarRecursosExternos();

if (errores.length) {
  console.error(`Fallos (${errores.length}):\n- ${errores.join('\n- ')}`);
  process.exit(1);
}
console.log(`OK: ${paginas.length} páginas comprobadas, rutas y enlaces legales correctos; ${externos.ficheros} ficheros sin recursos externos (excepción: espacio de nombres SVG).`);
