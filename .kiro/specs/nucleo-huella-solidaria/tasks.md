# Implementation Plan: Núcleo de Huella Solidaria

## Overview

Tareas ordenadas para 3 horas. Cada tarea indica los requisitos que cubre (`requirements.md`) y las secciones de `design.md` que aplica. Las tareas marcadas con (opcional) se hacen solo si el núcleo está terminado.

Presupuesto orientativo: preparación 20 min, dominio 45 min, páginas 65 min, certificado 15 min, calidad y entrega 35 min.

## Tasks

- [x] 1. Preparar la base del proyecto
  - Crear la estructura de carpetas `src/paginas`, `src/modulos`, `src/ui`, `src/estilos`, `data`, `images`, `docs` y `pruebas`.
  - Actualizar `requirements.md`: añadir el domicilio de la entidad a R1.
  - Crear `src/estilos/base.css` con variables de paleta, tipografía en `rem`, `:focus-visible`, `.sr-only`, `.skip-link`, layout mobile-first y `prefers-reduced-motion`.
  - Crear una plantilla HTML de referencia con `lang="es"`, enlace «Saltar al contenido», `header` con `nav`, `main id="contenido-principal"` y `footer` con enlaces legales y nota de texto orientativo, escritos directamente en el HTML.
  - Crear versiones mínimas de `src/paginas/panel.html`, `src/paginas/aviso-legal.html` y `src/paginas/politica-privacidad.html` con la plantilla común (un `h1` y un texto breve), para que los enlaces de cabecera y pie no estén rotos. La tarea 11 completa su contenido.
  - Requisitos: R6.5, R6.6, R7.1, R7.2, R7.3, R7.6, R7.7. Diseño: Architecture (estructura de carpetas, páginas y flujo), Components and Interfaces (cumplimiento de los steering) y Overview (paleta y contraste).

- [x] 2. Crear los módulos base del dominio
  - [x] 2.1 `src/modulos/almacenamiento.js`: lectura y escritura de la clave `huellaSolidaria.v1`, carga inicial desde `data/donaciones.json` con `new URL(..., import.meta.url)`, generación de identificadores, aviso si `localStorage` no está disponible o los datos están corruptos.
    - Requisitos: R3.10, R3.11, R7.9, R7.10.
  - [x] 2.2 `src/modulos/formato.js`: importe en euros (`1.250,50 €`) y fecha en español.
    - Requisitos: R3.9.
  - [x] 2.3 `data/donaciones.json`: 3 a 5 donantes y unas 8 donaciones ficticias, con NIF inventados con letra de control válida y la entidad ficticia con domicilio.
    - Requisitos: R3.10, R7.8.

- [x] 3. Validación de NIF, NIE y CIF
  - Crear `src/modulos/validacion-nif.js` con `validarDocumento(texto)`: formato, letra de control módulo 23 para NIF y NIE, dígito de control para CIF; admitir minúsculas y espacios.
  - Escribir pruebas con casos válidos e inválidos en `pruebas/`.
  - Requisitos: R1.4, R2.6, R2.7. Diseño: Components and Interfaces (interfaces principales) y Testing Strategy.

- [x] 4. Utilidades de interfaz accesibles
  - [x] 4.1 `src/ui/errores.js`: mostrar errores en texto, `aria-describedby`, `aria-invalid`, conservar valores y llevar el foco al primer campo con error.
    - Requisitos: R2.10, R7.5.
  - [x] 4.2 `src/ui/tablas.js`: tabla con `<caption>`, `<th scope="col">`, contenedor con scroll interno y mensaje de tabla vacía.
    - Requisitos: R5.3, R5.5, R5.6.
  - [x] 4.3 `src/ui/pagina-comun.js`: solo marca el enlace activo con `aria-current="page"`.
    - Requisitos: R6.6.
  - [x] 4.4 `src/estilos/componentes.css`: formularios, botones de al menos 44×44 px, tablas y mensajes.
    - Requisitos: R7.4, R7.6.

