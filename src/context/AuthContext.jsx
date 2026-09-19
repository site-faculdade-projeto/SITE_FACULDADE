import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const normalizeStorageValue = (value) => (value == null ? null : String(value));

const USER_STORAGE_KEYS = [
  'Artesão ConectadoUser',
  'ArtesaoConectadoUser',
  'Bela AmoriUser',
  'BelaAmoriUser'
];

const TOKEN_STORAGE_KEYS = [
  'Artesão ConectadoToken',
  'ArtesaoConectadoToken',
  'Bela AmoriToken',
  'BelaAmoriToken'
];

const ADMIN_FLAG_STORAGE_KEYS = [
  'Artesão ConectadoAdmin',
  'ArtesaoConectadoAdmin'
];

const ADMIN_TOKEN_STORAGE_KEYS = [
  'Artesão ConectadoAdminToken',
  'ArtesaoConectadoAdminToken'
];

const CSRF_STORAGE_KEYS = [
  'Artesão ConectadoCsrfToken',
  'ArtesaoConectadoCsrfToken',
  'Bela AmoriCsrfToken',
  'BelaAmoriCsrfToken'
];

const getStorageValue = (storage, keys) => {
  if (typeof window === 'undefined') return null;
  for (const key of keys) {
    const value = normalizeStorageValue(storage.getItem(key));
    if (value) return value;
  }
  return null;
};

const setStorageValue = (storage, keys, value) => {
  if (typeof window === 'undefined') return;
  keys.forEach((key) => storage.setItem(key, String(value)));
};

const removeStorageKeys = (storage, keys) => {
  if (typeof window === 'undefined') return;
  keys.forEach((key) => storage.removeItem(key));
};

const shouldInvalidateAdminSession = (error) => {
  const status = Number(error?.response?.status || 0);
  const message = String(error?.response?.data?.message || '').toLowerCase();
  if (status === 401) return true;
  if (status !== 403) return false;

  // Previne que erros de CSRF (que contêm a palavra "token") causem logout acidental
  if (message.includes('csrf')) return false;

  return (
    message.includes('token inválido')
    || message.includes('token invalido')
    || message.includes('sessão expirada')
    || message.includes('sessao expirada')
    || message.includes('sessão inválida')
    || message.includes('sessao invalida')
    || message.includes('administrador não encontrado')
    || message.includes('administrador nao encontrado')
    || message.includes('acesso restrito')
  );
};

