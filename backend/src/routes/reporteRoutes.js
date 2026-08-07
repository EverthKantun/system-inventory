const express = require('express');
const router = express.Router();

const alertaController = require('../controllers/alertaController');
const auditoriaController = require('../controllers/auditoriaController');
const reporteController = require('../controllers/reporteController');
const dashboardController = require('../controllers/dashboardController');
const exportController = require('../controllers/exportController');

const alertaValidator = require('../validators/alertaValidator');
const auditoriaValidator = require('../validators/auditoriaValidator');
const reporteValidator = require('../validators/reporteValidator');
const exportValidator = require('../validators/exportValidator');

const authMiddleware = require('../middlewares/authMiddleware');

const allRoles = ['Administrador', 'Gerente', 'Almacenista'];
const adminOrManager = ['Administrador', 'Gerente'];

// --- ALERTAS ---
// Visibles para todos los roles operativos; marcar como leídas también, ya que
// suele ser el Almacenista quien reabastece y reconoce la alerta en piso.
router.get(
  '/api/alertas',
  authMiddleware.verifyToken,
  authMiddleware.authorize(allRoles),
  alertaValidator.listar,
  alertaController.listarAlertas
);
router.get(
  '/api/alertas/resumen',
  authMiddleware.verifyToken,
  authMiddleware.authorize(allRoles),
  alertaController.obtenerResumen
);
router.patch(
  '/api/alertas/leer-todas',
  authMiddleware.verifyToken,
  authMiddleware.authorize(adminOrManager),
  alertaController.marcarTodasLeidas
);
router.patch(
  '/api/alertas/:id/leer',
  authMiddleware.verifyToken,
  authMiddleware.authorize(allRoles),
  alertaValidator.marcarLeida,
  alertaController.marcarLeida
);

// --- AUDITORÍA ---
// Solo Administrador y Gerente pueden revisar la bitácora del sistema.
router.get(
  '/api/auditoria',
  authMiddleware.verifyToken,
  authMiddleware.authorize(adminOrManager),
  auditoriaValidator.listar,
  auditoriaController.listarAuditoria
);
router.get(
  '/api/auditoria/:id',
  authMiddleware.verifyToken,
  authMiddleware.authorize(adminOrManager),
  auditoriaValidator.getDetail,
  auditoriaController.obtenerAuditoria
);

// --- REPORTES ---
router.get(
  '/api/reportes/valorizado',
  authMiddleware.verifyToken,
  authMiddleware.authorize(adminOrManager),
  reporteValidator.valorizado,
  reporteController.valorizado
);
router.get(
  '/api/reportes/stock-bajo',
  authMiddleware.verifyToken,
  authMiddleware.authorize(adminOrManager),
  reporteController.stockBajo
);
router.get(
  '/api/reportes/movimientos',
  authMiddleware.verifyToken,
  authMiddleware.authorize(adminOrManager),
  reporteValidator.movimientos,
  reporteController.movimientos
);
router.get(
  '/api/reportes/existencias-por-almacen',
  authMiddleware.verifyToken,
  authMiddleware.authorize(adminOrManager),
  reporteController.existenciasPorAlmacen
);

// --- DASHBOARD ---
router.get(
  '/api/dashboard',
  authMiddleware.verifyToken,
  authMiddleware.authorize(adminOrManager),
  dashboardController.obtenerDashboard
);

// --- EXPORTACIONES (CSV) ---
router.get(
  '/api/exportaciones/inventario',
  authMiddleware.verifyToken,
  authMiddleware.authorize(adminOrManager),
  exportController.inventarioConsolidado
);
router.get(
  '/api/exportaciones/inventario/detallado',
  authMiddleware.verifyToken,
  authMiddleware.authorize(adminOrManager),
  exportController.inventarioDetallado
);
router.get(
  '/api/exportaciones/kardex',
  authMiddleware.verifyToken,
  authMiddleware.authorize(adminOrManager),
  exportValidator.fechaRango,
  exportController.kardex
);
router.get(
  '/api/exportaciones/movimientos/:tipo',
  authMiddleware.verifyToken,
  authMiddleware.authorize(adminOrManager),
  exportValidator.movimientosTipo,
  exportController.movimientos
);
router.get(
  '/api/exportaciones/alertas',
  authMiddleware.verifyToken,
  authMiddleware.authorize(adminOrManager),
  exportController.alertas
);

module.exports = router;
