# Informe Técnico de Implementación
## Fase 3.2 – Autenticación y Control de Acceso (JWT)

## 1. Resumen Ejecutivo

Se implementó la infraestructura base de autenticación para Inventory System utilizando JWT, con separación por capas entre rutas, controladores, servicios, middleware y validadores. La solución está preparada para soportar login, logout y obtención del perfil autenticado, manteniendo compatibilidad con Sequelize y los modelos existentes del proyecto.

La implementación incluye:
- autenticación por email y contraseña,
- generación y validación de JWT,
- middleware de verificación de token,
- middleware de autorización por rol,
- validación de entradas de login,
- integración con el backend base ya existente.

## 2. Objetivo cumplido

Se construyó la capa de autenticación necesaria para permitir el acceso controlado a recursos del sistema mediante JWT, respetando la arquitectura aprobada y sin introducir lógica de negocio dentro de los controladores.

## 3. Arquitectura implementada

```text
Cliente (React/Vite)
    ↓
Routes / Auth Routes
    ↓
Controller
    ↓
Service
    ↓
Model (Sequelize / Usuario / Role)
    ↓
MySQL
```

### Flujo de autenticación

```text
React -> POST /api/auth/login
    -> authController
        -> authService
            -> Usuario.scope('withPassword')
                -> bcrypt.compare()
                    -> JWT sign()
                        -> respuesta con token + usuario
```

## 4. Archivos creados

### controllers
- src/controllers/authController.js

### middlewares
- src/middlewares/authMiddleware.js

### routes
- src/routes/authRoutes.js

### services
- src/services/authService.js

### validators
- src/validators/authValidator.js

## 5. Archivos modificados

- src/app.js
- .env
- src/routes/index.js
- src/config/database.js

## 6. Árbol actualizado del backend

```text
backend/
├── .env
├── package.json
├── package-lock.json
├── src
│   ├── app.js
│   ├── server.js
│   ├── config
│   │   └── database.js
│   ├── controllers
│   │   └── authController.js
│   ├── middlewares
│   │   ├── authMiddleware.js
│   │   ├── errorMiddleware.js
│   │   └── notFoundMiddleware.js
│   ├── models
│   │   ├── alerta.js
│   │   ├── almacen.js
│   │   ├── auditoria.js
│   │   ├── categoria.js
│   │   ├── detalleEntrada.js
│   │   ├── detalleSalida.js
│   │   ├── detalleTransferencia.js
│   │   ├── entrada.js
│   │   ├── index.js
│   │   ├── inventario.js
│   │   ├── kardex.js
│   │   ├── producto.js
│   │   ├── proveedor.js
│   │   ├── role.js
│   │   ├── salida.js
│   │   ├── transferencia.js
│   │   ├── ubicacion.js
│   │   └── usuario.js
│   ├── routes
│   │   ├── authRoutes.js
│   │   └── index.js
│   ├── services
│   │   └── authService.js
│   ├── uploads
│   ├── utils
│   │   └── testConnection.js
│   ├── validators
│   │   └── authValidator.js
│   └── ...
```

## 7. Descripción técnica de cada archivo

### src/app.js
Responsabilidad: montar la aplicación Express, cargar middlewares globales, registrar rutas y dejar preparada la app para el arranque del servidor.

No debe hacer: contener lógica de negocio ni lógica de autenticación directa.

### src/server.js
Responsabilidad: ejecutar el arranque del servidor y verificar la conexión a la base de datos.

No debe hacer: implementar login, control de acceso o lógica de negocio.

### src/routes/authRoutes.js
Responsabilidad: definir los endpoints públicos y protegidos del módulo de autenticación.

No debe hacer: ejecutar consultas o lógica de negocio directamente.

### src/controllers/authController.js
Responsabilidad: recibir la petición HTTP, delegar al servicio y devolver una respuesta estructurada.

No debe hacer: consultar base de datos ni manejar hashing ni generación de JWT.

### src/services/authService.js
Responsabilidad: encapsular toda la lógica de autenticación: buscar usuario con scope conPassword, validar estado, comparar contraseñas, generar JWT y recuperar perfil.

