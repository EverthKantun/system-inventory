const exportService = require('../services/exportService');

const sendCsv = (res, { filename, csv }) => {
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  return res.status(200).send(csv);
};

const inventarioConsolidado = async (req, res, next) => {
  try {
    const result = await exportService.exportarInventarioConsolidado(req.query);
    return sendCsv(res, result);
  } catch (error) {
    return next(error);
  }
};

const inventarioDetallado = async (req, res, next) => {
  try {
    const result = await exportService.exportarInventarioDetallado(req.query);
    return sendCsv(res, result);
  } catch (error) {
    return next(error);
  }
};

const kardex = async (req, res, next) => {
  try {
    const result = await exportService.exportarKardex(req.query);
    return sendCsv(res, result);
  } catch (error) {
    return next(error);
  }
};

const movimientos = async (req, res, next) => {
  try {
    const result = await exportService.exportarMovimientos(req.params.tipo, req.query);
    return sendCsv(res, result);
  } catch (error) {
    return next(error);
  }
};

const alertas = async (req, res, next) => {
  try {
    const result = await exportService.exportarAlertas();
    return sendCsv(res, result);
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  inventarioConsolidado,
  inventarioDetallado,
  kardex,
  movimientos,
  alertas
};
