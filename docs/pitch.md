# Pitch: Huella Solidaria

> Prototipo de hackathon. Todos los datos, nombres y NIF son ficticios, y los textos legales y del certificado son orientativos: requieren revisión jurídica.

## Problema
Las protectoras de animales pequeñas suelen llevar las donaciones en hojas de cálculo. Los datos de donantes y pagos quedan repartidos en varios ficheros y preparar cada certificado de donación es trabajo manual. Una persona donante que quiere deducir su donación en el IRPF necesita ese certificado con los datos que exige la ley, y a menudo falta el NIF o el domicilio cuando llega el momento de emitirlo.

## Solución
Huella Solidaria es un prototipo web que reúne donantes y donaciones en un único sitio y emite un certificado imprimible por donación, con el contenido del art. 24 de la Ley 49/2002.

- Ficha de la entidad con su acogida al régimen de la Ley 49/2002.
- Alta de donantes con validación de NIF, NIE y CIF y consentimiento RGPD.
- Registro de donaciones en dinero (transferencia, tarjeta, bizum, efectivo).
- Certificado con identificación de donante y entidad, mención de entidad beneficiaria del mecenazgo, importe, fecha, forma de pago, carácter irrevocable y fecha de emisión.
- Listados con el NIF parcialmente oculto (`*****23T`).
- Funciona exclusivamente en local: un servidor Node.js mínimo (`node server.js`, sin dependencias npm) que escucha solo en `127.0.0.1:3000`. Frontend en HTML, CSS y JavaScript puros, sin CDN ni recursos externos.
- Los datos viven en una base SQLite local (`data/huella.db`, no versionada). `data/donaciones.json` solo es la semilla de demo (`node scripts/sembrar.mjs --reset`).

## Público
- **Usuaria directa:** la persona gestora de una protectora pequeña (tesorería o administración, a menudo voluntaria).
- **Beneficiaria indirecta:** la persona donante, que recibe un certificado completo.
- **Destinatarios del pitch:** entidades sin ánimo de lucro con pocos recursos y asesorías que las acompañan.

## Impacto social

### A quién ayuda
- **A la protectora:** menos tiempo en tareas administrativas repetitivas y más tiempo para los animales.
- **A la persona donante:** recibe un certificado con los datos necesarios para aplicar la deducción del IRPF y puede confiar en que la entidad documenta bien sus donaciones.
- **A la relación entre ambos:** una gestión ordenada y transparente favorece que quien dona vuelva a hacerlo.

### Caso de ejemplo
> **Esto es un caso de ejemplo inventado para ilustrar el uso. No describe a una entidad real ni incluye datos reales. Las cifras son supuestos del ejemplo, no estadísticas.**

**La asociación ficticia «Patas del Ebro»** es una protectora pequeña de una ciudad media. Funciona con voluntariado y una persona que dedica unas horas a la semana a la administración. Registra las donaciones en una hoja de cálculo.

**Situación actual (supuesta)**
- Cada vez que una persona donante pide su certificado en enero, la tesorera busca sus pagos en la hoja, copia sus datos en un documento de texto y lo imprime.
- A veces falta el NIF o el domicilio, y hay que localizar a la persona para pedírselo meses después.
- Los datos personales viven en un fichero compartido por varias personas voluntarias, sin control de quién ve el NIF completo.

**Con Huella Solidaria**
1. Cuando llega una donación, la tesorera la registra en el momento. La aplicación no deja guardar un donante sin NIF válido ni domicilio fiscal.
2. En enero, para emitir un certificado, abre el listado de donaciones, pulsa «Ver certificado» e imprime. Los datos ya están completos.
3. Las personas voluntarias que consultan los listados ven el NIF parcialmente oculto. El NIF completo solo aparece en el certificado.

**Resultado esperado:** menos trabajo manual en la época de certificados, menos errores por datos que faltan y menos exposición de datos personales. El ahorro real de tiempo dependerá de cada entidad y habría que medirlo en un piloto.

