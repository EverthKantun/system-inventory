const proveedorService = require('../services/proveedorService');

const listProviders = async (req, res, next) => {
  try {
    const result = await proveedorService.listProviders({
      q: req.query.q,
      activo: req.query.activo !== undefined ? req.query.activo === 'true' : undefined,
      page: req.query.page || 1,
      limit: req.query.limit || 20
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const getProvider = async (req, res, next) => {
  try {
    const result = await proveedorService.getProvider(req.params.id);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const createProvider = async (req, res, next) => {
  try {
    const result = await proveedorService.createProvider(req.body);
    return res.status(201).json(result);
  } catch (error) {
    return next(error);
  }
};

const updateProvider = async (req, res, next) => {
  try {
    const result = await proveedorService.updateProvider(req.params.id, req.body);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const updateStatus = async (req, res, next) => {
  try {
    const result = await proveedorService.updateStatus(req.params.id, req.body);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const removeProvider = async (req, res, next) => {
  try {
    const result = await proveedorService.removeProvider(req.params.id);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  listProviders,
  getProvider,
  createProvider,
  updateProvider,
  updateStatus,
  removeProvider
};
