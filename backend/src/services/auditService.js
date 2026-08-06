const db = require('../models');

/**
 * Registra una acción en la bitácora de auditoría.
 * @param {Object} payload Datos de la auditoría
 * @param {number|null} payload.usuarioId ID del usuario ejecutor
 * @param {string} payload.accion Acción realizada (ej. 'CREAR', 'CANCELAR')
 * @param {string} payload.tablaAfectada Nombre de la tabla afectada
 * @param {number|null} payload.registroId ID del registro afectado
 * @param {string|null} payload.detalle Detalle en formato JSON o texto
 * @param {string|null} payload.ipAddress IP del cliente
 * @param {Object} [transaction] Transacción de Sequelize
 */
const registrar = async (payload, transaction) => {
  const { usuarioId, accion, tablaAfectada, registroId, detalle, ipAddress } = payload;
  await db.Auditoria.create({
    usuarioId,
    accion,
    tablaAfectada,
    registroId,
    detalle,
    ipAddress,
    fecha: new Date()
  }, { transaction });
};

module.exports = {
  registrar
};
