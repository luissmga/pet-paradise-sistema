// Interfaz del sistema Pet Paradise: consume la API de los tres módulos.
const $ = sel => document.querySelector(sel);
const dinero = n => '$' + Number(n).toFixed(2);

async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Error en la solicitud.');
  return data;
}
function mensaje(texto) { $('#mensaje').textContent = texto; }

// --- Sesión ---
$('#login-form').addEventListener('submit', async e => {
  e.preventDefault();
  const f = new FormData(e.target);
  try {
    const { usuario } = await api('/api/login', {
      method: 'POST',
      body: JSON.stringify({ usuario: f.get('usuario'), password: f.get('password') }),
    });
    entrar(usuario);
  } catch (err) { $('#login-error').textContent = err.message; }
});
$('#logout-btn').addEventListener('click', async () => {
  await api('/api/logout', { method: 'POST' });
  location.reload();
});
function entrar(usuario) {
  $('#login-view').classList.add('hidden');
  $('#app-view').classList.remove('hidden');
  $('#usuario-actual').textContent = 'Usuario: ' + usuario;
  cargarPanel();
}
api('/api/yo').then(s => entrar(s.usuario)).catch(() => {});

// --- Navegación entre módulos ---
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
    $('#view-' + btn.dataset.view).classList.remove('hidden');
    ({ panel: cargarPanel, inventario: cargarProductos, clientes: cargarClientes,
       ventas: cargarVentas, monitoreo: cargarMonitoreo })[btn.dataset.view]();
  });
});

// --- Panel principal ---
async function cargarPanel() {
  const r = await api('/api/resumen');
  $('#resumen').innerHTML = [
    [r.productos, 'Productos'], [r.clientes, 'Clientes'], [r.mascotas, 'Mascotas'],
    [r.ventas, 'Ventas'], [dinero(r.ingresos), 'Ingresos'],
  ].map(([n, l]) => `<div class="card"><div class="num">${n}</div><div class="lbl">${l}</div></div>`).join('');
  $('#stock-bajo').innerHTML = r.stockBajo.length
    ? r.stockBajo.map(p => `<li>${p.nombre}: ${p.stock} en existencia</li>`).join('')
    : '<li>Sin productos con stock bajo.</li>';
}

// --- Módulo 1: Inventario ---
async function cargarProductos() {
  const productos = await api('/api/productos');
  $('#tabla-productos').innerHTML =
    '<tr><th>Nombre</th><th>Categoría</th><th>Precio</th><th>Stock</th><th></th></tr>' +
    productos.map(p => `<tr><td>${p.nombre}</td><td>${p.categoria}</td><td>${dinero(p.precio)}</td>
      <td>${p.stock}</td><td><button data-del-producto="${p.id}">Eliminar</button></td></tr>`).join('');
  document.querySelectorAll('[data-del-producto]').forEach(b =>
    b.addEventListener('click', async () => {
      await api('/api/productos/' + b.dataset.delProducto, { method: 'DELETE' });
      mensaje('Producto eliminado.'); cargarProductos();
    }));
}
$('#producto-form').addEventListener('submit', async e => {
  e.preventDefault();
  const f = new FormData(e.target);
  try {
    await api('/api/productos', { method: 'POST', body: JSON.stringify({
      nombre: f.get('nombre'), categoria: f.get('categoria'),
      precio: Number(f.get('precio')), stock: Number(f.get('stock')),
    })});
    e.target.reset(); mensaje('Producto agregado al inventario.'); cargarProductos();
  } catch (err) { mensaje(err.message); }
});

