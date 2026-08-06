const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class Proveedor extends Model {
  static associate(models) {
    Proveedor.hasMany(models.Entrada, { foreignKey: 'proveedorId', as: 'entradas' });
  }
}

Proveedor.init({
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  razonSocial: {
    type: DataTypes.STRING(150),
    allowNull: false,
    field: 'razon_social',
    unique: {
      name: 'uk_proveedores_razon_social',
      msg: 'La razón social ingresada ya está registrada.'
    },
    validate: {
      notEmpty: {
        msg: 'La razón social es obligatoria.'
      },
      len: {
        args: [2, 150],
        msg: 'La razón social debe tener entre 2 y 150 caracteres.'
      }
    }
  },
  rfc: {
    type: DataTypes.STRING(50),
    allowNull: true,
    unique: {
      name: 'uk_proveedores_rfc',
      msg: 'El RFC ingresado ya está registrado.'
    },
    validate: {
      len: {
        args: [0, 50],
        msg: 'El RFC no puede superar 50 caracteres.'
      }
    }
  },
  contacto: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  telefono: {
    type: DataTypes.STRING(20),
    allowNull: true
  },
  email: {
    type: DataTypes.STRING(150),
    allowNull: true,
    validate: {
      isEmail: {
        msg: 'Debe ingresar un correo electrónico de contacto válido.'
      }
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
  modelName: 'Proveedor',
  tableName: 'proveedores',
  underscored: true,
  timestamps: true,
  paranoid: true,
  scopes: {
    activos: {
      where: { activo: true }
    }
  },
  hooks: {
    beforeSave: (proveedor) => {
      if (proveedor.rfc) {
        proveedor.rfc = proveedor.rfc.trim().toUpperCase();
      }
      if (proveedor.razonSocial) {
        proveedor.razonSocial = proveedor.razonSocial.trim();
      }
      if (proveedor.contacto) {
        proveedor.contacto = proveedor.contacto.trim();
      }
    }
  },
  indexes: [
    { fields: ['razon_social'] },
    { fields: ['rfc'] },
    { fields: ['activo'] }
  ]
});

module.exports = Proveedor;