## Demostración en 3 minutos

Preparación (Node.js 22.5 o posterior): regenerar los datos de demo con `node scripts/sembrar.mjs --reset`, arrancar con `node server.js` y abrir `http://127.0.0.1:3000/`. Node puede mostrar un aviso de módulo experimental por `node:sqlite`; es esperable. Los tiempos son orientativos.

### Guion con el orden de pantallas

| Tiempo | Pantalla | Qué se hace y qué se dice |
|--------|----------|---------------------------|
| 0:00 a 0:25 | Inicio (`index.html`) | Presentar la ONG ficticia de Zaragoza y la sección «A quién ayuda». Mencionar que no hay pasarela de pago. Pulsar el enlace al panel. |
| 0:25 a 0:40 | Panel de gestión (`src/paginas/panel.html`) | Mostrar el flujo: entidad, donante, donación, certificado. |
| 0:40 a 1:00 | Ficha de la entidad (`entidad.html`) | Enseñar denominación, NIF, domicilio y la casilla «Entidad acogida al régimen de la Ley 49/2002». Sin ella no se emiten certificados. |
| 1:00 a 1:40 | Alta de donante (`donante-alta.html`) | Probar un NIF con letra de control errónea y ver el error en texto con el foco en el campo. Corregirlo. Mostrar la información básica de protección de datos y la casilla de consentimiento sin marcar: sin marcarla no se guarda. Guardar. |
| 1:40 a 2:10 | Registro de donación (`donacion-alta.html`) | Elegir el donante recién creado, fecha, importe (por ejemplo, `1250,50`) y forma de pago. Guardar y ver el importe como «1.250,50 €». |
| 2:10 a 2:25 | Listado de donaciones (`donaciones.html`) | Ver la donación nueva arriba (orden por fecha descendente) y el NIF parcialmente oculto. Pulsar «Ver certificado». |
| 2:25 a 2:55 | Certificado (`certificado.html?id=…`) | Recorrer los datos: entidad, donante con NIF completo, mención de entidad beneficiaria, importe y fecha, carácter irrevocable, fecha de emisión y aviso de texto orientativo. Pulsar «Imprimir certificado» y mostrar la vista previa: una página A4, en blanco y negro, sin cabecera, navegación ni pie. |
| 2:55 a 3:00 | Cierre | Mencionar los límites y los siguientes pasos. |

Plan B si algo falla en directo: el flujo completo está cubierto por `pruebas/flujo-completo.test.mjs` (`node --test pruebas/`), y la semilla (12 donantes y 45 donaciones ficticias) permite ir directo al listado y al certificado tras `node scripts/sembrar.mjs --reset`.

## Cómo se cumple la Ley 49/2002 (art. 24)
El certificado de cada donación incluye, y no se emite si falta alguno de estos datos (se muestra qué dato falta):

1. Denominación, NIF y domicilio de la entidad donataria.
2. Nombre o razón social, NIF completo y domicilio fiscal del donante.
3. Mención de que la entidad está incluida entre las beneficiarias del mecenazgo según la Ley 49/2002. Si la ficha de la entidad no marca la acogida al régimen, el sistema no emite certificados y explica el motivo.
4. Importe, fecha y forma de pago de la donación.
5. Carácter irrevocable de la donación.
6. Fecha de emisión.
7. Versión imprimible con `@media print` (A4, blanco y negro, sin cortes dentro del certificado).
8. Aviso de que el texto es orientativo.

Revisión realizada con la skill del art. 24 (ver `docs/pruebas.md`, apartado 4): 9 de 9 puntos cumplen en el código. Es una revisión orientativa de la implementación, no un dictamen jurídico.

## Accesibilidad
Pensada para WCAG 2.1 AA y revisada **por código** (ver `docs/pruebas.md`, apartados 2 y 3):