// --- Módulo 2: Clientes y mascotas ---
async function cargarClientes() {
  const clientes = await api('/api/clientes');
  $('#lista-clientes').innerHTML = clientes.map(c => `
    <div class="cliente">
      <strong>${c.nombre}</strong> · ${c.telefono || ''} · ${c.correo || ''}
      <ul>${c.mascotas.map(m => `<li>🐾 ${m.nombre} (${m.especie}${m.raza ? ', ' + m.raza : ''}${m.edad != null ? ', ' + m.edad + ' años' : ''})</li>`).join('') || '<li>Sin mascotas registradas.</li>'}</ul>
      <form class="inline-form mascota-form" data-cliente="${c.id}">
        <input name="nombre" placeholder="Nombre de la mascota" required>
        <input name="especie" placeholder="Especie" required>
        <input name="raza" placeholder="Raza">
        <input name="edad" type="number" min="0" placeholder="Edad">
        <button type="submit">Agregar mascota</button>
      </form>
    </div>`).join('');
  document.querySelectorAll('.mascota-form').forEach(form =>
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const f = new FormData(e.target);
      try {
        await api(`/api/clientes/${form.dataset.cliente}/mascotas`, { method: 'POST', body: JSON.stringify({
          nombre: f.get('nombre'), especie: f.get('especie'),
          raza: f.get('raza') || null, edad: f.get('edad') ? Number(f.get('edad')) : null,
        })});
        mensaje('Mascota registrada.'); cargarClientes();
      } catch (err) { mensaje(err.message); }
    }));
}
$('#cliente-form').addEventListener('submit', async e => {
  e.preventDefault();
  const f = new FormData(e.target);
  try {
    await api('/api/clientes', { method: 'POST', body: JSON.stringify({
      nombre: f.get('nombre'), telefono: f.get('telefono') || null, correo: f.get('correo') || null,
    })});
    e.target.reset(); mensaje('Cliente agregado.'); cargarClientes();
  } catch (err) { mensaje(err.message); }
});

// --- Módulo 3: Ventas ---
async function cargarVentas() {
  const [ventas, clientes, productos] = await Promise.all([
    api('/api/ventas'), api('/api/clientes'), api('/api/productos'),
  ]);
  $('#venta-cliente').innerHTML = '<option value="">Cliente (opcional)</option>' +
    clientes.map(c => `<option value="${c.id}">${c.nombre}</option>`).join('');
  $('#venta-producto').innerHTML = productos
    .map(p => `<option value="${p.id}">${p.nombre} — ${dinero(p.precio)} (stock ${p.stock})</option>`).join('');
  $('#tabla-ventas').innerHTML =
    '<tr><th>Folio</th><th>Fecha</th><th>Cliente</th><th>Detalle</th><th>Total</th></tr>' +
    ventas.map(v => `<tr><td>#${v.id}</td><td>${v.fecha}</td><td>${v.cliente || '—'}</td>
      <td>${v.detalle.map(d => `${d.cantidad} × ${d.producto}`).join(', ')}</td>
      <td>${dinero(v.total)}</td></tr>`).join('');
}
$('#venta-form').addEventListener('submit', async e => {
  e.preventDefault();
  const f = new FormData(e.target);
  try {
    const { venta } = await api('/api/ventas', { method: 'POST', body: JSON.stringify({
      cliente_id: f.get('cliente_id') ? Number(f.get('cliente_id')) : null,
      detalle: [{ producto_id: Number(f.get('producto_id')), cantidad: Number(f.get('cantidad')) }],
    })});
    mensaje(`Venta #${venta.id} registrada por ${dinero(venta.total)}. El inventario se actualizó.`);
    cargarVentas();
  } catch (err) { mensaje(err.message); }
});

// --- Monitoreo ---
async function cargarMonitoreo() {
  const m = await api('/api/monitoreo');
  $('#monitoreo-datos').innerHTML = [
    [m.estado.toUpperCase(), 'Estado del sistema'],
    [m.peticiones, 'Peticiones atendidas'],
    [m.errores, 'Errores registrados'],
    [new Date(m.desde).toLocaleString('es-MX'), 'Activo desde'],
  ].map(([n, l]) => `<div class="card"><div class="num" style="font-size:20px">${n}</div><div class="lbl">${l}</div></div>`).join('');
  $('#monitoreo-eventos').textContent = m.eventosRecientes.join('\n');
}
