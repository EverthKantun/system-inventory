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
    }
  },
  descripcion: {
    type: DataTypes.STRING(255),
    allowNull: true
  }
}, {
  sequelize,
  modelName: 'Role',
  tableName: 'roles',
  underscored: true,
  timestamps: true
});

module.exports = Role;
