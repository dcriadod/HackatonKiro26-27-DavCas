# Huella Solidaria

INTEGRANTES: David Criado Díez, Lucas Sánchez Gimeno

Prototipo web para que una ONG ficticia de protección animal con sede en Zaragoza registre donaciones en dinero y emita certificados imprimibles válidos para la deducción del IRPF (art. 24 de la Ley 49/2002).

Flujo principal: **registrar donante → registrar donación → emitir certificado → imprimir o guardar como PDF** desde el navegador.

Está hecho con HTML, CSS y JavaScript puros (módulos ES) en el navegador, sin librerías ni recursos remotos. Un servidor mínimo de Node.js (`server.js`, sin dependencias npm) sirve la aplicación y una API JSON. Todos los datos (entidad, donantes y donaciones) se guardan en una base SQLite local, `data/huella.db`, que no se versiona. El navegador no guarda datos de la aplicación.

> **Aviso: datos ficticios y textos orientativos.**
> Todos los datos (entidad, donantes, NIF, importes) son inventados. Los NIF tienen formato válido pero no corresponden a personas reales. El aviso legal, la política de privacidad y el texto del certificado son orientativos y deben revisarse con asesoría jurídica antes de cualquier uso real.

## Funcionamiento exclusivamente local

La aplicación se ejecuta solo en localhost. El servidor escucha en `127.0.0.1` (nunca en `0.0.0.0`) y se accede con <http://127.0.0.1:3000>. No usa servicios cloud ni recursos externos: sin CDN, fuentes remotas ni peticiones a terceros. No se publica en GitHub Pages ni en servicios similares (Netlify, Vercel, etc.): un alojamiento estático no tiene servidor ni base de datos, y los datos son personales aunque en la demo sean ficticios. `python -m http.server` y `npx http-server` ya no sirven, porque no ofrecen la API.

## Requisitos

- Node.js 22.5 o posterior, por el módulo integrado `node:sqlite`. Al arrancar, Node puede mostrar un aviso de módulo experimental (`ExperimentalWarning: SQLite is an experimental feature`). Es esperable y no indica un fallo.
- No hay que instalar dependencias (no hay `node_modules`).

## Arranque

Desde la raíz del proyecto:

```bash
node server.js
```

Después, abrir <http://127.0.0.1:3000/>. Para usar otro puerto, definir la variable de entorno `PORT`.

La primera vez, la base `data/huella.db` se crea vacía. Para cargar los datos ficticios de demo desde `data/donaciones.json`:

```bash
node scripts/sembrar.mjs --reset
```

`--reset` borra donaciones, donantes y entidad de la base y vuelve a cargar la semilla en una transacción. Sin `--reset`, el sembrado es idempotente: no duplica ni pisa registros existentes. `data/donaciones.json` solo se usa como semilla; la aplicación no lo lee en funcionamiento normal.
## Estructura de carpetas

```
server.js           Servidor Node (estáticos + API JSON, solo 127.0.0.1)
index.html          Página de inicio (presentación de la ONG)
src/
  paginas/          Panel, entidad, donantes, donaciones, certificado y páginas legales
  modulos/          Lógica de dominio: almacenamiento (único módulo que llama a la API),
                    validación de NIF, donantes, donaciones, entidad, certificado y formato
  ui/               Utilidades de interfaz: errores accesibles, tablas, navegación
  estilos/          base.css, componentes.css e impresion.css
data/               huella.db (SQLite, no versionada) y donaciones.json (solo semilla)
scripts/            sembrar.mjs (carga la semilla en la base)
images/             Logotipos
docs/               Documentación (briefing, pitch y plantilla HTML de referencia)
pruebas/            Pruebas automáticas y comprobación de enlaces y recursos externos
.kiro/              Specs, steering, hook y skill de Kiro
```

## Pruebas

Requieren Node.js 22.5 o posterior. Se ejecutan desde la raíz del proyecto y no necesitan que el servidor esté arrancado:

