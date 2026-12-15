# Requirements Document

Feature: Núcleo de Huella Solidaria

## Introduction
Núcleo funcional del prototipo "Huella Solidaria", app de una ONG ficticia de protección animal (Zaragoza). Permite registrar donantes y donaciones en dinero y emitir un certificado imprimible por donación, conforme al art. 24 de la Ley 49/2002. Se desarrolla en 3 horas con HTML, CSS y JavaScript puros en el navegador y un servidor Node mínimo, sin dependencias npm. Los datos se guardan en una base SQLite local (`data/huella.db`) a la que accede un servidor Node (`node:sqlite`) que escucha solo en `127.0.0.1` (puerto 3000) y sirve las páginas y una API JSON. La aplicación funciona exclusivamente en local: se accede con `http://127.0.0.1:3000`, no usa servicios cloud ni recursos externos (sin CDN, fuentes remotas ni peticiones a terceros) y no se publica en GitHub Pages ni en servicios similares. `data/donaciones.json` se usa únicamente como semilla para cargar datos ficticios en la base.

Se aplican de forma transversal los ficheros de steering `producto.md`, `accesibilidad-responsive.md`, `proteccion-datos.md` y `certificado.md`.

### Fuera del núcleo
Certificado anual, generación de PDF, donaciones periódicas, simulador de IRPF y modelo 182.

### Prioridad y orden sugerido
| Orden | Requisito | Prioridad | Tiempo estimado |
|-------|-----------|-----------|-----------------|
| 1 | R1 Ficha de la entidad | Alta | 15 min |
| 2 | R2 Alta de donantes | Alta | 35 min |
| 3 | R3 Registro de donaciones | Alta | 30 min |
| 4 | R4 Certificado | Alta | 30 min |
| 5 | R5 Listados | Media | 20 min |
| 6 | R6 Páginas | Media | 30 min |
| 7 | R7 Transversales | Alta | Continuo |

## Glossary

- **Huella Solidaria**: prototipo web de una ONG ficticia de protección animal con sede en Zaragoza.
- **Entidad**: la ONG donataria que emite los certificados. Tiene denominación, NIF, domicilio y una indicación de si está acogida a la Ley 49/2002.
- **Persona gestora**: persona de la ONG que usa la aplicación para registrar donantes y donaciones y emitir certificados.
- **Donante**: persona física o jurídica que realiza una donación. Se identifica con nombre y apellidos o razón social, NIF/NIE/CIF y domicilio fiscal.
- **Donación**: aportación en dinero de un donante, con fecha, importe positivo y forma de pago (transferencia, tarjeta, bizum o efectivo).
- **Certificado**: documento imprimible de una donación individual con el contenido del art. 24 de la Ley 49/2002.
- **Ley 49/2002**: Ley 49/2002, de régimen fiscal de las entidades sin fines lucrativos y de los incentivos fiscales al mecenazgo.
- **NIF, NIE, CIF**: documentos de identificación fiscal de personas físicas españolas, extranjeras y jurídicas.
- **NIF parcialmente oculto**: NIF en el que solo se ven los 3 últimos caracteres (por ejemplo, `*****23T`).
- **Consentimiento RGPD**: casilla, sin marcar por defecto, con la que el donante acepta el tratamiento de sus datos.
- **Base de datos SQLite**: fichero local `data/huella.db` donde se guardan todos los datos de la aplicación (entidad, donantes y donaciones). No se versiona.
- **Servidor Node**: programa `server.js` que sirve las páginas y la API JSON, accede a la base de datos y escucha solo en `127.0.0.1` (puerto 3000).
- **Sistema**: la aplicación web Huella Solidaria.

## Requirements

### Requirement 1: Ficha de la entidad

**User Story:** Como persona gestora de la ONG, quiero registrar la denominación, el NIF, el domicilio y la acogida al régimen de la Ley 49/2002, para que aparezcan en los certificados.

