# Plan de implementación: Núcleo de Huella Solidaria

Tareas ordenadas para 3 horas. Cada tarea indica los requisitos que cubre (`requirements.md`) y las secciones de `design.md` que aplica. Las tareas marcadas con (opcional) se hacen solo si el núcleo está terminado.

Presupuesto orientativo: preparación 20 min, dominio 45 min, páginas 65 min, certificado 15 min, calidad y entrega 35 min.

## Tareas

- [ ] 1. Preparar la base del proyecto
  - Crear la estructura de carpetas `src/paginas`, `src/modulos`, `src/ui`, `src/estilos`, `data`, `images`, `docs` y `pruebas`.
  - Actualizar `requirements.md`: añadir el domicilio de la entidad a R1.
  - Crear `src/estilos/base.css` con variables de paleta, tipografía en `rem`, `:focus-visible`, `.sr-only`, `.skip-link`, layout mobile-first y `prefers-reduced-motion`.
  - Crear una plantilla HTML de referencia con `lang="es"`, enlace «Saltar al contenido», `header` con `nav`, `main id="contenido-principal"` y `footer` con enlaces legales y nota de texto orientativo, escritos directamente en el HTML.
  - Requisitos: R6.5, R6.6, R7.1, R7.2, R7.3, R7.6, R7.7. Diseño: secciones 2, 5, 6 y 7.

- [ ] 2. Crear los módulos base del dominio
  - [ ] 2.1 `src/modulos/almacenamiento.js`: lectura y escritura de la clave `huellaSolidaria.v1`, carga inicial desde `data/donaciones.json` con `new URL(..., import.meta.url)`, generación de identificadores, aviso si `localStorage` no está disponible o los datos están corruptos.
    - Requisitos: R3.10, R3.11, R7.9, R7.10.
  - [ ] 2.2 `src/modulos/formato.js`: importe en euros (`1.250,50 €`) y fecha en español.
    - Requisitos: R3.9.
  - [ ] 2.3 `data/donaciones.json`: 3 a 5 donantes y unas 8 donaciones ficticias, con NIF inventados con letra de control válida y la entidad ficticia con domicilio.
    - Requisitos: R3.10, R7.8.

- [ ] 3. Validación de NIF, NIE y CIF
  - Crear `src/modulos/validacion-nif.js` con `validarDocumento(texto)`: formato, letra de control módulo 23 para NIF y NIE, dígito de control para CIF; admitir minúsculas y espacios.
  - Escribir pruebas con casos válidos e inválidos en `pruebas/`.
  - Requisitos: R1.4, R2.6, R2.7. Diseño: secciones 4 y 9.

- [ ] 4. Ficha de la entidad
  - Crear `src/modulos/entidad.js` (leer, validar, guardar y comprobar si puede emitir certificados) y la página `src/paginas/entidad.html` con su módulo.
  - Campos: denominación, NIF (CIF válido), domicilio y casilla de acogida a la Ley 49/2002.
  - Requisitos: R1.1 a R1.6.

- [ ] 5. Utilidades de interfaz accesibles
  - [ ] 5.1 `src/ui/errores.js`: mostrar errores en texto, `aria-describedby`, `aria-invalid`, conservar valores y llevar el foco al primer campo con error.
    - Requisitos: R2.10, R7.5.
  - [ ] 5.2 `src/ui/tablas.js`: tabla con `<caption>`, `<th scope="col">`, contenedor con scroll interno y mensaje de tabla vacía.
    - Requisitos: R5.3, R5.5, R5.6.
  - [ ] 5.3 `src/ui/pagina-comun.js`: solo marca el enlace activo con `aria-current="page"`.
    - Requisitos: R6.6.
  - [ ] 5.4 `src/estilos/componentes.css`: formularios, botones de al menos 44×44 px, tablas y mensajes.
    - Requisitos: R7.4, R7.6.

- [ ] 6. Alta de donantes
  - Crear `src/modulos/donantes.js` con `validarDonante`, creación, detección de NIF duplicado y `enmascararNif`.
  - Crear `src/paginas/donante-alta.html` con información básica de protección de datos y casilla de consentimiento sin marcar. Guardar fecha y hora del consentimiento y versión de la política.
  - Requisitos: R2.1 a R2.11, R5.1.

- [ ] 7. Registro de donaciones
  - Crear `src/modulos/donaciones.js` con `validarDonacion`, creación y orden por fecha descendente.
  - Crear `src/paginas/donacion-alta.html` con selector de donante, fecha, importe y forma de pago; mensaje con enlace al alta si no hay donantes.
  - Requisitos: R3.1 a R3.9, R5.4.

- [ ] 8. Listados de donantes y donaciones
  - Crear `donantes.html` y `donaciones.html` con tablas y NIF parcialmente oculto (nunca completo).
  - En el listado de donaciones, añadir la acción «Ver certificado».
  - Requisitos: R5.1 a R5.7.

- [ ] 9. Certificado imprimible
  - Crear `src/modulos/certificado.js` con `construirCertificado`: entidad, donante con NIF completo, importe, fecha, forma de pago, fecha de emisión, mención de entidad beneficiaria del mecenazgo (Ley 49/2002), carácter irrevocable y aviso de texto orientativo. Devolver los datos que faltan si no se puede emitir.
  - Crear `src/paginas/certificado.html` (parámetro `?id=`), botón «Imprimir certificado» y mensaje de error si el identificador no existe.
  - Crear `src/estilos/impresion.css` con `@media print`: ocultar cabecera, navegación, pie y botones, fondo blanco, texto negro, `@page` A4 y `break-inside: avoid`.
  - Requisitos: R4.1 a R4.11. Diseño: sección 6, «Certificado».

