// Base de datos SQLite integrada (node:sqlite, sin dependencias externas).
const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const path = require('node:path');
const { hashPassword } = require('./auth');

function openDb(dbPath) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  migrate(db);
  seed(db);
  return db;
}

function migrate(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      rol TEXT NOT NULL DEFAULT 'admin'
    );
    CREATE TABLE IF NOT EXISTS productos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      categoria TEXT NOT NULL,
      precio REAL NOT NULL CHECK (precio >= 0),
      stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0)
    );
    CREATE TABLE IF NOT EXISTS clientes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      telefono TEXT,
      correo TEXT
    );
    CREATE TABLE IF NOT EXISTS mascotas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cliente_id INTEGER NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
      nombre TEXT NOT NULL,
      especie TEXT NOT NULL,
      raza TEXT,
      edad INTEGER
    );
    CREATE TABLE IF NOT EXISTS ventas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cliente_id INTEGER REFERENCES clientes(id),
      fecha TEXT NOT NULL DEFAULT (datetime('now','localtime')),
      total REAL NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS venta_detalle (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      venta_id INTEGER NOT NULL REFERENCES ventas(id) ON DELETE CASCADE,
      producto_id INTEGER NOT NULL REFERENCES productos(id),
      cantidad INTEGER NOT NULL CHECK (cantidad > 0),
      precio_unitario REAL NOT NULL
    );
  `);
}

function seed(db) {
  const n = db.prepare('SELECT COUNT(*) AS c FROM usuarios').get().c;
  if (n > 0) return;
  db.prepare('INSERT INTO usuarios (usuario, password_hash, rol) VALUES (?, ?, ?)')
    .run('admin', hashPassword('admin123'), 'admin');
  const insP = db.prepare('INSERT INTO productos (nombre, categoria, precio, stock) VALUES (?, ?, ?, ?)');
  insP.run('Croquetas premium 3 kg', 'Alimento', 549.00, 25);
  insP.run('Arena para gato 10 kg', 'Higiene', 289.50, 40);
  insP.run('Correa reforzada', 'Accesorios', 159.00, 60);
  insP.run('Juguete de goma para perro', 'Juguetes', 99.00, 80);
  insP.run('Shampoo antipulgas 250 ml', 'Higiene', 135.00, 35);
  const insC = db.prepare('INSERT INTO clientes (nombre, telefono, correo) VALUES (?, ?, ?)');
  const c1 = insC.run('María González', '2471001122', 'maria@example.com').lastInsertRowid;
  const c2 = insC.run('Juan Pérez', '2471003344', 'juan@example.com').lastInsertRowid;
  const insM = db.prepare('INSERT INTO mascotas (cliente_id, nombre, especie, raza, edad) VALUES (?, ?, ?, ?, ?)');
  insM.run(c1, 'Rocky', 'Perro', 'Labrador', 3);
  insM.run(c1, 'Misha', 'Gato', 'Siamés', 2);
  insM.run(c2, 'Toby', 'Perro', 'Poodle', 5);
}

module.exports = { openDb };
