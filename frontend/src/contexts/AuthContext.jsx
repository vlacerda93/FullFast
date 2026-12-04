import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/api';

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const saved = localStorage.getItem('terabits_user');
    return saved ? JSON.parse(saved) : null;
  } catch {
    localStorage.removeItem('terabits_user');
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  const [initializing, setInitializing] = useState(() => Boolean(localStorage.getItem('terabits_token')));

  const logout = useCallback(() => {
    localStorage.removeItem('terabits_token');
    localStorage.removeItem('terabits_user');
    setUser(null);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('terabits_token');
    if (!token) {
      setInitializing(false);
      return;
    }

    let cancelled = false;
    authService
      .me()
      .then((profile) => {
        if (cancelled) return;
        if (profile) {
          localStorage.setItem('terabits_user', JSON.stringify(profile));
          setUser(profile);
        } else {
          logout();
        }
      })
      .catch(() => {
        if (!cancelled) {
          logout();
        }
      })
      .finally(() => {
        if (!cancelled) {
          setInitializing(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [logout]);

  const login = async (email, password) => {
    const data = await authService.login(email, password);
    setUser(data.user);
    return data;
  };

  const register = async (name, email, password) => {
    const data = await authService.register(name, email, password);
    setUser(data.user);
    return data;
  };

  const completeGithubLogin = useCallback(async (token) => {
    const data = await authService.loginWithToken(token);
    setUser(data.user);
    return data;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        initializing,
        login,
        register,
        completeGithubLogin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);