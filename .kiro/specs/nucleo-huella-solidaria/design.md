# Diseño: Núcleo de Huella Solidaria

## Overview

Este documento describe cómo se implementan los requisitos de `requirements.md` (R1 a R8) con HTML, CSS y JavaScript puros en el navegador y un servidor Node mínimo (`server.js`) que sirve los estáticos y una API JSON sobre SQLite (`node:sqlite`, integrado en Node, sin dependencias npm). El 100 % de los datos vive en `data/huella.db`.

### Decisiones y riesgos

| Decisión | Motivo | Alternativa descartada |
|----------|--------|------------------------|
| Multipágina con módulos ES | Simple, accesible, URLs claras | SPA con enrutador: más código para 3 h |
| SQLite con `node:sqlite` y API JSON en `server.js` | Integridad (claves foráneas, NIF único, `CHECK`), un único almacén y cero dependencias npm | Almacenar en el navegador: sin restricciones de integridad ni copia de seguridad; librería externa de SQLite: añade dependencias |
| Solo `almacenamiento.js` llama a la API | Un único punto de cambio y de gestión de errores de red | `fetch` repartido por las páginas |
| Certificado calculado, no guardado | Sin datos duplicados | Guardar el certificado: riesgo de incoherencia |
| `index.html` en la raíz | Compatibilidad con servidores estáticos | Todo dentro de `src/` |
| Dominio sin DOM | Se prueba sin navegador | Lógica mezclada con la interfaz |
| Cabecera, navegación y pie en el HTML de cada página | Funciona sin JS y no hay parpadeo | Inyección por JS: menos duplicación, pero depende de JS |

Riesgos:
- Los módulos ES y `fetch` requieren servidor HTTP. Se arranca con `node server.js` (Node con `node:sqlite`, versión 22.5 o posterior; en versiones anteriores a 22.13 puede requerir `--experimental-sqlite`). Se documenta en `README.md`.
- `node:sqlite` es un módulo reciente y puede mostrar un aviso de «experimental». Se acepta en un prototipo y se anota en el README.
- El servidor escucha solo en `127.0.0.1`. La API no tiene autenticación, porque no es accesible desde fuera del equipo. Si se expusiera, haría falta autenticación.
- El bloque de cabecera y pie está duplicado en 9 páginas. Se controla con `comprobar-enlaces.mjs`.
- `data/huella.db` no se versiona. Para recuperar los datos de demostración se ejecuta `node scripts/sembrar.mjs --reset`.
- El texto legal es orientativo y está marcado como tal.
- La validación de CIF es más compleja que la de NIF. Se prioriza el formato y el dígito de control, y se cubre con pruebas.

### Paleta y contraste

Colores definidos como variables en `base.css`. Los valores se confirman con una herramienta de contraste antes de entregar.

| Variable | Valor orientativo | Uso |
|----------|-------------------|-----|
| `--verde-oscuro` | `#1F4D3A` | Texto, cabecera, botones primarios |
| `--crema` | `#FAF3E3` | Fondo |
| `--naranja-suave` | `#F2A65A` | Bordes, detalles, fondos de acento con texto oscuro encima |
| `--texto` | `#1B1B1B` | Texto principal |

Verde oscuro sobre crema y texto oscuro sobre naranja tienen contraste alto. El naranja nunca se usa como color de texto sobre crema.

## Architecture

### Arquitectura

Aplicación multipágina con un servidor Node mínimo. Cada página HTML carga un módulo de página (`src/paginas/*.js`) con `<script type="module">`. Esos módulos usan módulos de dominio compartidos y `almacenamiento.js`, que es el único que llama a la API. `server.js` sirve los estáticos y la API JSON, y accede a SQLite con consultas parametrizadas. No hay bundler, framework, CDN ni peticiones a servicios externos.

```
Página HTML ──► módulo de página ──► módulos de dominio ──► almacenamiento.js (async) ──► API JSON ──► server.js ──► data/huella.db
                      │                     │
                      │                     └─ validacion-nif
                      └─ ui (errores, tablas, formato)

scripts/sembrar.mjs ──► data/huella.db   (carga única desde data/donaciones.json, idempotente)
```

Reglas:
- Los módulos de dominio no tocan el DOM. Las funciones de validación, formato y construcción de certificado son puras: reciben datos y devuelven resultados, lo que permite probarlas sin navegador.
- Solo `almacenamiento.js` llama a `fetch`. Es asíncrono y no guarda nada en el navegador.
- Los módulos de página obtienen los datos con `almacenamiento.js`, los pasan a los módulos de dominio y enlazan formularios y tablas.
- El servidor repite las validaciones de dominio y la base de datos garantiza la integridad (claves foráneas, NIF único, `CHECK`). El cliente no es de confianza.
- Cabecera, navegación y pie con enlaces legales están escritos directamente en el HTML de cada página. No se inyectan por JavaScript.

#### Arranque en local
Los módulos ES y `fetch` no funcionan con `file://`. El servidor Node sirve los estáticos y la API desde la raíz del proyecto:

```
node server.js
```

