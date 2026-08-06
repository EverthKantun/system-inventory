const db = require('../models');

const buildError = (message, statusCode = 500) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const normalizeRfc = (value) => (value ? String(value).trim().toUpperCase() : null);

const listProviders = async (filters = {}) => {
  const { q, activo, page = 1, limit = 20 } = filters;
  const where = {};

  if (typeof activo === 'boolean') {
    where.activo = activo;
  }

  if (q) {
    where[db.Sequelize.Op.or] = [
      { razonSocial: { [db.Sequelize.Op.like]: `%${String(q).trim()}%` } },
      { rfc: { [db.Sequelize.Op.like]: `%${String(q).trim()}%` } }
    ];
  }

  const offset = (Number(page) - 1) * Number(limit);
  const { count, rows } = await db.Proveedor.findAndCountAll({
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

const getProvider = async (id) => {
  const provider = await db.Proveedor.findByPk(id);
  if (!provider) throw buildError('Proveedor no encontrado.', 404);
  return { success: true, data: provider };
};

const createProvider = async (payload) => {
  const razonSocial = String(payload?.razonSocial || '').trim();
  if (!razonSocial) throw buildError('La razón social es obligatoria.', 400);

  const rfc = normalizeRfc(payload?.rfc);
  if (rfc) {
    const existing = await db.Proveedor.findOne({ where: { rfc } });
    if (existing) throw buildError('El RFC ya existe.', 409);
  }

  const provider = await db.Proveedor.create({
    razonSocial,
    rfc,
    contacto: payload?.contacto ? String(payload.contacto).trim() : null,
    telefono: payload?.telefono ? String(payload.telefono).trim() : null,
    email: payload?.email ? String(payload.email).trim().toLowerCase() : null,
    direccion: payload?.direccion ? String(payload.direccion).trim() : null,
    activo: payload?.activo !== undefined ? Boolean(payload.activo) : true
  });

  return { success: true, message: 'Proveedor creado correctamente.', data: provider };
};

const updateProvider = async (id, payload) => {
  const provider = await db.Proveedor.findByPk(id);
  if (!provider) throw buildError('Proveedor no encontrado.', 404);

  if (payload?.razonSocial !== undefined) {
    const razonSocial = String(payload.razonSocial).trim();
    if (!razonSocial) throw buildError('La razón social no puede estar vacía.', 400);
    provider.razonSocial = razonSocial;
  }

  if (payload?.rfc !== undefined) {
    const rfc = normalizeRfc(payload.rfc);
    if (rfc) {
      const existing = await db.Proveedor.findOne({ where: { rfc } });
      if (existing && existing.id !== Number(id)) throw buildError('El RFC ya existe.', 409);
    }
    provider.rfc = rfc;
  }

  if (payload?.contacto !== undefined) provider.contacto = payload.contacto ? String(payload.contacto).trim() : null;
  if (payload?.telefono !== undefined) provider.telefono = payload.telefono ? String(payload.telefono).trim() : null;
  if (payload?.email !== undefined) provider.email = payload.email ? String(payload.email).trim().toLowerCase() : null;
  if (payload?.direccion !== undefined) provider.direccion = payload.direccion ? String(payload.direccion).trim() : null;

  await provider.save();
  return { success: true, message: 'Proveedor actualizado correctamente.', data: provider };
};

const updateStatus = async (id, payload) => {
  const provider = await db.Proveedor.findByPk(id);
  if (!provider) throw buildError('Proveedor no encontrado.', 404);

  if (payload?.activo === undefined || typeof payload.activo !== 'boolean') {
    throw buildError('El estado activo debe enviarse como booleano.', 400);
  }

  await provider.update({ activo: payload.activo });
  return { success: true, message: payload.activo ? 'Proveedor activado correctamente.' : 'Proveedor desactivado correctamente.', data: provider };
};

const removeProvider = async (id) => {
  const provider = await db.Proveedor.findByPk(id);
  if (!provider) throw buildError('Proveedor no encontrado.', 404);

  await provider.destroy();
  return { success: true, message: 'Proveedor eliminado correctamente.' };
};

module.exports = {
  listProviders,
  getProvider,
  createProvider,
  updateProvider,
  updateStatus,
  removeProvider
};
