const { body, param, validationResult } = require('express-validator');

const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Error de validación',
      details: errors.array().map((error) => ({ field: error.path, message: error.msg }))
    });
  }
  return next();
};

const create = [
  body('nombre').trim().notEmpty().withMessage('El nombre es obligatorio.'),
  body('apellido').trim().notEmpty().withMessage('El apellido es obligatorio.'),
  body('email').trim().notEmpty().withMessage('El email es obligatorio.').isEmail().withMessage('El email debe tener un formato válido.'),
  body('password').trim().notEmpty().withMessage('La contraseña es obligatoria.').isLength({ min: 6 }).withMessage('La contraseña debe tener al menos 6 caracteres.'),
  body('rolId').notEmpty().withMessage('El rol es obligatorio.').isInt().withMessage('El rol debe ser un número entero.'),
  handleValidation
];

const update = [
  param('id').isInt().withMessage('El id debe ser un número entero.'),
  body('nombre').optional().trim().notEmpty().withMessage('El nombre no puede estar vacío.'),
  body('apellido').optional().trim().notEmpty().withMessage('El apellido no puede estar vacío.'),
  body('email').optional().trim().isEmail().withMessage('El email debe tener un formato válido.'),
  body('rolId').optional().isInt().withMessage('El rol debe ser un número entero.'),
  handleValidation
];

const status = [
  param('id').isInt().withMessage('El id debe ser un número entero.'),
  body('activo').isBoolean().withMessage('El estado activo debe ser un booleano.'),
  handleValidation
];

const password = [
  param('id').isInt().withMessage('El id debe ser un número entero.'),
  body('password').trim().notEmpty().withMessage('La contraseña es obligatoria.').isLength({ min: 6 }).withMessage('La contraseña debe tener al menos 6 caracteres.'),
  handleValidation
];

module.exports = {
  create,
  update,
  status,
  password
};
