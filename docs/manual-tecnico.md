# Manual técnico — Pet Paradise

## 1. Descripción general
Sistema web de gestión para una tienda de mascotas. Integra tres módulos
(inventario, clientes y mascotas, ventas) en una sola aplicación con
autenticación, base de datos integrada, monitoreo y pruebas automatizadas.

## 2. Arquitectura
- **Cliente:** HTML, CSS y JavaScript en `public/`; una sola página con
  navegación entre módulos que consume la API REST.
- **Servidor:** Node.js 24 sin dependencias externas (`src/server.js`).
  Enruta la API, sirve la interfaz y aplica encabezados de seguridad.
- **Módulos de la API:** `src/routes/productos.js` (inventario),
  `src/routes/clientes.js` (clientes y mascotas), `src/routes/ventas.js`
  (ventas con descuento de inventario en transacción).
- **Base de datos:** SQLite integrada (`node:sqlite`) en `data/pet-paradise.db`.
  Tablas: `usuarios`, `productos`, `clientes`, `mascotas`, `ventas`,
  `venta_detalle`, con llaves foráneas activas.
- **Autenticación:** contraseñas con scrypt y sal (`src/auth.js`), sesiones
  con token aleatorio en cookie `HttpOnly` de 8 horas.
- **Monitoreo:** `src/logger.js` registra cada petición y error en
  `data/app.log` y expone métricas en `/api/monitoreo`; `/api/health`
  reporta el estado del sistema.

## 3. Requisitos
- Node.js 22 o superior (recomendado 24). No requiere instalar dependencias.

## 4. Instalación y ejecución
```bash
git clone https://github.com/luissmga/pet-paradise-sistema.git
cd pet-paradise-sistema
npm start            # http://localhost:3000 (PORT para cambiar el puerto)
```
Al primer arranque se crea la base de datos con datos iniciales y el usuario
`admin` / `admin123`.

## 5. Pruebas e integración continua
```bash
npm test             # 14 pruebas unitarias y de integración
```
El pipeline `.github/workflows/ci.yml` ejecuta la suite en cada push y cada
Pull Request hacia `main` con GitHub Actions.

## 6. Respaldos
```bash
npm run backup       # copia la base de datos a backups/ con marca de tiempo
```

## 7. Seguridad y control
- Acceso a la API solo con sesión válida (401 sin sesión).
- Contraseñas nunca en claro; comparación en tiempo constante.
- Validación de entradas en los tres módulos (precios, stock, correos).
- Encabezados `X-Content-Type-Options`, `X-Frame-Options` y `Referrer-Policy`.
- Registro de accesos concedidos y fallidos en el log de eventos.
