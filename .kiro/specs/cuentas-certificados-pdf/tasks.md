# Implementation Plan: Cuentas de donantes y certificados en PDF

## Overview

Plan para ampliar el núcleo de Huella Solidaria con cuentas de persona donante, sesiones, donaciones propias y certificados PDF (individual y resumen por ejercicio). El código se escribe en JavaScript (módulos ES de Node 22.5 o posterior, `node:sqlite`, sin dependencias npm), siguiendo `design.md`. Cada tarea indica los requisitos que cubre. Las pruebas de propiedades usan `node --test` con un generador con semilla fija y al menos 100 iteraciones.

## Tasks

- [ ] 1. Cuentas y sesiones en el servidor
  - [ ] 1.1 Añadir las tablas `cuentas`, `sesiones` e `intentos_acceso` al esquema de `abrirBd` (con `IF NOT EXISTS`) y crear `servidor/cuentas.js`: `hashPassword` y `verificarPassword` con `scrypt` de `node:crypto` y comparación de tiempo constante, `registrarDonante` (crea el donante y la cuenta en una transacción, o asocia la cuenta a un donante existente sin cuenta), `iniciarSesion` (mismo coste de `scrypt` si el NIF no existe, bloqueo tras 5 fallos durante 5 minutos por NIF recibido), `resolverSesion` (token guardado como SHA-256, caducidad a las 8 horas), `cerrarSesion` y `crearGestor`. Todo con reloj inyectable y consultas parametrizadas.
    - _Requirements: 1.3, 1.5, 1.9, 2.1, 2.2, 2.4, 2.5, 3.1, 3.2, 3.3, 3.4, 3.5_
  - [ ] 1.2 Crear `src/modulos/cuentas-validacion.js` con `validarRegistro` (nombre, documento con `validarDocumento`, domicilio fiscal, contraseña de al menos 10 caracteres, repetición idéntica y consentimiento) y la validación del inicio de sesión. Funciones puras, mensajes en español.
    - _Requirements: 1.4, 1.6, 1.7, 1.8_
  - [ ] 1.3 Escribir la prueba de la **Property 1**: contraseña ida y vuelta y sal única.
    - **Property 1: Contraseña ida y vuelta y sal única**
    - **Validates: Requirements 2.1, 2.4**
  - [ ] 1.4 Escribir la prueba de la **Property 2**: validación de la contraseña del registro.
    - **Property 2: Validación de la contraseña del registro**
    - **Validates: Requirements 1.6, 1.7**
  - [ ] 1.5 Escribir la prueba de la **Property 3**: una sola cuenta por NIF.
    - **Property 3: Una sola cuenta por NIF**
    - **Validates: Requirements 1.5**
  - [ ] 1.6 Escribir la prueba de la **Property 8**: caducidad de la sesión, con reloj controlado.
    - **Property 8: Caducidad de la sesión**
    - **Validates: Requirements 3.4, 3.5**
  - [ ] 1.7 Escribir la prueba de la **Property 7**: bloqueo tras cinco fallos, con reloj controlado y NIF existentes e inexistentes.
    - **Property 7: Bloqueo tras cinco fallos**
    - **Validates: Requirements 3.3**

