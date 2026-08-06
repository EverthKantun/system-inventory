const db = require('../models');
const inventarioService = require('./inventarioService');
const kardexService = require('./kardexService');
const alertService = require('./alertService');
const auditService = require('./auditService');

const buildError = (message, statusCode = 500) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

/**
 * Registra una nueva entrada de inventario de forma transaccional.
 * @param {Object} payload Datos de la entrada
 * @param {number} payload.proveedorId ID del proveedor
 * @param {string} payload.tipoComprobante Tipo de comprobante (ej. 'Factura', 'Nota de Entrada')
 * @param {string} payload.numeroComprobante Número del comprobante
 * @param {string} [payload.observaciones] Observaciones adicionales
 * @param {Array} payload.detalles Lista de detalles de productos
 * @param {number} payload.detalles[].productoId ID del producto
 * @param {number} payload.detalles[].ubicacionId ID de la ubicación
 * @param {number} payload.detalles[].cantidad Cantidad ingresada
 * @param {number} payload.detalles[].precioUnitario Precio unitario de compra
 * @param {number} usuarioId ID del usuario ejecutor
 * @param {string|null} ipAddress IP del cliente
 */
const registrarEntrada = async (payload, usuarioId, ipAddress) => {
  const t = await db.sequelize.transaction();

  try {
    // 1. Validar proveedor
    const proveedor = await db.Proveedor.findByPk(payload.proveedorId, { transaction: t });
    if (!proveedor) throw buildError('Proveedor no encontrado.', 400);
    if (!proveedor.activo) throw buildError('El proveedor especificado está inactivo.', 400);

    // 2. Validar usuario responsable
    const usuario = await db.Usuario.findByPk(usuarioId, { transaction: t });
    if (!usuario) throw buildError('Usuario no encontrado.', 400);
    if (!usuario.activo) throw buildError('El usuario responsable está inactivo.', 400);

    if (!payload.detalles || payload.detalles.length === 0) {
      throw buildError('La entrada debe contener al menos un detalle de producto.', 400);
    }

    // 3. Generar Folio Automático Incremental
    const lastRecord = await db.Entrada.findOne({
      order: [['id', 'DESC']],
      lock: t.LOCK.UPDATE,
      transaction: t
    });

    let nextNum = 1;
    if (lastRecord && lastRecord.codigo) {
      const match = lastRecord.codigo.match(/\d+$/);
      if (match) {
        nextNum = parseInt(match[0], 10) + 1;
      }
    }
    const codigo = `ENT-${String(nextNum).padStart(6, '0')}`;

    // 4. Calcular el total y realizar validaciones previas de detalles
    let totalCalculado = 0;
    const detallesProcesar = [];

    for (const item of payload.detalles) {
      const productoId = Number(item.productoId);
      const ubicacionId = Number(item.ubicacionId);
      const cantidad = Number(item.cantidad);
      const precioUnitario = Number(item.precioUnitario);

      if (!productoId || !ubicacionId || cantidad <= 0 || precioUnitario < 0) {
        throw buildError('Los campos de detalle (productoId, ubicacionId, cantidad, precioUnitario) son inválidos.', 400);
      }

      // Validar producto
      const producto = await db.Producto.findByPk(productoId, { transaction: t });
      if (!producto) throw buildError(`El producto con ID ${productoId} no existe.`, 400);
      if (!producto.activo) throw buildError(`El producto ${producto.nombre} está inactivo.`, 400);

      // Validar ubicación y almacén
      const ubicacion = await db.Ubicacion.findByPk(ubicacionId, {
        include: [{ model: db.Almacen, as: 'almacen' }],
        transaction: t
      });
      if (!ubicacion) throw buildError(`La ubicación con ID ${ubicacionId} no existe.`, 400);
      if (!ubicacion.activo) throw buildError(`La ubicación ${ubicacion.codigo} está inactiva.`, 400);
      if (!ubicacion.almacen || !ubicacion.almacen.activo) {
        throw buildError(`El almacén asociado a la ubicación ${ubicacion.codigo} está inactivo.`, 400);
      }

      const subtotal = cantidad * precioUnitario;
      totalCalculado += subtotal;

      detallesProcesar.push({
        productoId,
        ubicacionId,
        cantidad,
        precioUnitario,
        producto,
        ubicacion
      });
    }

    // 5. Crear cabecera de entrada
    const entrada = await db.Entrada.create({
      codigo,
      proveedorId: payload.proveedorId,
      usuarioId,
      fechaEntrada: new Date(),
      tipoComprobante: payload.tipoComprobante,
      numeroComprobante: payload.numeroComprobante,
      total: totalCalculado,
      observaciones: payload.observaciones
    }, { transaction: t });

    // 6. Procesar detalles y actualizar stock, costos, Kardex y alertas
    for (const detail of detallesProcesar) {
      // Registrar DetalleEntrada
      await db.DetalleEntrada.create({
        entradaId: entrada.id,
        productoId: detail.productoId,
        ubicacionId: detail.ubicacionId,
        cantidad: detail.cantidad,
        precioUnitario: detail.precioUnitario
      }, { transaction: t });

      // Calcular stock consolidado previo del producto para costo promedio ponderado
      const stockPrevio = await db.Inventario.sum('cantidad', {
        where: { productoId: detail.productoId },
        transaction: t
      }) || 0;

      // Actualizar stock físico en ubicación
      const inventarioActualizado = await inventarioService.actualizarStock(
        detail.productoId,
        detail.ubicacionId,
        detail.cantidad,
        t
      );

      // Calcular e importar Costo Promedio Ponderado en Producto
      let nuevoCosto = detail.precioUnitario;
      if (stockPrevio > 0) {
        nuevoCosto = ((Number(stockPrevio) * Number(detail.producto.precioCompra)) + (Number(detail.cantidad) * Number(detail.precioUnitario))) / (Number(stockPrevio) + Number(detail.cantidad));
      }
      nuevoCosto = Math.round(nuevoCosto * 100) / 100;

      await detail.producto.update({ precioCompra: nuevoCosto }, { transaction: t });

      // Registrar movimiento en el Kardex
      await kardexService.registrarMovimiento({
        productoId: detail.productoId,
        ubicacionId: detail.ubicacionId,
        tipoMovimiento: 'Entrada',
        referenciaId: entrada.id,
        referenciaTipo: 'Entrada',
        cantidad: detail.cantidad,
        saldoCantidad: inventarioActualizado.cantidad,
        costoUnitario: detail.precioUnitario
      }, t);

      // Verificar y actualizar alertas de stock
      await alertService.verificarYActualizarAlertas(detail.productoId, t);
    }

    // 7. Registrar bitácora de auditoría
    await auditService.registrar({
      usuarioId,
      accion: 'REGISTRAR_ENTRADA',
      tablaAfectada: 'entradas',
      registroId: entrada.id,
      detalle: `Entrada registrada con folio ${codigo} y un total de ${totalCalculado.toFixed(2)}.`,
      ipAddress
    }, t);

    await t.commit();

    // Devolver entrada completa
    const entradaCompleta = await db.Entrada.findByPk(entrada.id, {
      include: [
        { model: db.Proveedor, as: 'proveedor', attributes: ['id', 'razonSocial', 'rfc'] },
        { model: db.Usuario, as: 'usuario', attributes: ['id', 'nombre', 'apellido', 'email'] },
        { 
          model: db.DetalleEntrada, 
          as: 'detalles',
          include: [
            { model: db.Producto, as: 'producto', attributes: ['id', 'sku', 'nombre'] },
            { model: db.Ubicacion, as: 'ubicacion', attributes: ['id', 'codigo'] }
          ]
        }
      ]
    });

    return {
      success: true,
      message: 'Entrada de inventario registrada con éxito.',
      data: entradaCompleta
    };

  } catch (error) {
    await t.rollback();
    throw error;
  }
};

