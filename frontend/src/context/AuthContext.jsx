import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';

// Holds the logged-in user. The session itself is an httpOnly cookie the page cannot read.
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    try {
      const { user: me } = await api.get('/auth/me');
      setUser(me);
      return me;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const logout = useCallback(async (reason) => {
    try {
      await api.post('/auth/logout', reason ? { reason } : {});
    } catch {
      // The cookie is cleared server-side when reachable; the local state is cleared regardless.
    }
    setUser(null);
  }, []);

  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener('rg:session-expired', onExpired);
    return () => window.removeEventListener('rg:session-expired', onExpired);
  }, []);

  const value = useMemo(() => ({ user, setUser, loading, refreshMe, logout }), [user, loading, refreshMe, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
