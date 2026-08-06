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
    },
    validate: {
      notEmpty: {
        msg: 'El nombre de la categoría es obligatorio.'
      },
      len: {
        args: [2, 100],
        msg: 'El nombre de la categoría debe tener entre 2 y 100 caracteres.'
      }
    }
  },
  descripcion: {
    type: DataTypes.STRING(255),
    allowNull: true,
    validate: {
      len: {
        args: [0, 255],
        msg: 'La descripción no puede superar 255 caracteres.'
      }
    }
  },
  activo: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true
  }
}, {
  sequelize,
  modelName: 'Categoria',
  tableName: 'categorias',
  underscored: true,
  timestamps: true,
  paranoid: true,
  hooks: {
    beforeSave: (categoria) => {
      if (categoria.nombre) {
        categoria.nombre = categoria.nombre.trim();
      }
      if (categoria.descripcion) {
        categoria.descripcion = categoria.descripcion.trim();
      }
    }
  },
  indexes: [
    { fields: ['nombre'] },
    { fields: ['activo'] }
  ]
});

module.exports = Categoria;
