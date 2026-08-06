# Informe Técnico — Fase 7: Motor de Inventario

## 1. Resumen ejecutivo
Este informe técnico documenta la implementación del **Motor de Inventario** del backend del sistema. Se desarrolló el núcleo transaccional completo que gestiona las operaciones físicas de **Entradas**, **Salidas** y **Transferencias**, garantizando consistencia matemática y de negocio mediante transacciones ACID con Sequelize, el cálculo dinámico de costo promedio ponderado, registro exhaustivo de Kardex de movimientos, y disparadores automáticos para alertas y auditorías. Todo se integró respetando rigurosamente la arquitectura de servicios y controladores existente, y se verificó exitosamente con pruebas funcionales de integración y regresión.

---

## 2. Objetivos alcanzados
* **Desarrollo del Motor de Inventario:** Control físico y consolidado del stock en ubicaciones reales.
* **Transaccionalidad ACID con Sequelize:** Garantía de rollback completo ante fallos imprevistos.
* **Cálculo de Costo Promedio Ponderado:** Actualización en tiempo real del `precioCompra` de productos.
* **Consecutivos Incrementales:** Generación secuencial y segura de folios (`ENT-XXXXXX`, `SAL-XXXXXX`, `TRA-XXXXXX`).
* **Automatización de Alertas y Auditoría:** Auditoría de bitácora y alertas por debajo del stock mínimo.
* **Cero código muerto y compatibilidad garantizada:** Coexistencia perfecta con Fase 5 y Fase 6.

---

## 3. Componentes implementados
* **Catálogo de Movimientos:** APIs e infraestructura para Entradas, Salidas y Transferencias.
* **Motor de Consultas y Reportes:** Filtros, búsquedas y paginación para existencias físicas, existencias consolidadas y log de Kardex.
* **Módulos de Soporte:** Bitácora de Auditoría y Verificador Automático de Alertas de Stock.

---

