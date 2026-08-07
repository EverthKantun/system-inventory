const { query, param, validationResult } = require('express-validator');

const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Error de validación',
      errors: errors.array().map((error) => ({ field: error.path, message: error.msg }))
    });
  }
  return next();
};

const listar = [
  query('usuarioId').optional().isInt().withMessage('El ID de usuario debe ser un número entero.'),
  query('tablaAfectada').optional().trim(),
  query('accion').optional().trim(),
  query('fechaInicio').optional().isISO8601().withMessage('fechaInicio debe ser una fecha válida (ISO8601).'),
  query('fechaFin').optional().isISO8601().withMessage('fechaFin debe ser una fecha válida (ISO8601).'),
  query('page').optional().isInt({ min: 1 }).withMessage('La página debe ser un número entero mayor que 0.'),
  query('limit').optional().isInt({ min: 1 }).withMessage('El límite debe ser un número entero mayor que 0.'),
  handleValidation
];

const getDetail = [
  param('id').isInt().withMessage('El ID del registro de auditoría debe ser un número entero.'),
  handleValidation
];

module.exports = {
  listar,
  getDetail
};
