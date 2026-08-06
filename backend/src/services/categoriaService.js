const db = require('../models');

const buildError = (message, statusCode = 500) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const listCategories = async (filters = {}) => {
  const { q, activo, page = 1, limit = 20 } = filters;
  const where = {};

  if (typeof activo === 'boolean') {
    where.activo = activo;
  }

  if (q) {
    where.nombre = { [db.Sequelize.Op.like]: `%${String(q).trim()}%` };
  }

  const offset = (Number(page) - 1) * Number(limit);
  const { count, rows } = await db.Categoria.findAndCountAll({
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

const getCategory = async (id) => {
  const category = await db.Categoria.findByPk(id);
  if (!category) throw buildError('Categoría no encontrada.', 404);
  return { success: true, data: category };
};

const createCategory = async (payload) => {
  const nombre = String(payload?.nombre || '').trim();
  if (!nombre) throw buildError('El nombre es obligatorio.', 400);

  const existing = await db.Categoria.findOne({ where: { nombre } });
  if (existing) throw buildError('La categoría ya existe.', 409);

  const category = await db.Categoria.create({
    nombre,
    descripcion: payload?.descripcion ? String(payload.descripcion).trim() : null,
    activo: payload?.activo !== undefined ? Boolean(payload.activo) : true
  });

  return { success: true, message: 'Categoría creada correctamente.', data: category };
};

const updateCategory = async (id, payload) => {
  const category = await db.Categoria.findByPk(id);
  if (!category) throw buildError('Categoría no encontrada.', 404);

  if (payload?.nombre) {
    const nombre = String(payload.nombre).trim();
    const existing = await db.Categoria.findOne({ where: { nombre } });
    if (existing && existing.id !== Number(id)) throw buildError('La categoría ya existe.', 409);
    category.nombre = nombre;
  }

  if (payload?.descripcion !== undefined) {
    category.descripcion = payload.descripcion ? String(payload.descripcion).trim() : null;
  }

  await category.save();

  return { success: true, message: 'Categoría actualizada correctamente.', data: category };
};

const updateStatus = async (id, payload) => {
  const category = await db.Categoria.findByPk(id);
  if (!category) throw buildError('Categoría no encontrada.', 404);

  if (payload?.activo === undefined || typeof payload.activo !== 'boolean') {
    throw buildError('El estado activo debe enviarse como booleano.', 400);
  }

  await category.update({ activo: payload.activo });
  return { success: true, message: payload.activo ? 'Categoría activada correctamente.' : 'Categoría desactivada correctamente.', data: category };
};

const removeCategory = async (id) => {
  const category = await db.Categoria.findByPk(id);
  if (!category) throw buildError('Categoría no encontrada.', 404);

  const linkedProducts = await db.Producto.count({ where: { categoriaId: id } });
  if (linkedProducts > 0) throw buildError('No se puede eliminar una categoría asociada a productos.', 409);

  await category.destroy();
  return { success: true, message: 'Categoría eliminada correctamente.' };
};

module.exports = {
  listCategories,
  getCategory,
  createCategory,
  updateCategory,
  updateStatus,
  removeCategory
};
