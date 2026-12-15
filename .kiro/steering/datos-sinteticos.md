# Datos sintéticos para demo y tests

**Todos los datos incluidos en el repositorio son completamente ficticios.** No se usa ningún dato personal real, ningún NIF, NIE o CIF de persona o empresa existente.

---

## Regla general

> Si un dato podría corresponder a una persona o entidad real, no se usa. Se inventa.

Esto aplica a: nombres, apellidos, NIFs, direcciones, emails, números de teléfono, nombres de entidades, y cualquier otro dato identificativo.

---

## Entidad ficticia

La aplicación de demo está configurada con la siguiente entidad, que no existe:

| Campo | Valor |
|-------|-------|
| Denominación | Fundación Ayuda Inventada, de Utilidad Pública |
| NIF | G00000000 |
| Domicilio | Calle Ficticia, 1, 28000 Madrid |
| Email de contacto | contacto@ayuda-inventada.example |
| Inscripción en el registro | Registro de Fundaciones nº 0000 |

El dominio `.example` está reservado por la IANA para documentación y nunca corresponde a un sitio real.

---

## NIFs ficticios con formato válido

Los NIFs de donantes ficticios usan la serie `0000000xX` donde la letra de control es matemáticamente correcta según el algoritmo oficial, pero los números son claramente artificiales:

| NIF | Nombre ficticio asignado |
|-----|-------------------------|
| 00000000T | Ana Ejemplo Uno |
| 00000001R | Carlos Muestra Dos |
| 00000002W | Lucía Demo Tres |
| 00000003A | Marcos Prueba Cuatro |
| 00000004G | Elena Test Cinco |
| 00000005M | Javier Ficticio Seis |
| 00000006Y | Sofía Inventada Siete |
| 00000007F | Pablo Sintético Ocho |
| 00000008P | Nuria Ejemplo Nueve |
| 00000009D | Tomás Muestra Diez |

La letra de control de cada NIF es matemáticamente correcta (algoritmo módulo 23 sobre la cadena «TRWAGMYFPDXBNJZSQVHLCKE»), lo que permite probar la validación de formato sin usar NIFs reales.

---

## Donaciones ficticias de ejemplo

| Donante (NIF) | Importe (€) | Fecha | Ejercicio | Forma de pago |
|---------------|------------|-------|-----------|--------------|
| 00000000T | 150,00 | 2024-03-15 | 2024 | Transferencia bancaria |
| 00000001R | 500,00 | 2024-06-01 | 2024 | Transferencia bancaria |
| 00000002W | 75,00 | 2024-09-20 | 2024 | Tarjeta de crédito |
| 00000003A | 1.000,00 | 2024-11-30 | 2024 | Transferencia bancaria |
| 00000004G | 200,00 | 2025-01-10 | 2025 | Domiciliación bancaria |
| 00000005M | 350,00 | 2025-02-14 | 2025 | Transferencia bancaria |

---

## Script de carga de datos sintéticos

El fichero `data/datos_sinteticos/cargar_demo.py` inserta estos datos en la base de datos de desarrollo. Nunca se ejecuta sobre la base de datos de producción.

El script incluye al inicio:

```python
"""
Script de carga de datos sintéticos para demo y desarrollo.

ADVERTENCIA: Todos los datos son ficticios. No ejecutar en producción.
"""
```

---

## Tests

Los tests en `tests/` usan exclusivamente datos de este fichero o valores generados en el propio test (p. ej. `nif="00000000T"`). Nunca se incluyen datos reales en los tests.
