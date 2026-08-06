const db = require('../models');

/**
 * Verifica el stock consolidado de un producto y genera o elimina alertas según corresponda.
 * @param {number} productoId ID del producto a verificar
 * @param {Object} [transaction] Transacción de Sequelize
 */
const verificarYActualizarAlertas = async (productoId, transaction) => {
  const producto = await db.Producto.findByPk(productoId, { transaction });
  if (!producto) return;

  // Calcular stock consolidado
  const totalStock = await db.Inventario.sum('cantidad', {
    where: { productoId },
    transaction
  }) || 0;

  const stockMinimo = producto.stockMinimo || 0;

  if (totalStock <= stockMinimo) {
    let mensaje = `El producto ${producto.nombre} (SKU: ${producto.sku}) está por debajo del stock mínimo (${totalStock}/${stockMinimo}).`;
    if (totalStock === 0) {
      mensaje = `El producto ${producto.nombre} (SKU: ${producto.sku}) se encuentra agotado (stock cero).`;
    }

    // Verificar si ya existe una alerta activa para este producto
    const alertaExistente = await db.Alerta.findOne({
      where: { productoId, leida: false },
      transaction
    });

    if (!alertaExistente) {
      await db.Alerta.create({
        productoId,
        mensaje,
        leida: false
      }, { transaction });
    } else {
      // Actualizar mensaje de la alerta existente por si cambió el stock
      await alertaExistente.update({ mensaje }, { transaction });
    }
  } else {
    // Si el stock volvió a estar por encima del mínimo, se elimina la alerta (o todas las alertas asociadas)
    await db.Alerta.destroy({
      where: { productoId },
      transaction
    });
  }
};

module.exports = {
  verificarYActualizarAlertas
};
