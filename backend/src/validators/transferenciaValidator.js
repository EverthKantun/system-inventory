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
  body('observaciones').optional().trim(),
  body('detalles').isArray({ min: 1 }).withMessage('La transferencia debe contener al menos un detalle.'),
  body('detalles.*.productoId').notEmpty().withMessage('El productoId es obligatorio.').isInt().withMessage('El productoId debe ser un número entero.'),
  body('detalles.*.ubicacionOrigenId').notEmpty().withMessage('La ubicación de origen es obligatoria.').isInt().withMessage('La ubicación de origen debe ser un número entero.'),
  body('detalles.*.ubicacionDestinoId').notEmpty().withMessage('La ubicación de destino es obligatoria.').isInt().withMessage('La ubicación de destino debe ser un número entero.').custom((value, { req, path }) => {
    // Extraer el índice del detalle para comparar con su correspondiente origen
    const index = path.split('[')[1].split(']')[0];
    const origenId = req.body.detalles[index]?.ubicacionOrigenId;
    if (Number(value) === Number(origenId)) {
      throw new Error('La ubicación de destino debe ser diferente a la ubicación de origen.');
    }
    return true;
  }),
  body('detalles.*.cantidad').notEmpty().withMessage('La cantidad es obligatoria.').isInt({ min: 1 }).withMessage('La cantidad debe ser un entero de al menos 1.'),
  handleValidation
];

const getDetail = [
  param('id').isInt().withMessage('El ID de la transferencia debe ser un número entero.'),
  handleValidation
];

module.exports = {
  registrar,
  getDetail
};
