const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class Kardex extends Model {
  static associate(models) {
    Kardex.belongsTo(models.Producto, { foreignKey: 'productoId', as: 'producto' });
    Kardex.belongsTo(models.Ubicacion, { foreignKey: 'ubicacionId', as: 'ubicacion' });
  }
}

Kardex.init({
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
  ubicacionId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'ubicacion_id'
  },
  tipoMovimiento: {
    type: DataTypes.STRING(50),
    allowNull: false,
    field: 'tipo_movimiento',
    validate: {
      notEmpty: {
        msg: 'El tipo de movimiento es obligatorio.'
      }
    }
  },
  referenciaId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'referencia_id'
  },
  referenciaTipo: {
    type: DataTypes.STRING(50),
    allowNull: false,
    field: 'referencia_tipo',
    validate: {
      notEmpty: {
        msg: 'El tipo de referencia es obligatorio.'
      }
    }
  },
  cantidad: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  saldoCantidad: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'saldo_cantidad',
    validate: {
      min: {
        args: [0],
        msg: 'El saldo acumulado de stock no puede ser negativo.'
      }
    }
  },
  costoUnitario: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    field: 'costo_unitario',
    validate: {
      min: {
        args: [0.00],
        msg: 'El costo unitario no puede ser negativo.'
      }
    }
  },
  fecha: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  }
}, {
  sequelize,
  modelName: 'Kardex',
  tableName: 'kardex',
  underscored: true,
  timestamps: true,
  indexes: [
    { fields: ['producto_id'] },
    { fields: ['ubicacion_id'] },
    { fields: ['referencia_id'] },
    { fields: ['fecha'] }
  ]
});

module.exports = Kardex;
