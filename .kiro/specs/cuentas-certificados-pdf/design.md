# Diseño: Cuentas de donantes y certificados en PDF

## Overview

Este documento describe cómo se implementan los requisitos de `requirements.md` (Requirement 1 a Requirement 11) sobre el código ya existente de `nucleo-huella-solidaria`: un servidor Node (`server.js`) con `node:sqlite`, páginas HTML con módulos ES y un único módulo cliente de la API (`almacenamiento.js`).

La ampliación añade tres capacidades:

1. **Cuentas y sesiones**: registro de personas donantes, inicio y cierre de sesión, y control de acceso por perfil (`donante` y `gestor`).
2. **Donaciones propias**: la persona donante registra y consulta solo sus donaciones.
3. **Certificados en PDF**: un certificado por donación y un certificado resumen por ejercicio fiscal (o de todos), generados en el servidor sin dependencias.

### Decisiones y riesgos

| Decisión | Motivo | Alternativa descartada |
|----------|--------|------------------------|
| Identificación por NIF/NIE/CIF y contraseña, sin correo | Minimización de datos; el NIF ya es obligatorio para el certificado | Correo electrónico: dato extra sin finalidad y sin envío de correo en alcance |
| Hash con `scrypt` de `node:crypto` y sal aleatoria por cuenta | Integrado en Node, sin npm, resistente a fuerza bruta | `sha256` simple: demasiado rápido; `bcrypt`/`argon2`: requieren paquetes |
| Cookie de sesión `HttpOnly`, `SameSite=Strict`, con identificador opaco; en la base solo se guarda su SHA-256 | El JavaScript de la página no puede leerla y un volcado de la base no permite reutilizar sesiones | Token en `localStorage`: prohibido por el steering y legible por scripts |
| Control de acceso solo en el servidor; la identidad sale de la sesión, nunca del cuerpo ni de la URL | Evita acceder a datos ajenos manipulando peticiones | Filtrar en el cliente |
| El gestor mantiene la API actual, ahora protegida con sesión y perfil | Reutiliza el núcleo sin reescribirlo | Duplicar rutas de gestión |
| Generador de PDF propio (`servidor/pdf.js`), PDF 1.4 con fuentes estándar Helvetica y codificación WinAnsi | Sin dependencias npm y sin servicios externos; los documentos son texto y tablas simples | WeasyPrint/ReportLab (otra pila), PDFKit (npm), `window.print` (no es una descarga de fichero) |
| Los importes se suman en céntimos enteros | Sin errores de coma flotante en los totales fiscales | Sumar euros decimales |
| El modelo del certificado resumen es una función pura (`certificado-resumen.js`) | Se prueba sin red ni PDF | Calcular totales dentro del generador de PDF |
| El bloqueo por intentos fallidos se registra por NIF recibido, exista o no la cuenta | El mensaje de bloqueo no revela qué NIF están registrados | Contar solo en cuentas existentes: permitiría enumerar cuentas |

Riesgos:
- La aplicación no cobra ni verifica pagos (sin pasarela). El certificado se basa en la donación declarada. Se avisa en la interfaz y en la documentación de que la entidad debe confirmar el cobro antes de entregar el certificado a efectos fiscales reales.
- Las rutas y pruebas existentes llamaban a la API sin sesión. Hay que adaptarlas para iniciar sesión como gestor (ver Testing Strategy).
- Un PDF mal construido es ilegible. Se mitiga con una prueba que valida la estructura (`%PDF-`, `xref`, `%%EOF`) y los desplazamientos reales.
- Los textos legales son orientativos y están marcados como tales.

## Architecture

```mermaid
flowchart LR
  subgraph Navegador
    P[Página HTML] --> M[Módulo de página]
    M --> D[Módulos de dominio puros]
    M --> A[almacenamiento.js<br/>único con fetch]
  end
  A -->|/api/... + cookie de sesión| S[server.js]
  subgraph Servidor Node 127.0.0.1:3000
    S --> AU[servidor/cuentas.js<br/>hash, sesiones, bloqueo]
    S --> CE[servidor/certificados-pdf.js]
    CE --> PDF[servidor/pdf.js<br/>escritor de PDF]
    CE --> DOM[src/modulos/certificado.js<br/>src/modulos/certificado-resumen.js]
    S --> DB[(data/huella.db)]
    AU --> DB
  end
```

