const db = require('../models');

const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

const inicioDelDia = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

const inicioDelMes = () => {
  const d = new Date();
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
};

/**
 * Construye el conjunto de KPIs principales del sistema para el panel de control.
 */
const obtenerResumenDashboard = async () => {
  const hoy = inicioDelDia();
  const inicioMes = inicioDelMes();

  const [
    totalProductosActivos,
    stockConsolidadoTotal,
    alertasActivas,
    productos,
    entradasHoy,
    salidasHoy,
    transferenciasHoy,
    entradasMes,
    salidasMes,
    transferenciasMes
  ] = await Promise.all([
    db.Producto.count({ where: { activo: true } }),
    db.Inventario.sum('cantidad'),
    db.Alerta.count({ where: { leida: false } }),
    db.Producto.findAll({
      where: { activo: true },
      attributes: [
        'id', 'sku', 'nombre', 'stockMinimo', 'precioCompra',
        [
          db.Sequelize.literal('(SELECT COALESCE(SUM(cantidad), 0) FROM inventarios WHERE inventarios.producto_id = Producto.id)'),
          'stockConsolidado'
        ]
      ]
    }),
    db.Entrada.findAll({ where: { fechaEntrada: { [db.Sequelize.Op.gte]: hoy } }, attributes: ['id', 'total'] }),
    db.Salida.findAll({ where: { fechaSalida: { [db.Sequelize.Op.gte]: hoy } }, attributes: ['id', 'totalValorizado'] }),
    db.Transferencia.count({ where: { fechaTransferencia: { [db.Sequelize.Op.gte]: hoy } } }),
    db.Entrada.findAll({ where: { fechaEntrada: { [db.Sequelize.Op.gte]: inicioMes } }, attributes: ['id', 'total'] }),
    db.Salida.findAll({ where: { fechaSalida: { [db.Sequelize.Op.gte]: inicioMes } }, attributes: ['id', 'totalValorizado'] }),
    db.Transferencia.count({ where: { fechaTransferencia: { [db.Sequelize.Op.gte]: inicioMes } } })
  ]);

  // Valor total del inventario (a costo) y detección de productos en stock bajo
  const productosJson = productos.map((p) => {
    const json = p.toJSON();
    return { ...json, stockConsolidado: Number(json.stockConsolidado) };
  });

  const valorTotalInventario = productosJson.reduce(
    (sum, p) => sum + (p.stockConsolidado * Number(p.precioCompra)),
    0
  );

  const productosStockBajo = productosJson
    .filter((p) => p.stockConsolidado <= p.stockMinimo)
    .sort((a, b) => (a.stockConsolidado - a.stockMinimo) - (b.stockConsolidado - b.stockMinimo))
    .slice(0, 5)
    .map((p) => ({
      productoId: p.id,
      sku: p.sku,
      nombre: p.nombre,
      stockConsolidado: p.stockConsolidado,
      stockMinimo: p.stockMinimo
    }));

  const sumaTotal = (registros, campo) => registros.reduce((sum, r) => sum + Number(r[campo]), 0);

  return {
    success: true,
    data: {
      totalProductosActivos,
      stockConsolidadoTotal: Number(stockConsolidadoTotal) || 0,
      valorTotalInventario: round2(valorTotalInventario),
      alertasActivas,
      productosStockBajo,
      movimientosHoy: {
        entradas: { cantidad: entradasHoy.length, total: round2(sumaTotal(entradasHoy, 'total')) },
        salidas: { cantidad: salidasHoy.length, total: round2(sumaTotal(salidasHoy, 'totalValorizado')) },
        transferencias: { cantidad: transferenciasHoy }
      },
      movimientosMes: {
        entradas: { cantidad: entradasMes.length, total: round2(sumaTotal(entradasMes, 'total')) },
        salidas: { cantidad: salidasMes.length, total: round2(sumaTotal(salidasMes, 'totalValorizado')) },
        transferencias: { cantidad: transferenciasMes }
      }
    }
  };
};

module.exports = {
  obtenerResumenDashboard
};
