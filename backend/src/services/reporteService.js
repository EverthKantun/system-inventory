const db = require('../models');

const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

const parseDateRange = (fechaInicio, fechaFin) => {
  const range = {};
  if (fechaInicio) range[db.Sequelize.Op.gte] = new Date(fechaInicio);
  if (fechaFin) range[db.Sequelize.Op.lte] = new Date(fechaFin);
  return Object.keys(range).length > 0 ? range : null;
};

/**
 * Reporte de valorización de inventario: cantidad y valor (costo/venta) por producto.
 * Puede filtrarse por almacén.
 * @param {Object} filters Filtros de búsqueda
 */
const reporteValorizado = async (filters = {}) => {
  const { almacenId } = filters;
  const locationWhere = {};
  if (almacenId) locationWhere.almacenId = Number(almacenId);

  const inventarios = await db.Inventario.findAll({
    include: [
      {
        model: db.Producto,
        as: 'producto',
        attributes: ['id', 'sku', 'nombre', 'precioCompra', 'precioVenta', 'stockMinimo', 'activo']
      },
      {
        model: db.Ubicacion,
        as: 'ubicacion',
        where: Object.keys(locationWhere).length ? locationWhere : undefined,
        attributes: ['id', 'codigo', 'almacenId'],
        include: [{ model: db.Almacen, as: 'almacen', attributes: ['id', 'nombre'] }]
      }
    ]
  });

  const porProducto = new Map();

  for (const inv of inventarios) {
    const prod = inv.producto;
    if (!prod) continue;

    if (!porProducto.has(prod.id)) {
      porProducto.set(prod.id, {
        productoId: prod.id,
        sku: prod.sku,
        nombre: prod.nombre,
        precioCompra: Number(prod.precioCompra),
        precioVenta: Number(prod.precioVenta),
        activo: prod.activo,
        cantidad: 0,
        valorCosto: 0,
        valorVenta: 0
      });
    }

    const acc = porProducto.get(prod.id);
    acc.cantidad += Number(inv.cantidad);
    acc.valorCosto += Number(inv.cantidad) * Number(prod.precioCompra);
    acc.valorVenta += Number(inv.cantidad) * Number(prod.precioVenta);
  }

  const detalle = Array.from(porProducto.values())
    .map((item) => ({ ...item, valorCosto: round2(item.valorCosto), valorVenta: round2(item.valorVenta) }))
    .sort((a, b) => b.valorCosto - a.valorCosto);

  const totales = detalle.reduce((acc, item) => {
    acc.cantidadTotal += item.cantidad;
    acc.valorCostoTotal += item.valorCosto;
    acc.valorVentaTotal += item.valorVenta;
    return acc;
  }, { cantidadTotal: 0, valorCostoTotal: 0, valorVentaTotal: 0 });

  totales.valorCostoTotal = round2(totales.valorCostoTotal);
  totales.valorVentaTotal = round2(totales.valorVentaTotal);

  return {
    success: true,
    data: { detalle, totales }
  };
};

/**
 * Reporte de productos activos cuyo stock consolidado está en o por debajo del mínimo.
 */
const reporteStockBajo = async () => {
  const productos = await db.Producto.findAll({
    where: { activo: true },
    attributes: [
      'id', 'sku', 'nombre', 'stockMinimo', 'precioCompra',
      [
        db.Sequelize.literal('(SELECT COALESCE(SUM(cantidad), 0) FROM inventarios WHERE inventarios.producto_id = Producto.id)'),
        'stockConsolidado'
      ]
    ],
    include: [{ model: db.Categoria, as: 'categoria', attributes: ['id', 'nombre'] }],
    order: [['id', 'ASC']]
  });

  const data = productos
    .map((p) => p.toJSON())
    .map((p) => ({ ...p, stockConsolidado: Number(p.stockConsolidado) }))
    .filter((p) => p.stockConsolidado <= p.stockMinimo);

  return { success: true, data };
};

/**
 * Reporte de movimientos (entradas, salidas, transferencias) en un rango de fechas.
 * @param {Object} filters Filtros de fecha
 */
const reporteMovimientos = async (filters = {}) => {
  const { fechaInicio, fechaFin } = filters;

  const entradaWhere = {};
  const salidaWhere = {};
  const transferenciaWhere = {};

  const rango = parseDateRange(fechaInicio, fechaFin);
  if (rango) {
    entradaWhere.fechaEntrada = rango;
    salidaWhere.fechaSalida = rango;
    transferenciaWhere.fechaTransferencia = rango;
  }

  const [entradas, salidas, transferencias] = await Promise.all([
    db.Entrada.findAll({ where: entradaWhere, attributes: ['id', 'total'] }),
    db.Salida.findAll({ where: salidaWhere, attributes: ['id', 'totalValorizado', 'tipoMovimiento'] }),
    db.Transferencia.findAll({ where: transferenciaWhere, attributes: ['id'] })
  ]);

  const entradasTotal = entradas.reduce((sum, e) => sum + Number(e.total), 0);
  const salidasTotal = salidas.reduce((sum, s) => sum + Number(s.totalValorizado), 0);

  const salidasPorTipo = {};
  for (const s of salidas) {
    salidasPorTipo[s.tipoMovimiento] = (salidasPorTipo[s.tipoMovimiento] || 0) + 1;
  }

  return {
    success: true,
    data: {
      rango: { fechaInicio: fechaInicio || null, fechaFin: fechaFin || null },
      entradas: { cantidad: entradas.length, total: round2(entradasTotal) },
      salidas: { cantidad: salidas.length, total: round2(salidasTotal), porTipo: salidasPorTipo },
      transferencias: { cantidad: transferencias.length }
    }
  };
};

/**
 * Reporte de existencias físicas y valor de inventario agrupado por almacén.
 */
const reporteExistenciasPorAlmacen = async () => {
  const almacenes = await db.Almacen.findAll({
    attributes: ['id', 'nombre', 'activo'],
    include: [
      {
        model: db.Ubicacion,
        as: 'ubicaciones',
        attributes: ['id'],
        include: [
          {
            model: db.Inventario,
            as: 'inventarios',
            attributes: ['cantidad'],
            include: [{ model: db.Producto, as: 'producto', attributes: ['precioCompra'] }]
          }
        ]
      }
    ],
    order: [['id', 'ASC']]
  });

  const data = almacenes.map((almacen) => {
    let piezas = 0;
    let valor = 0;
    for (const ubicacion of almacen.ubicaciones || []) {
      for (const inv of ubicacion.inventarios || []) {
        piezas += Number(inv.cantidad);
        valor += Number(inv.cantidad) * Number(inv.producto ? inv.producto.precioCompra : 0);
      }
    }
    return {
      almacenId: almacen.id,
      nombre: almacen.nombre,
      activo: almacen.activo,
      piezasTotales: piezas,
      valorTotal: round2(valor)
    };
  });

  return { success: true, data };
};

module.exports = {
  reporteValorizado,
  reporteStockBajo,
  reporteMovimientos,
  reporteExistenciasPorAlmacen
};