#### Acceptance Criteria
1. WHEN la persona gestora abre la ficha de la entidad por primera vez THEN el sistema SHALL mostrar los datos de la entidad ficticia cargados por defecto (denominación, NIF, domicilio y acogida al régimen).
2. WHEN la persona gestora guarda la ficha con denominación, NIF y domicilio válidos THEN el sistema SHALL almacenarlos en la base de datos SQLite y confirmar el guardado con un mensaje de texto.
3. IF la denominación está vacía THEN el sistema SHALL mostrar un error de texto vinculado al campo y no guardar.
4. IF el NIF de la entidad no tiene formato válido de CIF THEN el sistema SHALL mostrar un error de texto vinculado al campo y no guardar.
5. WHEN la persona gestora marca la casilla «Entidad acogida al régimen de la Ley 49/2002» THEN el sistema SHALL guardar ese valor y permitir emitir certificados.
6. IF la entidad no está acogida al régimen THEN el sistema SHALL impedir emitir certificados e indicar el motivo en texto.
7. IF el domicilio de la entidad está vacío THEN el sistema SHALL mostrar un error de texto vinculado al campo y no guardar.

### Requirement 2: Alta de donantes

**User Story:** Como persona gestora, quiero dar de alta donantes con sus datos fiscales y su consentimiento, para poder asociarles donaciones y certificados.

#### Acceptance Criteria
1. WHEN la persona gestora abre el formulario de alta THEN el sistema SHALL mostrar los campos: nombre y apellidos o razón social, NIF/NIE/CIF, domicilio fiscal, y la casilla de consentimiento sin marcar.
2. WHEN se muestra el formulario THEN el sistema SHALL incluir antes del botón de envío la información básica de protección de datos con enlace a la política de privacidad.
3. WHEN la persona gestora envía el formulario con todos los datos válidos y el consentimiento marcado THEN el sistema SHALL guardar el donante con un identificador único y mostrar confirmación en texto.
4. IF el nombre o razón social está vacío THEN el sistema SHALL mostrar un error de texto vinculado al campo con `aria-describedby` y no guardar.
5. IF el domicilio fiscal está vacío THEN el sistema SHALL mostrar un error de texto vinculado al campo y no guardar.
6. IF el documento no tiene formato válido de NIF (8 dígitos y letra), NIE (X/Y/Z, 7 dígitos y letra) o CIF (letra, 7 dígitos y dígito o letra de control) THEN el sistema SHALL mostrar un error de texto que indique los formatos admitidos y no guardar.
7. IF la letra de control de un NIF o NIE no coincide con el cálculo módulo 23 THEN el sistema SHALL mostrar un error de texto y no guardar.
8. IF la casilla de consentimiento no está marcada THEN el sistema SHALL mostrar un error de texto y no guardar.
9. IF ya existe un donante con el mismo NIF THEN el sistema SHALL mostrar un error de texto y no crear un duplicado.
10. WHEN el formulario tiene errores THEN el sistema SHALL mantener los valores introducidos y llevar el foco al primer campo con error.
11. WHEN el sistema guarda un donante THEN SHALL registrar la fecha y hora del consentimiento.

### Requirement 3: Registro de donaciones en dinero

**User Story:** Como persona gestora, quiero registrar una donación en dinero asociada a un donante, para poder emitir su certificado.

