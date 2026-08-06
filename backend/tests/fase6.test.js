const http = require('http');
const { sequelize, Role, Usuario, Categoria, Producto } = require('../src/models');
const app = require('../src/app');

const assert = (condition, message) => {
  if (!condition) {
    throw new Error(message);
  }
};

const requestJson = (server, path, options = {}) => {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: server.address().port,
        path,
        method: options.method || 'GET',
        headers: {
          'content-type': 'application/json',
          ...(options.headers || {})
        }
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => {
          try {
            const parsed = body ? JSON.parse(body) : {};
            resolve({ statusCode: res.statusCode, body: parsed });
          } catch (error) {
            resolve({ statusCode: res.statusCode, body });
          }
        });
      }
    );

    req.on('error', reject);
    if (options.body) {
      req.write(JSON.stringify(options.body));
    }
    req.end();
  });
};

(async () => {
  try {
    await sequelize.sync({ alter: true });

    const [adminRole] = await Role.findOrCreate({ where: { nombre: 'Administrador' }, defaults: { descripcion: 'Administración total' } });
    const suffix = Date.now();
    const adminEmail = `admin-fase6-${suffix}@example.com`;
    const adminPassword = 'Admin123!';

    await Usuario.findOrCreate({
      where: { email: adminEmail },
      defaults: {
        nombre: 'Admin',
        apellido: 'Fase6',
        email: adminEmail,
        password: adminPassword,
        rolId: adminRole.id,
        activo: true
      }
    });

    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

    const loginResponse = await requestJson(server, '/api/auth/login', {
      method: 'POST',
      body: { email: adminEmail, password: adminPassword }
    });
    assert(loginResponse.statusCode === 200, 'El login debe responder 200');
    const token = loginResponse.body.token;

    const categoryName = `Categoría Fase6 ${suffix}`;
    const createCategory = await requestJson(server, '/api/categorias', {
      method: 'POST',
      headers: { authorization: `Bearer ${token}` },
      body: { nombre: categoryName, descripcion: 'Categoría para pruebas de filtros' }
    });
    assert(createCategory.statusCode === 201, 'La creación de categoría debe responder 201');
    const categoryId = createCategory.body.data.id;

    const createProduct = await requestJson(server, '/api/productos', {
      method: 'POST',
      headers: { authorization: `Bearer ${token}` },
      body: {
        sku: `SKU-F6-${suffix}`,
        codigoBarras: `BAR-F6-${suffix}`,
        nombre: `Producto Fase6 ${suffix}`,
        descripcion: 'Producto para filtros',
        categoriaId: categoryId,
        precioCompra: 10,
        precioVenta: 15,
        stockMinimo: 2
      }
    });
    assert(createProduct.statusCode === 201, 'La creación de producto debe responder 201');

    const filteredCategories = await requestJson(server, `/api/categorias?q=${encodeURIComponent(categoryName)}&page=1&limit=1`, {
      headers: { authorization: `Bearer ${token}` }
    });
    assert(filteredCategories.statusCode === 200, 'La búsqueda de categorías debe responder 200');
    assert(filteredCategories.body.pagination, 'Debe incluir metadata de paginación');
    assert(Array.isArray(filteredCategories.body.data), 'La respuesta debe incluir un arreglo en data');
    assert(filteredCategories.body.data.some((item) => item.id === categoryId), 'La búsqueda debe encontrar la categoría creada');

    const filteredProducts = await requestJson(server, `/api/productos?q=${encodeURIComponent('Producto Fase6')}&categoriaId=${categoryId}&page=1&limit=1`, {
      headers: { authorization: `Bearer ${token}` }
    });
    assert(filteredProducts.statusCode === 200, 'La búsqueda de productos debe responder 200');
    assert(filteredProducts.body.pagination, 'Debe incluir metadata de paginación');
    assert(Array.isArray(filteredProducts.body.data), 'La respuesta debe incluir un arreglo en data');
    assert(filteredProducts.body.data.some((item) => item.id === createProduct.body.data.id), 'La búsqueda debe encontrar el producto creado');

    console.log('FASE6_TESTS_OK');
    server.close();
  } catch (error) {
    console.error('FASE6_TESTS_FAILED', error.message);
    process.exit(1);
  }
})();
