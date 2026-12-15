# Pitch: Huella Solidaria

> Borrador. Los apartados de demostración y de uso de Kiro se revisan al final, cuando el producto esté probado (tarea 17 de `tasks.md`).

## Problema
Las protectoras de animales pequeñas suelen llevar las donaciones en hojas de cálculo. Los datos de donantes y pagos quedan repartidos en varios ficheros y preparar cada certificado de donación es trabajo manual. Una persona donante que quiere deducir su donación en el IRPF necesita ese certificado con los datos que exige la ley.

## Solución
Huella Solidaria es un prototipo web que reúne donantes y donaciones en un único sitio y emite un certificado imprimible por donación, con el contenido del art. 24 de la Ley 49/2002.

- Alta de donantes con validación de NIF, NIE y CIF y consentimiento RGPD.
- Registro de donaciones en dinero (transferencia, tarjeta, bizum, efectivo).
- Certificado con NIF e identificación de donante y entidad, mención de entidad beneficiaria del mecenazgo, fecha, importe y carácter irrevocable.
- Listados con el NIF parcialmente oculto.
- HTML, CSS y JavaScript sin dependencias ni backend. Los datos se guardan en el navegador.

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

### Qué no resuelve el prototipo
- No es una pasarela de pago: registra donaciones, no las cobra.
- No genera certificado anual, PDF, donaciones periódicas ni modelo 182.
- Los datos se guardan solo en el navegador del equipo que se usa.
- Los textos legales y del certificado son orientativos y requieren revisión jurídica.

## Siguientes pasos hacia producción
1. **Validar con entidades reales.** Probar con una o dos protectoras pequeñas, en un piloto con sus propios flujos, y medir el tiempo y los errores antes y después.
2. **Revisión jurídica.** Revisar con asesoría el contenido del certificado, el aviso legal, la política de privacidad y el modelo de consentimiento. Confirmar los requisitos vigentes de la Ley 49/2002 y de la normativa fiscal.
3. **Almacenamiento seguro.** Sustituir `localStorage` por una base de datos con copias de seguridad, cifrado y control de acceso. Hoy los datos están solo en un navegador y se pueden perder.
4. **Autenticación y roles.** Añadir inicio de sesión y permisos para distinguir quién puede ver el NIF completo, emitir certificados o borrar datos.
5. **Protección de datos completa.** Registro de actividades de tratamiento, plazos de conservación, procedimiento para ejercer derechos (portabilidad y supresión) y análisis de si hace falta evaluación de impacto o delegado.
6. **Funciones fiscales.** Certificado anual, PDF, donaciones periódicas y modelo 182 con la Agencia Tributaria.
7. **Accesibilidad verificada.** Auditoría con usuarios y lectores de pantalla además de las listas de comprobación.
8. **Despliegue y mantenimiento.** Alojamiento, dominio, HTTPS, soporte y un modelo de sostenibilidad para entidades con pocos recursos.

## Demostración (3 minutos)
1. Inicio: presentación de la entidad y sección «A quién ayuda».
2. Ficha de la entidad con su acogida a la Ley 49/2002.
3. Alta de un donante, mostrando la validación de NIF y el consentimiento sin marcar.
4. Registro de una donación.
5. Listados con el NIF parcialmente oculto.
6. Certificado y vista previa de impresión.

## Uso de Kiro
Steering (producto, accesibilidad, protección de datos y certificado), especificación (requisitos, diseño y tareas), hook de revisión al guardar y skill de revisión del art. 24.