Después se abre `http://127.0.0.1:3000/`. El servidor escucha solo en `127.0.0.1` (puerto 3000 por defecto, configurable con la variable de entorno `PORT`). Si `data/huella.db` no existe, `server.js` crea el esquema vacío; para cargar los datos de demostración se ejecuta `node scripts/sembrar.mjs`. No hay dependencias que instalar. Hay que servir siempre desde la raíz, porque las rutas relativas de las páginas de `src/paginas/` dependen de ello (ver «Rutas relativas», más abajo).

#### Servidor (`server.js`)
**Ejecución exclusivamente local.** La aplicación se ejecuta solo en localhost. El servidor escucha en `127.0.0.1` y se accede con `http://127.0.0.1:3000`. No hay servicios cloud ni recursos externos: ningún HTML, CSS o JS carga CDN, fuentes remotas ni hace peticiones a terceros. La aplicación no se publica en GitHub Pages ni en servicios similares, que no pueden ejecutar `server.js` ni guardar la base SQLite.

- Usa solo módulos integrados: `node:http`, `node:fs`, `node:path` y `node:sqlite` (`DatabaseSync`).
- Exporta una función `crearServidor(rutaBd)` que acepta `':memory:'`, para probarlo con una base en memoria sin tocar `data/huella.db`.
- Activa `PRAGMA foreign_keys = ON` en cada conexión.
- Escucha en `127.0.0.1:3000` por defecto (variable de entorno `PORT` para cambiarlo). Nunca en `0.0.0.0`.
- **Lista cerrada de rutas públicas.** El servidor estático solo sirve:
  - `/` y `/index.html`.
  - Lo que cuelga de `/src/` (páginas, módulos JS y CSS).
  - Lo que cuelga de `/images/`.
  - Cualquier otra ruta que no sea de la API responde **404**, incluidos `data/`, `.kiro/`, `scripts/`, `pruebas/`, `docs/`, `server.js`, `package.json`, `README.md`, ficheros ocultos y cualquier fichero fuera de la lista.
- **Protección contra salida de directorio.** La ruta de la petición se decodifica una sola vez (`decodeURIComponent`, con 404 si falla), se rechaza si contiene el byte nulo, `\` o un segmento `..`, y se resuelve con `path.resolve` contra la raíz del proyecto. Solo se sirve si la ruta resuelta empieza por la raíz permitida (`<raíz>/src/`, `<raíz>/images/` o es exactamente `<raíz>/index.html`) y es un fichero normal. Se comprueba la lista cerrada **después** de resolver la ruta, no sobre el texto recibido.
- Solo se admiten `GET` y `HEAD` para los estáticos; el resto de métodos devuelve 405.
- Los tipos MIME salen de una lista fija de extensiones (`.html`, `.js`, `.css`, `.svg`, `.png`, `.webp`, `.json`, `.ico`). Una extensión desconocida devuelve 404.
- **La API no expone borrados masivos.** No existe ningún endpoint que vacíe tablas ni borre colecciones (`DELETE /api/donantes`, `DELETE /api/donaciones` y similares devuelven 405). El único borrado es `DELETE /api/donantes/:id`, de un donante concreto. Vaciar la base solo es posible desde `node scripts/sembrar.mjs --reset`, en la línea de comandos local.
- Lee el cuerpo JSON con un límite de tamaño (64 KB) y rechaza lo que no sea JSON válido.
- Añade las cabeceras `X-Content-Type-Options: nosniff` y `Referrer-Policy: no-referrer`.

#### Esquema SQL
```sql
CREATE TABLE IF NOT EXISTS entidad (
  id            INTEGER PRIMARY KEY CHECK (id = 1),         -- una sola fila
  denominacion  TEXT    NOT NULL CHECK (length(trim(denominacion)) > 0),
  nif           TEXT    NOT NULL CHECK (length(trim(nif)) > 0),
  domicilio     TEXT    NOT NULL CHECK (length(trim(domicilio)) > 0),
  acogida_ley49 INTEGER NOT NULL CHECK (acogida_ley49 IN (0, 1))
);

