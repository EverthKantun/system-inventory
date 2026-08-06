const express = require('express');
const router = express.Router();

const movimientoController = require('../controllers/movimientoController');
const inventarioController = require('../controllers/inventarioController');

const entradaValidator = require('../validators/entradaValidator');
const salidaValidator = require('../validators/salidaValidator');
const transferenciaValidator = require('../validators/transferenciaValidator');
const inventarioValidator = require('../validators/inventarioValidator');

const authMiddleware = require('../middlewares/authMiddleware');

const allRoles = ['Administrador', 'Gerente', 'Almacenista'];
const adminOrManager = ['Administrador', 'Gerente'];

// --- ENTRADAS ---
router.post(
  '/api/entradas',
  authMiddleware.verifyToken,
  authMiddleware.authorize(allRoles),
  entradaValidator.registrar,
  movimientoController.registrarEntrada
);
router.get(
  '/api/entradas',
  authMiddleware.verifyToken,
  authMiddleware.authorize(allRoles),
  movimientoController.listarEntradas
);
router.get(
  '/api/entradas/:id',
  authMiddleware.verifyToken,
  authMiddleware.authorize(allRoles),
  entradaValidator.getDetail,
  movimientoController.obtenerEntrada
);

// --- SALIDAS ---
router.post(
  '/api/salidas',
  authMiddleware.verifyToken,
  authMiddleware.authorize(allRoles),
  salidaValidator.registrar,
  movimientoController.registrarSalida
);
router.get(
  '/api/salidas',
  authMiddleware.verifyToken,
  authMiddleware.authorize(allRoles),
  movimientoController.listarSalidas
);
router.get(
  '/api/salidas/:id',
  authMiddleware.verifyToken,
  authMiddleware.authorize(allRoles),
  salidaValidator.getDetail,
  movimientoController.obtenerSalida
);

// --- TRANSFERENCIAS ---
router.post(
  '/api/transferencias',
  authMiddleware.verifyToken,
  authMiddleware.authorize(allRoles),
  transferenciaValidator.registrar,
  movimientoController.registrarTransferencia
);
router.get(
  '/api/transferencias',
  authMiddleware.verifyToken,
  authMiddleware.authorize(allRoles),
  movimientoController.listarTransferencias
);
router.get(
  '/api/transferencias/:id',
  authMiddleware.verifyToken,
  authMiddleware.authorize(allRoles),
  transferenciaValidator.getDetail,
  movimientoController.obtenerTransferencia
);

// --- INVENTARIO ---
router.get(
  '/api/inventario',
  authMiddleware.verifyToken,
  authMiddleware.authorize(allRoles),
  inventarioValidator.listar,
  inventarioController.listarInventario
);
router.get(
  '/api/inventario/consolidado',
  authMiddleware.verifyToken,
  authMiddleware.authorize(allRoles),
  inventarioController.listarConsolidado
);

// Aliases plurales para mayor robustez
router.get(
  '/api/inventarios',
  authMiddleware.verifyToken,
  authMiddleware.authorize(allRoles),
  inventarioValidator.listar,
  inventarioController.listarInventario
);
router.get(
  '/api/inventarios/consolidado',
  authMiddleware.verifyToken,
  authMiddleware.authorize(allRoles),
  inventarioController.listarConsolidado
);

// --- KARDEX ---
router.get(
  '/api/kardex',
  authMiddleware.verifyToken,
  authMiddleware.authorize(allRoles),
  inventarioController.listarKardex
);
router.get(
  '/api/kardex/producto/:id',
  authMiddleware.verifyToken,
  authMiddleware.authorize(allRoles),
  inventarioValidator.kardexProducto,
  inventarioController.obtenerKardexPorProducto
);

module.exports = router;
