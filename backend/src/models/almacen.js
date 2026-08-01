const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class Almacen extends Model {
  static associate(models) {
    Almacen.hasMany(models.Ubicacion, { foreignKey: 'almacenId', as: 'ubicaciones' });
  }
}

Almacen.init({
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  nombre: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: {
      name: 'uk_almacenes_nombre',
      msg: 'El nombre del almacén ya está registrado.'
    }
  },
  direccion: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  activo: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true
  }
}, {
  sequelize,
  modelName: 'Almacen',
  tableName: 'almacenes',
  underscored: true,
  timestamps: true,
  scopes: {
    activos: {
      where: { activo: true }
    }
  }
});

module.exports = Almacen;
