const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class Salida extends Model {
  static associate(models) {
    Salida.belongsTo(models.Usuario, { foreignKey: 'usuarioId', as: 'usuario' });
    Salida.hasMany(models.DetalleSalida, { foreignKey: 'salidaId', as: 'detalles' });
  }
}

Salida.init({
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  codigo: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: {
      name: 'uk_salidas_codigo',
      msg: 'El folio de la salida ya está registrado.'
    }
  },
  usuarioId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'usuario_id'
  },
  fechaSalida: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
    field: 'fecha_salida'
  },
  tipoMovimiento: {
    type: DataTypes.STRING(50),
    allowNull: false,
    field: 'tipo_movimiento'
  },
  numeroComprobante: {
    type: DataTypes.STRING(100),
    allowNull: true,
    field: 'numero_comprobante'
  },
  totalValorizado: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0.00,
    field: 'total_valorizado',
    validate: {
      min: {
        args: [0.00],
        msg: 'El total valorizado no puede ser negativo.'
      }
    }
  },
  observaciones: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  sequelize,
  modelName: 'Salida',
  tableName: 'salidas',
  underscored: true,
  timestamps: true
});

module.exports = Salida;
