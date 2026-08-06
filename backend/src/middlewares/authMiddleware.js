const jwt = require('jsonwebtoken');
const db = require('../models');

const getTokenSecret = () => process.env.JWT_SECRET || 'dev_secret_change_me';

const buildError = (message, statusCode = 401) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

    if (!token) {
      return next(buildError('Token no proporcionado.', 401));
    }

    const decoded = jwt.verify(token, getTokenSecret());

    const user = await db.Usuario.findByPk(decoded.sub, {
      include: [{ model: db.Role, as: 'rol' }]
    });

    if (!user || !user.activo) {
      return next(buildError('Usuario no autorizado.', 401));
    }

    req.user = user;
    req.auth = { token, decoded };
    return next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(buildError('Token expirado.', 401));
    }

    if (error.name === 'JsonWebTokenError') {
      return next(buildError('Token inválido.', 401));
    }

    return next(error);
  }
};

const authorize = (rolesPermitidos = []) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(buildError('No autenticado.', 401));
    }

    const roles = Array.isArray(rolesPermitidos) ? rolesPermitidos : [rolesPermitidos];
    const userRole = req.auth?.decoded?.rol || req.user.rol?.nombre || null;

    if (roles.length > 0 && !roles.includes(userRole)) {
      return next(buildError('No tienes permisos para acceder a este recurso.', 403));
    }

    return next();
  };
};

module.exports = {
  verifyToken,
  authorize
};
