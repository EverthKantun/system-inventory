const auditoriaService = require('../services/auditoriaService');

const listarAuditoria = async (req, res, next) => {
  try {
    const result = await auditoriaService.listarAuditoria(req.query);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const obtenerAuditoria = async (req, res, next) => {
  try {
    const result = await auditoriaService.obtenerAuditoria(req.params.id);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  listarAuditoria,
  obtenerAuditoria
};
