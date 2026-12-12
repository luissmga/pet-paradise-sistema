// Módulo 1: Inventario de productos (CRUD).
const { validarProducto } = require('../validation');

function listar(db) {
  return db.prepare('SELECT * FROM productos ORDER BY nombre').all();
}
function crear(db, datos) {
  const errores = validarProducto(datos);
  if (errores.length) return { error: errores.join(' ') };
  const r = db.prepare('INSERT INTO productos (nombre, categoria, precio, stock) VALUES (?, ?, ?, ?)')
    .run(datos.nombre.trim(), datos.categoria.trim(), datos.precio, datos.stock);
  return { producto: db.prepare('SELECT * FROM productos WHERE id = ?').get(r.lastInsertRowid) };
}
function actualizar(db, id, datos) {
  const errores = validarProducto(datos);
  if (errores.length) return { error: errores.join(' ') };
  const r = db.prepare('UPDATE productos SET nombre = ?, categoria = ?, precio = ?, stock = ? WHERE id = ?')
    .run(datos.nombre.trim(), datos.categoria.trim(), datos.precio, datos.stock, id);
  if (!r.changes) return { error: 'Producto no encontrado.', status: 404 };
  return { producto: db.prepare('SELECT * FROM productos WHERE id = ?').get(id) };
}
function eliminar(db, id) {
  const r = db.prepare('DELETE FROM productos WHERE id = ?').run(id);
  if (!r.changes) return { error: 'Producto no encontrado.', status: 404 };
  return { ok: true };
}
module.exports = { listar, crear, actualizar, eliminar };
