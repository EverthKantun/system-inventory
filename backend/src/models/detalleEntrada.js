const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class DetalleEntrada extends Model {
  static associate(models) {
    DetalleEntrada.belongsTo(models.Entrada, { foreignKey: 'entradaId', as: 'entrada' });
    DetalleEntrada.belongsTo(models.Producto, { foreignKey: 'productoId', as: 'producto' });
    DetalleEntrada.belongsTo(models.Ubicacion, { foreignKey: 'ubicacionId', as: 'ubicacion' });
  }
}

DetalleEntrada.init({
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  entradaId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'entrada_id'
  },
  productoId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'producto_id'
  },
  ubicacionId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'ubicacion_id'
  },
  cantidad: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: {
        args: [1],
        msg: 'La cantidad del detalle debe ser mayor o igual a 1.'
      }
    }
  },
  precioUnitario: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    field: 'precio_unitario',
    validate: {
      min: {
        args: [0.00],
        msg: 'El precio unitario no puede ser negativo.'
      }
    }
  }
}, {
  sequelize,
  modelName: 'DetalleEntrada',
  tableName: 'detalle_entradas',
  underscored: true,
  timestamps: true,
  indexes: [
    { fields: ['entrada_id'] },
    { fields: ['producto_id'] },
    { fields: ['ubicacion_id'] }
  ]
});

module.exports = DetalleEntrada;
