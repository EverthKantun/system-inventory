const entradaService = require('../services/entradaService');
const salidaService = require('../services/salidaService');
const transferenciaService = require('../services/transferenciaService');

// --- ENTRADAS ---
const registrarEntrada = async (req, res, next) => {
  try {
    const result = await entradaService.registrarEntrada(req.body, req.user.id, req.ip);
    return res.status(201).json(result);
  } catch (error) {
    return next(error);
  }
};

const obtenerEntrada = async (req, res, next) => {
  try {
    const result = await entradaService.obtenerEntrada(req.params.id);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const listarEntradas = async (req, res, next) => {
  try {
    const result = await entradaService.listarEntradas(req.query);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

// --- SALIDAS ---
const registrarSalida = async (req, res, next) => {
  try {
    const result = await salidaService.registrarSalida(req.body, req.user.id, req.ip);
    return res.status(201).json(result);
  } catch (error) {
    return next(error);
  }
};

const obtenerSalida = async (req, res, next) => {
  try {
    const result = await salidaService.obtenerSalida(req.params.id);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const listarSalidas = async (req, res, next) => {
  try {
    const result = await salidaService.listarSalidas(req.query);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

// --- TRANSFERENCIAS ---
const registrarTransferencia = async (req, res, next) => {
  try {
    const result = await transferenciaService.registrarTransferencia(req.body, req.user.id, req.ip);
    return res.status(201).json(result);
  } catch (error) {
    return next(error);
  }
};

const obtenerTransferencia = async (req, res, next) => {
  try {
    const result = await transferenciaService.obtenerTransferencia(req.params.id);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const listarTransferencias = async (req, res, next) => {
  try {
    const result = await transferenciaService.listarTransferencias(req.query);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  registrarEntrada,
  obtenerEntrada,
  listarEntradas,
  registrarSalida,
  obtenerSalida,
  listarSalidas,
  registrarTransferencia,
  obtenerTransferencia,
  listarTransferencias
};
