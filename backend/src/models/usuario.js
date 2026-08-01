const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const bcrypt = require('bcryptjs');

class Usuario extends Model {
  static associate(models) {
    Usuario.belongsTo(models.Role, { foreignKey: 'rolId', as: 'rol' });
    Usuario.hasMany(models.Entrada, { foreignKey: 'usuarioId', as: 'entradas' });
    Usuario.hasMany(models.Salida, { foreignKey: 'usuarioId', as: 'salidas' });
    Usuario.hasMany(models.Transferencia, { foreignKey: 'usuarioId', as: 'transferencias' });
    Usuario.hasMany(models.Auditoria, { foreignKey: 'usuarioId', as: 'auditorias' });
  }

  async checkPassword(password) {
    return bcrypt.compare(password, this.password);
  }
}

Usuario.init({
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  nombre: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  apellido: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  email: {
    type: DataTypes.STRING(150),
    allowNull: false,
    unique: {
      name: 'uk_usuarios_email',
      msg: 'El correo electrónico ya está registrado.'
    },
    validate: {
      isEmail: {
        msg: 'Debe ingresar un correo electrónico válido.'
      }
    }
  },
  password: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  rolId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'rol_id'
  },
  activo: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true
  }
}, {
  sequelize,
  modelName: 'Usuario',
  tableName: 'usuarios',
  underscored: true,
  timestamps: true,
  defaultScope: {
    attributes: { exclude: ['password'] }
  },
  scopes: {
    withPassword: {
      attributes: {}
    },
    activos: {
      where: { activo: true }
    }
  },
  hooks: {
    beforeCreate: async (user) => {
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(user.password, salt);
    },
    beforeUpdate: async (user) => {
      if (user.changed('password')) {
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(user.password, salt);
      }
    }
  }
});

module.exports = Usuario;
