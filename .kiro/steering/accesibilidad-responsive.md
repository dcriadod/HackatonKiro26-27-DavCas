---
inclusion: always
---

# Accesibilidad y diseño responsive

Estos requisitos son **obligatorios en todas las pantallas** de la aplicación. No son mejoras opcionales: cada plantilla HTML entregada debe cumplirlos desde el primer commit.

---

## WCAG 2.1 nivel AA — requisitos mínimos

### Idioma y estructura del documento

- El elemento `<html>` siempre lleva `lang="es"`.
- Cada página tiene **exactamente un `<h1>`** que describe su contenido principal.
- Los encabezados siguen una jerarquía lógica sin saltar niveles (`h1 → h2 → h3`…).

### Navegación con teclado

- Todos los elementos interactivos (enlaces, botones, campos, selectores) son accesibles y operables únicamente con teclado.
- El orden de tabulación sigue el orden visual de la página.
- Nunca se elimina el indicador de foco con `outline: none` sin ofrecer un reemplazo visible. El foco visible debe ser claro y de alto contraste.

### Skip link

- La primera acción de teclado en cada página lleva al usuario a un enlace «Saltar al contenido principal» (`<a href="#contenido-principal" class="skip-link">`).
- El `<main id="contenido-principal">` es el destino del skip link.
- El skip link puede estar oculto visualmente hasta que recibe el foco (`.skip-link:not(:focus) { position: absolute; left: -9999px; }`).

### Landmarks semánticos

Cada página usa los siguientes landmarks HTML5:

```html
<header>   <!-- cabecera del sitio con el nombre de la aplicación -->
<nav>      <!-- menú de navegación principal -->
<main>     <!-- contenido único de la página -->
<footer>   <!-- pie con enlaces legales -->
```

Los formularios complejos pueden envolverse en `<section>` o `<article>` con su propio encabezado.

### Contraste de color

- Texto normal sobre fondo: ratio mínimo **4,5:1**.
- Texto grande (≥ 18 pt o ≥ 14 pt en negrita): ratio mínimo **3:1**.
- Componentes de interfaz y estados de foco: ratio mínimo **3:1** sobre el fondo adyacente.
- Verificar con una herramienta de contraste antes de cada entrega.

### Formularios

- Cada campo `<input>`, `<select>` y `<textarea>` tiene un `<label>` asociado mediante `for`/`id` o envolviendo el campo.
- Los campos obligatorios se indican con `aria-required="true"` y una marca visual con texto alternativo (p. ej. `<span aria-hidden="true">*</span><span class="sr-only"> (obligatorio)</span>`).
- Los mensajes de error se vinculan al campo mediante `aria-describedby` apuntando al `id` del mensaje de error. Ejemplo:

  ```html
  <input id="nif" aria-describedby="nif-error" aria-invalid="true">
  <span id="nif-error" class="error" role="alert">El NIF introducido no es válido.</span>
  ```

- Los grupos de campos relacionados (p. ej. dirección) usan `<fieldset>` y `<legend>`.

### Imágenes

- Toda imagen decorativa lleva `alt=""`.
- Toda imagen informativa lleva un `alt` descriptivo en español.
- El logotipo de la entidad como imagen lleva `alt="Logotipo de [nombre de la entidad]"`.

---

## Diseño responsive

### Anchura mínima y scroll horizontal

- La interfaz es funcional y legible desde **320 px de ancho** sin producir scroll horizontal.
- Usar `max-width` con `margin: auto` en el contenedor principal y unidades relativas (`%`, `em`, `rem`, `vw`).

### Botones y zonas táctiles

- Todos los botones, enlaces de navegación y elementos interactivos tienen un área de toque mínima de **44 × 44 px** (CSS: `min-height: 44px; min-width: 44px; padding` suficiente).

### Tablas

- Las tablas de datos (listados de donantes, donaciones, certificados) se envuelven en un contenedor con `overflow-x: auto` para permitir el desplazamiento horizontal en pantallas pequeñas.
- Cuando el espacio lo permite, considerar una **vista apilada en móvil**: ocultar las columnas menos importantes y mostrar los datos como pares clave-valor apilados.
- Las tablas siempre tienen `<caption>` y los encabezados de columna usan `<th scope="col">`.

---

## Extras de accesibilidad

### Movimiento reducido

Envolver todas las animaciones y transiciones CSS en una media query:

```css
@media (prefers-reduced-motion: no-preference) {
  /* animaciones y transiciones aquí */
}
```

Fuera de esa media query, no hay movimiento.

### Modo de alto contraste

Detectar el modo de alto contraste del sistema operativo con `@media (forced-colors: active)` y asegurarse de que los elementos personalizados (bordes, iconos SVG, indicadores de foco) siguen siendo visibles.

### Texto ajustable y zoom

- No usar unidades absolutas (`px`) para tamaños de fuente; usar `rem` o `em`.
- Verificar que al hacer zoom al **200 %** en el navegador el contenido es legible y no se solapa ni se desborda.
- El tamaño de fuente base del cuerpo del texto debe ser al menos equivalente a 16 px (`1rem`).

---

## Clase de utilidad para contenido solo para lectores de pantalla

Incluir en `estilos.css`:

```css
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
```
