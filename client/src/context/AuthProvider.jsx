import { useEffect, useState } from 'react';

import { apiRequest, AUTH_UNAUTHORIZED_EVENT, TOKEN_STORAGE_KEY } from '../api/client.js';
import { AuthContext } from './authContext.js';

function persistToken(token) {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export default function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState(null);
  const [isInitializing, setIsInitializing] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)),
  );

  // Restore the session once on first load by asking the API who owns the stored token.
  useEffect(() => {
    const savedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!savedToken) return undefined;

    let cancelled = false;

    apiRequest('/auth/me', { token: savedToken })
      .then((payload) => {
        if (!cancelled) setUser(payload.data.user);
      })
      .catch((error) => {
        if (cancelled || error?.name === 'AbortError') return;
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken(null);
        setUser(null);
      })
      .finally(() => {
        if (!cancelled) setIsInitializing(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Any authenticated request that receives a 401 ends the local session.
  useEffect(() => {
    function handleUnauthorized() {
      setToken(null);
      setUser(null);
    }

    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
  }, []);

  async function login(credentials) {
    const payload = await apiRequest('/auth/login', { method: 'POST', body: credentials });
    const { token: nextToken, user: nextUser } = payload.data;

    persistToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
    return nextUser;
  }

  async function register(details) {
    const payload = await apiRequest('/auth/register', { method: 'POST', body: details });
    const { token: nextToken, user: nextUser } = payload.data;

    persistToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
    return nextUser;
  }

  function logout() {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }

  const value = {
    token,
    user,
    isAuthenticated: Boolean(token && user),
    isInitializing,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
