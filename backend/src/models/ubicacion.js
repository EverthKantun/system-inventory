const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class Ubicacion extends Model {
  static associate(models) {
    Ubicacion.belongsTo(models.Almacen, { foreignKey: 'almacenId', as: 'almacen' });
    Ubicacion.hasMany(models.Inventario, { foreignKey: 'ubicacionId', as: 'inventarios' });
    Ubicacion.hasMany(models.DetalleEntrada, { foreignKey: 'ubicacionId', as: 'detallesEntrada' });
    Ubicacion.hasMany(models.DetalleSalida, { foreignKey: 'ubicacionId', as: 'detallesSalida' });
    Ubicacion.hasMany(models.DetalleTransferencia, { foreignKey: 'ubicacionOrigenId', as: 'transferenciasOrigen' });
    Ubicacion.hasMany(models.DetalleTransferencia, { foreignKey: 'ubicacionDestinoId', as: 'transferenciasDestino' });
    Ubicacion.hasMany(models.Kardex, { foreignKey: 'ubicacionId', as: 'kardex' });
  }
}

Ubicacion.init({
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  almacenId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'almacen_id',
    unique: 'uk_ubicaciones_almacen_codigo'
  },
  codigo: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: 'uk_ubicaciones_almacen_codigo',
    validate: {
      notEmpty: {
        msg: 'El código de la ubicación es obligatorio.'
      },
      len: {
        args: [1, 50],
        msg: 'El código de la ubicación debe tener entre 1 y 50 caracteres.'
      }
    }
  },
  descripcion: {
    type: DataTypes.STRING(150),
    allowNull: true
  },
  rack: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  pasillo: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  estante: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  zona: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  activo: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true
  }
}, {
  sequelize,
  modelName: 'Ubicacion',
  tableName: 'ubicaciones',
  underscored: true,
  timestamps: true,
  paranoid: true,
  hooks: {
    beforeSave: (ubicacion) => {
      if (ubicacion.codigo) {
        ubicacion.codigo = ubicacion.codigo.trim().toUpperCase();
      }
      if (ubicacion.descripcion) {
        ubicacion.descripcion = ubicacion.descripcion.trim();
      }
    }
  },
  indexes: [
    { fields: ['almacen_id'] },
    { fields: ['codigo'] },
    { fields: ['activo'] }
  ]
});

module.exports = Ubicacion;
