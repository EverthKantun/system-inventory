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
    unique: 'uk_ubicaciones_almacen_codigo'
  },
  descripcion: {
    type: DataTypes.STRING(150),
    allowNull: true
  }
}, {
  sequelize,
  modelName: 'Ubicacion',
  tableName: 'ubicaciones',
  underscored: true,
  timestamps: true,
  hooks: {
    beforeSave: (ubicacion) => {
      if (ubicacion.codigo) {
        ubicacion.codigo = ubicacion.codigo.trim().toUpperCase();
      }
    }
  }
});

module.exports = Ubicacion;