Reglas:
- Los módulos de `src/modulos/` siguen sin tocar el DOM. `certificado.js` y el nuevo `certificado-resumen.js` son puros y los importa también el servidor.
- Solo `almacenamiento.js` llama a `fetch`. Añade las funciones de cuenta, sesión, donaciones propias y descarga de PDF.
- El servidor repite todas las validaciones. La base de datos garantiza la integridad (claves foráneas, `UNIQUE`, `CHECK`).
- El código exclusivo del servidor vive en `servidor/`, fuera de las rutas públicas (el servidor estático sigue sirviendo solo `index.html`, `src/` e `images/`).
- Todas las consultas son parametrizadas.

### Flujo de la persona donante

```mermaid
sequenceDiagram
  participant U as Persona donante
  participant N as Navegador
  participant S as Servidor Node
  U->>N: Rellena el registro y acepta el consentimiento
  N->>S: POST /api/registro
  S-->>N: 201 y cuenta creada
  U->>N: Inicia sesión con NIF y contraseña
  N->>S: POST /api/sesion
  S-->>N: 200 + Set-Cookie sesión (HttpOnly, SameSite=Strict)
  U->>N: Registra una donación
  N->>S: POST /api/mis/donaciones
  S-->>N: 201
  U->>N: Pulsa Descargar PDF
  N->>S: GET /api/mis/donaciones/dna-N/certificado.pdf
  S-->>N: 200 application/pdf (attachment)
```

### Páginas nuevas y cambios

| Página | Perfil | Función |
|--------|--------|---------|
| `src/paginas/registro.html` | Público | Registro de persona donante |
| `src/paginas/iniciar-sesion.html` | Público | Inicio de sesión (donante o gestor) |
| `src/paginas/mi-cuenta.html` | Donante | Panel de la persona donante con enlaces a sus páginas |
| `src/paginas/mis-donaciones.html` | Donante | Tabla de sus donaciones con «Descargar PDF» |
| `src/paginas/donar.html` | Donante | Formulario de donación (sin campo de donante) |
| `src/paginas/mi-certificado.html` | Donante | Certificado en pantalla de una donación (`?id=`) y botón de descarga |
| `src/paginas/mis-certificados.html` | Donante | Selector de ejercicio y descarga del certificado resumen |
| Páginas de gestión existentes | Gestor | Sin cambios de contenido; exigen sesión de gestor |

- Cabecera, navegación y pie siguen escritos en el HTML de cada página. La navegación incluye de forma estática «Iniciar sesión» y «Registrarse». Un módulo nuevo, `src/ui/sesion.js`, consulta `obtenerSesion()` y, si hay sesión, sustituye esos enlaces por el nombre de la cuenta y «Cerrar sesión». Sin JavaScript la navegación sigue completa.
- Las páginas protegidas llaman a `obtenerSesion()` al cargar. Si responde 401 redirigen a `iniciar-sesion.html?motivo=sesion`. La protección real está en el servidor.
- Tras iniciar sesión, el gestor va a `panel.html` y la persona donante a `mi-cuenta.html`.
- Cada página nueva incluye `lang="es"`, el enlace «Saltar al contenido», landmarks, un único `h1` y el pie con los enlaces legales, y se añade a `comprobar-enlaces.mjs`.

### Estructura de carpetas (nuevos ficheros)

```
server.js                           Ruteo, guardas de sesión y perfil, cabeceras
servidor/
├─ cuentas.js                       Hash de contraseña, sesiones, bloqueo, alta de cuenta
├─ certificados-pdf.js              Compone el PDF individual y el resumen
└─ pdf.js                           Escritor de PDF (páginas, texto, líneas, xref)
scripts/crear-gestor.mjs            Crea o actualiza una cuenta de gestor
src/modulos/certificado-resumen.js  Modelo puro del certificado resumen
src/modulos/cuentas-validacion.js   Validación pura del registro y del inicio de sesión
src/ui/sesion.js                    Navegación según la sesión
src/paginas/*.html y *.js           Páginas nuevas de la tabla anterior
```

## Components and Interfaces

### Módulos

