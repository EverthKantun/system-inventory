import { useState, useEffect, useCallback } from 'react';
import { productosAPI, categoriasAPI } from '../../api/services';
import { useAuth } from '../../context/AuthContext';
import {
  PageHeader, Spinner, EmptyState, AlertMsg,
  StatusBadge, Pagination, Modal, Table
} from '../../components/shared';

const EMPTY = { sku: '', codigoBarras: '', nombre: '', descripcion: '', categoriaId: '', precioCompra: '', precioVenta: '', stockMinimo: 0 };

export default function Productos() {
  const { isAdmin } = useAuth();
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [soloActivos, setSoloActivos] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 10 };
      if (search) params.nombre = search;
      if (soloActivos) params.activo = true;
      const res = await productosAPI.list(params);
      setProductos(res.data.data || []);
      setTotalPages(res.data.pagination?.totalPages || 1);
    } catch {
      setError('Error al cargar productos.');
    } finally {
      setLoading(false);
    }
  }, [page, search, soloActivos]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    categoriasAPI.list({ limit: 200 }).then(r => setCategorias(r.data.data || [])).catch(() => {});
  }, []);

  const openCreate = () => { setForm(EMPTY); setEditing(null); setModal(true); setError(''); };
  const openEdit = (p) => {
    setForm({
      sku: p.sku, codigoBarras: p.codigoBarras || '', nombre: p.nombre,
      descripcion: p.descripcion || '', categoriaId: p.categoriaId,
      precioCompra: p.precioCompra, precioVenta: p.precioVenta, stockMinimo: p.stockMinimo
    });
    setEditing(p);
    setModal(true);
    setError('');
  };

  const handle = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...form,
        precioCompra: Number(form.precioCompra),
        precioVenta: Number(form.precioVenta),
        stockMinimo: Number(form.stockMinimo),
        categoriaId: Number(form.categoriaId),
      };
      if (editing) {
        await productosAPI.update(editing.id, payload);
        setSuccess('Producto actualizado correctamente.');
      } else {
        await productosAPI.create(payload);
        setSuccess('Producto creado correctamente.');
      }
      setModal(false);
      load();
    } catch (err) {
      const msgs = err.response?.data?.errors?.map(e => e.message).join(', ');
      setError(msgs || err.response?.data?.message || 'Error al guardar.');
    } finally {
      setSaving(false);
    }
  };

  const deactivate = async (p) => {
    if (!confirm(`¿Desactivar "${p.nombre}"?`)) return;
    try {
      await productosAPI.deactivate(p.id);
      setSuccess('Producto desactivado.');
      load();
    } catch {
      setError('No se pudo desactivar el producto.');
    }
  };

  const columns = [
    { key: 'sku', label: 'SKU', render: r => <code className="text-primary">{r.sku}</code> },
    { key: 'nombre', label: 'Producto', render: r => <><div className="fw-semibold">{r.nombre}</div><div className="text-secondary small">{r.categoria?.nombre}</div></> },
    { key: 'precioCompra', label: 'Costo', render: r => `$${Number(r.precioCompra).toLocaleString('es-MX', { minimumFractionDigits: 2 })}` },
    { key: 'precioVenta', label: 'Venta', render: r => `$${Number(r.precioVenta).toLocaleString('es-MX', { minimumFractionDigits: 2 })}` },
    { key: 'stockMinimo', label: 'Stock mín.' },
    { key: 'activo', label: 'Estado', render: r => <StatusBadge active={r.activo} /> },
    {
      key: 'acciones', label: '', style: { width: 100 },
      render: r => isAdmin ? (
        <div className="d-flex gap-1">
          <button className="btn btn-sm btn-outline-primary" onClick={() => openEdit(r)} title="Editar"><i className="bi bi-pencil" /></button>
          {r.activo && <button className="btn btn-sm btn-outline-danger" onClick={() => deactivate(r)} title="Desactivar"><i className="bi bi-slash-circle" /></button>}
        </div>
      ) : null
    },
  ];

  return (
    <div className="page-content">
      <PageHeader
        title="Productos"
        subtitle="Catálogo de artículos del sistema"
        actions={isAdmin && <button className="btn btn-primary" onClick={openCreate}><i className="bi bi-plus-lg me-1" />Nuevo producto</button>}
      />

      <AlertMsg type="danger" msg={error} onClose={() => setError('')} />
      <AlertMsg type="success" msg={success} onClose={() => setSuccess('')} />

      {/* Filtros */}
      <div className="filter-bar mb-3">
        <input
          className="form-control form-control-sm"
          placeholder="Buscar por nombre…"
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
          style={{ maxWidth: 280 }}
        />
        <div className="form-check form-switch ms-3 mb-0">
          <input className="form-check-input" type="checkbox" id="soloActivos"
            checked={soloActivos} onChange={e => { setSoloActivos(e.target.checked); setPage(1); }} />
          <label className="form-check-label" htmlFor="soloActivos">Solo activos</label>
        </div>
      </div>

      <div className="card-panel">
        <Table columns={columns} rows={productos} loading={loading} keyFn={r => r.id} />
        <Pagination page={page} totalPages={totalPages} onChange={setPage} />
      </div>

      {/* Modal crear/editar */}
      <Modal show={modal} title={editing ? 'Editar producto' : 'Nuevo producto'} onClose={() => setModal(false)} size="lg">
        <AlertMsg type="danger" msg={error} onClose={() => setError('')} />
        <form onSubmit={save}>
          <div className="row g-3">
            <div className="col-md-4">
              <label className="form-label">SKU *</label>
              <input name="sku" className="form-control" value={form.sku} onChange={handle} required />
            </div>
            <div className="col-md-4">
              <label className="form-label">Código de barras</label>
              <input name="codigoBarras" className="form-control" value={form.codigoBarras} onChange={handle} />
            </div>
            <div className="col-md-4">
              <label className="form-label">Categoría *</label>
              <select name="categoriaId" className="form-select" value={form.categoriaId} onChange={handle} required>
                <option value="">Seleccionar…</option>
                {categorias.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
            </div>
            <div className="col-12">
              <label className="form-label">Nombre *</label>
              <input name="nombre" className="form-control" value={form.nombre} onChange={handle} required />
            </div>
            <div className="col-12">
              <label className="form-label">Descripción</label>
              <textarea name="descripcion" className="form-control" rows={2} value={form.descripcion} onChange={handle} />
            </div>
            <div className="col-md-4">
              <label className="form-label">Precio compra *</label>
              <div className="input-group">
                <span className="input-group-text">$</span>
                <input name="precioCompra" type="number" step="0.01" min="0" className="form-control" value={form.precioCompra} onChange={handle} required />
              </div>
            </div>
            <div className="col-md-4">
              <label className="form-label">Precio venta *</label>
              <div className="input-group">
                <span className="input-group-text">$</span>
                <input name="precioVenta" type="number" step="0.01" min="0" className="form-control" value={form.precioVenta} onChange={handle} required />
              </div>
            </div>
            <div className="col-md-4">
              <label className="form-label">Stock mínimo</label>
              <input name="stockMinimo" type="number" min="0" className="form-control" value={form.stockMinimo} onChange={handle} />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4">
            <button type="button" className="btn btn-outline-secondary" onClick={() => setModal(false)}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving && <span className="spinner-border spinner-border-sm me-2" />}
              {editing ? 'Guardar cambios' : 'Crear producto'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
