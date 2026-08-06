const db = require('../models');
const bcrypt = require('bcryptjs');

const buildError = (message, statusCode = 500) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

const sanitizeUser = (user) => {
  if (!user) return null;
  const plain = user.toJSON ? user.toJSON() : user;
  delete plain.password;
  return plain;
};

const listUsers = async () => {
  const users = await db.Usuario.findAll({
    include: [{ model: db.Role, as: 'rol' }],
    order: [['id', 'ASC']]
  });

  return {
    success: true,
    data: users.map(sanitizeUser)
  };
};

const getUser = async (id) => {
  const user = await db.Usuario.findByPk(id, {
    include: [{ model: db.Role, as: 'rol' }]
  });

  if (!user) {
    throw buildError('Usuario no encontrado.', 404);
  }

  return {
    success: true,
    data: sanitizeUser(user)
  };
};

const createUser = async (payload) => {
  const email = normalizeEmail(payload?.email);
  const password = String(payload?.password || '').trim();

  if (!email || !password) {
    throw buildError('Email y contraseña son obligatorios.', 400);
  }

  const existingUser = await db.Usuario.findOne({ where: { email } });
  if (existingUser) {
    throw buildError('El correo ya está registrado.', 409);
  }

  if (!payload?.rolId) {
    throw buildError('El rol es obligatorio.', 400);
  }

  const role = await db.Role.findByPk(payload.rolId);
  if (!role) {
    throw buildError('El rol especificado no existe.', 400);
  }

  if (password.length < 6) {
    throw buildError('La contraseña debe tener al menos 6 caracteres.', 400);
  }

  const user = await db.Usuario.create({
    nombre: payload.nombre,
    apellido: payload.apellido,
    email,
    password,
    rolId: payload.rolId,
    activo: payload.activo !== undefined ? payload.activo : true
  });

  // TODO: Integrar auditService aquí.

  return {
    success: true,
    message: 'Usuario creado correctamente.',
    data: sanitizeUser(user)
  };
};

const updateUser = async (id, payload) => {
  const user = await db.Usuario.findByPk(id);
  if (!user) {
    throw buildError('Usuario no encontrado.', 404);
  }

  if (payload?.email) {
    const normalizedEmail = normalizeEmail(payload.email);
    const exists = await db.Usuario.findOne({ where: { email: normalizedEmail } });
    if (exists && exists.id !== Number(id)) {
      throw buildError('El correo ya está registrado.', 409);
    }
    payload.email = normalizedEmail;
  }

  if (payload?.rolId) {
    const role = await db.Role.findByPk(payload.rolId);
    if (!role) {
      throw buildError('El rol especificado no existe.', 400);
    }
  }

  await user.update({
    nombre: payload.nombre || user.nombre,
    apellido: payload.apellido || user.apellido,
    email: payload.email || user.email,
    rolId: payload.rolId || user.rolId,
    activo: payload.activo !== undefined ? payload.activo : user.activo
  });

  // TODO: Integrar auditService aquí.

  return {
    success: true,
    message: 'Usuario actualizado correctamente.',
    data: sanitizeUser(user)
  };
};

const updateStatus = async (id, payload) => {
  const user = await db.Usuario.findByPk(id);
  if (!user) {
    throw buildError('Usuario no encontrado.', 404);
  }

  const activo = payload?.activo;
  if (activo === undefined || typeof activo !== 'boolean') {
    throw buildError('El estado activo debe enviarse como booleano.', 400);
  }

  await user.update({ activo });

  // TODO: Integrar auditService aquí.

  return {
    success: true,
    message: activo ? 'Usuario activado correctamente.' : 'Usuario desactivado correctamente.',
    data: sanitizeUser(user)
  };
};

const updatePassword = async (id, payload) => {
  const user = await db.Usuario.findByPk(id);
  if (!user) {
    throw buildError('Usuario no encontrado.', 404);
  }

  const password = String(payload?.password || '').trim();
  if (password.length < 6) {
    throw buildError('La contraseña debe tener al menos 6 caracteres.', 400);
  }

  user.password = password;
  await user.save();

  // TODO: Integrar auditService aquí.

  return {
    success: true,
    message: 'Contraseña actualizada correctamente.'
  };
};

const listRoles = async () => {
  const roles = await db.Role.findAll({ order: [['id', 'ASC']] });

  return {
    success: true,
    data: roles
  };
};

const getRole = async (id) => {
  const role = await db.Role.findByPk(id);
  if (!role) {
    throw buildError('Rol no encontrado.', 404);
  }

  return {
    success: true,
    data: role
  };
};

module.exports = {
  listUsers,
  getUser,
  createUser,
  updateUser,
  updateStatus,
  updatePassword,
  listRoles,
  getRole
};
