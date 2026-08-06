const inventarioService = require('../services/inventarioService');
const kardexService = require('../services/kardexService');

const listarInventario = async (req, res, next) => {
  try {
    const result = await inventarioService.listarInventario(req.query);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const listarConsolidado = async (req, res, next) => {
  try {
    const result = await inventarioService.listarConsolidado(req.query);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const listarKardex = async (req, res, next) => {
  try {
    const result = await kardexService.listarKardex(req.query);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const obtenerKardexPorProducto = async (req, res, next) => {
  try {
    const result = await kardexService.obtenerKardexPorProducto(req.params.id, req.query);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  listarInventario,
  listarConsolidado,
  listarKardex,
  obtenerKardexPorProducto
};