- [x] 5. Ficha de la entidad
  - Crear `src/modulos/entidad.js` (leer, validar, guardar y comprobar si puede emitir certificados) y la página `src/paginas/entidad.html` con su módulo. La página usa `errores.js` y `componentes.css` de la tarea 4.
  - Campos: denominación, NIF (CIF válido), domicilio y casilla de acogida a la Ley 49/2002.
  - Requisitos: R1.1 a R1.6.

- [x] 6. Hook de revisión al guardar
  - Crear en `.kiro/hooks/` un hook con el evento «al guardar archivo» y patrones `src/**/*.html` e `index.html`.
  - La acción es un prompt para el agente que revise el fichero guardado y compruebe: `lang="es"` en `<html>`, un único `<h1>` y encabezados ordenados, `<label>` asociado a cada campo de formulario y `alt` en cada imagen. Debe informar en español de lo que falta, sin modificar el fichero salvo petición.
  - Probarlo con `src/paginas/entidad.html` (página real de la tarea 5): primero guardarla sin cambios, y después con un fallo intencionado (por ejemplo, quitar un `label`), comprobando que lo detecta. Revertir el fallo.
  - Requisitos: R7.1, R7.4. Steering: `accesibilidad-responsive.md`.

- [x] 7. Alta de donantes
  - Crear `src/modulos/donantes.js` con `validarDonante`, creación, detección de NIF duplicado y `enmascararNif`.
  - Crear `src/paginas/donante-alta.html` con información básica de protección de datos y casilla de consentimiento sin marcar. Guardar fecha y hora del consentimiento y versión de la política.
  - Requisitos: R2.1 a R2.11, R5.1.

- [x] 8. Registro de donaciones
  - Crear `src/modulos/donaciones.js` con `validarDonacion`, creación y orden por fecha descendente.
  - Crear `src/paginas/donacion-alta.html` con selector de donante, fecha, importe y forma de pago; mensaje con enlace al alta si no hay donantes.
  - Requisitos: R3.1 a R3.9, R5.4.

- [x] 9. Listados de donantes y donaciones
  - Crear `donantes.html` y `donaciones.html` con tablas y NIF parcialmente oculto (nunca completo).
  - En el listado de donaciones, añadir la acción «Ver certificado».
  - Requisitos: R5.1 a R5.7.

- [x] 10. Certificado imprimible
  - Crear `src/modulos/certificado.js` con `construirCertificado`: entidad, donante con NIF completo, importe, fecha, forma de pago, fecha de emisión, mención de entidad beneficiaria del mecenazgo (Ley 49/2002), carácter irrevocable y aviso de texto orientativo. Devolver los datos que faltan si no se puede emitir.
  - Crear `src/paginas/certificado.html` (parámetro `?id=`), botón «Imprimir certificado» y mensaje de error si el identificador no existe.
  - Crear `src/estilos/impresion.css` con `@media print`: ocultar cabecera, navegación, pie y botones, fondo blanco, texto negro, `@page` A4 y `break-inside: avoid`.
  - Requisitos: R4.1 a R4.11. Diseño: Components and Interfaces, «Cumplimiento de los steering», apartado «Certificado».

- [x] 11. Páginas de presentación, panel y legales
  - Crear `index.html` (presentación de la ONG, sin pasarela de pago) y completar el contenido de `panel.html`, `aviso-legal.html` y `politica-privacidad.html`, creadas en versión mínima en la tarea 1. Incluir aviso de texto orientativo y logotipo con `alt` en `images/`.
  - Requisitos: R6.1 a R6.7.

- [x] 12. Comprobación de rutas y enlaces
  - Crear `pruebas/comprobar-enlaces.mjs`: lee los HTML, comprueba que cada `href` y `src` relativo existe y que cada página tiene los enlaces legales en el `<footer>`.
  - Ejecutar la comprobación manual de rutas del diseño (Architecture, «Rutas relativas») con `python -m http.server 8000`.
  - Requisitos: R6.5, R6.7. Diseño: Architecture y Testing Strategy.

