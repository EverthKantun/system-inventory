const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class Auditoria extends Model {
  static associate(models) {
    Auditoria.belongsTo(models.Usuario, { foreignKey: 'usuarioId', as: 'usuario' });
  }
}

Auditoria.init({
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  usuarioId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'usuario_id'
  },
  accion: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: {
      notEmpty: {
        msg: 'La acción es obligatoria.'
      }
    }
  },
  tablaAfectada: {
    type: DataTypes.STRING(50),
    allowNull: false,
    field: 'tabla_afectada',
    validate: {
      notEmpty: {
        msg: 'La tabla afectada es obligatoria.'
      }
    }
  },
  registroId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'registro_id'
  },
  detalle: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  ipAddress: {
    type: DataTypes.STRING(45),
    allowNull: true,
    field: 'ip_address'
  },
  fecha: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  }
}, {
  sequelize,
  modelName: 'Auditoria',
  tableName: 'auditoria',
  underscored: true,
  timestamps: true,
  hooks: {
    beforeSave: (auditoria) => {
      if (auditoria.accion) {
        auditoria.accion = auditoria.accion.trim();
      }
      if (auditoria.tablaAfectada) {
        auditoria.tablaAfectada = auditoria.tablaAfectada.trim();
      }
      if (auditoria.detalle) {
        auditoria.detalle = auditoria.detalle.trim();
      }
    }
  },
  indexes: [
    { fields: ['usuario_id'] },
    { fields: ['tabla_afectada'] },
    { fields: ['fecha'] }
  ]
});

module.exports = Auditoria;
