const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class DetalleTransferencia extends Model {
  static associate(models) {
    DetalleTransferencia.belongsTo(models.Transferencia, { foreignKey: 'transferenciaId', as: 'transferencia' });
    DetalleTransferencia.belongsTo(models.Producto, { foreignKey: 'productoId', as: 'producto' });
    DetalleTransferencia.belongsTo(models.Ubicacion, { foreignKey: 'ubicacionOrigenId', as: 'ubicacionOrigen' });
    DetalleTransferencia.belongsTo(models.Ubicacion, { foreignKey: 'ubicacionDestinoId', as: 'ubicacionDestino' });
  }
}

DetalleTransferencia.init({
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  transferenciaId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'transferencia_id'
  },
  productoId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'producto_id'
  },
  ubicacionOrigenId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'ubicacion_origen_id'
  },
  ubicacionDestinoId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'ubicacion_destino_id',
    validate: {
      isNotEqual(value) {
        if (value === this.ubicacionOrigenId) {
          throw new Error('La ubicación de destino debe ser diferente a la ubicación de origen.');
        }
      }
    }
  },
  cantidad: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: {
        args: [1],
        msg: 'La cantidad a transferir debe ser de al menos 1.'
      }
    }
  }
}, {
  sequelize,
  modelName: 'DetalleTransferencia',
  tableName: 'detalle_transferencias',
  underscored: true,
  timestamps: true,
  indexes: [
    { fields: ['transferencia_id'] },
    { fields: ['producto_id'] },
    { fields: ['ubicacion_origen_id'] },
    { fields: ['ubicacion_destino_id'] }
  ]
});

module.exports = DetalleTransferencia;
