// Pruebas de integración: servidor real + base de datos en memoria.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { openDb } = require('../src/db');
const { createServer } = require('../src/server');

let server, base, cookie;

before(async () => {
  server = createServer(openDb(':memory:'));
  await new Promise(r => server.listen(0, r));
  base = `http://localhost:${server.address().port}`;
});
after(() => server.close());

async function req(path, options = {}) {
  const res = await fetch(base + path, {
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    ...options,
  });
  return { status: res.status, headers: res.headers, body: await res.json().catch(() => ({})) };
}

test('sin sesión, la API responde 401 (control de accesos)', async () => {
  const r = await req('/api/productos');
  assert.strictEqual(r.status, 401);
});
test('login con credenciales incorrectas responde 401', async () => {
  const r = await req('/api/login', { method: 'POST', body: JSON.stringify({ usuario: 'admin', password: 'mal' }) });
  assert.strictEqual(r.status, 401);
});
test('login correcto crea la sesión', async () => {
  const r = await req('/api/login', { method: 'POST', body: JSON.stringify({ usuario: 'admin', password: 'admin123' }) });
  assert.strictEqual(r.status, 200);
  cookie = r.headers.get('set-cookie').split(';')[0];
  assert.ok(cookie.startsWith('sesion='));
});
test('módulo inventario: crear y listar productos', async () => {
  const creado = await req('/api/productos', { method: 'POST', body: JSON.stringify({
    nombre: 'Pecera 20 L', categoria: 'Accesorios', precio: 899, stock: 4 }) });
  assert.strictEqual(creado.status, 201);
  const lista = await req('/api/productos');
  assert.ok(lista.body.some(p => p.nombre === 'Pecera 20 L'));
});
test('módulo clientes: crear cliente y registrar su mascota', async () => {
  const c = await req('/api/clientes', { method: 'POST', body: JSON.stringify({ nombre: 'Ana Ruiz' }) });
  assert.strictEqual(c.status, 201);
  const m = await req(`/api/clientes/${c.body.cliente.id}/mascotas`, { method: 'POST',
    body: JSON.stringify({ nombre: 'Nemo', especie: 'Pez', raza: 'Payaso', edad: 1 }) });
  assert.strictEqual(m.status, 201);
  const lista = await req('/api/clientes');
  const ana = lista.body.find(x => x.nombre === 'Ana Ruiz');
  assert.strictEqual(ana.mascotas[0].nombre, 'Nemo');
});
test('módulo ventas: registrar una venta descuenta el inventario', async () => {
  const productos = (await req('/api/productos')).body;
  const juguete = productos.find(p => p.nombre.includes('Juguete'));
  const venta = await req('/api/ventas', { method: 'POST', body: JSON.stringify({
    detalle: [{ producto_id: juguete.id, cantidad: 2 }] }) });
  assert.strictEqual(venta.status, 201);
  assert.strictEqual(venta.body.venta.total, 198);
  const despues = (await req('/api/productos')).body.find(p => p.id === juguete.id);
  assert.strictEqual(despues.stock, juguete.stock - 2);
});
test('módulo ventas: rechaza vender más de lo que hay en stock', async () => {
  const productos = (await req('/api/productos')).body;
  const p = productos[0];
  const venta = await req('/api/ventas', { method: 'POST', body: JSON.stringify({
    detalle: [{ producto_id: p.id, cantidad: p.stock + 100 }] }) });
  assert.strictEqual(venta.status, 400);
  assert.match(venta.body.error, /Stock insuficiente/);
});
test('monitoreo reporta estado y métricas', async () => {
  const r = await req('/api/monitoreo');
  assert.strictEqual(r.body.estado, 'ok');
  assert.ok(r.body.peticiones > 0);
});