| Módulo | Responsabilidad | Requisitos |
|--------|-----------------|------------|
| `src/modulos/cuentas-validacion.js` | Valida el registro (nombre, documento, domicilio, contraseña y repetición, consentimiento) e inicio de sesión. Puro | 1.4 a 1.8 |
| `servidor/cuentas.js` | `scrypt` con sal, comparación de tiempo constante, alta de cuenta, sesiones (crear, leer, caducar, cerrar), bloqueo por intentos | 1, 2, 3, 5 |
| `server.js` | Lee la cookie, resuelve la sesión, aplica guardas (`requiereSesion`, `requierePerfil`, comprobación de `Origin` y tipo de contenido), enruta | 3, 4 |
| `src/modulos/certificado.js` | Ya existe. Se reutiliza para validar y construir el modelo del certificado individual | 7.3 a 7.8 |
| `src/modulos/certificado-resumen.js` | Agrupa por ejercicio, suma en céntimos, calcula el total general y valida los datos obligatorios. Puro | 8.1, 8.3, 8.4, 8.7, 8.8 |
| `servidor/pdf.js` | Escribe un PDF válido: páginas A4, texto con Helvetica y WinAnsi, líneas, ajuste de línea, tabla de referencias cruzadas | 7.1, 7.9, 7.10, 8.5 |
| `servidor/certificados-pdf.js` | Convierte el modelo del certificado en páginas con `pdf.js` | 7, 8 |
| `src/modulos/almacenamiento.js` | Añade las llamadas de cuenta, sesión, donaciones propias y descarga de PDF (devuelve un `Blob`) | 1, 3, 6, 7, 8, 9 |
| `src/ui/sesion.js` | Muestra el nombre y «Cerrar sesión» o los enlaces de acceso; redirige si hace falta | 3.6, 3.7, 4.6 |
| `src/ui/avisos.js` | Ya existe. Muestra los avisos `role="alert"` de fallo de descarga | 9.3 |

### API

Todas las respuestas son JSON salvo los PDF. Los errores usan `{ "error": mensaje, "errores": { campo: mensaje } }`.

| Método y ruta | Perfil | Descripción | Respuestas |
|---------------|--------|-------------|------------|
| `POST /api/registro` | Público | Crea la persona donante y su cuenta; no inicia sesión | 201, 400, 409 |
| `POST /api/sesion` | Público | Inicia sesión con `nif` y `password`; envía `Set-Cookie` | 200, 400, 401, 429 |
| `GET /api/sesion` | Cualquiera | Devuelve `{ nombre, perfil }` de la sesión actual | 200, 401 |
| `DELETE /api/sesion` | Cualquiera | Cierra la sesión y borra la cookie | 200 |
| `GET /api/mis/donaciones` | Donante | Sus donaciones, de la más reciente a la más antigua, con el NIF enmascarado | 200, 401, 403 |
| `POST /api/mis/donaciones` | Donante | Crea una donación de la sesión (`fecha`, `importe`, `formaPago`) | 201, 400, 401, 403 |
| `GET /api/mis/ejercicios` | Donante | Ejercicios con donaciones | 200, 401, 403 |
| `GET /api/mis/donaciones/:id/certificado` | Donante | Modelo del certificado para mostrarlo en pantalla | 200, 401, 404, 422 |
| `GET /api/mis/donaciones/:id/certificado.pdf` | Donante | PDF individual | 200, 401, 404, 422 |
| `GET /api/mis/certificado-resumen.pdf?ejercicio=2025\|todos` | Donante | PDF resumen | 200, 400, 401, 404, 422 |
| Rutas actuales (`/api/estado`, `/api/entidad`, `/api/donantes...`, `/api/donaciones...`) | Gestor | Sin cambio de contrato | las actuales y 401, 403 |
| `GET /api/salud` | Público | Sin cambio | 200, 503 |

Reglas:
- **Guardas.** Cada ruta declara su perfil. Sin sesión válida responde 401 y con perfil insuficiente 403. Un recurso ajeno responde 404 con el mismo mensaje que uno inexistente. El método no permitido (405) se decide antes que la sesión, para conservar el comportamiento actual de los borrados masivos.
- **Identidad.** `donanteId` y `perfil` se obtienen siempre de la sesión. Si el cuerpo trae `donanteId`, `perfil` o `rol`, se ignoran.
- **Origen y tipo de contenido.** Las peticiones `POST`, `PUT` y `DELETE` que llevan `Origin` distinto de `http://127.0.0.1:<puerto>` o `Content-Type` distinto de `application/json` responden 403. El cliente envía siempre `application/json` (con cuerpo `{}` si no tiene datos). Las peticiones sin `Origin` (pruebas con `node:http`) se aceptan si el tipo de contenido es correcto.
- **Cabeceras de PDF.** `Content-Type: application/pdf`, `Content-Disposition: attachment; filename="certificado-dna-12-2025.pdf"`, `Cache-Control: no-store` y `X-Content-Type-Options: nosniff`.
- **Cabeceras de API.** Las respuestas con datos de cuenta llevan `Cache-Control: no-store`.
- **Estáticos.** La lista cerrada de rutas públicas no cambia; `servidor/` queda fuera de ella.

