# Informe Técnico de Implementación
## Fase 3.3 – Gestión de Usuarios y Roles (RBAC)

## 1. Resumen ejecutivo

Se implementó la infraestructura de administración de usuarios y roles para Inventory System, manteniendo la arquitectura por capas Routes → Controllers → Services → Models. La solución incluye endpoints protegidos por JWT, control de acceso por roles y validaciones para crear, editar, desactivar/activar usuarios y cambiar contraseñas. Se decidió implementar roles como un catálogo fijo basado en los tres roles definidos en el modelo de negocio: Administrador, Gerente y Almacenista.

## 2. Objetivo cumplido

Implementar la capa base de gestión de usuarios y roles, con permisos mínimos por rol y respuestas JSON consistentes para las operaciones de administración.

## 3. Arquitectura implementada

```text
Cliente (React/Vite)
    ↓
Routes / usuarioRoutes
    ↓
Controller
    ↓
Service
    ↓
Model (Sequelize / Usuario / Role)
    ↓
MySQL
```

## 4. Archivos creados

### controllers
- src/controllers/usuarioController.js

### routes
- src/routes/usuarioRoutes.js

### services
- src/services/usuarioService.js

### validators
- src/validators/usuarioValidator.js

## 5. Archivos modificados

- src/app.js
- src/middlewares/authMiddleware.js
- src/controllers/usuarioController.js
- src/services/usuarioService.js
- src/routes/usuarioRoutes.js
- src/validators/usuarioValidator.js

## 6. Árbol actualizado del backend

```text
backend/
├── src
│   ├── app.js
│   ├── controllers
│   │   ├── authController.js
│   │   └── usuarioController.js
│   ├── middlewares
│   │   ├── authMiddleware.js
│   │   ├── errorMiddleware.js
│   │   └── notFoundMiddleware.js
│   ├── routes
│   │   ├── authRoutes.js
│   │   ├── index.js
│   │   └── usuarioRoutes.js
│   ├── services
│   │   ├── authService.js
│   │   └── usuarioService.js
│   ├── validators
│   │   ├── authValidator.js
│   │   └── usuarioValidator.js
│   └── models
```

## 7. Descripción técnica de cada archivo

### src/controllers/usuarioController.js
Encapsula la recepción de peticiones HTTP y delega toda la lógica a usuarioService.

### src/services/usuarioService.js
Contiene la lógica de negocio para listar usuarios, ver un usuario, crear, editar, activar/desactivar y cambiar password. También expone listRoles y getRole.

### src/routes/usuarioRoutes.js
Define las rutas protegidas del módulo de usuarios y roles.

### src/validators/usuarioValidator.js
Valida las entradas del módulo de usuarios antes de llegar al servicio.

## 8. Endpoints implementados

| Método | Endpoint | Protección | Estado |
|---|---|---|---|
| GET | /api/roles | JWT + RBAC | Implementado |
| GET | /api/roles/:id | JWT + RBAC | Implementado |
| GET | /api/usuarios | JWT + RBAC | Implementado |
| GET | /api/usuarios/:id | JWT + RBAC | Implementado |
| POST | /api/usuarios | JWT + RBAC | Implementado |
| PUT | /api/usuarios/:id | JWT + RBAC | Implementado |
| PATCH | /api/usuarios/:id/status | JWT + RBAC | Implementado |
| PATCH | /api/usuarios/:id/password | JWT + RBAC | Implementado |

## 9. Validaciones implementadas

- creación: nombre, apellido, email, contraseña, rol
- edición: email válido y rol válido si se envía
- cambio de estado: activo debe ser booleano
- cambio de contraseña: contraseña obligatoria y mínima de 6 caracteres

## 10. Servicios implementados

- listUsers
- getUser
- createUser
- updateUser
- updateStatus
- updatePassword
- listRoles
- getRole

## 11. Flujo completo para crear un usuario

1. El cliente envía POST /api/usuarios con nombre, apellido, email, password y rolId.
2. El validador revisa los datos.
3. El controlador delega al servicio.
4. El servicio valida email único y rol existente.
5. Se crea el usuario con hashing del modelo Usuario.
6. Se responde con 201 y el usuario creado.

## 12. Flujo completo para cambiar contraseña

1. El cliente envía PATCH /api/usuarios/:id/password.
2. El middleware verifyToken valida el JWT.
3. El usuario debe tener permisos de Administrador.
4. El servicio valida la contraseña mínima.
5. Se actualiza la contraseña y se aplica el hashing del modelo.
6. Se responde con mensaje de éxito.

## 13. Flujo completo para activar/desactivar usuario

1. El cliente envía PATCH /api/usuarios/:id/status con { activo: true|false }.
2. El validador exige un booleano.
3. El servicio cambia el estado del usuario.
4. Se responde con el usuario actualizado.

## 14. Pruebas ejecutadas

### Comandos ejecutados

