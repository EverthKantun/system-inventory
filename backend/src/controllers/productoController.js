const productoService = require('../services/productoService');

const listProducts = async (req, res, next) => {
  try {
    const result = await productoService.listProducts({
      q: req.query.q,
      categoriaId: req.query.categoriaId,
      activo: req.query.activo !== undefined ? req.query.activo === 'true' : undefined,
      page: req.query.page || 1,
      limit: req.query.limit || 20
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const getProduct = async (req, res, next) => {
  try {
    const result = await productoService.getProduct(req.params.id);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const createProduct = async (req, res, next) => {
  try {
    const result = await productoService.createProduct(req.body);
    return res.status(201).json(result);
  } catch (error) {
    return next(error);
  }
};

const updateProduct = async (req, res, next) => {
  try {
    const result = await productoService.updateProduct(req.params.id, req.body);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const updateStatus = async (req, res, next) => {
  try {
    const result = await productoService.updateStatus(req.params.id, req.body);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const removeProduct = async (req, res, next) => {
  try {
    const result = await productoService.removeProduct(req.params.id);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  updateStatus,
  removeProduct
};
