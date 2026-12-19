import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { registerUnauthorizedHandler } from '../services/api.js';
import {
  fetchMe,
  getGoogleAuthUrl,
  loginWithPassword,
  logoutSession,
  registerWithPassword,
} from '../services/authService.js';
import { DEMO_USERS } from '../services/mockData.js';

const DEMO_SESSION_KEY = 'campushire_day2_demo_user';

const AuthContext = createContext(null);

function readDemoUserFromStorage() {
  try {
    const raw = sessionStorage.getItem(DEMO_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && (parsed.role === 'student' || parsed.role === 'admin')) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function writeDemoUserToStorage(nextUser) {
  try {
    if (nextUser) {
      sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(nextUser));
    } else {
      sessionStorage.removeItem(DEMO_SESSION_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loginAsDemoRole = useCallback((role, customProfile = null) => {
    if (role !== 'student' && role !== 'admin') {
      writeDemoUserToStorage(null);
      setUser(null);
      return null;
    }

    const baseUser = DEMO_USERS[role];
    const nextUser = customProfile
      ? {
          id: customProfile.id || baseUser.id,
          name: customProfile.name?.trim() || baseUser.name,
          email: customProfile.email?.trim() || baseUser.email,
          role,
          isDemo: true,
        }
      : { ...baseUser, isDemo: true };

    writeDemoUserToStorage(nextUser);
    setUser(nextUser);
    return nextUser;
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const loggedInUser = await loginWithPassword({ email, password });
    writeDemoUserToStorage(null);
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const register = useCallback(async ({ name, email, password }) => {
    const createdUser = await registerWithPassword({ name, email, password });
    writeDemoUserToStorage(null);
    setUser(createdUser);
    return createdUser;
  }, []);

  const logout = useCallback(async () => {
    setLoading(true);
    try {
      await logoutSession();
    } catch {
      // Allow local logout even if backend is offline
    } finally {
      writeDemoUserToStorage(null);
      setUser(null);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unregister = registerUnauthorizedHandler(() => {
      if (!readDemoUserFromStorage()) {
        setUser(null);
      }
    });
    return unregister;
  }, []);

  useEffect(() => {
    let active = true;

    async function hydrateSession() {
      setLoading(true);
      try {
        const authenticatedUser = await fetchMe();
        if (!active) return;
        if (authenticatedUser) {
          writeDemoUserToStorage(null);
          setUser(authenticatedUser);
        } else {
          setUser(readDemoUserFromStorage());
        }
      } catch {
        if (!active) return;
        setUser(readDemoUserFromStorage());
      } finally {
        if (active) setLoading(false);
      }
    }

    hydrateSession();
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      register,
      logout,
      loginAsDemoRole,
      googleAuthUrl: getGoogleAuthUrl(),
      isAuthenticated: Boolean(user),
    }),
    [user, loading, login, register, logout, loginAsDemoRole]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
