import { useState, useEffect, useCallback } from 'react';
import { inventarioAPI, kardexAPI, almacenesAPI, downloadCsv } from '../../api/services';
import { useAuth } from '../../context/AuthContext';
import { PageHeader, Spinner, AlertMsg, StockBadge, Pagination, Modal, Table } from '../../components/shared';

const fmtCurrency = n => Number(n || 0).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });

export default function Inventario() {
  const { isManager } = useAuth();
  const [tab, setTab] = useState('consolidado');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [almacenes, setAlmacenes] = useState([]);
  const [almacenId, setAlmacenId] = useState('');
  const [error, setError] = useState('');
  const [kardexModal, setKardexModal] = useState(false);
  const [kardex, setKardex] = useState([]);
  const [kardexProd, setKardexProd] = useState(null);
  const [kardexLoading, setKardexLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 15 };
      if (search) params.nombre = search;
      if (almacenId) params.almacenId = almacenId;
      const fn = tab === 'consolidado' ? inventarioAPI.listConsolidado : inventarioAPI.listDetallado;
      const res = await fn(params);
      setItems(res.data.data || []);
      setTotalPages(res.data.pagination?.totalPages || 1);
    } catch {
      setError('Error al cargar el inventario.');
    } finally {
      setLoading(false);
    }
  }, [tab, page, search, almacenId]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    almacenesAPI.list({ limit: 100 }).then(r => setAlmacenes(r.data.data || [])).catch(() => {});
  }, []);

  const verKardex = async (prod) => {
    setKardexProd(prod);
    setKardexLoading(true);
    setKardexModal(true);
    try {
      const res = await kardexAPI.list({ productoId: prod.id || prod.productoId, limit: 50 });
      setKardex(res.data.data || []);
    } catch {
      setKardex([]);
    } finally {
      setKardexLoading(false);
    }
  };

  const exportCsv = () => {
    downloadCsv('/exportaciones/inventario', 'inventario_consolidado.csv').catch(() => {});
  };

  const consolidadoColumns = [
    { key: 'sku', label: 'SKU', render: r => <code className="text-primary">{r.sku}</code> },
    { key: 'nombre', label: 'Producto', render: r => <><div className="fw-semibold">{r.nombre}</div><div className="text-secondary small">{r.categoria?.nombre}</div></> },
    { key: 'stockConsolidado', label: 'Stock', render: r => <StockBadge cantidad={Number(r.stockConsolidado)} minimo={r.stockMinimo} /> },
    { key: 'stockMinimo', label: 'Mínimo' },
    { key: 'precioCompra', label: 'Costo', render: r => fmtCurrency(r.precioCompra) },
    { key: 'valorTotal', label: 'Valor', render: r => <span className="fw-semibold">{fmtCurrency(Number(r.stockConsolidado) * Number(r.precioCompra))}</span> },
    { key: 'acc', label: '', render: r => <button className="btn btn-sm btn-outline-info" onClick={() => verKardex(r)}><i className="bi bi-clock-history me-1" />Kardex</button> }
  ];

  const detalladoColumns = [
    { key: 'prod', label: 'Producto', render: r => <><code className="text-primary me-2">{r.producto?.sku}</code>{r.producto?.nombre}</> },
    { key: 'almacen', label: 'Almacén', render: r => r.ubicacion?.almacen?.nombre || '—' },
    { key: 'ubicacion', label: 'Ubicación', render: r => <span className="badge bg-secondary-subtle text-secondary">{r.ubicacion?.codigo}</span> },
    { key: 'cantidad', label: 'Cantidad', render: r => <StockBadge cantidad={r.cantidad} minimo={r.producto?.stockMinimo || 0} /> },
    { key: 'acc', label: '', render: r => <button className="btn btn-sm btn-outline-info" onClick={() => verKardex(r.producto)}><i className="bi bi-clock-history" /></button> }
  ];

  return (
    <div className="page-content">
      <PageHeader
        title="Inventario"
        subtitle="Existencias actuales por producto y ubicación"
        actions={isManager &&
          <button className="btn btn-outline-secondary btn-sm" onClick={exportCsv}>
            <i className="bi bi-download me-1" />Exportar CSV
          </button>
        }
      />

      <AlertMsg type="danger" msg={error} onClose={() => setError('')} />

      {/* Tabs */}
      <ul className="nav nav-tabs mb-3">
        {['consolidado', 'detallado'].map(t => (
          <li key={t} className="nav-item">
            <button className={`nav-link ${tab === t ? 'active' : ''}`} onClick={() => { setTab(t); setPage(1); }}>
              {t === 'consolidado' ? 'Consolidado' : 'Por ubicación'}
            </button>
          </li>
        ))}
      </ul>

      {/* Filtros */}
      <div className="filter-bar mb-3">
        <input className="form-control form-control-sm" placeholder="Buscar producto…" style={{ maxWidth: 260 }}
          value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        {tab === 'detallado' && (
          <select className="form-select form-select-sm ms-2" style={{ maxWidth: 200 }}
            value={almacenId} onChange={e => { setAlmacenId(e.target.value); setPage(1); }}>
            <option value="">Todos los almacenes</option>
            {almacenes.map(a => <option key={a.id} value={a.id}>{a.nombre}</option>)}
          </select>
        )}
        <button className="btn btn-sm btn-outline-secondary ms-2" onClick={() => { setSearch(''); setAlmacenId(''); setPage(1); }}>Limpiar</button>
      </div>

      <div className="card-panel">
        <Table
          columns={tab === 'consolidado' ? consolidadoColumns : detalladoColumns}
          rows={items} loading={loading} keyFn={r => r.id}
        />
        <Pagination page={page} totalPages={totalPages} onChange={setPage} />
      </div>

      {/* Kardex Modal */}
      <Modal show={kardexModal} title={`Kardex — ${kardexProd?.nombre || ''}`} onClose={() => setKardexModal(false)} size="xl">
        {kardexLoading ? <Spinner size="sm" /> : kardex.length === 0 ? (
          <p className="text-secondary text-center py-3">Sin movimientos registrados.</p>
        ) : (
          <div className="table-wrapper">
            <table className="table table-sm table-hover align-middle mb-0">
              <thead>
                <tr><th>Fecha</th><th>Folio</th><th>Tipo</th><th>Cantidad</th><th>Saldo ant.</th><th>Saldo nuevo</th><th>Costo</th><th>Ubicación</th></tr>
              </thead>
              <tbody>
                {kardex.map(k => (
                  <tr key={k.id}>
                    <td className="text-secondary small">{new Date(k.fecha).toLocaleString('es-MX')}</td>
                    <td><code>{k.folio || `${k.referenciaTipo}-${k.referenciaId}`}</code></td>
                    <td>
                      <span className={`badge rounded-pill ${
                        k.tipoMovimiento === 'ENTRADA' ? 'bg-success-subtle text-success'
                        : k.tipoMovimiento === 'SALIDA' ? 'bg-danger-subtle text-danger'
                        : 'bg-info-subtle text-info'
                      }`}>{k.tipoMovimiento}</span>
                    </td>
                    <td className="fw-semibold">{k.cantidad}</td>
                    <td className="text-secondary">{k.stockAnterior ?? k.saldoCantidad - (k.tipoMovimiento === 'ENTRADA' ? k.cantidad : -k.cantidad)}</td>
                    <td>{k.saldoCantidad}</td>
                    <td>{fmtCurrency(k.costoUnitario)}</td>
                    <td><span className="badge bg-secondary-subtle text-secondary">{k.ubicacion?.codigo}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  );
}
