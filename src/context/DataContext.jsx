﻿﻿﻿﻿﻿﻿import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { useToast } from '@/components/ui/use-toast';

const DataContext = createContext({
  settings: {},
  products: [],
  banners: [],
  cashbackRules: [],
  criticalServiceDown: false,
  isBootstrapping: true,
  fetchSettings: () => {},
  fetchProducts: () => {},
  fetchCashbackRules: () => {},
  addBanner: () => {},
  updateBanner: () => {},
  deleteBanner: () => {},
  toggleBannerStatus: () => {},
  updateSettings: () => {}
});

export const useData = () => useContext(DataContext);

const envApiBase = import.meta.env.VITE_API_URL;
const browserFallbackApiBase = typeof window !== 'undefined'
  ? `${window.location.protocol}//${window.location.hostname}:5000`
  : 'http://localhost:5000';
const apiBase = (envApiBase || browserFallbackApiBase).replace(/\/$/, '');
const hostName = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
const BANNERS_API_URL = `${apiBase}/api/banners`;
const BANNERS_LOCAL_URL = `http://${hostName}:3001/banners`;
const ENABLE_LOCAL_BANNERS_FALLBACK = import.meta.env.VITE_ENABLE_BANNERS_LOCAL_FALLBACK === 'true';
const SETTINGS_PUBLIC_URL = '/api/settings/public';
const SETTINGS_ADMIN_URL = '/api/settings';
const PRODUCTS_API_URL = '/api/products';

export const DataProvider = ({ children }) => {
  const [banners, setBanners] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [cashbackRules, setCashbackRules] = useState([]);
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
    if (isCriticalBackendFailure(error)) {
      setCriticalServiceDown(true);
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await axios.get(PRODUCTS_API_URL);
      if (response.data) {
          setProducts(response.data);
      } else {
          setProducts([]);
      }
    } catch (error) {
      flagCriticalServiceDown(error);
      console.warn('Backend indisponível ou erro na conexão. Lista de produtos vazia.');
      setProducts([]);
    }
  };

  const fetchBanners = async () => {
    try {
      const response = await axios.get(BANNERS_API_URL);
      setBanners(response.data || []);
    } catch (error) {
      flagCriticalServiceDown(error);
      if (ENABLE_LOCAL_BANNERS_FALLBACK) {
        try {
          const localResponse = await axios.get(BANNERS_LOCAL_URL);
          setBanners(localResponse.data || []);
          return;
        } catch (localError) {
          console.error('Erro ao buscar banners na API principal e fallback local:', localError);
        }
      } else {
        console.error('Erro ao buscar banners:', error);
      }
      const saved = localStorage.getItem('Bela AmoriBanners');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            setBanners(parsed);
          } else {
            setBanners([]);
            localStorage.removeItem('Bela AmoriBanners');
          }
        } catch (e) {
          console.error('Error parsing banners from localStorage', e);
          setBanners([]);
          localStorage.removeItem('Bela AmoriBanners');
        }
      }
    }
  };

  const fetchSettings = async () => {
    try {
      const response = await axios.get(SETTINGS_PUBLIC_URL);
      if (response.data) {
        setSettings(response.data);
      }
    } catch (error) {
      flagCriticalServiceDown(error);
      console.error('Erro ao buscar configurações:', error);
    }
  };

  const fetchCashbackRules = async () => {
    try {
      const response = await axios.get('/api/cashback-rules');
      setCashbackRules(response.data || []);
    } catch (error) {
      flagCriticalServiceDown(error);
      console.error('Erro ao buscar regras de cashback:', error);
      setCashbackRules([]);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await axios.get('/api/products/categories/all');
      setCategories(response.data || []);
    } catch (error) {
      flagCriticalServiceDown(error);
      console.error('Erro ao buscar categorias:', error);
      setCategories([]);
    }
  };

  useEffect(() => {
    const bootstrap = async () => {
      await Promise.allSettled([
        fetchBanners(),
        fetchSettings(),
        fetchProducts(),
        fetchCashbackRules(),
        fetchCategories()
      ]);
      setIsBootstrapping(false);
    };
    bootstrap();
  }, []);

  const addBanner = async (banner) => {
    try {
      const response = await axios.post(BANNERS_API_URL, { ...banner, id: String(Date.now()) });
      setBanners([...banners, response.data]);
    } catch (error) {
      if (ENABLE_LOCAL_BANNERS_FALLBACK) {
        try {
          const response = await axios.post(BANNERS_LOCAL_URL, { ...banner, id: String(Date.now()) });
          setBanners([...banners, response.data]);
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
      setBanners(banners.map(b => b.id === id ? updatedBanner : b));
    } catch (error) {
      if (ENABLE_LOCAL_BANNERS_FALLBACK) {
        try {
          await axios.put(`${BANNERS_LOCAL_URL}/${id}`, updatedBanner);
          setBanners(banners.map(b => b.id === id ? updatedBanner : b));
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
      setBanners(banners.filter(b => b.id !== id));
    } catch (error) {
      if (ENABLE_LOCAL_BANNERS_FALLBACK) {
        try {
          await axios.delete(`${BANNERS_LOCAL_URL}/${id}`);
          setBanners(banners.filter(b => b.id !== id));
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
      const adminToken = typeof window === 'undefined' ? null : sessionStorage.getItem('Bela AmoriAdminToken');
      const config = adminToken ? { headers: { Authorization: `Bearer ${adminToken}` } } : {};
      await axios.put(SETTINGS_ADMIN_URL, newSettings, config);
      setSettings(newSettings);
      toast({ title: "Configurações atualizadas com sucesso!" });
    } catch (error) {
      console.error('Erro ao atualizar configurações:', error);
      const status = error?.response?.status;
      const description = status === 401 || status === 403
        ? "Sua sessão de administrador expirou. Entre novamente."
        : "Verifique se o servidor está rodando.";
      toast({ title: "Erro ao salvar", description, variant: "destructive" });
    }
  };

  return (
    <DataContext.Provider value={{ 
      fetchSettings,
      fetchProducts,
      fetchCashbackRules,
      fetchCategories,
      banners, 
      products,
      categories,
      cashbackRules,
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
