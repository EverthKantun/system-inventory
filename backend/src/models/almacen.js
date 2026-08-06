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
    },
    validate: {
      notEmpty: {
        msg: 'El nombre del almacén es obligatorio.'
      },
      len: {
        args: [2, 100],
        msg: 'El nombre del almacén debe tener entre 2 y 100 caracteres.'
      }
    }
  },
  direccion: {
    type: DataTypes.STRING(255),
    allowNull: true,
    validate: {
      len: {
        args: [0, 255],
        msg: 'La dirección no puede superar 255 caracteres.'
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
  modelName: 'Almacen',
  tableName: 'almacenes',
  underscored: true,
  timestamps: true,
  paranoid: true,
  scopes: {
    activos: {
      where: { activo: true }
    }
  },
  hooks: {
    beforeSave: (almacen) => {
      if (almacen.nombre) {
        almacen.nombre = almacen.nombre.trim();
      }
      if (almacen.direccion) {
        almacen.direccion = almacen.direccion.trim();
      }
    }
  },
  indexes: [
    { fields: ['nombre'] },
    { fields: ['activo'] }
  ]
});

module.exports = Almacen;