CREATE TABLE IF NOT EXISTS donantes (
  id                 TEXT PRIMARY KEY,                       -- 'don-<n>'
  nombre             TEXT NOT NULL CHECK (length(trim(nombre)) > 0),
  nif                TEXT NOT NULL UNIQUE,                   -- en mayúsculas y sin espacios
  domicilio_fiscal   TEXT NOT NULL CHECK (length(trim(domicilio_fiscal)) > 0),
  consentimiento     INTEGER NOT NULL CHECK (consentimiento = 1),
  consentimiento_fecha_hora TEXT NOT NULL,                   -- ISO 8601
  version_politica   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS donaciones (
  id          TEXT PRIMARY KEY,                              -- 'dna-<n>'
  donante_id  TEXT NOT NULL REFERENCES donantes(id) ON DELETE CASCADE,
  fecha       TEXT NOT NULL CHECK (fecha GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  importe     INTEGER NOT NULL CHECK (importe > 0),          -- en céntimos de euro
  forma_pago  TEXT NOT NULL CHECK (forma_pago IN ('transferencia', 'tarjeta', 'bizum', 'efectivo'))
);

CREATE INDEX IF NOT EXISTS idx_donaciones_donante ON donaciones(donante_id);
```

Decisiones del esquema:
- El importe se guarda en **céntimos (entero)** para evitar errores de coma flotante. La API entrega y recibe el importe en euros (número con 2 decimales como máximo) y `server.js` convierte en el límite (`Math.round(euros * 100)`).
- `ON DELETE CASCADE` implementa el borrado del donante con sus donaciones (mejora M1).
- Los identificadores `don-<n>` y `dna-<n>` los genera el servidor: siguiente número libre dentro de una transacción.
- La fecha no futura y el formato de NIF/NIE/CIF no se pueden expresar bien con `CHECK`; los valida el servidor reutilizando los módulos de dominio.

#### API JSON
Todas las respuestas son JSON (`Content-Type: application/json; charset=utf-8`). Los errores devuelven `{ "error": "mensaje en español", "errores": { "campo": "mensaje" } }` (el segundo campo solo en validaciones).

| Método y ruta | Descripción | Respuestas |
|---------------|-------------|------------|
| `GET /api/estado` | Entidad, donantes y donaciones en una sola respuesta | 200 |
| `GET /api/entidad` | Ficha de la entidad (o `null` si no existe) | 200 |
| `PUT /api/entidad` | Guarda la ficha (valida CIF, denominación y domicilio) | 200, 400 |
| `GET /api/donantes` | Lista de donantes | 200 |
| `POST /api/donantes` | Crea un donante (valida campos, documento y consentimiento) | 201, 400, 409 (NIF duplicado) |
| `GET /api/donantes/:id/exportacion` | Donante con consentimiento y sus donaciones | 200, 404 |
| `DELETE /api/donantes/:id` | Elimina el donante y sus donaciones; devuelve el recuento | 200, 404 |
| `GET /api/donaciones` | Lista de donaciones | 200 |
| `POST /api/donaciones` | Crea una donación (valida donante, fecha, importe y forma de pago) | 201, 400, 404 (donante inexistente) |
| `GET /api/salud` | Comprueba que la base responde | 200, 503 |

Reglas de la API:
- Todas las consultas son parametrizadas (`db.prepare('... WHERE nif = ?').get(nif)`). Nunca se concatena ni interpola texto de usuario.
- Los verbos y rutas no listados devuelven 404 o 405 con un JSON de error.
- No hay borrados masivos: el único `DELETE` es el de un donante por su identificador.
- `POST /api/donantes` exige `consentimiento: true` y el servidor pone la fecha y hora del consentimiento y la versión de la política; el cliente no las decide.
- Un fallo de SQLite se traduce a un código y mensaje genéricos; nunca se devuelve la traza ni el texto del error interno.
- La API no tiene endpoint de certificado: el certificado se construye en el navegador con `construirCertificado` a partir del estado leído por `almacenamiento.js` (sigue siendo un dato derivado, no guardado).

### Estructura de carpetas

```
/
├─ index.html                     Inicio (presentación de la ONG)
├─ server.js                      Servidor Node: estáticos + API JSON + SQLite (solo 127.0.0.1)
├─ scripts/
│  └─ sembrar.mjs                 Carga la semilla en la base (idempotente, --reset)
├─ src/
│  ├─ paginas/
│  │  ├─ panel.html               Panel de gestión
│  │  ├─ entidad.html             Ficha de la entidad
│  │  ├─ donante-alta.html        Alta de donantes
│  │  ├─ donantes.html            Listado de donantes
│  │  ├─ donacion-alta.html       Registro de donaciones
│  │  ├─ donaciones.html          Listado de donaciones
│  │  ├─ certificado.html         Certificado (parámetro ?id=)
│  │  ├─ aviso-legal.html
│  │  ├─ politica-privacidad.html
│  │  └─ *.js                     Un módulo por página
│  ├─ modulos/                    Lógica de dominio (sin DOM)
│  ├─ ui/                         Utilidades de interfaz
│  └─ estilos/
│     ├─ base.css                 Variables, tipografía, layout, .sr-only, foco
│     ├─ componentes.css          Formularios, botones, tablas
│     └─ impresion.css            @media print del certificado
├─ data/
│  ├─ huella.db                   Base SQLite con el 100 % de los datos (en .gitignore)
│  └─ donaciones.json             Datos ficticios, solo semilla
├─ images/                        Logotipo e imágenes (SVG o WebP ligeros)
├─ docs/                          README, notas de pruebas, decisiones
└─ pruebas/                       Pruebas de módulos de dominio
```

`index.html` va en la raíz por comodidad de servidor. Las demás páginas viven en `src/paginas/`, de forma que todo el código está en `src/`.

#### Rutas relativas
Se usan siempre rutas relativas, sin barra inicial, para que la app funcione servida desde la raíz del proyecto.

| Desde | Hacia | Ruta |
|-------|-------|------|
| `index.html` | Panel | `src/paginas/panel.html` |
| `index.html` | CSS | `src/estilos/base.css` |
| `index.html` | Script de página | `src/paginas/inicio.js` |
| `src/paginas/*.html` | Inicio | `../../index.html` |
| `src/paginas/*.html` | Otra página | `panel.html` |
| `src/paginas/*.html` | CSS | `../estilos/base.css` |
| `src/paginas/*.html` | Imágenes | `../../images/logo.svg` |
| `src/modulos/almacenamiento.js` | API | Rutas absolutas del origen, `/api/...`, porque la API cuelga de la raíz del servidor y no depende de la página que carga el módulo |

Los `import` entre módulos usan rutas relativas al propio fichero (`../modulos/donantes.js`).

##### Comprobación de rutas
Se ejecuta con el servidor en marcha, tras montar cada página:
1. Arrancar con `node server.js`, abrir `http://127.0.0.1:3000/` y seguir el enlace al panel. Deben cargar estilos, logotipo y script.
2. Desde el panel, volver a inicio con el enlace de la cabecera (`../../index.html`).
3. Abrir cada página de `src/paginas/` y pulsar cada enlace de cabecera, navegación y pie. Ninguno debe devolver 404.
4. Con la consola del navegador abierta, comprobar que no hay errores 404 de CSS, JS, imágenes ni de `/api/...`.
5. Abrir `src/paginas/donantes.html` directamente y comprobar que el listado se carga desde la API (la ruta `/api/...` no depende de la página de entrada). Comprobar también que `/data/huella.db` y `/server.js` devuelven 404.

Esta comprobación también puede automatizarse con un script de `pruebas/` que lea los HTML, extraiga `href` y `src` relativos y compruebe que el fichero existe (ver Testing Strategy).

### Páginas y flujo

```
index ─► panel ─┬─► entidad
                ├─► donante-alta ─► donantes
                ├─► donacion-alta ─► donaciones ─► certificado?id=dna-N
                └─► (enlaces legales en el pie de todas)
```

Todas las páginas comparten, escritos directamente en su HTML: `lang="es"`, enlace «Saltar al contenido», `header` con `nav`, `main id="contenido-principal"` y `footer` con enlaces a aviso legal y política de privacidad. El bloque se copia en cada página (9 páginas), con las rutas ajustadas a su ubicación. A cambio, cabecera, navegación y pie funcionan sin JavaScript y no hay parpadeo al cargar.

`pagina-comun.js` solo recorre los enlaces de `nav` y añade `aria-current="page"` al que apunta a la página actual. Si falla, la navegación sigue completa.

Riesgo: al duplicar el bloque, un cambio de menú obliga a editar todas las páginas. Se mitiga con la comprobación de enlaces de Testing Strategy.

## Components and Interfaces

### Módulos

| Módulo | Responsabilidad | Requisitos |
|--------|-----------------|------------|
| `src/modulos/almacenamiento.js` | Único módulo que llama a la API (`fetch`). Funciones asíncronas para leer el estado y para guardar entidad, donantes y donaciones, exportar y eliminar donantes. Traduce los errores de red y de la API a errores con mensaje en español | R1, R2, R3, R7.9, R7.10 |
| `server.js` | Servidor Node: estáticos, API JSON, validación en servidor y acceso a SQLite con consultas parametrizadas | R1 a R3, R7.8 a R7.10 |
| `scripts/sembrar.mjs` | Carga `data/donaciones.json` en la base de forma idempotente; `--reset` la vacía antes | R3.10, R3.11 |
| `src/modulos/validacion-nif.js` | Validar NIF, NIE y CIF (formato y control) | R1.4, R2.6, R2.7 |
| `src/modulos/entidad.js` | Validar la ficha de la entidad y comprobar si puede emitir certificados; leer y guardar a través de `almacenamiento.js` | R1 |
| `src/modulos/donantes.js` | Validar y crear donantes (a través de `almacenamiento.js`), detectar NIF duplicado, enmascarar NIF, exportar y eliminar donante (mejora) | R2, R5.1, R8 |
| `src/modulos/donaciones.js` | Validar y crear donaciones (a través de `almacenamiento.js`), ordenar por fecha | R3, R5.4 |
| `src/modulos/certificado.js` | Comprobar datos obligatorios y construir el modelo de certificado | R4 |
| `src/modulos/formato.js` | Formato de importe y fecha en español de España | R3.9 |
| `src/ui/errores.js` | Mostrar errores de formulario con `aria-describedby`, `aria-invalid` y foco al primer error | R2.10, R7.5 |
| `src/ui/tablas.js` | Construir tablas accesibles con `<caption>`, `<th scope="col">` y contenedor con scroll | R5 |
| `src/ui/pagina-comun.js` | Solo marca el enlace activo de la navegación (`aria-current="page"`). No genera cabecera, navegación ni pie | R6.6 |
| `src/paginas/*.js` | Un módulo por página | R6 |

### Interfaces principales

```js
// validacion-nif.js
validarDocumento(texto) → { valido: boolean, tipo: 'NIF'|'NIE'|'CIF'|null, motivo?: string }

// donantes.js (validación pura, síncrona)
validarDonante(datos, existentes) → { valido, errores: { campo: mensaje } }
enmascararNif(nif) → string            // "*****23T"
// donantes.js (con almacenamiento, asíncronas)
crearDonante(datos) → Promise<{ ok: true, donante } | { ok: false, errores }>
exportarDonante(id) → Promise<{ donante, donaciones } | null>
eliminarDonante(id) → Promise<{ ok, donacionesEliminadas }>

// donaciones.js
validarDonacion(datos, donantes, hoy) → { valido, errores: { campo: mensaje } }   // pura
crearDonacion(datos) → Promise<{ ok: true, donacion } | { ok: false, errores }>   // con almacenamiento

// certificado.js (puro: recibe el estado ya leído)
construirCertificado(donacionId, estado, hoy) → { ok: true, certificado } | { ok: false, faltan: string[] }

// almacenamiento.js (único que llama a la API; todas asíncronas)
leerEstado() → Promise<{ entidad, donantes, donaciones }>
guardarEntidad(entidad) → Promise<entidad>
crearDonanteApi(datos) → Promise<donante>          // lanza ErrorApi con errores por campo o código 409
crearDonacionApi(datos) → Promise<donacion>        // lanza ErrorApi con errores por campo o código 404
exportarDonanteApi(id) → Promise<{ donante, donaciones }>
eliminarDonanteApi(id) → Promise<{ donacionesEliminadas }>
// ErrorApi: { estado: número HTTP o 0 si no hay red, mensaje, errores?: { campo: mensaje } }
```

Los validadores devuelven mensajes en español. La interfaz decide dónde mostrarlos. Las funciones puras (validación, formato, enmascarado, certificado) siguen sin depender de red ni de DOM; el estado que necesitan se lo pasa quien las llama tras leerlo con `leerEstado()`.

### Cumplimiento de los steering

#### Accesibilidad y responsive (`accesibilidad-responsive.md`)
| Requisito | Cómo se cumple |
|-----------|----------------|
| `lang="es"`, un `h1` | Plantilla común; cada página tiene un único `h1` |
| Teclado y foco visible | Estilo `:focus-visible` con contorno verde oscuro de 3 px y desplazamiento, en `base.css`. Nunca `outline: none` |
| Saltar al contenido | `<a class="skip-link" href="#contenido-principal">` como primer elemento del `body` |
| Contraste 4,5:1 | Variables CSS con pares de color verificados (ver Overview, «Paleta y contraste») |
| Etiquetas y errores | `errores.js` crea `<p id="campo-error">` y añade `aria-describedby` y `aria-invalid`; el foco va al primer campo con error |
| Imágenes | `alt` descriptivo; `alt=""` si son decorativas |
| Movimiento reducido | Transiciones solo dentro de `@media (prefers-reduced-motion: no-preference)` |
| Responsive 320 px | Mobile-first, `max-width` y `rem`; sin anchuras fijas |
| Botones 44×44 px | `min-height: 2.75rem; min-width: 2.75rem` en botones y enlaces de acción |
| Tablas | `<div class="tabla-scroll">` con `overflow-x: auto`, `<caption>` y `<th scope="col">` |

#### Protección de datos (`proteccion-datos.md`)
| Requisito | Cómo se cumple |
|-----------|----------------|
| Enlaces legales en el pie | Escritos directamente en el `<footer>` del HTML de cada página, con la nota «Texto orientativo, revisar con asesoría jurídica» |
| Información básica y consentimiento | El formulario de alta incluye el párrafo de primera capa y la casilla sin `checked`, obligatoria |
| Minimización | El modelo de donante solo tiene los campos de Data Models |
| NIF parcialmente oculto | `enmascararNif` se usa en `tablas.js` para todos los listados; el NIF completo solo aparece en el certificado |
| Datos ficticios | `data/donaciones.json` (solo semilla) con NIF inventados; se indica en `README.md` |
| Almacenamiento único | Todos los datos en `data/huella.db`, fuera de git; el navegador no guarda datos |
| Exposición de red | `server.js` escucha solo en `127.0.0.1` |
| Consultas seguras | Todas las consultas SQL son parametrizadas |
| Sin secrets | No hay claves, tokens ni URLs externas |
| Portabilidad y supresión (mejora M1) | Ver «Mejora M1», a continuación |

#### Mejora M1: exportar y eliminar un donante
Mejora fuera de los requisitos R1 a R7. Se implementa solo si el núcleo está terminado. Cubre el derecho de portabilidad (art. 20 RGPD) y el de supresión (art. 17 RGPD).

**Ubicación en la interfaz:** en la fila de cada donante del listado `donantes.html`, dos botones: «Exportar datos» y «Eliminar». Cada botón incluye en su texto accesible el nombre del donante (por ejemplo, con `aria-label` o texto `sr-only`).

**Exportar datos**
- `exportarDonante(donanteId)` (asíncrona, vía `GET /api/donantes/:id/exportacion`) devuelve un objeto con los datos del donante (incluido el consentimiento) y todas sus donaciones.
- La página lo convierte en un fichero JSON con `Blob` y un enlace `download` generado en el momento (`donante-<id>.json`). El fichero se genera en el navegador a partir de la respuesta y no se envía a ningún tercero.
- El fichero contiene el NIF completo, porque es un dato del propio donante. Se avisa en texto de que debe tratarse con cuidado.

**Eliminar donante y sus donaciones**
- `eliminarDonante(donanteId)` (asíncrona, vía `DELETE /api/donantes/:id`) borra el donante y, por `ON DELETE CASCADE`, sus donaciones, y devuelve cuántas donaciones se han eliminado.
- Antes de borrar se muestra una confirmación con un `<dialog>` modal: nombre del donante, número de donaciones afectadas, aviso de que no se puede deshacer, y botones «Cancelar» (foco inicial) y «Eliminar definitivamente».
- El `<dialog>` atrapa el foco, se cierra con Escape y devuelve el foco al botón que lo abrió.
- Tras borrar se muestra confirmación en texto (`role="status"`) y se actualiza la tabla.
- Se recomienda ofrecer primero la exportación en el propio diálogo.
- Límite conocido: el borrado total elimina también los datos que respaldarían certificados ya emitidos. Para un prototipo con datos ficticios es aceptable. En una entidad real habría que valorar la anonimización y los plazos de conservación fiscal. Se anota en `README.md`.

**Criterios de aceptación** (Requirement 8 de `requirements.md`)
1. WHEN la persona gestora pulsa «Exportar datos» de un donante THEN el sistema SHALL descargar un JSON con sus datos y sus donaciones.
2. WHEN pulsa «Eliminar» THEN el sistema SHALL pedir confirmación indicando cuántas donaciones se borrarán.
3. WHEN confirma THEN el sistema SHALL eliminar el donante y sus donaciones y mostrar confirmación en texto.
4. WHEN cancela o pulsa Escape THEN el sistema SHALL no modificar ningún dato y devolver el foco al botón de origen.

#### Certificado (`certificado.md`)
| Requisito | Cómo se cumple |
|-----------|----------------|
| Entidad y donante con NIF | `construirCertificado` exige estos campos y devuelve `faltan` si alguno falta |
| Mención de beneficiaria del mecenazgo | Texto fijo en `certificado.js`, incluido solo si `acogidaLey49` es `true` |
| Fecha e importe | Se formatean con `formato.js` |
| Carácter irrevocable | Texto fijo en el certificado |
| Imprimible | `impresion.css` con `@media print` y `@page { size: A4; margin: 2cm }`. Oculta cabecera, navegación, pie y botones, fondo blanco y texto negro, y `break-inside: avoid` |
| Botón «Imprimir certificado» | Llama a `window.print()` |

## Data Models

Los datos se guardan en SQLite (tablas `entidad`, `donantes` y `donaciones`, ver «Esquema SQL» en Architecture). La API los entrega al navegador como JSON con esta forma, que es la que consumen los módulos de dominio (`GET /api/estado`):

```json
{
  "entidad": { },
  "donantes": [ ],
  "donaciones": [ ]
}
```

La API usa nombres en camelCase (`domicilioFiscal`, `donanteId`, `formaPago`, `acogidaLey49`) y `server.js` los traduce a las columnas en snake_case.

### Entidad (una sola)
| Campo | Tipo | Notas |
|-------|------|-------|
| `denominacion` | texto | Obligatorio |
| `nif` | texto | CIF válido, obligatorio |
| `domicilio` | texto | Necesario para el certificado |
| `acogidaLey49` | booleano | Si es `false`, no se emiten certificados |

Los requisitos piden denominación, NIF y acogida. El domicilio se incluye (decisión confirmada) porque `certificado.md` exige identificar a la entidad. Debe reflejarse también en R1 de `requirements.md`.

### Donante
| Campo | Tipo | Notas |
|-------|------|-------|
| `id` | texto | Identificador único (`don-<n>`) |
| `nombre` | texto | Nombre y apellidos o razón social |
| `nif` | texto | NIF, NIE o CIF en mayúsculas, único |
| `domicilioFiscal` | texto | Obligatorio |
| `consentimiento` | objeto | `{ aceptado: true, fechaHora: ISO 8601, versionPolitica: "v1.0" }` |

No se guardan email, teléfono ni otros datos (minimización).

### Donación
| Campo | Tipo | Notas |
|-------|------|-------|
| `id` | texto | Identificador único (`dna-<n>`) |
| `donanteId` | texto | Referencia a un donante |
| `fecha` | texto | `AAAA-MM-DD`, no futura |
| `importe` | número | Mayor que 0, máximo 2 decimales. La API usa euros; la base guarda céntimos (entero) |
| `formaPago` | texto | `transferencia`, `tarjeta`, `bizum` o `efectivo` |

### Modelo de certificado (derivado, no se guarda)
`certificado.js` lo construye al abrir la página:
```
{ entidad: {denominacion, nif, domicilio}, donante: {nombre, nif, domicilioFiscal},
  donacion: {id, fecha, importe, formaPago}, fechaEmision, textos: {...} }
```
Como se calcula cada vez, no hay que sincronizarlo con los datos.

### Semilla `data/donaciones.json`
Mismo formato que el objeto anterior, con 3 a 5 donantes y unas 8 donaciones ficticias. Los NIF son inventados y con letra de control válida. Solo lo lee `scripts/sembrar.mjs`; la aplicación en funcionamiento normal no lo toca.

**Sembrado idempotente (`scripts/sembrar.mjs`)**
- Se ejecuta con `node scripts/sembrar.mjs`. Abre `data/huella.db` (la crea con el esquema si no existe) y todo el sembrado ocurre dentro de una única transacción.
- Idempotente: usa `INSERT ... ON CONFLICT DO NOTHING` por clave (`id` en entidad, donantes y donaciones), de modo que ejecutarlo varias veces no duplica ni sobrescribe registros existentes.
- `node scripts/sembrar.mjs --reset` borra primero las tres tablas (donaciones, donantes, entidad) y vuelve a sembrar. Pide que se indique el flag de forma explícita; sin él nunca borra datos.
- Valida que cada registro de la semilla cumple el esquema; si no, la transacción se revierte y se informa del registro con error.
- Exporta una función `sembrar(db, semilla, { reset })` para poder probarla con una base en memoria.

## Correctness Properties

Propiedades que deben cumplirse para cualquier entrada válida del dominio. Se comprueban con las pruebas de dominio de Testing Strategy, con ejemplos fijos y con series de entradas generadas (sin librerías, con un bucle y un generador sencillo de valores).

### Property 1: Enmascarado de NIF

*Para cualquier NIF, NIE o CIF válido, `enmascararNif(nif)` tiene la misma longitud que `nif`, deja visibles solo sus 3 últimos caracteres y nunca devuelve el NIF completo.*

**Validates: Requirements 5.1, 5.2, 5.7**

### Property 2: Entidad no acogida

*Para cualquier estado en el que `acogidaLey49` es `false` y para cualquier donación, `construirCertificado` no devuelve `ok: true`, y la causa indica la falta de acogida a la Ley 49/2002.*

**Validates: Requirements 1.6, 4.7**

### Property 3: Contenido del art. 24

*Para cualquier estado y donación para los que `construirCertificado` devuelve `ok: true`, el certificado contiene siempre los cuatro contenidos: NIF e identificación del donante y de la entidad, mención de que la entidad figura entre las beneficiarias del mecenazgo (Ley 49/2002), fecha e importe de la donación, y carácter irrevocable de la donación.*

**Validates: Requirements 4.2, 4.3, 4.4**

### Property 4: Importe válido

*Para cualquier importe vacío, no numérico, igual a cero, negativo o con más de 2 decimales, `validarDonacion` lo rechaza, y para cualquier importe positivo con 0, 1 o 2 decimales no lo rechaza por este motivo.*

**Validates: Requirements 3.5, 3.6**

### Property 5: Letra de control

*Para cualquier NIF o NIE válido, si se sustituye su letra de control por cualquier otra letra, `validarDocumento` lo rechaza.*

**Validates: Requirements 2.7**

### Property 6: Unicidad del NIF de donante

*Para cualquier secuencia de altas de donantes, el estado nunca contiene dos donantes con el mismo NIF (una vez normalizado a mayúsculas y sin espacios), y un alta con un NIF existente se rechaza sin modificar el estado.*

**Validates: Requirements 2.9**

### Property 7: Formato de documento fiscal

*Para cualquier texto que no tenga formato de NIF, NIE o CIF, `validarDocumento` lo rechaza e indica los formatos admitidos.*

**Validates: Requirements 2.6**

### Property 8: Certificado incompleto

*Para cualquier estado en el que falte algún dato obligatorio de la entidad, del donante o de la donación, `construirCertificado` devuelve `ok: false` y `faltan` nombra cada dato ausente, sin generar nunca un certificado con campos vacíos.*

**Validates: Requirements 4.6**

### Property 9: Consentimiento obligatorio

*Para cualquier alta de donante sin la casilla de consentimiento marcada, `validarDonante` devuelve `valido: false`, aunque el resto de campos sean válidos.*

**Validates: Requirements 2.8**

### Property 10: Fecha de donación

*Para cualquier fecha vacía o posterior a `hoy`, `validarDonacion` rechaza la donación.*

**Validates: Requirements 3.7**

### Property 11: Forma de pago

*Para cualquier forma de pago distinta de `transferencia`, `tarjeta`, `bizum` o `efectivo`, `validarDonacion` rechaza la donación.*

**Validates: Requirements 3.8**

### Property 12: Ordenación de donaciones

*Para cualquier conjunto de donaciones, el listado las ofrece ordenadas por fecha de la más reciente a la más antigua, y ordenar no modifica el conjunto original.*

**Validates: Requirements 5.4**

### Property 13: Formato de importe

*Para cualquier importe válido, `formato` lo muestra con separador de miles, coma decimal, dos decimales y el símbolo del euro (por ejemplo, `1.250,50 €`).*

**Validates: Requirements 3.9**
## Error Handling

| Situación | Comportamiento |
|-----------|----------------|
| Servidor caído o sin red (`fetch` falla) | `almacenamiento.js` lanza `ErrorApi` con `estado: 0`. La página muestra un aviso de texto (`role="alert"`) «No se puede conectar con el servidor. Comprueba que `node server.js` está en marcha» y un botón «Reintentar». Los formularios conservan los valores y no se pierde lo escrito (R7.10) |
| Base de datos no disponible (fichero bloqueado o sin permisos) | La API responde 503 con `{ "error": "La base de datos no está disponible" }`, sin detalles internos. La página muestra el aviso en texto y no da por guardado nada |
| La base no existe | `server.js` la crea con el esquema vacío al arrancar. Si no hay datos, los listados muestran el mensaje de tabla vacía y el aviso indica cómo ejecutar `node scripts/sembrar.mjs` (R3.11) |
| Esquema ausente o dañado | El arranque falla con un mensaje claro en consola y el servidor no se inicia |
| Respuesta no válida de la API (no es JSON) | Se trata como error de servidor y se muestra el mismo aviso de texto |
| NIF duplicado en la base (`UNIQUE`) | La API responde 409 y el formulario muestra el error en el campo NIF (R2.9) |
| Donante inexistente al crear una donación | La API responde 404; el formulario muestra el error en el campo donante |
| `?id=` de certificado inexistente | Mensaje de error y enlace al panel (R4.11) |
| Validación de formularios | Errores en texto junto al campo; se conservan los valores. El cliente valida primero y el servidor vuelve a validar |
| Eliminar donante inexistente (mejora M1) | La API responde 404; mensaje de texto y se refresca el listado |
| Error interno de SQLite | La API responde 500 con mensaje genérico; el detalle se escribe solo en la consola del servidor |

## Testing Strategy

Sin dependencias, por lo que no se usa Jest ni similares. Se usa el ejecutor nativo `node --test`.

### Pruebas con base en memoria
- Las pruebas que necesitan persistencia levantan `crearServidor(':memory:')` en un puerto efímero de `127.0.0.1` (puerto `0`) y llaman a la API real. Nunca tocan `data/huella.db`. Cada prueba (o grupo) crea su propio servidor, así que parten de una base vacía y no dependen del orden.
- Para ejercitar los módulos de dominio con almacenamiento, `almacenamiento.js` permite fijar la URL base de la API (por ejemplo, `configurarApi(urlBase)`), de forma que las pruebas la apunten al servidor en memoria.
- `sembrar(db, semilla, { reset })` se prueba con una base en memoria: ejecutarla dos veces deja el mismo número de filas, y `reset` vacía y vuelve a cargar.
- Las restricciones de la base se prueban directamente: NIF duplicado (`UNIQUE`), clave foránea (donación con donante inexistente), `CHECK` de importe (cero y negativo) y de forma de pago, y borrado en cascada.
- Casos de `crearDonante` y `crearDonacion`: éxito, NIF duplicado, donante inexistente y consentimiento ausente.
- Prueba de rutas no públicas: contra el servidor en memoria, `GET /data/huella.db`, `GET /server.js` y `GET /../package.json` devuelven 404 (esta última se envía con un cliente de bajo nivel, `node:http` con `path` sin normalizar, y también en su forma codificada `/%2e%2e/package.json`). Se comprueban además `/data/donaciones.json`, `/scripts/sembrar.mjs`, `/.kiro/steering/producto.md` y `/package.json`, que también devuelven 404, mientras que `/index.html` y `/src/estilos/base.css` devuelven 200. `DELETE /api/donantes` y `DELETE /api/donaciones` devuelven 405.

### Pruebas automáticas de dominio
- Los módulos puros de `src/modulos/` (validación, formato, enmascarado, certificado) se prueban con `node --test`, sin DOM ni red. Cada caso usa un ayudante `afirmar(condicion, descripcion)` o `node:assert`.
- Casos principales:
  - `validacion-nif`: NIF, NIE y CIF válidos e inválidos (formato y letra de control), minúsculas y espacios.
  - `donantes`: campos obligatorios, consentimiento, NIF duplicado, `enmascararNif` con NIF cortos.
  - `donaciones`: importe cero, negativo, con 3 decimales, fecha futura, forma de pago no permitida.
  - `certificado`: faltan datos, entidad no acogida, certificado completo con todos los textos obligatorios.
  - `formato`: importes como `1.250,50 €`.
  - `donantes` (mejora M1): `exportarDonante` incluye las donaciones del donante y ninguna ajena; `eliminarDonante` borra el donante y sus donaciones, deja intactas las demás y no modifica el estado original.
- Script `pruebas/comprobar-enlaces.mjs` (ejecutado con `node`): lee los HTML, extrae los `href` y `src` relativos, comprueba que cada fichero existe y que cada página tiene los enlaces legales en el `<footer>`.

### Pruebas manuales (lista de comprobación en `docs/pruebas.md`)
- Flujo completo: alta de donante → donación → certificado → impresión (vista previa).
- Teclado: recorrer cada página solo con Tab, comprobar foco visible y enlace de salto.
- Responsive: 320 px y zoom al 200 %, sin scroll horizontal de página.
- Errores: enviar formularios vacíos, comprobar mensajes y foco.
- Impresión: vista previa con elementos ocultos y una sola página.
- Persistencia: recargar y comprobar que los datos se conservan; detener y volver a arrancar `node server.js` y comprobar que siguen. Probar con el servidor parado y comprobar el aviso de texto y el botón «Reintentar».
- Rutas relativas: seguir la comprobación de «Rutas relativas» (Architecture) con el servidor `node server.js`.
- Mejora M1: exportar un donante y revisar el JSON; eliminar con el diálogo usando solo teclado (foco inicial en «Cancelar», Escape cancela, el foco vuelve al botón).
- Accesibilidad: revisión con las herramientas de desarrollo del navegador (Lighthouse o equivalente) y comprobación de contraste.

### Trazabilidad
Cada caso de prueba menciona el requisito que cubre (por ejemplo, «R2.7»). Las pruebas de las propiedades de Correctness Properties indican además su número (Property 1 a Property 13).
