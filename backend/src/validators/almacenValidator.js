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

const create = [
  body('nombre').trim().notEmpty().withMessage('El nombre es obligatorio.'),
  body('direccion').optional().trim().isLength({ max: 255 }).withMessage('La dirección no puede superar 255 caracteres.'),
  body('descripcion').optional().trim().isLength({ max: 255 }).withMessage('La descripción no puede superar 255 caracteres.'),
  handleValidation
];

const update = [
  param('id').isInt().withMessage('El id debe ser un número entero.'),
  body('nombre').optional().trim().notEmpty().withMessage('El nombre no puede estar vacío.'),
  body('direccion').optional().trim().isLength({ max: 255 }).withMessage('La dirección no puede superar 255 caracteres.'),
  body('descripcion').optional().trim().isLength({ max: 255 }).withMessage('La descripción no puede superar 255 caracteres.'),
  handleValidation
];

const status = [
  param('id').isInt().withMessage('El id debe ser un número entero.'),
  body('activo').isBoolean().withMessage('El estado activo debe ser un booleano.'),
  handleValidation
];

module.exports = { create, update, status };
