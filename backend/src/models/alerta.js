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
    allowNull: false,
    validate: {
      notEmpty: {
        msg: 'El mensaje de la alerta es obligatorio.'
      },
      len: {
        args: [2, 255],
        msg: 'El mensaje de la alerta debe tener entre 2 y 255 caracteres.'
      }
    }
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
  timestamps: true,
  hooks: {
    beforeSave: (alerta) => {
      if (alerta.mensaje) {
        alerta.mensaje = alerta.mensaje.trim();
      }
    }
  },
  indexes: [
    { fields: ['producto_id'] },
    { fields: ['leida'] }
  ]
});

module.exports = Alerta;
