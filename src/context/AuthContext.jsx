import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, { setUnauthorizedHandler } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => !!localStorage.getItem('token'));

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => setUnauthorizedHandler(logout), [logout]);

  // Restore the session on page load.
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    api
      .get('/auth/me')
      .then(({ data }) => !cancelled && setUser(data.user))
      .catch(() => !cancelled && logout())
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [token, logout]);

  const startSession = ({ token: newToken, user: newUser }) => {
    localStorage.setItem('token', newToken);
    setUser(newUser);
    setToken(newToken);
  };

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    startSession(data);
  };

  const register = async (form) => {
    const { data } = await api.post('/auth/register', form);
    startSession(data);
  };

  const value = useMemo(
    () => ({ token, user, setUser, loading, login, register, logout }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [token, user, loading, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
