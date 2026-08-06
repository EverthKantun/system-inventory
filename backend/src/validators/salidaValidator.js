const { body, param, validationResult } = require('express-validator');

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

const registrar = [
  body('tipoMovimiento').trim().notEmpty().withMessage('El tipo de movimiento de salida es obligatorio.'),
  body('numeroComprobante').optional().trim(),
  body('observaciones').optional().trim(),
  body('detalles').isArray({ min: 1 }).withMessage('La salida debe contener al menos un detalle.'),
  body('detalles.*.productoId').notEmpty().withMessage('El productoId es obligatorio.').isInt().withMessage('El productoId debe ser un número entero.'),
  body('detalles.*.ubicacionId').notEmpty().withMessage('La ubicación es obligatoria.').isInt().withMessage('La ubicación debe ser un número entero.'),
  body('detalles.*.cantidad').notEmpty().withMessage('La cantidad es obligatoria.').isInt({ min: 1 }).withMessage('La cantidad debe ser un entero de al menos 1.'),
  body('detalles.*.precioUnitario').optional().isFloat({ min: 0 }).withMessage('El precio unitario no puede ser negativo.'),
  handleValidation
];

const getDetail = [
  param('id').isInt().withMessage('El ID de la salida debe ser un número entero.'),
  handleValidation
];

module.exports = {
  registrar,
  getDetail
};