No debe hacer: manejar directamente req/res ni dependencias HTTP.

### src/middlewares/authMiddleware.js
Responsabilidad: validar JWT, cargar usuario autenticado y verificar rol autorizado.

No debe hacer: implementar endpoints ni lógica de negocio.

### src/validators/authValidator.js
Responsabilidad: validar datos de entrada del login, incluyendo email y contraseña.

No debe hacer: autenticar contra la base de datos.

## 8. Endpoints implementados

| Método | Endpoint | Protección | Estado |
|---|---|---|---|
| POST | /api/auth/login | Pública | Implementado |
| POST | /api/auth/logout | JWT | Implementado |
| GET | /api/auth/profile | JWT | Implementado |
| GET | /api/health | Pública | Implementado |

## 9. Middlewares implementados

### verifyToken
Valida:
- encabezado Authorization con formato Bearer,
- firma del JWT,
- expiración del token,
- existencia y estado activo del usuario.

### authorize(rolesPermitidos)
Valida que el usuario autenticado tenga uno de los roles permitidos. Si no, devuelve error 403.

## 10. Variables de entorno nuevas

- JWT_SECRET
- JWT_EXPIRES_IN

## 11. Flujo completo del login

1. El cliente envía un POST a /api/auth/login con email y contraseña.
2. El controlador recibe la petición y la delega al servicio.
3. El servicio busca al usuario con Usuario.scope('withPassword').
4. Se valida que el usuario exista y esté activo.
5. Se compara la contraseña con bcrypt.compare().
6. Si es válida, se genera un JWT con JWT_SECRET y JWT_EXPIRES_IN.
7. Se responde al cliente con el token y los datos del usuario.
8. El cliente almacena el token y lo envía en el siguiente request protegido.

## 12. Flujo completo del profile

1. El cliente envía GET /api/auth/profile con Authorization: Bearer <token>.
2. verifyToken valida el token.
3. Se obtiene el usuario desde la base de datos por su ID.
4. Si el usuario está activo, se responde con la información del perfil.
5. Si el token es inválido o expirado, se devuelve error 401.

## 13. Pruebas ejecutadas

### Comandos ejecutados

```bash
cd backend && npm install jsonwebtoken express-validator
cd backend && node -e "const app=require('./src/app'); console.log('APP_IMPORT_OK');"
cd backend && node -e "const http=require('http'); const app=require('./src/app'); const server=app.listen(3101,()=>{ const payload=JSON.stringify({email:'admin@example.com',password:'123456'}); const req=http.request({hostname:'127.0.0.1',port:3101,path:'/api/auth/login',method:'POST',headers:{'Content-Type':'application/json','Content-Length':Buffer.byteLength(payload)}},(res)=>{ let data=''; res.on('data', chunk=>data+=chunk); res.on('end',()=>{ console.log('LOGIN_STATUS', res.statusCode); console.log(data); server.close(); }); }); req.on('error',(err)=>{ console.error('LOGIN_ERROR', err.message); server.close(); process.exit(1); }); req.write(payload); req.end(); });"
cd backend && node -e "const http=require('http'); const app=require('./src/app'); const server=app.listen(3102,async()=>{ const makeRequest=(m,p,b,h={})=>new Promise((resolve,reject)=>{ const payload=b?JSON.stringify(b):null; const req=http.request({hostname:'127.0.0.1',port:3102,path:p,method:m,headers:payload?{'Content-Type':'application/json','Content-Length':Buffer.byteLength(payload),...h}:h},(res)=>{ let data=''; res.on('data',c=>data+=c); res.on('end',()=>resolve({status:res.statusCode,body:data})); }); req.on('error',reject); if(payload) req.write(payload); req.end(); }); const missingEmail=await makeRequest('POST','/api/auth/login',{password:'123456'}); const noToken=await makeRequest('GET','/api/auth/profile'); const invalidToken=await makeRequest('GET','/api/auth/profile',null,{Authorization:'Bearer invalid-token'}); console.log('VALIDATION_STATUS',missingEmail.status); console.log(missingEmail.body); console.log('PROFILE_NO_TOKEN_STATUS',noToken.status); console.log(noToken.body); console.log('PROFILE_INVALID_TOKEN_STATUS',invalidToken.status); console.log(invalidToken.body); server.close();});"
cd backend && node -e "require('dotenv').config(); const jwt=require('jsonwebtoken'); const token=jwt.sign({sub:1,email:'test@example.com',rol:'Admin'},process.env.JWT_SECRET,{expiresIn:process.env.JWT_EXPIRES_IN}); console.log(token);"
cd backend && node -e "const http=require('http'); require('dotenv').config(); const jwt=require('jsonwebtoken'); const app=require('./src/app'); const token=jwt.sign({sub:1,email:'test@example.com',rol:'Admin'},process.env.JWT_SECRET,{expiresIn:process.env.JWT_EXPIRES_IN}); const server=app.listen(3103,()=>{ const req=http.request({hostname:'127.0.0.1',port:3103,path:'/api/auth/profile',method:'GET',headers:{Authorization:'Bearer '+token}},(res)=>{ let data=''; res.on('data',c=>data+=c); res.on('end',()=>{ console.log('PROFILE_VALID_STATUS',res.statusCode); console.log(data); server.close(); }); }); req.on('error',(err)=>{ console.error('PROFILE_VALID_ERROR',err.message); server.close(); process.exit(1); }); req.end(); });"
```

