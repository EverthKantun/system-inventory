const usuarioService = require('../services/usuarioService');

const listUsers = async (req, res, next) => {
  try {
    const result = await usuarioService.listUsers();
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const getUser = async (req, res, next) => {
  try {
    const result = await usuarioService.getUser(req.params.id);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const createUser = async (req, res, next) => {
  try {
    const result = await usuarioService.createUser(req.body);
    return res.status(201).json(result);
  } catch (error) {
    return next(error);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const result = await usuarioService.updateUser(req.params.id, req.body);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const updateStatus = async (req, res, next) => {
  try {
    const result = await usuarioService.updateStatus(req.params.id, req.body);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const updatePassword = async (req, res, next) => {
  try {
    const result = await usuarioService.updatePassword(req.params.id, req.body);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const listRoles = async (req, res, next) => {
  try {
    const result = await usuarioService.listRoles();
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const getRole = async (req, res, next) => {
  try {
    const result = await usuarioService.getRole(req.params.id);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  listUsers,
  getUser,
  createUser,
  updateUser,
  updateStatus,
  updatePassword,
  listRoles,
  getRole
};
