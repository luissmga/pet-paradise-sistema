// Pruebas unitarias: validaciones, contraseñas y cálculo de totales.
const { test } = require('node:test');
const assert = require('node:assert');
const { validarProducto, validarCliente, calcularTotal } = require('../src/validation');
const { hashPassword, verifyPassword } = require('../src/auth');

test('validarProducto acepta un producto correcto', () => {
  assert.deepStrictEqual(
    validarProducto({ nombre: 'Croquetas', categoria: 'Alimento', precio: 100, stock: 5 }), []);
});
test('validarProducto rechaza precio negativo y stock no entero', () => {
  const errores = validarProducto({ nombre: 'X', categoria: 'Y', precio: -1, stock: 1.5 });
  assert.strictEqual(errores.length, 2);
});
test('validarProducto exige nombre y categoría', () => {
  assert.strictEqual(validarProducto({ nombre: '', categoria: '', precio: 1, stock: 1 }).length, 2);
});
test('validarCliente rechaza un correo inválido', () => {
  assert.strictEqual(validarCliente({ nombre: 'Ana', correo: 'no-es-correo' }).length, 1);
  assert.deepStrictEqual(validarCliente({ nombre: 'Ana', correo: 'ana@example.com' }), []);
});
test('calcularTotal suma cantidades por precio y redondea a centavos', () => {
  assert.strictEqual(calcularTotal([
    { cantidad: 2, precio_unitario: 99.00 },
    { cantidad: 1, precio_unitario: 289.50 },
  ]), 487.50);
});
test('hashPassword no guarda la contraseña en claro y verifyPassword la valida', () => {
  const hash = hashPassword('admin123');
  assert.ok(!hash.includes('admin123'));
  assert.ok(verifyPassword('admin123', hash));
  assert.ok(!verifyPassword('otra-clave', hash));
});