### Cookie de sesión

```
Set-Cookie: hs_sesion=<32 bytes aleatorios en base64url>; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800
```

- Sin atributo `Domain`, de modo que queda ligada al host `127.0.0.1`.
- Sin `Secure`, porque el acceso es por HTTP a localhost. Se documenta como límite.
- El servidor guarda solo `sha256(token)`. Una sesión caduca a las 8 horas de crearse (`caduca_en`), se invalida al cerrar sesión y se limpia al arrancar y al consultar.

### Interfaces principales

```js
// cuentas-validacion.js (puro)
validarRegistro(datos) → { valido, errores: { campo: mensaje } }
// datos: { nombre, nif, domicilioFiscal, password, repetirPassword, consentimiento }

// servidor/cuentas.js
hashPassword(password) → { sal: string, hash: string }            // scrypt, N=16384 por defecto
verificarPassword(password, sal, hash) → boolean                   // timingSafeEqual
registrarDonante(db, datos, ahora) → { donante, cuenta }
iniciarSesion(db, nif, password, ahora) → { token, cuenta } | lanza ErrorHttp 401/429
resolverSesion(db, token, ahora) → { cuentaId, perfil, donanteId, nombre } | null
cerrarSesion(db, token) → void
crearGestor(db, { nif, nombre, password }) → cuenta               // usado por el script y las pruebas

// certificado-resumen.js (puro)
construirResumen(entidad, donante, donaciones, ejercicio, hoy) →
  { ok: true, resumen: { entidad, donante, ejercicios: [{ ejercicio, donaciones, totalCentimos }], totalCentimos, fechaEmision, textos } }
  | { ok: false, faltan: string[], motivo?: string, sinDonaciones?: true }
ejerciciosDisponibles(donaciones) → string[]                       // años ascendentes distintos
nombreFicheroCertificado(donacionId, fecha) → 'certificado-dna-12-2025.pdf'

// servidor/pdf.js
crearDocumento({ titulo }) → Documento
Documento.nuevaPagina() → Pagina                                   // A4, 595 × 842 pt
Pagina.texto(x, y, cadena, { tamano, negrita }) → void
Pagina.parrafo(x, y, ancho, cadena, opciones) → yFinal             // ajuste de línea con anchos de Helvetica
Pagina.linea(x1, y1, x2, y2) → void
Documento.generar() → Buffer                                       // %PDF-1.4 ... %%EOF

// almacenamiento.js (nuevas, todas asíncronas)
registrarse(datos), iniciarSesionApi(nif, password), obtenerSesion(), cerrarSesionApi()
leerMisDonaciones(), crearMiDonacion(datos), leerMisEjercicios()
leerMiCertificado(id)
descargarCertificadoPdf(id) → Promise<{ blob, nombreFichero }>
descargarResumenPdf(ejercicio) → Promise<{ blob, nombreFichero }>
```

### Generación del PDF

- **Estructura.** Catálogo, árbol de páginas, una página por objeto, una secuencia de contenido por página, las fuentes `Helvetica` y `Helvetica-Bold` con `/Encoding /WinAnsiEncoding`, el diccionario de información (título y productor) y la tabla `xref` con los desplazamientos en bytes reales. El fichero se escribe en `latin1` para que los desplazamientos coincidan con los bytes.
- **Codificación del texto.** Cada cadena se convierte a bytes WinAnsi y se escribe como cadena hexadecimal (`<48656C6C6F>`), de modo que no hace falta escapar paréntesis ni barras. Se cubren las letras con tilde, la eñe, `¿ ¡`, las comillas españolas y el euro (`0x80`). Un carácter que no existe en WinAnsi se sustituye por `?`.
- **Ajuste de línea.** `pdf.js` incluye la tabla de anchos de Helvetica (unidades de 1/1000 del tamaño) para el rango imprimible, y reutiliza el ancho de la letra base para las vocales acentuadas. Con ella calcula los saltos de línea de los párrafos largos.
- **Certificado individual.** Una página A4: título, bloque de la entidad (denominación, NIF, domicilio), bloque de la persona donante (nombre o razón social, NIF completo, domicilio fiscal), importe en formato español (`1.250,50 €`), fecha, forma de pago, identificador de la donación, mención de entidad beneficiaria del mecenazgo, declaración de carácter irrevocable, fecha de emisión y aviso de texto orientativo. El texto fijo sale de las mismas constantes que `certificado.js`, para que pantalla y PDF digan lo mismo.
- **Certificado resumen.** Cabecera con entidad y persona donante, una tabla por ejercicio (fecha, forma de pago, importe) con su total, el total general, las menciones legales, la fecha de emisión y el aviso orientativo. Cuando las filas no caben se abre otra página, que repite el título y lleva «Página X de Y». Las filas por página son una constante (por defecto 30).
- **Sin dependencias.** `pdf.js` usa solo `Buffer` y cadenas.

