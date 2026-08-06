const jwt = require('jsonwebtoken');
const db = require('../models');

const getTokenSecret = () => process.env.JWT_SECRET || 'dev_secret_change_me';
const getTokenExpiresIn = () => process.env.JWT_EXPIRES_IN || '1h';

const buildError = (message, statusCode = 500) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const sanitizeUser = (user) => {
  if (!user) return null;
  const plainUser = user.toJSON ? user.toJSON() : user;
  delete plainUser.password;
  return plainUser;
};

const login = async ({ email, password }) => {
  if (!email || !password) {
    throw buildError('Email y contraseña son obligatorios.', 400);
  }

  const normalizedEmail = String(email).trim().toLowerCase();

  const user = await db.Usuario.scope('withPassword').findOne({
    where: { email: normalizedEmail },
    include: [{ model: db.Role, as: 'rol' }]
  });

  if (!user) {
    throw buildError('Credenciales inválidas.', 401);
  }

  if (!user.activo) {
    throw buildError('Usuario inactivo.', 403);
  }

  const isPasswordValid = await user.checkPassword(password);

  if (!isPasswordValid) {
    throw buildError('Credenciales inválidas.', 401);
  }

  const token = jwt.sign(
    {
      sub: user.id,
      email: user.email,
      rol: user.rol?.nombre || null
    },
    getTokenSecret(),
    { expiresIn: getTokenExpiresIn() }
  );

  return {
    success: true,
    message: 'Inicio de sesión correcto.',
    token,
    user: sanitizeUser(user)
  };
};

const logout = async () => ({
  success: true,
  message: 'Sesión cerrada correctamente.'
});

const getProfile = async (userId) => {
  const user = await db.Usuario.findByPk(userId, {
    include: [{ model: db.Role, as: 'rol' }]
  });

  if (!user) {
    throw buildError('Usuario no encontrado.', 404);
  }

  if (!user.activo) {
    throw buildError('Usuario inactivo.', 403);
  }

  return {
    success: true,
    user: sanitizeUser(user)
  };
};

module.exports = {
  login,
  logout,
  getProfile
};