## 4. Archivos creados
* [`backend/src/services/auditService.js`](file:///c:/Users/evert/Desktop/Sexto%20cuatrimestre/Desarrollo%20full%20stack/Proyecto/inventory-system/backend/src/services/auditService.js)
* [`backend/src/services/alertService.js`](file:///c:/Users/evert/Desktop/Sexto%20cuatrimestre/Desarrollo%20full%20stack/Proyecto/inventory-system/backend/src/services/alertService.js)
* [`backend/src/services/kardexService.js`](file:///c:/Users/evert/Desktop/Sexto%20cuatrimestre/Desarrollo%20full%20stack/Proyecto/inventory-system/backend/src/services/kardexService.js)
* [`backend/src/services/inventarioService.js`](file:///c:/Users/evert/Desktop/Sexto%20cuatrimestre/Desarrollo%20full%20stack/Proyecto/inventory-system/backend/src/services/inventarioService.js)
* [`backend/src/services/entradaService.js`](file:///c:/Users/evert/Desktop/Sexto%20cuatrimestre/Desarrollo%20full%20stack/Proyecto/inventory-system/backend/src/services/entradaService.js)
* [`backend/src/services/salidaService.js`](file:///c:/Users/evert/Desktop/Sexto%20cuatrimestre/Desarrollo%20full%20stack/Proyecto/inventory-system/backend/src/services/salidaService.js)
* [`backend/src/services/transferenciaService.js`](file:///c:/Users/evert/Desktop/Sexto%20cuatrimestre/Desarrollo%20full%20stack/Proyecto/inventory-system/backend/src/services/transferenciaService.js)
* [`backend/src/validators/entradaValidator.js`](file:///c:/Users/evert/Desktop/Sexto%20cuatrimestre/Desarrollo%20full%20stack/Proyecto/inventory-system/backend/src/validators/entradaValidator.js)
* [`backend/src/validators/salidaValidator.js`](file:///c:/Users/evert/Desktop/Sexto%20cuatrimestre/Desarrollo%20full%20stack/Proyecto/inventory-system/backend/src/validators/salidaValidator.js)
* [`backend/src/validators/transferenciaValidator.js`](file:///c:/Users/evert/Desktop/Sexto%20cuatrimestre/Desarrollo%20full%20stack/Proyecto/inventory-system/backend/src/validators/transferenciaValidator.js)
* [`backend/src/validators/inventarioValidator.js`](file:///c:/Users/evert/Desktop/Sexto%20cuatrimestre/Desarrollo%20full%20stack/Proyecto/inventory-system/backend/src/validators/inventarioValidator.js)
* [`backend/src/controllers/movimientoController.js`](file:///c:/Users/evert/Desktop/Sexto%20cuatrimestre/Desarrollo%20full%20stack/Proyecto/inventory-system/backend/src/controllers/movimientoController.js)
* [`backend/src/controllers/inventarioController.js`](file:///c:/Users/evert/Desktop/Sexto%20cuatrimestre/Desarrollo%20full%20stack/Proyecto/inventory-system/backend/src/controllers/inventarioController.js)
* [`backend/src/routes/movimientoRoutes.js`](file:///c:/Users/evert/Desktop/Sexto%20cuatrimestre/Desarrollo%20full%20stack/Proyecto/inventory-system/backend/src/routes/movimientoRoutes.js)
* [`backend/tests/fase7.test.js`](file:///c:/Users/evert/Desktop/Sexto%20cuatrimestre/Desarrollo%20full%20stack/Proyecto/inventory-system/backend/tests/fase7.test.js)

---

## 5. Archivos modificados
* [`backend/src/app.js`](file:///c:/Users/evert/Desktop/Sexto%20cuatrimestre/Desarrollo%20full%20stack/Proyecto/inventory-system/backend/src/app.js) (Para registrar y montar el enrutador de movimientos e inventarios).

---

## 6. Árbol actualizado (Solo sección afectada)
```
backend/
  src/
    app.js
    controllers/
      movimientoController.js
      inventarioController.js
    services/
      auditService.js
      alertService.js
      kardexService.js
      inventarioService.js
      entradaService.js
      salidaService.js
      transferenciaService.js
    validators/
      entradaValidator.js
      salidaValidator.js
      transferenciaValidator.js
      inventarioValidator.js
    routes/
      movimientoRoutes.js
  tests/
    fase5.test.js
    fase6.test.js
    fase7.test.js
```

---

## 7. Servicios implementados
1. **`auditService`**: Registra operaciones operativas (Entradas, Salidas, Transferencias) en la bitácora histórica.
2. **`alertService`**: Valida y crea alertas de stock mínimo consolidado o las destruye cuando el stock vuelve a ser suficiente.
3. **`kardexService`**: Administra los movimientos del Kardex con cálculos del saldo resultante e inyección de datos de folio y usuario responsable.
4. **`inventarioService`**: Suma y resta existencias físicas en ubicaciones, realiza consultas con filtros/paginación e implementa el reporte consolidado.
5. **`entradaService`**: Registra compras, incrementa stock, actualiza costo promedio de forma transaccional y genera folios `ENT-XXXXXX`.
6. **`salidaService`**: Registra salidas y mermas, valida y descuenta existencias físicas en ubicaciones y genera folios `SAL-XXXXXX`.
7. **`transferenciaService`**: Gestiona el traslado de inventario, valida origen/destino, descuenta origen, incrementa destino, genera doble Kardex y folios `TRA-XXXXXX`.

---

## 8. Controladores implementados
* **`movimientoController`**: Procesa las solicitudes HTTP de creación de Entradas, Salidas y Transferencias, así como listados y búsquedas de dichos folios.
* **`inventarioController`**: Retorna listados del Kardex general, Kardex por producto, existencias físicas detalladas y stock de productos consolidado.

---

## 9. Rutas implementadas
* `POST /api/entradas`: Registra una entrada (Almacenista/Gerente/Administrador).
* `GET /api/entradas`: Lista de entradas paginada.
* `GET /api/entradas/:id`: Detalle y artículos de la entrada.
* `POST /api/salidas`: Registra una salida valorizada (Almacenista/Gerente/Administrador).
* `GET /api/salidas`: Lista de salidas paginada.
* `GET /api/salidas/:id`: Detalle de la salida.
* `POST /api/transferencias`: Registra transferencia de stock (Almacenista/Gerente/Administrador).
* `GET /api/transferencias`: Lista de transferencias paginada.
* `GET /api/transferencias/:id`: Detalle de transferencia.
* `GET /api/inventario` (y `/api/inventarios`): Lista de existencias por ubicación con filtros.
* `GET /api/inventario/consolidado` (y `/api/inventarios/consolidado`): Lista de stock unificado por producto.
* `GET /api/kardex`: Listado general de Kardex.
* `GET /api/kardex/producto/:id`: Historial de Kardex de un producto específico.

---

## 10. Validadores implementados
* **`entradaValidator`**: Valida proveedorId, tipo de comprobante, campos obligatorios, cantidades >= 1 y precios unitarios >= 0 en cada detalle.
* **`salidaValidator`**: Valida tipo de salida, cantidades >= 1 en detalles y que el arreglo no esté vacío.
* **`transferenciaValidator`**: Valida que existan ubicaciones origen y destino, cantidades >= 1 y rechaza si el origen y destino en un detalle son idénticos.
* **`inventarioValidator`**: Valida enteros de paginación (`page`, `limit`), IDs de filtros y parámetros de búsqueda.

---

## 11. Reglas de negocio implementadas
* **Bloqueo de stock negativo:** No se permiten salidas o transferencias que superen el stock disponible en la ubicación de origen.
* **Entidades inactivas:** Las transacciones rechazan la operación si el producto, almacén o ubicación de origen/destino están inactivos.
* **Cálculo de costo promedio:** Las entradas de productos recalculan el costo ponderado en tiempo real.
* **Alertas dinámicas:** Alertas se crean automáticamente si el stock consolidado cae por debajo del mínimo, y se limpian al reabastecerse.

---

## 12. Transacciones implementadas
Todas las operaciones operativas que alteran el stock físico ejecutan consultas y escrituras bajo `db.sequelize.transaction()`. Un error en cualquier paso (por ejemplo, stock insuficiente a mitad de una salida de múltiples productos) ejecuta un `ROLLBACK` completo, asegurando que no queden registros corruptos o inconsistencias.

---

## 13. Integración con Sequelize
Se integraron los 17 modelos preexistentes usando hooks y relaciones. Se utilizaron bloqueos con `lock: transaction.LOCK.UPDATE` para evitar condiciones de carrera concurrentes al generar folios incrementales.

---

## 14. Integración con JWT
Todos los endpoints están protegidos por el middleware `verifyToken`, el cual extrae el usuario de la base de datos e inyecta su perfil en la solicitud.

---

## 15. Integración con RBAC
Se configuraron permisos con el middleware `authorize(roles)`. Los roles `Administrador`, `Gerente` y `Almacenista` pueden registrar y auditar transacciones operativas.

---

## 16. Integración con Kardex
Cada Entrada, Salida y Transferencia registra sus respectivos movimientos en el Kardex. El Kardex registra la cantidad afectada y el saldo resultante en la ubicación física correspondiente. Las transferencias registran dos movimientos (Salida en origen, Entrada en destino).

---

## 17. Integración con Auditoría
La bitácora de auditoría registra la acción, la tabla afectada, el ID del registro creado, el usuario responsable, la fecha exacta, la dirección IP del cliente (`req.ip`) y una descripción detallada en texto.

---

## 18. Integración con Alertas
El `alertService` calcula dinámicamente el saldo unificado por producto al finalizar cualquier transacción y limpia o genera alertas automáticamente sin necesidad de procesos Batch externos.

---

## 19. Pruebas ejecutadas
Se ejecutó la suite de pruebas funcionales de integración que abarca los siguientes escenarios:
1. Registro de entrada exitoso, validación de folio, stock e incremento de costo promedio ponderado inicial.
2. Comprobación de detonación de alerta por bajo stock y posterior remoción automática tras reabastecimiento.
3. Descuento de stock en salidas valorizadas y Kardex con valores negativos.
4. Transferencia de mercancía con doble registro en Kardex (origen y destino).
5. Fallo de stock y comprobación de rollback íntegro (sin registros huérfanos).
6. Validación de producto inactivo y rechazo de transferencias con ubicaciones iguales.
7. Consultas de reportes consolidados, paginación, filtros de búsqueda y listados históricos del Kardex con resolución de folio y usuario.

---

## 20. Evidencias obtenidas
```powershell
# Ejecución exitosa de pruebas de integración de la Fase 7:
cd backend
node tests/fase7.test.js
# Salida de la consola:
# ...
# PRUEBA 7 OK.
# FASE7_TESTS_OK

# Ejecución de regresión (Fase 5 y 6):
node tests/fase5.test.js
# Salida de la consola:
# FASE5_TESTS_OK

node tests/fase6.test.js
# Salida de la consola:
# FASE6_TESTS_OK
```

---

## 21. Problemas encontrados
Durante las pruebas del módulo de salida, la búsqueda inicial del Kardex retornaba el primer registro que coincidía con el tipo de movimiento en lugar de la transacción exacta que se estaba validando, provocando aserciones erróneas de saldos.

---

## 22. Correcciones realizadas
Se ajustaron los selectores de Kardex en la suite de pruebas para incluir la restricción de `referenciaId` (vinculando la prueba directamente al ID de la entrada o salida recién generada), lo cual resolvió las aserciones de forma limpia y precisa.

---

## 23. Estado final de la fase
El motor de inventario, Kardex, alertas y auditoría transaccionales se encuentran **100% completados, probados con éxito y listos para producción**.

---

## 24. Estado del roadmap
* **Fase 1 al 6: Catálogos y Autenticación:** Completado.
* **Fase 7: Motor de Inventario (Entradas/Salidas/Transferencias):** Completado.
* **Fase 8: Dashboard, Reportes Gráficos y Exportaciones (Siguiente):** Pendiente.
