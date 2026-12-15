# Prueba manual del hook de revisión al guardar

Hook: `.kiro/hooks/revisar-html-al-guardar.json` (evento «al guardar archivo», ficheros `src/**/*.html` e `index.html`).

El hook no se puede disparar desde la sesión de desarrollo, así que se revisó a mano `src/paginas/entidad.html` con los mismos criterios.

| Criterio | Resultado | Detalle |
|----------|-----------|---------|
| `lang="es"` en `<html>` | Cumple | Línea 2. |
| Un único `<h1>` y encabezados ordenados | Cumple | Un solo `<h1>` («Ficha de la entidad»). No hay otros encabezados, así que no hay saltos de nivel. |
| `<label>` asociado a cada campo | Cumple | `denominacion`, `nif`, `domicilio` y `acogidaLey49` tienen `<label for>` con el `id` correcto. |
| `alt` en cada imagen | Cumple | La página no contiene `<img>`. |

Conclusión: sin incumplimientos.

Pendiente: la comprobación en el IDE (guardar sin cambios y guardar con un `label` quitado a propósito) debe hacerse tras reiniciar la sesión, cuando el hook esté activo.
