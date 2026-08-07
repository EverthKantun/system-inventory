import { useState, useEffect, useCallback } from 'react';
import {
  categoriasAPI, proveedoresAPI, almacenesAPI,
  ubicacionesAPI, usuariosAPI, rolesAPI
} from '../../api/services';
import { PageHeader, AlertMsg, Pagination, Modal, Table, StatusBadge } from '../../components/shared';

const useList = (api) => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = useCallback(async (p = page) => {
    setLoading(true);
    try {
      const res = await api.list({ page: p, limit: 10 });
      setRows(res.data.data || []);
      setTotalPages(res.data.pagination?.totalPages || 1);
    } catch { setError('Error al cargar datos.'); }
    finally { setLoading(false); }
  }, [page]);

  return { rows, loading, page, totalPages, setPage, error, setError, success, setSuccess, load };
};

// ── CATEGORÍAS ────────────────────────────────────────────────────────
function Categorias() {
  const s = useList(categoriasAPI);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ nombre: '', descripcion: '' });
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => { s.load(); }, [s.page]);

  const open = (row = null) => {
    setEditing(row);
    setForm(row ? { nombre: row.nombre, descripcion: row.descripcion || '' } : { nombre: '', descripcion: '' });
    s.setError('');
    setModal(true);
  };

  const save = async (e) => {
    e.preventDefault(); setSaving(true); s.setError('');
    try {
      editing ? await categoriasAPI.update(editing.id, form) : await categoriasAPI.create(form);
      s.setSuccess(editing ? 'Categoría actualizada.' : 'Categoría creada.');
      setModal(false); s.load();
    } catch (err) { s.setError(err.response?.data?.message || 'Error al guardar.'); }
    finally { setSaving(false); }
  };

  const del = async (row) => {
    if (!confirm(`¿Eliminar categoría "${row.nombre}"?`)) return;
    try { await categoriasAPI.delete(row.id); s.setSuccess('Categoría eliminada.'); s.load(); }
    catch (err) { s.setError(err.response?.data?.message || 'No se puede eliminar (tiene productos asociados).'); }
  };

  const cols = [
    { key: 'nombre', label: 'Nombre', render: r => <div className="fw-semibold">{r.nombre}</div> },
    { key: 'descripcion', label: 'Descripción', render: r => r.descripcion || '—' },
    { key: 'acc', label: '', style: { width: 100 }, render: r => (
      <div className="d-flex gap-1">
        <button className="btn btn-sm btn-outline-primary" onClick={() => open(r)}><i className="bi bi-pencil" /></button>
        <button className="btn btn-sm btn-outline-danger" onClick={() => del(r)}><i className="bi bi-trash" /></button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h4 className="mb-0">Categorías</h4>
        <button className="btn btn-primary btn-sm" onClick={() => open()}><i className="bi bi-plus-lg me-1" />Nueva</button>
      </div>
      <AlertMsg type="danger" msg={s.error} onClose={() => s.setError('')} />
      <AlertMsg type="success" msg={s.success} onClose={() => s.setSuccess('')} />
      <div className="card-panel">
        <Table columns={cols} rows={s.rows} loading={s.loading} keyFn={r => r.id} />
        <Pagination page={s.page} totalPages={s.totalPages} onChange={s.setPage} />
      </div>
      <Modal show={modal} title={editing ? 'Editar categoría' : 'Nueva categoría'} onClose={() => setModal(false)}>
        <AlertMsg type="danger" msg={s.error} onClose={() => s.setError('')} />
        <form onSubmit={save}>
          <div className="mb-3">
            <label className="form-label">Nombre *</label>
            <input className="form-control" value={form.nombre} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} required />
          </div>
          <div className="mb-3">
            <label className="form-label">Descripción</label>
            <textarea className="form-control" rows={2} value={form.descripcion} onChange={e => setForm(f => ({ ...f, descripcion: e.target.value }))} />
          </div>
          <div className="d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-outline-secondary" onClick={() => setModal(false)}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving && <span className="spinner-border spinner-border-sm me-1" />}Guardar</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ── PROVEEDORES ───────────────────────────────────────────────────────
function Proveedores() {
  const s = useList(proveedoresAPI);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ razonSocial: '', rfc: '', contacto: '', telefono: '', email: '', direccion: '' });
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  useEffect(() => { s.load(); }, [s.page]);

  const open = (row = null) => {
    setEditing(row);
    setForm(row ? { razonSocial: row.razonSocial, rfc: row.rfc || '', contacto: row.contacto || '', telefono: row.telefono || '', email: row.email || '', direccion: row.direccion || '' } : { razonSocial: '', rfc: '', contacto: '', telefono: '', email: '', direccion: '' });
    s.setError(''); setModal(true);
  };

  const save = async (e) => {
    e.preventDefault(); setSaving(true); s.setError('');
    try {
      editing ? await proveedoresAPI.update(editing.id, form) : await proveedoresAPI.create(form);
      s.setSuccess(editing ? 'Proveedor actualizado.' : 'Proveedor creado.');
      setModal(false); s.load();
    } catch (err) { s.setError(err.response?.data?.message || 'Error al guardar.'); }
    finally { setSaving(false); }
  };

  const cols = [
    { key: 'razonSocial', label: 'Razón social', render: r => <div className="fw-semibold">{r.razonSocial}</div> },
    { key: 'rfc', label: 'RFC', render: r => r.rfc || '—' },
    { key: 'contacto', label: 'Contacto', render: r => r.contacto || '—' },
    { key: 'telefono', label: 'Teléfono', render: r => r.telefono || '—' },
    { key: 'activo', label: 'Estado', render: r => <StatusBadge active={r.activo} /> },
    { key: 'acc', label: '', style: { width: 60 }, render: r => <button className="btn btn-sm btn-outline-primary" onClick={() => open(r)}><i className="bi bi-pencil" /></button> }
  ];

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h4 className="mb-0">Proveedores</h4>
        <button className="btn btn-primary btn-sm" onClick={() => open()}><i className="bi bi-plus-lg me-1" />Nuevo</button>
      </div>
      <AlertMsg type="danger" msg={s.error} onClose={() => s.setError('')} />
      <AlertMsg type="success" msg={s.success} onClose={() => s.setSuccess('')} />
      <div className="card-panel">
        <Table columns={cols} rows={s.rows} loading={s.loading} keyFn={r => r.id} />
        <Pagination page={s.page} totalPages={s.totalPages} onChange={s.setPage} />
      </div>
      <Modal show={modal} title={editing ? 'Editar proveedor' : 'Nuevo proveedor'} onClose={() => setModal(false)} size="lg">
        <AlertMsg type="danger" msg={s.error} onClose={() => s.setError('')} />
        <form onSubmit={save}>
          <div className="row g-3">
            <div className="col-12"><label className="form-label">Razón social *</label><input name="razonSocial" className="form-control" value={form.razonSocial} onChange={handle} required /></div>
            <div className="col-md-4"><label className="form-label">RFC</label><input name="rfc" className="form-control" value={form.rfc} onChange={handle} /></div>
            <div className="col-md-4"><label className="form-label">Contacto</label><input name="contacto" className="form-control" value={form.contacto} onChange={handle} /></div>
            <div className="col-md-4"><label className="form-label">Teléfono</label><input name="telefono" className="form-control" value={form.telefono} onChange={handle} /></div>
            <div className="col-md-6"><label className="form-label">Email</label><input name="email" type="email" className="form-control" value={form.email} onChange={handle} /></div>
            <div className="col-md-6"><label className="form-label">Dirección</label><input name="direccion" className="form-control" value={form.direccion} onChange={handle} /></div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-3">
            <button type="button" className="btn btn-outline-secondary" onClick={() => setModal(false)}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving && <span className="spinner-border spinner-border-sm me-1" />}Guardar</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ── ALMACENES + UBICACIONES ───────────────────────────────────────────
