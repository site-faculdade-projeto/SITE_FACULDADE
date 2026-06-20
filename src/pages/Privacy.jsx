import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Shield, 
  Database, 
  Cookie, 
  Share2, 
  UserCheck, 
  Lock, 
  Mail, 
  Clock, 
  Baby, 
  FileText,
  ChevronRight,
  Info, Building2, Store, CheckCircle2, UserCircle, Package, Tag, CreditCard, Truck, RefreshCcw, AlertTriangle, ShieldCheck, FileEdit, Gavel
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BackToTop from '@/components/BackToTop';
import { useCart } from '@/context/CartContext';
import Cart from '@/components/Cart';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useData } from '@/context/DataContext';
import { defaultPrivacySections } from '@/lib/legalDefaults';

const ICONS = {
  Shield, Database, Cookie, Share2, UserCheck, Lock, Mail, Clock, Baby, FileText,
  Info, Building2, Store, CheckCircle2, UserCircle, Package, Tag, CreditCard, Truck, RefreshCcw, AlertTriangle, ShieldCheck, FileEdit, Gavel
};

const normalizeLegalTitle = (title) => {
  const normalized = String(title || '').trim();

  if (normalized === 'Politica de Privacidade') return 'Política de Privacidade';
  if (normalized === 'Termos de Servico') return 'Termos de Serviço';
  if (normalized === 'Como usamos seus dado') return 'Como usamos seus dados';

  return normalized;
};

const PrivacyPage = () => {
  const [activeSection, setActiveSection] = useState('introducao');
  const location = useLocation();
  const navigate = useNavigate();
  const heroRef = useRef(null);
  const { user, logoutUser } = useAuth();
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

  const parseSections = () => {
    try {
      if (settings?.privacyPolicyText) {
        const parsed = JSON.parse(settings.privacyPolicyText);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((section) => ({
            ...section,
            title: normalizeLegalTitle(section?.title)
          }));
        }
      }
    } catch (e) {
      // Ignora erro e cai no default
    }
    return defaultPrivacySections;
  };

  const sections = useMemo(() => parseSections(), [settings?.privacyPolicyText]);
  const renderSectionContent = (content) => {
    const siteName = settings?.siteName || 'Bela Amori';
    const contactEmail = settings?.contactEmail || 'contato@belaamori.com.br';
    return String(content || '')
      .replace(/Bela Amori/g, siteName)
      .replace(/contato@belaamori\.com\.br/gi, contactEmail);
  };

  useEffect(() => {
    const hash = location.hash.replace('#', '');
    if (hash) {
      const sectionExists = sections.some(s => s.id === hash);
      if (sectionExists) {
        setActiveSection(hash);
        const element = document.getElementById('privacy-content');
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      }
    } else {
      if (heroRef.current) {
        heroRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [location, sections]);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      <Header 
        cartItemsCount={cartItemsCount}
        onCartClick={() => setIsCartOpen(true)}
        onAuthClick={() => navigate('/login')}
        user={user}
        onLogout={logoutUser}
        onSelectCategory={() => navigate('/')}
      />
      
      {/* Hero Section */}
      <main ref={heroRef} className="flex-grow pt-32 pb-20">
        <div className="max-w-7xl mx-auto px-4">
          {/* Header da Página */}
          <div className="text-center mb-12">
            <motion.h1 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-4xl md:text-5xl font-black text-gray-900 mb-4"
            >
              Política de <span className="text-purple-600">Privacidade</span>
            </motion.h1>
            <p className="text-gray-500 font-medium">Última atualização: 01/01/2026</p>
          </div>

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Sidebar de Navegação */}
            <aside className="lg:w-[350px] shrink-0">
              <div className="sticky top-32 space-y-2 bg-white p-4 rounded-3xl shadow-sm border border-gray-100">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest px-4 mb-4">Índice</p>
                <div className="max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                  {sections.map((section) => {
                    const Icon = typeof section.icon === 'string' ? ICONS[section.icon] : section.icon;
                    if (!Icon) return null;
                    return (
                      <button
                        key={section.id}
                        onClick={() => setActiveSection(section.id)}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-300 group ${
                          activeSection === section.id 
                            ? 'bg-purple-600 text-white shadow-lg shadow-purple-200 translate-x-2' 
                            : 'text-gray-600 hover:bg-purple-50 hover:text-purple-600'
                        }`}
                      >
                        <Icon className={`w-5 h-5 shrink-0 ${
                          activeSection === section.id ? 'text-white' : 'text-gray-400 group-hover:text-purple-500'
                        }`} />
                        <span className="font-bold text-sm text-left">{section.title}</span>
                        <ChevronRight className={`w-4 h-4 ml-auto transition-transform ${
                          activeSection === section.id ? 'opacity-100 rotate-0' : 'opacity-0 -rotate-90'
                        }`} />
                      </button>
                    );
                  })}
                </div>
              </div>
            </aside>

            {/* Conteúdo Principal */}
            <div className="flex-1" id="privacy-content">
              <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8 md:p-12 min-h-[500px]">
                <AnimatePresence mode="wait">
                  {sections.map((section) => {
                    if (activeSection !== section.id) return null;
                    const Icon = typeof section.icon === 'string' ? ICONS[section.icon] : section.icon;
                    return (
                      <motion.div
                        key={section.id}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ duration: 0.3 }}
                        className="space-y-8"
                      >
                        <div className="flex items-center gap-4 border-b border-gray-100 pb-6">
                          <div className="bg-purple-100 p-3 rounded-2xl">
                            {Icon && <Icon className="w-8 h-8 text-purple-600" />}
                          </div>
                          <h2 className="text-2xl md:text-3xl font-black text-gray-800">{section.title}</h2>
                        </div>
                        
                        <div 
                          className="prose prose-purple max-w-none text-gray-600 leading-relaxed text-lg"
                          dangerouslySetInnerHTML={{ __html: renderSectionContent(section.content) }}
                        />
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>

              {/* Banner LGPD */}
              <div className="mt-8 bg-gray-900 rounded-3xl p-8 text-white flex flex-col md:flex-row items-center gap-6 shadow-xl">
                <div className="bg-gray-800 p-4 rounded-2xl shrink-0">
                  <Shield className="w-12 h-12 text-green-400" />
                </div>
                <div>
                  <h3 className="text-xl font-bold mb-2">Compromisso com a Segurança</h3>
                  <p className="text-gray-400">Investimos constantemente em tecnologia e processos para garantir que seus dados estejam sempre seguros e protegidos.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <BackToTop />
      <Footer />
      <Cart 
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={updateCartQuantity}
        onRemoveItem={removeFromCart}
        onClearCart={clearCart}
      />
    </div>
  );
};

export default PrivacyPage;
