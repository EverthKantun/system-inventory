const db = require('../models');

const buildError = (message, statusCode = 500) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const listLocations = async (filters = {}) => {
  const { q, almacenId, activo, page = 1, limit = 20 } = filters;
  const where = {};

  if (almacenId) {
    where.almacenId = Number(almacenId);
  }

  if (typeof activo === 'boolean') {
    where.activo = activo;
  }

  if (q) {
    where[db.Sequelize.Op.or] = [
      { codigo: { [db.Sequelize.Op.like]: `%${String(q).trim()}%` } },
      { rack: { [db.Sequelize.Op.like]: `%${String(q).trim()}%` } },
      { pasillo: { [db.Sequelize.Op.like]: `%${String(q).trim()}%` } }
    ];
  }

  const offset = (Number(page) - 1) * Number(limit);
  const { count, rows } = await db.Ubicacion.findAndCountAll({
    where,
    include: [{ model: db.Almacen, as: 'almacen' }],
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

const getLocation = async (id) => {
  const location = await db.Ubicacion.findByPk(id, {
    include: [{ model: db.Almacen, as: 'almacen' }]
  });
  if (!location) throw buildError('Ubicación no encontrada.', 404);
  return { success: true, data: location };
};

const createLocation = async (payload) => {
  const almacen = await db.Almacen.findByPk(payload?.almacenId);
  if (!almacen) throw buildError('El almacén especificado no existe.', 400);

  const codigo = String(payload?.codigo || '').trim().toUpperCase();
  if (!codigo) throw buildError('El código es obligatorio.', 400);

  const existing = await db.Ubicacion.findOne({ where: { almacenId: payload.almacenId, codigo } });
  if (existing) throw buildError('La ubicación ya existe para ese almacén.', 409);

  const location = await db.Ubicacion.create({
    almacenId: payload.almacenId,
    codigo,
    descripcion: payload?.descripcion ? String(payload.descripcion).trim() : null,
    rack: payload?.rack ? String(payload.rack).trim() : null,
    pasillo: payload?.pasillo ? String(payload.pasillo).trim() : null,
    estante: payload?.estante ? String(payload.estante).trim() : null,
    zona: payload?.zona ? String(payload.zona).trim() : null,
    activo: payload?.activo !== undefined ? Boolean(payload.activo) : true
  });

  return { success: true, message: 'Ubicación creada correctamente.', data: location };
};

const updateLocation = async (id, payload) => {
  const location = await db.Ubicacion.findByPk(id);
  if (!location) throw buildError('Ubicación no encontrada.', 404);

  if (payload?.almacenId !== undefined) {
    const almacen = await db.Almacen.findByPk(payload.almacenId);
    if (!almacen) throw buildError('El almacén especificado no existe.', 400);
    location.almacenId = payload.almacenId;
  }

  if (payload?.codigo !== undefined) {
    const codigo = String(payload.codigo).trim().toUpperCase();
    if (!codigo) throw buildError('El código no puede estar vacío.', 400);
    const existing = await db.Ubicacion.findOne({ where: { almacenId: location.almacenId, codigo } });
    if (existing && existing.id !== Number(id)) throw buildError('La ubicación ya existe para ese almacén.', 409);
    location.codigo = codigo;
  }

  if (payload?.descripcion !== undefined) location.descripcion = payload.descripcion ? String(payload.descripcion).trim() : null;
  if (payload?.rack !== undefined) location.rack = payload.rack ? String(payload.rack).trim() : null;
  if (payload?.pasillo !== undefined) location.pasillo = payload.pasillo ? String(payload.pasillo).trim() : null;
  if (payload?.estante !== undefined) location.estante = payload.estante ? String(payload.estante).trim() : null;
  if (payload?.zona !== undefined) location.zona = payload.zona ? String(payload.zona).trim() : null;

  await location.save();
  return { success: true, message: 'Ubicación actualizada correctamente.', data: location };
};

const updateStatus = async (id, payload) => {
  const location = await db.Ubicacion.findByPk(id);
  if (!location) throw buildError('Ubicación no encontrada.', 404);

  if (payload?.activo === undefined || typeof payload.activo !== 'boolean') {
    throw buildError('El estado activo debe enviarse como booleano.', 400);
  }

  await location.update({ activo: payload.activo });
  return { success: true, message: payload.activo ? 'Ubicación activada correctamente.' : 'Ubicación desactivada correctamente.', data: location };
};

const removeLocation = async (id) => {
  const location = await db.Ubicacion.findByPk(id);
  if (!location) throw buildError('Ubicación no encontrada.', 404);

  const linkedInventory = await db.Inventario.count({ where: { ubicacionId: id } });
  if (linkedInventory > 0) throw buildError('No se puede eliminar una ubicación con inventario asociado.', 409);

  await location.destroy();
  return { success: true, message: 'Ubicación eliminada correctamente.' };
};

module.exports = {
  listLocations,
  getLocation,
  createLocation,
  updateLocation,
  updateStatus,
  removeLocation
};
