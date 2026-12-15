# Producto: Gestión de Donaciones y Certificados IRPF para ONG

## Propósito

Aplicación web interna para que el personal administrativo de una ONG registre donaciones dinerarias, gestione el padrón de donantes y emita certificados de donación con validez para la deducción fiscal en el IRPF, conforme a la **Ley 49/2002, de 23 de diciembre, de régimen fiscal de las entidades sin fines lucrativos y de los incentivos fiscales al mecenazgo (art. 24)**.

El objetivo del hackathon es entregar un producto funcional en 3 horas: que el flujo completo «registrar donante → registrar donación → emitir certificado → descargar PDF» funcione de principio a fin.

---

## Usuarios

Único perfil: **personal administrativo de la ONG** (no es una aplicación pública ni de donantes).

Necesidades clave:
- Registrar y consultar donantes con sus datos fiscales.
- Registrar donaciones vinculadas a un donante y un ejercicio fiscal.
- Generar y descargar certificados en PDF listos para entregar al donante.
- Consultar el histórico de donaciones y certificados emitidos.

---

## Alcance

### Núcleo obligatorio (debe funcionar al finalizar el hackathon)

1. **Gestión de donantes** — alta, consulta y edición de donantes (nombre/razón social, NIF, dirección, email).
2. **Registro de donaciones** — importe, fecha, forma de pago, ejercicio fiscal, vinculación al donante.
3. **Generación de certificados** — plantilla conforme al art. 24 Ley 49/2002 con todos los campos legales requeridos; descarga en PDF.
4. **Listado e histórico** — tablas paginadas de donantes, donaciones y certificados con búsqueda básica.
5. **Datos de la entidad** — pantalla de configuración con los datos de la ONG (denominación, NIF, domicilio, número de inscripción en el registro).

### Mejoras (si queda tiempo)

- Filtros avanzados por ejercicio fiscal, estado del certificado o importe.
- Importación de donaciones desde CSV.
- Envío del certificado por email directamente desde la aplicación.
- Estadísticas básicas (total recaudado por ejercicio, número de donantes).

### Desafío (stretch goal)

- Autenticación con usuario y contraseña para el panel administrativo.
- Multi-entidad: soporte para varias ONG en la misma instalación.
- Firma digital del certificado PDF.

---

## Idioma

**Todo en español de España**, sin excepción:

- Toda la interfaz de usuario (etiquetas, mensajes, botones, cabeceras, pies de página).
- Todos los comentarios en el código fuente.
- Toda la documentación (README, docstrings, archivos en `docs/`).
- Los mensajes de error y validación mostrados al usuario.
- Los textos legales y de los certificados.

Usar terminología jurídica y fiscal española estándar (p. ej. «NIF», «IRPF», «ejercicio fiscal», «deducción», «certificado de donación»).