```bash
# Pruebas automáticas (68 pruebas)
node --test pruebas/

# Comprobación de rutas y enlaces, del pie legal y de recursos externos
node pruebas/comprobar-enlaces.mjs
```

Las pruebas cubren NIF/NIE/CIF, donantes, donaciones, certificado, datos sintéticos, el flujo completo y el servidor. Ninguna toca `data/huella.db`: usan una base en memoria (`crearServidor(':memory:')`). `pruebas/servidor-memoria.test.mjs` incluye pruebas permanentes de:

- **Rutas prohibidas:** `/data/huella.db`, `/server.js` y `/../package.json` (también codificada) devuelven 404, y `/index.html` devuelve 200.
- **Sin borrados masivos:** `DELETE /api/donantes` y `DELETE /api/donaciones` devuelven 405.
- **Sembrado idempotente:** sembrar dos veces no duplica datos, y `--reset` deja los mismos datos.

`comprobar-enlaces.mjs` también comprueba que `index.html`, `src/` e `images/` no cargan recursos externos (`http://`, `https://` o `//` en `src`/`href`, `@import`, `url()`, `fetch` e `import`). Excepción documentada: el espacio de nombres `http://www.w3.org/2000/svg`, que no se descarga.

Estas pruebas no sustituyen la revisión en un navegador (ver `docs/pruebas.md`).
## Lista de comprobación de accesibilidad (WCAG 2.1 AA)

Revisar en cada página:

- [ ] `<html lang="es">`.
- [ ] Un solo `<h1>` y encabezados en orden (`h1 → h2 → h3`), sin saltar niveles.
- [ ] Todo se puede usar solo con teclado, con orden de tabulación igual al visual, y el foco es visible en todos los elementos interactivos.
- [ ] El enlace «Saltar al contenido» es el primer elemento enfocable y lleva a `<main id="contenido-principal">`.
- [ ] Contraste mínimo de 4,5:1 en texto normal y 3:1 en texto grande y componentes. El naranja no se usa como color de texto sobre crema.
- [ ] Cada campo de formulario tiene su `<label>` asociado.
- [ ] Los errores se muestran como texto y se vinculan al campo con `aria-describedby` y `aria-invalid="true"`. No se indican solo con color.
- [ ] Toda imagen tiene `alt`: descriptivo si informa, `alt=""` si es decorativa.
- [ ] Las animaciones y transiciones solo se aplican con `prefers-reduced-motion: no-preference`.

## Lista de comprobación responsive

- [ ] A 320 px de ancho la página es usable y no tiene scroll horizontal.
- [ ] Con zoom al 200 % el contenido sigue legible y utilizable, sin pérdida de información.
- [ ] Botones y enlaces de acción miden al menos 44×44 px.
- [ ] Las tablas tienen `<caption>`, `<th scope="col">` y scroll horizontal interno, sin ensanchar la página.
- [ ] El certificado se imprime correctamente con «Imprimir certificado» (vista previa de impresión): sin cabecera, navegación, pie ni botones, en blanco y negro, en una sola página A4.

## Protección de datos

- Los formularios con datos personales incluyen la información básica de protección de datos y una casilla de consentimiento sin marcar por defecto.
- Los listados muestran el NIF parcialmente oculto. El NIF completo solo aparece en el certificado.
- Los datos personales se guardan solo en data/huella.db, en el equipo local, y no se versionan. El navegador no guarda datos personales.
- Solo se guardan los datos necesarios para registrar la donación y emitir el certificado.
- Derechos de portabilidad y supresión (mejora M1): en el listado de donantes, «Exportar datos» descarga un JSON local (con el NIF completo) y «Eliminar» borra al donante y todas sus donaciones tras una confirmación. Límite conocido: el borrado total elimina también los datos que respaldarían certificados ya emitidos. En una entidad real habría que valorar la anonimización y los plazos de conservación fiscal.