- [ ] 2. API de cuentas y guardas de acceso en `server.js`
  - [ ] 2.1 Añadir las rutas `POST /api/registro`, `POST /api/sesion`, `GET /api/sesion` y `DELETE /api/sesion`. La cookie `hs_sesion` lleva `HttpOnly`, `SameSite=Strict`, `Path=/` y `Max-Age=28800`, sin `Domain`. Respuestas 400, 401, 409 y 429 con `Retry-After`, y `Cache-Control: no-store` en las respuestas de cuenta. El registro no inicia sesión y nunca acepta `perfil` ni `rol` del cuerpo.
    - _Requirements: 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 1.10, 2.3, 3.1, 3.2, 3.3, 3.5, 3.8, 5.2_
  - [ ] 2.2 Añadir las guardas `requiereSesion` y `requierePerfil`, la lectura de la cookie, la comprobación de `Origin` y de `Content-Type: application/json` en `POST`, `PUT` y `DELETE`, y el parámetro `opciones.reloj` de `crearServidor(rutaBd, opciones)`. Proteger las rutas de gestión actuales con el perfil `gestor` (401 sin sesión, 403 con perfil donante), conservando el 405 de los borrados masivos y el acceso público a `/api/salud`.
    - _Requirements: 4.1, 4.4, 4.5, 4.7, 4.8_
  - [ ] 2.3 Escribir la prueba de la **Property 4**: el perfil y la identidad solo salen de la sesión.
    - **Property 4: El perfil y la identidad solo salen de la sesión**
    - **Validates: Requirements 4.8, 5.2**
  - [ ] 2.4 Escribir la prueba de la **Property 5**: las respuestas no exponen credenciales.
    - **Property 5: Las respuestas no exponen credenciales**
    - **Validates: Requirements 2.3, 11.5**
  - [ ] 2.5 Escribir la prueba de la **Property 6**: fallo de inicio de sesión indistinguible.
    - **Property 6: Fallo de inicio de sesión indistinguible**
    - **Validates: Requirements 3.2**
  - [ ] 2.6 Escribir la prueba de la **Property 10**: sin sesión no hay datos, sobre todas las rutas protegidas.
    - **Property 10: Sin sesión no hay datos**
    - **Validates: Requirements 4.1**
  - [ ] 2.7 Adaptar las pruebas existentes (`flujo-completo`, `servidor-memoria` y las que usen la API de gestión) para crear un gestor con `crearGestor`, iniciar sesión y enviar la cookie. Añadir las pruebas de ejemplo de registro, cookie, cierre de sesión, 403 de donante en rutas de gestión, `Origin` ajeno, tipo de contenido distinto y resistencia a inyección en el NIF.
    - _Requirements: 1.3, 1.4, 1.8, 1.9, 2.5, 3.1, 3.5, 4.4, 4.5, 4.7, 11.2_

- [ ] 3. Cuenta de gestor y datos de demostración
  - [ ] 3.1 Crear `scripts/crear-gestor.mjs` (NIF, nombre y contraseña por argumentos o variables de entorno, sin mostrar la contraseña) que crea o actualiza una cuenta `gestor`, y añadir al arranque de `server.js` el aviso en consola si no existe ningún gestor.
    - _Requirements: 5.1, 5.4_
  - [ ] 3.2 Ampliar `scripts/sembrar.mjs` para crear, de forma idempotente, una cuenta de gestor ficticia y cuentas de persona donante ficticias para al menos tres donantes de la semilla (incluida una empresa), dejando al menos un donante sin cuenta. `--reset` borra también las tres tablas nuevas. Documentar las credenciales ficticias en `docs/datos-sinteticos.md`.
    - _Requirements: 5.3, 11.1_
  - [ ] 3.3 Escribir la prueba de la **Property 19**: sembrado idempotente con cuentas.
    - **Property 19: Sembrado idempotente con cuentas**
    - **Validates: Requirements 11.1**

