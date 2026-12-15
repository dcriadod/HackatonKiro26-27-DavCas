# Requirements Document

Feature: Cuentas de donantes y certificados en PDF

## Introduction

Esta funcionalidad amplía el núcleo de Huella Solidaria (spec `nucleo-huella-solidaria`). Hasta ahora solo la persona gestora de la ONG registraba donantes y donaciones, y el certificado se imprimía desde el navegador. Con esta ampliación:

- Cada persona donante se **registra** en la página con su propia cuenta, **inicia sesión**, registra sus donaciones y consulta solo las suyas.
- La persona donante **descarga en PDF** un certificado de cada donación y un **certificado resumen** con todas sus donaciones de un ejercicio fiscal (o de todos), para recopilarlas y aplicar la deducción del IRPF según el artículo 24 de la Ley 49/2002.
- La persona gestora conserva la gestión actual (ficha de la entidad, altas, listados), ahora protegida con una cuenta de gestor.

Se mantienen las decisiones de la spec anterior: aplicación exclusivamente local (`http://127.0.0.1:3000`), datos solo en SQLite (`data/huella.db`), Node con `node:sqlite` y **sin dependencias npm**, sin CDN ni recursos externos, accesibilidad WCAG 2.1 AA y datos ficticios. El PDF se genera en el propio servidor, sin servicios externos ni librerías.

### Fuera de alcance
Pasarela de pago real, recuperación de contraseña por correo electrónico, autenticación de dos factores, firma digital del PDF, simulador de desgravación del IRPF, exportación para el modelo 182 y publicación fuera de localhost.

### Decisiones asumidas
- La persona donante se identifica con su NIF/NIE/CIF y una contraseña. No se pide correo electrónico ni teléfono (minimización de datos).
- Una donación registrada por la persona donante es una declaración de su aportación. La aplicación no cobra ni verifica el pago; la entidad la confirma fuera de la aplicación.
- La sesión usa una cookie de sesión que solo contiene un identificador opaco. No es una cookie de datos. Los datos personales no se guardan en el navegador.

## Glossary

- **Sistema**: la aplicación web Huella Solidaria, formada por el navegador y el Servidor Node.
- **Servidor Node**: programa `server.js` que sirve las páginas, expone la API JSON y accede a la base de datos. Escucha solo en `127.0.0.1`, puerto 3000.
- **Persona donante**: persona física o jurídica que se registra en el Sistema para registrar donaciones y descargar certificados.
- **Persona gestora**: persona de la ONG que administra la ficha de la entidad, los donantes y los listados.
- **Cuenta**: credenciales de acceso (NIF y contraseña) asociadas a un perfil, que puede ser de persona donante o de persona gestora.
- **Perfil**: rol de una Cuenta; puede ser `donante` o `gestor`.
- **Sesión**: periodo en el que una Cuenta está autenticada, identificado por una cookie de sesión con un identificador opaco.
- **Certificado individual**: documento PDF de una sola donación con el contenido del artículo 24 de la Ley 49/2002.
- **Certificado resumen**: documento PDF con todas las donaciones de una persona donante en un ejercicio fiscal, o en todos los ejercicios, y el total por ejercicio.
- **Ejercicio fiscal**: año natural (del 1 de enero al 31 de diciembre) al que se imputa una donación según su fecha.
- **Entidad**: la ONG donataria que emite los certificados, con denominación, NIF, domicilio y acogida a la Ley 49/2002.
- **Ley 49/2002**: Ley 49/2002, de régimen fiscal de las entidades sin fines lucrativos y de los incentivos fiscales al mecenazgo.
- **Hash de contraseña**: resultado de aplicar `scrypt` con sal aleatoria a la contraseña; es lo único que se guarda de ella.
- **Base de datos**: fichero SQLite local `data/huella.db`, que no se versiona.
- **Contenido del certificado**: entidad (denominación, NIF y domicilio), persona donante (nombre o razón social, NIF y domicilio fiscal), mención de entidad beneficiaria del mecenazgo, importe y fecha, forma de pago, carácter irrevocable, fecha de emisión y aviso de texto orientativo.

