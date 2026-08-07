import { createContext, useContext, useState, useCallback } from 'react';
import { authAPI } from '../api/services';

const AuthContext = createContext(null);

const loadStored = () => {
  try {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || 'null');
    return { token, user };
  } catch {
    return { token: null, user: null };
  }
};

export function AuthProvider({ children }) {
  const stored = loadStored();
  const [token, setToken] = useState(stored.token);
  const [user, setUser] = useState(stored.user);

  const login = useCallback(async (email, password) => {
    const res = await authAPI.login({ email, password });
    const { token: tk, user: u } = res.data;
    localStorage.setItem('token', tk);
    localStorage.setItem('user', JSON.stringify(u));
    setToken(tk);
    setUser(u);
    return u?.rol?.nombre || null;
  }, []);

  const logout = useCallback(async () => {
    try { await authAPI.logout(); } catch { /* silent */ }
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  }, []);

  const rol = user?.rol?.nombre || null;
  const isAdmin = rol === 'Administrador';
  const isManager = rol === 'Gerente' || isAdmin;
  const isAuthenticated = !!token;

  return (
    <AuthContext.Provider value={{ user, token, isAuthenticated, rol, isAdmin, isManager, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