- `lang="es"`, un único `<h1>` y encabezados ordenados en las 10 páginas.
- Enlace «Saltar al contenido» como primer elemento enfocable, con `main id="contenido-principal"`, y landmarks `header`, `nav`, `main` y `footer`.
- Foco visible con `:focus-visible`, sin `outline: none`.
- Contraste calculado sobre los pares de colores del CSS. El naranja solo se usa en bordes y fondos, nunca como texto sobre crema.
- Cada campo con su `<label>`. Los errores se muestran en texto («Error: …»), con `aria-describedby` y `aria-invalid`, y el foco va al primer campo con error.
- Tablas con `<caption>`, `<th scope="col">` y scroll interno. Enlaces «Ver certificado» con texto oculto que indica donante y fecha.
- Diseño mobile-first desde 320 px, botones y enlaces de acción de al menos 44×44 px y animaciones solo con `prefers-reduced-motion: no-preference`.

## Protección de datos
Marco: RGPD, LOPDGDD y LSSI.

- **Información y consentimiento:** el formulario de alta de donante muestra la información básica (responsable, finalidad, legitimación, derechos y enlace a la política) antes del botón de envío. La casilla de consentimiento está sin marcar y es obligatoria. Se guarda la fecha y hora del consentimiento y la versión de la política.
- **Minimización:** solo se piden nombre o razón social, documento fiscal, domicilio fiscal, importe, fecha y forma de pago.
- **Exposición limitada:** los listados y el selector de donantes muestran el NIF parcialmente oculto. El NIF completo solo aparece en el certificado.
- **Datos en SQLite local:** todos los datos personales se guardan solo en `data/huella.db`, en el equipo, y el fichero no se versiona. El navegador no guarda datos de la aplicación. Las consultas SQL son parametrizadas.
- **Solo localhost:** el servidor escucha en `127.0.0.1`, así que la API no es accesible desde otros equipos de la red. Solo sirve `index.html`, `src/` e `images/`: `data/`, `server.js` y el resto devuelven 404 (comprobado con pruebas automáticas).
- **Sin servicios externos:** no hay servicios cloud, CDN, fuentes, scripts ni peticiones remotas (`node pruebas/comprobar-enlaces.mjs` lo revisa). No se publica en GitHub Pages ni similares.
- **Textos legales:** aviso legal y política de privacidad enlazados en el pie de todas las páginas, marcados como «Texto orientativo, revisar con asesoría jurídica».
- **Datos ficticios:** todos los NIF y datos personales del repositorio son inventados.

## Uso de Kiro

| Elemento | Qué es en el proyecto | Fichero |
|----------|----------------------|---------|
| Steering | Reglas permanentes que guían al agente: producto, accesibilidad y responsive, protección de datos, certificado, datos sintéticos y seguridad | `.kiro/steering/` |
| Spec | Requisitos (7), diseño y 19 tareas ordenadas para 3 horas, con el flujo de trabajo requisitos, diseño y tareas | `.kiro/specs/nucleo-huella-solidaria/` |
| Hook | Al guardar un HTML de `src/` o `index.html`, el agente revisa `lang="es"`, un único `h1`, `label` en cada campo y `alt` en imágenes, e informa sin modificar el fichero | `.kiro/hooks/revisar-html-al-guardar.json` |
| Skill | Revisa un certificado frente al art. 24 y emite un informe en español con cada punto como cumple o no cumple y su ubicación en el código | `.kiro/skills/revision-art24/SKILL.md` |

Resultados: la skill revisó el certificado y la revisión final encontró y corrigió cuatro fallos (formulario de donación visible sin donantes, enlaces de acción por debajo de 44×44 px, enlaces «Ver certificado» idénticos y falta de prueba del flujo completo).

Nota de coherencia: en `.kiro/steering/` hay también ficheros de una versión anterior del planteamiento (`tech.md`, `product.md`, `seguridad.md`) que describen un stack con Python, Flask y SQLite. El prototipo real es HTML, CSS y JavaScript en el navegador con un servidor Node.js y SQLite local, según `producto.md`. Conviene retirarlos o actualizarlos.

## Límites del prototipo