## Requirements

### Requirement 1: Registro de personas donantes

**User Story:** Como persona donante, quiero registrarme en la página con mis datos fiscales y una contraseña, para poder donar y descargar mis certificados.

#### Acceptance Criteria

1. WHEN una persona abre la página de registro THEN el Sistema SHALL mostrar los campos nombre o razón social, NIF/NIE/CIF, domicilio fiscal, contraseña, repetición de la contraseña y la casilla de consentimiento sin marcar.
2. WHEN se muestra el formulario de registro THEN el Sistema SHALL incluir antes del botón de envío la información básica de protección de datos con enlace a la política de privacidad.
3. WHEN una persona envía el registro con datos válidos y el consentimiento marcado THEN el Servidor Node SHALL crear la persona donante y su Cuenta con perfil `donante`, y el Sistema SHALL confirmar el alta en texto.
4. IF el NIF/NIE/CIF no es válido según el cálculo oficial THEN el Sistema SHALL mostrar un error de texto vinculado al campo y no crear la Cuenta.
5. IF ya existe una Cuenta con el mismo NIF THEN el Sistema SHALL mostrar un error de texto y no crear una Cuenta duplicada.
6. IF la contraseña tiene menos de 10 caracteres THEN el Sistema SHALL mostrar un error de texto que indique la longitud mínima y no crear la Cuenta.
7. IF la contraseña y su repetición no coinciden THEN el Sistema SHALL mostrar un error de texto vinculado al campo de repetición y no crear la Cuenta.
8. IF la casilla de consentimiento no está marcada THEN el Sistema SHALL mostrar un error de texto y no crear la Cuenta.
9. IF ya existe una persona donante dada de alta por la persona gestora con el mismo NIF y sin Cuenta THEN el Servidor Node SHALL asociar la nueva Cuenta a esa persona donante y conservar sus donaciones.
10. WHEN el registro tiene errores THEN el Sistema SHALL conservar los valores introducidos, salvo las contraseñas, y llevar el foco al primer campo con error.

### Requirement 2: Almacenamiento seguro de credenciales

**User Story:** Como persona donante, quiero que mi contraseña se guarde de forma segura, para que nadie pueda leerla aunque acceda a la base de datos.

#### Acceptance Criteria

1. WHEN el Servidor Node guarda una contraseña THEN el Servidor Node SHALL almacenar únicamente su Hash de contraseña con una sal aleatoria única por Cuenta.
2. THE Servidor Node SHALL calcular el Hash de contraseña con `scrypt` del módulo integrado `node:crypto`, sin dependencias npm.
3. THE Servidor Node SHALL NOT incluir contraseñas ni Hash de contraseña en ninguna respuesta de la API ni en ningún mensaje de registro de la consola.
4. WHEN el Servidor Node compara una contraseña con su Hash de contraseña THEN el Servidor Node SHALL usar una comparación de tiempo constante.
5. THE Servidor Node SHALL ejecutar todas las consultas sobre credenciales con parámetros enlazados, sin concatenar datos de usuario.

### Requirement 3: Inicio y cierre de sesión

**User Story:** Como persona donante o gestora, quiero iniciar y cerrar sesión, para acceder a mis datos de forma segura.

#### Acceptance Criteria

1. WHEN una persona envía un NIF y una contraseña correctos THEN el Servidor Node SHALL crear una Sesión y devolver una cookie de sesión `HttpOnly` con `SameSite=Strict` que contenga solo un identificador aleatorio opaco.
2. IF el NIF no existe o la contraseña es incorrecta THEN el Sistema SHALL mostrar el mismo mensaje de texto genérico en ambos casos, sin revelar cuál de los dos datos falló.
3. IF una Cuenta acumula 5 intentos fallidos consecutivos THEN el Servidor Node SHALL rechazar nuevos intentos de esa Cuenta durante 5 minutos e informarlo en texto.
4. WHEN una Sesión lleva 8 horas desde su creación THEN el Servidor Node SHALL considerarla caducada y exigir iniciar sesión de nuevo.
5. WHEN la persona usuaria pulsa «Cerrar sesión» THEN el Servidor Node SHALL invalidar la Sesión y el Sistema SHALL llevarla a la página de inicio.
6. WHILE hay una Sesión activa, THE Sistema SHALL mostrar en la navegación el nombre de la Cuenta y el enlace «Cerrar sesión».
7. WHILE no hay Sesión activa, THE Sistema SHALL mostrar en la navegación los enlaces «Iniciar sesión» y «Registrarse».
8. WHEN el Servidor Node crea la cookie de sesión THEN el Servidor Node SHALL limitar su ámbito a `127.0.0.1` y no guardar en el navegador ningún dato personal.

