---
inclusion: always
---
# Protección de datos

Marco: RGPD (Reglamento UE 2016/679), LOPDGDD (Ley Orgánica 3/2018) y LSSI (Ley 34/2002).

## Pie de página
- Todas las páginas incluyen en el `<footer>` enlaces a **Aviso legal** y **Política de privacidad**.
- Ambos textos son orientativos y lo indican de forma visible: «Texto orientativo, revisar con asesoría jurídica».

## Formularios con datos personales
- Antes del botón de envío muestran la información básica (primera capa): responsable, finalidad, legitimación, derechos y enlace a la política de privacidad.
- Incluyen una casilla de consentimiento **sin marcar por defecto**, obligatoria para enviar, con su `<label>` y enlace a la política de privacidad.
- El envío se bloquea si la casilla no está marcada, con mensaje de error accesible.

## Minimización
- Solo se piden los datos necesarios para registrar la donación y emitir el certificado: nombre o razón social, NIF, domicilio si es necesario para el certificado, importe y fecha.
- No se añaden campos sin una finalidad justificada.

## Datos de prueba
- Todos los NIF y datos personales son ficticios. Nunca se usan datos reales, ni en `data/donaciones.json`, ni en ejemplos, ni en capturas.
- Usar NIF con formato válido pero inventados, e indicar en la documentación que son ficticios.
