---
inclusion: always
---
# Producto: Huella Solidaria

## Descripción
Prototipo web para que una ONG ficticia de protección animal con sede en Zaragoza registre donaciones en dinero y emita certificados válidos para la deducción del IRPF (art. 24 de la Ley 49/2002). Se desarrolla en un hackathon de 3 horas, por lo que se prioriza un flujo completo y funcional sobre funcionalidades extra.

Flujo principal: registrar donante → registrar donación → emitir certificado → imprimir o guardar como PDF.

## Idioma
Todo en español: interfaz, mensajes de error, comentarios del código y documentación.

## Paleta de colores
| Uso | Color |
|-----|-------|
| Principal | Verde oscuro |
| Fondo | Crema |
| Acento | Naranja suave |

- El naranja nunca se usa como color de texto sobre crema, porque no alcanza el contraste mínimo. Se reserva para fondos de botones, bordes, iconos o detalles decorativos, con texto oscuro encima.
- El texto sobre crema es verde oscuro o casi negro.
- Definir los colores como variables CSS (`:root`) y comprobar el contraste antes de usarlos.

## Stack
- HTML, CSS y JavaScript puros (ES modules). Sin librerías, frameworks ni dependencias externas, y sin backend.
- Los datos se guardan en `localStorage`. En la primera carga se inicializan desde `data/donaciones.json`.
- No se usan CDN, fuentes ni scripts remotos.

## Estructura del proyecto
```
src/      código (HTML, CSS y JavaScript)
data/     datos (donaciones.json)
images/   imágenes
docs/     documentación
```

## Reglas de código
- Código modular: un módulo por responsabilidad (almacenamiento, validación, render, certificado).
- Funciones pequeñas con nombres claros en español o inglés coherente, y comentarios en español.
- Sin secrets, claves ni tokens en el código ni en los datos.
