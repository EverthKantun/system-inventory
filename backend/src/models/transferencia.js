const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class Transferencia extends Model {
  static associate(models) {
    Transferencia.belongsTo(models.Usuario, { foreignKey: 'usuarioId', as: 'usuario' });
    Transferencia.hasMany(models.DetalleTransferencia, { foreignKey: 'transferenciaId', as: 'detalles' });
  }
}

Transferencia.init({
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  codigo: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: {
      name: 'uk_transferencias_codigo',
      msg: 'El folio de la transferencia ya está registrado.'
    }
  },
  usuarioId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'usuario_id'
  },
  fechaTransferencia: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
    field: 'fecha_transferencia'
  },
  observaciones: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  sequelize,
  modelName: 'Transferencia',
  tableName: 'transferencias',
  underscored: true,
  timestamps: true
});

module.exports = Transferencia;
