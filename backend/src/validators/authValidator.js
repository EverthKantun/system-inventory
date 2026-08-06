const { body, validationResult } = require('express-validator');

const login = [
  body('email').trim().notEmpty().withMessage('El email es obligatorio.').isEmail().withMessage('El email debe tener un formato válido.'),
  body('password').trim().notEmpty().withMessage('La contraseña es obligatoria.').isLength({ min: 6 }).withMessage('La contraseña debe tener al menos 6 caracteres.'),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Error de validación',
        details: errors.array().map((error) => ({
          field: error.path,
          message: error.msg
        }))
      });
    }
    return next();
  }
];

module.exports = {
  login
};
