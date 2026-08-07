const http = require('http');
const {
  sequelize,
  Role,
  Usuario,
  Alerta,
  Auditoria
} = require('../src/models');
const app = require('../src/app');

const assert = (condition, message) => {
  if (!condition) {
    throw new Error(message);
  }
};

const requestJson = (server, path, options = {}) => {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: server.address().port,
        path,
        method: options.method || 'GET',
        headers: {
          'content-type': 'application/json',
          ...(options.headers || {})
        }
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => {
          try {
            const parsed = body ? JSON.parse(body) : {};
            resolve({ statusCode: res.statusCode, headers: res.headers, body: parsed });
          } catch (error) {
            resolve({ statusCode: res.statusCode, headers: res.headers, body });
          }
        });
      }
    );

    req.on('error', reject);
    if (options.body) {
      req.write(JSON.stringify(options.body));
    }
    req.end();
  });
};

(async () => {
  try {
    await sequelize.sync({ alter: true });

    // ==========================================
    // SETUP: Roles, usuarios y datos maestros
    // ==========================================
    const [adminRole] = await Role.findOrCreate({
      where: { nombre: 'Administrador' },
      defaults: { descripcion: 'Administración total' }
    });
    const [almacenistaRole] = await Role.findOrCreate({
      where: { nombre: 'Almacenista' },
      defaults: { descripcion: 'Operación de almacén' }
    });

    const suffix = Date.now();
    const adminEmail = `admin-fase8-${suffix}@example.com`;
    const adminPassword = 'Admin123!';
    await Usuario.findOrCreate({
      where: { email: adminEmail },
      defaults: {
        nombre: 'Admin',
        apellido: 'Fase8',
        email: adminEmail,
        password: adminPassword,
        rolId: adminRole.id,
        activo: true
      }
    });

    const almacenistaEmail = `almacenista-fase8-${suffix}@example.com`;
    const almacenistaPassword = 'Almacen123!';
    await Usuario.findOrCreate({
      where: { email: almacenistaEmail },
      defaults: {
        nombre: 'Operador',
        apellido: 'Fase8',
        email: almacenistaEmail,
        password: almacenistaPassword,
        rolId: almacenistaRole.id,
        activo: true
      }
    });

    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

    const adminLogin = await requestJson(server, '/api/auth/login', {
      method: 'POST',
      body: { email: adminEmail, password: adminPassword }
    });
    assert(adminLogin.statusCode === 200, 'El login del administrador debe responder 200');
    const adminHeaders = { authorization: `Bearer ${adminLogin.body.token}` };

    const almacenistaLogin = await requestJson(server, '/api/auth/login', {
      method: 'POST',
      body: { email: almacenistaEmail, password: almacenistaPassword }
    });
    assert(almacenistaLogin.statusCode === 200, 'El login del almacenista debe responder 200');
    const almacenistaHeaders = { authorization: `Bearer ${almacenistaLogin.body.token}` };

    // Proveedor
    const createProveedor = await requestJson(server, '/api/proveedores', {
      method: 'POST',
      headers: adminHeaders,
      body: {
        razonSocial: `Proveedor Fase8 ${suffix}`,
        rfc: `RF8${suffix.toString().slice(-9)}`,
        contacto: 'Ana López',
        telefono: '5559876543',
        email: `prov8-${suffix}@example.com`,
        direccion: 'Blvd. Fase 8, 800'
      }
    });
    assert(createProveedor.statusCode === 201, 'La creación del proveedor debe responder 201');
    const proveedorId = createProveedor.body.data.id;

    // Categoría
    const createCategoria = await requestJson(server, '/api/categorias', {
      method: 'POST',
      headers: adminHeaders,
      body: { nombre: `Categoría Fase8 ${suffix}`, descripcion: 'Categoría de pruebas de reportes' }
    });
    assert(createCategoria.statusCode === 201, 'La creación de la categoría debe responder 201');
    const categoriaId = createCategoria.body.data.id;

    // Producto con stock mínimo alto para forzar alerta fácilmente
    const skuTest = `SKU-F8-${suffix}`;
    const createProducto = await requestJson(server, '/api/productos', {
      method: 'POST',
      headers: adminHeaders,
      body: {
        sku: skuTest,
        codigoBarras: `BAR-F8-${suffix}`,
        nombre: `Producto Fase8 ${suffix}`,
        descripcion: 'Producto para pruebas de reportes y dashboard',
        categoriaId,
        precioCompra: 50.00,
        precioVenta: 80.00,
        stockMinimo: 10
      }
    });
    assert(createProducto.statusCode === 201, 'La creación del producto debe responder 201');
    const productoId = createProducto.body.data.id;

    // Almacén y ubicaciones
    const createAlmacen = await requestJson(server, '/api/almacenes', {
      method: 'POST',
      headers: adminHeaders,
      body: { nombre: `Almacén Fase8 ${suffix}`, direccion: 'Zona Industrial Fase 8' }
    });
    assert(createAlmacen.statusCode === 201, 'La creación del almacén debe responder 201');
    const almacenId = createAlmacen.body.data.id;

    const createUbicacionA = await requestJson(server, '/api/ubicaciones', {
      method: 'POST',
      headers: adminHeaders,
      body: { almacenId, codigo: `U8-A-${suffix.toString().slice(-4)}`, descripcion: 'Ubicación A' }
    });
    assert(createUbicacionA.statusCode === 201, 'La creación de la ubicación A debe responder 201');
    const ubicacionAId = createUbicacionA.body.data.id;

    const createUbicacionB = await requestJson(server, '/api/ubicaciones', {
      method: 'POST',
      headers: adminHeaders,
      body: { almacenId, codigo: `U8-B-${suffix.toString().slice(-4)}`, descripcion: 'Ubicación B' }
    });
    assert(createUbicacionB.statusCode === 201, 'La creación de la ubicación B debe responder 201');
    const ubicacionBId = createUbicacionB.body.data.id;

    console.log('--- Datos maestros de Fase 8 inicializados ---');

    // ==========================================
    // PRUEBA 1: Generar movimientos base (entrada, salida, transferencia)
    // ==========================================
    console.log('Ejecutando PRUEBA 1: Movimientos base para alimentar reportes...');

    const entradaRes = await requestJson(server, '/api/entradas', {
      method: 'POST',
      headers: adminHeaders,
      body: {
        proveedorId,
        tipoComprobante: 'Factura',
        numeroComprobante: `FAC8-${suffix}`,
        detalles: [{ productoId, ubicacionId: ubicacionAId, cantidad: 20, precioUnitario: 50.00 }]
      }
    });
    assert(entradaRes.statusCode === 201, 'La entrada base debe registrarse con 201');

    const transferenciaRes = await requestJson(server, '/api/transferencias', {
      method: 'POST',
      headers: adminHeaders,
      body: {
        observaciones: 'Transferencia de prueba Fase 8',
        detalles: [{ productoId, ubicacionOrigenId: ubicacionAId, ubicacionDestinoId: ubicacionBId, cantidad: 5 }]
      }
    });
    assert(transferenciaRes.statusCode === 201, 'La transferencia base debe registrarse con 201');

    // Salida que deja el stock consolidado (20) por debajo del mínimo (10): retiramos 12 -> quedan 8
    const salidaRes = await requestJson(server, '/api/salidas', {
      method: 'POST',
      headers: adminHeaders,
      body: {
        tipoMovimiento: 'Venta',
        numeroComprobante: `VTA8-${suffix}`,
        detalles: [{ productoId, ubicacionId: ubicacionAId, cantidad: 12 }]
      }
    });
    assert(salidaRes.statusCode === 201, 'La salida base debe registrarse con 201');

    console.log('PRUEBA 1 OK.');

    // ==========================================
    // PRUEBA 2: Módulo de Alertas
    // ==========================================
    console.log('Ejecutando PRUEBA 2: Alertas de stock bajo...');

    const alertaActiva = await Alerta.findOne({ where: { productoId, leida: false } });
    assert(alertaActiva, 'Debe existir una alerta activa tras dejar el stock por debajo del mínimo');

    const listarAlertasRes = await requestJson(server, `/api/alertas?productoId=${productoId}`, {
      headers: adminHeaders
    });
    assert(listarAlertasRes.statusCode === 200, 'El listado de alertas debe responder 200');
    assert(listarAlertasRes.body.data.length >= 1, 'Debe listar al menos una alerta para el producto');

    const resumenAlertasRes = await requestJson(server, '/api/alertas/resumen', { headers: adminHeaders });
    assert(resumenAlertasRes.statusCode === 200, 'El resumen de alertas debe responder 200');
    assert(resumenAlertasRes.body.data.alertasActivas >= 1, 'El resumen debe reportar al menos 1 alerta activa');

    // El almacenista también debe poder ver y marcar sus alertas (allRoles)
    const listarAlertasAlmacenista = await requestJson(server, '/api/alertas', { headers: almacenistaHeaders });
    assert(listarAlertasAlmacenista.statusCode === 200, 'El Almacenista debe poder listar alertas');

    const marcarLeidaRes = await requestJson(server, `/api/alertas/${alertaActiva.id}/leer`, {
      method: 'PATCH',
      headers: almacenistaHeaders
    });
    assert(marcarLeidaRes.statusCode === 200, 'Marcar una alerta como leída debe responder 200');
    assert(marcarLeidaRes.body.data.leida === true, 'La alerta marcada debe quedar con leida = true');

    // Marcar-todas-leidas es exclusivo de Administrador/Gerente
    const marcarTodasDenegado = await requestJson(server, '/api/alertas/leer-todas', {
      method: 'PATCH',
      headers: almacenistaHeaders
    });
    assert(marcarTodasDenegado.statusCode === 403, 'El Almacenista no debe poder marcar todas las alertas como leídas');

    const marcarTodasRes = await requestJson(server, '/api/alertas/leer-todas', {
      method: 'PATCH',
      headers: adminHeaders
    });
    assert(marcarTodasRes.statusCode === 200, 'Marcar todas las alertas como leídas debe responder 200 para el Administrador');

    console.log('PRUEBA 2 OK.');

    // ==========================================
    // PRUEBA 3: Módulo de Auditoría (RBAC estricto)
    // ==========================================
    console.log('Ejecutando PRUEBA 3: Bitácora de auditoría...');

    const auditoriaAdminRes = await requestJson(server, `/api/auditoria?tablaAfectada=entradas&limit=5`, {
      headers: adminHeaders
    });
    assert(auditoriaAdminRes.statusCode === 200, 'El Administrador debe poder listar la auditoría');
    assert(auditoriaAdminRes.body.data.length >= 1, 'Debe existir al menos un registro de auditoría de entradas');

    const auditoriaDenegado = await requestJson(server, '/api/auditoria', { headers: almacenistaHeaders });
    assert(auditoriaDenegado.statusCode === 403, 'El Almacenista no debe tener acceso a la bitácora de auditoría');

    const primerAuditId = auditoriaAdminRes.body.data[0].id;
    const auditoriaDetalleRes = await requestJson(server, `/api/auditoria/${primerAuditId}`, { headers: adminHeaders });
    assert(auditoriaDetalleRes.statusCode === 200, 'El detalle de auditoría debe responder 200');

    console.log('PRUEBA 3 OK.');

    // ==========================================
    // PRUEBA 4: Reportes
    // ==========================================
    console.log('Ejecutando PRUEBA 4: Reportes de valorización, stock bajo y movimientos...');

    const reporteValorizadoRes = await requestJson(server, `/api/reportes/valorizado?almacenId=${almacenId}`, {
      headers: adminHeaders
    });
    assert(reporteValorizadoRes.statusCode === 200, 'El reporte de valorización debe responder 200');
    const itemValorizado = reporteValorizadoRes.body.data.detalle.find((d) => d.productoId === productoId);
    assert(itemValorizado, 'El producto de prueba debe aparecer en el reporte de valorización');
    assert(itemValorizado.cantidad === 8, `El stock del reporte de valorización debe ser 8 (calculado: ${itemValorizado.cantidad})`);

    const reporteStockBajoRes = await requestJson(server, '/api/reportes/stock-bajo', { headers: adminHeaders });
    assert(reporteStockBajoRes.statusCode === 200, 'El reporte de stock bajo debe responder 200');
    assert(
      reporteStockBajoRes.body.data.some((p) => p.id === productoId),
      'El producto de prueba debe aparecer en el reporte de stock bajo (8 <= 10)'
    );

    const hoyISO = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const reporteMovimientosRes = await requestJson(server, `/api/reportes/movimientos?fechaInicio=${hoyISO}`, {
      headers: adminHeaders
    });
    assert(reporteMovimientosRes.statusCode === 200, 'El reporte de movimientos debe responder 200');
    assert(reporteMovimientosRes.body.data.entradas.cantidad >= 1, 'Debe contabilizar al menos 1 entrada');
    assert(reporteMovimientosRes.body.data.salidas.cantidad >= 1, 'Debe contabilizar al menos 1 salida');
    assert(reporteMovimientosRes.body.data.transferencias.cantidad >= 1, 'Debe contabilizar al menos 1 transferencia');

    const reporteAlmacenRes = await requestJson(server, '/api/reportes/existencias-por-almacen', { headers: adminHeaders });
    assert(reporteAlmacenRes.statusCode === 200, 'El reporte de existencias por almacén debe responder 200');
    const almacenReportado = reporteAlmacenRes.body.data.find((a) => a.almacenId === almacenId);
    assert(almacenReportado && almacenReportado.piezasTotales === 8, 'El almacén de prueba debe reportar 8 piezas totales');

    // RBAC: el Almacenista no debe poder ver reportes
    const reporteDenegado = await requestJson(server, '/api/reportes/stock-bajo', { headers: almacenistaHeaders });
    assert(reporteDenegado.statusCode === 403, 'El Almacenista no debe tener acceso a los reportes');

    console.log('PRUEBA 4 OK.');

    // ==========================================
    // PRUEBA 5: Dashboard
    // ==========================================
    console.log('Ejecutando PRUEBA 5: Panel de control (Dashboard)...');

    const dashboardRes = await requestJson(server, '/api/dashboard', { headers: adminHeaders });
    assert(dashboardRes.statusCode === 200, 'El dashboard debe responder 200');
    assert(typeof dashboardRes.body.data.totalProductosActivos === 'number', 'Debe incluir totalProductosActivos');
    assert(typeof dashboardRes.body.data.valorTotalInventario === 'number', 'Debe incluir valorTotalInventario');
    assert(dashboardRes.body.data.alertasActivas === 0, 'No deben quedar alertas activas tras marcar todas como leídas');
    assert(dashboardRes.body.data.movimientosHoy.entradas.cantidad >= 1, 'El dashboard debe contar la entrada de hoy');
    assert(dashboardRes.body.data.movimientosHoy.salidas.cantidad >= 1, 'El dashboard debe contar la salida de hoy');
    assert(dashboardRes.body.data.movimientosHoy.transferencias.cantidad >= 1, 'El dashboard debe contar la transferencia de hoy');

    const dashboardDenegado = await requestJson(server, '/api/dashboard', { headers: almacenistaHeaders });
    assert(dashboardDenegado.statusCode === 403, 'El Almacenista no debe tener acceso al dashboard');

    console.log('PRUEBA 5 OK.');

    // ==========================================
    // PRUEBA 6: Exportaciones CSV
    // ==========================================
    console.log('Ejecutando PRUEBA 6: Exportaciones en formato CSV...');

    const exportInventarioRes = await requestJson(server, '/api/exportaciones/inventario', { headers: adminHeaders });
    assert(exportInventarioRes.statusCode === 200, 'La exportación de inventario debe responder 200');
    assert(exportInventarioRes.headers['content-type'].includes('text/csv'), 'El Content-Type debe ser text/csv');
    assert(typeof exportInventarioRes.body === 'string' && exportInventarioRes.body.includes('SKU'), 'El CSV de inventario debe incluir el encabezado SKU');

    const exportKardexRes = await requestJson(server, `/api/exportaciones/kardex?productoId=${productoId}`, { headers: adminHeaders });
    assert(exportKardexRes.statusCode === 200, 'La exportación de Kardex debe responder 200');
    assert(exportKardexRes.body.includes('Folio'), 'El CSV de Kardex debe incluir el encabezado Folio');

    const exportEntradasRes = await requestJson(server, '/api/exportaciones/movimientos/entradas', { headers: adminHeaders });
    assert(exportEntradasRes.statusCode === 200, 'La exportación de entradas debe responder 200');
    assert(exportEntradasRes.body.includes(entradaRes.body.data.codigo), 'El CSV de entradas debe incluir el folio generado');

    const exportSalidasRes = await requestJson(server, '/api/exportaciones/movimientos/salidas', { headers: adminHeaders });
    assert(exportSalidasRes.statusCode === 200, 'La exportación de salidas debe responder 200');

    const exportTransferenciasRes = await requestJson(server, '/api/exportaciones/movimientos/transferencias', { headers: adminHeaders });
    assert(exportTransferenciasRes.statusCode === 200, 'La exportación de transferencias debe responder 200');

    const exportTipoInvalidoRes = await requestJson(server, '/api/exportaciones/movimientos/invalido', { headers: adminHeaders });
    assert(exportTipoInvalidoRes.statusCode === 400, 'Un tipo de movimiento inválido en exportación debe responder 400');

    const exportAlertasRes = await requestJson(server, '/api/exportaciones/alertas', { headers: adminHeaders });
    assert(exportAlertasRes.statusCode === 200, 'La exportación de alertas debe responder 200');

    // RBAC: el Almacenista no debe poder exportar
    const exportDenegado = await requestJson(server, '/api/exportaciones/inventario', { headers: almacenistaHeaders });
    assert(exportDenegado.statusCode === 403, 'El Almacenista no debe tener acceso a las exportaciones');

    console.log('PRUEBA 6 OK.');

    // ==========================================
    // PRUEBA 7: Regla de negocio - Auditoría siempre queda registrada
    // ==========================================
    console.log('Ejecutando PRUEBA 7: Verificación cruzada de auditoría contra movimientos...');

    const auditTransferencia = await Auditoria.findOne({
      where: { accion: 'REGISTRAR_TRANSFERENCIA', tablaAfectada: 'transferencias', registroId: transferenciaRes.body.data.id }
    });
    assert(auditTransferencia, 'Debe existir un registro de auditoría para la transferencia registrada');

    console.log('PRUEBA 7 OK.');

    console.log('FASE8_TESTS_OK');
    server.close();
    process.exit(0);
  } catch (error) {
    console.error('FASE8_TESTS_FAILED:', error.message, error.stack);
    process.exit(1);
  }
})();