- [ ] 4. Donaciones propias y modelos de certificado
  - [ ] 4.1 Añadir las rutas `GET` y `POST /api/mis/donaciones` y `GET /api/mis/ejercicios`, reservadas al perfil `donante`. El `POST` valida con `validarDonacion` y asocia la donación al donante de la sesión. El `GET` devuelve las donaciones de la más reciente a la más antigua con el NIF enmascarado.
    - _Requirements: 4.2, 6.1, 6.3, 6.4, 6.5, 6.6, 8.1, 10.2_
  - [ ] 4.2 Crear `src/modulos/certificado-resumen.js` (puro): `construirResumen` con totales en céntimos por ejercicio y total general, `ejerciciosDisponibles` y `nombreFicheroCertificado`. Reutilizar las constantes de texto de `certificado.js` para las menciones legales.
    - _Requirements: 7.2, 8.1, 8.3, 8.4, 8.6, 8.7, 8.8_
  - [ ] 4.3 Escribir la prueba de la **Property 9**: aislamiento entre personas donantes (listas, certificado y resumen; 404 indistinguible).
    - **Property 9: Aislamiento entre personas donantes**
    - **Validates: Requirements 4.2, 4.3, 8.9, 11.4**
  - [ ] 4.4 Escribir la prueba de la **Property 15**: totales exactos por ejercicio frente a un modelo de referencia con enteros.
    - **Property 15: Totales exactos por ejercicio**
    - **Validates: Requirements 8.3, 8.4**
  - [ ] 4.5 Escribir la prueba de la **Property 17**: ejercicios ofrecidos.
    - **Property 17: Ejercicios ofrecidos**
    - **Validates: Requirements 8.1**
  - [ ] 4.6 Escribir la prueba de la **Property 18**: nombre del fichero.
    - **Property 18: Nombre del fichero**
    - **Validates: Requirements 7.2**
  - [ ] 4.7 Escribir la prueba de la **Property 20**: NIF enmascarado en las listas.
    - **Property 20: NIF enmascarado en las listas**
    - **Validates: Requirements 10.2**

- [ ] 5. Generador de PDF sin dependencias
  - [ ] 5.1 Crear `servidor/pdf.js`: `crearDocumento`, páginas A4, `texto`, `parrafo` con ajuste de línea usando la tabla de anchos de Helvetica, `linea` y `generar` (PDF 1.4 con `Helvetica` y `Helvetica-Bold` en `WinAnsiEncoding`, texto en cadenas hexadecimales, tabla `xref` con desplazamientos reales, escrito en `latin1`). Los caracteres fuera de WinAnsi se sustituyen por `?`.
    - _Requirements: 7.1, 7.9, 7.10, 8.5_
  - [ ] 5.2 Crear el ayudante de prueba `pruebas/ayudas/leer-pdf.mjs`: valida `%PDF-`, `%%EOF`, `startxref` y los desplazamientos de `xref`, descodifica el texto por página y cuenta las páginas.
    - _Requirements: 11.3_
  - [ ] 5.3 Escribir la prueba de la **Property 13**: codificación de caracteres españoles.
    - **Property 13: Codificación de caracteres españoles**
    - **Validates: Requirements 7.9**
  - [ ] 5.4 Escribir la prueba de la **Property 14**: estructura válida del PDF con cualquier número de páginas.
    - **Property 14: Estructura válida del PDF**
    - **Validates: Requirements 7.1, 8.2, 11.3**

- [ ] 6. Certificados PDF individual y resumen
  - [ ] 6.1 Crear `servidor/certificados-pdf.js`: `pdfCertificadoIndividual` (una página A4 con entidad, persona donante con NIF completo, importe en formato español, fecha, forma de pago, menciones legales, fecha de emisión y aviso orientativo) y `pdfCertificadoResumen` (tabla por ejercicio, totales, menciones legales, paginación con título repetido y «Página X de Y»).
    - _Requirements: 7.3, 7.4, 7.5, 7.6, 7.9, 8.3, 8.5, 8.6_
  - [ ] 6.2 Añadir las rutas `GET /api/mis/donaciones/:id/certificado` (modelo para pantalla), `GET /api/mis/donaciones/:id/certificado.pdf` y `GET /api/mis/certificado-resumen.pdf?ejercicio=`, con `Content-Type: application/pdf`, `Content-Disposition: attachment`, `Cache-Control: no-store` y `X-Content-Type-Options: nosniff`. Responder 404 si la donación no es de la persona donante o no existe, o si no hay donaciones en el ejercicio; 400 si el ejercicio no es válido; 422 con el motivo si faltan datos o la entidad no está acogida.
    - _Requirements: 7.1, 7.2, 7.7, 7.8, 8.2, 8.7, 8.8, 8.9, 9.1, 10.3_
  - [ ] 6.3 Escribir la prueba de la **Property 11**: contenido legal del PDF individual y del resumen.
    - **Property 11: Contenido legal del PDF**
    - **Validates: Requirements 7.3, 7.4, 7.5, 7.6, 8.3, 8.6**
  - [ ] 6.4 Escribir la prueba de la **Property 12**: certificado incompleto o entidad no acogida (422 sin PDF).
    - **Property 12: Certificado incompleto o entidad no acogida**
    - **Validates: Requirements 7.7, 7.8, 8.8**
  - [ ] 6.5 Escribir la prueba de la **Property 16**: paginación del resumen.
    - **Property 16: Paginación del resumen**
    - **Validates: Requirements 8.5**