### Requirement 4: Perfiles y control de acceso

**User Story:** Como persona donante, quiero que solo yo pueda ver mis donaciones y certificados, para proteger mis datos personales.

#### Acceptance Criteria

1. IF una petición a la API de datos de donante o de certificados no lleva una Sesión válida THEN el Servidor Node SHALL responder 401 sin devolver datos.
2. WHEN una persona donante autenticada solicita donaciones o certificados THEN el Servidor Node SHALL devolver solo los de la persona donante de su Sesión.
3. IF una persona donante solicita una donación o un certificado de otra persona donante THEN el Servidor Node SHALL responder 404 sin revelar si el recurso existe.
4. IF una persona donante solicita una ruta de gestión (ficha de la entidad, altas de donantes, listados completos o eliminación de donantes) THEN el Servidor Node SHALL responder 403.
5. WHEN una persona gestora autenticada solicita una ruta de gestión THEN el Servidor Node SHALL atenderla con el comportamiento de la spec `nucleo-huella-solidaria`.
6. IF una persona sin Sesión abre una página que requiere Sesión THEN el Sistema SHALL llevarla a la página de inicio de sesión e indicarlo en texto.
7. WHEN el Servidor Node recibe una petición que cambia datos con una cabecera `Origin` distinta de `http://127.0.0.1:3000` o con un tipo de contenido distinto de `application/json` THEN el Servidor Node SHALL responder 403 sin ejecutar el cambio.
8. THE Servidor Node SHALL calcular el perfil y la identidad de la persona usuaria únicamente a partir de la Sesión y SHALL NOT aceptar ese dato en el cuerpo ni en la URL de la petición.

### Requirement 5: Cuenta de la persona gestora

**User Story:** Como persona gestora, quiero acceder con mi propia cuenta, para administrar la entidad sin que lo hagan las personas donantes.

#### Acceptance Criteria

1. WHEN se ejecuta el script `node scripts/crear-gestor.mjs` con un NIF y una contraseña THEN el Sistema SHALL crear o actualizar una Cuenta con perfil `gestor`.
2. THE Sistema SHALL NOT permitir crear Cuentas con perfil `gestor` desde la página de registro ni desde la API.
3. WHERE se cargan los datos de demostración, THE Sistema SHALL crear una Cuenta de gestor y varias Cuentas de persona donante ficticias con contraseñas ficticias documentadas en `docs/datos-sinteticos.md`.
4. IF no existe ninguna Cuenta con perfil `gestor` THEN el Servidor Node SHALL mostrar en la consola un aviso que indique cómo crearla.

### Requirement 6: Donaciones de la persona donante

**User Story:** Como persona donante, quiero registrar mis donaciones y consultar solo las mías, para llevar el control de lo que puedo desgravar.

#### Acceptance Criteria

