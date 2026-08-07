# Inventory System

Sistema web para la gestión de inventarios desarrollado como proyecto académico, orientado a la administración de productos, almacenes y movimientos de inventario mediante una arquitectura cliente-servidor.

## Tecnologías

### Backend
- Node.js
- Express.js
- Sequelize ORM
- MySQL
- JWT
- Express Validator

### Frontend
- React
- Vite
- Bootstrap
- Axios
- React Router DOM

## Funcionalidades

- Autenticación con JWT.
- Control de acceso basado en roles (RBAC).
- Gestión de usuarios y roles.
- Administración de productos, categorías, proveedores, almacenes y ubicaciones.
- Registro de entradas, salidas y transferencias de inventario.
- Control de existencias por ubicación.
- Kardex para trazabilidad de movimientos.
- Alertas por stock mínimo.
- Auditoría de operaciones.
- Dashboard con información del inventario.

## Estructura del proyecto

```
inventory-system/
├── backend/
└── frontend/
```

## Instalación

### Backend

```bash
cd backend
npm install
npm run dev
```

### Frontend

```bash
npm install
npm run dev
```

## Variables de entorno

Configurar el archivo `.env` del backend con los parámetros de conexión a MySQL y la clave secreta para JWT.

## Autor

Proyecto desarrollado por **Everth Kantun**.x