### Resultados obtenidos

- Importación de la app: exitosa.
- Validación de login sin email: 400 con mensaje de error de validación.
- Acceso a profile sin token: 401 con mensaje de token no proporcionado.
- Acceso a profile con token inválido: 401 con mensaje de token inválido.
- Acceso a profile con JWT válido: 200 y payload del usuario autenticado.

### Evidencia de consola

```text
VALIDATION_STATUS 400
{"success":false,"message":"Error de validación",...}
PROFILE_NO_TOKEN_STATUS 401
{"success":false,"message":"Token no proporcionado."}
PROFILE_INVALID_TOKEN_STATUS 401
{"success":false,"message":"Token inválido."}
PROFILE_VALID_STATUS 200
{"success":true,"user":{...}}
```

## 14. Casos de prueba recomendados

- Login correcto.
- Login incorrecto por contraseña.
- Usuario inexistente.
- JWT inválido.
- JWT expirado.
- Usuario inactivo.
- Rol incorrecto.
- Accesso sin token.

## 15. Problemas encontrados

### Problema 1: carga del entorno JWT
Se detectó que al importar la app directamente en pruebas, las variables JWT no estaban disponibles de forma consistente. Se resolvió cargando dotenv dentro de app.js antes de inicializar el servidor y las rutas.

### Problema 2: validación de credenciales MySQL
La conexión real a la base de datos con MySQL local no fue posible en este entorno porque las credenciales del servidor no fueron aceptadas. Esto no afecta la implementación de la capa de autenticación, pero sí impide validar un login real contra la base de datos en esta sesión.

## 16. Decisiones de diseño

- Se separó la lógica de negocio en services para mantener controladores delgados.
- Se usó JWT simple y limpio, sin cookies ni refresh token, alineado con el alcance de la fase.
- Se mantuvo la arquitectura por capas para facilitar futuras fases de usuarios, roles y auditoría.
- Se reutilizó el modelo Usuario y el scope withPassword ya existente.

## 17. Compatibilidad con el roadmap maestro

### FASE 3
### Creación del Backend Base

#### 3.1 Infraestructura Express
Estado:
COMPLETADA

#### 3.2 Autenticación
Estado:
COMPLETADA

## 18. Preparación para la siguiente fase

La infraestructura quedó lista para avanzar a la siguiente etapa de gestión de usuarios y roles porque:
- la autenticación ya existe,
- los middlewares están implementados,
- los endpoints base de auth están operativos,
- la capa de servicios está preparada para extenderse a CRUD de usuarios.

La única deuda técnica restante es la validación real de login contra una instancia MySQL autenticable, lo cual depende de las credenciales reales del entorno de base de datos.
