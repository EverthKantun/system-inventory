const db = require('../models');

const buildError = (message, statusCode = 500) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

/**
 * Verifica el stock consolidado de un producto y genera o elimina alertas según corresponda.
 * @param {number} productoId ID del producto a verificar
 * @param {Object} [transaction] Transacción de Sequelize
 */
const verificarYActualizarAlertas = async (productoId, transaction) => {
  const producto = await db.Producto.findByPk(productoId, { transaction });
  if (!producto) return;

  // Calcular stock consolidado
  const totalStock = await db.Inventario.sum('cantidad', {
    where: { productoId },
    transaction
  }) || 0;

  const stockMinimo = producto.stockMinimo || 0;

  if (totalStock <= stockMinimo) {
    let mensaje = `El producto ${producto.nombre} (SKU: ${producto.sku}) está por debajo del stock mínimo (${totalStock}/${stockMinimo}).`;
    if (totalStock === 0) {
      mensaje = `El producto ${producto.nombre} (SKU: ${producto.sku}) se encuentra agotado (stock cero).`;
    }

    // Verificar si ya existe una alerta activa para este producto
    const alertaExistente = await db.Alerta.findOne({
      where: { productoId, leida: false },
      transaction
    });

    if (!alertaExistente) {
      await db.Alerta.create({
        productoId,
        mensaje,
        leida: false
      }, { transaction });
    } else {
      // Actualizar mensaje de la alerta existente por si cambió el stock
      await alertaExistente.update({ mensaje }, { transaction });
    }
  } else {
    // Si el stock volvió a estar por encima del mínimo, se elimina la alerta (o todas las alertas asociadas)
    await db.Alerta.destroy({
      where: { productoId },
      transaction
    });
  }
};

/**
 * Lista las alertas registradas, con filtros de estado y producto.
 * @param {Object} query Filtros y paginación
 */
const listarAlertas = async (query = {}) => {
  const { leida, productoId, page = 1, limit = 20 } = query;
  const where = {};

  if (leida !== undefined) where.leida = (leida === true || leida === 'true');
  if (productoId) where.productoId = Number(productoId);

  const offset = (Number(page) - 1) * Number(limit);
  const { count, rows } = await db.Alerta.findAndCountAll({
    where,
    include: [
      {
        model: db.Producto,
        as: 'producto',
        attributes: ['id', 'sku', 'nombre', 'stockMinimo']
      }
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

/**
 * Obtiene un resumen rápido de alertas activas (para el dashboard y notificaciones).
 */
const obtenerResumen = async () => {
  const total = await db.Alerta.count({ where: { leida: false } });
  return {
    success: true,
    data: { alertasActivas: total }
  };
};

/**
 * Marca una alerta específica como leída/reconocida.
 * @param {number} id ID de la alerta
 */
const marcarLeida = async (id) => {
  const alerta = await db.Alerta.findByPk(id);
  if (!alerta) throw buildError('Alerta no encontrada.', 404);

  await alerta.update({ leida: true });

  return {
    success: true,
    message: 'Alerta marcada como leída.',
    data: alerta
  };
};

/**
 * Marca todas las alertas activas como leídas.
 */
const marcarTodasLeidas = async () => {
  const [afectadas] = await db.Alerta.update(
    { leida: true },
    { where: { leida: false } }
  );

  return {
    success: true,
    message: `${afectadas} alerta(s) marcada(s) como leída(s).`,
    data: { actualizadas: afectadas }
  };
};

module.exports = {
  verificarYActualizarAlertas,
  listarAlertas,
  obtenerResumen,
  marcarLeida,
  marcarTodasLeidas
};
