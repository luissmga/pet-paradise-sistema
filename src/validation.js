// Validaciones de entrada compartidas por los tres módulos.
function esTextoValido(v, min = 1, max = 120) {
  return typeof v === 'string' && v.trim().length >= min && v.trim().length <= max;
}
function esPrecioValido(v) {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0;
}
function esEnteroNoNegativo(v) {
  return Number.isInteger(v) && v >= 0;
}
function validarProducto(p) {
  const errores = [];
  if (!esTextoValido(p.nombre)) errores.push('El nombre es obligatorio.');
  if (!esTextoValido(p.categoria)) errores.push('La categoría es obligatoria.');
  if (!esPrecioValido(p.precio)) errores.push('El precio debe ser un número mayor o igual a 0.');
  if (!esEnteroNoNegativo(p.stock)) errores.push('El stock debe ser un entero mayor o igual a 0.');
  return errores;
}
function validarCliente(c) {
  const errores = [];
  if (!esTextoValido(c.nombre)) errores.push('El nombre es obligatorio.');
  if (c.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.correo)) errores.push('El correo no es válido.');
  return errores;
}
function calcularTotal(detalle) {
  return Math.round(detalle.reduce((s, d) => s + d.cantidad * d.precio_unitario, 0) * 100) / 100;
}
module.exports = { esTextoValido, esPrecioValido, esEnteroNoNegativo, validarProducto, validarCliente, calcularTotal };
