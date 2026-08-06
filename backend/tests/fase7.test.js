const http = require('http');
const { 
  sequelize, 
  Role, 
  Usuario, 
  Categoria, 
  Producto, 
  Proveedor, 
  Almacen, 
  Ubicacion, 
  Inventario, 
  Kardex, 
  Alerta, 
  Auditoria,
  Entrada,
  Salida,
  Transferencia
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
            resolve({ statusCode: res.statusCode, body: parsed });
          } catch (error) {
            resolve({ statusCode: res.statusCode, body });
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
    // Sincronizar Base de Datos
    await sequelize.sync({ alter: true });

    // 1. Configurar Roles y Usuarios de Prueba
    const [adminRole] = await Role.findOrCreate({ 
      where: { nombre: 'Administrador' }, 
      defaults: { descripcion: 'Administración total' } 
    });
    
    const suffix = Date.now();
    const adminEmail = `admin-fase7-${suffix}@example.com`;
    const adminPassword = 'Admin123!';

    const [user] = await Usuario.findOrCreate({
      where: { email: adminEmail },
      defaults: {
        nombre: 'Admin',
        apellido: 'Fase7',
        email: adminEmail,
        password: adminPassword,
        rolId: adminRole.id,
        activo: true
      }
    });

    // 2. Levantar Servidor Express en puerto efímero
    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

    // Obtener Token de Acceso
    const loginResponse = await requestJson(server, '/api/auth/login', {
      method: 'POST',
      body: { email: adminEmail, password: adminPassword }
    });
    assert(loginResponse.statusCode === 200, 'El login debe responder 200');
    const token = loginResponse.body.token;
    const authHeaders = { authorization: `Bearer ${token}` };

    // 3. Crear datos maestros para pruebas
    // A. Proveedor
    const proveedorRfc = `RFC${suffix.toString().slice(-9)}`;
    const createProveedor = await requestJson(server, '/api/proveedores', {
      method: 'POST',
      headers: authHeaders,
      body: {
        razonSocial: `Proveedor Fase7 ${suffix}`,
        rfc: proveedorRfc,
        contacto: 'Juan Pérez',
        telefono: '5551234567',
        email: `prov-${suffix}@example.com`,
        direccion: 'Calle Falsa 123'
      }
    });
    assert(createProveedor.statusCode === 201, 'La creación del proveedor debe responder 201');
    const proveedorId = createProveedor.body.data.id;

    // B. Categoría
    const createCategory = await requestJson(server, '/api/categorias', {
      method: 'POST',
      headers: authHeaders,
      body: {
        nombre: `Categoría Fase7 ${suffix}`,
        descripcion: 'Categoría para pruebas de inventario'
      }
    });
    assert(createCategory.statusCode === 201, 'La creación de la categoría debe responder 201');
    const categoryId = createCategory.body.data.id;

    // C. Producto
    const skuTest = `SKU-F7-${suffix}`;
    const createProduct = await requestJson(server, '/api/productos', {
      method: 'POST',
      headers: authHeaders,
      body: {
        sku: skuTest,
        codigoBarras: `BAR-F7-${suffix}`,
        nombre: `Producto Fase7 ${suffix}`,
        descripcion: 'Producto para pruebas de inventario',
        categoriaId: categoryId,
        precioCompra: 10.00, // Costo inicial
        precioVenta: 15.00,
        stockMinimo: 5 // Stock mínimo
      }
    });
    assert(createProduct.statusCode === 201, 'La creación del producto debe responder 201');
    const productoId = createProduct.body.data.id;

    // D. Almacén
    const createAlmacen = await requestJson(server, '/api/almacenes', {
      method: 'POST',
      headers: authHeaders,
      body: {
        nombre: `Almacén Fase7 ${suffix}`,
        direccion: 'Av. Industrial 456',
        descripcion: 'Almacén para pruebas de inventario'
      }
    });
    assert(createAlmacen.statusCode === 201, 'La creación del almacén debe responder 201');
    const almacenId = createAlmacen.body.data.id;

    // E. Ubicaciones (Origen y Destino)
    const createUbicacionOrig = await requestJson(server, '/api/ubicaciones', {
      method: 'POST',
      headers: authHeaders,
      body: {
        almacenId,
        codigo: `U-ORIG-${suffix.toString().slice(-4)}`,
        descripcion: 'Ubicación origen'
      }
    });
    assert(createUbicacionOrig.statusCode === 201, 'La creación de la ubicación de origen debe responder 201');
    const ubicacionOrigenId = createUbicacionOrig.body.data.id;

    const createUbicacionDest = await requestJson(server, '/api/ubicaciones', {
      method: 'POST',
      headers: authHeaders,
      body: {
        almacenId,
        codigo: `U-DEST-${suffix.toString().slice(-4)}`,
        descripcion: 'Ubicación destino'
      }
    });
    assert(createUbicacionDest.statusCode === 201, 'La creación de la ubicación de destino debe responder 201');
    const ubicacionDestinoId = createUbicacionDest.body.data.id;

    console.log('--- Datos de prueba inicializados correctamente ---');

    // ==========================================
    // PRUEBA 1: Entrada Exitosa
    // ==========================================
    console.log('Ejecutando PRUEBA 1: Entrada de mercancía...');
    const entradaRes = await requestJson(server, '/api/entradas', {
      method: 'POST',
      headers: authHeaders,
      body: {
        proveedorId,
        tipoComprobante: 'Factura',
        numeroComprobante: `FAC-${suffix}`,
        observaciones: 'Entrada de prueba inicial',
        detalles: [
          {
            productoId,
            ubicacionId: ubicacionOrigenId,
            cantidad: 10,
            precioUnitario: 20.00 // Mayor que el costo inicial de 10.00
          }
        ]
      }
    });
    assert(entradaRes.statusCode === 201, 'La entrada de inventario debe registrarse con 201');
    assert(entradaRes.body.data.codigo.startsWith('ENT-'), 'El folio generado debe iniciar con ENT-');

    // Verificar existencias físicas
    const invOrigen = await Inventario.findOne({ where: { productoId, ubicacionId: ubicacionOrigenId } });
    assert(invOrigen && invOrigen.cantidad === 10, 'La existencia en la ubicación de origen debe ser 10');

    // Verificar actualización de costo promedio ponderado
    // Stock previo era 0, por lo que el nuevo costo promedio ponderado debe ser exactamente 20.00
    const prodActualizado1 = await Producto.findByPk(productoId);
    assert(Number(prodActualizado1.precioCompra) === 20.00, 'El precioCompra del producto debe haberse actualizado a 20.00');

    // Verificar Kardex
    const kardexEntrada = await Kardex.findOne({
      where: { productoId, ubicacionId: ubicacionOrigenId, tipoMovimiento: 'Entrada', referenciaId: entradaRes.body.data.id }
    });
    assert(kardexEntrada && kardexEntrada.cantidad === 10 && Number(kardexEntrada.saldoCantidad) === 10, 'El Kardex debe registrar la entrada de 10 con saldo 10');

    // Verificar Auditoría
    const auditEntrada = await Auditoria.findOne({
      where: { accion: 'REGISTRAR_ENTRADA', tablaAfectada: 'entradas', registroId: entradaRes.body.data.id }
    });
    assert(auditEntrada, 'Debe existir un registro de auditoría para la creación de la entrada');

    // Verificar Alertas: Stock es 10 y stockMinimo es 5, no debe existir alerta activa.
    const alerta1 = await Alerta.findOne({ where: { productoId, leida: false } });
    assert(!alerta1, 'No debe existir alerta ya que el stock (10) supera el mínimo (5)');

    console.log('PRUEBA 1 OK.');

    // ==========================================
    // PRUEBA 2: Alertas (Bajo Stock)
    // ==========================================
    console.log('Ejecutando PRUEBA 2: Validación de Alertas de Stock Mínimo...');
    
    // Registrar una salida que deje el stock por debajo del mínimo (ej. retirar 7 unidades, stock consolidado = 3 <= 5)
    const salidaBajoStockRes = await requestJson(server, '/api/salidas', {
      method: 'POST',
      headers: authHeaders,
      body: {
        tipoMovimiento: 'Venta',
        numeroComprobante: `SAL-BS-${suffix}`,
        observaciones: 'Salida para forzar bajo stock',
        detalles: [
          {
            productoId,
            ubicacionId: ubicacionOrigenId,
            cantidad: 7,
            precioUnitario: 30.00
          }
        ]
      }
    });
    assert(salidaBajoStockRes.statusCode === 201, 'La salida para bajo stock debe responder 201');

    // Verificar existencia de alerta activa
    const alertaBajoStock = await Alerta.findOne({ where: { productoId, leida: false } });
    assert(alertaBajoStock, 'Debe haberse generado una alerta automática por bajo stock');
    assert(alertaBajoStock.mensaje.includes('por debajo del stock mínimo') || alertaBajoStock.mensaje.includes('agotado'), 'El mensaje de alerta debe ser descriptivo');

    // Registrar una entrada que suba el stock nuevamente (ej. agregar 10 unidades, stock consolidado = 13 > 5)
    const entradaRecuperaStockRes = await requestJson(server, '/api/entradas', {
      method: 'POST',
      headers: authHeaders,
      body: {
        proveedorId,
        tipoComprobante: 'Factura',
        numeroComprobante: `FAC-REC-${suffix}`,
        detalles: [
          {
            productoId,
            ubicacionId: ubicacionOrigenId,
            cantidad: 10,
            precioUnitario: 15.00
          }
        ]
      }
    });
    assert(entradaRecuperaStockRes.statusCode === 201, 'La entrada de recuperación de stock debe responder 201');

    // Verificar que la alerta fue eliminada automáticamente
    const alertaRemovida = await Alerta.findOne({ where: { productoId } });
    assert(!alertaRemovida, 'La alerta debe haberse eliminado automáticamente al superar el stock mínimo');

    console.log('PRUEBA 2 OK.');

    // ==========================================
    // PRUEBA 3: Salida Exitosa y Cálculo de Costo Promedio
    // ==========================================
    console.log('Ejecutando PRUEBA 3: Salida exitosa y Costo Promedio...');

    // Stock consolidado actual: 13 unidades
    // Costo promedio actual después de la entrada de recuperación:
    // Entrada 1: 10 unidades a 20.00 (Stock total = 10, precioCompra = 20.00)
    // Salida 1: 7 unidades (Stock total = 3, precioCompra = 20.00)
    // Entrada 2: 10 unidades a 15.00
    // Costo promedio ponderado = ((3 * 20.00) + (10 * 15.00)) / (3 + 10) = (60 + 150) / 13 = 210 / 13 = 16.15
    const prodPromedio = await Producto.findByPk(productoId);
    assert(Math.abs(Number(prodPromedio.precioCompra) - 16.15) < 0.05, `El costo promedio actual debe rondar 16.15 (calculado: ${prodPromedio.precioCompra})`);

    // Realizar una salida normal de 4 unidades
    const salidaRes = await requestJson(server, '/api/salidas', {
      method: 'POST',
      headers: authHeaders,
      body: {
        tipoMovimiento: 'Venta',
        numeroComprobante: `FAC-VTA-${suffix}`,
        detalles: [
          {
            productoId,
            ubicacionId: ubicacionOrigenId,
            cantidad: 4
          }
        ]
      }
    });
    assert(salidaRes.statusCode === 201, 'La salida debe registrarse con 201');
    assert(salidaRes.body.data.codigo.startsWith('SAL-'), 'El folio generado debe iniciar con SAL-');

    // Existencias físicas
    const invOrigenPostSalida = await Inventario.findOne({ where: { productoId, ubicacionId: ubicacionOrigenId } });
    assert(invOrigenPostSalida && invOrigenPostSalida.cantidad === 9, 'El stock en origen debe reducirse a 9 (13 - 4)');

    // Verificar Kardex de Salida
    const kardexSalida = await Kardex.findOne({
      where: { productoId, ubicacionId: ubicacionOrigenId, tipoMovimiento: 'Salida', referenciaId: salidaRes.body.data.id }
    });
    assert(kardexSalida && kardexSalida.cantidad === -4 && Number(kardexSalida.saldoCantidad) === 9, 'El Kardex debe registrar cantidad -4 y saldo nuevo 9');

    console.log('PRUEBA 3 OK.');

    // ==========================================
    // PRUEBA 4: Transferencia Exitosa
    // ==========================================
    console.log('Ejecutando PRUEBA 4: Transferencia entre ubicaciones...');
    
    // Transferir 3 unidades desde origen a destino
    const transferenciaRes = await requestJson(server, '/api/transferencias', {
      method: 'POST',
      headers: authHeaders,
      body: {
        observaciones: 'Transferencia de prueba',
        detalles: [
          {
            productoId,
            ubicacionOrigenId,
            ubicacionDestinoId,
            cantidad: 3
          }
        ]
      }
    });
    assert(transferenciaRes.statusCode === 201, 'La transferencia debe responder 201');
    assert(transferenciaRes.body.data.codigo.startsWith('TRA-'), 'El folio generado debe iniciar con TRA-');

    // Verificar stock
    const invOrigenPostTrans = await Inventario.findOne({ where: { productoId, ubicacionId: ubicacionOrigenId } });
    const invDestPostTrans = await Inventario.findOne({ where: { productoId, ubicacionId: ubicacionDestinoId } });
    assert(invOrigenPostTrans.cantidad === 6, 'El stock origen debe quedar en 6 (9 - 3)');
    assert(invDestPostTrans.cantidad === 3, 'El stock destino debe quedar en 3 (0 + 3)');

    // Verificar doble Kardex
    const kardexOrigen = await Kardex.findOne({
      where: { productoId, ubicacionId: ubicacionOrigenId, tipoMovimiento: 'Transferencia Salida', referenciaId: transferenciaRes.body.data.id }
    });
    const kardexDestino = await Kardex.findOne({
      where: { productoId, ubicacionId: ubicacionDestinoId, tipoMovimiento: 'Transferencia Entrada', referenciaId: transferenciaRes.body.data.id }
    });
    assert(kardexOrigen && kardexOrigen.cantidad === -3, 'Kardex de origen debe registrar -3 unidades');
    assert(kardexDestino && kardexDestino.cantidad === 3, 'Kardex de destino debe registrar 3 unidades');

    console.log('PRUEBA 4 OK.');

    // ==========================================
    // PRUEBA 5: Rollback por Stock Insuficiente
    // ==========================================
    console.log('Ejecutando PRUEBA 5: Validación de Rollback ante Stock Insuficiente...');
    
    // Intentamos retirar 10 unidades de la ubicación de destino (que solo tiene 3 unidades)
    const salidaFallidaRes = await requestJson(server, '/api/salidas', {
      method: 'POST',
      headers: authHeaders,
      body: {
        tipoMovimiento: 'Venta',
        detalles: [
          {
            productoId,
            ubicacionId: ubicacionDestinoId,
            cantidad: 10
          }
        ]
      }
    });
    assert(salidaFallidaRes.statusCode === 400, 'Debe rechazar la salida con 400 por falta de stock');
    assert(salidaFallidaRes.body.success === false, 'Debe indicar success: false');

    // Verificar que el stock en destino siga siendo 3 (no sufrió modificaciones)
    const invDestPostFallida = await Inventario.findOne({ where: { productoId, ubicacionId: ubicacionDestinoId } });
    assert(invDestPostFallida.cantidad === 3, 'El stock de destino no debe verse afectado por una transacción fallida');

    // Verificar que no se creó cabecera de salida para la fallida (buscando por observaciones o folios)
    const ultimaSalida = await Salida.findOne({ order: [['id', 'DESC']] });
    assert(ultimaSalida.codigo !== salidaFallidaRes.body.data?.codigo, 'No se debió confirmar ninguna cabecera de salida');

    console.log('PRUEBA 5 OK.');

    // ==========================================
    // PRUEBA 6: Validación de Entidades Inactivas / Ubicaciones Iguales
    // ==========================================
    console.log('Ejecutando PRUEBA 6: Validación de reglas de integridad y duplicidad...');

    // A. Transferencia a la misma ubicación
    const transMismaUbicacion = await requestJson(server, '/api/transferencias', {
      method: 'POST',
      headers: authHeaders,
      body: {
        detalles: [
          {
            productoId,
            ubicacionOrigenId,
            ubicacionDestinoId: ubicacionOrigenId,
            cantidad: 2
          }
        ]
      }
    });
    assert(transMismaUbicacion.statusCode === 400, 'Debe rechazar con 400 la transferencia a la misma ubicación');

    // B. Producto inactivo
    await Producto.update({ activo: false }, { where: { id: productoId } });
    const entradaProductoInactivo = await requestJson(server, '/api/entradas', {
      method: 'POST',
      headers: authHeaders,
      body: {
        proveedorId,
        tipoComprobante: 'Factura',
        numeroComprobante: 'FAC-INACT',
        detalles: [{ productoId, ubicacionId: ubicacionOrigenId, cantidad: 5, precioUnitario: 10.00 }]
      }
    });
    assert(entradaProductoInactivo.statusCode === 400, 'Debe rechazar con 400 operaciones con productos inactivos');
    
    // Restaurar producto
    await Producto.update({ activo: true }, { where: { id: productoId } });

    console.log('PRUEBA 6 OK.');

    // ==========================================
    // PRUEBA 7: Inventarios e Historial Kardex (Consultas, Filtros, Paginación)
    // ==========================================
    console.log('Ejecutando PRUEBA 7: Consulta de reportes, paginación y filtros...');

    // A. GET /api/inventario
    const invList = await requestJson(server, `/api/inventario?almacenId=${almacenId}&productoId=${productoId}&page=1&limit=10`, {
      headers: authHeaders
    });
    assert(invList.statusCode === 200, 'La consulta de inventarios debe retornar 200');
    assert(invList.body.data.length > 0, 'Debe retornar registros de existencias');
    assert(invList.body.pagination.total >= 2, 'Debe haber al menos 2 ubicaciones con existencias para este producto');

    // B. GET /api/inventario/consolidado
    const invConsolidado = await requestJson(server, `/api/inventario/consolidado?q=${skuTest}`, {
      headers: authHeaders
    });
    assert(invConsolidado.statusCode === 200, 'La consulta del consolidado debe retornar 200');
    const prodCons = invConsolidado.body.data.find(p => p.id === productoId);
    assert(prodCons && prodCons.stockConsolidado === 9, 'El stock consolidado total debe ser exactamente 9 (6 origen + 3 destino)');

    // C. GET /api/kardex
    const kardexGeneral = await requestJson(server, `/api/kardex?productoId=${productoId}`, {
      headers: authHeaders
    });
    assert(kardexGeneral.statusCode === 200, 'El listado de Kardex debe retornar 200');
    assert(kardexGeneral.body.data.length > 0, 'Debe listar transacciones en el Kardex');
    assert(kardexGeneral.body.data.every(k => k.folio !== ''), 'Cada registro de Kardex debe tener resuelto su número de folio');

    // D. GET /api/kardex/producto/:id
    const kardexProd = await requestJson(server, `/api/kardex/producto/${productoId}?page=1&limit=5`, {
      headers: authHeaders
    });
    assert(kardexProd.statusCode === 200, 'El Kardex por producto debe retornar 200');
    assert(kardexProd.body.pagination.limit === 5, 'Debe aplicar el límite de paginación solicitado');

    console.log('PRUEBA 7 OK.');

    console.log('FASE7_TESTS_OK');
    server.close();
    process.exit(0);

  } catch (error) {
    console.error('FASE7_TESTS_FAILED:', error.message, error.stack);
    process.exit(1);
  }
})();
