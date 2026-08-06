const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class Inventario extends Model {
  static associate(models) {
    Inventario.belongsTo(models.Producto, { foreignKey: 'productoId', as: 'producto' });
    Inventario.belongsTo(models.Ubicacion, { foreignKey: 'ubicacionId', as: 'ubicacion' });
  }
}

Inventario.init({
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  productoId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'producto_id',
    unique: 'uk_inventarios_prod_ubic'
  },
  ubicacionId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'ubicacion_id',
    unique: 'uk_inventarios_prod_ubic'
  },
  cantidad: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    validate: {
      min: {
        args: [0],
        msg: 'La cantidad en inventario no puede ser negativa.'
      }
    }
  }
}, {
  sequelize,
  modelName: 'Inventario',
  tableName: 'inventarios',
  underscored: true,
  timestamps: true,
  indexes: [
    { fields: ['producto_id'] },
    { fields: ['ubicacion_id'] }
  ]
});

module.exports = Inventario;
