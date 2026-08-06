const db = require('../models');

const buildError = (message, statusCode = 500) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

/**
 * Incrementa o decrementa la existencia de un producto en una ubicación.
 * @param {number} productoId ID del producto
 * @param {number} ubicacionId ID de la ubicación
 * @param {number} cantidadDiff Cambio en la cantidad (positivo para entrada, negativo para salida)
 * @param {Object} [transaction] Transacción de Sequelize
 */
const actualizarStock = async (productoId, ubicacionId, cantidadDiff, transaction) => {
  const producto = await db.Producto.findByPk(productoId, { transaction });
  if (!producto) throw buildError('Producto no encontrado.', 404);
  if (!producto.activo) throw buildError(`El producto ${producto.nombre} está inactivo.`, 400);

  const ubicacion = await db.Ubicacion.findByPk(ubicacionId, {
    include: [{ model: db.Almacen, as: 'almacen' }],
    transaction
  });
  if (!ubicacion) throw buildError('Ubicación no encontrada.', 404);
  if (!ubicacion.activo) throw buildError(`La ubicación ${ubicacion.codigo} está inactiva.`, 400);
  if (!ubicacion.almacen || !ubicacion.almacen.activo) {
    throw buildError(`El almacén asociado a la ubicación ${ubicacion.codigo} está inactivo o no existe.`, 400);
  }

  // Buscar registro de inventario existente
  let inventario = await db.Inventario.findOne({
    where: { productoId, ubicacionId },
    lock: transaction ? transaction.LOCK.UPDATE : false,
    transaction
  });

  if (!inventario) {
    // Si no existe y pretendemos restar, arrojar error
    if (cantidadDiff < 0) {
      throw buildError(`Stock insuficiente para el producto ${producto.nombre} en la ubicación ${ubicacion.codigo}. Stock actual: 0, solicitado: ${Math.abs(cantidadDiff)}.`, 400);
    }
    // Crear registro
    inventario = await db.Inventario.create({
      productoId,
      ubicacionId,
      cantidad: cantidadDiff
    }, { transaction });
  } else {
    const nuevaCantidad = Number(inventario.cantidad) + Number(cantidadDiff);
    if (nuevaCantidad < 0) {
      throw buildError(`Stock insuficiente para el producto ${producto.nombre} en la ubicación ${ubicacion.codigo}. Stock actual: ${inventario.cantidad}, solicitado: ${Math.abs(cantidadDiff)}.`, 400);
    }
    inventario.cantidad = nuevaCantidad;
    await inventario.save({ transaction });
  }

  return inventario;
};

/**
 * Obtiene la existencia total consolidada de un producto sumando todas sus ubicaciones.
 * @param {number} productoId ID del producto
 * @param {Object} [transaction] Transacción de Sequelize
 */
const obtenerStockConsolidado = async (productoId, transaction) => {
  const total = await db.Inventario.sum('cantidad', {
    where: { productoId },
    transaction
  });
  return total || 0;
};

/**
 * Obtiene las existencias de inventario por ubicación física, con filtros.
 * @param {Object} filters Filtros de búsqueda
 */
const listarInventario = async (filters = {}) => {
  const { almacenId, ubicacionId, productoId, q, page = 1, limit = 20 } = filters;
  const where = {};
  const productWhere = {};
  const locationWhere = {};

  if (productoId) where.productoId = Number(productoId);
  if (ubicacionId) where.ubicacionId = Number(ubicacionId);
  
  if (almacenId) {
    locationWhere.almacenId = Number(almacenId);
  }

  if (q) {
    productWhere[db.Sequelize.Op.or] = [
      { nombre: { [db.Sequelize.Op.like]: `%${String(q).trim()}%` } },
      { sku: { [db.Sequelize.Op.like]: `%${String(q).trim()}%` } }
    ];
  }

  const offset = (Number(page) - 1) * Number(limit);
  const { count, rows } = await db.Inventario.findAndCountAll({
    where,
    include: [
      {
        model: db.Producto,
        as: 'producto',
        where: Object.keys(productWhere).length > 0 ? productWhere : undefined,
        attributes: ['id', 'sku', 'nombre', 'precioCompra', 'precioVenta', 'stockMinimo']
      },
      {
        model: db.Ubicacion,
        as: 'ubicacion',
        where: Object.keys(locationWhere).length > 0 ? locationWhere : undefined,
        include: [{ model: db.Almacen, as: 'almacen', attributes: ['id', 'nombre'] }]
      }
    ],
    order: [['id', 'ASC']],
    limit: Number(limit),
    offset
  });

  return {
    success: true,
    data: rows,
    pagination: {
      total: count,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(count / Number(limit)) || 1
    }
  };
};

/**
 * Obtiene el inventario consolidado por producto.
 * @param {Object} filters Filtros de búsqueda
 */
const listarConsolidado = async (filters = {}) => {
  const { q, page = 1, limit = 20 } = filters;
  const where = {};

  if (q) {
    where[db.Sequelize.Op.or] = [
      { nombre: { [db.Sequelize.Op.like]: `%${String(q).trim()}%` } },
      { sku: { [db.Sequelize.Op.like]: `%${String(q).trim()}%` } }
    ];
  }

  const offset = (Number(page) - 1) * Number(limit);
  
  // Consulta directa para optimizar y obtener total consolidado por producto
  const { count, rows } = await db.Producto.findAndCountAll({
    where,
    attributes: [
      'id', 'sku', 'nombre', 'precioCompra', 'precioVenta', 'stockMinimo', 'activo',
      [
        db.Sequelize.literal('(SELECT COALESCE(SUM(cantidad), 0) FROM inventarios WHERE inventarios.producto_id = Producto.id)'),
        'stockConsolidado'
      ]
    ],
    include: [{ model: db.Categoria, as: 'categoria', attributes: ['id', 'nombre'] }],
    order: [['id', 'ASC']],
    limit: Number(limit),
    offset
  });

  const formattedRows = rows.map(r => {
    const json = r.toJSON();
    return {
      ...json,
      stockConsolidado: Number(json.stockConsolidado)
    };
  });

  return {
    success: true,
    data: formattedRows,
    pagination: {
      total: count,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(count / Number(limit)) || 1
    }
  };
};

module.exports = {
  actualizarStock,
  obtenerStockConsolidado,
  listarInventario,
  listarConsolidado
};
