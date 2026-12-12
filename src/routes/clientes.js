// Módulo 2: Clientes y sus mascotas (CRUD).
const { validarCliente, esTextoValido } = require('../validation');

function listar(db) {
  const clientes = db.prepare('SELECT * FROM clientes ORDER BY nombre').all();
  const mascotas = db.prepare('SELECT * FROM mascotas ORDER BY nombre').all();
  return clientes.map(c => ({ ...c, mascotas: mascotas.filter(m => m.cliente_id === c.id) }));
}
function crear(db, datos) {
  const errores = validarCliente(datos);
  if (errores.length) return { error: errores.join(' ') };
  const r = db.prepare('INSERT INTO clientes (nombre, telefono, correo) VALUES (?, ?, ?)')
    .run(datos.nombre.trim(), datos.telefono || null, datos.correo || null);
  return { cliente: db.prepare('SELECT * FROM clientes WHERE id = ?').get(r.lastInsertRowid) };
}
function eliminar(db, id) {
  const r = db.prepare('DELETE FROM clientes WHERE id = ?').run(id);
  if (!r.changes) return { error: 'Cliente no encontrado.', status: 404 };
  return { ok: true };
}
function crearMascota(db, clienteId, datos) {
  if (!esTextoValido(datos.nombre) || !esTextoValido(datos.especie)) {
    return { error: 'El nombre y la especie de la mascota son obligatorios.' };
  }
  const cliente = db.prepare('SELECT id FROM clientes WHERE id = ?').get(clienteId);
  if (!cliente) return { error: 'Cliente no encontrado.', status: 404 };
  const r = db.prepare('INSERT INTO mascotas (cliente_id, nombre, especie, raza, edad) VALUES (?, ?, ?, ?, ?)')
    .run(clienteId, datos.nombre.trim(), datos.especie.trim(), datos.raza || null, datos.edad ?? null);
  return { mascota: db.prepare('SELECT * FROM mascotas WHERE id = ?').get(r.lastInsertRowid) };
}
module.exports = { listar, crear, eliminar, crearMascota };
