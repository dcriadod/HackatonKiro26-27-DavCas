---
inclusion: always
---
# Accesibilidad y diseño responsive

Requisitos mínimos obligatorios en todas las páginas (WCAG 2.1 AA).

## Accesibilidad
- `<html lang="es">`.
- Un solo `<h1>` por página y encabezados en orden (`h1 → h2 → h3`), sin saltar niveles.
- Todo es utilizable con teclado, con el orden de tabulación igual al visual.
- Foco visible y claro en todos los elementos interactivos. No usar `outline: none` sin un sustituto visible.
- Enlace «Saltar al contenido» como primer elemento enfocable, que apunta a `<main id="contenido-principal">`.
- Landmarks: `header`, `nav`, `main`, `footer`.
- Contraste mínimo de 4,5:1 para texto normal y 3:1 para texto grande y componentes de interfaz.
- Cada campo de formulario tiene su `<label>` asociado.
- Los errores de formulario se muestran como texto y se vinculan al campo con `aria-describedby` (con `aria-invalid="true"`). No se comunican solo con color.
- Toda imagen lleva `alt`: descriptivo si informa, `alt=""` si es decorativa.
- Las animaciones y transiciones van dentro de `@media (prefers-reduced-motion: no-preference)`.
- Tamaños de fuente en `rem`, con base de al menos 1rem.

## Responsive
- Funcional desde 320 px de ancho, sin scroll horizontal en la página.
- Diseño mobile-first con unidades relativas y contenedor con `max-width`.
- Botones y enlaces de acción con un área mínima de 44×44 px.
- Las tablas van dentro de un contenedor con `overflow-x: auto` (scroll interno), con `<caption>` y `<th scope="col">`.

## Utilidad CSS
```css
.sr-only {
  position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
  overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0;
}
```
