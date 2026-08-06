require('dotenv').config();

const sequelize = require('../config/database');
const db = require('../models');

async function testConnection() {
  const requiredEnv = [
    'NODE_ENV',
    'PORT',
    'DB_HOST',
    'DB_PORT',
    'DB_NAME',
    'DB_USER',
    'JWT_SECRET'
  ];

  const missingEnv = requiredEnv.filter(key => {
    const value = process.env[key];
    return value === undefined || value === null || value === '';
  });

  if (missingEnv.length > 0) {
    console.error('Faltan variables de entorno:', missingEnv.join(', '));
    process.exit(1);
  }

  if (process.env.DB_PASSWORD === undefined && process.env.DB_PASS === undefined) {
    console.error('Falta la variable DB_PASSWORD o DB_PASS para la conexión a MySQL.');
    process.exit(1);
  }

  try {
    await sequelize.authenticate();
    const modelNames = Object.keys(db).filter(name => name !== 'sequelize' && name !== 'Sequelize');

    if (modelNames.length !== 17) {
      console.error(`Error: se esperaban 17 modelos cargados y se encontraron ${modelNames.length}`);
      process.exit(1);
    }

    const roles = await db.Role.findAll({ limit: 1 });
    console.log('Conexión a Sequelize verificada.');
    console.log(`Modelos cargados: ${modelNames.length}`);
    console.log(`Lectura de roles correcta: ${roles.length} registro(s) encontrado(s)`);
    console.log('Prueba de conexión finalizada correctamente.');
    process.exit(0);
  } catch (error) {
    console.error('Error al verificar la conexión:', error.message);
    process.exit(1);
  }
}

testConnection();
