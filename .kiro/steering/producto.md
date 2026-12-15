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
- Frontend: HTML, CSS y JavaScript puros (ES modules). Sin librerías, frameworks ni dependencias externas en el navegador.
- Backend mínimo: Node.js con el módulo integrado `node:sqlite`. **Sin dependencias npm** (no hay `package.json` con dependencias ni `node_modules`).
- `server.js` sirve los ficheros estáticos y una API JSON. Escucha **solo en `127.0.0.1`**, nunca en `0.0.0.0`.
- El 100 % de los datos (entidad, donantes y donaciones) vive en SQLite, en `data/huella.db`. Ese fichero está en `.gitignore`.
- `data/donaciones.json` se usa únicamente como **semilla** para poblar la base (script de sembrado). La aplicación no lo lee en funcionamiento normal.
- Todas las consultas SQL son **parametrizadas** (`?`). Nunca se construyen por concatenación ni interpolación de cadenas.
- El navegador no guarda datos de la aplicación (ni `localStorage` ni `sessionStorage` ni cookies de datos).
- Arranque: `node server.js` (el comando `python -m http.server` ya no sirve, porque no hay API).
- No se usan CDN, fuentes ni scripts remotos.

## Ejecución exclusivamente local
- La aplicación se ejecuta **solo en localhost**. El servidor escucha en `127.0.0.1` y se accede con `http://127.0.0.1:3000`.
- Sin servicios cloud ni recursos externos: ningún CDN, fuente remota ni petición a terceros, ni en el HTML, ni en el CSS, ni en el JavaScript.
- No se publica en GitHub Pages ni en servicios similares (Netlify, Vercel, etc.). Un alojamiento estático no tiene servidor ni base de datos, y los datos son personales aunque sean ficticios en la demo.

## Estructura del proyecto
```
server.js servidor Node (estáticos + API JSON, solo 127.0.0.1)
src/      código del frontend (HTML, CSS y JavaScript)
data/     huella.db (SQLite, no se versiona) y donaciones.json (solo semilla)
scripts/  sembrar.mjs (carga la semilla en la base)
images/   imágenes
docs/     documentación
```

## Reglas de código
- Código modular: un módulo por responsabilidad (almacenamiento, validación, render, certificado).
- En el frontend, solo `almacenamiento.js` habla con la API. El resto de módulos no llama a `fetch`.
- Funciones pequeñas con nombres claros en español o inglés coherente, y comentarios en español.
- Sin secrets, claves ni tokens en el código ni en los datos.
