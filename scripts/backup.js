// Respaldo de la base de datos: copia el archivo SQLite con marca de tiempo.
const fs = require('node:fs');
const path = require('node:path');

const origen = path.join(__dirname, '..', 'data', 'pet-paradise.db');
const destinoDir = path.join(__dirname, '..', 'backups');
if (!fs.existsSync(origen)) {
  console.error('No existe la base de datos todavía. Inicia el sistema una vez.');
  process.exit(1);
}
fs.mkdirSync(destinoDir, { recursive: true });
const marca = new Date().toISOString().replace(/[:.]/g, '-');
const destino = path.join(destinoDir, `pet-paradise-${marca}.db`);
fs.copyFileSync(origen, destino);
console.log('Respaldo creado:', destino);
