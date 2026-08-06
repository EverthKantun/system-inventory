const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authValidator = require('../validators/authValidator');
const authMiddleware = require('../middlewares/authMiddleware');

router.post('/api/auth/login', authValidator.login, authController.login);
router.post('/api/auth/logout', authMiddleware.verifyToken, authController.logout);
router.get('/api/auth/profile', authMiddleware.verifyToken, authController.profile);

module.exports = router;
