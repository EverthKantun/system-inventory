const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class Role extends Model {
  static associate(models) {
    Role.hasMany(models.Usuario, { foreignKey: 'rolId', as: 'usuarios' });
  }
}

Role.init({
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  nombre: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: {
      name: 'uk_roles_nombre',
      msg: 'El nombre del rol ya está registrado.'
    },
    validate: {
      notEmpty: {
        msg: 'El nombre del rol es obligatorio.'
      },
      len: {
        args: [2, 50],
        msg: 'El nombre del rol debe tener entre 2 y 50 caracteres.'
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
  }
}, {
  sequelize,
  modelName: 'Role',
  tableName: 'roles',
  underscored: true,
  timestamps: true,
  paranoid: false,
  indexes: [
    {
      unique: true,
      fields: ['nombre']
    }
  ]
});

module.exports = Role;
