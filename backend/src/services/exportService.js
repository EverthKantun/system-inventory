const db = require('../models');
const inventarioService = require('./inventarioService');
const kardexService = require('./kardexService');
const entradaService = require('./entradaService');
const salidaService = require('./salidaService');
const transferenciaService = require('./transferenciaService');

const buildError = (message, statusCode = 500) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const EXPORT_LIMIT = 100000; // Límite defensivo para no cargar la BD entera en memoria en un solo CSV

/**
 * Convierte una lista de objetos planos en texto CSV (delimitado por comas, UTF-8).
 * @param {Array<Object>} columns Definición de columnas: [{ key, header }]
 * @param {Array<Object>} rows Filas de datos ya aplanadas
 */
const buildCsv = (columns, rows) => {
  const escapeValue = (value) => {
    if (value === null || value === undefined) return '';
    const str = String(value);
    if (/[",\n;]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const header = columns.map((c) => escapeValue(c.header)).join(',');
  const lines = rows.map((row) => columns.map((c) => escapeValue(row[c.key])).join(','));

  // BOM UTF-8 para que Excel abra el CSV con acentos correctamente
  return '\uFEFF' + [header, ...lines].join('\r\n');
};

/**
 * Genera el CSV del inventario consolidado por producto.
 */
const exportarInventarioConsolidado = async (filters = {}) => {
  const result = await inventarioService.listarConsolidado({ ...filters, page: 1, limit: EXPORT_LIMIT });
  const columns = [
    { key: 'sku', header: 'SKU' },
    { key: 'nombre', header: 'Producto' },
    { key: 'categoria', header: 'Categoría' },
    { key: 'stockConsolidado', header: 'Stock Consolidado' },
    { key: 'stockMinimo', header: 'Stock Mínimo' },
    { key: 'precioCompra', header: 'Precio Compra' },
    { key: 'precioVenta', header: 'Precio Venta' },
    { key: 'activo', header: 'Activo' }
  ];

  const rows = result.data.map((p) => ({
    sku: p.sku,
    nombre: p.nombre,
    categoria: p.categoria ? p.categoria.nombre : '',
    stockConsolidado: p.stockConsolidado,
    stockMinimo: p.stockMinimo,
    precioCompra: Number(p.precioCompra).toFixed(2),
    precioVenta: Number(p.precioVenta).toFixed(2),
    activo: p.activo ? 'Sí' : 'No'
  }));

  return { filename: 'inventario_consolidado.csv', csv: buildCsv(columns, rows) };
};

/**
 * Genera el CSV del inventario detallado por ubicación.
 */
const exportarInventarioDetallado = async (filters = {}) => {
  const result = await inventarioService.listarInventario({ ...filters, page: 1, limit: EXPORT_LIMIT });
  const columns = [
    { key: 'sku', header: 'SKU' },
    { key: 'nombre', header: 'Producto' },
    { key: 'almacen', header: 'Almacén' },
    { key: 'ubicacion', header: 'Ubicación' },
    { key: 'cantidad', header: 'Cantidad' }
  ];

  const rows = result.data.map((inv) => ({
    sku: inv.producto ? inv.producto.sku : '',
    nombre: inv.producto ? inv.producto.nombre : '',
    almacen: inv.ubicacion && inv.ubicacion.almacen ? inv.ubicacion.almacen.nombre : '',
    ubicacion: inv.ubicacion ? inv.ubicacion.codigo : '',
    cantidad: inv.cantidad
  }));

  return { filename: 'inventario_detallado.csv', csv: buildCsv(columns, rows) };
};

/**
 * Genera el CSV del historial de Kardex, con filtros opcionales.
 */
const exportarKardex = async (filters = {}) => {
  const result = await kardexService.listarKardex({ ...filters, page: 1, limit: EXPORT_LIMIT });
  const columns = [
    { key: 'fecha', header: 'Fecha' },
    { key: 'folio', header: 'Folio' },
    { key: 'sku', header: 'SKU' },
    { key: 'producto', header: 'Producto' },
    { key: 'ubicacion', header: 'Ubicación' },
    { key: 'tipoMovimiento', header: 'Tipo de Movimiento' },
    { key: 'cantidad', header: 'Cantidad' },
    { key: 'stockAnterior', header: 'Stock Anterior' },
    { key: 'stockNuevo', header: 'Stock Nuevo' },
    { key: 'costoUnitario', header: 'Costo Unitario' },
    { key: 'usuario', header: 'Usuario' }
  ];

  const rows = result.data.map((k) => ({
    fecha: k.fecha ? new Date(k.fecha).toISOString() : '',
    folio: k.folio,
    sku: k.producto ? k.producto.sku : '',
    producto: k.producto ? k.producto.nombre : '',
    ubicacion: k.ubicacion ? k.ubicacion.codigo : '',
    tipoMovimiento: k.tipoMovimiento,
    cantidad: k.cantidad,
    stockAnterior: k.stockAnterior,
    stockNuevo: k.stockNuevo,
    costoUnitario: Number(k.costoUnitario).toFixed(2),
    usuario: k.usuario ? `${k.usuario.nombre} ${k.usuario.apellido}` : ''
  }));

  return { filename: 'kardex.csv', csv: buildCsv(columns, rows) };
};

/**
 * Genera el CSV de movimientos de un tipo específico (entradas, salidas o transferencias).
 * @param {string} tipo 'entradas' | 'salidas' | 'transferencias'
 * @param {Object} filters Filtros de búsqueda
 */
const exportarMovimientos = async (tipo, filters = {}) => {
  const params = { ...filters, page: 1, limit: EXPORT_LIMIT };

  if (tipo === 'entradas') {
    const result = await entradaService.listarEntradas(params);
    const columns = [
      { key: 'codigo', header: 'Folio' },
      { key: 'fecha', header: 'Fecha' },
      { key: 'proveedor', header: 'Proveedor' },
      { key: 'usuario', header: 'Usuario' },
      { key: 'total', header: 'Total' }
    ];
    const rows = result.data.map((e) => ({
      codigo: e.codigo,
      fecha: e.fechaEntrada ? new Date(e.fechaEntrada).toISOString() : '',
      proveedor: e.proveedor ? e.proveedor.razonSocial : '',
      usuario: e.usuario ? `${e.usuario.nombre} ${e.usuario.apellido}` : '',
      total: Number(e.total).toFixed(2)
    }));
    return { filename: 'entradas.csv', csv: buildCsv(columns, rows) };
  }

  if (tipo === 'salidas') {
    const result = await salidaService.listarSalidas(params);
    const columns = [
      { key: 'codigo', header: 'Folio' },
      { key: 'fecha', header: 'Fecha' },
      { key: 'tipoMovimiento', header: 'Tipo' },
      { key: 'usuario', header: 'Usuario' },
      { key: 'total', header: 'Total Valorizado' }
    ];
    const rows = result.data.map((s) => ({
      codigo: s.codigo,
      fecha: s.fechaSalida ? new Date(s.fechaSalida).toISOString() : '',
      tipoMovimiento: s.tipoMovimiento,
      usuario: s.usuario ? `${s.usuario.nombre} ${s.usuario.apellido}` : '',
      total: Number(s.totalValorizado).toFixed(2)
    }));
    return { filename: 'salidas.csv', csv: buildCsv(columns, rows) };
  }

  if (tipo === 'transferencias') {
    const result = await transferenciaService.listarTransferencias(params);
    const columns = [
      { key: 'codigo', header: 'Folio' },
      { key: 'fecha', header: 'Fecha' },
      { key: 'usuario', header: 'Usuario' }
    ];
    const rows = result.data.map((tr) => ({
      codigo: tr.codigo,
      fecha: tr.fechaTransferencia ? new Date(tr.fechaTransferencia).toISOString() : '',
      usuario: tr.usuario ? `${tr.usuario.nombre} ${tr.usuario.apellido}` : ''
    }));
    return { filename: 'transferencias.csv', csv: buildCsv(columns, rows) };
  }

  throw buildError('Tipo de movimiento inválido. Use entradas, salidas o transferencias.', 400);
};

/**
 * Genera el CSV de las alertas activas de stock.
 */
const exportarAlertas = async () => {
  const alertas = await db.Alerta.findAll({
    where: { leida: false },
    include: [{ model: db.Producto, as: 'producto', attributes: ['sku', 'nombre', 'stockMinimo'] }],
    order: [['id', 'DESC']]
  });

  const columns = [
    { key: 'sku', header: 'SKU' },
    { key: 'producto', header: 'Producto' },
    { key: 'mensaje', header: 'Mensaje' },
    { key: 'fecha', header: 'Fecha' }
  ];

  const rows = alertas.map((a) => ({
    sku: a.producto ? a.producto.sku : '',
    producto: a.producto ? a.producto.nombre : '',
    mensaje: a.mensaje,
    fecha: a.createdAt ? new Date(a.createdAt).toISOString() : ''
  }));

  return { filename: 'alertas_activas.csv', csv: buildCsv(columns, rows) };
};

module.exports = {
  exportarInventarioConsolidado,
  exportarInventarioDetallado,
  exportarKardex,
  exportarMovimientos,
  exportarAlertas
};