#### Acceptance Criteria
1. WHEN la persona gestora abre el formulario de donación THEN el sistema SHALL mostrar: donante (lista de donantes registrados), fecha, importe y forma de pago (transferencia, tarjeta, bizum, efectivo).
2. WHEN la persona gestora envía una donación con todos los datos válidos THEN el sistema SHALL guardarla con un identificador único, asociada al donante, y mostrar confirmación en texto.
3. IF no hay donantes registrados THEN el sistema SHALL indicarlo en texto y ofrecer un enlace al alta de donantes.
4. IF no se ha seleccionado donante THEN el sistema SHALL mostrar un error de texto vinculado al campo y no guardar.
5. IF el importe está vacío, no es numérico o es menor o igual que cero THEN el sistema SHALL mostrar un error de texto y no guardar.
6. IF el importe tiene más de dos decimales THEN el sistema SHALL mostrar un error de texto y no guardar.
7. IF la fecha está vacía o es posterior a la fecha actual THEN el sistema SHALL mostrar un error de texto y no guardar.
8. IF la forma de pago no es una de las cuatro permitidas THEN el sistema SHALL mostrar un error de texto y no guardar.
9. WHEN se guarda una donación THEN el sistema SHALL mostrar el importe con formato español (p. ej. «1.250,50 €»).
10. WHEN se ejecuta el script de sembrado THEN el sistema SHALL cargar en la base de datos las donaciones y los donantes de `data/donaciones.json`, solo con datos ficticios, sin duplicar registros ya existentes.
11. IF la base de datos está vacía THEN el sistema SHALL mostrar las tablas vacías con un aviso en texto que indique cómo cargar los datos de demostración.

### Requirement 4: Certificado individual de una donación

**User Story:** Como persona gestora, quiero emitir e imprimir el certificado de una donación, para entregarlo al donante y que pueda aplicar la deducción del IRPF.

#### Acceptance Criteria
1. WHEN la persona gestora pulsa «Ver certificado» en una donación THEN el sistema SHALL mostrar el certificado de esa donación.
2. WHEN se muestra el certificado THEN el sistema SHALL incluir: denominación y NIF de la entidad; nombre o razón social, NIF y domicilio fiscal del donante; importe y fecha de la donación; forma de pago; y fecha de emisión.
3. WHEN se muestra el certificado THEN el sistema SHALL incluir la mención de que la entidad está incluida entre las beneficiarias del mecenazgo según la Ley 49/2002.
4. WHEN se muestra el certificado THEN el sistema SHALL incluir la declaración de que la donación tiene carácter irrevocable.
5. WHEN se muestra el certificado THEN el sistema SHALL indicar que el texto es orientativo.
6. IF falta algún dato obligatorio de la entidad, del donante o de la donación THEN el sistema SHALL no emitir el certificado y mostrar en texto qué dato falta.
7. IF la entidad no está acogida al régimen de la Ley 49/2002 THEN el sistema SHALL no emitir el certificado y explicar el motivo.
8. WHEN la persona gestora pulsa «Imprimir certificado» THEN el sistema SHALL abrir el diálogo de impresión del navegador.
9. WHEN se imprime el certificado THEN el sistema SHALL, mediante `@media print`, ocultar cabecera, navegación, pie y botones, usar fondo blanco y texto negro, y mantener el certificado en una sola página A4.
10. WHEN el certificado se muestra THEN el sistema SHALL mostrar el NIF del donante completo.
11. IF el identificador de donación de la URL no existe THEN el sistema SHALL mostrar un mensaje de error en texto y un enlace de vuelta al panel.

### Requirement 5: Listados de donantes y donaciones

**User Story:** Como persona gestora, quiero consultar los donantes y las donaciones registrados sin exponer los NIF completos, para reducir la exposición de datos personales.

#### Acceptance Criteria
1. WHEN la persona gestora abre el listado de donantes THEN el sistema SHALL mostrar una tabla con nombre o razón social y NIF parcialmente oculto (solo los 3 últimos caracteres visibles, p. ej. `*****23T`).
2. WHEN la persona gestora abre el listado de donaciones THEN el sistema SHALL mostrar una tabla con fecha, donante, NIF parcialmente oculto, importe, forma de pago y acción «Ver certificado».
3. WHEN una tabla no tiene registros THEN el sistema SHALL mostrar un mensaje de texto indicando que no hay datos.
4. WHEN se muestran las tablas THEN el sistema SHALL ordenar las donaciones por fecha, de la más reciente a la más antigua.
5. WHEN la pantalla mide 320 px THEN las tablas SHALL tener scroll horizontal interno sin provocar scroll horizontal en la página.
6. WHEN se muestra cada tabla THEN el sistema SHALL incluir `<caption>` y `<th scope="col">`.
7. WHEN se muestran los listados THEN el sistema SHALL NOT mostrar el NIF completo en ningún listado.

