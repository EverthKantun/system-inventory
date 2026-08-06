const db = require('../models');

const buildError = (message, statusCode = 500) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const listWarehouses = async (filters = {}) => {
  const { q, activo, page = 1, limit = 20 } = filters;
  const where = {};

  if (typeof activo === 'boolean') {
    where.activo = activo;
  }

  if (q) {
    where[db.Sequelize.Op.or] = [
      { nombre: { [db.Sequelize.Op.like]: `%${String(q).trim()}%` } },
      { direccion: { [db.Sequelize.Op.like]: `%${String(q).trim()}%` } }
    ];
  }

  const offset = (Number(page) - 1) * Number(limit);
  const { count, rows } = await db.Almacen.findAndCountAll({
    where,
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

const getWarehouse = async (id) => {
  const warehouse = await db.Almacen.findByPk(id);
  if (!warehouse) throw buildError('Almacén no encontrado.', 404);
  return { success: true, data: warehouse };
};

const createWarehouse = async (payload) => {
  const nombre = String(payload?.nombre || '').trim();
  if (!nombre) throw buildError('El nombre es obligatorio.', 400);

  const existing = await db.Almacen.findOne({ where: { nombre } });
  if (existing) throw buildError('El almacén ya existe.', 409);

  const warehouse = await db.Almacen.create({
    nombre,
    direccion: payload?.direccion ? String(payload.direccion).trim() : null,
    descripcion: payload?.descripcion ? String(payload.descripcion).trim() : null,
    activo: payload?.activo !== undefined ? Boolean(payload.activo) : true
  });

  return { success: true, message: 'Almacén creado correctamente.', data: warehouse };
};

const updateWarehouse = async (id, payload) => {
  const warehouse = await db.Almacen.findByPk(id);
  if (!warehouse) throw buildError('Almacén no encontrado.', 404);

  if (payload?.nombre !== undefined) {
    const nombre = String(payload.nombre).trim();
    if (!nombre) throw buildError('El nombre no puede estar vacío.', 400);
    const existing = await db.Almacen.findOne({ where: { nombre } });
    if (existing && existing.id !== Number(id)) throw buildError('El almacén ya existe.', 409);
    warehouse.nombre = nombre;
  }

  if (payload?.direccion !== undefined) warehouse.direccion = payload.direccion ? String(payload.direccion).trim() : null;
  if (payload?.descripcion !== undefined) warehouse.descripcion = payload.descripcion ? String(payload.descripcion).trim() : null;

  await warehouse.save();
  return { success: true, message: 'Almacén actualizado correctamente.', data: warehouse };
};

const updateStatus = async (id, payload) => {
  const warehouse = await db.Almacen.findByPk(id);
  if (!warehouse) throw buildError('Almacén no encontrado.', 404);

  if (payload?.activo === undefined || typeof payload.activo !== 'boolean') {
    throw buildError('El estado activo debe enviarse como booleano.', 400);
  }

  await warehouse.update({ activo: payload.activo });
  return { success: true, message: payload.activo ? 'Almacén activado correctamente.' : 'Almacén desactivado correctamente.', data: warehouse };
};

const removeWarehouse = async (id) => {
  const warehouse = await db.Almacen.findByPk(id);
  if (!warehouse) throw buildError('Almacén no encontrado.', 404);

  const linkedLocations = await db.Ubicacion.count({ where: { almacenId: id } });
  if (linkedLocations > 0) throw buildError('No se puede eliminar un almacén con ubicaciones asociadas.', 409);

  await warehouse.destroy();
  return { success: true, message: 'Almacén eliminado correctamente.' };
};

module.exports = {
  listWarehouses,
  getWarehouse,
  createWarehouse,
  updateWarehouse,
  updateStatus,
  removeWarehouse
};
