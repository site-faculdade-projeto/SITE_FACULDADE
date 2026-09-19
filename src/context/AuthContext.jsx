import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const csrfStorageKey = 'Artesão ConectadoCsrfToken';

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
    const storedAdminToken = sessionStorage.getItem('Artesão ConectadoAdminToken');
    const url = config.url || '';
    const needsAdminToken = adminPaths.some((path) => url.includes(path));
    if (storedAdminToken && needsAdminToken) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${storedAdminToken}`;
    }
    const method = (config.method || 'get').toLowerCase();
    if (['post', 'put', 'patch', 'delete'].includes(method)) {
      const csrfToken = sessionStorage.getItem(csrfStorageKey);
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
            sessionStorage.setItem(csrfStorageKey, nextCsrfToken);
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
    return sessionStorage.getItem('Artesão ConectadoAdmin') === 'true';
  });
  const [adminUser, setAdminUser] = useState(null);
  
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('Artesão ConectadoUser');
    try {
      return savedUser ? JSON.parse(savedUser) : null;
    } catch (e) {
      console.error('Error parsing user from localStorage', e);
      localStorage.removeItem('Artesão ConectadoUser');
      return null;
    }
  });

  // Synchronously set the token to avoid race conditions in child components
  const token = localStorage.getItem('Artesão ConectadoToken');
  const adminToken = typeof window === 'undefined' ? null : sessionStorage.getItem('Artesão ConectadoAdminToken');
  const csrfStorageKey = 'Artesão ConectadoCsrfToken';

  const clearAdminSession = () => {
    setIsAdmin(false);
    setAdminUser(null);
    sessionStorage.removeItem('Artesão ConectadoAdmin');
    sessionStorage.removeItem('Artesão ConectadoAdminToken');
    localStorage.removeItem('Artesão ConectadoAdmin');
    localStorage.removeItem('Artesão ConectadoAdminToken');
  };

  if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  }
  axios.defaults.withCredentials = true;

  const getStoredCsrfToken = () => {
    if (typeof window === 'undefined') return null;
    return sessionStorage.getItem(csrfStorageKey);
  };

  const setStoredCsrfToken = (csrfToken) => {
    if (typeof window === 'undefined') return;
    if (!csrfToken) return;
    sessionStorage.setItem(csrfStorageKey, csrfToken);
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
                 localStorage.setItem('Artesão ConectadoUser', JSON.stringify(response.data.user));
             }
        }).catch((error) => {
            // Invalid token ou sessão expirada (apenas 401 ou 403 não-CSRF)
            const status = error.response?.status;
            const msg = String(error.response?.data?.message || '').toLowerCase();
            if (status === 401 || (status === 403 && !msg.includes('csrf'))) {
              setUser(null);
              localStorage.removeItem('Artesão ConectadoUser');
              localStorage.removeItem('Artesão ConectadoToken');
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
          sessionStorage.setItem('Artesão ConectadoAdmin', 'true');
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
    const storedAdminToken = typeof window === 'undefined' ? null : sessionStorage.getItem('Artesão ConectadoAdminToken');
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
        sessionStorage.setItem('Artesão ConectadoAdmin', 'true');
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
        sessionStorage.setItem('Artesão ConectadoAdmin', 'true');
        sessionStorage.setItem('Artesão ConectadoAdminToken', response.data.token);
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
        sessionStorage.setItem('Artesão ConectadoAdmin', 'true');
        sessionStorage.setItem('Artesão ConectadoAdminToken', response.data.token);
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
          localStorage.setItem('Artesão ConectadoUser', JSON.stringify(user));
          localStorage.setItem('Artesão ConectadoToken', token);
          
          // Configure axios defaults for future requests
          axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
          
          return { success: true };
      }
      return { success: false, message: response.data.message || 'Erro ao entrar.' };
    } catch (error) {
      console.error("Login error object:", error);
      if (error.response) {
          console.error("Login error response:", error.response.data);
      }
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
          localStorage.setItem('Artesão ConectadoUser', JSON.stringify(user));
          localStorage.setItem('Artesão ConectadoToken', token);
          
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
      const response = await axios.post('/api/auth/register', userData);
      
      if (response.data.success) {
        // No longer auto-login. User must verify email.
        return { success: true, message: response.data.message };
      }
      return { success: false, message: 'Erro ao criar conta.' };
    } catch (error) {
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
      const token = localStorage.getItem('Artesão ConectadoToken');
      const response = await axios.put('/api/user/me', updatedData, {
          headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
         // Update local state if it's the current user
         // Note: The API returns success message, we might need to refetch user or merge state
         const updatedUser = { ...user, ...updatedData };
         // Ensure we don't accidentally write restricted fields if they weren't changed
         setUser(updatedUser);
         localStorage.setItem('Artesão ConectadoUser', JSON.stringify(updatedUser));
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
    const storedAdminToken = sessionStorage.getItem('Artesão ConectadoAdminToken');
    if (storedAdminToken) {
      axios.post('/api/auth/admin/logout', null, {
        headers: { Authorization: `Bearer ${storedAdminToken}` }
      }).catch(() => {});
    }
    setIsAdmin(false);
    setAdminUser(null);
    sessionStorage.removeItem('Artesão ConectadoAdmin');
    sessionStorage.removeItem('Artesão ConectadoAdminToken');
    localStorage.removeItem('Artesão ConectadoAdmin');
    localStorage.removeItem('Artesão ConectadoAdminToken');
  };

  const logoutUser = () => {
    const currentToken = localStorage.getItem('Artesão ConectadoToken');
    if (currentToken) {
      axios.post('/api/auth/logout', null, {
        headers: { Authorization: `Bearer ${currentToken}` }
      }).catch(() => {});
    }
    setUser(null);
    localStorage.removeItem('Artesão ConectadoUser');
    localStorage.removeItem('Artesão ConectadoToken');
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
