import { useState, useEffect, useCallback } from 'react';
import {
  entradasAPI, salidasAPI, transferenciasAPI,
  productosAPI, proveedoresAPI, ubicacionesAPI
} from '../../api/services';
import { PageHeader, AlertMsg, Pagination, Modal, Table, Spinner } from '../../components/shared';

const TIPOS_SALIDA = ['Venta', 'Merma', 'Ajuste Negativo', 'Consumo Interno', 'Otro'];
const TIPOS_COMPROBANTE = ['Factura', 'Remisión', 'Nota de compra', 'Otro'];

const fmtDate = d => d ? new Date(d).toLocaleString('es-MX') : '—';
const fmtCurrency = n => Number(n || 0).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });

// ── Shared: detalle de un movimiento ─────────────────────────────────
function DetalleMovimiento({ tipo, doc }) {
  if (!doc) return null;
  const detalles = tipo === 'entradas' ? doc.detalleEntradas
    : tipo === 'salidas' ? doc.detalleSalidas
    : doc.detalleTransferencias;

  return (
    <div>
      <div className="row g-2 mb-3 small text-secondary">
        {tipo === 'entradas' && <>
          <div className="col-6"><strong>Proveedor:</strong> {doc.proveedor?.razonSocial}</div>
          <div className="col-6"><strong>Comprobante:</strong> {doc.tipoComprobante} {doc.numeroComprobante}</div>
          <div className="col-6"><strong>Fecha:</strong> {fmtDate(doc.fechaEntrada)}</div>
          <div className="col-6"><strong>Total:</strong> {fmtCurrency(doc.total)}</div>
        </>}
        {tipo === 'salidas' && <>
          <div className="col-6"><strong>Tipo:</strong> {doc.tipoMovimiento}</div>
          <div className="col-6"><strong>Fecha:</strong> {fmtDate(doc.fechaSalida)}</div>
          <div className="col-6"><strong>Total:</strong> {fmtCurrency(doc.totalValorizado)}</div>
        </>}
        {tipo === 'transferencias' && <>
          <div className="col-6"><strong>Fecha:</strong> {fmtDate(doc.fechaTransferencia)}</div>
          <div className="col-12"><strong>Observaciones:</strong> {doc.observaciones || '—'}</div>
        </>}
        <div className="col-12"><strong>Registrado por:</strong> {doc.usuario?.nombre} {doc.usuario?.apellido}</div>
      </div>
      <div className="table-wrapper">
        <table className="table table-sm align-middle mb-0">
          <thead>
            <tr>
              <th>Producto</th>
              {tipo === 'entradas' && <><th>Cantidad</th><th>P. Unitario</th><th>Subtotal</th><th>Ubicación</th></>}
              {tipo === 'salidas' && <><th>Cantidad</th><th>P. Unitario</th><th>Subtotal</th><th>Ubicación</th></>}
              {tipo === 'transferencias' && <><th>Cantidad</th><th>Origen</th><th>Destino</th></>}
            </tr>
          </thead>
          <tbody>
            {(detalles || []).map((d, i) => (
              <tr key={i}>
                <td><code className="text-primary small">{d.producto?.sku}</code> {d.producto?.nombre}</td>
                {tipo !== 'transferencias' && <>
                  <td>{d.cantidad}</td>
                  <td>{fmtCurrency(d.precioUnitario)}</td>
                  <td className="fw-semibold">{fmtCurrency(d.cantidad * d.precioUnitario)}</td>
                  <td><span className="badge bg-secondary-subtle text-secondary">{d.ubicacion?.codigo}</span></td>
                </>}
                {tipo === 'transferencias' && <>
                  <td>{d.cantidad}</td>
                  <td><span className="badge bg-secondary-subtle text-secondary">{d.ubicacionOrigen?.codigo}</span></td>
                  <td><span className="badge bg-info-subtle text-info">{d.ubicacionDestino?.codigo}</span></td>
                </>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Main ─────────────────────────────────────────────────────────────
export default function Movimientos() {
  const [tab, setTab] = useState('entradas');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [detailDoc, setDetailDoc] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailModal, setDetailModal] = useState(false);

  const [createModal, setCreateModal] = useState(false);

  // Create state
  const [productos, setProductos] = useState([]);
  const [proveedores, setProveedores] = useState([]);
  const [ubicaciones, setUbicaciones] = useState([]);
  const [saving, setSaving] = useState(false);

  // Entrada form
  const [eForm, setEForm] = useState({ proveedorId: '', tipoComprobante: 'Factura', numeroComprobante: '', observaciones: '' });
  const [eDetalles, setEDetalles] = useState([{ productoId: '', ubicacionId: '', cantidad: 1, precioUnitario: '' }]);

  // Salida form
  const [sForm, setSForm] = useState({ tipoMovimiento: 'Venta', numeroComprobante: '', observaciones: '' });
  const [sDetalles, setSDetalles] = useState([{ productoId: '', ubicacionId: '', cantidad: 1 }]);

  // Transferencia form
  const [tForm, setTForm] = useState({ observaciones: '' });
  const [tDetalles, setTDetalles] = useState([{ productoId: '', ubicacionOrigenId: '', ubicacionDestinoId: '', cantidad: 1 }]);

  const API = { entradas: entradasAPI, salidas: salidasAPI, transferencias: transferenciasAPI };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await API[tab].list({ page, limit: 15 });
      setRows(res.data.data || []);
      setTotalPages(res.data.pagination?.totalPages || 1);
    } catch { setError('Error al cargar movimientos.'); }
    finally { setLoading(false); }
  }, [tab, page]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!createModal) return;
    productosAPI.list({ limit: 200, activo: true }).then(r => setProductos(r.data.data || [])).catch(() => {});
    proveedoresAPI.list({ limit: 200 }).then(r => setProveedores(r.data.data || [])).catch(() => {});
    ubicacionesAPI.list({ limit: 200 }).then(r => setUbicaciones(r.data.data || [])).catch(() => {});
  }, [createModal]);

  const openDetail = async (row) => {
    setDetailModal(true);
    setDetailDoc(null);
    setDetailLoading(true);
    try {
      const res = await API[tab].get(row.id);
      setDetailDoc(res.data.data);
    } finally { setDetailLoading(false); }
  };

  // ── Detalle rows ───────────────────────────────────────────────────
  const addDetalle = (set) => set(prev => [...prev, { productoId: '', ubicacionId: '', ubicacionOrigenId: '', ubicacionDestinoId: '', cantidad: 1, precioUnitario: '' }]);
  const removeDetalle = (set, i) => set(prev => prev.filter((_, idx) => idx !== i));
  const handleDetalle = (set, i, field, val) => set(prev => prev.map((d, idx) => idx === i ? { ...d, [field]: val } : d));

  // ── Submit handlers ────────────────────────────────────────────────
  const submitEntrada = async (e) => {
    e.preventDefault(); setSaving(true); setError('');
    try {
      await entradasAPI.create({ ...eForm, proveedorId: Number(eForm.proveedorId), detalles: eDetalles.map(d => ({ ...d, productoId: Number(d.productoId), ubicacionId: Number(d.ubicacionId), cantidad: Number(d.cantidad), precioUnitario: Number(d.precioUnitario) })) });
      setSuccess('Entrada registrada correctamente.'); setCreateModal(false); load();
    } catch (err) {
      setError(err.response?.data?.message || 'Error al registrar entrada.');
    } finally { setSaving(false); }
  };

  const submitSalida = async (e) => {
    e.preventDefault(); setSaving(true); setError('');
    try {
      await salidasAPI.create({ ...sForm, detalles: sDetalles.map(d => ({ ...d, productoId: Number(d.productoId), ubicacionId: Number(d.ubicacionId), cantidad: Number(d.cantidad) })) });
      setSuccess('Salida registrada correctamente.'); setCreateModal(false); load();
    } catch (err) {
      setError(err.response?.data?.message || 'Error al registrar salida.');
    } finally { setSaving(false); }
  };

  const submitTransferencia = async (e) => {
    e.preventDefault(); setSaving(true); setError('');
    try {
      await transferenciasAPI.create({ ...tForm, detalles: tDetalles.map(d => ({ ...d, productoId: Number(d.productoId), ubicacionOrigenId: Number(d.ubicacionOrigenId), ubicacionDestinoId: Number(d.ubicacionDestinoId), cantidad: Number(d.cantidad) })) });
      setSuccess('Transferencia registrada correctamente.'); setCreateModal(false); load();
    } catch (err) {
      setError(err.response?.data?.message || 'Error al registrar transferencia.');
    } finally { setSaving(false); }
  };

  // ── Columns per tab ────────────────────────────────────────────────
  const colEntradas = [
    { key: 'codigo', label: 'Folio', render: r => <code className="text-primary">{r.codigo}</code> },
    { key: 'fecha', label: 'Fecha', render: r => fmtDate(r.fechaEntrada) },
    { key: 'proveedor', label: 'Proveedor', render: r => r.proveedor?.razonSocial },
    { key: 'total', label: 'Total', render: r => fmtCurrency(r.total) },
    { key: 'acc', label: '', render: r => <button className="btn btn-sm btn-outline-secondary" onClick={() => openDetail(r)}><i className="bi bi-eye" /></button> }
  ];
  const colSalidas = [
    { key: 'codigo', label: 'Folio', render: r => <code className="text-danger">{r.codigo}</code> },
    { key: 'fecha', label: 'Fecha', render: r => fmtDate(r.fechaSalida) },
    { key: 'tipo', label: 'Tipo', render: r => r.tipoMovimiento },
    { key: 'total', label: 'Valorizado', render: r => fmtCurrency(r.totalValorizado) },
    { key: 'acc', label: '', render: r => <button className="btn btn-sm btn-outline-secondary" onClick={() => openDetail(r)}><i className="bi bi-eye" /></button> }
  ];
  const colTransferencias = [
    { key: 'codigo', label: 'Folio', render: r => <code className="text-info">{r.codigo}</code> },
    { key: 'fecha', label: 'Fecha', render: r => fmtDate(r.fechaTransferencia) },
    { key: 'usuario', label: 'Registrado por', render: r => `${r.usuario?.nombre} ${r.usuario?.apellido}` },
    { key: 'obs', label: 'Observaciones', render: r => r.observaciones || '—' },
    { key: 'acc', label: '', render: r => <button className="btn btn-sm btn-outline-secondary" onClick={() => openDetail(r)}><i className="bi bi-eye" /></button> }
  ];
  const cols = { entradas: colEntradas, salidas: colSalidas, transferencias: colTransferencias };
  const labels = { entradas: 'Nueva entrada', salidas: 'Nueva salida', transferencias: 'Nueva transferencia' };

  return (
    <div className="page-content">
      <PageHeader
        title="Movimientos"
        subtitle="Entradas, salidas y transferencias de inventario"
        actions={
          <button className="btn btn-primary" onClick={() => { setError(''); setCreateModal(true); }}>
            <i className="bi bi-plus-lg me-1" />{labels[tab]}
          </button>
        }
      />
      <AlertMsg type="danger" msg={error} onClose={() => setError('')} />
      <AlertMsg type="success" msg={success} onClose={() => setSuccess('')} />

      <ul className="nav nav-tabs mb-3">
        {['entradas','salidas','transferencias'].map(t => (
          <li key={t} className="nav-item">
            <button className={`nav-link ${tab === t ? 'active' : ''}`} onClick={() => { setTab(t); setPage(1); }}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          </li>
        ))}
      </ul>

      <div className="card-panel">
        <Table columns={cols[tab]} rows={rows} loading={loading} keyFn={r => r.id} />
        <Pagination page={page} totalPages={totalPages} onChange={setPage} />
      </div>

      {/* Detail modal */}
      <Modal show={detailModal} title={`Detalle del movimiento`} onClose={() => setDetailModal(false)} size="xl">
        {detailLoading ? <Spinner size="sm" /> : <DetalleMovimiento tipo={tab} doc={detailDoc} />}
      </Modal>

      {/* Create modal */}
      <Modal show={createModal} title={labels[tab]} onClose={() => setCreateModal(false)} size="xl">
        <AlertMsg type="danger" msg={error} onClose={() => setError('')} />

        {/* ENTRADA */}
        {tab === 'entradas' && (
          <form onSubmit={submitEntrada}>
            <div className="row g-3 mb-3">
              <div className="col-md-4">
                <label className="form-label">Proveedor *</label>
                <select className="form-select" value={eForm.proveedorId} onChange={e => setEForm(f => ({ ...f, proveedorId: e.target.value }))} required>
                  <option value="">Seleccionar…</option>
                  {proveedores.map(p => <option key={p.id} value={p.id}>{p.razonSocial}</option>)}
                </select>
              </div>
              <div className="col-md-4">
                <label className="form-label">Tipo de comprobante *</label>
                <select className="form-select" value={eForm.tipoComprobante} onChange={e => setEForm(f => ({ ...f, tipoComprobante: e.target.value }))}>
                  {TIPOS_COMPROBANTE.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div className="col-md-4">
                <label className="form-label">Número de comprobante *</label>
                <input className="form-control" value={eForm.numeroComprobante} onChange={e => setEForm(f => ({ ...f, numeroComprobante: e.target.value }))} required />
              </div>
              <div className="col-12">
                <label className="form-label">Observaciones</label>
                <textarea className="form-control" rows={1} value={eForm.observaciones} onChange={e => setEForm(f => ({ ...f, observaciones: e.target.value }))} />
              </div>
            </div>
            <DetalleForm label="Producto" rows={eDetalles} onChange={(i,f,v) => handleDetalle(setEDetalles, i, f, v)} onAdd={() => addDetalle(setEDetalles)} onRemove={i => removeDetalle(setEDetalles, i)} productos={productos} ubicaciones={ubicaciones} tipo="entrada" />
            <div className="d-flex justify-content-end gap-2 mt-3">
              <button type="button" className="btn btn-outline-secondary" onClick={() => setCreateModal(false)}>Cancelar</button>
              <button type="submit" className="btn btn-success" disabled={saving}>{saving && <span className="spinner-border spinner-border-sm me-1" />}Registrar entrada</button>
            </div>
          </form>
        )}

        {/* SALIDA */}
        {tab === 'salidas' && (
          <form onSubmit={submitSalida}>
            <div className="row g-3 mb-3">
              <div className="col-md-4">
                <label className="form-label">Tipo de movimiento *</label>
                <select className="form-select" value={sForm.tipoMovimiento} onChange={e => setSForm(f => ({ ...f, tipoMovimiento: e.target.value }))}>
                  {TIPOS_SALIDA.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div className="col-md-4">
                <label className="form-label">Número de comprobante</label>
                <input className="form-control" value={sForm.numeroComprobante} onChange={e => setSForm(f => ({ ...f, numeroComprobante: e.target.value }))} />
              </div>
              <div className="col-12">
                <label className="form-label">Observaciones</label>
                <textarea className="form-control" rows={1} value={sForm.observaciones} onChange={e => setSForm(f => ({ ...f, observaciones: e.target.value }))} />
              </div>
            </div>
            <DetalleForm label="Producto" rows={sDetalles} onChange={(i,f,v) => handleDetalle(setSDetalles, i, f, v)} onAdd={() => addDetalle(setSDetalles)} onRemove={i => removeDetalle(setSDetalles, i)} productos={productos} ubicaciones={ubicaciones} tipo="salida" />
            <div className="d-flex justify-content-end gap-2 mt-3">
              <button type="button" className="btn btn-outline-secondary" onClick={() => setCreateModal(false)}>Cancelar</button>
              <button type="submit" className="btn btn-danger" disabled={saving}>{saving && <span className="spinner-border spinner-border-sm me-1" />}Registrar salida</button>
            </div>
          </form>
        )}

        {/* TRANSFERENCIA */}
        {tab === 'transferencias' && (
          <form onSubmit={submitTransferencia}>
            <div className="mb-3">
              <label className="form-label">Observaciones</label>
              <textarea className="form-control" rows={1} value={tForm.observaciones} onChange={e => setTForm(f => ({ ...f, observaciones: e.target.value }))} />
            </div>
            <DetalleForm label="Producto" rows={tDetalles} onChange={(i,f,v) => handleDetalle(setTDetalles, i, f, v)} onAdd={() => addDetalle(setTDetalles)} onRemove={i => removeDetalle(setTDetalles, i)} productos={productos} ubicaciones={ubicaciones} tipo="transferencia" />
            <div className="d-flex justify-content-end gap-2 mt-3">
              <button type="button" className="btn btn-outline-secondary" onClick={() => setCreateModal(false)}>Cancelar</button>
              <button type="submit" className="btn btn-info text-white" disabled={saving}>{saving && <span className="spinner-border spinner-border-sm me-1" />}Registrar transferencia</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

// ── Detalle Form Rows ────────────────────────────────────────────────
function DetalleForm({ rows, onChange, onAdd, onRemove, productos, ubicaciones, tipo }) {
  return (
    <div className="detalle-form">
      <div className="d-flex justify-content-between align-items-center mb-2">
        <strong className="small text-secondary">LÍNEAS DE DETALLE</strong>
        <button type="button" className="btn btn-sm btn-outline-primary" onClick={onAdd}><i className="bi bi-plus" /> Agregar línea</button>
      </div>
      {rows.map((row, i) => (
        <div key={i} className="detalle-row">
          <select className="form-select form-select-sm" value={row.productoId} onChange={e => onChange(i, 'productoId', e.target.value)} required>
            <option value="">Producto…</option>
            {productos.map(p => <option key={p.id} value={p.id}>{p.sku} — {p.nombre}</option>)}
          </select>
          {tipo !== 'transferencia' && (
            <select className="form-select form-select-sm" value={row.ubicacionId} onChange={e => onChange(i, 'ubicacionId', e.target.value)} required>
              <option value="">Ubicación…</option>
              {ubicaciones.map(u => <option key={u.id} value={u.id}>{u.codigo} ({u.almacen?.nombre})</option>)}
            </select>
          )}
          {tipo === 'transferencia' && <>
            <select className="form-select form-select-sm" value={row.ubicacionOrigenId} onChange={e => onChange(i, 'ubicacionOrigenId', e.target.value)} required>
              <option value="">Origen…</option>
              {ubicaciones.map(u => <option key={u.id} value={u.id}>{u.codigo} ({u.almacen?.nombre})</option>)}
            </select>
            <select className="form-select form-select-sm" value={row.ubicacionDestinoId} onChange={e => onChange(i, 'ubicacionDestinoId', e.target.value)} required>
              <option value="">Destino…</option>
              {ubicaciones.map(u => <option key={u.id} value={u.id}>{u.codigo} ({u.almacen?.nombre})</option>)}
            </select>
          </>}
          <input type="number" min="1" className="form-control form-control-sm" style={{ maxWidth: 90 }} placeholder="Cant." value={row.cantidad} onChange={e => onChange(i, 'cantidad', e.target.value)} required />
          {tipo === 'entrada' && (
            <input type="number" min="0" step="0.01" className="form-control form-control-sm" style={{ maxWidth: 110 }} placeholder="Precio" value={row.precioUnitario} onChange={e => onChange(i, 'precioUnitario', e.target.value)} required />
          )}
          {rows.length > 1 && <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => onRemove(i)}><i className="bi bi-trash" /></button>}
        </div>
      ))}
    </div>
  );
}
