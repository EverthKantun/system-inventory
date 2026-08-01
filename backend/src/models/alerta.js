const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class Alerta extends Model {
  static associate(models) {
    Alerta.belongsTo(models.Producto, { foreignKey: 'productoId', as: 'producto' });
  }
}

Alerta.init({
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  productoId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'producto_id'
  },
  mensaje: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  leida: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  }
}, {
  sequelize,
  modelName: 'Alerta',
  tableName: 'alertas',
  underscored: true,
  timestamps: true
});

module.exports = Alerta;
