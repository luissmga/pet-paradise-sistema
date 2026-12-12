// Módulo 3: Ventas. Registra la venta, su detalle y descuenta el inventario.
const { calcularTotal } = require('../validation');

function listar(db) {
  const ventas = db.prepare(`
    SELECT v.id, v.fecha, v.total, c.nombre AS cliente
    FROM ventas v LEFT JOIN clientes c ON c.id = v.cliente_id
    ORDER BY v.id DESC`).all();
  const detalle = db.prepare(`
    SELECT d.venta_id, d.cantidad, d.precio_unitario, p.nombre AS producto
    FROM venta_detalle d JOIN productos p ON p.id = d.producto_id`).all();
  return ventas.map(v => ({ ...v, detalle: detalle.filter(d => d.venta_id === v.id) }));
}

function crear(db, datos) {
  if (!Array.isArray(datos.detalle) || datos.detalle.length === 0) {
    return { error: 'La venta debe incluir al menos un producto.' };
  }
  // Validar existencia y stock antes de registrar nada.
  const lineas = [];
  for (const item of datos.detalle) {
    const p = db.prepare('SELECT * FROM productos WHERE id = ?').get(item.producto_id);
    if (!p) return { error: `Producto ${item.producto_id} no encontrado.`, status: 404 };
    if (!Number.isInteger(item.cantidad) || item.cantidad <= 0) {
      return { error: 'La cantidad debe ser un entero mayor a 0.' };
    }
    if (p.stock < item.cantidad) {
      return { error: `Stock insuficiente de "${p.nombre}": hay ${p.stock}.` };
    }
    lineas.push({ producto_id: p.id, cantidad: item.cantidad, precio_unitario: p.precio });
  }
  const total = calcularTotal(lineas);
  db.exec('BEGIN');
  try {
    const v = db.prepare('INSERT INTO ventas (cliente_id, total) VALUES (?, ?)')
      .run(datos.cliente_id ?? null, total);
    const insD = db.prepare('INSERT INTO venta_detalle (venta_id, producto_id, cantidad, precio_unitario) VALUES (?, ?, ?, ?)');
    const updS = db.prepare('UPDATE productos SET stock = stock - ? WHERE id = ?');
    for (const l of lineas) {
      insD.run(v.lastInsertRowid, l.producto_id, l.cantidad, l.precio_unitario);
      updS.run(l.cantidad, l.producto_id);
    }
    db.exec('COMMIT');
    return { venta: { id: Number(v.lastInsertRowid), total } };
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}
module.exports = { listar, crear };
