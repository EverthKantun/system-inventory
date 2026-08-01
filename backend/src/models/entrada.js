const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class Entrada extends Model {
  static associate(models) {
    Entrada.belongsTo(models.Proveedor, { foreignKey: 'proveedorId', as: 'proveedor' });
    Entrada.belongsTo(models.Usuario, { foreignKey: 'usuarioId', as: 'usuario' });
    Entrada.hasMany(models.DetalleEntrada, { foreignKey: 'entradaId', as: 'detalles' });
  }
}

Entrada.init({
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  codigo: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: {
      name: 'uk_entradas_codigo',
      msg: 'El folio de la entrada ya está registrado.'
    }
  },
  proveedorId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'proveedor_id'
  },
  usuarioId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'usuario_id'
  },
  fechaEntrada: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
    field: 'fecha_entrada'
  },
  tipoComprobante: {
    type: DataTypes.STRING(50),
    allowNull: false,
    field: 'tipo_comprobante'
  },
  numeroComprobante: {
    type: DataTypes.STRING(100),
    allowNull: false,
    field: 'numero_comprobante'
  },
  total: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0.00,
    validate: {
      min: {
        args: [0.00],
        msg: 'El total de la entrada no puede ser negativo.'
      }
    }
  },
  observaciones: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  sequelize,
  modelName: 'Entrada',
  tableName: 'entradas',
  underscored: true,
  timestamps: true
});

module.exports = Entrada;