- [x] 13. Skill de revisión del artículo 24
  - Crear la skill (`.kiro/skills/revision-art24/SKILL.md`) que revisa un certificado de donación frente al art. 24 de la Ley 49/2002.
  - Debe contener una lista de comprobación: NIF e identificación de donante y entidad, mención de entidad beneficiaria del mecenazgo, fecha e importe, carácter irrevocable de la donación, versión imprimible y aviso de texto orientativo.
  - La salida es un informe en español con cada punto como cumple o no cumple, y la ubicación en el código.
  - Probarla sobre `certificado.html` y corregir los fallos que detecte.
  - Requisitos: R4.2 a R4.5. Steering: `certificado.md`.

- [x] 14. Pruebas de dominio
  - Crear `pruebas/ejecutar.html` o un fichero ejecutable con `node --test` para los módulos de dominio.
  - Cubrir: NIF, NIE y CIF; donantes (campos obligatorios, consentimiento, duplicado, enmascarado); donaciones (importe, fecha, forma de pago); certificado (datos que faltan, entidad no acogida, completo); formato.
  - Cada caso indica el requisito que cubre.
  - Requisitos: R2, R3, R4, R5. Diseño: Testing Strategy y Correctness Properties.

- [x] 15. README con listas de comprobación
  - Crear `README.md` en la raíz con: descripción del prototipo, arranque con `python -m http.server 8000`, estructura de carpetas, aviso de datos ficticios y textos orientativos.
  - Incluir la lista de comprobación de accesibilidad: `lang="es"`, un `h1`, encabezados en orden, teclado y foco visible, enlace «Saltar al contenido», contraste 4,5:1, `label` en cada campo, errores en texto con `aria-describedby`, `alt` en imágenes y `prefers-reduced-motion`.
  - Incluir la lista de comprobación responsive: 320 px sin scroll horizontal, zoom al 200 %, botones de 44×44 px, tablas con scroll interno e impresión del certificado.
  - Requisitos: R7. Steering: `accesibilidad-responsive.md`.

- [x] 16. Revisión final con las listas de comprobación
  - Pasar las listas del README sobre todas las páginas y anotar el resultado en `docs/pruebas.md`.
  - Ejecutar las pruebas de dominio, la comprobación de enlaces y la skill del art. 24.
  - Verificar el flujo completo: alta de donante, donación, certificado e impresión en vista previa.
  - Revisar que ningún HTML, CSS o JS carga recursos externos: buscar `http://`, `https://` y `//` en `index.html`, `src/` y `images/` (atributos `src`, `href`, `@import`, `url()`, `fetch` e `import`). Los únicos enlaces permitidos son los relativos y `/api/...`. Los espacios de nombres como `http://www.w3.org/2000/svg` en SVG no cuentan como recurso cargado y se anotan como excepción.
  - Requisitos: todos.

- [x] 17. Pitch en `docs/pitch.md`
  - Redactar en español: problema, solución, público, demostración paso a paso en 3 minutos, cómo se cumple la Ley 49/2002, accesibilidad, protección de datos, uso de Kiro (steering, spec, hook y skill), límites del prototipo y siguientes pasos.
  - Incluir el guion de demostración con el orden de pantallas.
  - Dejar para el final, con el producto ya probado.

- [x] 18. (opcional) Mejora M1: exportar y eliminar donante
  - Añadir `exportarDonante` y `eliminarDonante` en `donantes.js`, botones «Exportar datos» y «Eliminar» en el listado y diálogo `<dialog>` de confirmación accesible.
  - Añadir los criterios de aceptación al `requirements.md` y pruebas de dominio.
  - Diseño: Components and Interfaces, «Mejora M1».