/**
 * Obtiene el detalle de una entrada por ID.
 * @param {number} id ID de la entrada
 */
const obtenerEntrada = async (id) => {
  const entrada = await db.Entrada.findByPk(id, {
    include: [
      { model: db.Proveedor, as: 'proveedor', attributes: ['id', 'razonSocial', 'rfc'] },
      { model: db.Usuario, as: 'usuario', attributes: ['id', 'nombre', 'apellido', 'email'] },
      { 
        model: db.DetalleEntrada, 
        as: 'detalles',
        include: [
          { model: db.Producto, as: 'producto', attributes: ['id', 'sku', 'nombre', 'precioCompra'] },
          { model: db.Ubicacion, as: 'ubicacion', attributes: ['id', 'codigo'], include: [{ model: db.Almacen, as: 'almacen', attributes: ['id', 'nombre'] }] }
        ]
      }
    ]
  });

  if (!entrada) throw buildError('Entrada no encontrada.', 404);

  return {
    success: true,
    data: entrada
  };
};

/**
 * Lista las entradas de inventario registradas, con filtros.
 * @param {Object} query Filtros y paginación
 */
const listarEntradas = async (query = {}) => {
  const { q, proveedorId, fechaInicio, fechaFin, page = 1, limit = 20 } = query;
  const where = {};

  if (proveedorId) where.proveedorId = Number(proveedorId);

  if (q) {
    where[db.Sequelize.Op.or] = [
      { codigo: { [db.Sequelize.Op.like]: `%${String(q).trim()}%` } },
      { numeroComprobante: { [db.Sequelize.Op.like]: `%${String(q).trim()}%` } }
    ];
  }

  if (fechaInicio || fechaFin) {
    where.fechaEntrada = {};
    if (fechaInicio) where.fechaEntrada[db.Sequelize.Op.gte] = new Date(fechaInicio);
    if (fechaFin) where.fechaEntrada[db.Sequelize.Op.lte] = new Date(fechaFin);
  }

  const offset = (Number(page) - 1) * Number(limit);
  const { count, rows } = await db.Entrada.findAndCountAll({
    where,
    include: [
      { model: db.Proveedor, as: 'proveedor', attributes: ['id', 'razonSocial', 'rfc'] },
      { model: db.Usuario, as: 'usuario', attributes: ['id', 'nombre', 'apellido'] }
    ],
    order: [['id', 'DESC']],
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

module.exports = {
  registrarEntrada,
  obtenerEntrada,
  listarEntradas
};