## Data Models

Las tablas existentes (`entidad`, `donantes`, `donaciones`) no cambian. Se añaden tres tablas con `CREATE TABLE IF NOT EXISTS`, de modo que una base existente se actualiza al arrancar el servidor sin perder datos.

```sql
CREATE TABLE IF NOT EXISTS cuentas (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  nif         TEXT NOT NULL UNIQUE,                    -- en mayúsculas y sin espacios
  nombre      TEXT NOT NULL CHECK (length(trim(nombre)) > 0),
  perfil      TEXT NOT NULL CHECK (perfil IN ('donante', 'gestor')),
  donante_id  TEXT REFERENCES donantes(id) ON DELETE CASCADE,
  sal         TEXT NOT NULL,                           -- base64
  hash        TEXT NOT NULL,                           -- base64 del resultado de scrypt
  creada_en   TEXT NOT NULL,                           -- ISO 8601
  CHECK ((perfil = 'donante' AND donante_id IS NOT NULL) OR (perfil = 'gestor' AND donante_id IS NULL))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_cuentas_donante ON cuentas(donante_id) WHERE donante_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS sesiones (
  token_hash  TEXT PRIMARY KEY,                        -- sha256 en hexadecimal
  cuenta_id   INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE,
  creada_en   TEXT NOT NULL,
  caduca_en   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS intentos_acceso (
  nif             TEXT PRIMARY KEY,                    -- el NIF recibido, exista o no la cuenta
  fallos          INTEGER NOT NULL CHECK (fallos >= 0),
  bloqueado_hasta TEXT                                 -- ISO 8601, nulo si no está bloqueado
);
```

Decisiones:
- Una cuenta de donante apunta a un registro de `donantes`; el consentimiento y el domicilio fiscal siguen viviendo allí, sin duplicar datos. El `UNIQUE` parcial garantiza una sola cuenta por donante.
- Si ya existe un donante dado de alta por la persona gestora con el mismo NIF y sin cuenta, el registro crea solo la cuenta y conserva sus donaciones (Requirement 1.9). Si ya tiene cuenta, responde 409. Se hace en una transacción.
- La cuenta de gestor no tiene `donante_id`. Su NIF también debe ser único entre cuentas.
- `hash` y `sal` no salen nunca de `servidor/cuentas.js`. Las funciones que construyen respuestas JSON no seleccionan esas columnas.
- La caducidad y el bloqueo se calculan con un reloj inyectable (`opciones.reloj`), para probarlos sin esperar.

### Modelo del certificado resumen (derivado, no se guarda)

```
{ entidad: { denominacion, nif, domicilio },
  donante: { nombre, nif, domicilioFiscal },
  ejercicios: [ { ejercicio: '2025', donaciones: [{ id, fecha, importe, formaPago }], totalCentimos } ],
  totalCentimos, fechaEmision, textos: { beneficiaria, irrevocable, orientativo } }
```

Los importes del modelo viajan en céntimos enteros y se convierten a euros solo al formatearlos.

### Datos de demostración

`scripts/sembrar.mjs` se amplía para crear, de forma idempotente (`INSERT ... ON CONFLICT DO NOTHING`):
- una cuenta de gestor ficticia;
- cuentas de persona donante para varios de los 12 donantes de la semilla (al menos tres, incluida una empresa), con una contraseña ficticia común que se documenta en `docs/datos-sinteticos.md`;
- al menos un donante sin cuenta, para probar la asociación del Requirement 1.9.

Las contraseñas de demostración solo existen como constante en la semilla y en la documentación, y en la base solo se guarda su hash. `--reset` borra también las tres tablas nuevas.

