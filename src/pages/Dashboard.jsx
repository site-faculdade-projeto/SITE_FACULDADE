import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  Heart,
  User,
  MapPin,
  Lock,
  Package,
  LogOut,
  Camera,
  ChevronLeft,
  Wallet,
  Store
} from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import Cart from '../components/Cart';
import AddressManager from '../components/AddressManager';
import AuthenticationManager from '../components/AuthenticationManager';
import WishlistManager from '../components/WishlistManager';
import OrdersManager from '../components/OrdersManager';
import WalletManager from '../components/WalletManager';
import ArtisanManager from '../components/ArtisanManager';
import { useData } from '../context/DataContext';

const getDefaultCustomerDashboardSettings = () => ({
  visibleMenuItems: ['orders', 'wallet', 'artisan', 'personal', 'addresses', 'wishlist', 'auth'],
  showNewsletterCard: true
});

const Dashboard = () => {
  const { user, logoutUser, updateUser } = useAuth();
  const { settings } = useData();
  const { 
    cartItems, 
    cartItemsCount, 
    isCartOpen, 
    setIsCartOpen, 
    updateCartQuantity, 
    removeFromCart, 
    clearCart 
  } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const contentSectionRefs = useRef({});
  const pendingMobileScrollTabRef = useRef(null);
  const [activeTab, setActiveTab] = useState('artisan');
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    surname: '',
    email: '',
    cpf: '',
    gender: '',
    birthDate: '',
    phone: '',
    newsletter: false
  });

  // Verification State
  const [verificationCode, setVerificationCode] = useState('');
  const [pendingChange, setPendingChange] = useState(null); // { type, value }
  const [verificationError, setVerificationError] = useState('');
  const [codeSent, setCodeSent] = useState(false);

  const handleVerificationRequest = async (type, value) => {
    try {
      setLoading(true);
      setVerificationError('');
      // Clean phone if needed
      let cleanValue = value;
      if (type === 'phone') {
         cleanValue = value.replace(/\D/g, '');
      }

      const response = await axios.post('/api/user/request-change-verification', {
        type,
        value: cleanValue
      });

      if (response.data.success) {
        setPendingChange({ type, value: cleanValue });
        setCodeSent(true);
        setVerificationCode('');
      }
    } catch (error) {
      console.error("Erro handleVerificationRequest:", error);
      const msg = error.response?.data?.message || 'Erro ao solicitar verificação.';
      setVerificationError(msg);
      if (error.response?.status === 401) {
          alert("Sua sessão expirou. Recarregue a página e faça login novamente.");
      }
    } finally {
      setLoading(false);
    }
  };

  const confirmVerification = async () => {
    try {
      setLoading(true);
      setVerificationError('');
      
      const response = await axios.post('/api/user/confirm-change', {
        code: verificationCode,
        type: pendingChange.type,
        value: pendingChange.value
      });

      if (response.data.success) {
        setSuccessMsg(`${pendingChange.type === 'email' ? 'E-mail' : 'Celular'} atualizado com sucesso!`);
        setPendingChange(null);
        setCodeSent(false);
        setIsEditing(false);
        
        // Refresh user data
        // We trigger a reload to ensure all contexts are updated properly
        window.location.reload(); 
      }
    } catch (error) {
      console.error(error);
      setVerificationError(error.response?.data?.message || 'Erro ao verificar código.');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = useCallback(() => {
    if (!user) return;
    
    // Format date from YYYY-MM-DD to DD/MM/YYYY for display
    let formattedBirthDate = '';
    if (user.birthDate) {
      const datePart = user.birthDate.split('T')[0];
      const [year, month, day] = datePart.split('-');
      if (year && month && day) {
        formattedBirthDate = `${day}/${month}/${year}`;
      }
    }

    // Format phone from digits only to (XX) XXXXX-XXXX
    let formattedPhone = user.phone || '';
    if (formattedPhone.length === 11) {
      formattedPhone = formattedPhone.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
    } else if (formattedPhone.length === 10) {
      formattedPhone = formattedPhone.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
    }

    // Format CPF from digits only to 000.000.000-00
    let formattedCpf = user.cpf || '';
    if (formattedCpf.length === 11 && /^\d+$/.test(formattedCpf)) {
      formattedCpf = formattedCpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
    }

    setFormData({
      name: user.name || '',
      surname: user.surname || '',
      email: user.email || '',
      cpf: formattedCpf,
      gender: user.gender || '',
      birthDate: formattedBirthDate,
      phone: formattedPhone,
      newsletter: user.newsletter || false
    });
  }, [user]);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    
    resetForm();
  }, [user, navigate, resetForm]);

  // Reset form and editing state when switching tabs
  useEffect(() => {
    setIsEditing(false);
    resetForm();
  }, [activeTab, resetForm]);

  const handleCancel = (e) => {
    if (e) e.preventDefault();
    resetForm();
    setIsEditing(false);
    setPendingChange(null);
    setCodeSent(false);
    setVerificationCode('');
    setVerificationError('');
  };

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const customerDashboardColors = settings?.themeColors?.customerDashboard || {};
  const dashboardMenuPalette = {
    activeBackground: customerDashboardColors.activeBackground || '#5c3c92',
    activeText: customerDashboardColors.activeText || '#ffffff',
    activeIconBackground: customerDashboardColors.activeIconBackground || '#38B2AC',
    inactiveBackground: customerDashboardColors.inactiveBackground || '#ffffff',
    inactiveText: customerDashboardColors.inactiveText || '#4b5563',
    inactiveHoverBackground: customerDashboardColors.inactiveHoverBackground || '#f9fafb',
    logoutBackground: customerDashboardColors.logoutBackground || '#ffffff',
    logoutText: customerDashboardColors.logoutText || '#374151',
    logoutBorder: customerDashboardColors.logoutBorder || '#e5e7eb'
  };

  const customerDashboardSettings = {
    ...getDefaultCustomerDashboardSettings(),
    ...(settings?.customerDashboardSettings || {})
  };

  // Garante que a aba "Minha Área" esteja disponível mesmo se a configuração antiga do banco não a contiver,
  // até que o administrador salve novamente as preferências.
  if (settings?.customerDashboardSettings?.visibleMenuItems && !settings.customerDashboardSettings.visibleMenuItems.includes('artisan')) {
    const isAdminUser = user?.role === 'admin'; // Opcional, ou simplesmente injetamos
    customerDashboardSettings.visibleMenuItems = [...settings.customerDashboardSettings.visibleMenuItems, 'artisan'];
  }

  const menuItems = [
    { id: 'orders', label: 'Pedidos', icon: Package, color: 'text-green-500', bgIcon: 'bg-green-100' },
    { id: 'wallet', label: 'Meu Cashback', icon: Wallet, color: 'text-purple-600', bgIcon: 'bg-purple-100' },
    { id: 'artisan', label: 'Minha Área', icon: Store, color: 'text-amber-500', bgIcon: 'bg-amber-100' },
    { id: 'personal', label: 'Dados pessoais', icon: User, color: 'text-gray-600', bgIcon: 'bg-gray-100' },
    { id: 'addresses', label: 'Endereços', icon: MapPin, color: 'text-purple-600', bgIcon: 'bg-purple-100' },
    { id: 'wishlist', label: 'Lista de desejos', icon: Heart, color: 'text-red-500', bgIcon: 'bg-red-100' },
    { id: 'auth', label: 'Autenticação', icon: Lock, color: 'text-indigo-600', bgIcon: 'bg-indigo-100' },
  ];
  const visibleMenuItems = useMemo(() => {
    const allowedIds = new Set(customerDashboardSettings.visibleMenuItems || []);
    return menuItems.filter((item) => allowedIds.has(item.id));
  }, [customerDashboardSettings.visibleMenuItems]);
  const visibleTabIds = useMemo(() => new Set(visibleMenuItems.map((item) => item.id)), [visibleMenuItems]);
  const fallbackActiveTab = visibleTabIds.has('artisan')
    ? 'artisan'
    : (visibleMenuItems[0]?.id || 'personal');
  const showNewsletterCard = customerDashboardSettings.showNewsletterCard !== false;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tabFromUrl = params.get('tab');
    if (tabFromUrl && visibleTabIds.has(tabFromUrl)) {
      if (activeTab !== tabFromUrl) {
        setActiveTab(tabFromUrl);
      }
      return;
    }

    params.set('tab', fallbackActiveTab);
    navigate(
      {
        pathname: location.pathname,
        search: `?${params.toString()}`
      },
      { replace: true }
    );

    if (activeTab !== fallbackActiveTab) {
      setActiveTab(fallbackActiveTab);
    }
  }, [activeTab, fallbackActiveTab, location.pathname, location.search, navigate, visibleTabIds]);

  const handleLogout = () => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = () => {
    logoutUser();
    navigate('/login');
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    if (!isEditing) return;

    if (name === 'birthDate' && type !== 'checkbox') {
      // Apply DD/MM/YYYY mask
      const maskedValue = value
        .replace(/\D/g, '')
        .replace(/(\d{2})(\d)/, '$1/$2')
        .replace(/(\d{2})(\d)/, '$1/$2')
        .replace(/(\d{4})(\d+?)$/, '$1');
      
      setFormData(prev => ({ ...prev, [name]: maskedValue }));
      return;
    }

    if (name === 'cpf' && type !== 'checkbox') {
      // Apply 000.000.000-00 mask
      const maskedValue = value
        .replace(/\D/g, '')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d{1,2})/, '$1-$2')
        .replace(/(-\d{2})(\d+?)$/, '$1');
      
      setFormData(prev => ({ ...prev, [name]: maskedValue }));
      return;
    }

    if (name === 'phone' && type !== 'checkbox') {
      // Apply (XX) XXXXX-XXXX mask
      const maskedValue = value
        .replace(/\D/g, '')
        .replace(/(\d{2})(\d)/, '($1) $2')
        .replace(/(\d{5})(\d)/, '$1-$2')
        .replace(/(-\d{4})(\d+?)$/, '$1');
      
      setFormData(prev => ({ ...prev, [name]: maskedValue }));
      return;
    }

    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!isEditing) {
      setIsEditing(true);
      return;
    }

    setLoading(true);
    setSuccessMsg('');

    // Check for sensitive changes
    const currentPhone = user.phone || '';
    const newPhone = formData.phone.replace(/\D/g, '');
    const phoneChanged = currentPhone !== newPhone;
    
    const emailChanged = user.email !== formData.email;

    if (emailChanged) {
        // If they click "Salvar Alterações" but haven't verified the email yet,
        // we show an alert or prevent submission for that specific field.
        
        const dataToUpdate = { ...formData };
        
        // Remove email from standard update because it needs verification
        delete dataToUpdate.email;
        
        // Clean and format other fields (including phone which is now direct)
        if (dataToUpdate.birthDate) {
          const [day, month, year] = dataToUpdate.birthDate.split('/');
          if (day && month && year && year.length === 4) {
            dataToUpdate.birthDate = `${year}-${month}-${day}`;
          } else {
            delete dataToUpdate.birthDate;
          }
        } else {
            delete dataToUpdate.birthDate;
        }
        if (!dataToUpdate.gender) delete dataToUpdate.gender;
        if (dataToUpdate.phone) dataToUpdate.phone = dataToUpdate.phone.replace(/\D/g, '');
        if (dataToUpdate.cpf) dataToUpdate.cpf = dataToUpdate.cpf.replace(/\D/g, '');

        // Perform standard update for non-sensitive data (and phone)
        const result = await updateUser(user.id, dataToUpdate);
        
        if (result.success) {
            setSuccessMsg('Dados atualizados! Por favor, verifique seu novo e-mail abaixo.');
            // We DON'T set isEditing(false) here because they still need to verify email
        } else {
            alert(result.message || 'Erro ao atualizar dados.');
        }
        setLoading(false);
        return;
    }

    // Clean up data before sending (Standard Flow)
    const dataToUpdate = { ...formData };
    
    // Convert DD/MM/YYYY back to YYYY-MM-DD for the API
    if (dataToUpdate.birthDate) {
      const [day, month, year] = dataToUpdate.birthDate.split('/');
      if (day && month && year && year.length === 4) {
        dataToUpdate.birthDate = `${year}-${month}-${day}`;
      } else {
        delete dataToUpdate.birthDate;
      }
    } else {
      delete dataToUpdate.birthDate;
    }
    if (!dataToUpdate.gender) delete dataToUpdate.gender;
    // Convert phone mask back to digits only
    if (dataToUpdate.phone) {
      dataToUpdate.phone = dataToUpdate.phone.replace(/\D/g, '');
    }
    // Convert CPF mask back to digits only
    if (dataToUpdate.cpf) {
      dataToUpdate.cpf = dataToUpdate.cpf.replace(/\D/g, '');
    }

    const result = await updateUser(user.id, dataToUpdate);
    
    if (result.success) {
      setSuccessMsg('Dados atualizados com sucesso!');
      setTimeout(() => setSuccessMsg(''), 3000);
      setIsEditing(false);
    } else {
      // Show more specific error if available
      alert(result.message || 'Erro ao atualizar dados.');
    }
    setLoading(false);
  };

  if (!user) return null;

  const handleTabChange = (tabId) => {
    const params = new URLSearchParams(location.search);
    params.set('tab', tabId);

    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      pendingMobileScrollTabRef.current = tabId;
    }

    navigate(
      {
        pathname: location.pathname,
        search: `?${params.toString()}`
      },
      { replace: true }
    );

    setActiveTab(tabId);
    // Reset internal state of child components if needed by forcing re-render or using ref/context
    // For AddressManager specifically, we can handle this by passing a key prop or 
    // simply by the fact that conditional rendering unmounts/mounts the component
    
    // However, if we are ALREADY on the tab and click it again, we might want to reset
    // This requires the component to expose a reset method or use a key that changes
    if (activeTab === tabId) {
       // Force re-render of tab content by briefly setting to null or changing key
       // A cleaner way for React state is passing a 'key' prop that includes a timestamp or counter
       // But since we want to reset "isAdding" state in AddressManager, re-mounting is the easiest way.
       setActiveTab(null);
       setTimeout(() => setActiveTab(tabId), 0);
    }
  };

  useEffect(() => {
    if (pendingMobileScrollTabRef.current !== activeTab) return;
    const sectionElement = contentSectionRefs.current[activeTab];
    if (!sectionElement || typeof window === 'undefined' || window.innerWidth >= 768) return;

    const timer = window.setTimeout(() => {
      sectionElement.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
      pendingMobileScrollTabRef.current = null;
    }, 80);

    return () => window.clearTimeout(timer);
  }, [activeTab]);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header 
        cartItemsCount={cartItemsCount}
        onCartClick={() => setIsCartOpen(true)}
        onAuthClick={() => navigate('/login')}
        user={user}
        onLogout={logoutUser}
        onSelectCategory={() => navigate('/')}
      />
      
      <main className="flex-grow container mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">Olá!</h1>
        
        <div className="flex flex-col md:flex-row gap-8">
          
          {/* Sidebar */}
          <div className="w-full md:w-72 flex-shrink-0">
            <div className="space-y-3">
              {visibleMenuItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleTabChange(item.id)}
                    className={`w-full flex items-center gap-4 px-6 py-4 text-sm font-semibold rounded-lg transition-all relative shadow-sm ${
                      isActive
                        ? ''
                        : 'hover:brightness-95'
                    }`}
                    style={{
                      backgroundColor: isActive ? dashboardMenuPalette.activeBackground : dashboardMenuPalette.inactiveBackground,
                      color: isActive ? dashboardMenuPalette.activeText : dashboardMenuPalette.inactiveText
                    }}
                  >
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center ${isActive ? 'text-white' : ''}`}
                      style={{
                        backgroundColor: isActive ? dashboardMenuPalette.activeIconBackground : 'transparent'
                      }}
                    >
                       <item.icon size={isActive ? 16 : 20} className={isActive ? 'text-white' : item.color} />
                    </div>
                    <span>{item.label}</span>
                    
                    {isActive && (
                      <div className="absolute -right-2 top-1/2 transform -translate-y-1/2 w-4 h-4 rotate-45" style={{ backgroundColor: dashboardMenuPalette.activeBackground }} />
                    )}
                  </button>
                );
              })}
              
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-4 px-6 py-4 text-sm font-bold rounded-lg border hover:brightness-95 transition-colors mt-8 shadow-sm"
                style={{
                  backgroundColor: dashboardMenuPalette.logoutBackground,
                  color: dashboardMenuPalette.logoutText,
                  borderColor: dashboardMenuPalette.logoutBorder
                }}
              >
                <LogOut size={20} />
                desconectar
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-grow">
            {activeTab === 'personal' && (
              <div
                ref={(element) => {
                  contentSectionRefs.current.personal = element;
                }}
                className="bg-white rounded-lg shadow-sm p-8"
              >
                {/* ... existing personal data form ... */}
                <h2 className="text-2xl font-semibold text-gray-800 mb-8 pb-4 border-b border-gray-100">
                  Dados pessoais
                </h2>

                {successMsg && (
                  <div className="bg-green-50 text-green-700 p-4 rounded-md mb-6 border border-green-100 flex items-center gap-2">
                    <CheckCircle size={20} />
                    {successMsg}
                  </div>
                )}

                <div className="flex flex-col lg:flex-row gap-8">
                  <form onSubmit={handleSubmit} className="flex-grow space-y-6">
                    {/* ... form fields ... */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-1">
                        <label className="text-sm font-medium text-gray-700">Nome</label>
                        <input
                          type="text"
                          name="name"
                          className={`w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-[#5c3c92] focus:border-transparent ${!isEditing ? 'bg-gray-50 text-gray-500 cursor-not-allowed border-gray-200' : 'border-gray-300'}`}
                          value={formData.name}
                          onChange={handleChange}
                          readOnly={!isEditing}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-sm font-medium text-gray-700">Sobrenome</label>
                        <input
                          type="text"
                          name="surname"
                          className={`w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-[#5c3c92] focus:border-transparent ${!isEditing ? 'bg-gray-50 text-gray-500 cursor-not-allowed border-gray-200' : 'border-gray-300'}`}
                          value={formData.surname}
                          onChange={handleChange}
                          readOnly={!isEditing}
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-sm font-medium text-gray-700">E-mail</label>
                      <input
                        type="email"
                        name="email"
                        className={`w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-[#5c3c92] focus:border-transparent ${!isEditing ? 'bg-gray-50 text-gray-500 cursor-not-allowed border-gray-200' : 'border-gray-300'}`}
                        value={formData.email}
                        onChange={handleChange}
                        readOnly={!isEditing}
                      />
                      
                      {/* Inline Verification for Email */}
                      {isEditing && formData.email !== user.email && (
                        <div className="mt-2 p-4 bg-purple-50 border border-purple-100 rounded-lg space-y-3">
                          <p className="text-sm text-purple-800 font-medium flex items-center gap-2">
                            <Lock size={16} />
                            Confirmação necessária para alterar o e-mail
                          </p>
                          
                          {!codeSent || (pendingChange && pendingChange.type !== 'email') ? (
                            <button
                              type="button"
                              onClick={() => handleVerificationRequest('email', formData.email)}
                              disabled={loading}
                              className="w-full py-2 bg-[#5c3c92] text-white rounded-md text-sm font-bold hover:bg-[#4a2f7a] transition-colors disabled:opacity-50"
                            >
                              {loading ? 'Enviando...' : 'Enviar código de verificação'}
                            </button>
                          ) : (
                            <div className="space-y-3">
                              <div className="flex gap-2">
                                <input
                                  type="text"
                                  placeholder="Código de 6 dígitos"
                                  className="flex-grow px-3 py-2 border border-purple-200 rounded-md text-center tracking-widest font-bold"
                                  value={verificationCode}
                                  onChange={(e) => setVerificationCode(e.target.value)}
                                  maxLength={6}
                                />
                                <button
                                  type="button"
                                  onClick={confirmVerification}
                                  disabled={loading || verificationCode.length !== 6}
                                  className="px-4 py-2 bg-[#38B2AC] text-white rounded-md text-sm font-bold hover:bg-[#2c8d88] transition-colors disabled:opacity-50"
                                >
                                  {loading ? '...' : 'Confirmar'}
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleVerificationRequest('email', formData.email)}
                                disabled={loading}
                                className="w-full py-2 bg-[#5c3c92] text-white rounded-md text-sm font-bold hover:bg-[#4a2f7a] transition-colors disabled:opacity-50"
                              >
                                {loading ? 'Enviando...' : 'Reenviar código de verificação'}
                              </button>
                            </div>
                          )}
                          {verificationError && pendingChange?.type === 'email' && (
                            <p className="text-xs text-red-500 mt-1">{verificationError}</p>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-1">
                        <label className="text-sm font-medium text-gray-700">CPF</label>
                        <input
                          type="text"
                          name="cpf"
                          placeholder="000.000.000-00"
                          maxLength="14"
                          className={`w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-[#5c3c92] focus:border-transparent ${!isEditing ? 'bg-gray-50 text-gray-500 cursor-not-allowed border-gray-200' : 'border-gray-300'}`}
                          value={formData.cpf}
                          onChange={handleChange}
                          onFocus={(e) => e.target.select()}
                          readOnly={!isEditing}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-sm font-medium text-gray-700">Gênero</label>
                        <select
                          name="gender"
                          className={`w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-[#5c3c92] focus:border-transparent ${!isEditing ? 'bg-gray-50 text-gray-500 cursor-not-allowed border-gray-200' : 'border-gray-300'}`}
                          value={formData.gender}
                          onChange={handleChange}
                          disabled={!isEditing}
                        >
                          <option value="">Selecione</option>
                          <option value="masculino">Masculino</option>
                          <option value="feminino">Feminino</option>
                          <option value="outro">Outro</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-1">
                        <label className="text-sm font-medium text-gray-700">Data de nascimento</label>
                        <input
                          type="text"
                          name="birthDate"
                          placeholder="DD/MM/AAAA"
                          maxLength="10"
                          className={`w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-[#5c3c92] focus:border-transparent ${!isEditing ? 'bg-gray-50 text-gray-500 cursor-not-allowed border-gray-200' : 'border-gray-300'}`}
                          value={formData.birthDate}
                          onChange={handleChange}
                          onFocus={(e) => e.target.select()}
                          readOnly={!isEditing}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-sm font-medium text-gray-700">Celular</label>
                        <input
                          type="tel"
                          name="phone"
                          placeholder="(00) 00000-0000"
                          className={`w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-[#5c3c92] focus:border-transparent ${!isEditing ? 'bg-gray-50 text-gray-500 cursor-not-allowed border-gray-200' : 'border-gray-300'}`}
                          value={formData.phone}
                          onChange={handleChange}
                          onFocus={(e) => e.target.select()}
                          readOnly={!isEditing}
                        />
                      </div>
                    </div>

                    <div className="pt-4 flex gap-4">
                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            onClick={handleCancel}
                            className="bg-gray-200 hover:bg-gray-300 text-gray-800 py-3 px-8 rounded-md font-bold transition-colors shadow-sm"
                          >
                            Cancelar
                          </button>
                          <button
                            type="submit"
                            disabled={loading}
                            className="bg-[#5c3c92] hover:bg-[#4a2f7a] text-white py-3 px-8 rounded-md font-bold transition-colors shadow-sm disabled:opacity-70"
                          >
                            {loading ? 'Salvando...' : 'Salvar Alterações'}
                          </button>
                        </>
                      ) : (
                        <button
                          type="submit"
                          className="bg-[#5c3c92] hover:bg-[#4a2f7a] text-white py-3 px-8 rounded-md font-bold transition-colors shadow-sm"
                        >
                          Editar
                        </button>
                      )}
                    </div>
                  </form>

                  <div className="w-full lg:w-72 flex-shrink-0">
                    {showNewsletterCard && (
                      <div className="bg-gray-50 p-6 rounded-lg border border-gray-100">
                        <h4 className="font-semibold text-gray-800 mb-3">Newsletter</h4>
                        <p className="text-sm text-gray-600 mb-4">
                          Deseja receber e-mails com promoções?
                        </p>
                        <label className="flex items-start gap-3 cursor-pointer">
                          <input
                            type="checkbox"
                            name="newsletter"
                            checked={formData.newsletter}
                            onChange={handleChange}
                            disabled={!isEditing}
                            className={`mt-1 w-4 h-4 text-[#5c3c92] border-gray-300 rounded focus:ring-[#5c3c92] ${!isEditing ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}
                          />
                          <span className="text-sm text-gray-700">
                            Quero receber e-mails com promoções
                          </span>
                        </label>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
            
            {activeTab === 'addresses' && (
              <div
                ref={(element) => {
                  contentSectionRefs.current.addresses = element;
                }}
              >
                <AddressManager />
              </div>
            )}
            
            {activeTab === 'auth' && (
              <div
                ref={(element) => {
                  contentSectionRefs.current.auth = element;
                }}
              >
                <AuthenticationManager onBack={() => setActiveTab('personal')} />
              </div>
            )}

            {activeTab === 'wishlist' && (
              <div
                ref={(element) => {
                  contentSectionRefs.current.wishlist = element;
                }}
              >
                <WishlistManager />
              </div>
            )}

            {activeTab === 'orders' && (
              <div
                ref={(element) => {
                  contentSectionRefs.current.orders = element;
                }}
              >
                <OrdersManager />
              </div>
            )}

            {activeTab === 'wallet' && (
              <div
                ref={(element) => {
                  contentSectionRefs.current.wallet = element;
                }}
              >
                <WalletManager />
              </div>
            )}

            {activeTab === 'artisan' && (
              <div
                ref={(element) => {
                  contentSectionRefs.current.artisan = element;
                }}
              >
                <ArtisanManager />
              </div>
            )}

            {activeTab !== 'personal' && activeTab !== 'addresses' && activeTab !== 'auth' && activeTab !== 'wishlist' && activeTab !== 'orders' && activeTab !== 'wallet' && activeTab !== 'artisan' && (
              <div className="bg-white rounded-lg shadow-sm p-12 text-center">
                <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                   {React.createElement(visibleMenuItems.find(i => i.id === activeTab)?.icon || menuItems.find(i => i.id === activeTab)?.icon || User, { size: 32, className: "text-gray-400" })}
                </div>
                <h3 className="text-xl font-medium text-gray-800 mb-2">
                  {visibleMenuItems.find(i => i.id === activeTab)?.label || menuItems.find(i => i.id === activeTab)?.label}
                </h3>
                <p className="text-gray-500">
                  Esta seção está em desenvolvimento.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
      <Cart 
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={updateCartQuantity}
        onRemoveItem={removeFromCart}
        onClearCart={clearCart}
      />

      {showLogoutConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 shadow-xl animate-fade-in">
            <h3 className="text-xl font-bold mb-4 text-gray-800">Sair da conta</h3>
            <p className="text-gray-600 mb-6">
              Tem certeza que deseja desconectar sua conta?
            </p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setShowLogoutConfirm(false)}
                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium transition-colors"
              >
                Cancelar
              </button>
              <button 
                onClick={confirmLogout}
                className="px-4 py-2 bg-red-600 text-white hover:bg-red-700 rounded-lg font-medium transition-colors"
              >
                Sair
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Helper component since I forgot to import it
const CheckCircle = ({ size, className }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
    <polyline points="22 4 12 14.01 9 11.01"></polyline>
  </svg>
);

export default Dashboard;
