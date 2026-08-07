const db = require('../models');

const buildError = (message, statusCode = 500) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

/**
 * Lista la bitácora de auditoría, con filtros de usuario, tabla, acción y rango de fechas.
 * @param {Object} query Filtros y paginación
 */
const listarAuditoria = async (query = {}) => {
  const { usuarioId, tablaAfectada, accion, fechaInicio, fechaFin, page = 1, limit = 20 } = query;
  const where = {};

  if (usuarioId) where.usuarioId = Number(usuarioId);
  if (tablaAfectada) where.tablaAfectada = tablaAfectada;
  if (accion) where.accion = accion;

  if (fechaInicio || fechaFin) {
    where.fecha = {};
    if (fechaInicio) where.fecha[db.Sequelize.Op.gte] = new Date(fechaInicio);
    if (fechaFin) where.fecha[db.Sequelize.Op.lte] = new Date(fechaFin);
  }

  const offset = (Number(page) - 1) * Number(limit);
  const { count, rows } = await db.Auditoria.findAndCountAll({
    where,
    include: [
      { model: db.Usuario, as: 'usuario', attributes: ['id', 'nombre', 'apellido', 'email'] }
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
 * Obtiene el detalle de un registro de auditoría por ID.
 * @param {number} id ID del registro de auditoría
 */
const obtenerAuditoria = async (id) => {
  const registro = await db.Auditoria.findByPk(id, {
    include: [
      { model: db.Usuario, as: 'usuario', attributes: ['id', 'nombre', 'apellido', 'email'] }
    ]
  });

  if (!registro) throw buildError('Registro de auditoría no encontrado.', 404);

  return {
    success: true,
    data: registro
  };
};

module.exports = {
  listarAuditoria,
  obtenerAuditoria
};