## Correctness Properties

Propiedades que deben cumplirse para cualquier entrada válida del dominio. Se comprueban con `node --test`, con ejemplos fijos y con series de entradas generadas por un generador pseudoaleatorio con semilla fija y un bucle de al menos 100 iteraciones por propiedad. No se usa una biblioteca de pruebas basadas en propiedades porque el proyecto no admite dependencias npm.

### Property 1: Contraseña ida y vuelta y sal única

*Para cualquier contraseña, `verificarPassword(p, ...hashPassword(p))` es verdadero y `verificarPassword(q, ...hashPassword(p))` es falso para cualquier `q` distinta de `p`. Además, dos llamadas a `hashPassword(p)` devuelven sal y hash distintos, y el hash no contiene la contraseña en claro.*

**Validates: Requirements 2.1, 2.4**

### Property 2: Validación de la contraseña del registro

*Para cualquier cadena de menos de 10 caracteres, `validarRegistro` la rechaza con un error en el campo `password`. Para cualquier par de cadenas distintas como contraseña y repetición, la rechaza con un error en `repetirPassword`. Para una contraseña de 10 o más caracteres igual a su repetición, no la rechaza por estos motivos.*

**Validates: Requirements 1.6, 1.7**

### Property 3: Una sola cuenta por NIF

*Para cualquier secuencia de registros, el estado nunca contiene dos cuentas con el mismo NIF (normalizado a mayúsculas y sin espacios) y un registro con un NIF ya registrado se rechaza sin modificar el estado.*

**Validates: Requirements 1.5**

### Property 4: El perfil y la identidad solo salen de la sesión

*Para cualquier cuerpo de petición que incluya los campos `perfil`, `rol` o `donanteId` con cualquier valor, el registro crea una cuenta con perfil `donante` y la donación creada por la persona donante queda asociada al donante de su sesión.*

**Validates: Requirements 4.8, 5.2**

### Property 5: Las respuestas no exponen credenciales

*Para cualquier estado de la base y cualquier ruta de la API, el cuerpo y las cabeceras de la respuesta no contienen la contraseña enviada, la sal ni el hash de ninguna cuenta.*

**Validates: Requirements 2.3, 11.5**

### Property 6: Fallo de inicio de sesión indistinguible

*Para cualquier par de credenciales fallidas, ya sea por NIF inexistente o por contraseña incorrecta, la respuesta tiene el mismo estado, el mismo cuerpo y los mismos atributos de cabecera.*

**Validates: Requirements 3.2**

### Property 7: Bloqueo tras cinco fallos

*Para cualquier NIF, exista o no la cuenta, y cualquier secuencia de intentos con reloj controlado, a partir del quinto fallo consecutivo todo intento se rechaza con 429 hasta que pasan 5 minutos, incluso con la contraseña correcta, y después se vuelve a admitir un inicio de sesión correcto.*

**Validates: Requirements 3.3**

### Property 8: Caducidad de la sesión

*Para cualquier instante, `resolverSesion` devuelve una sesión válida si y solo si no han pasado 8 horas desde su creación y no se ha cerrado.*

**Validates: Requirements 3.4, 3.5**

### Property 9: Aislamiento entre personas donantes

*Para cualquier conjunto de donantes y donaciones, las donaciones, ejercicios, certificados y resúmenes que recibe una persona donante contienen exactamente las suyas. Pedir una donación de otra persona donante responde 404 con la misma respuesta que pedir una donación inexistente.*

**Validates: Requirements 4.2, 4.3, 8.9, 11.4**

### Property 10: Sin sesión no hay datos

*Para cualquier ruta protegida de la API (de persona donante o de gestión) y cualquier método admitido, una petición sin sesión válida responde 401 sin datos.*

**Validates: Requirements 4.1**

### Property 11: Contenido legal del PDF

*Para cualquier entidad acogida, persona donante y donación válidas, el texto del PDF individual contiene la denominación, el NIF y el domicilio de la entidad, el nombre, el NIF completo y el domicilio fiscal de la persona donante, el importe en formato español, la fecha, la mención de entidad beneficiaria del mecenazgo, la declaración de carácter irrevocable, la fecha de emisión y el aviso orientativo. Lo mismo ocurre, para cualquier conjunto no vacío de donaciones, con el texto del PDF resumen, que además lista cada donación una sola vez.*

