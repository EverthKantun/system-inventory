const reporteService = require('../services/reporteService');

const valorizado = async (req, res, next) => {
  try {
    const result = await reporteService.reporteValorizado(req.query);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const stockBajo = async (req, res, next) => {
  try {
    const result = await reporteService.reporteStockBajo();
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const movimientos = async (req, res, next) => {
  try {
    const result = await reporteService.reporteMovimientos(req.query);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const existenciasPorAlmacen = async (req, res, next) => {
  try {
    const result = await reporteService.reporteExistenciasPorAlmacen();
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  valorizado,
  stockBajo,
  movimientos,
  existenciasPorAlmacen
};
