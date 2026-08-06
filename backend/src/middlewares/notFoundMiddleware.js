const notFoundMiddleware = (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Ruta no encontrada',
    path: req.originalUrl
  });
};

module.exports = notFoundMiddleware;