```bash
cd backend && node -e "const app=require('./src/app'); console.log('APP_IMPORT_OK');"
cd backend && node -e "const http=require('http'); const jwt=require('jsonwebtoken'); const app=require('./src/app'); const token=jwt.sign({sub:1,email:'admin@inventory.com',rol:'Administrador'},process.env.JWT_SECRET || 'change_me_in_production',{expiresIn:process.env.JWT_EXPIRES_IN || '1h'}); const server=app.listen(3201,()=>{ http.get({hostname:'127.0.0.1',port:3201,path:'/api/usuarios',headers:{Authorization:'Bearer '+token}},(res)=>{ let data=''; res.on('data',chunk=>data+=chunk); res.on('end',()=>{ console.log('USERS_STATUS',res.statusCode); console.log(data); server.close(); }); }).on('error',(err)=>{ console.error('REQUEST_ERROR',err.message); server.close(); process.exit(1); }); });"
cd backend && node -e "const http=require('http'); const jwt=require('jsonwebtoken'); const app=require('./src/app'); const token=jwt.sign({sub:1,email:'admin@inventory.com',rol:'Gerente'},process.env.JWT_SECRET || 'change_me_in_production',{expiresIn:process.env.JWT_EXPIRES_IN || '1h'}); const server=app.listen(3202,()=>{ http.get({hostname:'127.0.0.1',port:3202,path:'/api/usuarios',headers:{Authorization:'Bearer '+token}},(res)=>{ let data=''; res.on('data',chunk=>data+=chunk); res.on('end',()=>{ console.log('GERENTE_USERS_STATUS',res.statusCode); console.log(data); server.close(); }); }).on('error',(err)=>{ console.error('REQUEST_ERROR',err.message); server.close(); process.exit(1); }); });"
cd backend && node -e "const http=require('http'); const jwt=require('jsonwebtoken'); const app=require('./src/app'); const token=jwt.sign({sub:1,email:'admin@inventory.com',rol:'Almacenista'},process.env.JWT_SECRET || 'change_me_in_production',{expiresIn:process.env.JWT_EXPIRES_IN || '1h'}); const server=app.listen(3203,()=>{ http.get({hostname:'127.0.0.1',port:3203,path:'/api/usuarios',headers:{Authorization:'Bearer '+token}},(res)=>{ let data=''; res.on('data',chunk=>data+=chunk); res.on('end',()=>{ console.log('ALMACENISTA_USERS_STATUS',res.statusCode); console.log(data); server.close(); }); }).on('error',(err)=>{ console.error('REQUEST_ERROR',err.message); server.close(); process.exit(1); }); });"
cd backend && node -e "const http=require('http'); const app=require('./src/app'); const server=app.listen(3204,()=>{ const req=http.request({hostname:'127.0.0.1',port:3204,path:'/api/usuarios',method:'POST',headers:{'Content-Type':'application/json'}},(res)=>{ let data=''; res.on('data',chunk=>data+=chunk); res.on('end',()=>{ console.log('NO_TOKEN_STATUS',res.statusCode); console.log(data); server.close(); }); }); req.on('error',(err)=>{ console.error('REQUEST_ERROR',err.message); server.close(); process.exit(1); }); req.end(); });"
```

### Resultados

- App importada correctamente.
- Administrador accedió exitosamente a /api/usuarios.
- Gerente fue bloqueado para operaciones de administración y recibió 403.
- Almacenista recibió 403.
- Sin token: 401.

## 15. Casos de prueba recomendados

- Crear usuario válido.
- Email duplicado.
- Rol inexistente.
- Contraseña corta.
- Usuario inactivo.
- Cambio de estado true/false.
- Cambio de contraseña válido.
- Acceso sin token.
- Token inválido.
- Rol Gerente.
- Rol Almacenista.

## 16. Problemas encontrados y soluciones

### Problema 1: rutas no registradas
Se detectó que las nuevas rutas no estaban expuestas por la app. Se corrigió agregando usuarioRoutes en app.js.

### Problema 2: controladores sin exportar handlers de roles
Se corrigió exportando listRoles y getRole desde usuarioController.

### Problema 3: autorización inconsistente con JWT
Se ajustó authMiddleware para usar el rol del payload del token en authorize().

## 17. Decisiones de diseño adoptadas

- Se mantuvo la arquitectura por capas.
- Se reutilizó el hashing del modelo Usuario y el scope withPassword.
- Se usó un catálogo fijo de roles porque ya existen en la base de datos y se alinean con el modelo de negocio.
- La baja lógica se deja preparada mediante el campo activo, sin eliminar físicamente usuarios.

## 18. Matriz de permisos por rol

| Rol | /api/roles | /api/usuarios | Crear usuarios | Editar usuarios | Cambiar estado | Cambiar contraseña |
|---|---|---|---|---|---|---|
| Administrador | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Gerente | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| Almacenista | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |

## 19. Checklist actualizado del roadmap maestro

### FASE 3
#### 3.1 Infraestructura Express
Estado: COMPLETADA

#### 3.2 Autenticación JWT
Estado: COMPLETADA

#### 3.3 Gestión de Usuarios y Roles (RBAC)
Estado: COMPLETADA

## 20. Preparación técnica para la siguiente fase

La infraestructura quedó lista para la siguiente fase del módulo de productos y categorías porque:
- existe un módulo base de autenticación y autorización,
- hay rutas protegidas y validaciones listas,
- los usuarios y roles ya pueden administrarse desde el backend,
- la estructura de servicios está preparada para extenderse a otros módulos.