1. WHEN una persona donante autenticada abre «Mis donaciones» THEN el Sistema SHALL mostrar una tabla con fecha, importe, forma de pago y las acciones de descarga de cada una de sus donaciones, ordenadas de la más reciente a la más antigua.
2. WHEN una persona donante autenticada abre el formulario de donación THEN el Sistema SHALL mostrar fecha, importe y forma de pago (transferencia, tarjeta, bizum o efectivo), sin campo de donante.
3. WHEN una persona donante envía una donación válida THEN el Servidor Node SHALL guardarla asociada a la persona donante de su Sesión y el Sistema SHALL confirmarlo en texto con el importe en formato español.
4. IF el importe está vacío, no es numérico, es menor o igual que cero o tiene más de dos decimales THEN el Sistema SHALL mostrar un error de texto vinculado al campo y no guardar.
5. IF la fecha está vacía o es posterior a la fecha actual THEN el Sistema SHALL mostrar un error de texto vinculado al campo y no guardar.
6. IF la forma de pago no es una de las cuatro permitidas THEN el Sistema SHALL mostrar un error de texto vinculado al campo y no guardar.
7. WHEN una persona donante no tiene donaciones THEN el Sistema SHALL mostrar un mensaje de texto que lo indique y un enlace al formulario de donación.
8. WHEN se muestra la tabla de donaciones THEN el Sistema SHALL incluir un `<caption>`, cabeceras `<th scope="col">` y scroll horizontal interno en pantallas de 320 px.

### Requirement 7: Certificado individual en PDF

**User Story:** Como persona donante, quiero descargar en PDF el certificado de cada donación, para presentarlo como justificante en mi declaración del IRPF.

#### Acceptance Criteria

1. WHEN una persona donante pulsa «Descargar PDF» en una de sus donaciones THEN el Servidor Node SHALL responder con un fichero PDF válido con `Content-Type: application/pdf` y `Content-Disposition: attachment`.
2. THE Servidor Node SHALL nombrar el fichero con el identificador de la donación y el ejercicio fiscal, por ejemplo `certificado-dna-12-2025.pdf`.
3. WHEN el Servidor Node genera el Certificado individual THEN el PDF SHALL incluir el Contenido del certificado de esa donación, con el NIF de la persona donante completo.
4. WHEN el Servidor Node genera el Certificado individual THEN el PDF SHALL incluir la mención de que la Entidad está incluida entre las beneficiarias del mecenazgo según la Ley 49/2002.
5. WHEN el Servidor Node genera el Certificado individual THEN el PDF SHALL incluir la declaración de que la donación tiene carácter irrevocable.
6. WHEN el Servidor Node genera el Certificado individual THEN el PDF SHALL incluir la fecha de emisión y el aviso de que el texto es orientativo.
7. IF falta algún dato obligatorio de la Entidad, de la persona donante o de la donación THEN el Servidor Node SHALL responder 422 con un mensaje de texto que indique qué dato falta y no generar el PDF.
8. IF la Entidad no está acogida al régimen de la Ley 49/2002 THEN el Servidor Node SHALL responder 422 con un mensaje que explique el motivo y no generar el PDF.
9. WHEN se abre el PDF THEN el Certificado individual SHALL caber en una página A4 y mostrar correctamente las tildes, la eñe y el símbolo del euro.
10. WHEN el Servidor Node genera el PDF THEN el Servidor Node SHALL construirlo con código propio, sin servicios externos ni dependencias npm.

### Requirement 8: Certificado resumen en PDF para el IRPF

**User Story:** Como persona donante, quiero descargar un único PDF con todas mis donaciones de un ejercicio, para recopilarlas y aplicar la deducción del IRPF.

#### Acceptance Criteria

1. WHEN una persona donante abre «Mis certificados» THEN el Sistema SHALL ofrecer un selector con los ejercicios fiscales en los que tiene donaciones y la opción «Todos los ejercicios».
2. WHEN la persona donante pulsa «Descargar certificado resumen» THEN el Servidor Node SHALL responder con un PDF válido con `Content-Type: application/pdf` y `Content-Disposition: attachment`.
3. WHEN el Servidor Node genera el Certificado resumen THEN el PDF SHALL incluir el Contenido del certificado, la lista de donaciones con fecha, importe y forma de pago, agrupadas por Ejercicio fiscal, el total de cada ejercicio y el total general.
4. WHEN el Servidor Node genera el Certificado resumen THEN el PDF SHALL calcular los totales sumando los importes en céntimos, sin errores de redondeo.
5. WHEN el Certificado resumen incluye más donaciones de las que caben en una página THEN el Servidor Node SHALL continuarlo en páginas A4 adicionales, repitiendo el título y numerando las páginas.
6. WHEN el Servidor Node genera el Certificado resumen THEN el PDF SHALL incluir la mención de entidad beneficiaria del mecenazgo según la Ley 49/2002, la declaración de carácter irrevocable de las donaciones, la fecha de emisión y el aviso de texto orientativo.
7. IF la persona donante no tiene donaciones en el ejercicio elegido THEN el Servidor Node SHALL responder 404 con un mensaje de texto y no generar el PDF.
8. IF la Entidad no está acogida a la Ley 49/2002 o faltan datos obligatorios THEN el Servidor Node SHALL responder 422 con el motivo y no generar el PDF.
9. WHEN el Servidor Node genera el Certificado resumen THEN el Servidor Node SHALL incluir solo donaciones de la persona donante de la Sesión.

