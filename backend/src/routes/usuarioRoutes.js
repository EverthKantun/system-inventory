const express = require('express');
const router = express.Router();
const usuarioController = require('../controllers/usuarioController');
const usuarioValidator = require('../validators/usuarioValidator');
const authMiddleware = require('../middlewares/authMiddleware');

router.get('/api/roles', authMiddleware.verifyToken, authMiddleware.authorize(['Administrador', 'Gerente']), usuarioController.listRoles);
router.get('/api/roles/:id', authMiddleware.verifyToken, authMiddleware.authorize(['Administrador', 'Gerente']), usuarioController.getRole);

router.get('/api/usuarios', authMiddleware.verifyToken, authMiddleware.authorize(['Administrador', 'Gerente']), usuarioController.listUsers);
router.get('/api/usuarios/:id', authMiddleware.verifyToken, authMiddleware.authorize(['Administrador', 'Gerente']), usuarioController.getUser);
router.post('/api/usuarios', authMiddleware.verifyToken, authMiddleware.authorize(['Administrador']), usuarioValidator.create, usuarioController.createUser);
router.put('/api/usuarios/:id', authMiddleware.verifyToken, authMiddleware.authorize(['Administrador']), usuarioValidator.update, usuarioController.updateUser);
router.patch('/api/usuarios/:id/status', authMiddleware.verifyToken, authMiddleware.authorize(['Administrador']), usuarioValidator.status, usuarioController.updateStatus);
router.patch('/api/usuarios/:id/password', authMiddleware.verifyToken, authMiddleware.authorize(['Administrador']), usuarioValidator.password, usuarioController.updatePassword);

module.exports = router;
