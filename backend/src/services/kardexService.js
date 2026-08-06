const db = require('../models');

const buildError = (message, statusCode = 500) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

/**
 * Registra un movimiento en el Kardex.
 * @param {Object} payload Datos del movimiento
 * @param {number} payload.productoId ID del producto
 * @param {number} payload.ubicacionId ID de la ubicación
 * @param {string} payload.tipoMovimiento Tipo de movimiento (ej. 'Compra', 'Venta', 'Transferencia Origen', etc.)
 * @param {number} payload.referenciaId ID de la entidad de referencia (Entrada, Salida, Transferencia)
 * @param {string} payload.referenciaTipo Tipo de referencia ('Entrada', 'Salida', 'Transferencia')
 * @param {number} payload.cantidad Cantidad del movimiento (puede ser negativa o positiva)
 * @param {number} payload.saldoCantidad Cantidad restante después del movimiento
 * @param {number} payload.costoUnitario Costo unitario del producto al momento del movimiento
 * @param {Object} [transaction] Transacción de Sequelize
 */
const registrarMovimiento = async (payload, transaction) => {
  const { productoId, ubicacionId, tipoMovimiento, referenciaId, referenciaTipo, cantidad, saldoCantidad, costoUnitario } = payload;
  
  return await db.Kardex.create({
    productoId,
    ubicacionId,
    tipoMovimiento,
    referenciaId,
    referenciaTipo,
    cantidad,
    saldoCantidad,
    costoUnitario,
    fecha: new Date()
  }, { transaction });
};

/**
 * Obtiene el Kardex de un producto específico.
 * @param {number} productoId ID del producto
 * @param {Object} query Filtros y paginación
 */
const obtenerKardexPorProducto = async (productoId, query = {}) => {
  const { page = 1, limit = 20 } = query;
  const offset = (Number(page) - 1) * Number(limit);

  const { count, rows } = await db.Kardex.findAndCountAll({
    where: { productoId },
    include: [
      { 
        model: db.Producto, 
        as: 'producto',
        attributes: ['id', 'sku', 'nombre', 'precioCompra', 'precioVenta']
      },
      { 
        model: db.Ubicacion, 
        as: 'ubicacion',
        include: [{ model: db.Almacen, as: 'almacen', attributes: ['id', 'nombre'] }]
      }
    ],
    order: [['id', 'DESC']],
    limit: Number(limit),
    offset
  });

  const formattedRows = await enriqueceKardex(rows);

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

/**
 * Lista general de movimientos del Kardex con filtros.
 * @param {Object} query Filtros y paginación
 */
const listarKardex = async (query = {}) => {
  const { productoId, ubicacionId, tipoMovimiento, fechaInicio, fechaFin, page = 1, limit = 20 } = query;
  const where = {};

  if (productoId) where.productoId = Number(productoId);
  if (ubicacionId) where.ubicacionId = Number(ubicacionId);
  if (tipoMovimiento) where.tipoMovimiento = tipoMovimiento;

  if (fechaInicio || fechaFin) {
    where.fecha = {};
    if (fechaInicio) {
      where.fecha[db.Sequelize.Op.gte] = new Date(fechaInicio);
    }
    if (fechaFin) {
      where.fecha[db.Sequelize.Op.lte] = new Date(fechaFin);
    }
  }

  const offset = (Number(page) - 1) * Number(limit);
  const { count, rows } = await db.Kardex.findAndCountAll({
    where,
    include: [
      { 
        model: db.Producto, 
        as: 'producto',
        attributes: ['id', 'sku', 'nombre', 'precioCompra', 'precioVenta']
      },
      { 
        model: db.Ubicacion, 
        as: 'ubicacion',
        include: [{ model: db.Almacen, as: 'almacen', attributes: ['id', 'nombre'] }]
      }
    ],
    order: [['id', 'DESC']],
    limit: Number(limit),
    offset
  });

  const formattedRows = await enriqueceKardex(rows);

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

/**
 * Helper para obtener detalles adicionales del folio y usuario de la referencia del Kardex.
 */
const enriqueceKardex = async (kardexRows) => {
  const results = [];
  
  for (const row of kardexRows) {
    const data = row.toJSON();
    let folio = '';
    let usuario = null;

    try {
      if (data.referenciaTipo === 'Entrada') {
        const ent = await db.Entrada.findByPk(data.referenciaId, {
          include: [{ model: db.Usuario, as: 'usuario', attributes: ['id', 'nombre', 'apellido', 'email'] }]
        });
        if (ent) {
          folio = ent.codigo;
          usuario = ent.usuario;
        }
      } else if (data.referenciaTipo === 'Salida') {
        const sal = await db.Salida.findByPk(data.referenciaId, {
          include: [{ model: db.Usuario, as: 'usuario', attributes: ['id', 'nombre', 'apellido', 'email'] }]
        });
        if (sal) {
          folio = sal.codigo;
          usuario = sal.usuario;
        }
      } else if (data.referenciaTipo === 'Transferencia') {
        const tra = await db.Transferencia.findByPk(data.referenciaId, {
          include: [{ model: db.Usuario, as: 'usuario', attributes: ['id', 'nombre', 'apellido', 'email'] }]
        });
        if (tra) {
          folio = tra.codigo;
          usuario = tra.usuario;
        }
      }
    } catch (e) {
      // Ignorar errores al cargar relaciones huérfanas
    }

    results.push({
      id: data.id,
      productoId: data.productoId,
      producto: data.producto,
      ubicacionId: data.ubicacionId,
      ubicacion: data.ubicacion,
      tipoMovimiento: data.tipoMovimiento,
      referenciaId: data.referenciaId,
      referenciaTipo: data.referenciaTipo,
      folio,
      usuario,
      cantidad: data.cantidad,
      stockAnterior: Number(data.saldoCantidad) - Number(data.cantidad),
      stockNuevo: Number(data.saldoCantidad),
      costoUnitario: Number(data.costoUnitario),
      fecha: data.fecha,
      createdAt: data.createdAt
    });
  }

  return results;
};

module.exports = {
  registrarMovimiento,
  obtenerKardexPorProducto,
  listarKardex
};