- [ ] 7. Checkpoint: servidor completo
  - Ejecutar `node --test pruebas/` y confirmar que pasan todas las pruebas, incluidas las adaptadas y las de las propiedades 1 a 20 que ya existan. Comprobar manualmente con `node server.js` que un PDF generado se abre en un visor. Consultar al usuario si surge alguna duda.

- [ ] 8. Cliente: almacenamiento y sesión
  - [ ] 8.1 Ampliar `src/modulos/almacenamiento.js` (único módulo con `fetch`) con `registrarse`, `iniciarSesionApi`, `obtenerSesion`, `cerrarSesionApi`, `leerMisDonaciones`, `crearMiDonacion`, `leerMisEjercicios`, `leerMiCertificado`, `descargarCertificadoPdf` y `descargarResumenPdf` (devuelven un `Blob` y el nombre del fichero). Enviar siempre `Content-Type: application/json`, con `credentials: 'same-origin'`. Sin `localStorage` ni `sessionStorage`.
    - _Requirements: 1.3, 3.1, 3.5, 6.3, 7.1, 8.2, 9.3, 10.4_
  - [ ] 8.2 Crear `src/ui/sesion.js` que consulta `obtenerSesion()` y muestra en la navegación el nombre de la cuenta y «Cerrar sesión», o los enlaces «Iniciar sesión» y «Registrarse», y una función para redirigir a `iniciar-sesion.html?motivo=sesion` cuando una página protegida recibe 401. Añadir los enlaces estáticos «Iniciar sesión» y «Registrarse» al `nav` de las páginas existentes y cargar el módulo en todas.
    - _Requirements: 3.5, 3.6, 3.7, 4.6_

- [ ] 9. Páginas de la persona donante
  - [ ] 9.1 Crear `registro.html` y su módulo: formulario con nombre o razón social, documento, domicilio fiscal, contraseña, repetición y casilla de consentimiento sin marcar, información básica de protección de datos con enlace a la política de privacidad, errores en texto con `aria-describedby`, valores conservados salvo las contraseñas y foco al primer error.
    - _Requirements: 1.1, 1.2, 1.3, 1.10, 10.1_
  - [ ] 9.2 Crear `iniciar-sesion.html` y su módulo: formulario de NIF y contraseña, mensaje genérico de fallo, aviso de bloqueo, mensaje cuando llega `?motivo=sesion` y redirección según el perfil (gestor a `panel.html`, donante a `mi-cuenta.html`).
    - _Requirements: 3.1, 3.2, 3.3, 4.6_
  - [ ] 9.3 Crear `mi-cuenta.html` y `mis-donaciones.html` con su módulo: tabla con `<caption>`, `<th scope="col">`, scroll interno, NIF enmascarado, botón «Descargar PDF» con texto accesible (fecha e importe), enlace «Ver certificado», mensaje y enlace al formulario si no hay donaciones.
    - _Requirements: 6.1, 6.7, 6.8, 9.1, 9.2, 10.2_
  - [ ] 9.4 Crear `donar.html` y su módulo: fecha, importe y forma de pago, sin campo de donante, errores junto al campo, confirmación en texto con el importe en formato español y aviso de que la entidad confirma el cobro.
    - _Requirements: 6.2, 6.3, 6.4, 6.5, 6.6_
  - [ ] 9.5 Crear `mi-certificado.html` (certificado en pantalla con `?id=` y botón «Descargar PDF») y `mis-certificados.html` (selector de ejercicio con «Todos los ejercicios» y botón «Descargar certificado resumen») con descarga mediante `Blob`, aviso `role="alert"` ante fallos y mensajes 404 y 422 en texto.
    - _Requirements: 8.1, 8.2, 8.7, 8.8, 9.1, 9.3_
  - [ ] 9.6 Añadir los estilos necesarios en `componentes.css` (botones de descarga de al menos 44×44 px, foco visible, formularios en 320 px sin scroll horizontal), incluir las páginas nuevas en `pruebas/comprobar-enlaces.mjs` (pie legal, rutas y recursos externos) y ejecutarlo.
    - _Requirements: 9.4, 9.5, 10.6_

