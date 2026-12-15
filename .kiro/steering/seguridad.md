# Seguridad

Requisitos de seguridad mínimos que todo el código de la aplicación debe respetar.

---

## Secretos y configuración sensible

- **Ningún secreto se almacena en el repositorio**: ni contraseñas, ni claves de API, ni el `SECRET_KEY` de Flask, ni credenciales de ningún tipo.
- La configuración sensible se gestiona mediante **variables de entorno**, cargadas con `python-dotenv` en desarrollo.
- El repositorio incluye un fichero `.env.example` con todas las variables necesarias pero **sin valores reales**:

```dotenv
# Copia este fichero a .env y rellena los valores. Nunca versiones .env.
FLASK_ENV=development
SECRET_KEY=cambia-esto-por-una-cadena-aleatoria-larga
DATABASE_URL=sqlite:///data/donaciones.db
```

- `.env` está en `.gitignore`. `.env.example` sí se versiona.
- En producción, las variables se inyectan desde el entorno del sistema o del servidor, nunca desde un fichero `.env`.

---

## Consultas a la base de datos

- **Siempre se usan parámetros enlazados** (placeholders `?` con `sqlite3` o bindparams con SQLAlchemy). Nunca se construyen consultas por concatenación o formateo de cadenas.

Correcto:
```python
cursor.execute("SELECT * FROM donantes WHERE nif = ?", (nif,))
```

Incorrecto (nunca hacer esto):
```python
cursor.execute(f"SELECT * FROM donantes WHERE nif = '{nif}'")  # PROHIBIDO
```

---

## Escape de plantillas

- Jinja2 tiene el escape automático activado para todas las plantillas `.html`. **No desactivar** `autoescape`.
- No usar el filtro `| safe` salvo que el contenido haya sido generado íntegramente por la aplicación y se haya verificado que no contiene datos de usuario sin sanear.
- No usar `Markup()` sobre datos de usuario.

---

## Protección CSRF

- Todos los formularios que realizan cambios de estado (POST, PUT, DELETE) están protegidos con un token CSRF.
- Usar **Flask-WTF** (que integra WTForms + protección CSRF) o implementar la protección manualmente con `flask.session`.
- El token se incluye en el formulario como campo oculto:

```html
<input type="hidden" name="csrf_token" value="{{ csrf_token() }}">
```

- El servidor valida el token en cada petición que modifica datos y rechaza la petición si el token no coincide o está ausente.

---

## Validación en el servidor

- **Toda validación de datos se realiza en el servidor**, independientemente de cualquier validación en el cliente (HTML5 `required`, `pattern`, etc.).
- El cliente puede mejorar la experiencia de usuario con validación inmediata, pero nunca reemplaza la validación del servidor.
- Los campos validados incluyen como mínimo:
  - Formato de NIF/NIE/CIF (expresión regular).
  - Formato de email (expresión regular o librería dedicada).
  - Importe de donación (número positivo, máximo razonable).
  - Fecha (formato válido, no futura si aplica).
  - Campos obligatorios no vacíos.
- Los errores de validación se devuelven al formulario con mensajes claros asociados al campo correspondiente (ver `accesibilidad-responsive.md`).

---

## Cabeceras de seguridad HTTP

Configurar en Flask las siguientes cabeceras de respuesta:

```python
@app.after_request
def añadir_cabeceras_seguridad(response):
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response
```

---

## Principio de mínimo privilegio

- La base de datos SQLite usa permisos de fichero restrictivos (`chmod 600` en entornos Unix).
- La aplicación no ejecuta código dinámico (`eval`, `exec`) con datos de usuario.
- Las rutas administrativas no exponen información de depuración en producción (`FLASK_ENV=production` desactiva el modo debug).
