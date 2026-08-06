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
 * Registra una nueva salida de inventario de forma transaccional.
 * @param {Object} payload Datos de la salida
 * @param {string} payload.tipoMovimiento Tipo de salida (ej. 'Venta', 'Merma', 'Ajuste Negativo')
 * @param {string} [payload.numeroComprobante] Número de comprobante relacionado
 * @param {string} [payload.observaciones] Observaciones
 * @param {Array} payload.detalles Lista de detalles de salida
 * @param {number} payload.detalles[].productoId ID del producto
 * @param {number} payload.detalles[].ubicacionId ID de la ubicación
 * @param {number} payload.detalles[].cantidad Cantidad a retirar
 * @param {number} [payload.detalles[].precioUnitario] Precio unitario de la salida
 * @param {number} usuarioId ID del usuario responsable
 * @param {string|null} ipAddress IP del cliente
 */
const registrarSalida = async (payload, usuarioId, ipAddress) => {
  const t = await db.sequelize.transaction();

  try {
    // 1. Validar usuario responsable
    const usuario = await db.Usuario.findByPk(usuarioId, { transaction: t });
    if (!usuario) throw buildError('Usuario no encontrado.', 400);
    if (!usuario.activo) throw buildError('El usuario responsable está inactivo.', 400);

    if (!payload.detalles || payload.detalles.length === 0) {
      throw buildError('La salida debe contener al menos un detalle de producto.', 400);
    }

    // 2. Generar Folio Automático Incremental
    const lastRecord = await db.Salida.findOne({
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
    const codigo = `SAL-${String(nextNum).padStart(6, '0')}`;

    // 3. Validar detalles y calcular total valorizado
    let totalValorizadoCalculado = 0;
    const detallesProcesar = [];

    for (const item of payload.detalles) {
      const productoId = Number(item.productoId);
      const ubicacionId = Number(item.ubicacionId);
      const cantidad = Number(item.cantidad);

      if (!productoId || !ubicacionId || cantidad <= 0) {
        throw buildError('Los campos de detalle (productoId, ubicacionId, cantidad) son inválidos.', 400);
      }

      // Validar producto
      const producto = await db.Producto.findByPk(productoId, { transaction: t });
      if (!producto) throw buildError(`El producto con ID ${productoId} no existe.`, 400);
      if (!producto.activo) throw buildError(`El producto ${producto.nombre} está inactivo.`, 400);

      // Usar precio unitario enviado o por defecto el precioVenta del producto
      const precioUnitario = item.precioUnitario !== undefined ? Number(item.precioUnitario) : Number(producto.precioVenta);
      if (precioUnitario < 0) throw buildError('El precio unitario no puede ser negativo.', 400);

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

      // Validar stock disponible en la ubicación
      const inventario = await db.Inventario.findOne({
        where: { productoId, ubicacionId },
        transaction: t
      });

      if (!inventario || inventario.cantidad < cantidad) {
        const stockActual = inventario ? inventario.cantidad : 0;
        throw buildError(`Stock insuficiente para el producto ${producto.nombre} en la ubicación ${ubicacion.codigo}. Stock actual: ${stockActual}, solicitado: ${cantidad}.`, 400);
      }

      totalValorizadoCalculado += (cantidad * precioUnitario);

      detallesProcesar.push({
        productoId,
        ubicacionId,
        cantidad,
        precioUnitario,
        producto,
        ubicacion
      });
    }

    // 4. Crear cabecera de salida
    const salida = await db.Salida.create({
      codigo,
      usuarioId,
      fechaSalida: new Date(),
      tipoMovimiento: payload.tipoMovimiento,
      numeroComprobante: payload.numeroComprobante,
      totalValorizado: totalValorizadoCalculado,
      observaciones: payload.observaciones
    }, { transaction: t });

    // 5. Procesar detalles y actualizar stock, Kardex y alertas
    for (const detail of detallesProcesar) {
      // Registrar DetalleSalida
      await db.DetalleSalida.create({
        salidaId: salida.id,
        productoId: detail.productoId,
        ubicacionId: detail.ubicacionId,
        cantidad: detail.cantidad,
        precioUnitario: detail.precioUnitario
      }, { transaction: t });

      // Descontar stock
      const inventarioActualizado = await inventarioService.actualizarStock(
        detail.productoId,
        detail.ubicacionId,
        -detail.cantidad, // Valor negativo para restar
        t
      );

      // Registrar movimiento en el Kardex (con cantidad negativa)
      await kardexService.registrarMovimiento({
        productoId: detail.productoId,
        ubicacionId: detail.ubicacionId,
        tipoMovimiento: 'Salida',
        referenciaId: salida.id,
        referenciaTipo: 'Salida',
        cantidad: -detail.cantidad,
        saldoCantidad: inventarioActualizado.cantidad,
        costoUnitario: detail.precioUnitario
      }, t);

      // Verificar y actualizar alertas
      await alertService.verificarYActualizarAlertas(detail.productoId, t);
    }

    // 6. Registrar bitácora de auditoría
    await auditService.registrar({
      usuarioId,
      accion: 'REGISTRAR_SALIDA',
      tablaAfectada: 'salidas',
      registroId: salida.id,
      detalle: `Salida registrada con folio ${codigo} y un total valorizado de ${totalValorizadoCalculado.toFixed(2)}. Tipo de movimiento: ${payload.tipoMovimiento}.`,
      ipAddress
    }, t);

    await t.commit();

    const salidaCompleta = await db.Salida.findByPk(salida.id, {
      include: [
        { model: db.Usuario, as: 'usuario', attributes: ['id', 'nombre', 'apellido', 'email'] },
        {
          model: db.DetalleSalida,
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
      message: 'Salida de inventario registrada con éxito.',
      data: salidaCompleta
    };

  } catch (error) {
    await t.rollback();
    throw error;
  }
};

/**
 * Obtiene el detalle de una salida por ID.
 * @param {number} id ID de la salida
 */
const obtenerSalida = async (id) => {
  const salida = await db.Salida.findByPk(id, {
    include: [
      { model: db.Usuario, as: 'usuario', attributes: ['id', 'nombre', 'apellido', 'email'] },
      {
        model: db.DetalleSalida,
        as: 'detalles',
        include: [
          { model: db.Producto, as: 'producto', attributes: ['id', 'sku', 'nombre', 'precioVenta'] },
          { model: db.Ubicacion, as: 'ubicacion', attributes: ['id', 'codigo'], include: [{ model: db.Almacen, as: 'almacen', attributes: ['id', 'nombre'] }] }
        ]
      }
    ]
  });

  if (!salida) throw buildError('Salida no encontrada.', 404);

  return {
    success: true,
    data: salida
  };
};

/**
 * Lista las salidas registradas, con filtros.
 * @param {Object} query Filtros y paginación
 */
const listarSalidas = async (query = {}) => {
  const { q, tipoMovimiento, fechaInicio, fechaFin, page = 1, limit = 20 } = query;
  const where = {};

  if (tipoMovimiento) where.tipoMovimiento = tipoMovimiento;

  if (q) {
    where[db.Sequelize.Op.or] = [
      { codigo: { [db.Sequelize.Op.like]: `%${String(q).trim()}%` } },
      { numeroComprobante: { [db.Sequelize.Op.like]: `%${String(q).trim()}%` } }
    ];
  }

  if (fechaInicio || fechaFin) {
    where.fechaSalida = {};
    if (fechaInicio) where.fechaSalida[db.Sequelize.Op.gte] = new Date(fechaInicio);
    if (fechaFin) where.fechaSalida[db.Sequelize.Op.lte] = new Date(fechaFin);
  }

  const offset = (Number(page) - 1) * Number(limit);
  const { count, rows } = await db.Salida.findAndCountAll({
    where,
    include: [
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
  registrarSalida,
  obtenerSalida,
  listarSalidas
};
