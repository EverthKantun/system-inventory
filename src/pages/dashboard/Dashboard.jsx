import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { dashboardAPI, alertasAPI } from '../../api/services';
import { PageHeader, Spinner, StatCard, AlertMsg } from '../../components/shared';

const fmt = (n) => Number(n || 0).toLocaleString('es-MX');
const fmtCurrency = (n) => Number(n || 0).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const res = await dashboardAPI.get();
      setData(res.data.data);
    } catch {
      setError('No se pudo cargar el dashboard. Verifica tu conexión con el servidor.');
    } finally {
      setLoading(false);
    }
  };

  const marcarAlerta = async (id) => {
    await alertasAPI.marcarLeida(id);
    load();
  };

  useEffect(() => { load(); }, []);

  if (loading) return <Spinner text="Cargando dashboard..." />;

  return (
    <div className="page-content">
      <PageHeader
        title="Dashboard"
        subtitle="Resumen general del sistema de inventarios"
        actions={
          <button className="btn btn-outline-secondary btn-sm" onClick={load}>
            <i className="bi bi-arrow-clockwise me-1" /> Actualizar
          </button>
        }
      />

      <AlertMsg type="danger" msg={error} onClose={() => setError('')} />

      {data && (
        <>
          {/* KPIs principales */}
          <div className="stats-grid mb-4">
            <StatCard icon="bi-box-seam" label="Productos activos" value={fmt(data.totalProductosActivos)} color="primary" />
            <StatCard icon="bi-archive" label="Piezas en stock" value={fmt(data.stockConsolidadoTotal)} color="info" />
            <StatCard icon="bi-currency-dollar" label="Valor del inventario" value={fmtCurrency(data.valorTotalInventario)} color="success" />
            <StatCard icon="bi-bell" label="Alertas activas" value={fmt(data.alertasActivas)} color={data.alertasActivas > 0 ? 'danger' : 'secondary'} />
          </div>

          {/* Movimientos del día */}
          <div className="row g-3 mb-4">
            <div className="col-12">
              <div className="card-panel">
                <div className="panel-header">
                  <h2 className="panel-title"><i className="bi bi-calendar-day me-2" />Movimientos de hoy</h2>
                </div>
                <div className="row g-3 py-2">
                  <div className="col-md-4">
                    <div className="mov-summary mov-entrada">
                      <div className="mov-summary-icon"><i className="bi bi-arrow-down-circle" /></div>
                      <div>
                        <div className="mov-summary-count">{data.movimientosHoy.entradas.cantidad}</div>
                        <div className="mov-summary-label">Entradas</div>
                        <div className="mov-summary-total">{fmtCurrency(data.movimientosHoy.entradas.total)}</div>
                      </div>
                    </div>
                  </div>
                  <div className="col-md-4">
                    <div className="mov-summary mov-salida">
                      <div className="mov-summary-icon"><i className="bi bi-arrow-up-circle" /></div>
                      <div>
                        <div className="mov-summary-count">{data.movimientosHoy.salidas.cantidad}</div>
                        <div className="mov-summary-label">Salidas</div>
                        <div className="mov-summary-total">{fmtCurrency(data.movimientosHoy.salidas.total)}</div>
                      </div>
                    </div>
                  </div>
                  <div className="col-md-4">
                    <div className="mov-summary mov-transferencia">
                      <div className="mov-summary-icon"><i className="bi bi-arrow-left-right" /></div>
                      <div>
                        <div className="mov-summary-count">{data.movimientosHoy.transferencias.cantidad}</div>
                        <div className="mov-summary-label">Transferencias</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Stock bajo */}
          {data.productosStockBajo?.length > 0 && (
            <div className="card-panel mb-4">
              <div className="panel-header">
                <h2 className="panel-title text-danger">
                  <i className="bi bi-exclamation-triangle me-2" />Stock bajo — requiere atención
                </h2>
                <Link to="/inventario" className="btn btn-sm btn-outline-danger">Ver inventario</Link>
              </div>
              <div className="table-wrapper">
                <table className="table table-hover align-middle mb-0">
                  <thead>
                    <tr>
                      <th>SKU</th><th>Producto</th><th>Stock actual</th><th>Stock mínimo</th><th>Déficit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.productosStockBajo.map(p => (
                      <tr key={p.productoId}>
                        <td><code>{p.sku}</code></td>
                        <td>{p.nombre}</td>
                        <td><span className="badge bg-danger-subtle text-danger rounded-pill">{p.stockConsolidado}</span></td>
                        <td>{p.stockMinimo}</td>
                        <td className="text-danger fw-semibold">−{p.stockMinimo - p.stockConsolidado}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Resumen del mes */}
          <div className="card-panel">
            <div className="panel-header">
              <h2 className="panel-title"><i className="bi bi-calendar-month me-2" />Mes actual</h2>
            </div>
            <div className="row g-3 py-2">
              <div className="col-md-4 text-center">
                <div className="fw-bold fs-4 text-primary">{data.movimientosMes.entradas.cantidad}</div>
                <div className="text-secondary small">Entradas · {fmtCurrency(data.movimientosMes.entradas.total)}</div>
              </div>
              <div className="col-md-4 text-center">
                <div className="fw-bold fs-4 text-danger">{data.movimientosMes.salidas.cantidad}</div>
                <div className="text-secondary small">Salidas · {fmtCurrency(data.movimientosMes.salidas.total)}</div>
              </div>
              <div className="col-md-4 text-center">
                <div className="fw-bold fs-4 text-info">{data.movimientosMes.transferencias.cantidad}</div>
                <div className="text-secondary small">Transferencias</div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
