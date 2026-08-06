const { Sequelize } = require('sequelize');
require('dotenv').config();

const dbHost = process.env.DB_HOST || 'localhost';
const dbUser = process.env.DB_USER || 'root';
const dbPass = process.env.DB_PASSWORD || process.env.DB_PASS || '';
const dbName = process.env.DB_NAME || 'inventory_system_db';
const dbPort = Number(process.env.DB_PORT) || 3306;

const sequelize = new Sequelize(dbName, dbUser, dbPass, {
  host: dbHost,
  port: dbPort,
  dialect: 'mysql',
  timezone: '+00:00', // Guardar todas las fechas en formato UTC
  logging: process.env.NODE_ENV === 'development' ? console.log : false,
  define: {
    timestamps: true,
    underscored: true,
    freezeTableName: true
  },
  dialectOptions: {
    decimalNumbers: true // Evita que los tipos DECIMAL se retornen como string en JS
  }
});

module.exports = sequelize;
