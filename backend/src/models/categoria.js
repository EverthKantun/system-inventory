const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class Categoria extends Model {
  static associate(models) {
    Categoria.hasMany(models.Producto, { foreignKey: 'categoriaId', as: 'productos' });
  }
}

Categoria.init({
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  nombre: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: {
      name: 'uk_categorias_nombre',
      msg: 'El nombre de la categoría ya está registrado.'
    }
  },
  descripcion: {
    type: DataTypes.STRING(255),
    allowNull: true
  }
}, {
  sequelize,
  modelName: 'Categoria',
  tableName: 'categorias',
  underscored: true,
  timestamps: true
});

module.exports = Categoria;
