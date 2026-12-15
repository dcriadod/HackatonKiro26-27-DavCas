# Diseño: Núcleo de Huella Solidaria

## Overview

Este documento describe cómo se implementan los requisitos de `requirements.md` (R1 a R7) en 3 horas, con HTML, CSS y JavaScript sin dependencias ni backend.

### Decisiones y riesgos

| Decisión | Motivo | Alternativa descartada |
|----------|--------|------------------------|
| Multipágina con módulos ES | Simple, accesible, URLs claras | SPA con enrutador: más código para 3 h |
| Una clave en `localStorage` | Atomicidad y migración sencilla | Una clave por colección: más lecturas |
| Certificado calculado, no guardado | Sin datos duplicados | Guardar el certificado: riesgo de incoherencia |
| `index.html` en la raíz | Compatibilidad con servidores estáticos | Todo dentro de `src/` |
| Dominio sin DOM | Se prueba sin navegador | Lógica mezclada con la interfaz |
| Cabecera, navegación y pie en el HTML de cada página | Funciona sin JS y no hay parpadeo | Inyección por JS: menos duplicación, pero depende de JS |

Riesgos:
- Módulos ES y `fetch` requieren servidor HTTP local (`python -m http.server 8000`). Se documenta en `docs/README.md`.
- El bloque de cabecera y pie está duplicado en 9 páginas. Se controla con `comprobar-enlaces.mjs`.
- `localStorage` es por navegador y se puede borrar. Aceptable en un prototipo.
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

Aplicación multipágina estática. Cada página HTML carga un módulo de página (`src/paginas/*.js`) con `<script type="module">`. Esos módulos usan módulos de dominio compartidos. No hay bundler, framework, CDN ni peticiones a servicios externos.

```
Página HTML ──► módulo de página ──► módulos de dominio ──► almacenamiento ──► localStorage
                      │                     │                       ▲
                      │                     └─ validacion-nif       └─ carga inicial desde data/donaciones.json
                      └─ ui (errores, tablas, formato)
```

Reglas:
- Los módulos de dominio no tocan el DOM. Reciben datos y devuelven resultados, lo que permite probarlos sin navegador.
- Solo `almacenamiento.js` accede a `localStorage` y a `fetch`.
- Los módulos de página enlazan formularios y tablas con los módulos de dominio.
- Cabecera, navegación y pie con enlaces legales están escritos directamente en el HTML de cada página. No se inyectan por JavaScript.

#### Arranque en local
Los módulos ES y `fetch` no funcionan con `file://`, por lo que los ficheros se sirven por HTTP desde la raíz del proyecto:

```
python -m http.server 8000
```

Después se abre `http://localhost:8000/`. Este comando se documenta en `docs/README.md`. Es solo para desarrollo y no añade dependencias al proyecto. Hay que servir siempre desde la raíz, porque las rutas relativas de las páginas de `src/paginas/` dependen de ello (ver «Rutas relativas», más abajo).

### Estructura de carpetas

```
/
├─ index.html                     Inicio (presentación de la ONG)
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
├─ data/donaciones.json           Datos ficticios iniciales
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
| `src/modulos/almacenamiento.js` | Datos iniciales | Se resuelve con `new URL('../../data/donaciones.json', import.meta.url)`, para que no dependa de la página que lo carga |

Los `import` entre módulos usan rutas relativas al propio fichero (`../modulos/donantes.js`).

##### Comprobación de rutas
Se ejecuta con el servidor en marcha, tras montar cada página:
1. Abrir `http://localhost:8000/` y seguir el enlace al panel. Deben cargar estilos, logotipo y script.
2. Desde el panel, volver a inicio con el enlace de la cabecera (`../../index.html`).
3. Abrir cada página de `src/paginas/` y pulsar cada enlace de cabecera, navegación y pie. Ninguno debe devolver 404.
4. Con la consola del navegador abierta, comprobar que no hay errores 404 de CSS, JS, imágenes ni `data/donaciones.json`.
5. Borrar `localStorage`, recargar `src/paginas/donantes.html` directamente y comprobar que los datos iniciales se cargan (la ruta al JSON no depende de la página de entrada).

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
| `src/modulos/almacenamiento.js` | Leer y escribir en `localStorage`, cargar `data/donaciones.json` en el primer arranque, generar identificadores, detectar `localStorage` no disponible | R1, R3.10, R3.11, R7.9, R7.10 |
| `src/modulos/validacion-nif.js` | Validar NIF, NIE y CIF (formato y control) | R1.4, R2.6, R2.7 |
| `src/modulos/entidad.js` | Leer y guardar la ficha de la entidad, comprobar si puede emitir certificados | R1 |
| `src/modulos/donantes.js` | Validar y crear donantes, detectar NIF duplicado, enmascarar NIF, exportar y eliminar donante (mejora) | R2, R5.1, mejora M1 |
| `src/modulos/donaciones.js` | Validar y crear donaciones, ordenar por fecha | R3, R5.4 |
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

// donantes.js
validarDonante(datos, existentes) → { valido, errores: { campo: mensaje } }
enmascararNif(nif) → string            // "*****23T"

// donaciones.js
validarDonacion(datos, donantes, hoy) → { valido, errores: { campo: mensaje } }

