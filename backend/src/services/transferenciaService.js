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
 * Registra una nueva transferencia de mercancía entre ubicaciones de forma transaccional.
 * @param {Object} payload Datos de la transferencia
 * @param {string} [payload.observaciones] Observaciones
 * @param {Array} payload.detalles Lista de detalles de transferencia
 * @param {number} payload.detalles[].productoId ID del producto
 * @param {number} payload.detalles[].ubicacionOrigenId ID de la ubicación de origen
 * @param {number} payload.detalles[].ubicacionDestinoId ID de la ubicación de destino
 * @param {number} payload.detalles[].cantidad Cantidad a transferir
 * @param {number} usuarioId ID del usuario ejecutor
 * @param {string|null} ipAddress IP del cliente
 */
const registrarTransferencia = async (payload, usuarioId, ipAddress) => {
  const t = await db.sequelize.transaction();

  try {
    // 1. Validar usuario responsable
    const usuario = await db.Usuario.findByPk(usuarioId, { transaction: t });
    if (!usuario) throw buildError('Usuario no encontrado.', 400);
    if (!usuario.activo) throw buildError('El usuario responsable está inactivo.', 400);

    if (!payload.detalles || payload.detalles.length === 0) {
      throw buildError('La transferencia debe contener al menos un detalle.', 400);
    }

    // 2. Generar Folio Automático Incremental
    const lastRecord = await db.Transferencia.findOne({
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
    const codigo = `TRA-${String(nextNum).padStart(6, '0')}`;

    const detallesProcesar = [];

    // 3. Validar detalles de la transferencia
    for (const item of payload.detalles) {
      const productoId = Number(item.productoId);
      const ubicacionOrigenId = Number(item.ubicacionOrigenId);
      const ubicacionDestinoId = Number(item.ubicacionDestinoId);
      const cantidad = Number(item.cantidad);

      if (!productoId || !ubicacionOrigenId || !ubicacionDestinoId || cantidad <= 0) {
        throw buildError('Los campos de detalle (productoId, ubicacionOrigenId, ubicacionDestinoId, cantidad) son inválidos.', 400);
      }

      if (ubicacionOrigenId === ubicacionDestinoId) {
        throw buildError('La ubicación de origen y destino no pueden ser iguales.', 400);
      }

      // Validar producto
      const producto = await db.Producto.findByPk(productoId, { transaction: t });
      if (!producto) throw buildError(`El producto con ID ${productoId} no existe.`, 400);
      if (!producto.activo) throw buildError(`El producto ${producto.nombre} está inactivo.`, 400);

      // Validar ubicación origen
      const ubicacionOrigen = await db.Ubicacion.findByPk(ubicacionOrigenId, {
        include: [{ model: db.Almacen, as: 'almacen' }],
        transaction: t
      });
      if (!ubicacionOrigen) throw buildError(`La ubicación de origen con ID ${ubicacionOrigenId} no existe.`, 400);
      if (!ubicacionOrigen.activo) throw buildError(`La ubicación de origen ${ubicacionOrigen.codigo} está inactiva.`, 400);
      if (!ubicacionOrigen.almacen || !ubicacionOrigen.almacen.activo) {
        throw buildError(`El almacén origen asociado a la ubicación ${ubicacionOrigen.codigo} está inactivo.`, 400);
      }

      // Validar ubicación destino
      const ubicacionDestino = await db.Ubicacion.findByPk(ubicacionDestinoId, {
        include: [{ model: db.Almacen, as: 'almacen' }],
        transaction: t
      });
      if (!ubicacionDestino) throw buildError(`La ubicación de destino con ID ${ubicacionDestinoId} no existe.`, 400);
      if (!ubicacionDestino.activo) throw buildError(`La ubicación de destino ${ubicacionDestino.codigo} está inactiva.`, 400);
      if (!ubicacionDestino.almacen || !ubicacionDestino.almacen.activo) {
        throw buildError(`El almacén destino asociado a la ubicación ${ubicacionDestino.codigo} está inactivo.`, 400);
      }

      // Validar existencia de stock suficiente en origen
      const inventarioOrigen = await db.Inventario.findOne({
        where: { productoId, ubicacionId: ubicacionOrigenId },
        transaction: t
      });

      if (!inventarioOrigen || inventarioOrigen.cantidad < cantidad) {
        const stockActual = inventarioOrigen ? inventarioOrigen.cantidad : 0;
        throw buildError(`Stock insuficiente para el producto ${producto.nombre} en la ubicación de origen ${ubicacionOrigen.codigo}. Stock actual: ${stockActual}, solicitado: ${cantidad}.`, 400);
      }

      detallesProcesar.push({
        productoId,
        ubicacionOrigenId,
        ubicacionDestinoId,
        cantidad,
        producto,
        ubicacionOrigen,
        ubicacionDestino
      });
    }

    // 4. Crear cabecera de transferencia
    const transferencia = await db.Transferencia.create({
      codigo,
      usuarioId,
      fechaTransferencia: new Date(),
      observaciones: payload.observaciones
    }, { transaction: t });

    // 5. Procesar detalles, actualizar stock de origen y destino, registrar doble Kardex
    for (const detail of detallesProcesar) {
      // Registrar DetalleTransferencia
      await db.DetalleTransferencia.create({
        transferenciaId: transferencia.id,
        productoId: detail.productoId,
        ubicacionOrigenId: detail.ubicacionOrigenId,
        ubicacionDestinoId: detail.ubicacionDestinoId,
        cantidad: detail.cantidad
      }, { transaction: t });

      // Descontar de ubicación de origen
      const inventarioOrigenAct = await inventarioService.actualizarStock(
        detail.productoId,
        detail.ubicacionOrigenId,
        -detail.cantidad,
        t
      );

      // Incrementar en ubicación de destino
      const inventarioDestinoAct = await inventarioService.actualizarStock(
        detail.productoId,
        detail.ubicacionDestinoId,
        detail.cantidad,
        t
      );

      // Registrar movimiento de salida en Kardex para origen
      await kardexService.registrarMovimiento({
        productoId: detail.productoId,
        ubicacionId: detail.ubicacionOrigenId,
        tipoMovimiento: 'Transferencia Salida',
        referenciaId: transferencia.id,
        referenciaTipo: 'Transferencia',
        cantidad: -detail.cantidad,
        saldoCantidad: inventarioOrigenAct.cantidad,
        costoUnitario: Number(detail.producto.precioCompra) // Valorado al costo promedio ponderado actual
      }, t);

      // Registrar movimiento de entrada en Kardex para destino
      await kardexService.registrarMovimiento({
        productoId: detail.productoId,
        ubicacionId: detail.ubicacionDestinoId,
        tipoMovimiento: 'Transferencia Entrada',
        referenciaId: transferencia.id,
        referenciaTipo: 'Transferencia',
        cantidad: detail.cantidad,
        saldoCantidad: inventarioDestinoAct.cantidad,
        costoUnitario: Number(detail.producto.precioCompra)
      }, t);

      // El stock consolidado total no cambia en una transferencia, pero es buena práctica verificar alertas
      await alertService.verificarYActualizarAlertas(detail.productoId, t);
    }

    // 6. Registrar bitácora de auditoría
    await auditService.registrar({
      usuarioId,
      accion: 'REGISTRAR_TRANSFERENCIA',
      tablaAfectada: 'transferencias',
      registroId: transferencia.id,
      detalle: `Transferencia registrada con folio ${codigo} desde múltiples ubicaciones.`,
      ipAddress
    }, t);

    await t.commit();

    const transferenciaCompleta = await db.Transferencia.findByPk(transferencia.id, {
      include: [
        { model: db.Usuario, as: 'usuario', attributes: ['id', 'nombre', 'apellido', 'email'] },
        {
          model: db.DetalleTransferencia,
          as: 'detalles',
          include: [
            { model: db.Producto, as: 'producto', attributes: ['id', 'sku', 'nombre'] },
            { model: db.Ubicacion, as: 'ubicacionOrigen', attributes: ['id', 'codigo'] },
            { model: db.Ubicacion, as: 'ubicacionDestino', attributes: ['id', 'codigo'] }
          ]
        }
      ]
    });

    return {
      success: true,
      message: 'Transferencia de inventario registrada con éxito.',
      data: transferenciaCompleta
    };

  } catch (error) {
    await t.rollback();
    throw error;
  }
};

/**
 * Obtiene el detalle de una transferencia por ID.
 * @param {number} id ID de la transferencia
 */
const obtenerTransferencia = async (id) => {
  const transferencia = await db.Transferencia.findByPk(id, {
    include: [
      { model: db.Usuario, as: 'usuario', attributes: ['id', 'nombre', 'apellido', 'email'] },
      {
        model: db.DetalleTransferencia,
        as: 'detalles',
        include: [
          { model: db.Producto, as: 'producto', attributes: ['id', 'sku', 'nombre'] },
          { model: db.Ubicacion, as: 'ubicacionOrigen', attributes: ['id', 'codigo'], include: [{ model: db.Almacen, as: 'almacen', attributes: ['id', 'nombre'] }] },
          { model: db.Ubicacion, as: 'ubicacionDestino', attributes: ['id', 'codigo'], include: [{ model: db.Almacen, as: 'almacen', attributes: ['id', 'nombre'] }] }
        ]
      }
    ]
  });

  if (!transferencia) throw buildError('Transferencia no encontrada.', 404);

  return {
    success: true,
    data: transferencia
  };
};

/**
 * Lista las transferencias de inventario, con filtros.
 * @param {Object} query Filtros y paginación
 */
const listarTransferencias = async (query = {}) => {
  const { q, page = 1, limit = 20 } = query;
  const where = {};

  if (q) {
    where.codigo = { [db.Sequelize.Op.like]: `%${String(q).trim()}%` };
  }

  const offset = (Number(page) - 1) * Number(limit);
  const { count, rows } = await db.Transferencia.findAndCountAll({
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
  registrarTransferencia,
  obtenerTransferencia,
  listarTransferencias
};
