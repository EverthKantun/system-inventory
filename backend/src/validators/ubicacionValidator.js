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
  body('almacenId').notEmpty().withMessage('El almacén es obligatorio.').isInt().withMessage('El almacén debe ser un número entero.'),
  body('codigo').trim().notEmpty().withMessage('El código es obligatorio.'),
  body('descripcion').optional().trim().isLength({ max: 150 }).withMessage('La descripción no puede superar 150 caracteres.'),
  body('rack').optional().trim().isLength({ max: 50 }).withMessage('El rack no puede superar 50 caracteres.'),
  body('pasillo').optional().trim().isLength({ max: 50 }).withMessage('El pasillo no puede superar 50 caracteres.'),
  body('estante').optional().trim().isLength({ max: 50 }).withMessage('El estante no puede superar 50 caracteres.'),
  body('zona').optional().trim().isLength({ max: 50 }).withMessage('La zona no puede superar 50 caracteres.'),
  handleValidation
];

const update = [
  param('id').isInt().withMessage('El id debe ser un número entero.'),
  body('almacenId').optional().isInt().withMessage('El almacén debe ser un número entero.'),
  body('codigo').optional().trim().notEmpty().withMessage('El código no puede estar vacío.'),
  body('descripcion').optional().trim().isLength({ max: 150 }).withMessage('La descripción no puede superar 150 caracteres.'),
  body('rack').optional().trim().isLength({ max: 50 }).withMessage('El rack no puede superar 50 caracteres.'),
  body('pasillo').optional().trim().isLength({ max: 50 }).withMessage('El pasillo no puede superar 50 caracteres.'),
  body('estante').optional().trim().isLength({ max: 50 }).withMessage('El estante no puede superar 50 caracteres.'),
  body('zona').optional().trim().isLength({ max: 50 }).withMessage('La zona no puede superar 50 caracteres.'),
  handleValidation
];

const status = [
  param('id').isInt().withMessage('El id debe ser un número entero.'),
  body('activo').isBoolean().withMessage('El estado activo debe ser un booleano.'),
  handleValidation
];

module.exports = { create, update, status };
