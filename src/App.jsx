import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/layout/Layout';
import Login from './pages/auth/Login';
import Dashboard from './pages/dashboard/Dashboard';
import Productos from './pages/productos/Productos';
import Inventario from './pages/inventario/Inventario';
import Movimientos from './pages/movimientos/Movimientos';
import Reportes from './pages/reportes/Reportes';
import Configuracion from './pages/configuracion/Configuracion';

function PrivateRoute({ children }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

function PublicRoute({ children }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : children;
}

function AdminRoute({ children }) {
  const { isAdmin } = useAuth();
  return isAdmin ? children : <Navigate to="/inventario" replace />;
}

function ManagerRoute({ children }) {
  const { isManager } = useAuth();
  return isManager ? children : <Navigate to="/inventario" replace />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />

      <Route element={<PrivateRoute><Layout /></PrivateRoute>}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard"     element={<ManagerRoute><Dashboard /></ManagerRoute>} />
        <Route path="/productos"     element={<ManagerRoute><Productos /></ManagerRoute>} />
        <Route path="/inventario"    element={<Inventario />} />
        <Route path="/movimientos"   element={<Movimientos />} />
        <Route path="/reportes"      element={<ManagerRoute><Reportes /></ManagerRoute>} />
        <Route path="/configuracion" element={<AdminRoute><Configuracion /></AdminRoute>} />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
