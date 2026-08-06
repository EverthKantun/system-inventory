const categoriaService = require('../services/categoriaService');

const listCategories = async (req, res, next) => {
  try {
    const result = await categoriaService.listCategories({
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

const getCategory = async (req, res, next) => {
  try {
    const result = await categoriaService.getCategory(req.params.id);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const createCategory = async (req, res, next) => {
  try {
    const result = await categoriaService.createCategory(req.body);
    return res.status(201).json(result);
  } catch (error) {
    return next(error);
  }
};

const updateCategory = async (req, res, next) => {
  try {
    const result = await categoriaService.updateCategory(req.params.id, req.body);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const updateStatus = async (req, res, next) => {
  try {
    const result = await categoriaService.updateStatus(req.params.id, req.body);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const removeCategory = async (req, res, next) => {
  try {
    const result = await categoriaService.removeCategory(req.params.id);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  listCategories,
  getCategory,
  createCategory,
  updateCategory,
  updateStatus,
  removeCategory
};
