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

const movimientosTipo = [
  param('tipo').isIn(['entradas', 'salidas', 'transferencias']).withMessage('El tipo debe ser entradas, salidas o transferencias.'),
  handleValidation
];

const fechaRango = [
  query('fechaInicio').optional().isISO8601().withMessage('fechaInicio debe ser una fecha válida (ISO8601).'),
  query('fechaFin').optional().isISO8601().withMessage('fechaFin debe ser una fecha válida (ISO8601).'),
  handleValidation
];

module.exports = {
  movimientosTipo,
  fechaRango
};
