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
    },
    validate: {
      notEmpty: {
        msg: 'El código de la transferencia es obligatorio.'
      },
      len: {
        args: [2, 50],
        msg: 'El código de la transferencia debe tener entre 2 y 50 caracteres.'
      }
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
  timestamps: true,
  hooks: {
    beforeSave: (transferencia) => {
      if (transferencia.codigo) {
        transferencia.codigo = transferencia.codigo.trim().toUpperCase();
      }
      if (transferencia.observaciones) {
        transferencia.observaciones = transferencia.observaciones.trim();
      }
    }
  },
  indexes: [
    { fields: ['codigo'] },
    { fields: ['usuario_id'] },
    { fields: ['fecha_transferencia'] }
  ]
});

module.exports = Transferencia;
