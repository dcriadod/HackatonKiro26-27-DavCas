---
name: revision-art24
description: Revisa un certificado de donación (HTML, JS y CSS de impresión) frente al art. 24 de la Ley 49/2002 y emite un informe en español con cada punto como cumple o no cumple y su ubicación en el código. Úsala cuando se cree o modifique el certificado, o cuando se pida revisar el cumplimiento del art. 24.
---

# Revisión del certificado frente al art. 24 de la Ley 49/2002

Revisa el certificado de donación de Huella Solidaria. Es una revisión orientativa de la implementación, no asesoramiento jurídico.

## Ficheros a revisar

Si el usuario no indica otros, revisa estos:

- `src/paginas/certificado.html`
- `src/paginas/certificado-pagina.js`
- `src/modulos/certificado.js`
- `src/estilos/impresion.css`

Consulta también `.kiro/steering/certificado.md` (contenido obligatorio) y los requisitos R4.2 a R4.5 de `.kiro/specs/nucleo-huella-solidaria/requirements.md`.

## Lista de comprobación

Para cada punto, localiza en el código dónde se genera o se garantiza. Marca «Cumple» solo si lo has visto en el código, no si lo supones.

1. **Entidad donataria**: denominación, NIF y domicilio, y no se emite el certificado si falta alguno (R4.2, R4.6).
2. **Donante**: nombre o razón social, NIF completo y domicilio fiscal, y no se emite si falta alguno (R4.2, R4.6, R4.10).
3. **Mención de entidad beneficiaria del mecenazgo**: texto que dice que la entidad está incluida entre las beneficiarias del mecenazgo según la Ley 49/2002 (R4.3). Además, no se emite si la entidad no está acogida a la ley (R4.7).
4. **Importe y fecha de la donación**: importe en euros, fecha, y forma de pago (R4.2). El importe debe ser positivo y la fecha válida.
5. **Carácter irrevocable**: declaración de que la donación es irrevocable, con referencia al art. 24 (R4.4).
6. **Fecha de emisión** del certificado (R4.2).
7. **Versión imprimible** (R4.8, R4.9): botón «Imprimir certificado» que llama a `window.print()`; `@media print` que oculta cabecera, navegación, pie, botones y enlaces de salto, y también cualquier aviso de interfaz; fondo blanco y texto negro; `@page` A4 con márgenes; `break-inside: avoid` en el certificado.
8. **Aviso de texto orientativo**: «Texto orientativo, revisar con asesoría jurídica», visible dentro del certificado y por tanto presente al imprimir (R4.5).
9. **Seguridad y accesibilidad básicas de la página**: los datos se insertan con `textContent` (nunca `innerHTML`), un solo `h1`, encabezados en orden, error en texto con enlace de vuelta si el identificador no existe (R4.11).

## Formato del informe

Responde siempre en español, con esta estructura:

```
# Informe de revisión del art. 24 (Ley 49/2002)

Ficheros revisados: ...

| Nº | Punto | Resultado | Ubicación | Observación |
|----|-------|-----------|-----------|-------------|
| 1 | Entidad donataria | Cumple / No cumple | fichero:línea | ... |

## Fallos detectados
- Punto N: qué falta y cómo corregirlo.

## Conclusión
Cumple todos los puntos / Hay N puntos que no cumplen.
```

Reglas:

- Cada fila lleva `fichero:línea` (o rango). Si algo no existe, indica dónde debería estar.
- No modifiques ningún fichero salvo que el usuario lo pida. Si lo pide, corrige solo los fallos del informe y vuelve a revisar.
- Todos los datos de ejemplo son ficticios. No introduzcas datos reales.
- Recuerda en la conclusión que el texto del certificado es orientativo y debe revisarlo una asesoría jurídica.
