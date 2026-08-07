import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const NAV = [
  { to: '/dashboard',     icon: 'bi-speedometer2',    label: 'Dashboard',      managerOnly: true },
  { to: '/productos',     icon: 'bi-box-seam',        label: 'Productos',      managerOnly: true },
  { to: '/inventario',   icon: 'bi-archive',          label: 'Inventario' },
  { to: '/movimientos',  icon: 'bi-arrow-left-right', label: 'Movimientos' },
  { to: '/reportes',     icon: 'bi-bar-chart-line',   label: 'Reportes',       managerOnly: true },
  { to: '/configuracion',icon: 'bi-gear',             label: 'Configuración',  adminOnly: true },
];

export default function Sidebar() {
  const { isAdmin, isManager, logout, user } = useAuth();

  return (
    <nav className="sidebar d-flex flex-column">
      <div className="sidebar-brand">
        <i className="bi bi-boxes me-2" />
        <span>Inventario</span>
      </div>

      <ul className="sidebar-nav flex-grow-1">
        {NAV.filter(n => {
          if (n.adminOnly) return isAdmin;
          if (n.managerOnly) return isManager;
          return true;
        }).map(({ to, icon, label }) => (
          <li key={to}>
            <NavLink to={to} className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}>
              <i className={`bi ${icon}`} />
              <span>{label}</span>
            </NavLink>
          </li>
        ))}
      </ul>

      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="sidebar-avatar">{user?.nombre?.[0]}{user?.apellido?.[0]}</div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{user?.nombre} {user?.apellido}</div>
            <div className="sidebar-user-role">{user?.rol?.nombre}</div>
          </div>
        </div>
        <button className="sidebar-logout" onClick={logout} title="Cerrar sesión">
          <i className="bi bi-box-arrow-right" />
        </button>
      </div>
    </nav>
  );
}
