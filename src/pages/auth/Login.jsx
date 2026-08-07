import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';


export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handle = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const rolName = await login(form.email, form.password);
      navigate(rolName === 'Almacenista' ? '/inventario' : '/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Error al iniciar sesión.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-shell">
      <div className="login-card">
        <div className="login-brand">
          <i className="bi bi-boxes" />
          <span>Control de Inventarios</span>
        </div>
        <h2 className="login-title">Iniciar sesión</h2>
        <p className="login-sub">Ingresa tus credenciales para continuar.</p>

        {error && <div className="alert alert-danger py-2 small">{error}</div>}

        <form onSubmit={submit} noValidate>
          <div className="mb-3">
            <label className="form-label">Correo electrónico</label>
            <input
              name="email" type="email" className="form-control"
              value={form.email} onChange={handle} required autoFocus
              placeholder="usuario@empresa.com"
            />
          </div>
          <div className="mb-4">
            <label className="form-label">Contraseña</label>
            <input
              name="password" type="password" className="form-control"
              value={form.password} onChange={handle} required
              placeholder="••••••••"
            />
          </div>
          <button className="btn btn-primary w-100" disabled={loading}>
            {loading ? <span className="spinner-border spinner-border-sm me-2" /> : null}
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  );
}
