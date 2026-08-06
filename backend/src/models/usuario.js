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
    allowNull: false,
    validate: {
      notEmpty: {
        msg: 'El nombre es obligatorio.'
      },
      len: {
        args: [2, 100],
        msg: 'El nombre debe tener entre 2 y 100 caracteres.'
      }
    }
  },
  apellido: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: {
      notEmpty: {
        msg: 'El apellido es obligatorio.'
      },
      len: {
        args: [2, 100],
        msg: 'El apellido debe tener entre 2 y 100 caracteres.'
      }
    }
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
      },
      len: {
        args: [5, 150],
        msg: 'El correo debe tener entre 5 y 150 caracteres.'
      }
    }
  },
  password: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      len: {
        args: [6, 255],
        msg: 'La contraseña debe tener al menos 6 caracteres.'
      }
    }
  },
  rolId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'rol_id',
    validate: {
      isInt: {
        msg: 'El rol debe ser un número entero.'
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
  modelName: 'Usuario',
  tableName: 'usuarios',
  underscored: true,
  timestamps: true,
  paranoid: false,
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
      if (user.password) {
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(user.password, salt);
      }
    },
    beforeUpdate: async (user) => {
      if (user.changed('password')) {
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(user.password, salt);
      }
    }
  },
  indexes: [
    {
      fields: ['email']
    },
    {
      fields: ['rol_id']
    },
    {
      fields: ['activo']
    }
  ]
});

module.exports = Usuario;
