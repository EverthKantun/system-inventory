const http = require('http');
const { sequelize, Role, Usuario, Categoria, Producto, Proveedor, Almacen, Ubicacion } = require('../src/models');
const app = require('../src/app');

const assert = (condition, message) => {
  if (!condition) {
    throw new Error(message);
  }
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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
    await Role.findOrCreate({ where: { nombre: 'Gerente' }, defaults: { descripcion: 'Consulta y gestión' } });
    await Role.findOrCreate({ where: { nombre: 'Almacenista' }, defaults: { descripcion: 'Operaciones de almacén' } });

    const suffix = Date.now();
    const adminEmail = `admin${suffix}@example.com`;
    const adminPassword = 'Admin123!';

    await Usuario.findOrCreate({
      where: { email: adminEmail },
      defaults: {
        nombre: 'Admin',
        apellido: 'System',
        email: adminEmail,
        password: adminPassword,
        rolId: adminRole.id,
        activo: true
      }
    });

    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

    const unauthenticated = await requestJson(server, '/api/categorias');
    assert(unauthenticated.statusCode === 401, 'La ruta debe exigir autenticación');

    const loginResponse = await requestJson(server, '/api/auth/login', {
      method: 'POST',
      body: { email: adminEmail, password: adminPassword }
    });
    assert(loginResponse.statusCode === 200, `Login esperado 200, obtuvo ${loginResponse.statusCode}`);
    const token = loginResponse.body.token;
    assert(token, 'Debe devolver un token JWT');

    const categoryName = `Categoría ${suffix}`;
    const createCategory = await requestJson(server, '/api/categorias', {
      method: 'POST',
      headers: { authorization: `Bearer ${token}` },
      body: { nombre: categoryName, descripcion: 'Categoría de prueba' }
    });
    assert(createCategory.statusCode === 201, `Crear categoría esperó 201, obtuvo ${createCategory.statusCode}`);
    assert(createCategory.body.success === true, 'La creación de categoría debe responder success true');
    const categoryId = createCategory.body.data.id;

    const duplicateCategory = await requestJson(server, '/api/categorias', {
      method: 'POST',
      headers: { authorization: `Bearer ${token}` },
      body: { nombre: categoryName, descripcion: 'Duplicada' }
    });
    assert(duplicateCategory.statusCode === 409, `Duplicar categoría esperó 409, obtuvo ${duplicateCategory.statusCode}`);

    const updateCategory = await requestJson(server, `/api/categorias/${categoryId}`, {
      method: 'PUT',
      headers: { authorization: `Bearer ${token}` },
      body: { nombre: `${categoryName} editada` }
    });
    assert(updateCategory.statusCode === 200, `Actualizar categoría esperó 200, obtuvo ${updateCategory.statusCode}`);

    const patchCategoryStatus = await requestJson(server, `/api/categorias/${categoryId}/status`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${token}` },
      body: { activo: false }
    });
    assert(patchCategoryStatus.statusCode === 200, `Cambiar estado de categoría esperó 200, obtuvo ${patchCategoryStatus.statusCode}`);

    const productSku = `SKU-${suffix}`;
    const productBarcode = `BAR-${suffix}`;
    const createProduct = await requestJson(server, '/api/productos', {
      method: 'POST',
      headers: { authorization: `Bearer ${token}` },
      body: {
        sku: productSku,
        codigoBarras: productBarcode,
        nombre: `Producto ${suffix}`,
        descripcion: 'Producto de prueba',
        categoriaId: categoryId,
        precioCompra: 10.5,
        precioVenta: 15.75,
        stockMinimo: 2
      }
    });
    assert(createProduct.statusCode === 201, `Crear producto esperó 201, obtuvo ${createProduct.statusCode}`);

    const duplicateSku = await requestJson(server, '/api/productos', {
      method: 'POST',
      headers: { authorization: `Bearer ${token}` },
      body: {
        sku: productSku,
        codigoBarras: `BAR-${suffix + 1}`,
        nombre: 'Producto duplicado',
        categoriaId: categoryId,
        precioCompra: 5,
        precioVenta: 7
      }
    });
    assert(duplicateSku.statusCode === 409, `Duplicar SKU esperó 409, obtuvo ${duplicateSku.statusCode}`);

    const duplicateBarcode = await requestJson(server, '/api/productos', {
      method: 'POST',
      headers: { authorization: `Bearer ${token}` },
      body: {
        sku: `SKU-${suffix + 1}`,
        codigoBarras: productBarcode,
        nombre: 'Producto con barcode duplicado',
        categoriaId: categoryId,
        precioCompra: 5,
        precioVenta: 7
      }
    });
    assert(duplicateBarcode.statusCode === 409, `Duplicar código de barras esperó 409, obtuvo ${duplicateBarcode.statusCode}`);

    const providerName = `Proveedor ${suffix}`;
    const createProvider = await requestJson(server, '/api/proveedores', {
      method: 'POST',
      headers: { authorization: `Bearer ${token}` },
      body: {
        razonSocial: providerName,
        rfc: `RFC${suffix}`,
        contacto: 'Contacto prueba',
        email: `proveedor${suffix}@example.com`,
        telefono: '1234567890'
      }
    });
    assert(createProvider.statusCode === 201, `Crear proveedor esperó 201, obtuvo ${createProvider.statusCode}`);

    const duplicateRfc = await requestJson(server, '/api/proveedores', {
      method: 'POST',
      headers: { authorization: `Bearer ${token}` },
      body: {
        razonSocial: 'Proveedor duplicado',
        rfc: `RFC${suffix}`,
        email: `proveedor2${suffix}@example.com`
      }
    });
    assert(duplicateRfc.statusCode === 409, `Duplicar RFC esperó 409, obtuvo ${duplicateRfc.statusCode}`);

    const warehouseName = `Almacén ${suffix}`;
    const createWarehouse = await requestJson(server, '/api/almacenes', {
      method: 'POST',
      headers: { authorization: `Bearer ${token}` },
      body: {
        nombre: warehouseName,
        direccion: 'Calle Test 123',
        descripcion: 'Almacén de prueba'
      }
    });
    assert(createWarehouse.statusCode === 201, `Crear almacén esperó 201, obtuvo ${createWarehouse.statusCode}`);
    const warehouseId = createWarehouse.body.data.id;

    const createLocation = await requestJson(server, '/api/ubicaciones', {
      method: 'POST',
      headers: { authorization: `Bearer ${token}` },
      body: {
        almacenId: warehouseId,
        codigo: `A-${suffix}`,
        rack: 'R1',
        pasillo: 'P1',
        estante: 'E1',
        zona: 'Z1'
      }
    });
    assert(createLocation.statusCode === 201, `Crear ubicación esperó 201, obtuvo ${createLocation.statusCode}`);

    const deleteWarehouseWithLocation = await requestJson(server, `/api/almacenes/${warehouseId}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${token}` }
    });
    assert(deleteWarehouseWithLocation.statusCode === 409, `Eliminar almacén con ubicaciones esperó 409, obtuvo ${deleteWarehouseWithLocation.statusCode}`);

    const deleteLocation = await requestJson(server, `/api/ubicaciones/${createLocation.body.data.id}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${token}` }
    });
    assert(deleteLocation.statusCode === 200, `Eliminar ubicación esperó 200, obtuvo ${deleteLocation.statusCode}`);

    const deleteWarehouse = await requestJson(server, `/api/almacenes/${warehouseId}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${token}` }
    });
    assert(deleteWarehouse.statusCode === 200, `Eliminar almacén esperó 200, obtuvo ${deleteWarehouse.statusCode}`);

    const listProducts = await requestJson(server, '/api/productos', {
      headers: { authorization: `Bearer ${token}` }
    });
    assert(listProducts.statusCode === 200, `Listar productos esperó 200, obtuvo ${listProducts.statusCode}`);

    console.log('FASE5_TESTS_OK');
    server.close();
  } catch (error) {
    console.error('FASE5_TESTS_FAILED', error.message);
    process.exit(1);
  }
})();
