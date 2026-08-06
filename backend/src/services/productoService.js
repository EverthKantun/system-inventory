const db = require('../models');

const buildError = (message, statusCode = 500) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const listProducts = async (filters = {}) => {
  const { q, categoriaId, activo, page = 1, limit = 20 } = filters;
  const where = {};

  if (q) {
    where[db.Sequelize.Op.or] = [
      { nombre: { [db.Sequelize.Op.like]: `%${String(q).trim()}%` } },
      { sku: { [db.Sequelize.Op.like]: `%${String(q).trim()}%` } }
    ];
  }

  if (categoriaId) {
    where.categoriaId = Number(categoriaId);
  }

  if (typeof activo === 'boolean') {
    where.activo = activo;
  }

  const offset = (Number(page) - 1) * Number(limit);
  const { count, rows } = await db.Producto.findAndCountAll({
    where,
    include: [{ model: db.Categoria, as: 'categoria' }],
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

const getProduct = async (id) => {
  const product = await db.Producto.findByPk(id, {
    include: [{ model: db.Categoria, as: 'categoria' }]
  });
  if (!product) throw buildError('Producto no encontrado.', 404);
  return { success: true, data: product };
};

const createProduct = async (payload) => {
  const sku = String(payload?.sku || '').trim().toUpperCase();
  const nombre = String(payload?.nombre || '').trim();
  if (!sku) throw buildError('El SKU es obligatorio.', 400);
  if (!nombre) throw buildError('El nombre es obligatorio.', 400);

  const existingSku = await db.Producto.findOne({ where: { sku } });
  if (existingSku) throw buildError('El SKU ya existe.', 409);

  if (payload?.codigoBarras) {
    const existingBarcode = await db.Producto.findOne({ where: { codigoBarras: String(payload.codigoBarras).trim() } });
    if (existingBarcode) throw buildError('El código de barras ya existe.', 409);
  }

  const category = await db.Categoria.findByPk(payload?.categoriaId);
  if (!category) throw buildError('La categoría especificada no existe.', 400);

  const product = await db.Producto.create({
    sku,
    codigoBarras: payload?.codigoBarras ? String(payload.codigoBarras).trim() : null,
    nombre,
    descripcion: payload?.descripcion ? String(payload.descripcion).trim() : null,
    categoriaId: payload.categoriaId,
    precioCompra: payload?.precioCompra !== undefined ? Number(payload.precioCompra) : 0,
    precioVenta: payload?.precioVenta !== undefined ? Number(payload.precioVenta) : 0,
    stockMinimo: payload?.stockMinimo !== undefined ? Number(payload.stockMinimo) : 0,
    imagenUrl: payload?.imagenUrl ? String(payload.imagenUrl).trim() : null,
    activo: payload?.activo !== undefined ? Boolean(payload.activo) : true
  });

  return { success: true, message: 'Producto creado correctamente.', data: product };
};

const updateProduct = async (id, payload) => {
  const product = await db.Producto.findByPk(id);
  if (!product) throw buildError('Producto no encontrado.', 404);

  if (payload?.sku) {
    const sku = String(payload.sku).trim().toUpperCase();
    const existingSku = await db.Producto.findOne({ where: { sku } });
    if (existingSku && existingSku.id !== Number(id)) throw buildError('El SKU ya existe.', 409);
    product.sku = sku;
  }

  if (payload?.codigoBarras !== undefined) {
    const codigoBarras = payload.codigoBarras ? String(payload.codigoBarras).trim() : null;
    if (codigoBarras) {
      const existingBarcode = await db.Producto.findOne({ where: { codigoBarras } });
      if (existingBarcode && existingBarcode.id !== Number(id)) throw buildError('El código de barras ya existe.', 409);
    }
    product.codigoBarras = codigoBarras;
  }

  if (payload?.categoriaId !== undefined) {
    const category = await db.Categoria.findByPk(payload.categoriaId);
    if (!category) throw buildError('La categoría especificada no existe.', 400);
    product.categoriaId = payload.categoriaId;
  }

  if (payload?.nombre !== undefined) product.nombre = String(payload.nombre).trim();
  if (payload?.descripcion !== undefined) product.descripcion = payload.descripcion ? String(payload.descripcion).trim() : null;
  if (payload?.precioCompra !== undefined) product.precioCompra = Number(payload.precioCompra);
  if (payload?.precioVenta !== undefined) product.precioVenta = Number(payload.precioVenta);
  if (payload?.stockMinimo !== undefined) product.stockMinimo = Number(payload.stockMinimo);
  if (payload?.imagenUrl !== undefined) product.imagenUrl = payload.imagenUrl ? String(payload.imagenUrl).trim() : null;

  await product.save();
  return { success: true, message: 'Producto actualizado correctamente.', data: product };
};

const updateStatus = async (id, payload) => {
  const product = await db.Producto.findByPk(id);
  if (!product) throw buildError('Producto no encontrado.', 404);

  if (payload?.activo === undefined || typeof payload.activo !== 'boolean') {
    throw buildError('El estado activo debe enviarse como booleano.', 400);
  }

  await product.update({ activo: payload.activo });
  return { success: true, message: payload.activo ? 'Producto activado correctamente.' : 'Producto desactivado correctamente.', data: product };
};

const removeProduct = async (id) => {
  const product = await db.Producto.findByPk(id);
  if (!product) throw buildError('Producto no encontrado.', 404);

  await product.destroy();
  return { success: true, message: 'Producto eliminado correctamente.' };
};

module.exports = {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  updateStatus,
  removeProduct
};
