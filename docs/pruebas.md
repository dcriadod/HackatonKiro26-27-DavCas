# Revisión final y resultado de las pruebas

Revisión de la tarea 16, actualizada tras la migración a SQLite local (tarea 19). No había navegador disponible, así que las listas de comprobación del `README.md` se pasaron **revisando el código** de las 10 páginas (`index.html` y `src/paginas/*.html`), de `src/estilos/*.css` y de `src/ui/*.js`. Lo que solo se puede confirmar en un navegador se lista en «Pendiente de verificar en navegador».

Todos los datos y textos son ficticios y orientativos.

## 1. Pruebas automáticas

| Comprobación | Comando | Resultado |
|--------------|---------|-----------|
| Pruebas de dominio, flujo completo y servidor | `node --test pruebas/` | 68 pruebas, 68 correctas, 0 fallos |
| Rutas, enlaces, pie legal y recursos externos | `node pruebas/comprobar-enlaces.mjs` | Correcto: 10 páginas, rutas y enlaces legales válidos, y 34 ficheros de `index.html`, `src/` e `images/` sin recursos externos |
| Revisión de la skill del art. 24 | `.kiro/skills/revision-art24/SKILL.md` | 9 de 9 puntos cumplen (ver apartado 4) |

Todas las pruebas usan una base en memoria (`crearServidor(':memory:')`) y no tocan `data/huella.db`. Las permanentes de `pruebas/servidor-memoria.test.mjs` cubren rutas prohibidas (`/data/huella.db`, `/server.js` y `/../package.json`, también codificada, devuelven 404), ausencia de borrados masivos (`DELETE /api/donantes` y `/api/donaciones` devuelven 405) y sembrado idempotente (con y sin `--reset`). Ejecución: Node.js 22.5 o posterior; `node:sqlite` puede mostrar un aviso de módulo experimental.

La revisión de recursos externos de la tarea 16 se repitió tras la migración y ahora la automatiza `comprobar-enlaces.mjs` (`http://`, `https://` o `//` en `src`/`href`, `@import`, `url()`, `fetch` e `import`). Excepción documentada: el espacio de nombres `http://www.w3.org/2000/svg`. No hay enlaces `<a href>` externos.

Comprobación estructural por script sobre las 10 páginas: `lang="es"`, un solo `<h1>`, enlace «Saltar al contenido» y `<main id="contenido-principal">` presentes, sin `id` duplicados, todo `input`/`select` con su `<label for>` y ninguna `<img>` sin `alt`. En el CSS y JS no hay `outline: none` ni `innerHTML`.

## 2. Lista de accesibilidad (por código)

| Punto | Resultado | Dónde |
|-------|-----------|-------|
| `<html lang="es">` | Cumple en las 10 páginas | línea 2 de cada HTML |
| Un `<h1>` y encabezados en orden | Cumple. El certificado va `h1 → h2 → h3`; el resto `h1 → h2 (→ h3)` | `certificado-pagina.js:50-66`, `index.html:26-48` |
| Teclado y foco visible | Cumple por código. `:focus-visible` con contorno de 3 px, sin `outline: none`; cabecera con contorno blanco | `base.css:43-46`, `base.css:88` |
| «Saltar al contenido» primero y apuntando a `main` | Cumple en las 10 páginas | `.skip-link` en `base.css:62-78` |
| Contraste 4,5:1 y naranja nunca como texto | Cumple por cálculo de los pares definidos (verde `#1F4D3A` sobre crema y blanco, blanco sobre verde, error `#8A1C1C` sobre `#FDECEC`, borde de campo `#5B5B5B`). El naranja solo aparece en bordes y fondos | `base.css:2-9`, `componentes.css:4-8` |
| `<label>` en cada campo | Cumple (script y revisión manual) | formularios de entidad, donante, donación |
| Errores en texto con `aria-describedby` y `aria-invalid` | Cumple. El mensaje lleva el prefijo «Error:» y el foco va al primer campo con error | `errores.js:62-93`, `errores.js:103-114` |
| `alt` en imágenes | Cumple. Solo hay un `<img>` (logotipo en `index.html:25`) con `alt` descriptivo | `index.html:25` |
| Animaciones solo con `no-preference` | Cumple; con `reduce` se anulan | `base.css:152-163` |

## 3. Lista responsive (por código)

| Punto | Resultado | Dónde |
|-------|-----------|-------|
| 320 px sin scroll horizontal | Cumple por código: mobile-first, `rem`, `main` con `max-width`, imágenes con `max-width: 100%`, tablas con scroll interno | `base.css:37`, `base.css:111-117` |
| Zoom al 200 % | Sin anchuras fijas en `px` en el diseño; tamaños en `rem`. Pendiente de confirmar en navegador | `base.css`, `componentes.css` |
| Botones y enlaces de acción de 44×44 px | Cumple tras la corrección 2 (ver apartado 5) | `componentes.css:96-106` |
| Tablas con `<caption>`, `<th scope="col">` y scroll interno | Cumple | `tablas.js:26-36`, `tablas.js:94-98`, `componentes.css:97-114` |
| Impresión del certificado | Cumple por código: oculta cabecera, navegación, pie, botones, avisos y enlaces de salto; fondo blanco, texto negro, `@page` A4 con 2 cm, `break-inside: avoid` | `impresion.css:18-72` |

## 4. Revisión con la skill del art. 24

Ficheros revisados: `src/paginas/certificado.html`, `src/paginas/certificado-pagina.js`, `src/modulos/certificado.js`, `src/estilos/impresion.css`.