- [ ] 10. Páginas de presentación, panel y legales
  - Crear `index.html` (presentación de la ONG, sin pasarela de pago), `panel.html`, `aviso-legal.html` y `politica-privacidad.html`, con aviso de texto orientativo y logotipo con `alt` en `images/`.
  - Requisitos: R6.1 a R6.7.

- [ ] 11. Comprobación de rutas y enlaces
  - Crear `pruebas/comprobar-enlaces.mjs`: lee los HTML, comprueba que cada `href` y `src` relativo existe y que cada página tiene los enlaces legales en el `<footer>`.
  - Ejecutar la comprobación manual de rutas del diseño (sección 2) con `python -m http.server 8000`.
  - Requisitos: R6.5, R6.7. Diseño: secciones 2 y 9.

- [ ] 12. Hook de revisión al guardar en `src/`
  - Crear en `.kiro/hooks/` un hook con el evento «al guardar archivo» y patrón `src/**/*.html`.
  - La acción es un prompt para el agente que revise el fichero guardado y compruebe: `lang="es"` en `<html>`, un único `<h1>` y encabezados ordenados, `<label>` asociado a cada campo de formulario y `alt` en cada imagen. Debe informar en español de lo que falta, sin modificar el fichero salvo petición.
  - Probar el hook guardando una página con un fallo intencionado y comprobar que lo detecta.
  - Requisitos: R7.1, R7.4. Steering: `accesibilidad-responsive.md`.

- [ ] 13. Skill de revisión del artículo 24
  - Crear la skill (`.kiro/skills/revision-art24/SKILL.md`) que revisa un certificado de donación frente al art. 24 de la Ley 49/2002.
  - Debe contener una lista de comprobación: NIF e identificación de donante y entidad, mención de entidad beneficiaria del mecenazgo, fecha e importe, carácter irrevocable de la donación, versión imprimible y aviso de texto orientativo.
  - La salida es un informe en español con cada punto como cumple o no cumple, y la ubicación en el código.
  - Probarla sobre `certificado.html` y corregir los fallos que detecte.
  - Requisitos: R4.2 a R4.5. Steering: `certificado.md`.

- [ ] 14. Pruebas de dominio
  - Crear `pruebas/ejecutar.html` o un fichero ejecutable con `node --test` para los módulos de dominio.
  - Cubrir: NIF, NIE y CIF; donantes (campos obligatorios, consentimiento, duplicado, enmascarado); donaciones (importe, fecha, forma de pago); certificado (datos que faltan, entidad no acogida, completo); formato.
  - Cada caso indica el requisito que cubre.
  - Requisitos: R2, R3, R4, R5. Diseño: sección 9.

- [ ] 15. README con listas de comprobación
  - Crear `README.md` en la raíz con: descripción del prototipo, arranque con `python -m http.server 8000`, estructura de carpetas, aviso de datos ficticios y textos orientativos.
  - Incluir la lista de comprobación de accesibilidad: `lang="es"`, un `h1`, encabezados en orden, teclado y foco visible, enlace «Saltar al contenido», contraste 4,5:1, `label` en cada campo, errores en texto con `aria-describedby`, `alt` en imágenes y `prefers-reduced-motion`.
  - Incluir la lista de comprobación responsive: 320 px sin scroll horizontal, zoom al 200 %, botones de 44×44 px, tablas con scroll interno e impresión del certificado.
  - Requisitos: R7. Steering: `accesibilidad-responsive.md`.

- [ ] 16. Revisión final con las listas de comprobación
  - Pasar las listas del README sobre todas las páginas y anotar el resultado en `docs/pruebas.md`.
  - Ejecutar las pruebas de dominio, la comprobación de enlaces y la skill del art. 24.
  - Verificar el flujo completo: alta de donante, donación, certificado e impresión en vista previa.
  - Requisitos: todos.

- [ ] 17. Pitch en `docs/pitch.md`
  - Redactar en español: problema, solución, público, demostración paso a paso en 3 minutos, cómo se cumple la Ley 49/2002, accesibilidad, protección de datos, uso de Kiro (steering, spec, hook y skill), límites del prototipo y siguientes pasos.
  - Incluir el guion de demostración con el orden de pantallas.
  - Dejar para el final, con el producto ya probado.

- [ ] 18. (opcional) Mejora M1: exportar y eliminar donante
  - Añadir `exportarDonante` y `eliminarDonante` en `donantes.js`, botones «Exportar datos» y «Eliminar» en el listado y diálogo `<dialog>` de confirmación accesible.
  - Añadir los criterios de aceptación al `requirements.md` y pruebas de dominio.
  - Diseño: sección 6.1.

## Orden y dependencias

```
1 ─► 2 ─► 3 ─► 4
       └─► 5 ─► 6 ─► 7 ─► 8 ─► 9 ─► 10 ─► 11
1 ─► 12 (el hook puede crearse en cuanto existan páginas HTML)
9 ─► 13 (la skill necesita el certificado)
3, 6, 7, 9 ─► 14
11, 12, 13, 14 ─► 15 ─► 16 ─► 17 ─► 18
```

## Notas
- Si el tiempo se agota, el orden de recorte es: 18, partes de 14 no críticas, estadísticas del pitch. No se recorta 9, 12, 13 ni 15, porque son entregables evaluables.
- Los textos legales y del certificado son orientativos y están marcados como tales.
- Todos los datos son ficticios.
