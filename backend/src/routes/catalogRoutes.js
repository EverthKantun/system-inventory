const express = require('express');
const router = express.Router();

const categoriaController = require('../controllers/categoriaController');
const productoController = require('../controllers/productoController');
const proveedorController = require('../controllers/proveedorController');
const almacenController = require('../controllers/almacenController');
const ubicacionController = require('../controllers/ubicacionController');

const categoriaValidator = require('../validators/categoriaValidator');
const productoValidator = require('../validators/productoValidator');
const proveedorValidator = require('../validators/proveedorValidator');
const almacenValidator = require('../validators/almacenValidator');
const ubicacionValidator = require('../validators/ubicacionValidator');
const authMiddleware = require('../middlewares/authMiddleware');

const adminOrManager = ['Administrador', 'Gerente'];
const adminOnly = ['Administrador'];

router.get('/api/categorias', authMiddleware.verifyToken, authMiddleware.authorize(adminOrManager), categoriaController.listCategories);
router.get('/api/categorias/:id', authMiddleware.verifyToken, authMiddleware.authorize(adminOrManager), categoriaController.getCategory);
router.post('/api/categorias', authMiddleware.verifyToken, authMiddleware.authorize(adminOnly), categoriaValidator.create, categoriaController.createCategory);
router.put('/api/categorias/:id', authMiddleware.verifyToken, authMiddleware.authorize(adminOnly), categoriaValidator.update, categoriaController.updateCategory);
router.patch('/api/categorias/:id/status', authMiddleware.verifyToken, authMiddleware.authorize(adminOnly), categoriaValidator.status, categoriaController.updateStatus);
router.delete('/api/categorias/:id', authMiddleware.verifyToken, authMiddleware.authorize(adminOnly), categoriaController.removeCategory);

router.get('/api/productos', authMiddleware.verifyToken, authMiddleware.authorize(adminOrManager), productoController.listProducts);
router.get('/api/productos/:id', authMiddleware.verifyToken, authMiddleware.authorize(adminOrManager), productoController.getProduct);
router.post('/api/productos', authMiddleware.verifyToken, authMiddleware.authorize(adminOnly), productoValidator.create, productoController.createProduct);
router.put('/api/productos/:id', authMiddleware.verifyToken, authMiddleware.authorize(adminOnly), productoValidator.update, productoController.updateProduct);
router.patch('/api/productos/:id/status', authMiddleware.verifyToken, authMiddleware.authorize(adminOnly), productoValidator.status, productoController.updateStatus);
router.delete('/api/productos/:id', authMiddleware.verifyToken, authMiddleware.authorize(adminOnly), productoController.removeProduct);

router.get('/api/proveedores', authMiddleware.verifyToken, authMiddleware.authorize(adminOrManager), proveedorController.listProviders);
router.get('/api/proveedores/:id', authMiddleware.verifyToken, authMiddleware.authorize(adminOrManager), proveedorController.getProvider);
router.post('/api/proveedores', authMiddleware.verifyToken, authMiddleware.authorize(adminOnly), proveedorValidator.create, proveedorController.createProvider);
router.put('/api/proveedores/:id', authMiddleware.verifyToken, authMiddleware.authorize(adminOnly), proveedorValidator.update, proveedorController.updateProvider);
router.patch('/api/proveedores/:id/status', authMiddleware.verifyToken, authMiddleware.authorize(adminOnly), proveedorValidator.status, proveedorController.updateStatus);
router.delete('/api/proveedores/:id', authMiddleware.verifyToken, authMiddleware.authorize(adminOnly), proveedorController.removeProvider);

router.get('/api/almacenes', authMiddleware.verifyToken, authMiddleware.authorize(adminOrManager), almacenController.listWarehouses);
router.get('/api/almacenes/:id', authMiddleware.verifyToken, authMiddleware.authorize(adminOrManager), almacenController.getWarehouse);
router.post('/api/almacenes', authMiddleware.verifyToken, authMiddleware.authorize(adminOnly), almacenValidator.create, almacenController.createWarehouse);
router.put('/api/almacenes/:id', authMiddleware.verifyToken, authMiddleware.authorize(adminOnly), almacenValidator.update, almacenController.updateWarehouse);
router.patch('/api/almacenes/:id/status', authMiddleware.verifyToken, authMiddleware.authorize(adminOnly), almacenValidator.status, almacenController.updateStatus);
router.delete('/api/almacenes/:id', authMiddleware.verifyToken, authMiddleware.authorize(adminOnly), almacenController.removeWarehouse);

router.get('/api/ubicaciones', authMiddleware.verifyToken, authMiddleware.authorize(adminOrManager), ubicacionController.listLocations);
router.get('/api/ubicaciones/:id', authMiddleware.verifyToken, authMiddleware.authorize(adminOrManager), ubicacionController.getLocation);
router.post('/api/ubicaciones', authMiddleware.verifyToken, authMiddleware.authorize(adminOnly), ubicacionValidator.create, ubicacionController.createLocation);
router.put('/api/ubicaciones/:id', authMiddleware.verifyToken, authMiddleware.authorize(adminOnly), ubicacionValidator.update, ubicacionController.updateLocation);
router.patch('/api/ubicaciones/:id/status', authMiddleware.verifyToken, authMiddleware.authorize(adminOnly), ubicacionValidator.status, ubicacionController.updateStatus);
router.delete('/api/ubicaciones/:id', authMiddleware.verifyToken, authMiddleware.authorize(adminOnly), ubicacionController.removeLocation);

module.exports = router;
