﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { useToast } from '@/components/ui/use-toast';
import { isActiveFlag } from '@/lib/categoryVisibility';
import { getApiBaseUrl } from '@/lib/mediaUrl';

const DataContext = createContext({
  settings: {},
  products: [],
  artisanProducts: [],
  banners: [],
  customPages: [],
  cashbackRules: [],
  shippingRules: null,
  criticalServiceDown: false,
  isBootstrapping: true,
  fetchSettings: () => {},
  fetchProducts: () => {},
  fetchArtisanProducts: () => {},
  fetchCashbackRules: () => {},
  fetchCustomPages: () => {},
  fetchShippingRules: () => {},
  addBanner: () => {},
  updateBanner: () => {},
  deleteBanner: () => {},
  toggleBannerStatus: () => {},
  updateSettings: () => {}
});

export const useData = () => useContext(DataContext);

const apiBase = getApiBaseUrl();
const hostName = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
const BANNERS_API_URL = `${apiBase}/api/banners`;
const BANNERS_LOCAL_URL = `http://${hostName}:3001/banners`;
const ENABLE_LOCAL_BANNERS_FALLBACK =
  import.meta.env.DEV && import.meta.env.VITE_ENABLE_BANNERS_LOCAL_FALLBACK === 'true';
const SETTINGS_PUBLIC_URL = '/api/settings/public';
const SETTINGS_ADMIN_URL = '/api/settings';
const PRODUCTS_API_URL = '/api/products';
const CUSTOM_PAGES_API_URL = '/api/custom-pages/public';

const coerceArray = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

const coerceTopBarItems = (value) => {
  if (Array.isArray(value)) return value;
  if (value && typeof value === 'object') return value;
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed) || (parsed && typeof parsed === 'object')) {
        return parsed;
      }
      return [];
    } catch {
      return [];
    }
  }
  return [];
};

const normalizeLegacyVirtualTryOnSettings = (value) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;

  const legacyTextMap = {
    'Ao iniciar o provador virtual, voce concorda com o uso da camera ou foto enviada para gerar a simulacao dos produtos. O resultado pode variar conforme iluminacao, qualidade da imagem e tom de pele.':
      'Ao iniciar o provador virtual, você concorda com o uso da câmera ou foto enviada para gerar a simulação dos produtos. O resultado pode variar conforme iluminação, qualidade da imagem e tom de pele.'
  };

  return {
    ...value,
    consentText: legacyTextMap[value.consentText] || value.consentText
  };
};

const normalizeSettingsPayload = (raw) => {
  if (!raw || typeof raw !== 'object') return {};
  return {
    ...raw,
    navHiddenIds: coerceArray(raw.navHiddenIds),
    navItems: coerceArray(raw.navItems),
    categoryShowcases: coerceArray(raw.categoryShowcases),
    customerDashboardSettings: raw.customerDashboardSettings && typeof raw.customerDashboardSettings === 'object'
      ? raw.customerDashboardSettings
      : {},
    topBarItems: coerceTopBarItems(raw.topBarItems),
    virtualTryOnSettings: normalizeLegacyVirtualTryOnSettings(raw.virtualTryOnSettings)
  };
};

const ensureArrayPayload = (value) => (Array.isArray(value) ? value : []);
const normalizeCategoriesPayload = (value) => ensureArrayPayload(value).map((category) => ({
  ...category,
  is_active: isActiveFlag(category?.is_active) ? 1 : 0
}));
const looksLikeHtmlPayload = (value) => (
  typeof value === 'string' &&
  /<(?:!doctype|html|body|head|div)\b/i.test(value)
);

const createCriticalDataError = (message) => {
  const error = new Error(message);
  error.forceCritical = true;
  return error;
};

