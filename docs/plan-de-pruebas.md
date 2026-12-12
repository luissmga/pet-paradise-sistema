# Plan y evidencias de pruebas — Pet Paradise

## Alcance
Se prueban los tres módulos (inventario, clientes y mascotas, ventas), la
autenticación y el monitoreo, en dos niveles: unitario y de integración.

## Casos de prueba

### Unitarias (`tests/unit.test.js`)
| # | Caso | Resultado esperado |
|---|------|--------------------|
| U1 | Producto correcto | Sin errores de validación |
| U2 | Precio negativo y stock no entero | 2 errores |
| U3 | Nombre y categoría vacíos | 2 errores |
| U4 | Correo inválido / válido | Error / sin errores |
| U5 | Total de venta 2×$99 + 1×$289.50 | $487.50 |
| U6 | Contraseña cifrada y verificación | No se guarda en claro; valida la correcta y rechaza otra |

### Integración (`tests/integration.test.js`)
| # | Caso | Resultado esperado |
|---|------|--------------------|
| I1 | API sin sesión | 401 (control de accesos) |
| I2 | Login incorrecto | 401 |
| I3 | Login correcto | 200 y cookie de sesión |
| I4 | Crear y listar productos | 201 y aparece en la lista |
| I5 | Crear cliente y su mascota | 201 y la mascota queda asociada |
| I6 | Registrar venta de 2 juguetes | Total $198 y stock descontado |
| I7 | Vender más que el stock | 400 "Stock insuficiente" |
| I8 | Monitoreo | Estado ok y métricas |

## Ejecución
`npm test` corre los 14 casos con el ejecutor integrado de Node.js.
El pipeline de GitHub Actions los ejecuta automáticamente en cada push y
Pull Request hacia `main`; la evidencia queda en la pestaña Actions del
repositorio.
