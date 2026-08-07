const alertService = require('../services/alertService');

const listarAlertas = async (req, res, next) => {
  try {
    const result = await alertService.listarAlertas(req.query);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const obtenerResumen = async (req, res, next) => {
  try {
    const result = await alertService.obtenerResumen();
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const marcarLeida = async (req, res, next) => {
  try {
    const result = await alertService.marcarLeida(req.params.id);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const marcarTodasLeidas = async (req, res, next) => {
  try {
    const result = await alertService.marcarTodasLeidas();
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  listarAlertas,
  obtenerResumen,
  marcarLeida,
  marcarTodasLeidas
};
