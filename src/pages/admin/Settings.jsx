import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import axios from 'axios';
import { useData } from '@/context/DataContext';
import { Button } from '@/components/ui/button';
import { 
  Save, Plus, Trash2, Truck, CreditCard, Tag, Percent, 
  Star, Heart, Bell, Gift, LayoutTemplate, Megaphone, 
  Mail, Palette, ChevronRight, Users, Shield, Upload, X, Image, TrendingUp, AlertTriangle, Edit
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import CustomerManagement from '@/components/admin/CustomerManagement';
import AdminUserManagement from '@/components/admin/AdminUserManagement';
import CategoryManager from '@/components/admin/CategoryManager';
import BannersManager from './Banners';
import SearchTrendsManager from './SearchTrends';

const ICON_OPTIONS = [
  { value: 'Truck', label: 'Caminhão (Frete)' },
  { value: 'CreditCard', label: 'Cartão (Pagamento)' },
  { value: 'Tag', label: 'Etiqueta (Cupom)' },
  { value: 'Percent', label: 'Porcentagem (Oferta)' },
  { value: 'Star', label: 'Estrela' },
  { value: 'Heart', label: 'Coração' },
  { value: 'Bell', label: 'Sino' },
  { value: 'Gift', label: 'Presente' }
];

const SECTIONS = [
  { id: 'categories', label: 'Gerenciar Categorias', icon: Tag },
  { id: 'banners', label: 'Gerenciar Banners', icon: Image },
  { id: 'search_trends', label: 'Tendências de Busca', icon: TrendingUp },
  { id: 'nav', label: 'Barra de Navegação', icon: LayoutTemplate },
  { id: 'topbar', label: 'Barra de Avisos', icon: Megaphone },
  { id: 'visual', label: 'Personalização Visual', icon: Palette },
  { id: 'email', label: 'Configurações de E-mail', icon: Mail },
  { id: 'oauth_google', label: 'OAuth Google', icon: Shield },
  { id: 'security', label: 'Segurança Admin', icon: Shield },
  { id: 'customers', label: 'Gerenciar Clientes', icon: Users },
  { id: 'admin_users', label: 'Gerenciar Administradores', icon: Shield },
];

const SettingsManager = () => {
  const { settings, updateSettings, categories } = useData();
  const [activeSection, setActiveSection] = useState('categories');
  const location = useLocation();
  const envApiBase = import.meta.env.VITE_API_URL;
  const browserFallbackApiBase = typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:5000`
    : 'http://localhost:5000';
  const apiBase = (envApiBase || browserFallbackApiBase).replace(/\/$/, '');

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const section = params.get('section');
    if (section) {
      setActiveSection(section);
    } else {
      setActiveSection('categories');
    }
  }, [location]);

  const [paymentSettings, setPaymentSettings] = useState({
    mp_public_key: '',
    mp_access_token: ''
  });

  const [emailSettings, setEmailSettings] = useState({
    smtp_host: '',
    smtp_port: 587,
    smtp_user: '',
    smtp_pass: '',
    smtp_secure: false,
    email_from: '',
    // Newsletter Settings
    newsletter_smtp_host: '',
    newsletter_smtp_port: 587,
    newsletter_smtp_user: '',
    newsletter_smtp_pass: '',
    newsletter_smtp_secure: false,
    newsletter_email_from: '',
    // Order Notification Settings
    orders_smtp_host: '',
    orders_smtp_port: 587,
    orders_smtp_user: '',
    orders_smtp_pass: '',
    orders_smtp_secure: false,
    orders_email_from: '',
    orders_notification_email: ''
  });
  const [testingEmail, setTestingEmail] = useState(false);
  const [testingNewsletterEmail, setTestingNewsletterEmail] = useState(false);
  const [testingOrderEmail, setTestingOrderEmail] = useState(false);
  const [savingGoogleOauth, setSavingGoogleOauth] = useState(false);
  const [trustedIps, setTrustedIps] = useState([]);
  const [loadingTrustedIps, setLoadingTrustedIps] = useState(false);
  const [revokingTrustedIpId, setRevokingTrustedIpId] = useState(null);
  const [revokingAllTrustedIps, setRevokingAllTrustedIps] = useState(false);

  const getDefaultTopBarBackground = () => ({
    type: 'gradient',
    solid: '#dc2626',
    gradientFrom: '#dc2626',
    gradientTo: '#f97316',
    image: ''
  });
  const getDefaultTopBarTextColor = () => '#ffffff';
  const getDefaultTopBarSpeed = () => 25;
  const getDefaultNavBackground = () => ({
    type: 'gradient',
    solid: '#dc2626',
    gradientFrom: '#dc2626',
    gradientTo: '#f97316',
    image: ''
  });
  const getDefaultHeaderBackground = () => ({
    type: 'gradient',
    solid: '#f97316',
    gradientFrom: '#ec4899',
    gradientTo: '#eab308',
    image: ''
  });
  const getDefaultHeaderFrieze = () => ({
    enabled: true,
    type: 'gradient',
    solid: '#d97706',
    gradientFrom: '#d97706',
    gradientTo: '#fcd34d'
  });
  const getDefaultFooterBackground = () => ({
    type: 'gradient',
    solid: '#111827',
    gradientFrom: '#111827',
    gradientTo: '#581c87',
    image: ''
  });
  const getDefaultHomeButtonsEffects = () => ({
    variant: 'classic',
    shimmerColor: '#ffffff',
    borderColor: '#facc15',
    glowColor: '#f59e0b',
    disableBorder: false,
    intensity: 70
  });
  const getDefaultSearchBarStyle = () => ({
    variant: 'classic',
    backgroundColor: '#ffffff',
    borderColor: '#e5e7eb',
    borderWidth: 1,
    radius: 999,
    textColor: '#4b5563',
    placeholderColor: '#9ca3af',
    placeholderText: 'Encontre aqui um mundo de diversão...',
    shadowStrength: 20,
    glowColor: '#f59e0b',
    glowStrength: 50,
    hoverScale: 1.01,
    focusScale: 1,
    focusRingColor: '#a855f7',
    focusRingWidth: 2,
    buttonFrom: '#facc15',
    buttonTo: '#f97316',
    buttonIconColor: '#ffffff',
    buttonBorderColor: '#ffffff',
    buttonBorderAlpha: 0.5,
    buttonHoverScale: 1.05,
    buttonActiveScale: 0.98,
    buttonShimmer: true
  });
  const getDefaultHeaderStarsEffect = () => ({
    enabled: true,
    opacity: 20,
    animationSpeed: 'normal', // slow, normal, fast
    image: 'https://www.transparenttextures.com/patterns/stardust.png'
  });
  const getDefaultMainBackground = () => ({
    type: 'gradient',
    solid: '#f0f9ff',
    gradientFrom: '#f0f9ff',
    gradientTo: '#faf5ff',
    image: ''
  });
  const getDefaultTitlesStyle = () => ({
    type: 'gradient',
    solid: '#6b21a8',
    gradientFrom: '#9333ea',
    gradientTo: '#4f46e5',
    baseColor: '#1f2937',
    text: 'Ofertas em Destaque'
  });
  const getDefaultThemeColors = () => ({
    primary: { background: '#7e22ce', text: '#ffffff', hoverBackground: '#6b21a8', hoverText: '#ffffff', borderEnabled: false, borderColor: '#7e22ce' },
    secondary: { background: '#9333ea', text: '#ffffff', hoverBackground: '#7e22ce', hoverText: '#ffffff', borderEnabled: false, borderColor: '#9333ea' },
    accent: { background: '#facc15', text: '#000000', hoverBackground: '#eab308', hoverText: '#000000', borderEnabled: false, borderColor: '#facc15' },
    icons: '#7e22ce',
    links: '#7e22ce',
    sidebarInactiveBackground: '#ffffff',
    helpCenter: {
      heroBackgroundType: 'solid',
      heroBackground: '#581c87',
      heroGradientFrom: '#581c87',
      heroGradientTo: '#7c3aed',
      heroPatternUrl: 'https://www.transparenttextures.com/patterns/stardust.png',
      heroPatternOpacity: 0.1,
      heroTitle: '#ffffff',
      heroSubtitle: '#ddd6fe',
      categoryCardBackgroundType: 'solid',
      categoryCardBackground: '#ffffff',
      categoryCardGradientFrom: '#ffffff',
      categoryCardGradientTo: '#f8fafc',
      categoryCardPatternUrl: '',
      categoryCardPatternOpacity: 0.08,
      categoryCardBorder: '#f3f4f6',
      categoryCardHoverBorder: '#f3e8ff',
      categoryCardActiveBorder: '#a855f7',
      categoryCardTitle: '#1f2937',
      categoryCardTitleHover: '#9333ea',
      categoryCardDescription: '#6b7280',
      ctaGradientFrom: '#111827',
      ctaGradientTo: '#581c87',
      ctaPatternUrl: 'https://www.transparenttextures.com/patterns/cubes.png',
      ctaPatternOpacity: 0.1,
      ctaTitle: '#ffffff',
      ctaText: '#d1d5db',
      whatsappButton: '#22c55e',
      whatsappButtonHover: '#16a34a',
      emailButton: '#7c3aed',
      emailButtonHover: '#6d28d9'
    },
    customerDashboard: {
      activeBackground: '#5c3c92',
      activeText: '#ffffff',
      activeIconBackground: '#38B2AC',
      inactiveBackground: '#ffffff',
      inactiveText: '#4b5563',
      inactiveHoverBackground: '#f9fafb',
      logoutBackground: '#ffffff',
      logoutText: '#374151',
      logoutBorder: '#e5e7eb'
    }
  });

  const [formData, setFormData] = useState({
    headerLogo: '',
    headerBackground: getDefaultHeaderBackground(),
    headerFrieze: getDefaultHeaderFrieze(),
    mainBackground: getDefaultMainBackground(),
    titlesStyle: getDefaultTitlesStyle(),
    themeColors: getDefaultThemeColors(),
    footerLogo: '',
    footerBackground: getDefaultFooterBackground(),
    footerTextColor: '#ffffff',
    navBackground: getDefaultNavBackground(),
    topBarItems: [],
    topBarEnabled: true,
    topBarBackground: getDefaultTopBarBackground(),
    topBarTextColor: getDefaultTopBarTextColor(),
    topBarSpeed: getDefaultTopBarSpeed(),
    navItems: [],
    navHiddenIds: [],
    homeButtonsEffects: getDefaultHomeButtonsEffects(),
    searchBarStyle: getDefaultSearchBarStyle(),
    headerStarsEffect: getDefaultHeaderStarsEffect()
  });
  const [googleOauthSettings, setGoogleOauthSettings] = useState({
    googleOauthEnabled: true,
    googleClientId: '',
    googleSupportEmail: ''
  });
  const [themePreviewHover, setThemePreviewHover] = useState({
    primary: false,
    secondary: false,
    accent: false
  });
  const [topBarBackgroundUploading, setTopBarBackgroundUploading] = useState(false);
  const [navBackgroundUploading, setNavBackgroundUploading] = useState(false);
  const [visualUploading, setVisualUploading] = useState({
    headerLogo: false,
    headerBackground: false,
    navBackground: false,
    mainBackground: false,
    footerLogo: false,
    footerBackground: false,
    instagramIcon: false,
    tiktokIcon: false,
    youtubeIcon: false,
    shopeeIcon: false,
    mercadolivreIcon: false,
    amazonIcon: false
  });
  const [navIconUploading, setNavIconUploading] = useState({});
  const [topBarIconUploading, setTopBarIconUploading] = useState({});
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [blockedDeletion, setBlockedDeletion] = useState(null); // { count, name }
  const normalizeThemeColors = (themeColors) => {
    const defaults = getDefaultThemeColors();
    const source = themeColors || {};
    return {
      ...defaults,
      ...source,
      primary: { ...defaults.primary, ...(source.primary || {}) },
      secondary: { ...defaults.secondary, ...(source.secondary || {}) },
      accent: { ...defaults.accent, ...(source.accent || {}) },
      customerDashboard: { ...defaults.customerDashboard, ...(source.customerDashboard || {}) },
      helpCenter: { ...defaults.helpCenter, ...(source.helpCenter || {}) }
    };
  };

  const visualFieldLabels = {
    headerLogo: 'Logo do Cabeçalho',
    navBackground: 'Fundo da Barra de Navegação',
    mainBackground: 'Fundo Principal',
    footerLogo: 'Logo do Rodapé',
    headerBackground: 'Fundo do Cabeçalho',
    footerBackground: 'Fundo do Rodapé',
    instagramIcon: 'Ícone do Instagram',
    tiktokIcon: 'Ícone do TikTok',
    youtubeIcon: 'Ícone do YouTube',
    shopeeIcon: 'Ícone da Shopee',
    mercadolivreIcon: 'Ícone do Mercado Livre',
    amazonIcon: 'Ícone da Amazon'
  };

  const resolveImageUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('data:')) return url;
    const normalizedUrl = url.replace(/^https?:\/\/(localhost|127\.0\.0\.1):5000/, apiBase);
    if (normalizedUrl !== url) return normalizedUrl;
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    return `${apiBase}${url}`;
  };
  const isIconUrl = (value) => {
    if (!value) return false;
    return value.startsWith('http://') || value.startsWith('https://') || value.startsWith('/');
  };
  const getVisualPath = (value) => {
    if (!value || typeof value !== 'string') return '';
    if (value.startsWith('/uploads/visual/')) return value;
    if (value.includes('/uploads/visual/')) {
      return value.substring(value.indexOf('/uploads/visual/'));
    }
    return '';
  };
  const getNavBackgroundImage = (value) => {
    if (!value) return '';
    if (typeof value === 'string') return value;
    if (typeof value === 'object') return value.image || '';
    return '';
  };
  const updateVisualUploading = (field, value) => {
    setVisualUploading((prev) => ({ ...prev, [field]: value }));
  };
  const updateNavIconUploading = (index, value) => {
    setNavIconUploading((prev) => ({ ...prev, [index]: value }));
  };
  const updateTopBarIconUploading = (index, value) => {
    setTopBarIconUploading((prev) => ({ ...prev, [index]: value }));
  };
  const normalizeTopBarConfig = (value) => {
    if (Array.isArray(value)) return { enabled: true, items: value };
    if (value && typeof value === 'object') {
      const background = value.background && typeof value.background === 'object'
        ? value.background
        : {};
      const items = Array.isArray(value.items)
        ? value.items.map((item) => {
            const iconType = item?.iconType || (isIconUrl(item?.icon) || isIconUrl(item?.iconUrl) ? 'custom' : 'lucide');
            const iconUrl = item?.iconUrl || (isIconUrl(item?.icon) ? item.icon : '');
            const icon = isIconUrl(item?.icon) ? 'Star' : (item?.icon || 'Star');
            return {
              ...item,
              iconType,
              iconUrl,
              icon,
              iconColor: item?.iconColor || '#facc15'
            };
          })
        : [];
      return {
        enabled: value.enabled !== false,
        items,
        background: {
          type: background.type || 'gradient',
          solid: background.solid || '#dc2626',
          gradientFrom: background.gradientFrom || '#dc2626',
          gradientTo: background.gradientTo || '#f97316',
          image: background.image || ''
        },
        textColor: value.textColor || getDefaultTopBarTextColor(),
        speed: Number.isFinite(Number(value.speed)) ? Number(value.speed) : getDefaultTopBarSpeed()
      };
    }
    return { enabled: true, items: [], background: getDefaultTopBarBackground(), textColor: getDefaultTopBarTextColor(), speed: getDefaultTopBarSpeed() };
  };
  const normalizeNavBackground = (value) => {
    if (value && typeof value === 'object') {
      return {
        type: value.type || 'gradient',
        solid: value.solid || '#dc2626',
        gradientFrom: value.gradientFrom || '#dc2626',
        gradientTo: value.gradientTo || '#f97316',
        image: value.image || ''
      };
    }
    if (typeof value === 'string' && value) {
      return { ...getDefaultNavBackground(), type: 'image', image: value };
    }
    return getDefaultNavBackground();
  };

  const normalizeId = (value) => String(value || '').toLowerCase().trim();

  const mergeNavItemsWithCategories = (navItems, categoryList, hiddenList) => {
    const safeCategories = categoryList || [];
    const hiddenIds = new Set((hiddenList || []).map(normalizeId));
    const normalizedItems = (navItems || []).map((item) => {
      const rawId = String(item.id || '').trim();
      const normalizedIdValue = normalizeId(rawId);
      const matchedCategory = normalizedIdValue
        ? safeCategories.find((cat) => {
            const catId = normalizeId(cat.id);
            const catSlug = normalizeId(cat.slug);
            return catId === normalizedIdValue || catSlug === normalizedIdValue;
          })
        : null;
      const normalizedId = matchedCategory ? matchedCategory.slug : rawId;
      const labelValue = item.label && item.label.trim()
        ? item.label.trim()
        : (matchedCategory ? matchedCategory.name.toUpperCase() : item.label);

      return { ...item, id: normalizedId, label: labelValue };
    }).filter((item) => !hiddenIds.has(normalizeId(item.id)));

    const existingIds = new Set(normalizedItems.map((item) => normalizeId(item.id)));
    const missingItems = safeCategories
      .filter((cat) => {
        const catSlug = normalizeId(cat.slug);
        const catId = normalizeId(cat.id);
        return !existingIds.has(catSlug) && !existingIds.has(catId) && !hiddenIds.has(catSlug) && !hiddenIds.has(catId);
      })
      .map((cat) => ({
        icon: '',
        label: cat.name.toUpperCase(),
        id: cat.slug
      }));

    return [...normalizedItems, ...missingItems];
  };

  useEffect(() => {
    // Fetch Backend Settings (Email & Payment)
    const fetchBackendSettings = async () => {
      try {
        const response = await axios.get('/api/settings');
        if (response.data) {
          setGoogleOauthSettings({
            googleOauthEnabled: response.data.googleOauthEnabled !== false,
            googleClientId: response.data.googleClientId || '',
            googleSupportEmail: response.data.googleSupportEmail || ''
          });
          if (response.data.smtp_host) {
            setEmailSettings({
                ...response.data,
                smtp_pass: '', // Don't show password
                newsletter_smtp_pass: '', // Don't show password
                orders_smtp_pass: '' // Don't show password
            });
          }
          if (response.data.mp_public_key || response.data.mp_access_token) {
            setPaymentSettings({
              mp_public_key: response.data.mp_public_key || '',
              mp_access_token: response.data.mp_access_token || '' // We might want to mask this too if needed, but for now show it or handle like pass
            });
          }
        }
      } catch (error) {
        console.error("Erro ao buscar configurações do backend:", error);
      }
    };
    fetchBackendSettings();

    if (settings) {
      const topBarConfig = normalizeTopBarConfig(settings.topBarItems);
      setFormData({
        ...settings,
        siteName: settings.siteName || 'BibiMix',
    contactEmail: settings.contactEmail || 'contato@bibimix.com.br',
    headerLogo: settings.headerLogo || '',
        headerBackground: settings.headerBackground || getDefaultHeaderBackground(),
        headerFrieze: settings.headerFrieze || getDefaultHeaderFrieze(),
        mainBackground: settings.mainBackground || getDefaultMainBackground(),
        navBackground: normalizeNavBackground(settings.navBackground),
        footerLogo: settings.footerLogo || '',
        footerBackground: settings.footerBackground || getDefaultFooterBackground(),
        footerTextColor: settings.footerTextColor || '#ffffff',
        instagramIcon: settings.instagramIcon || '',
        tiktokIcon: settings.tiktokIcon || '',
        youtubeIcon: settings.youtubeIcon || '',
        shopeeIcon: settings.shopeeIcon || '',
        mercadolivreIcon: settings.mercadolivreIcon || '',
        amazonIcon: settings.amazonIcon || '',
        topBarItems: topBarConfig.items,
        topBarEnabled: topBarConfig.enabled,
        topBarBackground: topBarConfig.background || getDefaultTopBarBackground(),
        topBarTextColor: topBarConfig.textColor || getDefaultTopBarTextColor(),
        topBarSpeed: Number.isFinite(Number(topBarConfig.speed)) ? Number(topBarConfig.speed) : getDefaultTopBarSpeed(),
        navItems: mergeNavItemsWithCategories(settings.navItems || [], categories, settings.navHiddenIds || []),
        navHiddenIds: settings.navHiddenIds || [],
        homeButtonsEffects: settings.homeButtonsEffects || getDefaultHomeButtonsEffects(),
        searchBarStyle: settings.searchBarStyle || getDefaultSearchBarStyle(),
        headerStarsEffect: settings.headerStarsEffect || getDefaultHeaderStarsEffect(),
        titlesStyle: settings.titlesStyle || getDefaultTitlesStyle(),
        themeColors: normalizeThemeColors(settings.themeColors)
      });
    }
  }, [settings, categories]);

  // --- Handlers for Nav Items ---
  const handleNavAddItem = () => {
    setFormData({
      ...formData,
      navItems: [...formData.navItems, { icon: '', label: '', id: `nav-${Date.now()}` }]
    });
  };

  const handleNavRemoveItem = async (index) => {
    const target = formData.navItems[index];
    const targetId = normalizeId(target?.id);
    const matchedCategory = targetId
      ? (categories || []).find((cat) => {
          const catId = normalizeId(cat.id);
          const catSlug = normalizeId(cat.slug);
          return catId === targetId || catSlug === targetId;
        })
      : null;
    
    // Check for associated products before removing
    if (target.id) {
      try {
        const { data } = await axios.get(`${apiBase}/api/products/categories/check-usage/${encodeURIComponent(target.id)}`);
        if (data.inUse) {
          // Trigger the nice blocked modal instead of alert
          setBlockedDeletion({
            count: data.count,
            name: target.label || 'Item do Menu'
          });
          setConfirmDelete(null); 
          return;
        }
      } catch (error) {
        console.error("Erro ao verificar categoria:", error);
        if (!confirm("Não foi possível verificar se há produtos nesta categoria. Deseja forçar a exclusão do menu?")) {
          setConfirmDelete(null);
          return;
        }
      }
    }

    const previousPath = getVisualPath(target?.icon);
    const newItems = formData.navItems.filter((_, i) => i !== index);
    const hiddenIds = new Set((formData.navHiddenIds || []).map(normalizeId));
    if (matchedCategory?.slug) {
      hiddenIds.add(normalizeId(matchedCategory.slug));
    }
    setFormData({ ...formData, navItems: newItems, navHiddenIds: Array.from(hiddenIds) });
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover ícone:', error);
      }
    }
  };

  const handleNavItemChange = (index, field, value) => {
    const newItems = [...formData.navItems];
    newItems[index] = { ...newItems[index], [field]: value };
    if (field === 'id') {
      const targetId = normalizeId(value);
      const nextHidden = (formData.navHiddenIds || []).filter((id) => normalizeId(id) !== targetId);
      setFormData({ ...formData, navItems: newItems, navHiddenIds: nextHidden });
      return;
    }
    setFormData({ ...formData, navItems: newItems });
  };

  const saveNavSettings = async () => {
    const nextSettings = {
      ...settings,
      navItems: formData.navItems,
      navHiddenIds: formData.navHiddenIds || [],
      navBackground: formData.navBackground || getDefaultNavBackground(),
      headerFrieze: formData.headerFrieze || getDefaultHeaderFrieze()
    };
    await updateSettings(nextSettings);
    const previousPath = getVisualPath(getNavBackgroundImage(settings?.navBackground));
    const nextPath = getVisualPath(getNavBackgroundImage(nextSettings.navBackground));
    if (previousPath && previousPath !== nextPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover imagem:', error);
      }
    }
  };

  const updateFooterBackground = (value) => {
    setFormData((prev) => {
      const currentBg = prev.footerBackground;
      const normalizedBg = (typeof currentBg === 'string')
        ? { ...getDefaultFooterBackground(), image: currentBg, type: currentBg ? 'image' : 'gradient' }
        : { ...getDefaultFooterBackground(), ...(currentBg || {}) };

      return {
        ...prev,
        footerBackground: {
          ...normalizedBg,
          ...value
        }
      };
    });
  };

  const handleFooterBackgroundUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      alert('Arquivo muito grande. Limite 20MB.');
      event.target.value = '';
      return;
    }
    const bg = formData.footerBackground;
    const normalizedBg = (typeof bg === 'string')
      ? { ...getDefaultFooterBackground(), image: bg }
      : { ...getDefaultFooterBackground(), ...(bg || {}) };
      
    const previousPath = getVisualPath(normalizedBg.image);
    updateVisualUploading('footerBackground', true);
    try {
      const imageUrl = await uploadVisualFile('footerBackground', file);
      updateFooterBackground({ image: imageUrl, type: 'image' });
      if (previousPath && previousPath !== imageUrl) {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Erro ao enviar imagem.');
    } finally {
      updateVisualUploading('footerBackground', false);
      event.target.value = '';
    }
  };

  const handleFooterBackgroundRemove = async () => {
    const bg = formData.footerBackground;
    const normalizedBg = (typeof bg === 'string')
      ? { ...getDefaultFooterBackground(), image: bg }
      : { ...getDefaultFooterBackground(), ...(bg || {}) };

    const previousPath = getVisualPath(normalizedBg.image);
    updateFooterBackground({ image: '' });
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover imagem:', error);
      }
    }
  };

  const updateMainBackground = (value) => {
    setFormData((prev) => {
      const currentBg = prev.mainBackground;
      const normalizedBg = (typeof currentBg === 'string')
        ? { ...getDefaultMainBackground(), image: currentBg, type: currentBg ? 'image' : 'gradient' }
        : { ...getDefaultMainBackground(), ...(currentBg || {}) };

      return {
        ...prev,
        mainBackground: {
          ...normalizedBg,
          ...value
        }
      };
    });
  };

  const updateTitlesStyle = (value) => {
    setFormData((prev) => ({
      ...prev,
      titlesStyle: {
        ...prev.titlesStyle,
        ...value
      }
    }));
  };

  const updateThemeColors = (section, key, value) => {
    setFormData((prev) => {
      const currentTheme = normalizeThemeColors(prev.themeColors);
      
      if (section === 'icons' || section === 'links' || section === 'sidebarHoverText' || section === 'sidebarInactiveBackground') {
        return {
          ...prev,
          themeColors: {
            ...currentTheme,
            [section]: value
          }
        };
      }

      return {
        ...prev,
        themeColors: {
          ...currentTheme,
          [section]: {
            ...currentTheme[section],
            [key]: value
          }
        }
      };
    });
  };

  const handleMainBackgroundUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      alert('Arquivo muito grande. Limite 20MB.');
      event.target.value = '';
      return;
    }
    const bg = formData.mainBackground;
    const normalizedBg = (typeof bg === 'string')
      ? { ...getDefaultMainBackground(), image: bg }
      : { ...getDefaultMainBackground(), ...(bg || {}) };
      
    const previousPath = getVisualPath(normalizedBg.image);
    updateVisualUploading('mainBackground', true);
    try {
      const imageUrl = await uploadVisualFile('mainBackground', file);
      updateMainBackground({ image: imageUrl, type: 'image' });
      if (previousPath && previousPath !== imageUrl) {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Erro ao enviar imagem.');
    } finally {
      updateVisualUploading('mainBackground', false);
      event.target.value = '';
    }
  };

  const handleMainBackgroundRemove = async () => {
    const bg = formData.mainBackground;
    const normalizedBg = (typeof bg === 'string')
      ? { ...getDefaultMainBackground(), image: bg }
      : { ...getDefaultMainBackground(), ...(bg || {}) };

    const previousPath = getVisualPath(normalizedBg.image);
    updateMainBackground({ image: '' });
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover imagem:', error);
      }
    }
  };
  const handleNavIconUpload = async (index, event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      alert('Arquivo muito grande. Limite 20MB.');
      event.target.value = '';
      return;
    }
    const previousPath = getVisualPath(formData.navItems[index]?.icon);
    updateNavIconUploading(index, true);
    try {
      const imageUrl = await uploadVisualFile('nav-icon', file);
      const newItems = [...formData.navItems];
      newItems[index] = { ...newItems[index], icon: imageUrl };
      setFormData({ ...formData, navItems: newItems });
      if (previousPath && previousPath !== imageUrl) {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Erro ao enviar imagem.');
    } finally {
      updateNavIconUploading(index, false);
      event.target.value = '';
    }
  };
  const handleNavIconRemove = async (index) => {
    const previousPath = getVisualPath(formData.navItems[index]?.icon);
    const newItems = [...formData.navItems];
    newItems[index] = { ...newItems[index], icon: '' };
    setFormData({ ...formData, navItems: newItems });
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover ícone:', error);
      }
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    try {
      if (confirmDelete.type === 'visual') {
        await handleVisualRemove(confirmDelete.field);
      }
      if (confirmDelete.type === 'navIcon') {
        await handleNavIconRemove(confirmDelete.index);
      }
      if (confirmDelete.type === 'topBarIcon') {
        await handleTopBarIconRemove(confirmDelete.index);
      }
      if (confirmDelete.type === 'navItem') {
        await handleNavRemoveItem(confirmDelete.index);
      }
      if (confirmDelete.type === 'topBarItem') {
        await handleRemoveItem(confirmDelete.index);
      }
    } finally {
      setConfirmDelete(null);
    }
  };

  // --- Handlers for Top Bar Items ---
  const handleAddItem = () => {
    setFormData({
      ...formData,
      topBarItems: [...formData.topBarItems, { icon: 'Star', text: '', iconType: 'lucide', iconColor: '#facc15', iconUrl: '' }]
    });
  };

  const handleRemoveItem = async (index) => {
    const previousPath = getVisualPath(formData.topBarItems[index]?.iconUrl);
    const newItems = formData.topBarItems.filter((_, i) => i !== index);
    setFormData({ ...formData, topBarItems: newItems });
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover ícone:', error);
      }
    }
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...formData.topBarItems];
    newItems[index] = { ...newItems[index], [field]: value };
    setFormData({ ...formData, topBarItems: newItems });
  };
  const handleTopBarIconUpload = async (index, event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      alert('Arquivo muito grande. Limite 20MB.');
      event.target.value = '';
      return;
    }
    const previousPath = getVisualPath(formData.topBarItems[index]?.iconUrl);
    updateTopBarIconUploading(index, true);
    try {
      const imageUrl = await uploadVisualFile('topbar-icon', file);
      const newItems = [...formData.topBarItems];
      newItems[index] = { ...newItems[index], iconUrl: imageUrl, iconType: 'custom' };
      setFormData({ ...formData, topBarItems: newItems });
      if (previousPath && previousPath !== imageUrl) {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Erro ao enviar imagem.');
    } finally {
      updateTopBarIconUploading(index, false);
      event.target.value = '';
    }
  };
  const handleTopBarIconRemove = async (index) => {
    const previousPath = getVisualPath(formData.topBarItems[index]?.iconUrl);
    const newItems = [...formData.topBarItems];
    newItems[index] = { ...newItems[index], iconUrl: '', iconType: 'lucide' };
    setFormData({ ...formData, topBarItems: newItems });
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover ícone:', error);
      }
    }
  };
  const updateTopBarBackground = (value) => {
    setFormData((prev) => ({
      ...prev,
      topBarBackground: {
        ...getDefaultTopBarBackground(),
        ...(prev.topBarBackground || {}),
        ...value
      }
    }));
  };
  const handleTopBarBackgroundUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      alert('Arquivo muito grande. Limite 20MB.');
      event.target.value = '';
      return;
    }
    const previousPath = getVisualPath(formData.topBarBackground?.image);
    setTopBarBackgroundUploading(true);
    try {
      const imageUrl = await uploadVisualFile('topbar-background', file);
      updateTopBarBackground({ image: imageUrl });
      if (previousPath && previousPath !== imageUrl) {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Erro ao enviar imagem.');
    } finally {
      setTopBarBackgroundUploading(false);
      event.target.value = '';
    }
  };
  const handleTopBarBackgroundRemove = async () => {
    const previousPath = getVisualPath(formData.topBarBackground?.image);
    updateTopBarBackground({ image: '' });
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover imagem:', error);
      }
    }
  };
  const updateNavBackground = (value) => {
    setFormData((prev) => {
      const currentBg = prev.navBackground;
      const normalizedBg = (typeof currentBg === 'string')
        ? { ...getDefaultNavBackground(), image: currentBg, type: currentBg ? 'image' : 'gradient' }
        : { ...getDefaultNavBackground(), ...(currentBg || {}) };

      return {
        ...prev,
        navBackground: {
          ...normalizedBg,
          ...value
        }
      };
    });
  };
  const handleNavBackgroundUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      alert('Arquivo muito grande. Limite 20MB.');
      event.target.value = '';
      return;
    }
    const previousPath = getVisualPath(formData.navBackground?.image);
    setNavBackgroundUploading(true);
    try {
      const imageUrl = await uploadVisualFile('navBackground', file);
      updateNavBackground({ image: imageUrl, type: 'image' });
      if (previousPath && previousPath !== imageUrl) {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Erro ao enviar imagem.');
    } finally {
      setNavBackgroundUploading(false);
      event.target.value = '';
    }
  };
  const handleNavBackgroundRemove = async () => {
    const previousPath = getVisualPath(formData.navBackground?.image);
    updateNavBackground({ image: '' });
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover imagem:', error);
      }
    }
  };

  const updateHeaderBackground = (value) => {
    setFormData((prev) => {
      const currentBg = prev.headerBackground;
      const normalizedBg = (typeof currentBg === 'string')
        ? { ...getDefaultHeaderBackground(), image: currentBg, type: currentBg ? 'image' : 'gradient' }
        : { ...getDefaultHeaderBackground(), ...(currentBg || {}) };

      return {
        ...prev,
        headerBackground: {
          ...normalizedBg,
          ...value
        }
      };
    });
  };
  const updateHomeButtonsEffects = (value) => {
    setFormData((prev) => ({
      ...prev,
      homeButtonsEffects: {
        ...getDefaultHomeButtonsEffects(),
        ...(prev.homeButtonsEffects || {}),
        ...value
      }
    }));
  };
  const updateSearchBarStyle = (value) => {
    setFormData((prev) => ({
      ...prev,
      searchBarStyle: {
        ...getDefaultSearchBarStyle(),
        ...(prev.searchBarStyle || {}),
        ...value
      }
    }));
  };

  const updateHeaderStarsEffect = (changes) => {
    setFormData(prev => ({
      ...prev,
      headerStarsEffect: {
        ...getDefaultHeaderStarsEffect(),
        ...(prev.headerStarsEffect || {}),
        ...changes
      }
    }));
  };

  const handleHeaderBackgroundUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      alert('Arquivo muito grande. Limite 20MB.');
      event.target.value = '';
      return;
    }
    const bg = formData.headerBackground;
    const normalizedBg = (typeof bg === 'string')
      ? { ...getDefaultHeaderBackground(), image: bg }
      : { ...getDefaultHeaderBackground(), ...(bg || {}) };
      
    const previousPath = getVisualPath(normalizedBg.image);
    updateVisualUploading('headerBackground', true);
    try {
      const imageUrl = await uploadVisualFile('headerBackground', file);
      updateHeaderBackground({ image: imageUrl, type: 'image' });
      if (previousPath && previousPath !== imageUrl) {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Erro ao enviar imagem.');
    } finally {
      updateVisualUploading('headerBackground', false);
      event.target.value = '';
    }
  };

  const handleHeaderBackgroundRemove = async () => {
    const bg = formData.headerBackground;
    const normalizedBg = (typeof bg === 'string')
      ? { ...getDefaultHeaderBackground(), image: bg }
      : { ...getDefaultHeaderBackground(), ...(bg || {}) };

    const previousPath = getVisualPath(normalizedBg.image);
    updateHeaderBackground({ image: '' });
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover imagem:', error);
      }
    }
  };


  const saveTopBarSettings = () => {
    updateSettings({ 
      ...settings, 
      topBarItems: { 
        enabled: formData.topBarEnabled !== false, 
        items: formData.topBarItems,
        background: formData.topBarBackground || getDefaultTopBarBackground(),
        textColor: formData.topBarTextColor || getDefaultTopBarTextColor(),
        speed: Number.isFinite(Number(formData.topBarSpeed)) ? Number(formData.topBarSpeed) : getDefaultTopBarSpeed()
      } 
    });
  };

  // --- Handlers for Visual Settings ---
  const uploadVisualFile = async (field, file) => {
    const payload = new FormData();
    payload.append('image', file);
    payload.append('type', field);
    const response = await axios.post('/api/upload/visual', payload, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    if (!response.data?.success) {
      throw new Error('Falha no upload');
    }
    return response.data.imageUrl;
  };
  const handleVisualUpload = async (field, event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      alert('Arquivo muito grande. Limite 20MB.');
      event.target.value = '';
      return;
    }
    const previousPath = getVisualPath(formData[field]);
    updateVisualUploading(field, true);
    try {
      const imageUrl = await uploadVisualFile(field, file);
      setFormData((prev) => ({ ...prev, [field]: imageUrl }));
      if (previousPath && previousPath !== imageUrl) {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Erro ao enviar imagem.');
    } finally {
      updateVisualUploading(field, false);
      event.target.value = '';
    }
  };
  const handleVisualRemove = async (field) => {
    const previousPath = getVisualPath(formData[field]);
    setFormData((prev) => ({ ...prev, [field]: '' }));
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover imagem:', error);
      }
    }
  };
  const cleanupVisualFiles = async (nextSettings) => {
    const fields = ['headerLogo', 'headerBackground', 'navBackground', 'footerLogo'];
    const deletions = fields.map((field) => {
      const previous = getVisualPath(getNavBackgroundImage(settings?.[field]));
      const next = getVisualPath(getNavBackgroundImage(nextSettings[field]));
      if (previous && previous !== next) {
        return axios.delete('/api/upload/visual', { data: { path: previous } });
      }
      return null;
    }).filter(Boolean);
    if (deletions.length) {
      await Promise.allSettled(deletions);
    }
  };
  const saveVisualSettings = async () => {
    const nextSettings = {
      ...settings,
      siteName: formData.siteName,
      contactEmail: formData.contactEmail,
      headerLogo: formData.headerLogo,
      headerBackground: formData.headerBackground,
      headerFrieze: formData.headerFrieze,
      mainBackground: formData.mainBackground,
      navBackground: formData.navBackground,
      footerLogo: formData.footerLogo,
      footerBackground: formData.footerBackground,
      footerTextColor: formData.footerTextColor,
      scrollbar: formData.scrollbar,
      homeButtonsEffects: formData.homeButtonsEffects,
      searchBarStyle: formData.searchBarStyle,
      headerStarsEffect: formData.headerStarsEffect,
      titlesStyle: formData.titlesStyle,
      themeColors: formData.themeColors,
      instagramIcon: formData.instagramIcon,
      tiktokIcon: formData.tiktokIcon,
      youtubeIcon: formData.youtubeIcon,
      shopeeIcon: formData.shopeeIcon,
      mercadolivreIcon: formData.mercadolivreIcon,
      amazonIcon: formData.amazonIcon
    };
    await updateSettings(nextSettings);
    // await cleanupVisualFiles(nextSettings); // Desabilitado para evitar remoção acidental de arquivos que ainda podem estar em uso ou referenciados de outra forma
    setFormData((prev) => ({
      ...prev,
      headerLogo: nextSettings.headerLogo || '',
      headerBackground: nextSettings.headerBackground || getDefaultHeaderBackground(),
      headerFrieze: nextSettings.headerFrieze || getDefaultHeaderFrieze(),
      mainBackground: nextSettings.mainBackground || getDefaultMainBackground(),
      navBackground: nextSettings.navBackground || getDefaultNavBackground(),
      footerLogo: nextSettings.footerLogo || '',
      footerBackground: nextSettings.footerBackground || getDefaultFooterBackground(),
      footerTextColor: nextSettings.footerTextColor || '#ffffff',
      homeButtonsEffects: nextSettings.homeButtonsEffects || getDefaultHomeButtonsEffects(),
      searchBarStyle: nextSettings.searchBarStyle || getDefaultSearchBarStyle(),
      headerStarsEffect: nextSettings.headerStarsEffect || getDefaultHeaderStarsEffect(),
      instagramIcon: nextSettings.instagramIcon || '',
      tiktokIcon: nextSettings.tiktokIcon || '',
      youtubeIcon: nextSettings.youtubeIcon || '',
      shopeeIcon: nextSettings.shopeeIcon || '',
      mercadolivreIcon: nextSettings.mercadolivreIcon || '',
      amazonIcon: nextSettings.amazonIcon || ''
    }));
  };

  // --- Handlers for Email Settings ---
  const testEmailSettings = async (type = 'transactional') => {
    if (type === 'transactional') setTestingEmail(true);
    else if (type === 'newsletter') setTestingNewsletterEmail(true);
    else if (type === 'orders') setTestingOrderEmail(true);

    try {
        const payload = { ...emailSettings, type };
        const response = await axios.post('/api/settings/test-email', payload);
        alert(response.data.message || "Sucesso! E-mail de teste enviado.");
    } catch (error) {
        console.error("Erro no teste de email:", error);
        alert(error.response?.data?.message || "Erro ao testar configurações.");
    } finally {
        if (type === 'transactional') setTestingEmail(false);
        else if (type === 'newsletter') setTestingNewsletterEmail(false);
        else if (type === 'orders') setTestingOrderEmail(false);
    }
  };

  const saveEmailSettings = async (sectionName = 'e-mail') => {
    try {
        const fullPayload = {
          ...settings,
          ...formData,
          ...emailSettings,
          ...paymentSettings,
          siteName: settings?.siteName || 'BibiMix',
          contactEmail: settings?.contactEmail || 'contato@bibimix.com.br'
        };
        await axios.put('/api/settings', fullPayload);
        alert(`Configurações de ${sectionName} salvas com sucesso!`);
    } catch (error) {
        console.error("Erro ao salvar configurações de email:", error);
        alert("Erro ao salvar configurações de email.");
    }
  };

  const savePaymentSettings = async () => {
    try {
      const fullPayload = {
        ...settings,
        ...formData,
        ...emailSettings,
        ...paymentSettings,
        siteName: settings?.siteName || 'BibiMix',
        contactEmail: settings?.contactEmail || 'contato@bibimix.com.br'
      };
      await axios.put('/api/settings', fullPayload);
      alert('Configurações de pagamento salvas com sucesso!');
    } catch (error) {
      console.error("Erro ao salvar configurações de pagamento:", error);
      alert("Erro ao salvar configurações de pagamento.");
    }
  };

  const saveGoogleOauthSettings = async () => {
    setSavingGoogleOauth(true);
    try {
      const fullPayload = {
        ...settings,
        ...formData,
        ...emailSettings,
        ...paymentSettings,
        ...googleOauthSettings,
        siteName: settings?.siteName || 'BibiMix',
        contactEmail: settings?.contactEmail || 'contato@bibimix.com.br'
      };
      await axios.put('/api/settings', fullPayload);
      alert('Configurações do Google OAuth salvas com sucesso!');
    } catch (error) {
      console.error('Erro ao salvar configurações do Google OAuth:', error);
      alert(error.response?.data?.message || 'Erro ao salvar configurações do Google OAuth.');
    } finally {
      setSavingGoogleOauth(false);
    }
  };

  const adminAuthConfig = () => {
    const token = sessionStorage.getItem('bibiMixAdminToken');
    return token ? { headers: { Authorization: `Bearer ${token}` } } : {};
  };

  const fetchTrustedIps = async () => {
    setLoadingTrustedIps(true);
    try {
      const response = await axios.get('/api/auth/admin/trusted-ips', adminAuthConfig());
      setTrustedIps(response.data?.trustedIps || []);
    } catch (error) {
      console.error('Erro ao buscar IPs confiáveis:', error);
      if (error.response?.status === 401 || error.response?.status === 403) {
        alert('Sessão admin expirou. Faça login novamente para gerenciar IPs confiáveis.');
        return;
      }
      alert(error.response?.data?.message || 'Não foi possível carregar os IPs confiáveis.');
    } finally {
      setLoadingTrustedIps(false);
    }
  };

  const revokeTrustedIp = async (trustedIpId) => {
    if (!window.confirm('Tem certeza que deseja remover este IP confiável? O próximo acesso nesse IP vai exigir 2FA.')) return;
    setRevokingTrustedIpId(trustedIpId);
    try {
      await axios.delete(`/api/auth/admin/trusted-ips/${trustedIpId}`, adminAuthConfig());
      await fetchTrustedIps();
    } catch (error) {
      console.error('Erro ao revogar IP confiável:', error);
      alert(error.response?.data?.message || 'Não foi possível remover o IP confiável.');
    } finally {
      setRevokingTrustedIpId(null);
    }
  };

  const revokeAllTrustedIps = async () => {
    if (!window.confirm('Revogar todos os IPs confiáveis? Todos os próximos logins vão exigir 2FA.')) return;
    setRevokingAllTrustedIps(true);
    try {
      await axios.delete('/api/auth/admin/trusted-ips', adminAuthConfig());
      await fetchTrustedIps();
    } catch (error) {
      console.error('Erro ao revogar todos os IPs confiáveis:', error);
      alert(error.response?.data?.message || 'Não foi possível revogar os IPs confiáveis.');
    } finally {
      setRevokingAllTrustedIps(false);
    }
  };

  useEffect(() => {
    if (activeSection === 'security') {
      fetchTrustedIps();
    }
  }, [activeSection]);

  const topBarBackground = formData.topBarBackground || getDefaultTopBarBackground();
  const topBarBackgroundType = topBarBackground.type || 'gradient';
  const topBarTextColor = formData.topBarTextColor || getDefaultTopBarTextColor();
  const topBarSpeed = Number.isFinite(Number(formData.topBarSpeed))
    ? Number(formData.topBarSpeed)
    : getDefaultTopBarSpeed();
  const homeButtonsEffects = formData.homeButtonsEffects || getDefaultHomeButtonsEffects();
  const homeButtonsEffectsIntensity = Number.isFinite(Number(homeButtonsEffects.intensity))
    ? Number(homeButtonsEffects.intensity)
    : getDefaultHomeButtonsEffects().intensity;
  const searchBarStyle = formData.searchBarStyle || getDefaultSearchBarStyle();
  const headerStarsEffect = formData.headerStarsEffect || getDefaultHeaderStarsEffect();
  const topBarBackgroundPreviewStyle = topBarBackgroundType === 'image'
    ? {
        backgroundImage: topBarBackground.image
          ? `url(${resolveImageUrl(topBarBackground.image)})`
          : `linear-gradient(90deg, ${getDefaultTopBarBackground().gradientFrom}, ${getDefaultTopBarBackground().gradientTo})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }
    : topBarBackgroundType === 'solid'
      ? { backgroundColor: topBarBackground.solid || '#dc2626' }
      : { backgroundImage: `linear-gradient(90deg, ${topBarBackground.gradientFrom || '#dc2626'}, ${topBarBackground.gradientTo || '#f97316'})` };

  const renderContent = () => {
    switch (activeSection) {
      case 'payment':
        return (
          <motion.div 
            key="payment"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800"
          >
            <div className="flex items-center justify-between border-b pb-4 dark:border-gray-800">
                <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100">Pagamento (Mercado Pago)</h3>
            </div>
            
            <div className="grid grid-cols-1 gap-6">
                <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 dark:bg-blue-900/10 dark:border-blue-900/30">
                    <p className="text-sm text-blue-800 dark:text-blue-200">
                        Insira as credenciais do Mercado Pago para habilitar o Checkout Bricks.
                        <br/>
                        Você pode obter essas chaves no painel de desenvolvedor do Mercado Pago.
                    </p>
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Public Key (Chave Pública)</label>
                    <input 
                        type="text" 
                        value={paymentSettings.mp_public_key}
                        onChange={(e) => setPaymentSettings({...paymentSettings, mp_public_key: e.target.value})}
                        className="w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                        placeholder="TEST-..."
                    />
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Access Token (Token de Acesso)</label>
                    <div className="relative">
                        <input 
                            type="password" 
                            value={paymentSettings.mp_access_token}
                            onChange={(e) => setPaymentSettings({...paymentSettings, mp_access_token: e.target.value})}
                            className="w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="TEST-..."
                        />
                    </div>
                    <p className="text-xs text-gray-500 mt-1 dark:text-gray-400">
                        O token de acesso é mantido seguro e nunca é exposto no frontend.
                    </p>
                </div>

                <div className="pt-4 flex justify-end">
                    <Button onClick={savePaymentSettings} className="bg-theme-primary hover:bg-theme-primary-dark text-theme-primary-foreground">
                        <Save className="w-4 h-4 mr-2" />
                        Salvar Configurações
                    </Button>
                </div>
            </div>

          </motion.div>
        );

      case 'categories':
        return (
          <motion.div
            key="categories"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <CategoryManager />
          </motion.div>
        );

      case 'banners':
        return (
          <motion.div
            key="banners"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <BannersManager />
          </motion.div>
        );

      case 'search_trends':
        return (
          <motion.div
            key="search_trends"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <SearchTrendsManager />
          </motion.div>
        );

      case 'nav':
        return (
          <motion.div 
            key="nav"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            {/* Card 1: Aparência */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-4 dark:text-gray-100 dark:border-gray-800">Aparência da Barra</h3>
              
              {(() => {
                const bg = formData.navBackground;
                const normalizedBg = (typeof bg === 'string')
                  ? { ...getDefaultNavBackground(), image: bg, type: bg ? 'image' : 'gradient' }
                  : { ...getDefaultNavBackground(), ...(bg || {}) };
                const bgType = normalizedBg.type || 'gradient';

                return (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">Fundo da Barra de Navegação</label>
                      <select
                        value={bgType}
                        onChange={(e) => updateNavBackground({ type: e.target.value })}
                        className="w-full sm:w-64 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                      >
                        <option value="image">Imagem</option>
                        <option value="solid">Cor sólida</option>
                        <option value="gradient">Gradiente</option>
                      </select>
                    </div>

                    {bgType === 'image' && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/10 to-white text-theme-primary dark:from-theme-primary/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark ${navBackgroundUploading ? 'opacity-60 pointer-events-none' : 'hover:from-theme-primary/20 hover:to-white hover:border-theme-primary/50 dark:hover:from-theme-primary/30 dark:hover:to-gray-900'}`}>
                            <Upload className="w-3.5 h-3.5" />
                            {navBackgroundUploading ? 'Enviando...' : 'Selecionar'}
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={handleNavBackgroundUpload}
                              disabled={navBackgroundUploading}
                            />
                          </label>
                          {normalizedBg.image && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={handleNavBackgroundRemove}
                              className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                            >
                              <X className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        </div>
                        {normalizedBg.image && (
                          <div className="mt-2 p-4 rounded-lg flex justify-center h-32 items-center bg-cover bg-center" style={{ backgroundImage: `url(${resolveImageUrl(normalizedBg.image)})` }}>
                          </div>
                        )}
                      </div>
                    )}

                    {bgType === 'solid' && (
                      <div className="flex items-center gap-4">
                        <label className="text-sm text-gray-600 dark:text-gray-300">Cor</label>
                        <input
                          type="color"
                          value={normalizedBg.solid || '#dc2626'}
                          onChange={(e) => updateNavBackground({ solid: e.target.value })}
                          className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                        />
                      </div>
                    )}

                    {bgType === 'gradient' && (
                      <div className="flex flex-wrap items-center gap-4">
                        <div className="flex items-center gap-2">
                          <label className="text-sm text-gray-600 dark:text-gray-300">Cor 1</label>
                          <input
                            type="color"
                            value={normalizedBg.gradientFrom || '#dc2626'}
                            onChange={(e) => updateNavBackground({ gradientFrom: e.target.value })}
                            className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <label className="text-sm text-gray-600 dark:text-gray-300">Cor 2</label>
                          <input
                            type="color"
                            value={normalizedBg.gradientTo || '#f97316'}
                            onChange={(e) => updateNavBackground({ gradientTo: e.target.value })}
                            className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="pt-4 border-t dark:border-gray-800">
                <div className="flex items-center justify-between mb-4">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200">Frizo (Divisor)</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={formData.headerFrieze?.enabled !== false}
                      onChange={(e) => setFormData(prev => ({ ...prev, headerFrieze: { ...prev.headerFrieze, enabled: e.target.checked } }))}
                      className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer"
                    />
                    <span className="text-sm text-gray-600 dark:text-gray-400">Exibir</span>
                  </div>
                </div>
                
                {(formData.headerFrieze?.enabled !== false) && (
                  <div className="space-y-4 p-4 bg-gray-50 rounded-lg dark:bg-gray-800/50 border dark:border-gray-800">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <label className="text-sm text-gray-600 dark:text-gray-400 w-24">Tipo</label>
                        <select
                          value={formData.headerFrieze?.type || 'gradient'}
                          onChange={(e) => setFormData(prev => ({ ...prev, headerFrieze: { ...prev.headerFrieze, type: e.target.value } }))}
                          className="w-full sm:w-64 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        >
                          <option value="solid">Cor sólida</option>
                          <option value="gradient">Gradiente</option>
                        </select>
                      </div>

                      {formData.headerFrieze?.type === 'solid' && (
                        <div className="flex items-center gap-4">
                          <label className="text-sm text-gray-600 dark:text-gray-300 w-24">Cor</label>
                          <input
                            type="color"
                            value={formData.headerFrieze?.solid || '#d97706'}
                            onChange={(e) => setFormData(prev => ({ ...prev, headerFrieze: { ...prev.headerFrieze, solid: e.target.value } }))}
                            className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                          />
                        </div>
                      )}

                      {(formData.headerFrieze?.type === 'gradient' || !formData.headerFrieze?.type) && (
                        <div className="flex flex-wrap items-center gap-4">
                          <div className="flex items-center gap-2">
                            <label className="text-sm text-gray-600 dark:text-gray-300">Cor Inicial</label>
                            <input
                              type="color"
                              value={formData.headerFrieze?.gradientFrom || '#d97706'}
                              onChange={(e) => setFormData(prev => ({ ...prev, headerFrieze: { ...prev.headerFrieze, gradientFrom: e.target.value } }))}
                              className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <label className="text-sm text-gray-600 dark:text-gray-300">Cor Final</label>
                            <input
                              type="color"
                              value={formData.headerFrieze?.gradientTo || '#fcd34d'}
                              onChange={(e) => setFormData(prev => ({ ...prev, headerFrieze: { ...prev.headerFrieze, gradientTo: e.target.value } }))}
                              className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                            />
                          </div>
                        </div>
                      )}

                      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mt-4 border-t pt-4 border-gray-200 dark:border-gray-700">
                        <label className="text-sm text-gray-600 dark:text-gray-400 w-24">Espessura</label>
                        <div className="flex items-center gap-4 flex-1">
                          <input
                            type="range"
                            min="1"
                            max="20"
                            step="1"
                            value={formData.headerFrieze?.height || 4}
                            onChange={(e) => setFormData(prev => ({ ...prev, headerFrieze: { ...prev.headerFrieze, ...prev.headerFrieze, height: Number(e.target.value) } }))}
                            className="w-full max-w-[200px] accent-theme-primary cursor-pointer"
                          />
                          <span className="text-sm font-medium text-gray-700 dark:text-gray-300 w-12 text-center bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded px-2 py-1">
                            {formData.headerFrieze?.height || 4}px
                          </span>
                        </div>
                      </div>
                  </div>
                )}
              </div>
            </div>

            {/* Card 2: Itens */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <div className="flex items-center justify-between border-b pb-4 dark:border-gray-800">
                  <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100">Itens de Navegação</h3>
                  <Button type="button" onClick={handleNavAddItem} variant="outline" size="sm" className="text-theme-primary border-theme-primary/20 hover:bg-theme-primary/5 dark:text-theme-primary-light dark:border-theme-primary-dark/30 dark:hover:bg-theme-primary-dark/20">
                      <Plus className="w-4 h-4 mr-2" />
                      Adicionar Item
                  </Button>
              </div>

              <div className="space-y-4">
                  {formData.navItems.map((item, index) => (
                      <div key={index} className="flex gap-4 items-start bg-gray-50 p-4 rounded-xl dark:bg-gray-950">
                          <div className="w-1/4">
                              <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Ícone (Upload)</label>
                              <div className="flex items-center gap-2">
                                  <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-[11px] font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/5 to-white text-theme-primary-dark dark:from-theme-primary-dark/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark/30 ${navIconUploading[index] ? 'opacity-60 pointer-events-none' : 'hover:from-theme-primary/10 hover:to-white hover:border-theme-primary/30 dark:hover:from-theme-primary-dark/30 dark:hover:to-gray-900'}`}>
                                      <Upload className="w-3.5 h-3.5" />
                                      Selecionar
                                      <input
                                          type="file"
                                          accept="image/*"
                                          className="hidden"
                                          onChange={(e) => handleNavIconUpload(index, e)}
                                      />
                                  </label>
                                  {item.icon ? (
                                      <Button
                                          type="button"
                                          variant="ghost"
                                          size="icon"
                                          onClick={() => setConfirmDelete({ type: 'navIcon', index })}
                                          className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                                      >
                                          <X className="w-3.5 h-3.5" />
                                      </Button>
                                  ) : null}
                              </div>
                              {item.icon && isIconUrl(item.icon) && (
                                  <div className="mt-2 h-16 w-16 rounded-lg border bg-white flex items-center justify-center dark:bg-gray-900 dark:border-gray-800">
                                      <img
                                          src={resolveImageUrl(item.icon)}
                                          alt={item.label || 'Ícone'}
                                          className="max-h-full max-w-full object-contain"
                                      />
                                  </div>
                              )}
                          </div>
                          <div className="flex-1">
                              <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Texto (Label)</label>
                              <textarea
                                  value={item.label || ''}
                                  onChange={(e) => handleNavItemChange(index, 'label', e.target.value)}
                                  className="w-full p-2 border rounded-lg text-sm h-[38px] resize-none overflow-hidden focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                  placeholder="BRINQUEDOS"
                                  rows={1}
                              />
                          </div>
                          <div className="w-1/4">
                              <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Categoria</label>
                              <select
                                  value={item.id || ''}
                                  onChange={(e) => handleNavItemChange(index, 'id', e.target.value)}
                                  className="w-full p-2 border rounded-lg text-sm focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                              >
                                  <option value="">Selecione...</option>
                                  {(categories || []).map((cat) => (
                                      <option key={cat.id} value={String(cat.slug ?? cat.id)}>
                                          {cat.name}
                                      </option>
                                  ))}
                              </select>
                          </div>
                          <div className="pt-6">
                              <Button 
                                  type="button" 
                                  variant="ghost" 
                                  size="icon"
                                  onClick={() => setConfirmDelete({ type: 'navItem', index })}
                                  className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                              >
                                  <Trash2 className="w-4 h-4" />
                              </Button>
                          </div>
                      </div>
                  ))}
                  {formData.navItems.length === 0 && (
                      <p className="text-center text-gray-400 py-4 italic dark:text-gray-500">Nenhum item na navegação.</p>
                  )}
              </div>
            </div>


            <div className="flex justify-end pt-4 border-t dark:border-gray-800">
              <Button onClick={saveNavSettings} size="lg" className="bg-theme-primary hover:bg-theme-primary-dark text-theme-primary-foreground shadow-lg shadow-theme-primary/20">
                <Save className="w-5 h-5 mr-2" />
                Salvar Navegação
              </Button>
            </div>
          </motion.div>
        );

      case 'topbar':
        return (
          <motion.div 
            key="topbar"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            {/* Card 1: Configurações Gerais */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-4 dark:text-gray-100 dark:border-gray-800">Configurações Gerais</h3>
              
              <label className="flex items-center gap-3 text-sm text-gray-700 dark:text-gray-200">
                <input
                  type="checkbox"
                  checked={formData.topBarEnabled !== false}
                  onChange={(e) => setFormData({ ...formData, topBarEnabled: e.target.checked })}
                  className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary dark:border-gray-700"
                />
                Exibir barra de avisos no site
              </label>

              <div className="rounded-xl border border-gray-100 p-4 space-y-4 dark:border-gray-800">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">Fundo da barra de avisos</label>
                  <select
                    value={topBarBackgroundType}
                    onChange={(e) => updateTopBarBackground({ type: e.target.value })}
                    className="w-full sm:w-64 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                  >
                    <option value="image">Imagem</option>
                    <option value="solid">Cor sólida</option>
                    <option value="gradient">Gradiente</option>
                  </select>
                </div>

                {topBarBackgroundType === 'image' && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <label className="inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/5 to-white text-theme-primary-dark dark:from-theme-primary-dark/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark/30 hover:from-theme-primary/10 hover:to-white hover:border-theme-primary/30 dark:hover:from-theme-primary-dark/30 dark:hover:to-gray-900">
                        <Upload className="w-3.5 h-3.5" />
                        {topBarBackgroundUploading ? 'Enviando...' : 'Selecionar'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleTopBarBackgroundUpload}
                          disabled={topBarBackgroundUploading}
                        />
                      </label>
                      {topBarBackground.image && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={handleTopBarBackgroundRemove}
                          className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                        >
                          <X className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                    {topBarBackground.image && (
                      <div
                        className="mt-2 p-4 rounded-lg flex justify-center h-24 items-center bg-cover bg-center"
                        style={{ backgroundImage: `url(${resolveImageUrl(topBarBackground.image)})` }}
                      />
                    )}
                  </div>
                )}

                {topBarBackgroundType === 'solid' && (
                  <div className="flex items-center gap-4">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Cor</label>
                    <input
                      type="color"
                      value={topBarBackground.solid || '#dc2626'}
                      onChange={(e) => updateTopBarBackground({ solid: e.target.value })}
                      className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                    />
                  </div>
                )}

                {topBarBackgroundType === 'gradient' && (
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-2">
                      <label className="text-sm text-gray-600 dark:text-gray-300">Cor 1</label>
                      <input
                        type="color"
                        value={topBarBackground.gradientFrom || '#dc2626'}
                        onChange={(e) => updateTopBarBackground({ gradientFrom: e.target.value })}
                        className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="text-sm text-gray-600 dark:text-gray-300">Cor 2</label>
                      <input
                        type="color"
                        value={topBarBackground.gradientTo || '#f97316'}
                        onChange={(e) => updateTopBarBackground({ gradientTo: e.target.value })}
                        className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-4">
                  <label className="text-sm text-gray-600 dark:text-gray-300">Cor do texto</label>
                  <input
                    type="color"
                    value={topBarTextColor}
                    onChange={(e) => setFormData({ ...formData, topBarTextColor: e.target.value })}
                    className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <label className="text-sm text-gray-600 dark:text-gray-300">Velocidade (segundos)</label>
                  <input
                    type="range"
                    min="5"
                    max="60"
                    step="1"
                    value={topBarSpeed}
                    onChange={(e) => setFormData({ ...formData, topBarSpeed: Number(e.target.value) })}
                    className="w-40 accent-theme-primary"
                  />
                  <input
                    type="number"
                    min="5"
                    max="60"
                    step="1"
                    value={topBarSpeed}
                    onChange={(e) => setFormData({ ...formData, topBarSpeed: Number(e.target.value) })}
                    className="w-24 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                  />
                </div>

                <div
                  className="h-12 rounded-lg border border-gray-200 dark:border-gray-800 flex items-center justify-center text-xs font-bold uppercase"
                  style={{ ...topBarBackgroundPreviewStyle, color: topBarTextColor }}
                >
                  Texto da barra
                </div>
              </div>
            </div>
            
            {/* Card 2: Itens da Barra */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <div className="flex items-center justify-between border-b pb-4 dark:border-gray-800">
                  <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100">Itens da Barra</h3>
                  <Button type="button" onClick={handleAddItem} variant="outline" size="sm" className="text-theme-primary border-theme-primary/20 hover:bg-theme-primary/5 dark:text-theme-primary-light dark:border-theme-primary-dark/30 dark:hover:bg-theme-primary-dark/20">
                      <Plus className="w-4 h-4 mr-2" />
                      Adicionar Item
                  </Button>
              </div>

              <div className="space-y-4">
                  {formData.topBarItems.map((item, index) => {
                      const iconType = item.iconType || (isIconUrl(item.iconUrl) || isIconUrl(item.icon) ? 'custom' : 'lucide');
                      const iconColor = item.iconColor || '#facc15';
                      return (
                          <div key={index} className="flex gap-4 items-start bg-gray-50 p-4 rounded-xl dark:bg-gray-950">
                              <div className="flex-1 space-y-3">
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                      <div>
                                          <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Tipo de ícone</label>
                                          <select
                                              value={iconType}
                                              onChange={(e) => {
                                                  const nextType = e.target.value;
                                                  const nextItems = [...formData.topBarItems];
                                                  nextItems[index] = {
                                                      ...nextItems[index],
                                                      iconType: nextType,
                                                      iconUrl: nextType === 'lucide' ? '' : nextItems[index]?.iconUrl
                                                  };
                                                  setFormData({ ...formData, topBarItems: nextItems });
                                              }}
                                              className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                          >
                                              <option value="lucide">Padrão</option>
                                              <option value="custom">Personalizado</option>
                                          </select>
                                      </div>
                                      <div>
                                          <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Ícone</label>
                                          {iconType === 'lucide' ? (
                                              <select 
                                                  value={item.icon || ''}
                                                  onChange={(e) => handleItemChange(index, 'icon', e.target.value)}
                                                  className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                              >
                                                  {ICON_OPTIONS.map(opt => (
                                                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                                                  ))}
                                              </select>
                                          ) : (
                                              <div className="flex items-center gap-3">
                                                  <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-[11px] font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/5 to-white text-theme-primary-dark dark:from-theme-primary-dark/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark/30 ${topBarIconUploading[index] ? 'opacity-60 pointer-events-none' : 'hover:from-theme-primary/10 hover:to-white hover:border-theme-primary/30 dark:hover:from-theme-primary-dark/30 dark:hover:to-gray-900'}`}>
                                                      <Upload className="w-3.5 h-3.5" />
                                                      {topBarIconUploading[index] ? 'Enviando...' : 'Selecionar'}
                                                      <input
                                                          type="file"
                                                          accept="image/*"
                                                          className="hidden"
                                                          onChange={(e) => handleTopBarIconUpload(index, e)}
                                                      />
                                                  </label>
                                                  {item.iconUrl ? (
                                                      <Button
                                                          type="button"
                                                          variant="ghost"
                                                          size="icon"
                                                          onClick={() => setConfirmDelete({ type: 'topBarIcon', index })}
                                                          className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                                                      >
                                                          <X className="w-3.5 h-3.5" />
                                                      </Button>
                                                  ) : null}
                                              </div>
                                          )}
                                      </div>
                                      <div>
                                          <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Cor do ícone</label>
                                          <input
                                              type="color"
                                              value={iconColor}
                                              onChange={(e) => handleItemChange(index, 'iconColor', e.target.value)}
                                              className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                                          />
                                      </div>
                                  </div>
                                  {iconType === 'custom' && item.iconUrl && (
                                      <div className="flex items-center gap-3">
                                          <div className="h-12 w-12 rounded-lg border bg-white flex items-center justify-center dark:bg-gray-900 dark:border-gray-800">
                                              <img
                                                  src={resolveImageUrl(item.iconUrl)}
                                                  alt="Ícone personalizado"
                                                  className="h-8 w-8 object-contain"
                                              />
                                          </div>
                                      </div>
                                  )}
                                  <div>
                                      <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Texto</label>
                                      <input
                                          type="text"
                                          value={item.text || ''}
                                          onChange={(e) => handleItemChange(index, 'text', e.target.value)}
                                          className="w-full p-2 border rounded-lg text-sm focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                          placeholder="Ex: Frete Grátis..."
                                      />
                                  </div>
                              </div>
                              <div className="pt-6">
                                  <Button 
                                      type="button" 
                                      variant="ghost" 
                                      size="icon"
                                      onClick={() => setConfirmDelete({ type: 'topBarItem', index })}
                                      className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                                  >
                                      <Trash2 className="w-4 h-4" />
                                  </Button>
                              </div>
                          </div>
                      );
                  })}
                  {formData.topBarItems.length === 0 && (
                      <p className="text-center text-gray-400 py-4 italic dark:text-gray-500">Nenhum item na barra de avisos.</p>
                  )}
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t dark:border-gray-800">
              <Button onClick={saveTopBarSettings} size="lg" className="bg-theme-primary hover:bg-theme-primary-dark text-theme-primary-foreground shadow-lg shadow-theme-primary/20">
                <Save className="w-5 h-5 mr-2" />
                Salvar Barra de Avisos
              </Button>
            </div>
          </motion.div>
        );

      case 'visual':
        return (
          <motion.div 
            key="visual"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="flex justify-end">
              <Button onClick={saveVisualSettings} size="lg" className="bg-theme-primary hover:bg-theme-primary/90 text-theme-primary-foreground shadow-lg shadow-theme-primary/20">
                <Save className="w-5 h-5 mr-2" />
                Salvar Visual
              </Button>
            </div>

            {/* Identity Section */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-4 dark:text-gray-100 dark:border-gray-800">Identidade do Site</h3>
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Nome do Site</label>
                  <p className="text-xs text-gray-500 mb-2 dark:text-gray-400">Substitui o nome padrão do site em textos e títulos.</p>
                  <input
                    type="text"
                    value={formData.siteName}
                    onChange={(e) => setFormData({ ...formData, siteName: e.target.value })}
                    className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                    placeholder="Ex: Minha Loja"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Email de Contato</label>
                  <p className="text-xs text-gray-500 mb-2 dark:text-gray-400">Exibido em Termos, Privacidade e Rodapé.</p>
                  <input
                    type="email"
                    value={formData.contactEmail}
                    onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                    className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                    placeholder="Ex: contato@minhaloja.com.br"
                  />
                </div>
              </div>
            </div>

            {/* Header Section */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-4 dark:text-gray-100 dark:border-gray-800">Cabeçalho (Header)</h3>
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Logo do Cabeçalho</label>
                  <div className="flex items-center gap-3">
                    <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/5 to-white text-theme-primary-dark dark:from-theme-primary-dark/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark/30 ${visualUploading.headerLogo ? 'opacity-60 pointer-events-none' : 'hover:from-theme-primary/10 hover:to-white hover:border-theme-primary/30 dark:hover:from-theme-primary-dark/30 dark:hover:to-gray-900'}`}>
                      <Upload className="w-3.5 h-3.5" />
                      Selecionar
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleVisualUpload('headerLogo', e)}
                      />
                    </label>
                    {formData.headerLogo && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setConfirmDelete({ type: 'visual', field: 'headerLogo' })}
                        className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                      >
                        <X className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                  {resolveImageUrl(formData.headerLogo) && (
                    <div className="mt-2 p-4 bg-gray-100 rounded-lg flex justify-center h-32 items-center dark:bg-gray-950">
                      <img 
                        src={resolveImageUrl(formData.headerLogo)} 
                        alt="Preview Header" 
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1 dark:text-gray-200">Fundo do Cabeçalho</label>
                  
                  {(() => {
                    const bg = formData.headerBackground;
                    const normalizedBg = (typeof bg === 'string')
                      ? { ...getDefaultHeaderBackground(), image: bg, type: bg ? 'image' : 'gradient' }
                      : { ...getDefaultHeaderBackground(), ...(bg || {}) };
                    const bgType = normalizedBg.type || 'gradient';
                    
                    return (
                      <div className="space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                          <select
                            value={bgType}
                            onChange={(e) => updateHeaderBackground({ type: e.target.value })}
                            className="w-full sm:w-64 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                          >
                            <option value="image">Imagem</option>
                            <option value="solid">Cor sólida</option>
                            <option value="gradient">Gradiente</option>
                          </select>
                        </div>

                        {bgType === 'image' && (
                          <div className="space-y-2">
                            <div className="flex items-center gap-3">
                              <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/5 to-white text-theme-primary-dark dark:from-theme-primary-dark/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark/30 ${visualUploading.headerBackground ? 'opacity-60 pointer-events-none' : 'hover:from-theme-primary/10 hover:to-white hover:border-theme-primary/30 dark:hover:from-theme-primary-dark/30 dark:hover:to-gray-900'}`}>
                                <Upload className="w-3.5 h-3.5" />
                                {visualUploading.headerBackground ? 'Enviando...' : 'Selecionar'}
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={handleHeaderBackgroundUpload}
                                  disabled={visualUploading.headerBackground}
                                />
                              </label>
                              {normalizedBg.image && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  onClick={handleHeaderBackgroundRemove}
                                  className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </Button>
                              )}
                            </div>
                            <p className="text-xs text-gray-500 mt-1 dark:text-gray-400">Deixe vazio para usar o padrão.</p>
                            {normalizedBg.image && (
                              <div className="mt-2 p-4 rounded-lg flex justify-center h-32 items-center bg-cover bg-center" style={{ backgroundImage: `url(${resolveImageUrl(normalizedBg.image)})` }}>
                              </div>
                            )}
                          </div>
                        )}

                        {bgType === 'solid' && (
                          <div className="flex items-center gap-4">
                            <label className="text-sm text-gray-600 dark:text-gray-300">Cor</label>
                            <input
                              type="color"
                              value={normalizedBg.solid || '#ffffff'}
                              onChange={(e) => updateHeaderBackground({ solid: e.target.value })}
                              className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                            />
                          </div>
                        )}

                        {bgType === 'gradient' && (
                          <div className="flex flex-wrap items-center gap-4">
                            <div className="flex items-center gap-2">
                              <label className="text-sm text-gray-600 dark:text-gray-300">Cor 1</label>
                              <input
                                type="color"
                                value={normalizedBg.gradientFrom || '#ec4899'}
                                onChange={(e) => updateHeaderBackground({ gradientFrom: e.target.value })}
                                className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                              />
                            </div>
                            <div className="flex items-center gap-2">
                              <label className="text-sm text-gray-600 dark:text-gray-300">Cor 2</label>
                              <input
                                type="color"
                                value={normalizedBg.gradientTo || '#eab308'}
                                onChange={(e) => updateHeaderBackground({ gradientTo: e.target.value })}
                                className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>

            {/* Main Background Section */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-4 dark:text-gray-100 dark:border-gray-800">Fundo Principal (Main)</h3>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1 dark:text-gray-200">Fundo do Conteúdo Principal</label>
                
                {(() => {
                  const bg = formData.mainBackground;
                  const normalizedBg = (typeof bg === 'string')
                    ? { ...getDefaultMainBackground(), image: bg, type: bg ? 'image' : 'gradient' }
                    : { ...getDefaultMainBackground(), ...(bg || {}) };
                  const bgType = normalizedBg.type || 'solid';
                  
                  return (
                    <div className="space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <select
                          value={bgType}
                          onChange={(e) => updateMainBackground({ type: e.target.value })}
                          className="w-full sm:w-64 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        >
                          <option value="image">Imagem</option>
                          <option value="solid">Cor sólida</option>
                          <option value="gradient">Gradiente</option>
                        </select>
                      </div>

                      {bgType === 'image' && (
                        <div className="space-y-2">
                          <div className="flex items-center gap-3">
                            <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/10 to-white text-theme-primary dark:from-theme-primary/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark ${visualUploading.mainBackground ? 'opacity-60 pointer-events-none' : 'hover:from-theme-primary/20 hover:to-white hover:border-theme-primary/50 dark:hover:from-theme-primary/30 dark:hover:to-gray-900'}`}>
                              <Upload className="w-3.5 h-3.5" />
                              {visualUploading.mainBackground ? 'Enviando...' : 'Selecionar'}
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleMainBackgroundUpload}
                                disabled={visualUploading.mainBackground}
                              />
                            </label>
                            {normalizedBg.image && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={handleMainBackgroundRemove}
                                className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                              >
                                <X className="w-3.5 h-3.5" />
                              </Button>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 mt-1 dark:text-gray-400">Deixe vazio para usar o padrão.</p>
                          {normalizedBg.image && (
                            <div className="mt-2 p-4 rounded-lg flex justify-center h-32 items-center bg-cover bg-center" style={{ backgroundImage: `url(${resolveImageUrl(normalizedBg.image)})` }}>
                            </div>
                          )}
                        </div>
                      )}

                      {bgType === 'solid' && (
                        <div className="flex items-center gap-4">
                          <label className="text-sm text-gray-600 dark:text-gray-300">Cor</label>
                          <input
                            type="color"
                            value={normalizedBg.solid || '#f3f4f6'}
                            onChange={(e) => updateMainBackground({ solid: e.target.value })}
                            className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                          />
                        </div>
                      )}

                      {bgType === 'gradient' && (
                        <div className="flex flex-wrap items-center gap-4">
                          <div className="flex items-center gap-2">
                            <label className="text-sm text-gray-600 dark:text-gray-300">Cor 1</label>
                            <input
                              type="color"
                              value={normalizedBg.gradientFrom || '#f3f4f6'}
                              onChange={(e) => updateMainBackground({ gradientFrom: e.target.value })}
                              className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <label className="text-sm text-gray-600 dark:text-gray-300">Cor 2</label>
                            <input
                              type="color"
                              value={normalizedBg.gradientTo || '#e5e7eb'}
                              onChange={(e) => updateMainBackground({ gradientTo: e.target.value })}
                              className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Titles Style Section */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-4 dark:text-gray-100 dark:border-gray-800">Estilo dos Títulos (Ofertas em Destaque)</h3>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1 dark:text-gray-200">Configuração do Título</label>
                
                {(() => {
                  const style = formData.titlesStyle || getDefaultTitlesStyle();
                  const styleType = style.type || 'gradient';
                  const titleText = style.text || 'Ofertas em Destaque';
                  
                  return (
                    <div className="space-y-4">
                      {/* Title Text */}
                      <div>
                        <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">Texto do Título</label>
                        <input
                          type="text"
                          value={titleText}
                          onChange={(e) => updateTitlesStyle({ text: e.target.value })}
                          className="w-full p-2 border rounded-lg bg-white dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                          placeholder="Ex: Ofertas em Destaque"
                        />
                      </div>

                      {/* Base Color Section */}
                      <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg border dark:bg-gray-800 dark:border-gray-700">
                        <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">Cor do Texto Base</label>
                        <input
                          type="color"
                          value={style.baseColor || '#1f2937'}
                          onChange={(e) => updateTitlesStyle({ baseColor: e.target.value })}
                          className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                        />
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <label className="text-sm font-semibold text-gray-700 dark:text-gray-200 w-full sm:w-auto">Estilo do Destaque:</label>
                        <select
                          value={styleType}
                          onChange={(e) => updateTitlesStyle({ type: e.target.value })}
                          className="w-full sm:w-64 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        >
                          <option value="solid">Cor sólida</option>
                          <option value="gradient">Gradiente</option>
                        </select>
                      </div>

                      {styleType === 'solid' && (
                        <div className="flex items-center gap-4">
                          <label className="text-sm text-gray-600 dark:text-gray-300">Cor do Destaque</label>
                          <input
                            type="color"
                            value={style.solid || '#6b21a8'}
                            onChange={(e) => updateTitlesStyle({ solid: e.target.value })}
                            className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                          />
                        </div>
                      )}

                      {styleType === 'gradient' && (
                        <div className="flex flex-wrap items-center gap-4">
                          <div className="flex items-center gap-2">
                            <label className="text-sm text-gray-600 dark:text-gray-300">Cor Inicial</label>
                            <input
                              type="color"
                              value={style.gradientFrom || '#9333ea'}
                              onChange={(e) => updateTitlesStyle({ gradientFrom: e.target.value })}
                              className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <label className="text-sm text-gray-600 dark:text-gray-300">Cor Final</label>
                            <input
                              type="color"
                              value={style.gradientTo || '#4f46e5'}
                              onChange={(e) => updateTitlesStyle({ gradientTo: e.target.value })}
                              className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                            />
                          </div>
                        </div>
                      )}
                      
                      {/* Preview */}
                      <div className="mt-4 p-4 border rounded-lg bg-gray-50 dark:bg-gray-800">
                        <p className="text-sm text-gray-500 mb-2">Pré-visualização:</p>
                        <h2 className="text-2xl font-black mb-2" style={{ color: style.baseColor || '#1f2937' }}>
                          {titleText.split(' ').map((word, i) => {
                            if (i === titleText.split(' ').length - 1) {
                              return (
                                <span 
                                  key={i}
                                  className={styleType === 'gradient' ? 'bg-clip-text text-transparent' : ''}
                                  style={{
                                    backgroundImage: styleType === 'gradient' ? `linear-gradient(to right, ${style.gradientFrom}, ${style.gradientTo})` : 'none',
                                    color: styleType === 'solid' ? style.solid : 'transparent'
                                  }}
                                >
                                  {word}
                                </span>
                              );
                            }
                            return <span key={i}>{word} </span>;
                          })}
                        </h2>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Theme Colors Section */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-4 dark:text-gray-100 dark:border-gray-800">Cores do Tema (Botões e Elementos)</h3>
              
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Primary Button */}
                <div className="space-y-3">
                   <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Botão Primário</h4>
                   <p className="text-xs text-gray-500 dark:text-gray-400">Usado para ações principais (ex: Comprar, Salvar)</p>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Fundo</label>
                     <input
                       type="color"
                       value={formData.themeColors?.primary?.background || '#6b21a8'}
                       onChange={(e) => updateThemeColors('primary', 'background', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Texto</label>
                     <input
                       type="color"
                       value={formData.themeColors?.primary?.text || '#ffffff'}
                       onChange={(e) => updateThemeColors('primary', 'text', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Hover BG</label>
                     <input
                       type="color"
                       value={formData.themeColors?.primary?.hoverBackground || formData.themeColors?.primary?.background || '#6b21a8'}
                       onChange={(e) => updateThemeColors('primary', 'hoverBackground', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Hover Txt</label>
                     <input
                       type="color"
                       value={formData.themeColors?.primary?.hoverText || formData.themeColors?.primary?.text || '#ffffff'}
                       onChange={(e) => updateThemeColors('primary', 'hoverText', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center justify-between gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300">Borda</label>
                     <input
                       type="checkbox"
                       checked={Boolean(formData.themeColors?.primary?.borderEnabled)}
                       onChange={(e) => updateThemeColors('primary', 'borderEnabled', e.target.checked)}
                       className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Cor Borda</label>
                     <input
                       type="color"
                       value={formData.themeColors?.primary?.borderColor || formData.themeColors?.primary?.background || '#6b21a8'}
                       onChange={(e) => updateThemeColors('primary', 'borderColor', e.target.value)}
                       disabled={!formData.themeColors?.primary?.borderEnabled}
                       className="h-8 w-12 rounded border border-gray-200 bg-white disabled:opacity-40 disabled:cursor-not-allowed dark:border-gray-800"
                     />
                   </div>
                   <div className="pt-2">
                      <button 
                        className="px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                        onMouseEnter={() => setThemePreviewHover((prev) => ({ ...prev, primary: true }))}
                        onMouseLeave={() => setThemePreviewHover((prev) => ({ ...prev, primary: false }))}
                        style={{ 
                          backgroundColor: themePreviewHover.primary
                            ? (formData.themeColors?.primary?.hoverBackground || formData.themeColors?.primary?.background || '#6b21a8')
                            : (formData.themeColors?.primary?.background || '#6b21a8'),
                          color: themePreviewHover.primary
                            ? (formData.themeColors?.primary?.hoverText || formData.themeColors?.primary?.text || '#ffffff')
                            : (formData.themeColors?.primary?.text || '#ffffff'),
                          borderStyle: 'solid',
                          borderWidth: formData.themeColors?.primary?.borderEnabled ? '1px' : '0px',
                          borderColor: formData.themeColors?.primary?.borderColor || formData.themeColors?.primary?.background || '#6b21a8'
                        }}
                      >
                        Botão Primário
                      </button>
                   </div>
                </div>

                {/* Secondary Button */}
                <div className="space-y-3">
                   <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Botão Secundário</h4>
                   <p className="text-xs text-gray-500 dark:text-gray-400">Usado para ações secundárias</p>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Fundo</label>
                     <input
                       type="color"
                       value={formData.themeColors?.secondary?.background || '#9333ea'}
                       onChange={(e) => updateThemeColors('secondary', 'background', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Texto</label>
                     <input
                       type="color"
                       value={formData.themeColors?.secondary?.text || '#ffffff'}
                       onChange={(e) => updateThemeColors('secondary', 'text', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Hover BG</label>
                     <input
                       type="color"
                       value={formData.themeColors?.secondary?.hoverBackground || formData.themeColors?.secondary?.background || '#9333ea'}
                       onChange={(e) => updateThemeColors('secondary', 'hoverBackground', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Hover Txt</label>
                     <input
                       type="color"
                       value={formData.themeColors?.secondary?.hoverText || formData.themeColors?.secondary?.text || '#ffffff'}
                       onChange={(e) => updateThemeColors('secondary', 'hoverText', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center justify-between gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300">Borda</label>
                     <input
                       type="checkbox"
                       checked={Boolean(formData.themeColors?.secondary?.borderEnabled)}
                       onChange={(e) => updateThemeColors('secondary', 'borderEnabled', e.target.checked)}
                       className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Cor Borda</label>
                     <input
                       type="color"
                       value={formData.themeColors?.secondary?.borderColor || formData.themeColors?.secondary?.background || '#9333ea'}
                       onChange={(e) => updateThemeColors('secondary', 'borderColor', e.target.value)}
                       disabled={!formData.themeColors?.secondary?.borderEnabled}
                       className="h-8 w-12 rounded border border-gray-200 bg-white disabled:opacity-40 disabled:cursor-not-allowed dark:border-gray-800"
                     />
                   </div>
                   <div className="pt-2">
                      <button 
                        className="px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                        onMouseEnter={() => setThemePreviewHover((prev) => ({ ...prev, secondary: true }))}
                        onMouseLeave={() => setThemePreviewHover((prev) => ({ ...prev, secondary: false }))}
                        style={{ 
                          backgroundColor: themePreviewHover.secondary
                            ? (formData.themeColors?.secondary?.hoverBackground || formData.themeColors?.secondary?.background || '#9333ea')
                            : (formData.themeColors?.secondary?.background || '#9333ea'),
                          color: themePreviewHover.secondary
                            ? (formData.themeColors?.secondary?.hoverText || formData.themeColors?.secondary?.text || '#ffffff')
                            : (formData.themeColors?.secondary?.text || '#ffffff'),
                          borderStyle: 'solid',
                          borderWidth: formData.themeColors?.secondary?.borderEnabled ? '1px' : '0px',
                          borderColor: formData.themeColors?.secondary?.borderColor || formData.themeColors?.secondary?.background || '#9333ea'
                        }}
                      >
                        Botão Secundário
                      </button>
                   </div>
                </div>

                {/* Accent Button */}
                <div className="space-y-3">
                   <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Botão de Destaque</h4>
                   <p className="text-xs text-gray-500 dark:text-gray-400">Usado para chamadas de atenção</p>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Fundo</label>
                     <input
                       type="color"
                       value={formData.themeColors?.accent?.background || '#facc15'}
                       onChange={(e) => updateThemeColors('accent', 'background', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Texto</label>
                     <input
                       type="color"
                       value={formData.themeColors?.accent?.text || '#000000'}
                       onChange={(e) => updateThemeColors('accent', 'text', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Hover BG</label>
                     <input
                       type="color"
                       value={formData.themeColors?.accent?.hoverBackground || formData.themeColors?.accent?.background || '#facc15'}
                       onChange={(e) => updateThemeColors('accent', 'hoverBackground', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Hover Txt</label>
                     <input
                       type="color"
                       value={formData.themeColors?.accent?.hoverText || formData.themeColors?.accent?.text || '#000000'}
                       onChange={(e) => updateThemeColors('accent', 'hoverText', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center justify-between gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300">Borda</label>
                     <input
                       type="checkbox"
                       checked={Boolean(formData.themeColors?.accent?.borderEnabled)}
                       onChange={(e) => updateThemeColors('accent', 'borderEnabled', e.target.checked)}
                       className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Cor Borda</label>
                     <input
                       type="color"
                       value={formData.themeColors?.accent?.borderColor || formData.themeColors?.accent?.background || '#facc15'}
                       onChange={(e) => updateThemeColors('accent', 'borderColor', e.target.value)}
                       disabled={!formData.themeColors?.accent?.borderEnabled}
                       className="h-8 w-12 rounded border border-gray-200 bg-white disabled:opacity-40 disabled:cursor-not-allowed dark:border-gray-800"
                     />
                   </div>
                   <div className="pt-2">
                      <button 
                        className="px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                        onMouseEnter={() => setThemePreviewHover((prev) => ({ ...prev, accent: true }))}
                        onMouseLeave={() => setThemePreviewHover((prev) => ({ ...prev, accent: false }))}
                        style={{ 
                          backgroundColor: themePreviewHover.accent
                            ? (formData.themeColors?.accent?.hoverBackground || formData.themeColors?.accent?.background || '#facc15')
                            : (formData.themeColors?.accent?.background || '#facc15'),
                          color: themePreviewHover.accent
                            ? (formData.themeColors?.accent?.hoverText || formData.themeColors?.accent?.text || '#000000')
                            : (formData.themeColors?.accent?.text || '#000000'),
                          borderStyle: 'solid',
                          borderWidth: formData.themeColors?.accent?.borderEnabled ? '1px' : '0px',
                          borderColor: formData.themeColors?.accent?.borderColor || formData.themeColors?.accent?.background || '#facc15'
                        }}
                      >
                        Botão Destaque
                      </button>
                   </div>
                </div>

                {/* Icons & Links */}
                <div className="space-y-3">
                   <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Ícones e Links</h4>
                   <p className="text-xs text-gray-500 dark:text-gray-400">Elementos soltos na interface</p>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Ícones (SVG)</label>
                     <input
                       type="color"
                       value={formData.themeColors?.icons || '#6b21a8'}
                       onChange={(e) => updateThemeColors('icons', null, e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Links (a)</label>
                     <input
                       type="color"
                       value={formData.themeColors?.links || '#6b21a8'}
                       onChange={(e) => updateThemeColors('links', null, e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="pt-2 flex gap-4 items-center">
                      <Star className="w-6 h-6" style={{ color: formData.themeColors?.icons || '#6b21a8' }} />
                      <a href="#" className="underline text-sm" style={{ color: formData.themeColors?.links || '#6b21a8' }}>Link Exemplo</a>
                   </div>
                </div>

                {/* Sidebar Menu Colors */}
                <div className="space-y-3">
                   <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Menu Lateral</h4>
                   <p className="text-xs text-gray-500 dark:text-gray-400">Personalize o fundo dos itens inativos e o texto no hover</p>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-24">Inativo Fundo</label>
                     <input
                       type="color"
                       value={formData.themeColors?.sidebarInactiveBackground || '#ffffff'}
                       onChange={(e) => updateThemeColors('sidebarInactiveBackground', null, e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Hover Texto</label>
                     <input
                       type="color"
                       value={formData.themeColors?.sidebarHoverText || formData.themeColors?.primary?.background || '#6b21a8'}
                       onChange={(e) => updateThemeColors('sidebarHoverText', null, e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="pt-2">
                     <p className="text-xs text-gray-500 mb-2 dark:text-gray-400">Prévia (passe o mouse)</p>
                     <button
                       type="button"
                       className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-300 group text-gray-600 hover:bg-theme-primary/10 hover:text-theme-sidebar-hover-text dark:text-gray-300 dark:hover:bg-theme-primary/20 dark:hover:text-theme-sidebar-hover-text/90"
                       style={{ backgroundColor: formData.themeColors?.sidebarInactiveBackground || '#ffffff' }}
                     >
                       <LayoutTemplate className="w-5 h-5 shrink-0 text-gray-400 group-hover:text-theme-sidebar-hover-text dark:text-gray-500 dark:group-hover:text-theme-sidebar-hover-text/80" />
                       <span className="font-bold text-sm text-left">Item Não Selecionado</span>
                       <ChevronRight className="w-4 h-4 ml-auto transition-transform opacity-0 -rotate-90 group-hover:opacity-100 group-hover:rotate-0" />
                     </button>
                   </div>
                </div>

                <div className="space-y-3 md:col-span-2 lg:col-span-3">
                   <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Central de Ajuda</h4>
                   <p className="text-xs text-gray-500 dark:text-gray-400">Personalize hero, cards e bloco de contato</p>
                   <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Hero Tipo</label>
                       <select
                         value={formData.themeColors?.helpCenter?.heroBackgroundType || 'solid'}
                         onChange={(e) => updateThemeColors('helpCenter', 'heroBackgroundType', e.target.value)}
                         className="h-8 flex-1 rounded border border-gray-200 bg-white px-2 text-xs dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                       >
                         <option value="solid">Sólido</option>
                         <option value="gradient">Degradê</option>
                       </select>
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Hero BG</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.heroBackground || '#581c87'} onChange={(e) => updateThemeColors('helpCenter', 'heroBackground', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     {((formData.themeColors?.helpCenter?.heroBackgroundType || 'solid') === 'gradient') && (
                       <>
                         <div className="flex items-center gap-2">
                           <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Hero De</label>
                           <input type="color" value={formData.themeColors?.helpCenter?.heroGradientFrom || '#581c87'} onChange={(e) => updateThemeColors('helpCenter', 'heroGradientFrom', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                         </div>
                         <div className="flex items-center gap-2">
                           <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Hero Até</label>
                           <input type="color" value={formData.themeColors?.helpCenter?.heroGradientTo || '#7c3aed'} onChange={(e) => updateThemeColors('helpCenter', 'heroGradientTo', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                         </div>
                       </>
                     )}
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Hero Título</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.heroTitle || '#ffffff'} onChange={(e) => updateThemeColors('helpCenter', 'heroTitle', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Hero Texto</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.heroSubtitle || '#ddd6fe'} onChange={(e) => updateThemeColors('helpCenter', 'heroSubtitle', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     <div className="flex items-center gap-2 lg:col-span-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Desenho Hero</label>
                       <input
                         type="text"
                         value={formData.themeColors?.helpCenter?.heroPatternUrl || ''}
                         onChange={(e) => updateThemeColors('helpCenter', 'heroPatternUrl', e.target.value)}
                         placeholder="URL da textura"
                         className="h-8 flex-1 rounded border border-gray-200 bg-white px-2 text-xs dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                       />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Opac. Hero</label>
                       <input
                         type="number"
                         min="0"
                         max="1"
                         step="0.05"
                         value={formData.themeColors?.helpCenter?.heroPatternOpacity ?? 0.1}
                         onChange={(e) => updateThemeColors('helpCenter', 'heroPatternOpacity', Math.max(0, Math.min(1, Number(e.target.value) || 0)))}
                         className="h-8 flex-1 rounded border border-gray-200 bg-white px-2 text-xs dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                       />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Card Tipo</label>
                       <select
                         value={formData.themeColors?.helpCenter?.categoryCardBackgroundType || 'solid'}
                         onChange={(e) => updateThemeColors('helpCenter', 'categoryCardBackgroundType', e.target.value)}
                         className="h-8 flex-1 rounded border border-gray-200 bg-white px-2 text-xs dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                       >
                         <option value="solid">Sólido</option>
                         <option value="gradient">Degradê</option>
                       </select>
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Card BG</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.categoryCardBackground || '#ffffff'} onChange={(e) => updateThemeColors('helpCenter', 'categoryCardBackground', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     {((formData.themeColors?.helpCenter?.categoryCardBackgroundType || 'solid') === 'gradient') && (
                       <>
                         <div className="flex items-center gap-2">
                           <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Card De</label>
                           <input type="color" value={formData.themeColors?.helpCenter?.categoryCardGradientFrom || '#ffffff'} onChange={(e) => updateThemeColors('helpCenter', 'categoryCardGradientFrom', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                         </div>
                         <div className="flex items-center gap-2">
                           <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Card Até</label>
                           <input type="color" value={formData.themeColors?.helpCenter?.categoryCardGradientTo || '#f8fafc'} onChange={(e) => updateThemeColors('helpCenter', 'categoryCardGradientTo', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                         </div>
                       </>
                     )}
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Card Hover</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.categoryCardHoverBorder || '#f3e8ff'} onChange={(e) => updateThemeColors('helpCenter', 'categoryCardHoverBorder', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Card Ativo</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.categoryCardActiveBorder || '#a855f7'} onChange={(e) => updateThemeColors('helpCenter', 'categoryCardActiveBorder', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Título Card</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.categoryCardTitle || '#1f2937'} onChange={(e) => updateThemeColors('helpCenter', 'categoryCardTitle', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Hover Título</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.categoryCardTitleHover || '#9333ea'} onChange={(e) => updateThemeColors('helpCenter', 'categoryCardTitleHover', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Texto Card</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.categoryCardDescription || '#6b7280'} onChange={(e) => updateThemeColors('helpCenter', 'categoryCardDescription', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     <div className="flex items-center gap-2 lg:col-span-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Desenho Card</label>
                       <input
                         type="text"
                         value={formData.themeColors?.helpCenter?.categoryCardPatternUrl || ''}
                         onChange={(e) => updateThemeColors('helpCenter', 'categoryCardPatternUrl', e.target.value)}
                         placeholder="URL da textura"
                         className="h-8 flex-1 rounded border border-gray-200 bg-white px-2 text-xs dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                       />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Opac. Card</label>
                       <input
                         type="number"
                         min="0"
                         max="1"
                         step="0.05"
                         value={formData.themeColors?.helpCenter?.categoryCardPatternOpacity ?? 0.08}
                         onChange={(e) => updateThemeColors('helpCenter', 'categoryCardPatternOpacity', Math.max(0, Math.min(1, Number(e.target.value) || 0)))}
                         className="h-8 flex-1 rounded border border-gray-200 bg-white px-2 text-xs dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                       />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">CTA De</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.ctaGradientFrom || '#111827'} onChange={(e) => updateThemeColors('helpCenter', 'ctaGradientFrom', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">CTA Até</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.ctaGradientTo || '#581c87'} onChange={(e) => updateThemeColors('helpCenter', 'ctaGradientTo', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">CTA Título</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.ctaTitle || '#ffffff'} onChange={(e) => updateThemeColors('helpCenter', 'ctaTitle', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">CTA Texto</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.ctaText || '#d1d5db'} onChange={(e) => updateThemeColors('helpCenter', 'ctaText', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     <div className="flex items-center gap-2 lg:col-span-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Desenho CTA</label>
                       <input
                         type="text"
                         value={formData.themeColors?.helpCenter?.ctaPatternUrl || ''}
                         onChange={(e) => updateThemeColors('helpCenter', 'ctaPatternUrl', e.target.value)}
                         placeholder="URL da textura"
                         className="h-8 flex-1 rounded border border-gray-200 bg-white px-2 text-xs dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                       />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Opac. CTA</label>
                       <input
                         type="number"
                         min="0"
                         max="1"
                         step="0.05"
                         value={formData.themeColors?.helpCenter?.ctaPatternOpacity ?? 0.1}
                         onChange={(e) => updateThemeColors('helpCenter', 'ctaPatternOpacity', Math.max(0, Math.min(1, Number(e.target.value) || 0)))}
                         className="h-8 flex-1 rounded border border-gray-200 bg-white px-2 text-xs dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                       />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Zap Btn</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.whatsappButton || '#22c55e'} onChange={(e) => updateThemeColors('helpCenter', 'whatsappButton', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Zap Hover</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.whatsappButtonHover || '#16a34a'} onChange={(e) => updateThemeColors('helpCenter', 'whatsappButtonHover', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Email Btn</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.emailButton || '#7c3aed'} onChange={(e) => updateThemeColors('helpCenter', 'emailButton', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Email Hover</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.emailButtonHover || '#6d28d9'} onChange={(e) => updateThemeColors('helpCenter', 'emailButtonHover', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                   </div>
                   <div className="pt-2 space-y-3">
                     <div
                       className="rounded-xl p-4 relative overflow-hidden"
                       style={{
                         backgroundColor: formData.themeColors?.helpCenter?.heroBackground || '#581c87',
                         backgroundImage: (formData.themeColors?.helpCenter?.heroBackgroundType || 'solid') === 'gradient'
                           ? `linear-gradient(to right, ${formData.themeColors?.helpCenter?.heroGradientFrom || '#581c87'}, ${formData.themeColors?.helpCenter?.heroGradientTo || '#7c3aed'})`
                           : 'none'
                       }}
                     >
                       {(formData.themeColors?.helpCenter?.heroPatternUrl || '').trim() && (
                         <div
                           className="absolute inset-0"
                           style={{
                             backgroundImage: `url('${formData.themeColors?.helpCenter?.heroPatternUrl}')`,
                             opacity: Number(formData.themeColors?.helpCenter?.heroPatternOpacity ?? 0.1)
                           }}
                         />
                       )}
                       <div className="relative z-10">
                         <p className="text-sm font-bold" style={{ color: formData.themeColors?.helpCenter?.heroTitle || '#ffffff' }}>Como podemos ajudar você?</p>
                         <p className="text-xs mt-1" style={{ color: formData.themeColors?.helpCenter?.heroSubtitle || '#ddd6fe' }}>Prévia do hero da central de ajuda</p>
                       </div>
                     </div>
                     <button
                       type="button"
                      className="w-full text-left p-4 rounded-2xl border-2 transition-all duration-300 relative overflow-hidden"
                       style={{
                         backgroundColor: formData.themeColors?.helpCenter?.categoryCardBackground || '#ffffff',
                         backgroundImage: (formData.themeColors?.helpCenter?.categoryCardBackgroundType || 'solid') === 'gradient'
                           ? `linear-gradient(to right, ${formData.themeColors?.helpCenter?.categoryCardGradientFrom || '#ffffff'}, ${formData.themeColors?.helpCenter?.categoryCardGradientTo || '#f8fafc'})`
                           : 'none',
                         borderColor: formData.themeColors?.helpCenter?.categoryCardHoverBorder || '#f3e8ff'
                       }}
                     >
                      {(formData.themeColors?.helpCenter?.categoryCardPatternUrl || '').trim() && (
                        <div
                          className="absolute inset-0"
                          style={{
                            backgroundImage: `url('${formData.themeColors?.helpCenter?.categoryCardPatternUrl}')`,
                            opacity: Number(formData.themeColors?.helpCenter?.categoryCardPatternOpacity ?? 0.08)
                          }}
                        />
                      )}
                      <div className="relative z-10">
                        <p className="font-bold text-sm" style={{ color: formData.themeColors?.helpCenter?.categoryCardTitle || '#1f2937' }}>Card de Categoria</p>
                        <p className="text-xs mt-1" style={{ color: formData.themeColors?.helpCenter?.categoryCardDescription || '#6b7280' }}>Exemplo de botão/card da central de ajuda</p>
                      </div>
                     </button>
                     <div
                       className="rounded-xl p-4 relative overflow-hidden"
                       style={{
                         backgroundImage: `linear-gradient(to right, ${formData.themeColors?.helpCenter?.ctaGradientFrom || '#111827'}, ${formData.themeColors?.helpCenter?.ctaGradientTo || '#581c87'})`
                       }}
                     >
                       {(formData.themeColors?.helpCenter?.ctaPatternUrl || '').trim() && (
                         <div
                           className="absolute inset-0"
                           style={{
                             backgroundImage: `url('${formData.themeColors?.helpCenter?.ctaPatternUrl}')`,
                             opacity: Number(formData.themeColors?.helpCenter?.ctaPatternOpacity ?? 0.1)
                           }}
                         />
                       )}
                       <div className="relative z-10">
                         <p className="text-sm font-bold" style={{ color: formData.themeColors?.helpCenter?.ctaTitle || '#ffffff' }}>Prévia do bloco de contato</p>
                         <p className="text-xs mt-1" style={{ color: formData.themeColors?.helpCenter?.ctaText || '#d1d5db' }}>Com desenho de fundo configurável</p>
                       </div>
                     </div>
                   </div>
                </div>

                <div className="space-y-3">
                   <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Menu do Cliente</h4>
                   <p className="text-xs text-gray-500 dark:text-gray-400">Botões do painel Minha Conta</p>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-24">Ativo Fundo</label>
                     <input
                       type="color"
                       value={formData.themeColors?.customerDashboard?.activeBackground || '#5c3c92'}
                       onChange={(e) => updateThemeColors('customerDashboard', 'activeBackground', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-24">Ativo Texto</label>
                     <input
                       type="color"
                       value={formData.themeColors?.customerDashboard?.activeText || '#ffffff'}
                       onChange={(e) => updateThemeColors('customerDashboard', 'activeText', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-24">Ícone Ativo</label>
                     <input
                       type="color"
                       value={formData.themeColors?.customerDashboard?.activeIconBackground || '#38B2AC'}
                       onChange={(e) => updateThemeColors('customerDashboard', 'activeIconBackground', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-24">Inativo Fundo</label>
                     <input
                       type="color"
                       value={formData.themeColors?.customerDashboard?.inactiveBackground || '#ffffff'}
                       onChange={(e) => updateThemeColors('customerDashboard', 'inactiveBackground', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-24">Inativo Texto</label>
                     <input
                       type="color"
                       value={formData.themeColors?.customerDashboard?.inactiveText || '#4b5563'}
                       onChange={(e) => updateThemeColors('customerDashboard', 'inactiveText', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-24">Inativo Hover</label>
                     <input
                       type="color"
                       value={formData.themeColors?.customerDashboard?.inactiveHoverBackground || '#f9fafb'}
                       onChange={(e) => updateThemeColors('customerDashboard', 'inactiveHoverBackground', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-24">Sair Fundo</label>
                     <input
                       type="color"
                       value={formData.themeColors?.customerDashboard?.logoutBackground || '#ffffff'}
                       onChange={(e) => updateThemeColors('customerDashboard', 'logoutBackground', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-24">Sair Texto</label>
                     <input
                       type="color"
                       value={formData.themeColors?.customerDashboard?.logoutText || '#374151'}
                       onChange={(e) => updateThemeColors('customerDashboard', 'logoutText', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-24">Sair Borda</label>
                     <input
                       type="color"
                       value={formData.themeColors?.customerDashboard?.logoutBorder || '#e5e7eb'}
                       onChange={(e) => updateThemeColors('customerDashboard', 'logoutBorder', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="pt-2 space-y-2">
                      <button
                        className="w-full px-3 py-2 rounded-lg text-xs font-semibold"
                        style={{
                          backgroundColor: formData.themeColors?.customerDashboard?.activeBackground || '#5c3c92',
                          color: formData.themeColors?.customerDashboard?.activeText || '#ffffff'
                        }}
                      >
                        Botão Ativo
                      </button>
                      <button
                        className="w-full px-3 py-2 rounded-lg text-xs font-semibold border"
                        style={{
                          backgroundColor: formData.themeColors?.customerDashboard?.logoutBackground || '#ffffff',
                          color: formData.themeColors?.customerDashboard?.logoutText || '#374151',
                          borderColor: formData.themeColors?.customerDashboard?.logoutBorder || '#e5e7eb'
                        }}
                      >
                        Botão Desconectar
                      </button>
                   </div>
                </div>

              </div>
            </div>

            {/* Footer Section */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-4 dark:text-gray-100 dark:border-gray-800">Rodapé (Footer)</h3>
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Logo do Rodapé</label>
                  <div className="flex items-center gap-3">
                    <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/5 to-white text-theme-primary-dark dark:from-theme-primary-dark/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark/30 ${visualUploading.footerLogo ? 'opacity-60 pointer-events-none' : 'hover:from-theme-primary/10 hover:to-white hover:border-theme-primary/30 dark:hover:from-theme-primary-dark/30 dark:hover:to-gray-900'}`}>
                      <Upload className="w-3.5 h-3.5" />
                      Selecionar
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleVisualUpload('footerLogo', e)}
                      />
                    </label>
                    {formData.footerLogo && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setConfirmDelete({ type: 'visual', field: 'footerLogo' })}
                        className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                      >
                        <X className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                  {resolveImageUrl(formData.footerLogo) && (
                    <div className="mt-2 p-4 bg-gray-900 rounded-lg flex justify-center h-32 items-center dark:bg-gray-950">
                      <img 
                        src={resolveImageUrl(formData.footerLogo)} 
                        alt="Preview Footer" 
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2 dark:text-gray-200">Fundo do Rodapé</label>
                    {(() => {
                      const bg = formData.footerBackground;
                      const normalizedBg = (typeof bg === 'string')
                        ? { ...getDefaultFooterBackground(), image: bg, type: bg ? 'image' : 'gradient' }
                        : { ...getDefaultFooterBackground(), ...(bg || {}) };
                      const bgType = normalizedBg.type || 'gradient';
                      
                      return (
                        <div className="space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                            <select
                              value={bgType}
                              onChange={(e) => updateFooterBackground({ type: e.target.value })}
                              className="w-full sm:w-64 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                            >
                              <option value="image">Imagem</option>
                              <option value="solid">Cor sólida</option>
                              <option value="gradient">Gradiente</option>
                            </select>
                          </div>

                          {bgType === 'image' && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-3">
                                <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/5 to-white text-theme-primary-dark dark:from-theme-primary-dark/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark/30 ${visualUploading.footerBackground ? 'opacity-60 pointer-events-none' : 'hover:from-theme-primary/10 hover:to-white hover:border-theme-primary/30 dark:hover:from-theme-primary-dark/30 dark:hover:to-gray-900'}`}>
                                  <Upload className="w-3.5 h-3.5" />
                                  {visualUploading.footerBackground ? 'Enviando...' : 'Selecionar'}
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={handleFooterBackgroundUpload}
                                    disabled={visualUploading.footerBackground}
                                  />
                                </label>
                                {normalizedBg.image && (
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={handleFooterBackgroundRemove}
                                    className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </Button>
                                )}
                              </div>
                              <p className="text-xs text-gray-500 mt-1 dark:text-gray-400">Deixe vazio para usar o padrão.</p>
                              {normalizedBg.image && (
                                <div className="mt-2 p-4 rounded-lg flex justify-center h-32 items-center bg-cover bg-center" style={{ backgroundImage: `url(${resolveImageUrl(normalizedBg.image)})` }}>
                                </div>
                              )}
                            </div>
                          )}

                          {bgType === 'solid' && (
                            <div className="flex items-center gap-4">
                              <label className="text-sm text-gray-600 dark:text-gray-300">Cor</label>
                              <input
                                type="color"
                                value={normalizedBg.solid || '#111827'}
                                onChange={(e) => updateFooterBackground({ solid: e.target.value })}
                                className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                              />
                            </div>
                          )}

                          {bgType === 'gradient' && (
                            <div className="flex flex-wrap items-center gap-4">
                              <div className="flex items-center gap-2">
                                <label className="text-sm text-gray-600 dark:text-gray-300">Cor 1</label>
                                <input
                                  type="color"
                                  value={normalizedBg.gradientFrom || '#111827'}
                                  onChange={(e) => updateFooterBackground({ gradientFrom: e.target.value })}
                                  className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                                />
                              </div>
                              <div className="flex items-center gap-2">
                                <label className="text-sm text-gray-600 dark:text-gray-300">Cor 2</label>
                                <input
                                  type="color"
                                  value={normalizedBg.gradientTo || '#581c87'}
                                  onChange={(e) => updateFooterBackground({ gradientTo: e.target.value })}
                                  className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2 dark:text-gray-200">Cor do Texto do Rodapé</label>
                    <div className="flex items-center gap-4">
                      <input
                        type="color"
                        value={formData.footerTextColor || '#ffffff'}
                        onChange={(e) => setFormData(prev => ({ ...prev, footerTextColor: e.target.value }))}
                        className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                      />
                      <span className="text-sm text-gray-500">{formData.footerTextColor || '#ffffff'}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Social Icons Section */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-4 dark:text-gray-100 dark:border-gray-800">Ícones de Redes Sociais</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                {[
                  { key: 'instagramIcon', label: 'Instagram' },
                  { key: 'tiktokIcon', label: 'TikTok' },
                  { key: 'youtubeIcon', label: 'YouTube' },
                  { key: 'shopeeIcon', label: 'Shopee' },
                  { key: 'mercadolivreIcon', label: 'Mercado Livre' },
                  { key: 'amazonIcon', label: 'Amazon' }
                ].map(({ key, label }) => (
                  <div key={key}>
                    <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">{label}</label>
                    <div className="flex items-center gap-3">
                      <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/5 to-white text-theme-primary-dark dark:from-theme-primary-dark/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark/30 ${visualUploading[key] ? 'opacity-60 pointer-events-none' : 'hover:from-theme-primary/10 hover:to-white hover:border-theme-primary/30 dark:hover:from-theme-primary-dark/30 dark:hover:to-gray-900'}`}>
                        <Upload className="w-3.5 h-3.5" />
                        {visualUploading[key] ? '...' : 'Selecionar'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleVisualUpload(key, e)}
                          disabled={visualUploading[key]}
                        />
                      </label>
                      {formData[key] && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleVisualRemove(key)}
                          className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                        >
                          <X className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                    {resolveImageUrl(formData[key]) && (
                      <div className="mt-2 p-2 bg-gray-50 rounded-lg flex justify-center h-20 items-center dark:bg-gray-800 border dark:border-gray-700">
                        <img 
                          src={resolveImageUrl(formData[key])} 
                          alt={`Preview ${label}`} 
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-4 dark:text-gray-100 dark:border-gray-800">Botões da Home</h3>
              <div className="space-y-4 p-4 bg-gray-50 rounded-lg dark:bg-gray-800/50 border dark:border-gray-800">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <label className="text-sm text-gray-600 dark:text-gray-300 w-24">Estilo</label>
                  <select
                    value={homeButtonsEffects.variant || 'classic'}
                    onChange={(e) => updateHomeButtonsEffects({ variant: e.target.value })}
                    className="w-full sm:w-64 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                  >
                    <option value="classic">Clássico</option>
                    <option value="soft">Suave</option>
                    <option value="none">Desativado</option>
                  </select>
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Shimmer</label>
                    <input
                      type="color"
                      value={homeButtonsEffects.shimmerColor || '#ffffff'}
                      onChange={(e) => updateHomeButtonsEffects({ shimmerColor: e.target.value })}
                      className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Borda</label>
                    <input
                      type="color"
                      value={homeButtonsEffects.borderColor || '#facc15'}
                      onChange={(e) => updateHomeButtonsEffects({ borderColor: e.target.value })}
                      disabled={homeButtonsEffects.disableBorder}
                      className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer disabled:opacity-50"
                    />
                    <label className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                      <input
                        type="checkbox"
                        checked={homeButtonsEffects.disableBorder || false}
                        onChange={(e) => updateHomeButtonsEffects({ disableBorder: e.target.checked })}
                      className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer"
                    />
                      Desativar
                    </label>
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Glow</label>
                    <input
                      type="color"
                      value={homeButtonsEffects.glowColor || '#f59e0b'}
                      onChange={(e) => updateHomeButtonsEffects({ glowColor: e.target.value })}
                      className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <label className="text-sm text-gray-600 dark:text-gray-300">Intensidade</label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={homeButtonsEffectsIntensity}
                    onChange={(e) => updateHomeButtonsEffects({ intensity: Number(e.target.value) })}
                    className="w-40 accent-theme-primary"
                  />
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={homeButtonsEffectsIntensity}
                    onChange={(e) => updateHomeButtonsEffects({ intensity: Number(e.target.value) })}
                    className="w-24 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-4 dark:text-gray-100 dark:border-gray-800">Barra de Pesquisa</h3>
              <div className="space-y-4 p-4 bg-gray-50 rounded-lg dark:bg-gray-800/50 border dark:border-gray-800">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <label className="text-sm text-gray-600 dark:text-gray-300 w-24">Estilo</label>
                  <select
                    value={searchBarStyle.variant || 'classic'}
                    onChange={(e) => updateSearchBarStyle({ variant: e.target.value })}
                  className="w-full sm:w-64 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                >
                    <option value="classic">Clássico</option>
                    <option value="soft">Suave</option>
                    <option value="flat">Plano</option>
                  </select>
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Fundo</label>
                    <input
                      type="color"
                      value={searchBarStyle.backgroundColor || '#ffffff'}
                      onChange={(e) => updateSearchBarStyle({ backgroundColor: e.target.value })}
                      className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Borda</label>
                    <input
                      type="color"
                      value={searchBarStyle.borderColor || '#e5e7eb'}
                      onChange={(e) => updateSearchBarStyle({ borderColor: e.target.value })}
                      className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Texto</label>
                    <input
                      type="color"
                      value={searchBarStyle.textColor || '#4b5563'}
                      onChange={(e) => updateSearchBarStyle({ textColor: e.target.value })}
                      className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Placeholder</label>
                    <input
                      type="color"
                      value={searchBarStyle.placeholderColor || '#9ca3af'}
                      onChange={(e) => updateSearchBarStyle({ placeholderColor: e.target.value })}
                      className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-sm text-gray-600 dark:text-gray-300">Texto do Placeholder</label>
                  <input
                    type="text"
                    value={searchBarStyle.placeholderText || 'Encontre aqui um mundo de diversão...'}
                    onChange={(e) => updateSearchBarStyle({ placeholderText: e.target.value })}
                    className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                  />
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Raio</label>
                    <input
                      type="range"
                      min="0"
                      max="1000"
                      step="1"
                      value={Number(searchBarStyle.radius ?? 999)}
                      onChange={(e) => updateSearchBarStyle({ radius: Number(e.target.value) })}
                      className="w-32 accent-theme-primary"
                    />
                    <input
                      type="number"
                      min="0"
                      max="1000"
                      step="1"
                      value={Number(searchBarStyle.radius ?? 999)}
                      onChange={(e) => updateSearchBarStyle({ radius: Number(e.target.value) })}
                      className="w-20 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Largura</label>
                    <input
                      type="range"
                      min="0"
                      max="6"
                      step="1"
                      value={Number(searchBarStyle.borderWidth ?? 1)}
                      onChange={(e) => updateSearchBarStyle({ borderWidth: Number(e.target.value) })}
                      className="w-24 accent-theme-primary"
                    />
                    <input
                      type="number"
                      min="0"
                      max="6"
                      step="1"
                      value={Number(searchBarStyle.borderWidth ?? 1)}
                      onChange={(e) => updateSearchBarStyle({ borderWidth: Number(e.target.value) })}
                      className="w-16 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Sombra</label>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="1"
                      value={Number(searchBarStyle.shadowStrength ?? 20)}
                      onChange={(e) => updateSearchBarStyle({ shadowStrength: Number(e.target.value) })}
                      className="w-24 accent-theme-primary"
                    />
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      value={Number(searchBarStyle.shadowStrength ?? 20)}
                      onChange={(e) => updateSearchBarStyle({ shadowStrength: Number(e.target.value) })}
                      className="w-16 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Glow</label>
                    <input
                      type="color"
                      value={searchBarStyle.glowColor || '#f59e0b'}
                      onChange={(e) => updateSearchBarStyle({ glowColor: e.target.value })}
                      className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Intensidade</label>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="1"
                      value={Number(searchBarStyle.glowStrength ?? 50)}
                      onChange={(e) => updateSearchBarStyle({ glowStrength: Number(e.target.value) })}
                      className="w-24 accent-theme-primary"
                    />
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      value={Number(searchBarStyle.glowStrength ?? 50)}
                      onChange={(e) => updateSearchBarStyle({ glowStrength: Number(e.target.value) })}
                      className="w-16 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Hover</label>
                    <input
                      type="number"
                      min="1"
                      max="1.2"
                      step="0.01"
                      value={Number(searchBarStyle.hoverScale ?? 1.01)}
                      onChange={(e) => updateSearchBarStyle({ hoverScale: Number(e.target.value) })}
                      className="w-20 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Focus</label>
                    <input
                      type="color"
                      value={searchBarStyle.focusRingColor || '#a855f7'}
                      onChange={(e) => updateSearchBarStyle({ focusRingColor: e.target.value })}
                      className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Largura</label>
                    <input
                      type="range"
                      min="0"
                      max="8"
                      step="1"
                      value={Number(searchBarStyle.focusRingWidth ?? 2)}
                      onChange={(e) => updateSearchBarStyle({ focusRingWidth: Number(e.target.value) })}
                      className="w-24 accent-theme-primary"
                    />
                    <input
                      type="number"
                      min="0"
                      max="8"
                      step="1"
                      value={Number(searchBarStyle.focusRingWidth ?? 2)}
                      onChange={(e) => updateSearchBarStyle({ focusRingWidth: Number(e.target.value) })}
                      className="w-16 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Scale</label>
                    <input
                      type="number"
                      min="1"
                      max="1.2"
                      step="0.01"
                      value={Number(searchBarStyle.focusScale ?? 1)}
                      onChange={(e) => updateSearchBarStyle({ focusScale: Number(e.target.value) })}
                      className="w-20 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4 p-4 bg-gray-50 rounded-lg dark:bg-gray-800/50 border dark:border-gray-800">
                <div className="text-sm font-semibold text-gray-700 dark:text-gray-200">Botão de Busca</div>
                <div className="grid md:grid-cols-3 gap-4">
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Gradiente 1</label>
                    <input
                      type="color"
                      value={searchBarStyle.buttonFrom || '#facc15'}
                      onChange={(e) => updateSearchBarStyle({ buttonFrom: e.target.value })}
                      className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Gradiente 2</label>
                    <input
                      type="color"
                      value={searchBarStyle.buttonTo || '#f97316'}
                      onChange={(e) => updateSearchBarStyle({ buttonTo: e.target.value })}
                      className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Ícone</label>
                    <input
                      type="color"
                      value={searchBarStyle.buttonIconColor || '#ffffff'}
                      onChange={(e) => updateSearchBarStyle({ buttonIconColor: e.target.value })}
                      className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Borda</label>
                    <input
                      type="color"
                      value={searchBarStyle.buttonBorderColor || '#ffffff'}
                      onChange={(e) => updateSearchBarStyle({ buttonBorderColor: e.target.value })}
                      className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Alpha</label>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="1"
                      value={Math.round(Number(searchBarStyle.buttonBorderAlpha ?? 0.5) * 100)}
                      onChange={(e) => updateSearchBarStyle({ buttonBorderAlpha: Number(e.target.value) / 100 })}
                      className="w-24 accent-theme-primary"
                    />
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      value={Math.round(Number(searchBarStyle.buttonBorderAlpha ?? 0.5) * 100)}
                      onChange={(e) => updateSearchBarStyle({ buttonBorderAlpha: Number(e.target.value) / 100 })}
                      className="w-16 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Hover</label>
                    <input
                      type="number"
                      min="1"
                      max="1.2"
                      step="0.01"
                      value={Number(searchBarStyle.buttonHoverScale ?? 1.05)}
                      onChange={(e) => updateSearchBarStyle({ buttonHoverScale: Number(e.target.value) })}
                      className="w-20 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Active</label>
                    <input
                      type="number"
                      min="0.9"
                      max="1"
                      step="0.01"
                      value={Number(searchBarStyle.buttonActiveScale ?? 0.98)}
                      onChange={(e) => updateSearchBarStyle({ buttonActiveScale: Number(e.target.value) })}
                      className="w-20 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={searchBarStyle.buttonShimmer ?? true}
                      onChange={(e) => updateSearchBarStyle({ buttonShimmer: e.target.checked })}
                      className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer"
                    />
                    <span className="text-sm text-gray-600 dark:text-gray-300">Shimmer</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Header Stars Effect Section */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-4 flex items-center gap-2 dark:text-gray-100 dark:border-gray-800">
                <Star className="w-5 h-5 text-theme-primary" />
                Efeito de Estrelas (Background)
              </h3>
              
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={headerStarsEffect.enabled}
                      onChange={(e) => updateHeaderStarsEffect({ enabled: e.target.checked })}
                      className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-5 h-5"
                    />
                    <span className="font-medium text-gray-700 dark:text-gray-200">Habilitar Efeito</span>
                  </label>
                </div>

                {headerStarsEffect.enabled && (
                  <div className="grid md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className="space-y-4">
                      <div>
                        <div className="flex justify-between mb-1">
                          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Opacidade (%)</label>
                          <span className="text-sm text-gray-500">{headerStarsEffect.opacity}%</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={headerStarsEffect.opacity}
                          onChange={(e) => updateHeaderStarsEffect({ opacity: Number(e.target.value) })}
                          className="w-full accent-theme-primary"
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Velocidade da Animação</label>
                        <select
                          value={headerStarsEffect.animationSpeed}
                          onChange={(e) => updateHeaderStarsEffect({ animationSpeed: e.target.value })}
                          className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        >
                          <option value="slow">Lento</option>
                          <option value="normal">Normal</option>
                          <option value="fast">Rápido</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-4">
                       <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">URL da Imagem (Textura)</label>
                        <input
                          type="text"
                          value={headerStarsEffect.image}
                          onChange={(e) => updateHeaderStarsEffect({ image: e.target.value })}
                          className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                          placeholder="https://..."
                        />
                        <p className="text-xs text-gray-500 mt-1">Padrão: Transparent Textures Stardust</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Scrollbar Section */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-4 dark:text-gray-100 dark:border-gray-800">Barra de Rolagem (Scrollbar)</h3>
              
              <div className="space-y-4 p-4 bg-gray-50 rounded-lg dark:bg-gray-800/50 border dark:border-gray-800">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-400 w-24">Tipo</label>
                    <select
                      value={formData.scrollbar?.type || 'gradient'}
                      onChange={(e) => setFormData(prev => ({ ...prev, scrollbar: { ...prev.scrollbar, type: e.target.value } }))}
                      className="w-full sm:w-64 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    >
                      <option value="solid">Cor sólida</option>
                      <option value="gradient">Gradiente</option>
                    </select>
                  </div>

                  {formData.scrollbar?.type === 'solid' && (
                    <div className="flex items-center gap-4">
                      <label className="text-sm text-gray-600 dark:text-gray-300 w-24">Cor</label>
                      <input
                        type="color"
                        value={formData.scrollbar?.thumbColor || '#a855f7'}
                        onChange={(e) => setFormData(prev => ({ ...prev, scrollbar: { ...prev.scrollbar, thumbColor: e.target.value } }))}
                        className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                      />
                    </div>
                  )}

                  {(formData.scrollbar?.type === 'gradient' || !formData.scrollbar?.type) && (
                    <div className="flex flex-wrap items-center gap-4">
                      <div className="flex items-center gap-2">
                        <label className="text-sm text-gray-600 dark:text-gray-300">Cor Inicial</label>
                        <input
                          type="color"
                          value={formData.scrollbar?.gradientFrom || '#a855f7'}
                          onChange={(e) => setFormData(prev => ({ ...prev, scrollbar: { ...prev.scrollbar, gradientFrom: e.target.value } }))}
                          className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="text-sm text-gray-600 dark:text-gray-300">Cor Final</label>
                        <input
                          type="color"
                          value={formData.scrollbar?.gradientTo || '#ec4899'}
                          onChange={(e) => setFormData(prev => ({ ...prev, scrollbar: { ...prev.scrollbar, gradientTo: e.target.value } }))}
                          className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                        />
                      </div>
                    </div>
                  )}
              </div>
            </div>

          </motion.div>
        );

      case 'email':
        return (
          <motion.div 
            key="email"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            {/* Transactional Email Settings */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
                <h3 className="text-xl font-bold text-gray-800 border-b pb-4 flex items-center gap-2 dark:text-gray-100 dark:border-gray-800">
                    <Shield className="w-5 h-5 text-theme-primary" />
                    E-mail do Sistema (Códigos, Recuperação)
                </h3>
                
                <div className="grid md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Host SMTP</label>
                        <input 
                            type="text" 
                            value={emailSettings.smtp_host || ''}
                            onChange={(e) => setEmailSettings({...emailSettings, smtp_host: e.target.value})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="smtp.gmail.com"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Porta SMTP</label>
                        <input 
                            type="number" 
                            value={emailSettings.smtp_port || 587}
                            onChange={(e) => setEmailSettings({...emailSettings, smtp_port: parseInt(e.target.value)})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="587"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Usuário SMTP</label>
                        <input 
                            type="text" 
                            value={emailSettings.smtp_user || ''}
                            onChange={(e) => setEmailSettings({...emailSettings, smtp_user: e.target.value})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="seu-email@gmail.com"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Senha SMTP</label>
                        <input 
                            type="password" 
                            value={emailSettings.smtp_pass || ''}
                            onChange={(e) => setEmailSettings({...emailSettings, smtp_pass: e.target.value})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="Deixe vazio para manter a atual"
                        />
                    </div>
                    <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">E-mail de Envio (From)</label>
                        <input 
                            type="text" 
                            value={emailSettings.email_from || ''}
                            onChange={(e) => setEmailSettings({...emailSettings, email_from: e.target.value})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="noreply@bibimix.com"
                        />
                    </div>
                    <div className="md:col-span-2 flex items-center pt-2">
                        <label className="flex items-center space-x-2 cursor-pointer select-none">
                            <input 
                                type="checkbox"
                                checked={emailSettings.smtp_secure || false}
                                onChange={(e) => setEmailSettings({...emailSettings, smtp_secure: e.target.checked})}
                                className="w-5 h-5 text-theme-primary rounded focus:ring-theme-primary border-gray-300 dark:border-gray-700 dark:bg-gray-900"
                            />
                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Usar conexão segura (SSL/TLS)</span>
                        </label>
                    </div>
                </div>

                <div className="flex justify-end pt-4 border-t gap-3 dark:border-gray-800">
                  <Button 
                    type="button" 
                    onClick={() => testEmailSettings('transactional')} 
                    disabled={testingEmail}
                    variant="outline"
                    className="bg-theme-primary text-theme-primary-foreground hover:bg-theme-primary/90 border-theme-primary dark:bg-theme-primary dark:text-theme-primary-foreground dark:hover:bg-theme-primary/90 dark:border-theme-primary"
                  >
                    {testingEmail ? 'Testando...' : 'Testar Conexão Sistema'}
                  </Button>
                  <Button onClick={() => saveEmailSettings('Sistema')} size="lg" className="bg-theme-primary hover:bg-theme-primary/90 text-theme-primary-foreground shadow-lg shadow-theme-primary/20">
                    <Save className="w-5 h-5 mr-2" />
                    Salvar Sistema
                  </Button>
                </div>
            </div>

            {/* Newsletter Email Settings */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
                <h3 className="text-xl font-bold text-gray-800 border-b pb-4 flex items-center gap-2 dark:text-gray-100 dark:border-gray-800">
                    <Mail className="w-5 h-5 text-theme-primary" />
                    E-mail de Marketing (Newsletter)
                </h3>
                
                <div className="grid md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Host SMTP</label>
                        <input 
                            type="text" 
                            value={emailSettings.newsletter_smtp_host || ''}
                            onChange={(e) => setEmailSettings({...emailSettings, newsletter_smtp_host: e.target.value})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="smtp.marketing.com"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Porta SMTP</label>
                        <input 
                            type="number" 
                            value={emailSettings.newsletter_smtp_port || 587}
                            onChange={(e) => setEmailSettings({...emailSettings, newsletter_smtp_port: parseInt(e.target.value)})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="587"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Usuário SMTP</label>
                        <input 
                            type="text" 
                            value={emailSettings.newsletter_smtp_user || ''}
                            onChange={(e) => setEmailSettings({...emailSettings, newsletter_smtp_user: e.target.value})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="marketing@bibimix.com"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Senha SMTP</label>
                        <input 
                            type="password" 
                            value={emailSettings.newsletter_smtp_pass || ''}
                            onChange={(e) => setEmailSettings({...emailSettings, newsletter_smtp_pass: e.target.value})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="Deixe vazio para manter a atual"
                        />
                    </div>
                    <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">E-mail de Envio (From)</label>
                        <input 
                            type="text" 
                            value={emailSettings.newsletter_email_from || ''}
                            onChange={(e) => setEmailSettings({...emailSettings, newsletter_email_from: e.target.value})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="news@bibimix.com"
                        />
                    </div>
                    <div className="md:col-span-2 flex items-center pt-2">
                        <label className="flex items-center space-x-2 cursor-pointer select-none">
                            <input 
                                type="checkbox"
                                checked={emailSettings.newsletter_smtp_secure || false}
                                onChange={(e) => setEmailSettings({...emailSettings, newsletter_smtp_secure: e.target.checked})}
                                className="w-5 h-5 text-theme-primary rounded focus:ring-theme-primary border-gray-300 dark:border-gray-700 dark:bg-gray-900"
                            />
                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Usar conexão segura (SSL/TLS)</span>
                        </label>
                    </div>
                </div>

                <div className="flex justify-end pt-4 border-t gap-3 dark:border-gray-800">
                  <Button 
                    type="button" 
                    onClick={() => testEmailSettings('newsletter')} 
                    disabled={testingNewsletterEmail}
                    variant="outline"
                    className="bg-theme-primary text-theme-primary-foreground hover:bg-theme-primary/90 border-theme-primary dark:bg-theme-primary dark:text-theme-primary-foreground dark:hover:bg-theme-primary/90 dark:border-theme-primary"
                  >
                    {testingNewsletterEmail ? 'Testando...' : 'Testar Conexão Marketing'}
                  </Button>
                  <Button onClick={() => saveEmailSettings('Marketing')} size="lg" className="bg-theme-primary hover:bg-theme-primary/90 text-theme-primary-foreground shadow-lg shadow-theme-primary/20">
                    <Save className="w-5 h-5 mr-2" />
                    Salvar Marketing
                  </Button>
                </div>
            </div>

            {/* Order Notification Email Settings */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
                <h3 className="text-xl font-bold text-gray-800 border-b pb-4 flex items-center gap-2 dark:text-gray-100 dark:border-gray-800">
                    <Bell className="w-5 h-5 text-theme-primary" />
                    Notificações de Pedidos (Alertas)
                </h3>
                
                <div className="grid md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Host SMTP</label>
                        <input 
                            type="text" 
                            value={emailSettings.orders_smtp_host || ''}
                            onChange={(e) => setEmailSettings({...emailSettings, orders_smtp_host: e.target.value})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="smtp.zoho.com"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Porta SMTP</label>
                        <input 
                            type="number" 
                            value={emailSettings.orders_smtp_port || 587}
                            onChange={(e) => setEmailSettings({...emailSettings, orders_smtp_port: parseInt(e.target.value)})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="587"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Usuário SMTP</label>
                        <input 
                            type="text" 
                            value={emailSettings.orders_smtp_user || ''}
                            onChange={(e) => setEmailSettings({...emailSettings, orders_smtp_user: e.target.value})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="pedidos@bibimix.com"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Senha SMTP</label>
                        <input 
                            type="password" 
                            value={emailSettings.orders_smtp_pass || ''}
                            onChange={(e) => setEmailSettings({...emailSettings, orders_smtp_pass: e.target.value})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="Deixe vazio para manter a atual"
                        />
                    </div>
                    <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">E-mail de Envio (From)</label>
                        <input 
                            type="text" 
                            value={emailSettings.orders_email_from || ''}
                            onChange={(e) => setEmailSettings({...emailSettings, orders_email_from: e.target.value})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="pedidos@bibimix.com"
                        />
                    </div>
                    <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">E-mail para Receber Notificações</label>
                        <input 
                            type="text" 
                            value={emailSettings.orders_notification_email || ''}
                            onChange={(e) => setEmailSettings({...emailSettings, orders_notification_email: e.target.value})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="admin@bibimix.com"
                        />
                        <p className="text-xs text-gray-500 mt-1 dark:text-gray-400">Este endereço receberá um e-mail sempre que um novo pedido for criado.</p>
                    </div>
                    <div className="md:col-span-2 flex items-center pt-2">
                        <label className="flex items-center space-x-2 cursor-pointer select-none">
                            <input 
                                type="checkbox"
                                checked={emailSettings.orders_smtp_secure || false}
                                onChange={(e) => setEmailSettings({...emailSettings, orders_smtp_secure: e.target.checked})}
                                className="w-5 h-5 text-theme-primary rounded focus:ring-theme-primary border-gray-300 dark:border-gray-700 dark:bg-gray-900"
                            />
                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Usar conexão segura (SSL/TLS)</span>
                        </label>
                    </div>
                </div>

                <div className="flex justify-end pt-4 border-t gap-3 dark:border-gray-800">
                  <Button 
                    type="button" 
                    onClick={() => testEmailSettings('orders')} 
                    disabled={testingOrderEmail}
                    variant="outline"
                    className="bg-theme-primary text-theme-primary-foreground hover:bg-theme-primary/90 border-theme-primary dark:bg-theme-primary dark:text-theme-primary-foreground dark:hover:bg-theme-primary/90 dark:border-theme-primary"
                  >
                    {testingOrderEmail ? 'Testando...' : 'Testar Conexão Pedidos'}
                  </Button>
                  <Button onClick={() => saveEmailSettings('Pedidos')} size="lg" className="bg-theme-primary hover:bg-theme-primary/90 text-theme-primary-foreground shadow-lg shadow-theme-primary/20">
                    <Save className="w-5 h-5 mr-2" />
                    Salvar Pedidos
                  </Button>
                </div>
            </div>
          </motion.div>
        );

      case 'security':
        return (
          <motion.div
            key="security"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between border-b pb-4 dark:border-gray-800">
                <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2 dark:text-gray-100">
                  <Shield className="w-5 h-5 text-theme-primary" />
                  Máquinas Confiáveis (2FA)
                </h3>
                <Button
                  type="button"
                  onClick={fetchTrustedIps}
                  variant="outline"
                  className="dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                >
                  Atualizar Lista
                </Button>
              </div>

              <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-sm text-blue-800 dark:bg-blue-900/10 dark:border-blue-900/30 dark:text-blue-200">
                Se um IP não estiver nesta lista, o login admin exigirá código 2FA enviado para <strong>rg142silva@gmail.com</strong>.
              </div>

              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={revokeAllTrustedIps}
                  disabled={revokingAllTrustedIps || loadingTrustedIps || trustedIps.length === 0}
                  className="border-red-200 text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-900/20"
                >
                  {revokingAllTrustedIps ? 'Revogando...' : 'Revogar Todos os IPs'}
                </Button>
              </div>

              {loadingTrustedIps ? (
                <div className="text-sm text-gray-500 dark:text-gray-400">Carregando IPs confiáveis...</div>
              ) : trustedIps.length === 0 ? (
                <div className="text-sm text-gray-500 dark:text-gray-400">Nenhum IP confiável ativo.</div>
              ) : (
                <div className="space-y-3">
                  {trustedIps.map((ipItem) => (
                    <div key={ipItem.id} className="border rounded-xl p-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between dark:border-gray-800">
                      <div>
                        <div className="font-semibold text-gray-800 dark:text-gray-100">{ipItem.ipAddress}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {ipItem.label || 'trusted-machine'} · Criado em {new Date(ipItem.createdAt).toLocaleString('pt-BR')}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          Último uso: {ipItem.lastUsedAt ? new Date(ipItem.lastUsedAt).toLocaleString('pt-BR') : 'nunca'}
                          {ipItem.isCurrent ? ' · IP atual' : ''}
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => revokeTrustedIp(ipItem.id)}
                        disabled={revokingTrustedIpId === ipItem.id}
                        className="border-red-200 text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-900/20"
                      >
                        {revokingTrustedIpId === ipItem.id ? 'Removendo...' : 'Remover'}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        );

      case 'oauth_google':
        return (
          <motion.div
            key="oauth_google"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-4 flex items-center gap-2 dark:text-gray-100 dark:border-gray-800">
                <Shield className="w-5 h-5 text-theme-primary" />
                OAuth Google (Login com Google)
              </h3>

              <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 text-sm text-amber-800 dark:bg-amber-900/10 dark:border-amber-900/30 dark:text-amber-200">
                Esta seção controla os dados usados pelo site para iniciar o login com Google. O nome exibido no popup e o e-mail oficial de suporte são definidos no Google Cloud Console.
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="md:col-span-2 flex items-center pt-1">
                  <label className="flex items-center space-x-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(googleOauthSettings.googleOauthEnabled)}
                      onChange={(e) => setGoogleOauthSettings({ ...googleOauthSettings, googleOauthEnabled: e.target.checked })}
                      className="w-5 h-5 text-theme-primary rounded focus:ring-theme-primary border-gray-300 dark:border-gray-700 dark:bg-gray-900"
                    />
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Ativar botão "Entrar com Google"</span>
                  </label>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Google Client ID</label>
                  <input
                    type="text"
                    value={googleOauthSettings.googleClientId || ''}
                    onChange={(e) => setGoogleOauthSettings({ ...googleOauthSettings, googleClientId: e.target.value })}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                    placeholder="1234567890-abc123def456.apps.googleusercontent.com"
                  />
                  <p className="text-xs text-gray-500 mt-1 dark:text-gray-400">Configure este valor no Google Cloud Console → APIs e serviços → Credenciais.</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">E-mail de suporte OAuth (referência)</label>
                  <input
                    type="email"
                    value={googleOauthSettings.googleSupportEmail || ''}
                    onChange={(e) => setGoogleOauthSettings({ ...googleOauthSettings, googleSupportEmail: e.target.value })}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                    placeholder="suporte@seudominio.com"
                  />
                </div>

              </div>

              <div className="flex justify-end pt-4 border-t dark:border-gray-800">
                <Button
                  onClick={saveGoogleOauthSettings}
                  disabled={savingGoogleOauth}
                  size="lg"
                  className="bg-theme-primary hover:bg-theme-primary/90 text-theme-primary-foreground shadow-lg shadow-theme-primary/20"
                >
                  <Save className="w-5 h-5 mr-2" />
                  {savingGoogleOauth ? 'Salvando...' : 'Salvar OAuth Google'}
                </Button>
              </div>
            </div>
          </motion.div>
        );

      case 'customers':
        return (
          <motion.div
            key="customers"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="bg-white p-6 rounded-2xl shadow-sm border dark:bg-gray-900 dark:border-gray-800"
          >
            <CustomerManagement />
          </motion.div>
        );

      case 'admin_users':
        return (
          <motion.div
            key="admin_users"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="bg-white p-6 rounded-2xl shadow-sm border dark:bg-gray-900 dark:border-gray-800"
          >
            <AdminUserManagement />
          </motion.div>
        );

      default:
        return null;
    }
  };

  const confirmTitle = confirmDelete?.type === 'navIcon'
    ? 'Excluir ícone?'
    : confirmDelete?.type === 'navItem'
      ? 'Excluir item?'
      : confirmDelete?.type === 'topBarItem'
        ? 'Excluir aviso?'
      : 'Excluir imagem?';
  const confirmTarget = confirmDelete?.type === 'visual'
    ? (visualFieldLabels[confirmDelete.field] || 'esta imagem')
    : confirmDelete?.type === 'navIcon'
      ? (formData.navItems[confirmDelete.index]?.label || `Item ${confirmDelete.index + 1}`)
      : confirmDelete?.type === 'navItem'
        ? (formData.navItems[confirmDelete.index]?.label || `Item ${confirmDelete.index + 1}`)
        : confirmDelete?.type === 'topBarItem'
          ? (formData.topBarItems[confirmDelete.index]?.text || `Aviso ${confirmDelete.index + 1}`)
        : '';
  const confirmDescription = confirmDelete?.type === 'navIcon'
    ? `Tem certeza que deseja excluir o ícone${confirmTarget ? ` de "${confirmTarget}"` : ''}?`
    : confirmDelete?.type === 'navItem'
      ? `Tem certeza que deseja excluir o item${confirmTarget ? ` "${confirmTarget}"` : ''}?`
      : confirmDelete?.type === 'topBarItem'
        ? `Tem certeza que deseja excluir o aviso${confirmTarget ? ` "${confirmTarget}"` : ''}?`
      : `Tem certeza que deseja excluir ${confirmTarget}?`;

  return (
    <div className="max-w-7xl mx-auto">
      <h2 className="text-3xl font-bold text-gray-800 mb-8 dark:text-gray-100">Configurações do Site</h2>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar */}
        <aside className="lg:w-64 shrink-0">
           <div className="sticky top-8 bg-white p-4 rounded-3xl shadow-sm border border-gray-100 dark:bg-gray-900 dark:border-gray-800">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest px-4 mb-4 dark:text-gray-500">Configurações</p>
              <div className="space-y-2">
                 {SECTIONS.map(section => {
                    const Icon = section.icon;
                    const isActive = activeSection === section.id;
                    return (
                        <button
                            key={section.id}
                            onClick={() => setActiveSection(section.id)}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-300 group ${
                                isActive 
                                    ? 'bg-theme-primary text-theme-primary-foreground shadow-lg shadow-theme-primary/20 translate-x-2 dark:shadow-theme-primary/30' 
                                    : 'text-gray-600 hover:bg-theme-primary/10 hover:text-theme-sidebar-hover-text dark:text-gray-300 dark:hover:bg-theme-primary/20 dark:hover:text-theme-sidebar-hover-text/90'
                            }`}
                            style={!isActive ? { backgroundColor: 'var(--color-sidebar-inactive-bg, transparent)' } : undefined}
                        >
                            <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-theme-primary-foreground' : 'text-gray-400 group-hover:text-theme-sidebar-hover-text dark:text-gray-500 dark:group-hover:text-theme-sidebar-hover-text/80'}`} />
                            <span className="font-bold text-sm text-left">{section.label}</span>
                            <ChevronRight className={`w-4 h-4 ml-auto transition-transform ${isActive ? 'opacity-100 rotate-0' : 'opacity-0 -rotate-90'}`} />
                        </button>
                    );
                 })}
              </div>
           </div>
        </aside>

        {/* Content Area */}
        <div className="flex-1">
            <AnimatePresence mode="wait">
                {renderContent()}
            </AnimatePresence>
        </div>
      </div>

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-6 animate-in zoom-in-95 duration-200 dark:bg-gray-900">
            <div className="flex items-center gap-4 text-red-600 dark:text-red-400">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center dark:bg-red-900/30">
                <Trash2 size={24} />
              </div>
              <div>
                <h3 className="text-xl font-black">{confirmTitle}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Confirme a exclusão.</p>
              </div>
            </div>

            <div className="bg-red-50 p-4 rounded-2xl flex gap-3 border border-red-100 dark:bg-red-900/10 dark:border-red-900/30">
              <Trash2 className="text-red-600 shrink-0 dark:text-red-400" size={20} />
              <p className="text-xs text-red-700 leading-relaxed dark:text-red-300">{confirmDescription}</p>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                onClick={() => setConfirmDelete(null)}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                onClick={handleConfirmDelete}
              >
                Confirmar Exclusão
              </Button>
            </div>
          </div>
        </div>
      )}
      
      {blockedDeletion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-300 transform transition-all dark:bg-gray-900">
             {/* BLOCKED STATE - FLASHY */}
             <div className="bg-red-50 p-8 flex flex-col items-center justify-center text-center border-b border-red-100 relative dark:bg-red-900/10 dark:border-red-900/30">
               <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-[0_8px_30px_rgb(0,0,0,0.05)] mb-4 z-10 dark:bg-gray-900">
                   <AlertTriangle className="w-12 h-12 text-red-500 fill-red-50 dark:text-red-400 dark:fill-red-900/30" />
               </div>
               <h3 className="text-2xl font-black text-gray-900 z-10 tracking-tight dark:text-gray-100">
                 Não é possível excluir
               </h3>
               <p className="text-red-600 font-bold z-10 mt-1 uppercase tracking-wider text-xs dark:text-red-400">
                 Categoria em uso
               </p>
             </div>

             <div className="p-6 space-y-6">
               <div className="bg-white border-2 border-red-50 rounded-xl p-4 flex items-center gap-4 shadow-sm dark:bg-gray-900 dark:border-red-900/30">
                 <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center text-red-700 font-black text-2xl shrink-0 border-4 border-white shadow-sm dark:bg-red-900/30 dark:text-red-300 dark:border-gray-900">
                     {blockedDeletion.count}
                 </div>
                 <div>
                     <p className="text-sm font-bold text-gray-900 dark:text-gray-100">Produtos Encontrados</p>
                     <p className="text-xs text-gray-500 leading-tight mt-0.5 dark:text-gray-400">
                       Existem produtos ativos vinculados à categoria <strong>{blockedDeletion.name}</strong>.
                     </p>
                 </div>
               </div>

               <div className="text-center px-4">
                  <p className="text-sm text-gray-500 leading-relaxed dark:text-gray-400">
                     O sistema protege seus dados impedindo a exclusão de categorias com produtos.
                  </p>
                  <p className="text-sm font-bold text-theme-primary mt-2 flex items-center justify-center gap-2 dark:text-theme-primary/80">
                     <Edit className="w-4 h-4" />
                     Reatribua os produtos antes de excluir.
                  </p>
               </div>

               <Button 
                 className="w-full bg-gray-900 hover:bg-gray-800 text-white font-bold py-6 rounded-xl shadow-lg hover:shadow-xl transition-all active:scale-95 dark:bg-gray-100 dark:text-gray-900 dark:hover:bg-gray-200"
                 onClick={() => setBlockedDeletion(null)}
               >
                 Entendi
               </Button>
             </div>
          </div>
        </div>
      )}

      {/* Spacer */}
      <div className="h-20"></div>
    </div>
  );
};

export default SettingsManager;