export const DataProvider = ({ children }) => {
  const [banners, setBanners] = useState([]);
  const [products, setProducts] = useState([]);
  const [artisanProducts, setArtisanProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [cashbackRules, setCashbackRules] = useState([]);
  const [customPages, setCustomPages] = useState([]);
  const [shippingRules, setShippingRules] = useState(null);
  const [settings, setSettings] = useState({});
  const [criticalServiceDown, setCriticalServiceDown] = useState(false);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const { toast } = useToast();
  const isCriticalBackendFailure = (error) => {
    const status = error?.response?.status;
    if (!error?.response) return true;
    return Number(status) >= 500;
  };
  const flagCriticalServiceDown = (error) => {
    if (error?.forceCritical || isCriticalBackendFailure(error)) {
      setCriticalServiceDown(true);
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await axios.get(PRODUCTS_API_URL);
      if (looksLikeHtmlPayload(response.data)) {
        throw createCriticalDataError('API de produtos retornou HTML em vez de JSON.');
      }
      setProducts(ensureArrayPayload(response.data));
    } catch (error) {
      flagCriticalServiceDown(error);
      console.warn('Backend indisponível ou erro na conexão. Lista de produtos vazia.');
      setProducts([]);
    }
  };

  const fetchArtisanProducts = async () => {
    try {
      const response = await axios.get('/api/public/artisan/products');
      if (looksLikeHtmlPayload(response.data)) {
        throw createCriticalDataError('API de produtos dos artesãos retornou HTML em vez de JSON.');
      }
      const payload = ensureArrayPayload(response.data?.products);
      setArtisanProducts(payload);
    } catch (error) {
      flagCriticalServiceDown(error);
      console.warn('Backend indisponível ou erro na conexão. Lista de produtos dos artesãos vazia.');
      setArtisanProducts([]);
    }
  };

  const fetchBanners = async () => {
    try {
      const response = await axios.get(BANNERS_API_URL);
      if (looksLikeHtmlPayload(response.data)) {
        throw createCriticalDataError('API de banners retornou HTML em vez de JSON.');
      }
      setBanners(ensureArrayPayload(response.data));
    } catch (error) {
      flagCriticalServiceDown(error);
      if (ENABLE_LOCAL_BANNERS_FALLBACK) {
        try {
          const localResponse = await axios.get(BANNERS_LOCAL_URL);
          if (looksLikeHtmlPayload(localResponse.data)) {
            throw createCriticalDataError('Fallback de banners retornou HTML em vez de JSON.');
          }
          setBanners(ensureArrayPayload(localResponse.data));
          return;
        } catch (localError) {
          flagCriticalServiceDown(localError);
          console.error('Erro ao buscar banners na API principal e fallback local:', localError);
        }
      } else {
        console.error('Erro ao buscar banners:', error);
      }
      setBanners([]);
    }
  };

  const fetchSettings = async () => {
    try {
      const response = await axios.get(SETTINGS_PUBLIC_URL);
      if (looksLikeHtmlPayload(response.data)) {
        throw createCriticalDataError('API de configurações retornou HTML em vez de JSON.');
      }
      if (response.data) {
        const normalized = normalizeSettingsPayload(response.data);
        setSettings(normalized);
      }
    } catch (error) {
      flagCriticalServiceDown(error);
      console.error('Erro ao buscar configurações:', error);
    }
  };

  const fetchCashbackRules = async () => {
    try {
      const response = await axios.get('/api/cashback-rules');
      if (looksLikeHtmlPayload(response.data)) {
        throw createCriticalDataError('API de cashback retornou HTML em vez de JSON.');
      }
      setCashbackRules(ensureArrayPayload(response.data));
    } catch (error) {
      flagCriticalServiceDown(error);
      console.error('Erro ao buscar regras de cashback:', error);
      setCashbackRules([]);
    }
  };

  const fetchCustomPages = async () => {
    try {
      const response = await axios.get(CUSTOM_PAGES_API_URL);
      if (looksLikeHtmlPayload(response.data)) {
        throw createCriticalDataError('API de páginas customizadas retornou HTML em vez de JSON.');
      }
      setCustomPages(ensureArrayPayload(response.data));
    } catch (error) {
      flagCriticalServiceDown(error);
      console.error('Erro ao buscar páginas customizadas:', error);
      setCustomPages([]);
    }
  };

  const fetchShippingRules = async () => {
    try {
      const response = await axios.get('/api/shipping/public-settings');
      if (looksLikeHtmlPayload(response.data)) {
        throw createCriticalDataError('API de frete retornou HTML em vez de JSON.');
      }
      if (response.data?.success) {
        setShippingRules(response.data.data);
      }
    } catch (error) {
      flagCriticalServiceDown(error);
      console.error('Erro ao buscar regras de frete:', error);
    }
  };

  const fetchCategories = React.useCallback(async () => {
    try {
      const adminToken = typeof window === 'undefined' ? null : sessionStorage.getItem('Artesão ConectadoAdminToken');
      const categoriesUrl = adminToken
        ? '/api/products/categories/all?include_inactive=true'
        : '/api/products/categories/all';
      const response = await axios.get(categoriesUrl);
      if (looksLikeHtmlPayload(response.data)) {
        throw createCriticalDataError('API de categorias retornou HTML em vez de JSON.');
      }
      const normalized = normalizeCategoriesPayload(response.data);
      setCategories(normalized);
    } catch (error) {
      flagCriticalServiceDown(error);
      console.error('Erro ao buscar categorias:', error);
      setCategories([]);
    }
  }, []);

  useEffect(() => {
    const bootstrap = async () => {
      await Promise.allSettled([
        fetchBanners(),
        fetchSettings(),
        fetchProducts(),
        fetchArtisanProducts(),
        fetchCashbackRules(),
        fetchCustomPages(),
        fetchShippingRules(),
        fetchCategories()
      ]);
      setIsBootstrapping(false);
    };
    bootstrap();
  }, []);

  const addBanner = async (banner) => {
    try {
      await axios.post(BANNERS_API_URL, { ...banner, id: String(Date.now()) });
      await fetchBanners();
    } catch (error) {
      if (ENABLE_LOCAL_BANNERS_FALLBACK) {
        try {
          await axios.post(BANNERS_LOCAL_URL, { ...banner, id: String(Date.now()) });
          await fetchBanners();
          return;
        } catch (localError) {
          console.error('Erro ao adicionar banner na API principal e fallback local:', localError);
        }
      } else {
        console.error('Erro ao adicionar banner:', error);
      }
      toast({ title: "Erro ao salvar", description: "Verifique se o servidor está rodando.", variant: "destructive" });
    }
  };

  const updateBanner = async (id, updatedBanner) => {
    try {
      await axios.put(`${BANNERS_API_URL}/${id}`, updatedBanner);
      await fetchBanners();
    } catch (error) {
      if (ENABLE_LOCAL_BANNERS_FALLBACK) {
        try {
          await axios.put(`${BANNERS_LOCAL_URL}/${id}`, updatedBanner);
          await fetchBanners();
          return;
        } catch (localError) {
          console.error('Erro ao atualizar banner na API principal e fallback local:', localError);
        }
      } else {
        console.error('Erro ao atualizar banner:', error);
      }
      toast({ title: "Erro ao atualizar", description: "Verifique se o servidor está rodando.", variant: "destructive" });
    }
  };

  const deleteBanner = async (id) => {
    try {
      await axios.delete(`${BANNERS_API_URL}/${id}`);
      await fetchBanners();
    } catch (error) {
      if (ENABLE_LOCAL_BANNERS_FALLBACK) {
        try {
          await axios.delete(`${BANNERS_LOCAL_URL}/${id}`);
          await fetchBanners();
          return;
        } catch (localError) {
          console.error('Erro ao deletar banner na API principal e fallback local:', localError);
        }
      } else {
        console.error('Erro ao deletar banner:', error);
      }
      toast({ title: "Erro ao deletar", description: "Verifique se o servidor está rodando.", variant: "destructive" });
    }
  };

  const toggleBannerStatus = async (id) => {
    const banner = banners.find(b => b.id === id);
    if (banner) {
      updateBanner(id, { ...banner, active: !banner.active });
    }
  };

  const updateSettings = async (newSettings) => {
    try {
      const adminToken = typeof window === 'undefined' ? null : sessionStorage.getItem('Artesão ConectadoAdminToken');
      const config = adminToken ? { headers: { Authorization: `Bearer ${adminToken}` } } : {};
      await axios.put(SETTINGS_ADMIN_URL, newSettings, config);
      setSettings((prev) => normalizeSettingsPayload({
        ...prev,
        ...newSettings
      }));
      toast({ title: "Configurações atualizadas com sucesso!" });
    } catch (error) {
      console.error('Erro ao atualizar configurações:', error);
      const status = error?.response?.status;
      const rawBackendMessage = String(error?.response?.data?.message || '').trim();
      const backendMessage = String(error?.response?.data?.message || '').toLowerCase();
      const isCsrfError = backendMessage.includes('csrf token');
      const description = isCsrfError
        ? "Sessão de segurança atualizada. Tente salvar novamente."
        : (status === 401
          ? "Sua sessão de administrador expirou. Entre novamente."
          : (status === 403 && rawBackendMessage
            ? rawBackendMessage
            : "Verifique se o servidor está rodando."));
      toast({ title: "Erro ao salvar", description, variant: "destructive" });
      throw error;
    }
  };

  return (
    <DataContext.Provider value={{ 
      fetchSettings,
      fetchProducts,
      fetchArtisanProducts,
      fetchCashbackRules,
      fetchCustomPages,
      fetchShippingRules,
      fetchCategories,
      banners, 
      customPages,
      products,
      artisanProducts,
      categories,
      cashbackRules,
      shippingRules,
      settings,
      criticalServiceDown,
      isBootstrapping,
      addBanner, 
      updateBanner, 
      deleteBanner,
      toggleBannerStatus,
      updateSettings
    }}>
      {children}
    </DataContext.Provider>
  );
};