if (typeof window !== 'undefined') {
  const adminPaths = [
    '/api/admin',
    '/api/products',
    '/api/settings',
    '/api/newsletter',
    '/api/shipping',
    '/api/cashback-rules',
    '/api/coupons',
    '/api/simulations',
    '/api/upload',
    '/api/banners'
  ];
  axios.interceptors.request.use((config) => {
    const storedAdminToken = getStorageValue(sessionStorage, ADMIN_TOKEN_STORAGE_KEYS);
    const url = config.url || '';
    const needsAdminToken = adminPaths.some((path) => url.includes(path));
    if (storedAdminToken && needsAdminToken) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${storedAdminToken}`;
    }
    const method = (config.method || 'get').toLowerCase();
    if (['post', 'put', 'patch', 'delete'].includes(method)) {
      const csrfToken = getStorageValue(sessionStorage, CSRF_STORAGE_KEYS);
      if (csrfToken) {
        config.headers = config.headers || {};
        config.headers['X-CSRF-Token'] = csrfToken;
      }
    }
    config.withCredentials = true;
    return config;
  });

  axios.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error?.config || {};
      const status = error?.response?.status;
      const message = String(error?.response?.data?.message || '').toLowerCase();
      const isCsrfError = status === 403 && message.includes('csrf token');
      const isApiRequest = String(originalRequest?.url || '').includes('/api/');

      if (isApiRequest && isCsrfError && !originalRequest._csrfRetried) {
        originalRequest._csrfRetried = true;
        try {
          const csrfResponse = await axios.get('/api/auth/csrf', { withCredentials: true });
          const nextCsrfToken = csrfResponse?.data?.csrfToken;
          if (nextCsrfToken) {
            setStorageValue(sessionStorage, CSRF_STORAGE_KEYS, nextCsrfToken);
            axios.defaults.headers.common['X-CSRF-Token'] = nextCsrfToken;
            originalRequest.headers = originalRequest.headers || {};
            originalRequest.headers['X-CSRF-Token'] = nextCsrfToken;
          }
          return axios(originalRequest);
        } catch (csrfError) {
          return Promise.reject(csrfError);
        }
      }

      return Promise.reject(error);
    }
  );
}

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [isAdmin, setIsAdmin] = useState(() => {
    if (typeof window === 'undefined') return false;
    return getStorageValue(sessionStorage, ADMIN_FLAG_STORAGE_KEYS) === 'true';
  });
  const [adminUser, setAdminUser] = useState(null);
  
  const [user, setUser] = useState(() => {
    const savedUser = getStorageValue(localStorage, USER_STORAGE_KEYS);
    try {
      return savedUser ? JSON.parse(savedUser) : null;
    } catch (e) {
      console.error('Error parsing user from localStorage', e);
      removeStorageKeys(localStorage, USER_STORAGE_KEYS);
      return null;
    }
  });

  // Synchronously set the token to avoid race conditions in child components
  const token = getStorageValue(localStorage, TOKEN_STORAGE_KEYS);
  const adminToken = typeof window === 'undefined' ? null : getStorageValue(sessionStorage, ADMIN_TOKEN_STORAGE_KEYS);

  const clearAdminSession = () => {
    setIsAdmin(false);
    setAdminUser(null);
    removeStorageKeys(sessionStorage, ADMIN_FLAG_STORAGE_KEYS);
    removeStorageKeys(sessionStorage, ADMIN_TOKEN_STORAGE_KEYS);
    removeStorageKeys(localStorage, ADMIN_FLAG_STORAGE_KEYS);
    removeStorageKeys(localStorage, ADMIN_TOKEN_STORAGE_KEYS);
  };

  if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  }
  axios.defaults.withCredentials = true;

  const getStoredCsrfToken = () => {
    if (typeof window === 'undefined') return null;
    return getStorageValue(sessionStorage, CSRF_STORAGE_KEYS);
  };

  const setStoredCsrfToken = (csrfToken) => {
    if (typeof window === 'undefined') return;
    if (!csrfToken) return;
    setStorageValue(sessionStorage, CSRF_STORAGE_KEYS, csrfToken);
    axios.defaults.headers.common['X-CSRF-Token'] = csrfToken;
  };

  const fetchCsrfToken = async () => {
    try {
      const response = await axios.get('/api/auth/csrf');
      if (response.data?.csrfToken) {
        setStoredCsrfToken(response.data.csrfToken);
      }
    } catch (error) {
      console.error('Erro ao obter CSRF token:', error);
    }
  };

  // Check auth status on mount (Token Validation)
  useEffect(() => {
    if (token) {
        // Always validate token and get fresh user data
        axios.get('/api/user/me')
        .then(response => {
             if (response.data.success) {
                 setUser(response.data.user);
                 setStorageValue(localStorage, USER_STORAGE_KEYS, JSON.stringify(response.data.user));
             }
        }).catch((error) => {
            // Invalid token ou sessão expirada (apenas 401 ou 403 não-CSRF)
            const status = error.response?.status;
            const msg = String(error.response?.data?.message || '').toLowerCase();
            if (status === 401 || (status === 403 && !msg.includes('csrf'))) {
              setUser(null);
              removeStorageKeys(localStorage, USER_STORAGE_KEYS);
              removeStorageKeys(localStorage, TOKEN_STORAGE_KEYS);
              delete axios.defaults.headers.common['Authorization'];
            }
        });
    }
  }, []);

  useEffect(() => {
    fetchCsrfToken();
  }, []);

  useEffect(() => {
    if (adminToken) {
      axios.get('/api/auth/admin/verify', {
        headers: { Authorization: `Bearer ${adminToken}` }
      }).then(response => {
        if (response.data.success) {
          setIsAdmin(true);
          setAdminUser(response.data.admin || null);
          setStorageValue(sessionStorage, ADMIN_FLAG_STORAGE_KEYS, 'true');
        }
      }).catch((error) => {
        if (shouldInvalidateAdminSession(error)) {
          clearAdminSession();
        }
      });
    } else {
      clearAdminSession();
    }
  }, [adminToken]);

  const refreshAdminSession = async () => {
    const storedAdminToken = typeof window === 'undefined' ? null : getStorageValue(sessionStorage, ADMIN_TOKEN_STORAGE_KEYS);
    if (!storedAdminToken) {
      setAdminUser(null);
      setIsAdmin(false);
      return null;
    }

    try {
      const response = await axios.get('/api/auth/admin/verify', {
        headers: { Authorization: `Bearer ${storedAdminToken}` }
      });
      if (response.data?.success) {
        setIsAdmin(true);
        setAdminUser(response.data.admin || null);
        setStorageValue(sessionStorage, ADMIN_FLAG_STORAGE_KEYS, 'true');
        return response.data.admin || null;
      }
    } catch (error) {
      if (shouldInvalidateAdminSession(error)) {
        clearAdminSession();
      }
    }

    return null;
  };

  const login = async (username, password, captchaPayload = {}) => {
    try {
      if (!getStoredCsrfToken()) {
        await fetchCsrfToken();
      }
      const response = await axios.post('/api/auth/admin/login', { username, password, ...captchaPayload });
      if (response.data.success) {
        setIsAdmin(true);
        setStorageValue(sessionStorage, ADMIN_FLAG_STORAGE_KEYS, 'true');
        setStorageValue(sessionStorage, ADMIN_TOKEN_STORAGE_KEYS, response.data.token);
        return { success: true };
      }
      if (response.data.requiresTwoFactor) {
        return {
          success: false,
          requiresTwoFactor: true,
          twoFactorRequestId: response.data.twoFactorRequestId,
          message: response.data.message || 'Codigo de verificacao enviado.'
        };
      }
      return { success: false, message: response.data.message || 'Erro ao entrar.' };
    } catch (error) {
      console.error("Admin login error:", error);
      const data = error.response?.data;
      return {
        success: false,
        message: data?.message || 'Erro ao conectar com o servidor.',
        requiresCaptcha: Boolean(data?.requiresCaptcha),
        requiresTwoFactor: Boolean(data?.requiresTwoFactor),
        twoFactorRequestId: data?.twoFactorRequestId,
        captchaId: data?.captchaId,
        captchaQuestion: data?.captchaQuestion
      };
    }
  };

  const verifyAdminTwoFactor = async (twoFactorRequestId, twoFactorCode) => {
    try {
      if (!getStoredCsrfToken()) {
        await fetchCsrfToken();
      }
      const response = await axios.post('/api/auth/admin/login/verify-2fa', {
        twoFactorRequestId,
        twoFactorCode
      });
      if (response.data.success) {
        setIsAdmin(true);
        setStorageValue(sessionStorage, ADMIN_FLAG_STORAGE_KEYS, 'true');
        setStorageValue(sessionStorage, ADMIN_TOKEN_STORAGE_KEYS, response.data.token);
        return { success: true };
      }
      return { success: false, message: response.data.message || 'Falha ao validar codigo.' };
    } catch (error) {
      const msg = error.response?.data?.message || 'Erro ao validar codigo de verificacao.';
      return { success: false, message: msg };
    }
  };

  const loginUser = async (email, password, captchaPayload = {}) => {
    try {
      if (!getStoredCsrfToken()) {
        await fetchCsrfToken();
      }
      const response = await axios.post('/api/auth/login', { email, password, ...captchaPayload });
      
      if (response.data.success) {
          const { token, user } = response.data;
          setUser(user);
          setStorageValue(localStorage, USER_STORAGE_KEYS, JSON.stringify(user));
          setStorageValue(localStorage, TOKEN_STORAGE_KEYS, token);
          
          // Configure axios defaults for future requests
          axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
          
          return { success: true };
      }
      return { success: false, message: response.data.message || 'Erro ao entrar.' };
    } catch (error) {
      // #region debug-point A:loginUser-catch
      fetch('http://127.0.0.1:7777/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: 'login-500-error',
          runId: 'pre',
          hypothesisId: 'A',
          location: 'AuthContext.jsx:loginUser',
          msg: '[DEBUG] loginUser failed',
          data: {
            message: error?.message,
            status: error?.response?.status,
            data: error?.response?.data,
            url: error?.config?.url,
            method: error?.config?.method
          },
          ts: Date.now()
        })
      }).catch(() => {});
      // #endregion
      const data = error.response?.data;
      const msg = data?.message || 'Erro ao conectar com o servidor.';
      return { 
        success: false, 
        message: msg,
        requiresCaptcha: Boolean(data?.requiresCaptcha),
        captchaId: data?.captchaId,
        captchaQuestion: data?.captchaQuestion
      };
    }
  };

  const loginWithGoogle = async (googleData) => {
    try {
      if (!getStoredCsrfToken()) {
        await fetchCsrfToken();
      }
      const response = await axios.post('/api/auth/google', googleData);
      
      if (response.data.success) {
          const { token, user } = response.data;
          setUser(user);
          setStorageValue(localStorage, USER_STORAGE_KEYS, JSON.stringify(user));
          setStorageValue(localStorage, TOKEN_STORAGE_KEYS, token);
          
          // Configure axios defaults for future requests
          axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
          
          return { success: true };
      }
      return { success: false, message: response.data.message || 'Erro ao entrar com Google.' };
    } catch (error) {
      console.error("Google Login error:", error);
      const msg = error.response?.data?.message || 'Erro ao conectar com o servidor.';
      return { success: false, message: msg };
    }
  };

  const registerUser = async (userData) => {
    try {
      if (!getStoredCsrfToken()) {
        await fetchCsrfToken();
      }
      // #region debug-point D:register-request
      fetch('http://127.0.0.1:7777/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: 'register-not-saving',
          runId: 'post-fix',
          hypothesisId: 'D',
          location: 'AuthContext.jsx:registerUser',
          msg: '[DEBUG] sending register request',
          data: {
            email: userData?.email,
            cpfLength: String(userData?.cpf || '').length,
            birthDate: userData?.birthDate,
            gender: userData?.gender,
            hasPhone: Boolean(userData?.phone)
          },
          ts: Date.now()
        })
      }).catch(() => {});
      // #endregion
      const response = await axios.post('/api/auth/register', userData);
      // #region debug-point E:register-response
      fetch('http://127.0.0.1:7777/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: 'register-not-saving',
          runId: 'post-fix',
          hypothesisId: 'E',
          location: 'AuthContext.jsx:registerUser',
          msg: '[DEBUG] register response received',
          data: {
            status: response?.status,
            success: Boolean(response?.data?.success),
            message: response?.data?.message,
            userId: response?.data?.userId ?? null
          },
          ts: Date.now()
        })
      }).catch(() => {});
      // #endregion
      
      if (response.data.success) {
        // No longer auto-login. User must verify email.
        return { success: true, message: response.data.message };
      }
      return { success: false, message: 'Erro ao criar conta.' };
    } catch (error) {
      // #region debug-point E:register-error
      fetch('http://127.0.0.1:7777/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: 'register-not-saving',
          runId: 'post-fix',
          hypothesisId: 'E',
          location: 'AuthContext.jsx:registerUser',
          msg: '[DEBUG] register request failed',
          data: {
            message: error?.message,
            status: error?.response?.status,
            data: error?.response?.data,
            url: error?.config?.url,
            method: error?.config?.method
          },
          ts: Date.now()
        })
      }).catch(() => {});
      // #endregion
      console.error("Register error:", error);
      // Format validation errors if available
      if (error.response?.data?.errors) {
          const firstError = error.response.data.errors[0].msg;
          return { success: false, message: firstError };
      }
      const msg = error.response?.data?.message || 'Erro ao salvar dados.';
      return { success: false, message: msg };
    }
  };

  const updateUser = async (id, updatedData) => {
    try {
      if (!getStoredCsrfToken()) {
        await fetchCsrfToken();
      }
      const token = getStorageValue(localStorage, TOKEN_STORAGE_KEYS);
      const response = await axios.put('/api/user/me', updatedData, {
          headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
         // Update local state if it's the current user
         // Note: The API returns success message, we might need to refetch user or merge state
         const updatedUser = { ...user, ...updatedData };
         // Ensure we don't accidentally write restricted fields if they weren't changed
         setUser(updatedUser);
         setStorageValue(localStorage, USER_STORAGE_KEYS, JSON.stringify(updatedUser));
         return { success: true };
      }
      return { success: false, message: 'Erro ao atualizar dados.' };
    } catch (error) {
        console.error("Update error:", error);
        const msg = error.response?.data?.message || 'Erro ao atualizar.';
        const errors = error.response?.data?.errors;
        if (errors && errors.length > 0) {
            return { success: false, message: errors[0].msg };
        }
        return { success: false, message: msg };
    }
  }

  const logout = () => {
    const storedAdminToken = getStorageValue(sessionStorage, ADMIN_TOKEN_STORAGE_KEYS);
    if (storedAdminToken) {
      axios.post('/api/auth/admin/logout', null, {
        headers: { Authorization: `Bearer ${storedAdminToken}` }
      }).catch(() => {});
    }
    setIsAdmin(false);
    setAdminUser(null);
    removeStorageKeys(sessionStorage, ADMIN_FLAG_STORAGE_KEYS);
    removeStorageKeys(sessionStorage, ADMIN_TOKEN_STORAGE_KEYS);
    removeStorageKeys(localStorage, ADMIN_FLAG_STORAGE_KEYS);
    removeStorageKeys(localStorage, ADMIN_TOKEN_STORAGE_KEYS);
  };

  const logoutUser = () => {
    const currentToken = getStorageValue(localStorage, TOKEN_STORAGE_KEYS);
    if (currentToken) {
      axios.post('/api/auth/logout', null, {
        headers: { Authorization: `Bearer ${currentToken}` }
      }).catch(() => {});
    }
    setUser(null);
    removeStorageKeys(localStorage, USER_STORAGE_KEYS);
    removeStorageKeys(localStorage, TOKEN_STORAGE_KEYS);
    delete axios.defaults.headers.common['Authorization'];
  };

  return (
    <AuthContext.Provider value={{ 
      isAdmin, 
      adminUser,
      user,
      token,
      adminToken,
      login, 
      verifyAdminTwoFactor,
      refreshAdminSession,
      logout,
      loginUser,
      loginWithGoogle,
      registerUser,
      logoutUser,
      updateUser
    }}>
      {children}
    </AuthContext.Provider>
  );
};