- [ ] 19. Migrar el 100 % de los datos a SQLite
  - Cambio de alcance: sustituye el almacenamiento del navegador por una base SQLite (`data/huella.db`) servida por `server.js` con `node:sqlite`, sin dependencias npm. Las tareas 1 a 18 no se modifican; esta tarea adapta el código que dejaron.
  - Requisitos: R1.2, R3.10, R3.11, R7.8, R7.9, R7.10. Diseño: Architecture (servidor, esquema SQL y API JSON), Components and Interfaces, Data Models, Error Handling y Testing Strategy. Steering: `producto.md`, `proteccion-datos.md`.
  - [x] 19.1 `server.js`, esquema y API: servidor con `node:http` y `node:sqlite` que sirve los estáticos y la API JSON, escucha solo en `127.0.0.1`, crea el esquema (tablas `entidad`, `donantes` y `donaciones` con claves foráneas, NIF único y `CHECK` en importe y forma de pago), valida en servidor, usa solo consultas parametrizadas y exporta `crearServidor(rutaBd)` para usar `':memory:'`.
    - Endpoints: `GET /api/estado`, `GET` y `PUT /api/entidad`, `GET` y `POST /api/donantes`, `GET /api/donantes/:id/exportacion`, `DELETE /api/donantes/:id`, `GET` y `POST /api/donaciones`, `GET /api/salud`.
    - Escuchar en `127.0.0.1:3000` por defecto (variable `PORT` para cambiarlo).
    - Servidor estático con lista cerrada de rutas públicas (`index.html`, `src/` e `images/`), protección contra salida de directorio (`../`, forma codificada, `\` y byte nulo, comprobando la ruta ya resuelta) y respuesta 404 para `data/`, `.kiro/`, `scripts/`, `server.js`, `package.json` y cualquier fichero fuera de la lista.
    - La API no expone borrados masivos: el único `DELETE` es `DELETE /api/donantes/:id`; `DELETE /api/donantes` y `DELETE /api/donaciones` devuelven 405.
    - Respuestas 400, 404, 405, 409, 500 y 503 con mensajes en español sin detalles internos.
    - Requisitos: R1.2, R2.9, R3.2, R7.8, R7.9, R7.10, R8.
  - [x] 19.2 Sembrado idempotente desde el JSON: `scripts/sembrar.mjs` carga `data/donaciones.json` en la base dentro de una transacción, sin duplicar registros ya existentes, y con `--reset` borra las tablas antes de sembrar. Exporta `sembrar(db, semilla, { reset })` para probarla.
    - Requisitos: R3.10, R3.11.
    - Nota: data/donaciones.json reescrito con 12 donantes y 45 donaciones ficticias (hasta 2026-12-10, porque alidarDonacion rechaza fechas futuras); ver docs/datos-sinteticos.md y pruebas/datos-sinteticos.test.mjs.
  - [x] 19.3 `src/modulos/almacenamiento.js` asíncrono: reescribirlo como único módulo que llama a la API (`leerEstado`, `guardarEntidad`, alta de donante y de donación, exportar y eliminar donante), con `ErrorApi` (estado, mensaje, errores por campo) y `configurarApi(urlBase)` para las pruebas. Sin `localStorage` ni claves del navegador.
    - Requisitos: R7.9, R7.10.
  - [x] 19.4 Adaptar todas las páginas y módulos de página (`entidad`, `donante-alta`, `donantes`, `donacion-alta`, `donaciones`, `certificado`, `panel` e `index`) y los módulos `entidad.js`, `donantes.js`, `donaciones.js` y `certificado.js` al almacenamiento asíncrono: `await` en lecturas y escrituras, aviso de texto con `role="alert"` y botón «Reintentar» si el servidor no responde, valores del formulario conservados, errores del servidor (409, 404) mostrados junto al campo.
    - Requisitos: R1, R2, R3, R4.11, R5, R7.5, R7.10, R8.
  - [ ] 19.5 Pruebas con base en memoria: reescribir las pruebas que dependían del almacenamiento anterior y añadir pruebas con `crearServidor(':memory:')` para `crearDonante` y `crearDonacion` (éxito, NIF duplicado, donante inexistente y consentimiento ausente), las restricciones de la base (`UNIQUE`, clave foránea, `CHECK` de importe y forma de pago, borrado en cascada), el sembrado idempotente y `--reset`, y exportar y eliminar donante. Añadir una prueba de rutas no públicas que verifique que `/data/huella.db`, `/server.js` y `/../package.json` (también codificada) devuelven 404, que `/index.html` devuelve 200 y que `DELETE /api/donantes` devuelve 405. Ninguna prueba toca `data/huella.db`.
    - Requisitos: R2.3, R2.8, R2.9, R3.2, R3.4, R3.10, R8.
  - [ ] 19.6 README, `.gitignore` y comprobación final: actualizar `README.md` y `docs/` (arranque con `node server.js` y dirección `http://127.0.0.1:3000/`, sembrado, versión mínima de Node, aviso de módulo experimental, `docs/pruebas.md` y `docs/pitch.md`), añadir `data/huella.db` (y sus ficheros `-wal` y `-shm`) a `.gitignore`, actualizar `comprobar-enlaces.mjs` si hace falta y comprobar con una búsqueda que no queda ninguna mención a `localStorage` ni a `huellaSolidaria.v1` en el código ni en la documentación.
    - El README indica que la aplicación funciona exclusivamente en local: se ejecuta solo en localhost, el servidor escucha en `127.0.0.1` y se accede con `http://127.0.0.1:3000`; sin servicios cloud ni recursos externos (sin CDN, fuentes remotas ni peticiones a terceros); no se publica en GitHub Pages ni en servicios similares.
    - Repetir la revisión de la tarea 16 tras la migración: ningún HTML, CSS o JS carga recursos externos (`http://`, `https://` o `//`). Si `comprobar-enlaces.mjs` puede automatizarla, añadirla ahí.
    - Requisitos: R7.8, R7.9. Steering: `producto.md`, `proteccion-datos.md`.

## Notes

- La tarea 19 se ejecuta una vez terminadas las tareas 1 a 18. Hasta entonces, el código existente sigue usando `localStorage`; los documentos de diseño y requisitos describen ya el estado final con SQLite.
- Si el tiempo se agota, el orden de recorte es: 18, partes de 14 no críticas, estadísticas del pitch. No se recorta 10, 6, 13 ni 15, porque son entregables evaluables.
- Los textos legales y del certificado son orientativos y están marcados como tales.
- Todos los datos son ficticios.

## Task Dependency Graph

```mermaid
graph TD
  T1 --> T2
  T2 --> T3
  T2 --> T4
  T3 --> T5
  T4 --> T5
  T5 --> T6
  T5 --> T7
  T7 --> T8
  T8 --> T9
  T9 --> T10
  T10 --> T11
  T11 --> T12
  T10 --> T13
  T3 --> T14
  T7 --> T14
  T8 --> T14
  T10 --> T14
  T6 --> T15
  T12 --> T15
  T13 --> T15
  T14 --> T15
  T15 --> T16
  T16 --> T17
  T17 --> T18
  T18 --> T19.1
  T19.1 --> T19.2
  T19.1 --> T19.3
  T19.3 --> T19.4
  T19.2 --> T19.5
  T19.3 --> T19.5
  T19.4 --> T19.6
  T19.5 --> T19.6
```

Lectura: cada flecha `A --> B` indica que la tarea B depende de la tarea A. La tarea 6 (hook) se prueba con la página de la tarea 5, y la tarea 13 (skill) necesita el certificado de la tarea 10.

### Waves de ejecución

Las tareas de una misma wave se pueden ejecutar en paralelo. Cada wave empieza cuando terminan las anteriores. Las subtareas van dentro de la wave de su tarea padre.

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "2.2", "2.3"] },
    { "id": 2, "tasks": ["3", "4.1", "4.2", "4.3", "4.4"] },
    { "id": 3, "tasks": ["5"] },
    { "id": 4, "tasks": ["6", "7"] },
    { "id": 5, "tasks": ["8"] },
    { "id": 6, "tasks": ["9"] },
    { "id": 7, "tasks": ["10"] },
    { "id": 8, "tasks": ["11", "13", "14"] },
    { "id": 9, "tasks": ["12"] },
    { "id": 10, "tasks": ["15"] },
    { "id": 11, "tasks": ["16"] },
    { "id": 12, "tasks": ["17"] },
    { "id": 13, "tasks": ["18"] },
    { "id": 14, "tasks": ["19.1"] },
    { "id": 15, "tasks": ["19.2", "19.3"] },
    { "id": 16, "tasks": ["19.4", "19.5"] },
    { "id": 17, "tasks": ["19.6"] }
  ]
}
```