| Nº | Punto | Resultado | Ubicación |
|----|-------|-----------|-----------|
| 1 | Entidad donataria (denominación, NIF y domicilio; no se emite si falta alguno) | Cumple | `certificado.js:34-40`, `certificado.js:77-83`, `certificado-pagina.js:54-59` |
| 2 | Donante (nombre, NIF completo y domicilio fiscal; no se emite si falta alguno) | Cumple | `certificado.js:43-50`, `certificado.js:93-97`, `certificado-pagina.js:60-65` |
| 3 | Mención de entidad beneficiaria del mecenazgo y bloqueo si no hay acogida | Cumple | `certificado.js:12-13`, `certificado.js:79-82`, `certificado-pagina.js:72` |
| 4 | Importe, fecha y forma de pago | Cumple | `certificado.js:53-61`, `certificado.js:98-106`, `certificado-pagina.js:66-71` |
| 5 | Carácter irrevocable con referencia al art. 24 | Cumple | `certificado.js:14-15`, `certificado-pagina.js:73` |
| 6 | Fecha de emisión | Cumple | `certificado.js:107-108`, `certificado-pagina.js:74` |
| 7 | Versión imprimible (botón con `window.print()`, `@media print`, A4, `break-inside`) | Cumple | `certificado-pagina.js:78-80`, `impresion.css:18-72` |
| 8 | Aviso de texto orientativo dentro del certificado | Cumple | `certificado.js:16`, `certificado-pagina.js:75` |
| 9 | `textContent` (nunca `innerHTML`), un `h1`, error en texto con enlace de vuelta | Cumple | `certificado-pagina.js:7-12`, `certificado.html:27`, `certificado-pagina.js:29-44` |

Conclusión: cumple los 9 puntos. Es una revisión orientativa de la implementación; el texto del certificado debe revisarlo una asesoría jurídica.

## 5. Fallos encontrados y corregidos

1. **R3.3: el formulario de donación no se ocultaba sin donantes.** `.formulario { display: grid }` anulaba el atributo `hidden` que pone `donacion-alta-pagina.js`, por lo que se veía un formulario inútil junto al aviso. Corregido con `[hidden] { display: none !important; }` en `base.css:39-41`.
2. **R7.6: enlaces de acción por debajo de 44×44 px.** «Ver certificado» en la tabla y los enlaces sueltos «Volver al panel…», «Dar de alta…» y «Registrar…» no tenían área mínima. Corregido en `componentes.css` (regla `main p > a:only-child, .tabla-scroll td a`).
3. **Accesibilidad: enlaces «Ver certificado» idénticos.** Cada fila tenía el mismo texto de enlace. Se añade un texto `sr-only` con el donante y la fecha (`donaciones-pagina.js`, función `crearEnlaceCertificado`).
4. **Cobertura: no había prueba del flujo completo.** Se añade `pruebas/flujo-completo.test.mjs` (carga inicial desde `data/donaciones.json`, alta de donante con consentimiento, rechazo de NIF duplicado, donación, persistencia al reabrir, certificado con NIF completo, importe `1.250,50 €`, textos obligatorios, identificador inexistente y entidad sin acogida).

## 6. Flujo completo (por módulos en Node)

`pruebas/flujo-completo.test.mjs` ejecuta los módulos reales contra un servidor con base SQLite en memoria (`crearServidor(':memory:')`), sin navegador. Resultado: correcto.

Revisión de la parte de interfaz (por código): `donante-alta-pagina.js` → `crearDonante`; `donacion-alta-pagina.js` → `crearDonacion`; `donaciones-pagina.js` enlaza a `certificado.html?id=…`; `certificado-pagina.js` llama a `construirCertificado` y a `window.print()`. Los NIF salen enmascarados en los listados y el selector de donantes (R5.7) y completos solo en el certificado (R4.10).

## 7. Pendiente de verificar en navegador

- Foco visible real, orden de tabulación y comportamiento del enlace «Saltar al contenido».
- Ausencia de scroll horizontal a 320 px y comportamiento con zoom al 200 %.
- Tamaño real de los botones y enlaces (44×44 px) con las herramientas de desarrollo.
- Vista previa de impresión del certificado: una sola página A4, sin cabecera, navegación, pie ni botones, en blanco y negro.
- Que `window.print()` abre el diálogo de impresión.
- Contraste medido con una herramienta (Lighthouse o similar). El cálculo se hizo sobre los valores del CSS.
- Navegación real con `node server.js` en `http://127.0.0.1:3000/`: carga de módulos ES y de las llamadas a la API sin errores en la consola.
- Lectura con un lector de pantalla de los mensajes de error y de los avisos `role="status"`.
- Servidor parado o sin respuesta: aviso en texto con `role="alert"`, botón «Reintentar» y valores del formulario conservados (comprobado solo por código).
- El hook de revisión al guardar (`docs/prueba-hook-revision.md`) sigue pendiente de probar en el IDE.

## 8. Mejora M1: exportar y eliminar donante

- Pruebas de dominio en `pruebas/donantes-m1.test.mjs` (R8.1, R8.3, R8.4): exportación con solo las donaciones propias, borrado en cascada, otros datos intactos, estado original sin modificar y donante inexistente.
- Interfaz revisada por código (`donantes.html`, `donantes-pagina.js`): botones con nombre del donante en texto `sr-only` y área mínima de 44×44 px (`.boton`), `<dialog>` modal con foco inicial en «Cancelar», Escape y «Cancelar» no modifican datos y devuelven el foco al botón de origen, confirmación en la región `role="status"`.
- Pendiente de verificar en navegador: descarga real del JSON, navegación con teclado del diálogo y el foco tras eliminar.