**Validates: Requirements 7.3, 7.4, 7.5, 7.6, 8.3, 8.6**

### Property 12: Certificado incompleto o entidad no acogida

*Para cualquier estado en el que falte un dato obligatorio de la entidad, de la persona donante o de la donación, o en el que la entidad no esté acogida a la Ley 49/2002, el servidor responde 422 sin generar PDF y el mensaje nombra cada dato ausente o el motivo. Esto vale para el certificado individual y para el resumen.*

**Validates: Requirements 7.7, 7.8, 8.8**

### Property 13: Codificación de caracteres españoles

*Para cualquier texto formado por letras españolas con tilde, la eñe, signos de apertura `¿` y `¡`, dígitos, puntuación y el símbolo del euro, descodificar los bytes WinAnsi escritos en el PDF devuelve el texto original.*

**Validates: Requirements 7.9**

### Property 14: Estructura válida del PDF

*Para cualquier documento generado, con cualquier número de páginas, el fichero empieza por `%PDF-`, termina con `%%EOF`, la tabla `xref` contiene un desplazamiento por objeto que coincide con la posición real de `N 0 obj` y `startxref` apunta a la tabla.*

**Validates: Requirements 7.1, 8.2, 11.3**

### Property 15: Totales exactos por ejercicio

*Para cualquier conjunto de donaciones con importes de hasta dos decimales, el total de cada ejercicio es igual a la suma en céntimos enteros de sus importes (modelo de referencia con enteros), el total general es la suma de los totales por ejercicio y cada donación aparece en el ejercicio de su fecha una sola vez.*

**Validates: Requirements 8.3, 8.4**

### Property 16: Paginación del resumen

*Para cualquier número n de donaciones, el PDF resumen tiene el techo de n entre las filas por página (como mínimo una) páginas, cada página lleva «Página X de Y» con los valores correctos y todas las donaciones aparecen una vez.*

**Validates: Requirements 8.5**

### Property 17: Ejercicios ofrecidos

*Para cualquier conjunto de donaciones, `ejerciciosDisponibles` devuelve exactamente los años distintos de sus fechas, en orden ascendente, sin repeticiones.*

**Validates: Requirements 8.1**

### Property 18: Nombre del fichero

*Para cualquier identificador `dna-N` y fecha válida, `nombreFicheroCertificado` devuelve `certificado-dna-N-AAAA.pdf` con el año de la fecha.*

**Validates: Requirements 7.2**

### Property 19: Sembrado idempotente con cuentas

*Para cualquier número de ejecuciones consecutivas de `sembrar` sin `--reset`, el número de filas de entidad, donantes, donaciones y cuentas es el de la primera ejecución.*

**Validates: Requirements 11.1**

### Property 20: NIF enmascarado en las listas

*Para cualquier lista de donaciones o de certificados devuelta a la persona donante, ningún NIF aparece completo y cada uno deja visibles solo sus 3 últimos caracteres. El NIF completo solo aparece en la respuesta del certificado.*

**Validates: Requirements 10.2**

## Error Handling

| Situación | Comportamiento |
|-----------|----------------|
| Registro con datos inválidos | 400 con errores por campo; el formulario los muestra junto al campo, conserva los valores salvo las contraseñas y lleva el foco al primer error |
| NIF ya registrado | 409 con el error en el campo NIF |
| Credenciales incorrectas | 401 con un mensaje genérico idéntico para NIF inexistente y contraseña incorrecta. Se hace el mismo coste de `scrypt` en ambos casos |
| Demasiados intentos | 429 con «Demasiados intentos. Vuelva a intentarlo en 5 minutos.» y cabecera `Retry-After` |
| Sin sesión o sesión caducada | 401. La página redirige a `iniciar-sesion.html?motivo=sesion` con un mensaje de texto |
| Perfil insuficiente | 403 con mensaje de texto; la interfaz de la persona donante no ofrece esas rutas |
| Recurso ajeno o inexistente | 404 idéntico |
| `Origin` o tipo de contenido no admitidos en una petición que cambia datos | 403 sin ejecutar el cambio |
| Certificado con datos obligatorios ausentes o entidad no acogida | 422 con el motivo en texto; la página lo muestra y no ofrece la descarga |
| Ejercicio sin donaciones o ejercicio no válido | 404 o 400 con mensaje de texto |
| Error al generar el PDF | 500 genérico; el detalle va solo a la consola. La página muestra un aviso `role="alert"` y deja la pantalla como estaba |
| Servidor caído o base no disponible | Igual que en la spec anterior: aviso de texto con botón «Reintentar»; los formularios conservan lo escrito |
| Cookie de sesión manipulada | Se trata como sin sesión (401); nunca se acepta el identificador de cuenta desde el cliente |
| Base de datos de una versión anterior | Al arrancar se crean las tablas nuevas con `IF NOT EXISTS`; no se modifican las existentes |
| No hay ninguna cuenta de gestor | Aviso en la consola al arrancar con el comando `node scripts/crear-gestor.mjs` |
| Error interno de SQLite | 500 con mensaje genérico, sin detalles |

