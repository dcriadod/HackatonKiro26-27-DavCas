# Datos sintéticos de la demo

Todos los datos de la demo son **ficticios**. No hay personas, documentos, direcciones ni entidades reales.

## Qué contiene `data/donaciones.json`

- **Entidad**: «Huella Solidaria», con un CIF inventado y válido, domicilio ficticio en Zaragoza y acogida a la Ley 49/2002.
- **12 donantes** (`don-1` a `don-12`): 8 personas con NIF, 2 con NIE y 2 empresas con CIF. Cada uno tiene domicilio fiscal ficticio y consentimiento aceptado (fecha y hora ISO, política `v1.0`). No se guardan emails ni teléfonos.
- **45 donaciones** (`dna-1` a `dna-45`) entre el 1 de enero de 2025 y el 10 de diciembre de 2026, con importes de 10 a 500 € (máximo 2 decimales) y las cuatro formas de pago (transferencia, tarjeta, bizum y efectivo). Varios donantes repiten donación y `don-12` no tiene ninguna.

## Cómo se generaron

Con un script temporal determinista (generador congruencial con semilla fija), ya eliminado. Los números de documento se inventaron y las letras o dígitos de control se calcularon con el algoritmo de `src/modulos/validacion-nif.js`. Todos pasan `validarDocumento`. Los nombres combinan nombres y apellidos corrientes de forma arbitraria.

Aunque la validación es válida, un documento inventado podría coincidir por casualidad con uno real. Los datos no deben usarse fuera de la demo.

## Fecha límite

`sembrar` valida cada donación con `validarDonacion` contra la fecha actual y rechaza fechas futuras. Por eso la última donación es del 10 de diciembre de 2026, anterior a la fecha en que se generó la semilla. El rango pedido llegaba hasta el 31 de diciembre de 2026.

## Regenerar la base

```
node scripts/sembrar.mjs --reset
```

Borra donaciones, donantes y entidad de `data/huella.db` y vuelve a cargar la semilla en una transacción. Sin `--reset` el sembrado es idempotente y no duplica ni pisa registros existentes.

## Pruebas

`node --test pruebas/` incluye `pruebas/datos-sinteticos.test.mjs`, que comprueba la integridad de la semilla.
