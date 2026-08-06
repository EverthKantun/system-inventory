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
  body('sku').trim().notEmpty().withMessage('El SKU es obligatorio.'),
  body('nombre').trim().notEmpty().withMessage('El nombre es obligatorio.'),
  body('categoriaId').notEmpty().withMessage('La categoría es obligatoria.').isInt().withMessage('La categoría debe ser un número entero.'),
  body('precioCompra').optional().isFloat({ gt: -1 }).withMessage('El precio de compra no puede ser negativo.'),
  body('precioVenta').optional().isFloat({ gt: -1 }).withMessage('El precio de venta no puede ser negativo.'),
  body('stockMinimo').optional().isInt({ min: 0 }).withMessage('El stock mínimo no puede ser negativo.'),
  body('codigoBarras').optional().trim().isLength({ max: 100 }).withMessage('El código de barras no puede superar 100 caracteres.'),
  handleValidation
];

const update = [
  param('id').isInt().withMessage('El id debe ser un número entero.'),
  body('sku').optional().trim().notEmpty().withMessage('El SKU no puede estar vacío.'),
  body('nombre').optional().trim().notEmpty().withMessage('El nombre no puede estar vacío.'),
  body('categoriaId').optional().isInt().withMessage('La categoría debe ser un número entero.'),
  body('precioCompra').optional().isFloat({ gt: -1 }).withMessage('El precio de compra no puede ser negativo.'),
  body('precioVenta').optional().isFloat({ gt: -1 }).withMessage('El precio de venta no puede ser negativo.'),
  body('stockMinimo').optional().isInt({ min: 0 }).withMessage('El stock mínimo no puede ser negativo.'),
  body('codigoBarras').optional().trim().isLength({ max: 100 }).withMessage('El código de barras no puede superar 100 caracteres.'),
  handleValidation
];

const status = [
  param('id').isInt().withMessage('El id debe ser un número entero.'),
  body('activo').isBoolean().withMessage('El estado activo debe ser un booleano.'),
  handleValidation
];

module.exports = { create, update, status };
