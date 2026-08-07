// ─── PageHeader ───────────────────────────────────────────────
export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="page-header">
      <div>
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}

// ─── Spinner ──────────────────────────────────────────────────
export function Spinner({ size = 'md', text = 'Cargando...' }) {
  const sz = size === 'sm' ? '1.2rem' : size === 'lg' ? '3rem' : '2rem';
  return (
    <div className="d-flex flex-column align-items-center justify-content-center py-5 gap-3">
      <div className="spinner-border text-primary" style={{ width: sz, height: sz }} role="status" />
      <span className="text-secondary small">{text}</span>
    </div>
  );
}

// ─── EmptyState ───────────────────────────────────────────────
export function EmptyState({ icon = 'bi-inbox', title = 'Sin resultados', message = 'No hay datos para mostrar.', action }) {
  return (
    <div className="empty-state">
      <i className={`bi ${icon}`} />
      <h3>{title}</h3>
      <p>{message}</p>
      {action}
    </div>
  );
}

// ─── AlertMsg ─────────────────────────────────────────────────
export function AlertMsg({ type = 'danger', msg, onClose }) {
  if (!msg) return null;
  return (
    <div className={`alert alert-${type} alert-dismissible mb-3`}>
      {msg}
      {onClose && <button className="btn-close" onClick={onClose} />}
    </div>
  );
}

// ─── StatCard ─────────────────────────────────────────────────
export function StatCard({ icon, label, value, sub, color = 'primary' }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon bg-${color}-subtle text-${color}`}>
        <i className={`bi ${icon}`} />
      </div>
      <div className="stat-body">
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
        {sub && <div className="stat-sub">{sub}</div>}
      </div>
    </div>
  );
}

// ─── Pagination ───────────────────────────────────────────────
export function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;
  return (
    <nav className="d-flex justify-content-center mt-4">
      <ul className="pagination pagination-sm mb-0">
        <li className={`page-item ${page <= 1 ? 'disabled' : ''}`}>
          <button className="page-link" onClick={() => onChange(page - 1)}>‹</button>
        </li>
        {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
          <li key={p} className={`page-item ${p === page ? 'active' : ''}`}>
            <button className="page-link" onClick={() => onChange(p)}>{p}</button>
          </li>
        ))}
        <li className={`page-item ${page >= totalPages ? 'disabled' : ''}`}>
          <button className="page-link" onClick={() => onChange(page + 1)}>›</button>
        </li>
      </ul>
    </nav>
  );
}

// ─── StatusBadge ──────────────────────────────────────────────
export function StatusBadge({ active }) {
  return (
    <span className={`badge rounded-pill ${active ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-secondary'}`}>
      {active ? 'Activo' : 'Inactivo'}
    </span>
  );
}

// ─── StockBadge ───────────────────────────────────────────────
export function StockBadge({ cantidad, minimo }) {
  const low = cantidad <= minimo;
  const out = cantidad === 0;
  const cls = out ? 'bg-danger-subtle text-danger'
    : low ? 'bg-warning-subtle text-warning'
    : 'bg-success-subtle text-success';
  return <span className={`badge rounded-pill ${cls}`}>{cantidad}</span>;
}

// ─── Modal ────────────────────────────────────────────────────
export function Modal({ show, title, onClose, children, size = '' }) {
  if (!show) return null;
  return (
    <div className="modal-backdrop-custom" onClick={onClose}>
      <div className={`modal-dialog-custom ${size}`} onClick={e => e.stopPropagation()}>
        <div className="modal-header-custom">
          <h5 className="mb-0">{title}</h5>
          <button className="btn-close" onClick={onClose} />
        </div>
        <div className="modal-body-custom">{children}</div>
      </div>
    </div>
  );
}

// ─── Table ────────────────────────────────────────────────────
export function Table({ columns, rows, loading, keyFn }) {
  return (
    <div className="table-wrapper">
      <table className="table table-hover align-middle mb-0">
        <thead>
          <tr>
            {columns.map(c => <th key={c.key} style={c.style}>{c.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {loading
            ? <tr><td colSpan={columns.length} className="text-center py-4"><Spinner size="sm" /></td></tr>
            : rows.length === 0
              ? <tr><td colSpan={columns.length} className="text-center text-secondary py-4">Sin resultados</td></tr>
              : rows.map((row, i) => (
                  <tr key={keyFn ? keyFn(row) : i}>
                    {columns.map(c => <td key={c.key}>{c.render ? c.render(row) : row[c.key]}</td>)}
                  </tr>
                ))
          }
        </tbody>
      </table>
    </div>
  );
}
