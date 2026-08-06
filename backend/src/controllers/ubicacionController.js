const ubicacionService = require('../services/ubicacionService');

const listLocations = async (req, res, next) => {
  try {
    const result = await ubicacionService.listLocations({
      q: req.query.q,
      almacenId: req.query.almacenId,
      activo: req.query.activo !== undefined ? req.query.activo === 'true' : undefined,
      page: req.query.page || 1,
      limit: req.query.limit || 20
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const getLocation = async (req, res, next) => {
  try {
    const result = await ubicacionService.getLocation(req.params.id);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const createLocation = async (req, res, next) => {
  try {
    const result = await ubicacionService.createLocation(req.body);
    return res.status(201).json(result);
  } catch (error) {
    return next(error);
  }
};

const updateLocation = async (req, res, next) => {
  try {
    const result = await ubicacionService.updateLocation(req.params.id, req.body);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const updateStatus = async (req, res, next) => {
  try {
    const result = await ubicacionService.updateStatus(req.params.id, req.body);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const removeLocation = async (req, res, next) => {
  try {
    const result = await ubicacionService.removeLocation(req.params.id);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  listLocations,
  getLocation,
  createLocation,
  updateLocation,
  updateStatus,
  removeLocation
};
