const almacenService = require('../services/almacenService');

const listWarehouses = async (req, res, next) => {
  try {
    const result = await almacenService.listWarehouses({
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

const getWarehouse = async (req, res, next) => {
  try {
    const result = await almacenService.getWarehouse(req.params.id);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const createWarehouse = async (req, res, next) => {
  try {
    const result = await almacenService.createWarehouse(req.body);
    return res.status(201).json(result);
  } catch (error) {
    return next(error);
  }
};

const updateWarehouse = async (req, res, next) => {
  try {
    const result = await almacenService.updateWarehouse(req.params.id, req.body);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const updateStatus = async (req, res, next) => {
  try {
    const result = await almacenService.updateStatus(req.params.id, req.body);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const removeWarehouse = async (req, res, next) => {
  try {
    const result = await almacenService.removeWarehouse(req.params.id);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  listWarehouses,
  getWarehouse,
  createWarehouse,
  updateWarehouse,
  updateStatus,
  removeWarehouse
};