### Requirement 9: Certificados en pantalla y accesibilidad de la descarga

**User Story:** Como persona donante, quiero ver el certificado en pantalla antes de descargarlo y usar la descarga con teclado y lector de pantalla, para comprobar los datos y poder usar la aplicación sin barreras.

#### Acceptance Criteria

1. WHEN una persona donante abre el certificado de una de sus donaciones THEN el Sistema SHALL mostrarlo en pantalla con su Contenido del certificado y un botón «Descargar PDF».
2. WHEN el Sistema muestra varias acciones «Descargar PDF» en una tabla THEN el Sistema SHALL incluir en cada una un texto accesible con la fecha y el importe de su donación.
3. WHEN falla una descarga por error del Servidor Node o por falta de conexión THEN el Sistema SHALL mostrar un aviso de texto con `role="alert"` y conservar la página como estaba.
4. WHEN se muestran los botones y enlaces de descarga THEN el Sistema SHALL darles un área mínima de 44×44 px y foco visible.
5. WHEN la pantalla mide 320 px THEN el Sistema SHALL mostrar las páginas de cuenta y certificados sin scroll horizontal de página.

### Requirement 10: Protección de datos en cuentas y certificados

**User Story:** Como persona donante, quiero que mis datos se traten con las garantías del RGPD, para confiar en la aplicación.

#### Acceptance Criteria

1. THE Sistema SHALL guardar solo los datos necesarios para la Cuenta y los certificados: nombre o razón social, NIF, domicilio fiscal, Hash de contraseña, consentimiento con fecha y versión de la política, y las donaciones.
2. WHEN se muestra una lista de donaciones o de certificados THEN el Sistema SHALL mostrar el NIF parcialmente oculto y SHALL mostrar el NIF completo solo en el certificado.
3. WHEN el Servidor Node responde una descarga de PDF THEN el Servidor Node SHALL incluir la cabecera `Cache-Control: no-store` para que el navegador no conserve el documento en caché compartida.
4. THE Sistema SHALL NOT guardar datos personales en `localStorage`, `sessionStorage` ni en cookies distintas de la cookie de sesión.
5. THE Sistema SHALL usar únicamente datos ficticios en los datos de demostración, las pruebas y los PDF de ejemplo.
6. THE Servidor Node SHALL escuchar solo en `127.0.0.1` y SHALL NOT cargar recursos de servicios externos.

### Requirement 11: Datos de demostración y pruebas

**User Story:** Como persona evaluadora, quiero probar el recorrido completo con datos ficticios, para verificar el registro, la donación y las descargas.

#### Acceptance Criteria

1. WHEN se ejecuta `node scripts/sembrar.mjs --reset` THEN el Sistema SHALL cargar la entidad, los donantes, las donaciones y las Cuentas de demostración sin duplicar registros.
2. THE Sistema SHALL incluir pruebas automáticas con una base de datos en memoria que cubran el registro, el inicio de sesión, el control de acceso y la generación de ambos PDF.
3. THE Sistema SHALL incluir una prueba que verifique que cada PDF generado empieza por `%PDF-`, termina con `%%EOF` y contiene el texto de las menciones legales.
4. THE Sistema SHALL incluir una prueba que verifique que una persona donante no obtiene datos ni PDF de otra persona donante.
5. THE Sistema SHALL incluir una prueba que verifique que ninguna respuesta de la API contiene contraseñas ni Hash de contraseña.
