# Decisiones técnicas

## Stack

| Capa | Tecnología |
|------|-----------|
| Lenguaje | Python 3.12 |
| Framework web | Flask (última versión estable) |
| Plantillas | Jinja2 (incluido en Flask) |
| Base de datos | SQLite — acceso mediante `sqlite3` de la biblioteca estándar o SQLAlchemy según complejidad |
| PDF | WeasyPrint o ReportLab (a elegir según disponibilidad en el entorno) |
| CSS | Hoja propia en `src/app/static/css/` — **sin frameworks pesados** (sin Bootstrap, Tailwind, etc.) |
| JavaScript | Vanilla JS mínimo e imprescindible — sin bundler, sin build step |
| Tests | pytest |

No se introduce ningún paso de compilación o empaquetado de frontend. Los activos estáticos se sirven directamente con Flask.

---

## Estructura de directorios

```
proyecto/
├── src/
│   └── app/
│       ├── __init__.py          # factoría de la aplicación (create_app)
│       ├── extensions.py        # instancias compartidas (db, etc.)
│       ├── config.py            # clases de configuración por entorno
│       ├── blueprints/
│       │   ├── entidad/         # datos de la ONG
│       │   │   ├── __init__.py
│       │   │   ├── routes.py
│       │   │   └── forms.py
│       │   ├── donantes/        # padrón de donantes
│       │   │   ├── __init__.py
│       │   │   ├── routes.py
│       │   │   ├── models.py
│       │   │   └── forms.py
│       │   ├── donaciones/      # registro de donaciones
│       │   │   ├── __init__.py
│       │   │   ├── routes.py
│       │   │   ├── models.py
│       │   │   └── forms.py
│       │   ├── certificados/    # generación y descarga de PDFs
│       │   │   ├── __init__.py
│       │   │   ├── routes.py
│       │   │   ├── models.py
│       │   │   └── generador.py
│       │   └── legal/           # aviso legal y política de privacidad
│       │       ├── __init__.py
│       │       └── routes.py
│       ├── templates/
│       │   ├── base.html        # plantilla base con skip link, landmarks, footer legal
│       │   ├── entidad/
│       │   ├── donantes/
│       │   ├── donaciones/
│       │   ├── certificados/
│       │   └── legal/
│       └── static/
│           ├── css/
│           │   └── estilos.css
│           ├── js/
│           └── img/
├── data/
│   ├── donaciones.db            # base de datos SQLite (no versionar)
│   └── datos_sinteticos/        # scripts y ficheros para poblar la demo
├── docs/
│   ├── arquitectura.md
│   └── certificado-ley49-2002.md
├── tests/
│   ├── conftest.py
│   ├── test_donantes.py
│   ├── test_donaciones.py
│   └── test_certificados.py
├── .env.example
├── .gitignore
├── requirements.txt
├── run.py                       # punto de entrada de desarrollo
└── README.md
```

---

## Convenciones de código

- **Funciones pequeñas y con una sola responsabilidad.** Si una función supera ~30 líneas, se divide.
- **Type hints** en todas las funciones y métodos: parámetros y valor de retorno.
- **Docstrings en español** en módulos, clases y funciones públicas (formato Google style).
- **Comentarios en español** para explicar lógica no obvia.
- Nombres de variables, funciones y clases en **español** cuando describan conceptos del dominio (p. ej. `Donante`, `registrar_donacion`, `ejercicio_fiscal`). Nombres técnicos de Flask/Python en inglés cuando sea idiomático (`create_app`, `db`, `app`).
- Importaciones ordenadas: biblioteca estándar → terceros → módulos propios.
- Sin código muerto ni imports sin usar.

## Base de datos

- El fichero `donaciones.db` vive en `data/` y **no se versiona** (incluir en `.gitignore`).
- Las migraciones o la creación inicial del esquema se realizan con un comando `flask init-db` o mediante `db.create_all()` en el contexto de la aplicación.
- Todas las consultas usan **parámetros enlazados** (nunca interpolación de cadenas).

## Tests

- Los tests viven en `tests/` y usan **pytest**.
- Cada blueprint tiene al menos un fichero de tests.
- Se usa una base de datos SQLite en memoria (`:memory:`) para los tests, nunca la base de datos de datos reales o de demo.
- Los tests cubren como mínimo: creación de donante, registro de donación y generación de certificado.
