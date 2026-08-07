import { useState, useEffect } from 'react';
import { reportesAPI, almacenesAPI } from '../../api/services';
import { PageHeader, AlertMsg, Spinner, EmptyState } from '../../components/shared';

const fmtCurrency = n => Number(n || 0).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });
const fmtDate = d => d ? new Date(d).toLocaleDateString('es-MX') : '—';

export default function Reportes() {
  const [tab, setTab] = useState('valorizado');

  return (
    <div className="page-content">
      <PageHeader title="Reportes" subtitle="Análisis y consultas del sistema de inventarios" />

      <ul className="nav nav-tabs mb-4">
        {[
          { key: 'valorizado', label: 'Valorización' },
          { key: 'stockBajo', label: 'Stock bajo' },
          { key: 'movimientos', label: 'Movimientos' },
          { key: 'almacenes', label: 'Por almacén' },
        ].map(t => (
          <li key={t.key} className="nav-item">
            <button className={`nav-link ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
              {t.label}
            </button>
          </li>
        ))}
      </ul>

      {tab === 'valorizado' && <ReporteValorizado />}
      {tab === 'stockBajo' && <ReporteStockBajo />}
      {tab === 'movimientos' && <ReporteMovimientos />}
      {tab === 'almacenes' && <ReporteAlmacenes />}
    </div>
  );
}

// ── Valorización ─────────────────────────────────────────────────────
function ReporteValorizado() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [almacenId, setAlmacenId] = useState('');
  const [almacenes, setAlmacenes] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    almacenesAPI.list({ limit: 100 }).then(r => setAlmacenes(r.data.data || [])).catch(() => {});
  }, []);

  const load = async () => {
    setLoading(true); setError('');
    try {
      const res = await reportesAPI.valorizado(almacenId ? { almacenId } : {});
      setData(res.data.data);
    } catch { setError('Error al cargar reporte de valorización.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [almacenId]);

  return (
    <div>
      <div className="filter-bar mb-3">
        <select className="form-select form-select-sm" style={{ maxWidth: 220 }} value={almacenId} onChange={e => setAlmacenId(e.target.value)}>
          <option value="">Todos los almacenes</option>
          {almacenes.map(a => <option key={a.id} value={a.id}>{a.nombre}</option>)}
        </select>
      </div>
      <AlertMsg type="danger" msg={error} onClose={() => setError('')} />
      {loading ? <Spinner /> : data && <>
        <div className="row g-3 mb-4">
          <div className="col-md-4">
            <div className="card-panel text-center">
              <div className="stat-value">{fmtCurrency(data.totales.valorCostoTotal)}</div>
              <div className="text-secondary small mt-1">Valor total a costo</div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="card-panel text-center">
              <div className="stat-value text-success">{fmtCurrency(data.totales.valorVentaTotal)}</div>
              <div className="text-secondary small mt-1">Valor total a precio venta</div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="card-panel text-center">
              <div className="stat-value text-primary">{data.totales.cantidadTotal.toLocaleString('es-MX')}</div>
              <div className="text-secondary small mt-1">Piezas totales</div>
            </div>
          </div>
        </div>
        <div className="card-panel">
          <div className="table-wrapper">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr><th>SKU</th><th>Producto</th><th>Cantidad</th><th>Costo unit.</th><th>Valor costo</th><th>Valor venta</th></tr>
              </thead>
              <tbody>
                {data.detalle.map(p => (
                  <tr key={p.productoId}>
                    <td><code className="text-primary">{p.sku}</code></td>
                    <td>{p.nombre}</td>
                    <td>{p.cantidad}</td>
                    <td>{fmtCurrency(p.precioCompra)}</td>
                    <td>{fmtCurrency(p.valorCosto)}</td>
                    <td className="text-success">{fmtCurrency(p.valorVenta)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </>}
    </div>
  );
}

// ── Stock Bajo ────────────────────────────────────────────────────────
function ReporteStockBajo() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    reportesAPI.stockBajo()
      .then(r => setData(r.data.data || []))
      .catch(() => setError('Error al cargar reporte.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;

  return (
    <div className="card-panel">
      <AlertMsg type="danger" msg={error} onClose={() => setError('')} />
      {data.length === 0
        ? <EmptyState icon="bi-check-circle" title="¡Sin alertas de stock!" message="Todos los productos están sobre su nivel mínimo." />
        : <div className="table-wrapper">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr><th>SKU</th><th>Producto</th><th>Categoría</th><th>Stock actual</th><th>Mínimo</th><th>Déficit</th></tr>
              </thead>
              <tbody>
                {data.map(p => (
                  <tr key={p.id}>
                    <td><code className="text-primary">{p.sku}</code></td>
                    <td>{p.nombre}</td>
                    <td>{p.categoria?.nombre}</td>
                    <td>
                      <span className={`badge rounded-pill ${p.stockConsolidado === 0 ? 'bg-danger-subtle text-danger' : 'bg-warning-subtle text-warning'}`}>
                        {p.stockConsolidado}
                      </span>
                    </td>
                    <td>{p.stockMinimo}</td>
                    <td className="text-danger fw-semibold">−{p.stockMinimo - p.stockConsolidado}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
      }
    </div>
  );
}

// ── Movimientos por rango ─────────────────────────────────────────────
function ReporteMovimientos() {
  const today = new Date().toISOString().slice(0, 10);
  const firstOfMonth = today.slice(0, 8) + '01';
  const [fechaInicio, setFechaInicio] = useState(firstOfMonth);
  const [fechaFin, setFechaFin] = useState(today);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true); setError('');
    try {
      const res = await reportesAPI.movimientos({ fechaInicio: new Date(fechaInicio).toISOString(), fechaFin: new Date(fechaFin + 'T23:59:59').toISOString() });
      setData(res.data.data);
    } catch { setError('Error al generar reporte.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  return (
    <div>
      <div className="filter-bar mb-4">
        <div className="d-flex gap-2 align-items-center flex-wrap">
          <div>
            <label className="form-label small mb-1">Desde</label>
            <input type="date" className="form-control form-control-sm" value={fechaInicio} onChange={e => setFechaInicio(e.target.value)} />
          </div>
          <div>
            <label className="form-label small mb-1">Hasta</label>
            <input type="date" className="form-control form-control-sm" value={fechaFin} onChange={e => setFechaFin(e.target.value)} />
          </div>
          <button className="btn btn-primary btn-sm mt-3" onClick={load}>Consultar</button>
        </div>
      </div>
      <AlertMsg type="danger" msg={error} onClose={() => setError('')} />
      {loading ? <Spinner /> : data && (
        <div className="row g-3">
          {[
            { tipo: 'entradas', label: 'Entradas', icon: 'bi-arrow-down-circle', color: 'success', count: data.entradas.cantidad, total: data.entradas.total },
            { tipo: 'salidas', label: 'Salidas', icon: 'bi-arrow-up-circle', color: 'danger', count: data.salidas.cantidad, total: data.salidas.total },
            { tipo: 'transferencias', label: 'Transferencias', icon: 'bi-arrow-left-right', color: 'info', count: data.transferencias.cantidad, total: null },
          ].map(({ tipo, label, icon, color, count, total }) => (
            <div className="col-md-4" key={tipo}>
              <div className={`card-panel border-start border-${color} border-3`}>
                <div className="d-flex align-items-center gap-3">
                  <i className={`bi ${icon} fs-2 text-${color}`} />
                  <div>
                    <div className="stat-value">{count}</div>
                    <div className="text-secondary small">{label}</div>
                    {total !== null && <div className="fw-semibold text-success">{fmtCurrency(total)}</div>}
                  </div>
                </div>
                {tipo === 'salidas' && data.salidas.porTipo && Object.keys(data.salidas.porTipo).length > 0 && (
                  <div className="mt-2 pt-2 border-top">
                    {Object.entries(data.salidas.porTipo).map(([tipo, cnt]) => (
                      <div key={tipo} className="d-flex justify-content-between small text-secondary">
                        <span>{tipo}</span><span className="fw-semibold">{cnt}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Existencias por almacén ───────────────────────────────────────────
function ReporteAlmacenes() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    reportesAPI.existenciasPorAlmacen()
      .then(r => setData(r.data.data || []))
      .catch(() => setError('Error al cargar reporte.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;

  return (
    <div>
      <AlertMsg type="danger" msg={error} onClose={() => setError('')} />
      <div className="row g-3">
        {data.map(a => (
          <div className="col-md-6 col-lg-4" key={a.almacenId}>
            <div className="card-panel h-100">
              <div className="d-flex justify-content-between align-items-start mb-2">
                <div>
                  <div className="fw-semibold">{a.nombre}</div>
                  <span className={`badge rounded-pill ${a.activo ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-secondary'}`}>
                    {a.activo ? 'Activo' : 'Inactivo'}
                  </span>
                </div>
                <i className="bi bi-building fs-3 text-secondary" />
              </div>
              <div className="mt-3">
                <div className="d-flex justify-content-between mb-1">
                  <span className="text-secondary small">Piezas</span>
                  <span className="fw-bold fs-5">{a.piezasTotales.toLocaleString('es-MX')}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-secondary small">Valor a costo</span>
                  <span className="fw-semibold text-success">{fmtCurrency(a.valorTotal)}</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