### Requirement 6: Páginas

**User Story:** Como persona usuaria, quiero navegar por las páginas de la aplicación, para conocer la ONG, gestionar los datos y consultar la información legal.

#### Acceptance Criteria
1. WHEN se abre la página de inicio THEN el sistema SHALL presentar la ONG (misión, actividad en Zaragoza) y un enlace al panel de gestión, sin formulario ni pasarela de pago.
2. WHEN se abre el panel de gestión THEN el sistema SHALL dar acceso a: ficha de la entidad, alta de donantes, registro de donaciones, listado de donantes y listado de donaciones.
3. WHEN se abre la página de aviso legal THEN el sistema SHALL mostrar denominación, NIF y datos de contacto de la entidad y un aviso de texto orientativo.
4. WHEN se abre la política de privacidad THEN el sistema SHALL mostrar responsable, finalidad, base jurídica, derechos y plazo de conservación, y un aviso de texto orientativo.
5. WHEN se abre cualquier página THEN el sistema SHALL mostrar en el pie enlaces a aviso legal y política de privacidad.
6. WHEN se abre cualquier página THEN el sistema SHALL mostrar un menú de navegación entre inicio y panel de gestión.
7. WHEN se abre cualquier página THEN el sistema SHALL funcionar sin conexión a servicios externos.

### Requirement 7: Requisitos transversales

**User Story:** Como persona usuaria, quiero que la aplicación sea accesible, usable en móvil y respete la protección de datos, para poder usarla sin barreras.

#### Acceptance Criteria
1. WHEN se abre cualquier página THEN el sistema SHALL usar `lang="es"`, un único `<h1>` y encabezados ordenados.
2. WHEN se navega solo con teclado THEN el sistema SHALL mostrar foco visible y ofrecer el enlace «Saltar al contenido» como primer elemento enfocable.
3. WHEN se muestra texto THEN el sistema SHALL cumplir contraste 4,5:1 y SHALL NOT usar el naranja como color de texto sobre crema.
4. WHEN se muestra un campo de formulario THEN el sistema SHALL asociarle un `<label>`.
5. WHEN se muestran errores de formulario THEN el sistema SHALL mostrarlos en texto vinculados al campo con `aria-describedby`.
6. WHEN la pantalla mide 320 px THEN el sistema SHALL ser usable sin scroll horizontal y con botones de al menos 44×44 px.
7. WHEN el usuario tiene activado `prefers-reduced-motion: reduce` THEN el sistema SHALL no mostrar animaciones ni transiciones.
8. WHEN se almacenan datos THEN el sistema SHALL guardar solo los campos necesarios y SHALL NOT incluir claves ni datos personales reales.
9. WHEN se vuelve a abrir la aplicación o se reinicia el servidor THEN el sistema SHALL conservar los datos guardados en la base de datos SQLite.
10. IF el servidor o la base de datos no están disponibles THEN el sistema SHALL mostrar un aviso en texto, conservar los valores escritos en el formulario y no dar por guardado ningún dato.

### Requirement 8: Exportar y eliminar un donante (mejora M1)

**User Story:** Como persona gestora, quiero exportar o eliminar los datos de un donante, para atender sus derechos de portabilidad (art. 20 RGPD) y supresión (art. 17 RGPD).

#### Acceptance Criteria
1. WHEN la persona gestora pulsa «Exportar datos» de un donante THEN el sistema SHALL descargar un JSON con sus datos y sus donaciones.
2. WHEN pulsa «Eliminar» THEN el sistema SHALL pedir confirmación indicando cuántas donaciones se borrarán.
3. WHEN confirma THEN el sistema SHALL eliminar el donante y sus donaciones y mostrar confirmación en texto.
4. WHEN cancela o pulsa Escape THEN el sistema SHALL no modificar ningún dato y devolver el foco al botón de origen.
