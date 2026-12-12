# Pet Paradise — Sistema de gestión

Sistema web de gestión para una tienda de mascotas, desarrollado para la materia
**Gestión del Proceso de Desarrollo de Software** (10° IDGS, UT de Oriental).
Integra tres módulos en una sola aplicación con autenticación, base de datos,
pruebas automatizadas, integración continua y monitoreo.

## Módulos

1. **Inventario de productos** — alta, consulta, edición y baja de productos
   con categoría, precio y existencias.
2. **Clientes y mascotas** — registro de clientes y de las mascotas de cada uno.
3. **Ventas** — registro de ventas con detalle; valida existencias y descuenta
   el inventario automáticamente.

Además incluye panel principal con indicadores, control de accesos por sesión,
registro de eventos y métricas de monitoreo, y respaldos de la base de datos.

## Tecnologías

- Node.js 24 (sin dependencias externas): servidor HTTP, `node:sqlite` como
  base de datos integrada y `node:test` para las pruebas.
- HTML, CSS y JavaScript en el cliente.
- GitHub Actions para integración continua.

## Cómo ejecutarlo

```bash
npm start        # http://localhost:3000
npm test         # pruebas unitarias y de integración
npm run backup   # respaldo de la base de datos en backups/
```

Usuario inicial: `admin` / `admin123` (cambiar en un entorno real).

## Estructura

```
src/
  server.js          Servidor HTTP y rutas de la API
  db.js              Base de datos SQLite: esquema y datos iniciales
  auth.js            Contraseñas (scrypt) y sesiones
  logger.js          Registro de eventos y métricas
  validation.js      Validaciones compartidas
  routes/
    productos.js     Módulo 1: inventario
    clientes.js      Módulo 2: clientes y mascotas
    ventas.js        Módulo 3: ventas
public/              Interfaz web (HTML, CSS, JS)
tests/               Pruebas unitarias y de integración
scripts/backup.js    Respaldo de la base de datos
.github/workflows/   Pipeline de integración continua
docs/                Manual técnico, manual de usuario y plan de pruebas
```

## Integración continua

Cada push y cada Pull Request hacia `main` ejecuta el pipeline de GitHub
Actions (`.github/workflows/ci.yml`), que instala Node.js 24 y corre la suite
completa de pruebas. La evidencia de ejecución queda en la pestaña **Actions**
del repositorio.
