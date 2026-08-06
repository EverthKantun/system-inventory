const errorMiddleware = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Error interno del servidor';

  const isOperational = err.isOperational || statusCode < 500;

  const payload = {
    success: false,
    message,
    ...(process.env.NODE_ENV !== 'production' && !isOperational ? { stack: err.stack } : {}),
    ...(err.details ? { details: err.details } : {})
  };

  if (err.name === 'SequelizeValidationError' || err.name === 'ValidationError') {
    payload.message = 'Error de validación';
    payload.details = err.errors?.map(item => ({
      field: item.path,
      message: item.message
    })) || [];
    return res.status(400).json(payload);
  }

  if (err.name === 'SequelizeUniqueConstraintError') {
    payload.message = 'Ya existe un registro con esos datos';
    payload.details = err.errors?.map(item => ({
      field: item.path,
      message: item.message
    })) || [];
    return res.status(409).json(payload);
  }

  if (err.name === 'SequelizeDatabaseError') {
    payload.message = 'Error de base de datos';
    return res.status(500).json(payload);
  }

  return res.status(statusCode).json(payload);
};

module.exports = errorMiddleware;
