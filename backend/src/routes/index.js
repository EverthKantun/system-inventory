const express = require('express');
const router = express.Router();

router.get('/api/health', async (req, res) => {
  const sequelize = require('../config/database');
  const db = require('../models');

  try {
    await sequelize.authenticate();
    const roleCount = await db.Role.count();

    return res.status(200).json({
      status: 'OK',
      server: 'running',
      database: 'connected',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      roleCount
    });
  } catch (error) {
    return res.status(503).json({
      status: 'ERROR',
      server: 'running',
      database: 'disconnected',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      message: 'No se pudo verificar la conexión a la base de datos.'
    });
  }
});

module.exports = router;
