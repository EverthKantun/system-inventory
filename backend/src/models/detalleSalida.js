const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class DetalleSalida extends Model {
  static associate(models) {
    DetalleSalida.belongsTo(models.Salida, { foreignKey: 'salidaId', as: 'salida' });
    DetalleSalida.belongsTo(models.Producto, { foreignKey: 'productoId', as: 'producto' });
    DetalleSalida.belongsTo(models.Ubicacion, { foreignKey: 'ubicacionId', as: 'ubicacion' });
  }
}

DetalleSalida.init({
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  salidaId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'salida_id'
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
        msg: 'La cantidad del detalle debe ser de al menos 1.'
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
  modelName: 'DetalleSalida',
  tableName: 'detalle_salidas',
  underscored: true,
  timestamps: true,
  indexes: [
    { fields: ['salida_id'] },
    { fields: ['producto_id'] },
    { fields: ['ubicacion_id'] }
  ]
});

module.exports = DetalleSalida;
