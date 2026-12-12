// Registro de eventos y métricas básicas de monitoreo.
const fs = require('node:fs');
const path = require('node:path');

const metrics = { peticiones: 0, errores: 0, inicio: new Date().toISOString() };
const recent = []; // últimos eventos en memoria para el panel de monitoreo
let logFile = null;

function init(dir) {
  if (!dir) return;
  fs.mkdirSync(dir, { recursive: true });
  logFile = path.join(dir, 'app.log');
}

function log(level, message) {
  const line = `${new Date().toISOString()} [${level}] ${message}`;
  recent.push(line);
  if (recent.length > 100) recent.shift();
  if (logFile) { try { fs.appendFileSync(logFile, line + '\n'); } catch { /* sin disco */ } }
  if (level === 'ERROR') metrics.errores++;
}

function request(method, url, status, ms) {
  metrics.peticiones++;
  log(status >= 500 ? 'ERROR' : 'INFO', `${method} ${url} -> ${status} (${ms} ms)`);
}

module.exports = { init, log, request, metrics, recent };