// certificado.js
construirCertificado(donacionId, estado, hoy) → { ok: true, certificado } | { ok: false, faltan: string[] }
```

Los validadores devuelven mensajes en español. La interfaz decide dónde mostrarlos.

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
| Datos ficticios | `data/donaciones.json` con NIF inventados; se indica en `docs/README.md` |
| Sin secrets | No hay claves, tokens ni URLs externas |
| Portabilidad y supresión (mejora M1) | Ver «Mejora M1», a continuación |

#### Mejora M1: exportar y eliminar un donante
Mejora fuera de los requisitos R1 a R7. Se implementa solo si el núcleo está terminado. Cubre el derecho de portabilidad (art. 20 RGPD) y el de supresión (art. 17 RGPD).

**Ubicación en la interfaz:** en la fila de cada donante del listado `donantes.html`, dos botones: «Exportar datos» y «Eliminar». Cada botón incluye en su texto accesible el nombre del donante (por ejemplo, con `aria-label` o texto `sr-only`).

**Exportar datos**
- `exportarDonante(donanteId, estado)` devuelve un objeto con los datos del donante (incluido el consentimiento) y todas sus donaciones.
- La página lo convierte en un fichero JSON con `Blob` y un enlace `download` generado en el momento (`donante-<id>.json`). No se envía a ningún servidor.
- El fichero contiene el NIF completo, porque es un dato del propio donante. Se avisa en texto de que debe tratarse con cuidado.

**Eliminar donante y sus donaciones**
- `eliminarDonante(donanteId, estado)` devuelve un nuevo estado sin el donante ni sus donaciones.
- Antes de borrar se muestra una confirmación con un `<dialog>` modal: nombre del donante, número de donaciones afectadas, aviso de que no se puede deshacer, y botones «Cancelar» (foco inicial) y «Eliminar definitivamente».
- El `<dialog>` atrapa el foco, se cierra con Escape y devuelve el foco al botón que lo abrió.
- Tras borrar se muestra confirmación en texto (`role="status"`) y se actualiza la tabla.
- Se recomienda ofrecer primero la exportación en el propio diálogo.
- Límite conocido: el borrado total elimina también los datos que respaldarían certificados ya emitidos. Para un prototipo con datos ficticios es aceptable. En una entidad real habría que valorar la anonimización y los plazos de conservación fiscal. Se anota en `docs/README.md`.

**Criterios de aceptación propuestos** (a añadir a `requirements.md` si se adopta)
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

Se guarda en `localStorage` bajo una única clave `huellaSolidaria.v1` con un objeto JSON. El sufijo de versión permite migrar el formato.

```json
{
  "version": 1,
  "entidad": { },
  "donantes": [ ],
  "donaciones": [ ]
}
```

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
| `importe` | número | Mayor que 0, máximo 2 decimales. Se guarda en euros |
| `formaPago` | texto | `transferencia`, `tarjeta`, `bizum` o `efectivo` |

### Modelo de certificado (derivado, no se guarda)
`certificado.js` lo construye al abrir la página:
```
{ entidad: {denominacion, nif, domicilio}, donante: {nombre, nif, domicilioFiscal},
  donacion: {id, fecha, importe, formaPago}, fechaEmision, textos: {...} }
```
Como se calcula cada vez, no hay que sincronizarlo con los datos.

### Fichero inicial `data/donaciones.json`
Mismo formato que el objeto anterior, con 3 a 5 donantes y unas 8 donaciones ficticias. Los NIF son inventados y con letra de control válida. Se carga solo si `localStorage` no tiene la clave.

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
| `data/donaciones.json` no carga | Se arranca con datos vacíos y un aviso en texto (R3.11) |
| `localStorage` no disponible | Se mantiene el estado en memoria durante la sesión y se avisa en texto (R7.10) |
| Datos guardados corruptos (JSON inválido) | Se avisa en texto y se ofrece restaurar los datos iniciales. No se borra nada sin confirmación |
| `?id=` de certificado inexistente | Mensaje de error y enlace al panel (R4.11) |
| Validación de formularios | Errores en texto junto al campo; se conservan los valores |
| Eliminar donante inexistente (mejora M1) | Mensaje de texto y se refresca el listado |

## Testing Strategy

Sin dependencias, por lo que no se usa Jest ni similares.

### Pruebas automáticas de dominio
- Fichero `pruebas/ejecutar.html` que importa los módulos de `src/modulos/` y ejecuta casos con un mini ayudante `afirmar(condicion, descripcion)`, mostrando resultados en la página. Alternativa por consola: `node --test` con el ejecutor nativo de Node, si está instalado, porque los módulos no usan DOM.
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
- Persistencia: recargar y comprobar que los datos se conservan; borrar `localStorage` y comprobar la carga inicial.
- Rutas relativas: seguir la comprobación de «Rutas relativas» (Architecture) con el servidor `python -m http.server 8000`.
- Mejora M1: exportar un donante y revisar el JSON; eliminar con el diálogo usando solo teclado (foco inicial en «Cancelar», Escape cancela, el foco vuelve al botón).
- Accesibilidad: revisión con las herramientas de desarrollo del navegador (Lighthouse o equivalente) y comprobación de contraste.

### Trazabilidad
Cada caso de prueba menciona el requisito que cubre (por ejemplo, «R2.7»). Las pruebas de las propiedades de Correctness Properties indican además su número (Property 1 a Property 13).
