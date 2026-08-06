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
  body('razonSocial').trim().notEmpty().withMessage('La razón social es obligatoria.'),
  body('rfc').optional().trim().isLength({ max: 50 }).withMessage('El RFC no puede superar 50 caracteres.'),
  body('email').optional().trim().isEmail().withMessage('El correo debe tener un formato válido.'),
  body('telefono').optional().trim().isLength({ max: 20 }).withMessage('El teléfono no puede superar 20 caracteres.'),
  handleValidation
];

const update = [
  param('id').isInt().withMessage('El id debe ser un número entero.'),
  body('razonSocial').optional().trim().notEmpty().withMessage('La razón social no puede estar vacía.'),
  body('rfc').optional().trim().isLength({ max: 50 }).withMessage('El RFC no puede superar 50 caracteres.'),
  body('email').optional().trim().isEmail().withMessage('El correo debe tener un formato válido.'),
  body('telefono').optional().trim().isLength({ max: 20 }).withMessage('El teléfono no puede superar 20 caracteres.'),
  handleValidation
];

const status = [
  param('id').isInt().withMessage('El id debe ser un número entero.'),
  body('activo').isBoolean().withMessage('El estado activo debe ser un booleano.'),
  handleValidation
];

module.exports = { create, update, status };
