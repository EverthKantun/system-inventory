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
  query('almacenId').optional().isInt().withMessage('El ID de almacén debe ser un número entero.'),
  query('ubicacionId').optional().isInt().withMessage('El ID de ubicación debe ser un número entero.'),
  query('productoId').optional().isInt().withMessage('El ID de producto debe ser un número entero.'),
  query('page').optional().isInt({ min: 1 }).withMessage('La página debe ser un número entero mayor que 0.'),
  query('limit').optional().isInt({ min: 1 }).withMessage('El límite debe ser un número entero mayor que 0.'),
  handleValidation
];

const kardexProducto = [
  param('id').isInt().withMessage('El ID de producto debe ser un número entero.'),
  query('page').optional().isInt({ min: 1 }).withMessage('La página debe ser un número entero mayor que 0.'),
  query('limit').optional().isInt({ min: 1 }).withMessage('El límite debe ser un número entero mayor que 0.'),
  handleValidation
];

module.exports = {
  listar,
  kardexProducto
};
