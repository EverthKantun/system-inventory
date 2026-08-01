const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class Producto extends Model {
  static associate(models) {
    Producto.belongsTo(models.Categoria, { foreignKey: 'categoriaId', as: 'categoria' });
    Producto.hasMany(models.Inventario, { foreignKey: 'productoId', as: 'inventarios' });
    Producto.hasMany(models.DetalleEntrada, { foreignKey: 'productoId', as: 'detallesEntrada' });
    Producto.hasMany(models.DetalleSalida, { foreignKey: 'productoId', as: 'detallesSalida' });
    Producto.hasMany(models.DetalleTransferencia, { foreignKey: 'productoId', as: 'detallesTransferencia' });
    Producto.hasMany(models.Kardex, { foreignKey: 'productoId', as: 'kardex' });
    Producto.hasMany(models.Alerta, { foreignKey: 'productoId', as: 'alertas' });
  }
}

Producto.init({
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  sku: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: {
      name: 'uk_productos_sku',
      msg: 'El SKU ingresado ya está registrado.'
    }
  },
  codigoBarras: {
    type: DataTypes.STRING(100),
    allowNull: true,
    field: 'codigo_barras',
    unique: {
      name: 'uk_productos_barras',
      msg: 'El código de barras ya está registrado.'
    }
  },
  nombre: {
    type: DataTypes.STRING(150),
    allowNull: false
  },
  descripcion: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  categoriaId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'categoria_id'
  },
  precioCompra: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0.00,
    field: 'precio_compra',
    validate: {
      min: {
        args: [0.00],
        msg: 'El precio de compra no puede ser menor a 0.00.'
      }
    }
  },
  precioVenta: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0.00,
    field: 'precio_venta',
    validate: {
      min: {
        args: [0.00],
        msg: 'El precio de venta no puede ser menor a 0.00.'
      }
    }
  },
  stockMinimo: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    field: 'stock_minimo',
    validate: {
      min: {
        args: [0],
        msg: 'El stock mínimo no puede ser negativo.'
      }
    }
  },
  imagenUrl: {
    type: DataTypes.STRING(255),
    allowNull: true,
    field: 'imagen_url'
  },
  activo: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true
  }
}, {
  sequelize,
  modelName: 'Producto',
  tableName: 'productos',
  underscored: true,
  timestamps: true,
  scopes: {
    activos: {
      where: { activo: true }
    }
  },
  hooks: {
    beforeSave: (producto) => {
      if (producto.sku) {
        producto.sku = producto.sku.trim().toUpperCase();
      }
      if (producto.codigoBarras) {
        producto.codigoBarras = producto.codigoBarras.trim();
      }
    }
  }
});

module.exports = Producto;
