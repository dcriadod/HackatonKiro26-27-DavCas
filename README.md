# Huella Solidaria

Prototipo web para que una ONG ficticia de protección animal con sede en Zaragoza registre donaciones en dinero y emita certificados imprimibles válidos para la deducción del IRPF (art. 24 de la Ley 49/2002).

Flujo principal: **registrar donante → registrar donación → emitir certificado → imprimir o guardar como PDF** desde el navegador.

Está hecho con HTML, CSS y JavaScript puros (módulos ES), sin librerías, sin backend y sin recursos remotos. Los datos se guardan en `localStorage` y, en la primera carga, se inicializan desde `data/donaciones.json`.

> **Aviso: datos ficticios y textos orientativos.**
> Todos los datos (entidad, donantes, NIF, importes) son inventados. Los NIF tienen formato válido pero no corresponden a personas reales. El aviso legal, la política de privacidad y el texto del certificado son orientativos y deben revisarse con asesoría jurídica antes de cualquier uso real.

## Arranque

Los módulos ES y la carga de `data/donaciones.json` no funcionan abriendo los ficheros con `file://`, así que hay que servir la carpeta por HTTP desde la raíz del proyecto:

```bash
python -m http.server 8000
```

Después, abrir <http://localhost:8000/>.

Si no hay Python instalado, se puede usar Node.js (npx descarga el paquete la primera vez, por lo que necesita conexión):

```bash
npx http-server -p 8000
```

La aplicación no necesita instalar dependencias.

## Estructura de carpetas

```
index.html          Página de inicio (presentación de la ONG)
src/
  paginas/          Panel, entidad, donantes, donaciones, certificado y páginas legales
  modulos/          Lógica de dominio: almacenamiento, validación de NIF, donantes,
                    donaciones, entidad, certificado y formato
  ui/               Utilidades de interfaz: errores accesibles, tablas, navegación
  estilos/          base.css, componentes.css e impresion.css
data/               donaciones.json (datos ficticios iniciales)
images/             Logotipos
docs/               Documentación (briefing, pitch y plantilla HTML de referencia)
pruebas/            Pruebas de dominio y comprobación de enlaces
.kiro/              Specs, steering, hook y skill de Kiro
```

## Pruebas

Requieren Node.js 18 o superior. Se ejecutan desde la raíz del proyecto:

```bash
# Pruebas de dominio (NIF/NIE/CIF, donantes, donaciones y certificado)
node --test pruebas/

# Comprobación de enlaces y rutas relativas, y de los enlaces legales en el pie
node pruebas/comprobar-enlaces.mjs
```

## Lista de comprobación de accesibilidad (WCAG 2.1 AA)

Revisar en cada página:

- [ ] `<html lang="es">`.
- [ ] Un solo `<h1>` y encabezados en orden (`h1 → h2 → h3`), sin saltar niveles.
- [ ] Todo se puede usar solo con teclado, con orden de tabulación igual al visual, y el foco es visible en todos los elementos interactivos.
- [ ] El enlace «Saltar al contenido» es el primer elemento enfocable y lleva a `<main id="contenido-principal">`.
- [ ] Contraste mínimo de 4,5:1 en texto normal y 3:1 en texto grande y componentes. El naranja no se usa como color de texto sobre crema.
- [ ] Cada campo de formulario tiene su `<label>` asociado.
- [ ] Los errores se muestran como texto y se vinculan al campo con `aria-describedby` y `aria-invalid="true"`. No se indican solo con color.
- [ ] Toda imagen tiene `alt`: descriptivo si informa, `alt=""` si es decorativa.
- [ ] Las animaciones y transiciones solo se aplican con `prefers-reduced-motion: no-preference`.

## Lista de comprobación responsive

- [ ] A 320 px de ancho la página es usable y no tiene scroll horizontal.
- [ ] Con zoom al 200 % el contenido sigue legible y utilizable, sin pérdida de información.
- [ ] Botones y enlaces de acción miden al menos 44×44 px.
- [ ] Las tablas tienen `<caption>`, `<th scope="col">` y scroll horizontal interno, sin ensanchar la página.
- [ ] El certificado se imprime correctamente con «Imprimir certificado» (vista previa de impresión): sin cabecera, navegación, pie ni botones, en blanco y negro, en una sola página A4.

## Protección de datos

- Los formularios con datos personales incluyen la información básica de protección de datos y una casilla de consentimiento sin marcar por defecto.
- Los listados muestran el NIF parcialmente oculto. El NIF completo solo aparece en el certificado.
- Solo se guardan los datos necesarios para registrar la donación y emitir el certificado.
- Derechos de portabilidad y supresión (mejora M1): en el listado de donantes, «Exportar datos» descarga un JSON local (con el NIF completo) y «Eliminar» borra al donante y todas sus donaciones tras una confirmación. Límite conocido: el borrado total elimina también los datos que respaldarían certificados ya emitidos. En una entidad real habría que valorar la anonimización y los plazos de conservación fiscal.
