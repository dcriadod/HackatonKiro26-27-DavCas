---
inclusion: always
---

# Protección de datos personales

Este fichero establece los requisitos de cumplimiento normativo aplicables a toda la aplicación. Son **obligatorios**, no opcionales.

## Marco normativo

- **RGPD** — Reglamento (UE) 2016/679 del Parlamento Europeo y del Consejo.
- **LOPDGDD** — Ley Orgánica 3/2018, de 5 de diciembre, de Protección de Datos Personales y garantía de los derechos digitales.
- **LSSI** — Ley 34/2002, de 11 de julio, de servicios de la sociedad de la información y de comercio electrónico.

Los textos legales generados por la aplicación (aviso legal, política de privacidad, cláusula informativa) se marcan visiblemente como **«Texto orientativo — revisar con asesoría jurídica»**.

---

## Footer de todas las páginas

El `<footer>` de la plantilla base incluye siempre, en todas las páginas:

```html
<footer>
  <nav aria-label="Enlaces legales">
    <a href="{{ url_for('legal.aviso_legal') }}">Aviso legal</a>
    <a href="{{ url_for('legal.politica_privacidad') }}">Política de privacidad</a>
  </nav>
  <p class="aviso-orientativo">
    Los textos legales son orientativos. Consulte con asesoría jurídica especializada.
  </p>
</footer>
```

---

## Formularios con datos personales

### Información de primera capa (cláusula informativa)

Todos los formularios que recojan datos personales (alta de donante, edición de datos) incluyen, antes del botón de envío, un párrafo de información básica:

```html
<p class="clausula-informativa">
  <strong>Información básica sobre protección de datos:</strong>
  Responsable: [nombre de la entidad]. Finalidad: gestión de donaciones y emisión de certificados fiscales.
  Legitimación: consentimiento del interesado y cumplimiento de obligaciones legales (Ley 49/2002).
  Derechos: acceso, rectificación, supresión y portabilidad dirigiéndose a [email de contacto].
  Información adicional en nuestra <a href="{{ url_for('legal.politica_privacidad') }}">Política de privacidad</a>.
</p>
```

### Casilla de consentimiento

Los formularios que recojan datos personales incluyen una casilla de consentimiento **desmarcada por defecto**:

```html
<fieldset>
  <legend>Consentimiento</legend>
  <label>
    <input type="checkbox" name="consentimiento_rgpd" value="1" required>
    He leído y acepto la
    <a href="{{ url_for('legal.politica_privacidad') }}" target="_blank">
      Política de privacidad
    </a>
    <span aria-hidden="true">*</span><span class="sr-only"> (obligatorio)</span>
  </label>
</fieldset>
```

La casilla nunca se marca por defecto (`checked`). La validación del servidor rechaza el envío si no está marcada.

---

## Minimización de datos

Solo se recogen los datos estrictamente necesarios para la finalidad declarada:

| Dato | Justificación |
|------|--------------|
| Nombre o razón social | Identificación del donante en el certificado |
| NIF/NIE/CIF | Requisito legal art. 24 Ley 49/2002 |
| Domicilio | Requisito legal art. 24 Ley 49/2002 |
| Email | Comunicación del certificado (opcional) |
| Importe y fecha de la donación | Requisito legal y contable |
| Forma de pago | Requisito legal art. 24 Ley 49/2002 |

No se recogen datos que no figuren en esta tabla sin una justificación documentada.

---

## NIF enmascarado en listados

En las vistas de listado (tablas de donantes), el NIF se muestra enmascarado para reducir la exposición de datos:

- Formato: mostrar solo los últimos 3 caracteres precedidos de asteriscos. Ejemplo: `*****23T`.
- El NIF completo solo se muestra en la ficha individual del donante y en los certificados.
- La función de enmascarado se implementa como filtro Jinja2 o función de utilidad en Python.

```python
def enmascarar_nif(nif: str) -> str:
    """Devuelve el NIF con todos los caracteres ocultos salvo los tres últimos."""
    if len(nif) <= 3:
        return "*" * len(nif)
    return "*" * (len(nif) - 3) + nif[-3:]
```

---

## Derechos de los interesados (extras)

### Exportación de datos de un donante

La ficha de un donante incluye un botón «Exportar mis datos» que genera un archivo JSON o CSV con todos los datos personales y donaciones asociadas a ese donante. Esta función cubre el **derecho de portabilidad** (art. 20 RGPD).

### Borrado de datos de un donante

La ficha de un donante incluye un botón «Eliminar donante» protegido con confirmación (doble clic o modal de confirmación). El borrado elimina o anonimiza los datos personales del donante manteniendo los registros contables necesarios para las obligaciones legales. Esta función cubre el **derecho de supresión** (art. 17 RGPD).

> **Nota orientativa:** la anonimización de donaciones (conservando el importe y el ejercicio fiscal sin datos identificativos) puede ser suficiente para cumplir simultáneamente el derecho de supresión y las obligaciones contables. Consultar con asesoría jurídica.

### Registro de versión de política aceptada

Al guardar la casilla de consentimiento, se almacena en base de datos:

- La versión de la política de privacidad vigente en ese momento (cadena de texto, p. ej. `"v1.0 - 2025-01-01"`).
- La marca de tiempo del consentimiento.

Esto permite acreditar qué versión de la política aceptó cada donante.

---

## Página de Aviso legal

La ruta `/legal/aviso-legal` muestra como mínimo:

- Denominación, NIF y domicilio de la entidad responsable.
- Datos de contacto.
- Referencia a la Ley 49/2002 y al carácter no lucrativo de la entidad.
- Aviso de que los textos son orientativos.

## Página de Política de privacidad

La ruta `/legal/politica-privacidad` muestra como mínimo:

- Responsable del tratamiento.
- Finalidad y base legal.
- Destinatarios (si los hay).
- Derechos del interesado y cómo ejercerlos.
- Plazo de conservación de los datos.
- Aviso de que el texto es orientativo.
