import client from './client';

// AUTH
export const authAPI = {
  login:   (data) => client.post('/auth/login', data),
  logout:  ()     => client.post('/auth/logout'),
  profile: ()     => client.get('/auth/profile'),
};

// DASHBOARD
export const dashboardAPI = {
  get: () => client.get('/dashboard'),
};

// PRODUCTOS  (solo admin/gerente pueden listar; admin crea/edita/desactiva)
export const productosAPI = {
  list:       (params) => client.get('/productos', { params }),
  get:        (id)     => client.get(`/productos/${id}`),
  create:     (data)   => client.post('/productos', data),
  update:     (id, data) => client.put(`/productos/${id}`, data),
  deactivate: (id)     => client.patch(`/productos/${id}/status`, { activo: false }),
};

// CATEGORÍAS
export const categoriasAPI = {
  list:   (params)   => client.get('/categorias', { params }),
  get:    (id)       => client.get(`/categorias/${id}`),
  create: (data)     => client.post('/categorias', data),
  update: (id, data) => client.put(`/categorias/${id}`, data),
  delete: (id)       => client.delete(`/categorias/${id}`),
};

// PROVEEDORES
export const proveedoresAPI = {
  list:   (params)   => client.get('/proveedores', { params }),
  get:    (id)       => client.get(`/proveedores/${id}`),
  create: (data)     => client.post('/proveedores', data),
  update: (id, data) => client.put(`/proveedores/${id}`, data),
};

// ALMACENES
export const almacenesAPI = {
  list:   (params)   => client.get('/almacenes', { params }),
  get:    (id)       => client.get(`/almacenes/${id}`),
  create: (data)     => client.post('/almacenes', data),
  update: (id, data) => client.put(`/almacenes/${id}`, data),
};

// UBICACIONES
export const ubicacionesAPI = {
  list:   (params)   => client.get('/ubicaciones', { params }),
  get:    (id)       => client.get(`/ubicaciones/${id}`),
  create: (data)     => client.post('/ubicaciones', data),
  update: (id, data) => client.put(`/ubicaciones/${id}`, data),
};

// USUARIOS  (/api/usuarios — admin/gerente leen; solo admin escribe)
export const usuariosAPI = {
  list:       (params)   => client.get('/usuarios', { params }),
  get:        (id)       => client.get(`/usuarios/${id}`),
  create:     (data)     => client.post('/usuarios', data),
  update:     (id, data) => client.put(`/usuarios/${id}`, data),
  deactivate: (id)       => client.patch(`/usuarios/${id}/status`, { activo: false }),
};

// ROLES
export const rolesAPI = {
  list: () => client.get('/roles'),
};

// INVENTARIO
export const inventarioAPI = {
  listDetallado:   (params) => client.get('/inventario', { params }),
  listConsolidado: (params) => client.get('/inventario/consolidado', { params }),
};

// KARDEX
export const kardexAPI = {
  list:          (params) => client.get('/kardex', { params }),
  porProducto:   (id)     => client.get(`/kardex/producto/${id}`),
};

// ENTRADAS
export const entradasAPI = {
  list:   (params) => client.get('/entradas', { params }),
  get:    (id)     => client.get(`/entradas/${id}`),
  create: (data)   => client.post('/entradas', data),
};

// SALIDAS
export const salidasAPI = {
  list:   (params) => client.get('/salidas', { params }),
  get:    (id)     => client.get(`/salidas/${id}`),
  create: (data)   => client.post('/salidas', data),
};

// TRANSFERENCIAS
export const transferenciasAPI = {
  list:   (params) => client.get('/transferencias', { params }),
  get:    (id)     => client.get(`/transferencias/${id}`),
  create: (data)   => client.post('/transferencias', data),
};

// ALERTAS
export const alertasAPI = {
  list:            (params) => client.get('/alertas', { params }),
  resumen:         ()       => client.get('/alertas/resumen'),
  marcarLeida:     (id)     => client.patch(`/alertas/${id}/leer`),
  marcarTodasLeidas: ()     => client.patch('/alertas/leer-todas'),
};

// REPORTES
export const reportesAPI = {
  valorizado:          (params) => client.get('/reportes/valorizado', { params }),
  stockBajo:           ()       => client.get('/reportes/stock-bajo'),
  movimientos:         (params) => client.get('/reportes/movimientos', { params }),
  existenciasPorAlmacen: ()     => client.get('/reportes/existencias-por-almacen'),
};

// AUDITORÍA
export const auditoriaAPI = {
  list: (params) => client.get('/auditoria', { params }),
  get:  (id)     => client.get(`/auditoria/${id}`),
};

// EXPORTACIONES — devuelven URL descargable (el token va en el header via interceptor,
// pero como son descargas directas via <a> usamos window.open con Authorization manual)
export const exportacionesAPI = {
  inventario:   () => '/exportaciones/inventario',
  kardex:       (params) => {
    const q = new URLSearchParams(params).toString();
    return `/exportaciones/kardex${q ? '?' + q : ''}`;
  },
  movimientos:  (tipo) => `/exportaciones/movimientos/${tipo}`,
  alertas:      () => '/exportaciones/alertas',
};

// Helper: descarga un CSV autenticado construyendo una petición fetch manual
export const downloadCsv = async (path, filename) => {
  const token = localStorage.getItem('token');
  const res = await fetch(`/api${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Error al descargar');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
};
