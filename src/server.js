// Servidor HTTP del sistema Pet Paradise (sin dependencias externas).
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { openDb } = require('./db');
const auth = require('./auth');
const logger = require('./logger');
const productos = require('./routes/productos');
const clientes = require('./routes/clientes');
const ventas = require('./routes/ventas');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };

function createServer(db) {
  return http.createServer(async (req, res) => {
    const started = Date.now();
    const url = new URL(req.url, 'http://localhost');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    try {
      const status = await route(db, req, res, url);
      logger.request(req.method, url.pathname, status, Date.now() - started);
    } catch (e) {
      logger.log('ERROR', `${req.method} ${url.pathname}: ${e.message}`);
      if (!res.headersSent) sendJson(res, 500, { error: 'Error interno del servidor.' });
    }
  });
}

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(body);
  return status;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => { data += chunk; if (data.length > 1e6) req.destroy(); });
    req.on('end', () => {
      if (!data) return resolve({});
      try { resolve(JSON.parse(data)); } catch { reject(new Error('JSON inválido')); }
    });
    req.on('error', reject);
  });
}

function sessionFrom(req) {
  const cookie = req.headers.cookie || '';
  const match = cookie.match(/sesion=([a-f0-9]+)/);
  return match ? auth.getSession(match[1]) : null;
}

async function route(db, req, res, url) {
  const p = url.pathname;

  // --- Archivos estáticos (interfaz) ---
  if (req.method === 'GET' && !p.startsWith('/api/')) {
    const file = p === '/' ? 'index.html' : p.slice(1);
    const full = path.join(PUBLIC_DIR, path.basename(file));
    if (fs.existsSync(full)) {
      res.writeHead(200, { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream' });
      res.end(fs.readFileSync(full));
      return 200;
    }
    return sendJson(res, 404, { error: 'No encontrado.' });
  }

  // --- Salud / monitoreo (público) ---
  if (p === '/api/health') {
    return sendJson(res, 200, { estado: 'ok', desde: logger.metrics.inicio });
  }

  // --- Autenticación ---
  if (p === '/api/login' && req.method === 'POST') {
    const { usuario, password } = await readBody(req);
    const user = db.prepare('SELECT * FROM usuarios WHERE usuario = ?').get(usuario || '');
    if (!user || !auth.verifyPassword(password || '', user.password_hash)) {
      logger.log('WARN', `Intento de acceso fallido para "${usuario}"`);
      return sendJson(res, 401, { error: 'Usuario o contraseña incorrectos.' });
    }
    const token = auth.createSession(user.usuario, user.rol);
    res.setHeader('Set-Cookie', `sesion=${token}; HttpOnly; Path=/; SameSite=Strict; Max-Age=28800`);
    logger.log('INFO', `Acceso concedido a "${user.usuario}"`);
    return sendJson(res, 200, { usuario: user.usuario, rol: user.rol });
  }

  // Todo lo demás requiere sesión (control de accesos).
  const session = sessionFrom(req);
  if (!session) return sendJson(res, 401, { error: 'Sesión requerida.' });

  if (p === '/api/logout' && req.method === 'POST') {
    const match = (req.headers.cookie || '').match(/sesion=([a-f0-9]+)/);
    if (match) auth.destroySession(match[1]);
    res.setHeader('Set-Cookie', 'sesion=; HttpOnly; Path=/; Max-Age=0');
    return sendJson(res, 200, { ok: true });
  }
  if (p === '/api/yo') return sendJson(res, 200, session);

  // --- Panel principal: indicadores ---
  if (p === '/api/resumen') {
    const q = sql => db.prepare(sql).get().c;
    return sendJson(res, 200, {
      productos: q('SELECT COUNT(*) AS c FROM productos'),
      clientes: q('SELECT COUNT(*) AS c FROM clientes'),
      mascotas: q('SELECT COUNT(*) AS c FROM mascotas'),
      ventas: q('SELECT COUNT(*) AS c FROM ventas'),
      ingresos: db.prepare('SELECT COALESCE(SUM(total),0) AS c FROM ventas').get().c,
      stockBajo: db.prepare('SELECT nombre, stock FROM productos WHERE stock <= 5 ORDER BY stock').all(),
    });
  }

  // --- Monitoreo ---
  if (p === '/api/monitoreo') {
    return sendJson(res, 200, {
      estado: 'ok',
      desde: logger.metrics.inicio,
      peticiones: logger.metrics.peticiones,
      errores: logger.metrics.errores,
      eventosRecientes: logger.recent.slice(-20),
    });
  }

  // --- Módulo 1: Inventario ---
  if (p === '/api/productos' && req.method === 'GET') return sendJson(res, 200, productos.listar(db));
  if (p === '/api/productos' && req.method === 'POST') {
    const r = productos.crear(db, await readBody(req));
    return sendJson(res, r.error ? 400 : 201, r);
  }
  let m = p.match(/^\/api\/productos\/(\d+)$/);
  if (m && req.method === 'PUT') {
    const r = productos.actualizar(db, Number(m[1]), await readBody(req));
    return sendJson(res, r.error ? (r.status || 400) : 200, r);
  }
  if (m && req.method === 'DELETE') {
    const r = productos.eliminar(db, Number(m[1]));
    return sendJson(res, r.error ? (r.status || 400) : 200, r);
  }

  // --- Módulo 2: Clientes y mascotas ---
  if (p === '/api/clientes' && req.method === 'GET') return sendJson(res, 200, clientes.listar(db));
  if (p === '/api/clientes' && req.method === 'POST') {
    const r = clientes.crear(db, await readBody(req));
    return sendJson(res, r.error ? 400 : 201, r);
  }
  m = p.match(/^\/api\/clientes\/(\d+)\/mascotas$/);
  if (m && req.method === 'POST') {
    const r = clientes.crearMascota(db, Number(m[1]), await readBody(req));
    return sendJson(res, r.error ? (r.status || 400) : 201, r);
  }
  m = p.match(/^\/api\/clientes\/(\d+)$/);
  if (m && req.method === 'DELETE') {
    const r = clientes.eliminar(db, Number(m[1]));
    return sendJson(res, r.error ? (r.status || 400) : 200, r);
  }

  // --- Módulo 3: Ventas ---
  if (p === '/api/ventas' && req.method === 'GET') return sendJson(res, 200, ventas.listar(db));
  if (p === '/api/ventas' && req.method === 'POST') {
    const r = ventas.crear(db, await readBody(req));
    return sendJson(res, r.error ? (r.status || 400) : 201, r);
  }

  return sendJson(res, 404, { error: 'Ruta no encontrada.' });
}

if (require.main === module) {
  const dataDir = path.join(__dirname, '..', 'data');
  logger.init(dataDir);
  const db = openDb(path.join(dataDir, 'pet-paradise.db'));
  const port = process.env.PORT || 3000;
  createServer(db).listen(port, () => {
    logger.log('INFO', `Servidor iniciado en http://localhost:${port}`);
    console.log(`Pet Paradise en http://localhost:${port}`);
  });
}

module.exports = { createServer };