### Alcance funcional
- No es una pasarela de pago: registra donaciones, no las cobra.
- No genera certificado anual, PDF propio, donaciones periódicas, simulador de IRPF ni modelo 182. El PDF se obtiene con «Imprimir» y «Guardar como PDF» del navegador.
- No hay autenticación ni roles: quien abre la aplicación ve todo.
- Solo funciona en local: los datos están en `data/huella.db` del equipo donde se ejecuta `node server.js`. No hay acceso remoto, cifrado de la base ni copias de seguridad automáticas.
- Requiere Node.js 22.5 o posterior, y `node:sqlite` es experimental.
- Los textos legales y del certificado son orientativos y requieren revisión jurídica.
- No se pueden editar donantes ni donaciones. Sí se puede exportar y eliminar un donante con sus donaciones (mejora M1).

### Lo que no se ha verificado en navegador
La revisión final (`docs/pruebas.md`) se hizo sin navegador disponible. Las pruebas automáticas pasan (68 de 68 en `node --test pruebas/`, y la comprobación de enlaces y de recursos externos es correcta), pero lo siguiente está comprobado solo por lectura del código y sigue pendiente:

- Foco visible real, orden de tabulación y funcionamiento de «Saltar al contenido».
- Ausencia de scroll horizontal a 320 px y comportamiento con zoom al 200 %.
- Tamaño real de botones y enlaces (44×44 px) medido con las herramientas de desarrollo.
- Vista previa de impresión del certificado: una sola página A4, sin cabecera, navegación, pie ni botones, en blanco y negro.
- Que `window.print()` abre el diálogo de impresión.
- Contraste medido con una herramienta como Lighthouse (hasta ahora, solo calculado sobre los valores del CSS).
- Navegación real con `node server.js` en `http://127.0.0.1:3000/`: carga de módulos ES y de las llamadas a la API sin errores en la consola.
- Lectura con lector de pantalla de errores y avisos `role="status"`.
- Comportamiento en el navegador cuando el servidor no responde (aviso con `role="alert"` y botón «Reintentar»), comprobado solo por código.
- El hook de revisión al guardar no se ha probado todavía en el IDE (`docs/prueba-hook-revision.md`); solo se revisó a mano `entidad.html` con sus mismos criterios.

Conviene hacer estas comprobaciones antes de la demostración, sobre todo la vista previa de impresión.

## Siguientes pasos hacia producción
1. **Verificar en navegador.** Cerrar la lista pendiente anterior y probar en los navegadores y dispositivos habituales de la entidad.
2. **Validar con entidades reales.** Probar con una o dos protectoras pequeñas, en un piloto con sus propios flujos, y medir el tiempo y los errores antes y después.
3. **Revisión jurídica.** Revisar con asesoría el contenido del certificado, el aviso legal, la política de privacidad y el modelo de consentimiento. Confirmar los requisitos vigentes de la Ley 49/2002 y de la normativa fiscal.
4. **Almacenamiento seguro.** Pasar de la base SQLite local a un servicio con copias de seguridad, cifrado y control de acceso. Hoy se ejecuta solo en localhost y no se publica en servicios cloud.
5. **Autenticación y roles.** Añadir inicio de sesión y permisos para distinguir quién puede ver el NIF completo, emitir certificados o borrar datos.
6. **Protección de datos completa.** Registro de actividades de tratamiento, plazos de conservación, procedimiento para ejercer derechos (acceso, portabilidad y supresión; la mejora de exportar y eliminar donante es un primer paso) y análisis de si hace falta evaluación de impacto o delegado.
7. **Funciones fiscales.** Certificado anual, PDF, donaciones periódicas y modelo 182 con la Agencia Tributaria.
8. **Accesibilidad verificada.** Auditoría con usuarios y lectores de pantalla además de las listas de comprobación.
9. **Despliegue y mantenimiento.** Alojamiento, dominio, HTTPS, soporte y un modelo de sostenibilidad para entidades con pocos recursos.