Las contraseñas nunca se escriben en la consola ni en los mensajes de error.

## Testing Strategy

Sin dependencias: `node --test` y `node:assert`. Las pruebas que necesitan persistencia levantan `crearServidor(':memory:', { reloj })` en un puerto efímero de `127.0.0.1`, como las actuales, y nunca tocan `data/huella.db`.

### Adaptación de las pruebas existentes
Las pruebas que llaman a la API de gestión (`flujo-completo.test.mjs`, `servidor-memoria.test.mjs`, `datos-sinteticos.test.mjs` donde use la API) deben crear una cuenta de gestor con `crearGestor`, iniciar sesión y enviar la cookie. Se mantienen los casos de rutas prohibidas (404) y de borrados masivos (405), que no dependen de la sesión. Se añade una comprobación de que las rutas de gestión sin sesión responden 401.

### Pruebas basadas en propiedades
Cada propiedad de Correctness Properties tiene una prueba con un generador pseudoaleatorio con semilla fija y al menos 100 iteraciones, y el nombre de la prueba lleva «Propiedad N». Los PDF se verifican con un ayudante de prueba (`pruebas/ayudas/leer-pdf.mjs`) que:
- comprueba `%PDF-`, `%%EOF`, `startxref` y que los desplazamientos de `xref` coinciden con `N 0 obj`;
- recorre las cadenas hexadecimales de los flujos de contenido, las descodifica de WinAnsi y devuelve el texto por página;
- cuenta las páginas.

Los totales se comparan con un modelo de referencia en enteros. El bloqueo y la caducidad usan un reloj inyectado.

### Pruebas de ejemplo e integración
- Registro: éxito, NIF inválido, duplicado, contraseña corta, repetición distinta, sin consentimiento y asociación a un donante existente sin cuenta (Requirement 1).
- Sesión: cookie con `HttpOnly`, `SameSite=Strict` y sin datos personales; cierre de sesión; sesión caducada (Requirement 3).
- Acceso: donante a rutas de gestión (403); gestor a rutas de gestión (regresión); `Origin` ajeno y tipo de contenido distinto (403) (Requirement 4).
- Donaciones propias: éxito, importe, fecha y forma de pago inválidos, ordenación y lista vacía (Requirement 6).
- PDF: cabeceras `application/pdf`, `attachment` y `no-store`; certificado individual y resumen; 404 por ejercicio sin donaciones (Requirement 7 y Requirement 8).
- Gestor: script `crear-gestor`, aviso sin gestor y sembrado con cuentas (Requirement 5 y Requirement 11).
- Inyección: un NIF con comillas y puntos y comas no altera las consultas (Requirement 2.5).
- Dependencias y recursos: búsqueda de que `servidor/` no importa paquetes externos y `comprobar-enlaces.mjs` sobre las páginas nuevas (Requirement 7.10, Requirement 10.4 y Requirement 10.6).

### Pruebas manuales (lista en `docs/pruebas.md`)
- Registro, inicio de sesión, donación y descarga de ambos PDF; abrir los PDF en un visor real y comprobar tildes, eñe, euro, una página A4 y el total.
- Teclado: recorrer registro, inicio de sesión, «Mis donaciones» y «Mis certificados» solo con Tab; foco visible; descarga con Intro.
- Responsive: 320 px y zoom al 200 % sin scroll horizontal de página.
- Lector de pantalla: errores de formulario enlazados a su campo y descarga con texto accesible.
- Servidor parado: aviso de texto y conservación de lo escrito.
- Otra persona donante: comprobar con dos cuentas que no se ven las donaciones ajenas.

### Trazabilidad
Cada caso de prueba menciona el requisito que cubre (por ejemplo, «R4.3») y las propiedades indican su número (Propiedad 1 a Propiedad 20).
