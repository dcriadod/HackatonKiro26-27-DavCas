---
inclusion: always
---
# Certificado de donación

Todo certificado de donación emitido por Huella Solidaria incluye siempre:

1. **Entidad**: denominación, NIF y domicilio de la entidad donataria.
2. **Donante**: nombre o razón social y NIF.
3. **Mención de entidad beneficiaria**: texto que indica que la entidad está incluida entre las beneficiarias del mecenazgo según la Ley 49/2002.
4. **Importe** de la donación en euros y **fecha** en que se realizó.
5. **Carácter irrevocable** de la donación (la donación se hace con carácter irrevocable, art. 24 Ley 49/2002).
6. Fecha de emisión del certificado.

Si falta alguno de estos datos, no se emite el certificado y se muestra un error en texto.

## Versión imprimible
- El certificado se puede imprimir o guardar como PDF desde el navegador, con un botón «Imprimir certificado».
- Los estilos de impresión usan `@media print`:
  - se ocultan cabecera, navegación, pie, botones y enlaces de salto;
  - fondo blanco y texto negro, sin dependencia de colores;
  - ancho adaptado a A4 con márgenes (`@page`) y sin cortes dentro del certificado (`break-inside: avoid`).

## Datos
- NIF y nombres de ejemplo son ficticios (ver `proteccion-datos.md`).
- El texto del certificado es orientativo y se marca como tal.