function Almacenes() {
  const s = useList(almacenesAPI);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ nombre: '', direccion: '' });
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [selectedAlmacen, setSelectedAlmacen] = useState(null);
  const [ubicaciones, setUbicaciones] = useState([]);
  const [ubModal, setUbModal] = useState(false);
  const [ubForm, setUbForm] = useState({ codigo: '', descripcion: '' });
  const [ubEditing, setUbEditing] = useState(null);
  const [ubSaving, setUbSaving] = useState(false);

  useEffect(() => { s.load(); }, [s.page]);

  const loadUbicaciones = async (almacen) => {
    setSelectedAlmacen(almacen);
    const res = await ubicacionesAPI.list({ almacenId: almacen.id, limit: 100 });
    setUbicaciones(res.data.data || []);
  };

  const save = async (e) => {
    e.preventDefault(); setSaving(true); s.setError('');
    try {
      editing ? await almacenesAPI.update(editing.id, form) : await almacenesAPI.create(form);
      s.setSuccess(editing ? 'Almacén actualizado.' : 'Almacén creado.');
      setModal(false); s.load();
    } catch (err) { s.setError(err.response?.data?.message || 'Error al guardar.'); }
    finally { setSaving(false); }
  };

  const saveUb = async (e) => {
    e.preventDefault(); setUbSaving(true);
    try {
      const payload = { ...ubForm, almacenId: selectedAlmacen.id };
      ubEditing ? await ubicacionesAPI.update(ubEditing.id, payload) : await ubicacionesAPI.create(payload);
      setUbModal(false); loadUbicaciones(selectedAlmacen);
    } catch (err) { s.setError(err.response?.data?.message || 'Error al guardar ubicación.'); }
    finally { setUbSaving(false); }
  };

  const cols = [
    { key: 'nombre', label: 'Nombre', render: r => <div className="fw-semibold">{r.nombre}</div> },
    { key: 'direccion', label: 'Dirección', render: r => r.direccion || '—' },
    { key: 'activo', label: 'Estado', render: r => <StatusBadge active={r.activo} /> },
    { key: 'acc', label: '', style: { width: 130 }, render: r => (
      <div className="d-flex gap-1">
        <button className="btn btn-sm btn-outline-info" onClick={() => loadUbicaciones(r)} title="Ubicaciones"><i className="bi bi-geo" /></button>
        <button className="btn btn-sm btn-outline-primary" onClick={() => { setEditing(r); setForm({ nombre: r.nombre, direccion: r.direccion || '' }); s.setError(''); setModal(true); }}><i className="bi bi-pencil" /></button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h4 className="mb-0">Almacenes</h4>
        <button className="btn btn-primary btn-sm" onClick={() => { setEditing(null); setForm({ nombre: '', direccion: '' }); s.setError(''); setModal(true); }}><i className="bi bi-plus-lg me-1" />Nuevo</button>
      </div>
      <AlertMsg type="danger" msg={s.error} onClose={() => s.setError('')} />
      <AlertMsg type="success" msg={s.success} onClose={() => s.setSuccess('')} />
      <div className="card-panel">
        <Table columns={cols} rows={s.rows} loading={s.loading} keyFn={r => r.id} />
        <Pagination page={s.page} totalPages={s.totalPages} onChange={s.setPage} />
      </div>

      {/* Ubicaciones panel */}
      {selectedAlmacen && (
        <div className="card-panel mt-3">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="mb-0">Ubicaciones — {selectedAlmacen.nombre}</h5>
            <button className="btn btn-sm btn-outline-primary" onClick={() => { setUbEditing(null); setUbForm({ codigo: '', descripcion: '' }); setUbModal(true); }}><i className="bi bi-plus-lg me-1" />Nueva ubicación</button>
          </div>
          {ubicaciones.length === 0
            ? <p className="text-secondary text-center py-3">Sin ubicaciones registradas.</p>
            : <div className="row g-2">
                {ubicaciones.map(u => (
                  <div key={u.id} className="col-md-4 col-lg-3">
                    <div className="d-flex align-items-center justify-content-between p-2 border rounded">
                      <div>
                        <div className="fw-semibold small">{u.codigo}</div>
                        {u.descripcion && <div className="text-secondary" style={{ fontSize: '0.75rem' }}>{u.descripcion}</div>}
                      </div>
                      <button className="btn btn-sm btn-outline-primary" onClick={() => { setUbEditing(u); setUbForm({ codigo: u.codigo, descripcion: u.descripcion || '' }); setUbModal(true); }}><i className="bi bi-pencil" /></button>
                    </div>
                  </div>
                ))}
              </div>
          }
        </div>
      )}

      <Modal show={modal} title={editing ? 'Editar almacén' : 'Nuevo almacén'} onClose={() => setModal(false)}>
        <form onSubmit={save}>
          <div className="mb-3"><label className="form-label">Nombre *</label><input className="form-control" value={form.nombre} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} required /></div>
          <div className="mb-3"><label className="form-label">Dirección</label><input className="form-control" value={form.direccion} onChange={e => setForm(f => ({ ...f, direccion: e.target.value }))} /></div>
          <div className="d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-outline-secondary" onClick={() => setModal(false)}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving && <span className="spinner-border spinner-border-sm me-1" />}Guardar</button>
          </div>
        </form>
      </Modal>

      <Modal show={ubModal} title={ubEditing ? 'Editar ubicación' : 'Nueva ubicación'} onClose={() => setUbModal(false)}>
        <form onSubmit={saveUb}>
          <div className="mb-3"><label className="form-label">Código *</label><input className="form-control" value={ubForm.codigo} onChange={e => setUbForm(f => ({ ...f, codigo: e.target.value }))} required /></div>
          <div className="mb-3"><label className="form-label">Descripción</label><input className="form-control" value={ubForm.descripcion} onChange={e => setUbForm(f => ({ ...f, descripcion: e.target.value }))} /></div>
          <div className="d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-outline-secondary" onClick={() => setUbModal(false)}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={ubSaving}>{ubSaving && <span className="spinner-border spinner-border-sm me-1" />}Guardar</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ── USUARIOS ──────────────────────────────────────────────────────────
function Usuarios() {
  const s = useList(usuariosAPI);
  const [roles, setRoles] = useState([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ nombre: '', apellido: '', email: '', password: '', rolId: '' });
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  useEffect(() => { s.load(); }, [s.page]);
  useEffect(() => { rolesAPI.list().then(r => setRoles(r.data.data || [])).catch(() => {}); }, []);

  const open = (row = null) => {
    setEditing(row);
    setForm(row ? { nombre: row.nombre, apellido: row.apellido, email: row.email, password: '', rolId: row.rolId } : { nombre: '', apellido: '', email: '', password: '', rolId: '' });
    s.setError(''); setModal(true);
  };

  const save = async (e) => {
    e.preventDefault(); setSaving(true); s.setError('');
    try {
      const payload = { ...form, rolId: Number(form.rolId) };
      if (!payload.password) delete payload.password;
      editing ? await usuariosAPI.update(editing.id, payload) : await usuariosAPI.create(payload);
      s.setSuccess(editing ? 'Usuario actualizado.' : 'Usuario creado.');
      setModal(false); s.load();
    } catch (err) { s.setError(err.response?.data?.message || 'Error al guardar.'); }
    finally { setSaving(false); }
  };

  const deactivate = async (row) => {
    if (!confirm(`¿Desactivar al usuario "${row.nombre}"?`)) return;
    try { await usuariosAPI.deactivate(row.id); s.setSuccess('Usuario desactivado.'); s.load(); }
    catch { s.setError('No se pudo desactivar el usuario.'); }
  };

  const cols = [
    { key: 'nombre', label: 'Nombre', render: r => <div className="fw-semibold">{r.nombre} {r.apellido}</div> },
    { key: 'email', label: 'Email', render: r => <span className="text-secondary">{r.email}</span> },
    { key: 'rol', label: 'Rol', render: r => <span className="badge bg-primary-subtle text-primary rounded-pill">{r.rol?.nombre}</span> },
    { key: 'activo', label: 'Estado', render: r => <StatusBadge active={r.activo} /> },
    { key: 'acc', label: '', style: { width: 100 }, render: r => (
      <div className="d-flex gap-1">
        <button className="btn btn-sm btn-outline-primary" onClick={() => open(r)}><i className="bi bi-pencil" /></button>
        {r.activo && <button className="btn btn-sm btn-outline-danger" onClick={() => deactivate(r)}><i className="bi bi-slash-circle" /></button>}
      </div>
    )}
  ];

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h4 className="mb-0">Usuarios</h4>
        <button className="btn btn-primary btn-sm" onClick={() => open()}><i className="bi bi-plus-lg me-1" />Nuevo</button>
      </div>
      <AlertMsg type="danger" msg={s.error} onClose={() => s.setError('')} />
      <AlertMsg type="success" msg={s.success} onClose={() => s.setSuccess('')} />
      <div className="card-panel">
        <Table columns={cols} rows={s.rows} loading={s.loading} keyFn={r => r.id} />
        <Pagination page={s.page} totalPages={s.totalPages} onChange={s.setPage} />
      </div>
      <Modal show={modal} title={editing ? 'Editar usuario' : 'Nuevo usuario'} onClose={() => setModal(false)}>
        <AlertMsg type="danger" msg={s.error} onClose={() => s.setError('')} />
        <form onSubmit={save}>
          <div className="row g-3">
            <div className="col-6"><label className="form-label">Nombre *</label><input name="nombre" className="form-control" value={form.nombre} onChange={handle} required /></div>
            <div className="col-6"><label className="form-label">Apellido *</label><input name="apellido" className="form-control" value={form.apellido} onChange={handle} required /></div>
            <div className="col-12"><label className="form-label">Email *</label><input name="email" type="email" className="form-control" value={form.email} onChange={handle} required /></div>
            <div className="col-12"><label className="form-label">{editing ? 'Nueva contraseña (dejar vacío para no cambiar)' : 'Contraseña *'}</label><input name="password" type="password" className="form-control" value={form.password} onChange={handle} required={!editing} /></div>
            <div className="col-12"><label className="form-label">Rol *</label>
              <select name="rolId" className="form-select" value={form.rolId} onChange={handle} required>
                <option value="">Seleccionar…</option>
                {roles.map(r => <option key={r.id} value={r.id}>{r.nombre}</option>)}
              </select>
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-3">
            <button type="button" className="btn btn-outline-secondary" onClick={() => setModal(false)}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving && <span className="spinner-border spinner-border-sm me-1" />}Guardar</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ── Main ─────────────────────────────────────────────────────────────
const TABS = [
  { key: 'categorias', label: 'Categorías', Component: Categorias },
  { key: 'proveedores', label: 'Proveedores', Component: Proveedores },
  { key: 'almacenes', label: 'Almacenes', Component: Almacenes },
  { key: 'usuarios', label: 'Usuarios', Component: Usuarios },
];

export default function Configuracion() {
  const [tab, setTab] = useState('categorias');
  const { Component } = TABS.find(t => t.key === tab);

  return (
    <div className="page-content">
      <PageHeader title="Configuración" subtitle="Catálogos maestros y administración de usuarios" />
      <ul className="nav nav-tabs mb-4">
        {TABS.map(t => (
          <li key={t.key} className="nav-item">
            <button className={`nav-link ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>{t.label}</button>
          </li>
        ))}
      </ul>
      <Component />
    </div>
  );
}