- [ ] 10. Adaptar las páginas de gestión a la sesión de gestor
  - Hacer que `entidad`, `donante-alta`, `donantes`, `donacion-alta`, `donaciones`, `certificado` y `panel` redirijan a `iniciar-sesion.html` si la API responde 401 y muestren un mensaje en texto si responde 403. El gestor conserva todas las funciones actuales.
  - _Requirements: 4.4, 4.5, 4.6_

- [ ] 11. Documentación y revisión final
  - [ ] 11.1 Actualizar `README.md`, `docs/pitch.md`, `docs/pruebas.md`, `docs/datos-sinteticos.md` y los steering `producto.md` y `proteccion-datos.md`: cuentas y perfiles, cookie de sesión como única cookie permitida (identificador opaco, sin datos personales), cómo crear el gestor, credenciales de demostración, descarga de PDF individual y resumen, y los límites (sin pasarela de pago, sin recuperación de contraseña, HTTP en localhost).
    - _Requirements: 3.8, 5.1, 5.3, 10.1, 10.4, 10.5_
  - [ ] 11.2 Revisión final: ejecutar `node --test pruebas/` y `node pruebas/comprobar-enlaces.mjs`; buscar `localStorage` y `sessionStorage` en `src/` e `index.html`; comprobar que `servidor/` no importa paquetes externos; verificar con dos cuentas que no se ven las donaciones ajenas; abrir un PDF individual y uno resumen en un visor y anotar el resultado y lo no verificado en navegador en `docs/pruebas.md`.
    - _Requirements: 7.10, 10.4, 10.6, 11.2, 11.3, 11.4_

- [ ] 12. Checkpoint final
  - Confirmar que todas las pruebas pasan, que el flujo registro, donación y descarga de PDF funciona de principio a fin y que la documentación está al día. Consultar al usuario si surge alguna duda.

## Notes

- Las tareas de pruebas de propiedades enlazan una a una con las propiedades del diseño (Property 1 a Property 20).
- La tarea 2.7 modifica pruebas existentes de la spec `nucleo-huella-solidaria` porque la API de gestión pasa a exigir sesión.
- Todos los datos y credenciales de demostración son ficticios.
- La aplicación sigue ejecutándose solo en `http://127.0.0.1:3000`, sin servicios externos.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "4.2", "5.1"] },
    { "id": 1, "tasks": ["1.3", "1.4", "1.5", "1.6", "1.7", "2.1", "4.4", "4.5", "4.6", "5.2", "6.1"] },
    { "id": 2, "tasks": ["2.2", "5.3", "5.4"] },
    { "id": 3, "tasks": ["2.3", "2.4", "2.5", "2.6", "2.7", "3.1", "4.1", "6.2"] },
    { "id": 4, "tasks": ["3.2", "4.3", "4.7", "6.3", "6.4", "6.5", "8.1"] },
    { "id": 5, "tasks": ["3.3", "8.2", "9.1", "9.2", "9.4"] },
    { "id": 6, "tasks": ["7", "9.3", "9.5", "10"] },
    { "id": 7, "tasks": ["9.6"] },
    { "id": 8, "tasks": ["11.1"] },
    { "id": 9, "tasks": ["11.2"] },
    { "id": 10, "tasks": ["12"] }
  ]
}
```
