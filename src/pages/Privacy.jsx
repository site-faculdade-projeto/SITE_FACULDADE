import React, { useState, useEffect, useRef } from 'react';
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
  ChevronRight
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BackToTop from '@/components/BackToTop';
import { useCart } from '@/context/CartContext';
import Cart from '@/components/Cart';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useData } from '@/context/DataContext';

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
  }, [location]);

  const sections = [
    {
      id: 'introducao',
      title: 'Introdução',
      icon: Shield,
      content: (
        <div className="space-y-4">
          <p>A sua privacidade é muito importante para nós. Na {settings?.siteName || 'Bela Amori'}, tratamos seus dados pessoais com transparência, segurança e respeito.</p>
          <p>Esta Política de Privacidade descreve como coletamos, usamos, armazenamos e protegemos suas informações quando você utiliza nosso site e serviços.</p>
          <div className="bg-purple-50 p-6 rounded-2xl border border-purple-100">
            <p className="font-semibold text-purple-800">Compromisso {settings?.siteName || 'Bela Amori'}:</p>
            <p className="text-gray-600 mt-2">Seguimos rigorosamente a Lei Geral de Proteção de Dados (LGPD - Lei nº 13.709/2018) e as melhores práticas de segurança da informação.</p>
          </div>
        </div>
      )
    },
    {
      id: 'coleta',
      title: 'Dados que coletamos',
      icon: Database,
      content: (
        <div className="space-y-6">
          <p>Coletamos apenas os dados necessários para oferecer nossos serviços e melhorar sua experiência.</p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-gray-50 p-5 rounded-2xl border border-gray-100">
              <h4 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-purple-600" />
                Dados que você nos fornece
              </h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>• Nome completo e CPF</li>
                <li>• Endereço de e-mail e telefone</li>
                <li>• Endereço de entrega e cobrança</li>
                <li>• Dados de pagamento (processados de forma segura)</li>
              </ul>
            </div>

            <div className="bg-gray-50 p-5 rounded-2xl border border-gray-100">
              <h4 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                <Database className="w-5 h-5 text-blue-600" />
                Dados coletados automaticamente
              </h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>• Endereço IP e tipo de dispositivo</li>
                <li>• Navegador e sistema operacional</li>
                <li>• Páginas visitadas e produtos visualizados</li>
                <li>• Origem do tráfego (como você chegou até nós)</li>
              </ul>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'uso',
      title: 'Como usamos seus dados',
      icon: FileText,
      content: (
        <div className="space-y-4">
          <p>Utilizamos suas informações para as seguintes finalidades:</p>
          <ul className="grid grid-cols-1 gap-3">
            {[
              'Processar e entregar seus pedidos',
              'Enviar atualizações sobre o status da compra',
              'Prestar suporte e atendimento ao cliente',
              'Prevenir fraudes e garantir sua segurança',
              'Personalizar sua experiência e recomendar produtos',
              'Enviar novidades e promoções (apenas com seu consentimento)'
            ].map((item, i) => (
              <li key={i} className="flex items-center gap-3 bg-white p-3 rounded-xl border border-gray-100 shadow-sm">
                <div className="w-2 h-2 rounded-full bg-green-500 shrink-0" />
                <span className="text-gray-600">{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )
    },
    {
      id: 'cookies',
      title: 'Cookies e tecnologias',
      icon: Cookie,
      content: (
        <div className="space-y-4">
          <p>Utilizamos cookies para melhorar o funcionamento do site e sua experiência de navegação.</p>
          <div className="space-y-4">
            <div className="border-l-4 border-purple-500 pl-4 py-1">
              <h4 className="font-bold text-gray-800">Cookies Essenciais</h4>
              <p className="text-sm text-gray-600">Necessários para o site funcionar (login, carrinho de compras, etc).</p>
            </div>
            <div className="border-l-4 border-blue-500 pl-4 py-1">
              <h4 className="font-bold text-gray-800">Cookies de Análise</h4>
              <p className="text-sm text-gray-600">Nos ajudam a entender como os visitantes usam o site.</p>
            </div>
            <div className="border-l-4 border-amber-500 pl-4 py-1">
              <h4 className="font-bold text-gray-800">Cookies de Marketing</h4>
              <p className="text-sm text-gray-600">Usados para mostrar anúncios relevantes para você.</p>
            </div>
          </div>
          <p className="text-sm text-gray-500 mt-4">Você pode gerenciar suas preferências de cookies nas configurações do seu navegador.</p>
        </div>
      )
    },
    {
      id: 'compartilhamento',
      title: 'Compartilhamento de dados',
      icon: Share2,
      content: (
        <div className="space-y-4">
          <p>Não vendemos seus dados pessoais. Compartilhamos informações apenas quando necessário para:</p>
          <ul className="space-y-3 text-gray-600">
            <li className="flex items-start gap-3">
              <span className="bg-purple-100 p-1 rounded text-purple-600 text-xs font-bold mt-1">PARCEIROS</span>
              <span>Transportadoras e fornecedores para realizar a entrega dos produtos.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="bg-green-100 p-1 rounded text-green-600 text-xs font-bold mt-1">PAGAMENTOS</span>
              <span>Instituições financeiras e gateways para processar o pagamento.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="bg-red-100 p-1 rounded text-red-600 text-xs font-bold mt-1">LEGAL</span>
              <span>Autoridades judiciais ou governamentais, quando exigido por lei.</span>
            </li>
          </ul>
        </div>
      )
    },
    {
      id: 'seguranca',
      title: 'Segurança dos dados',
      icon: Lock,
      content: (
        <div className="space-y-4">
          <p>Adotamos medidas técnicas e organizacionais rigorosas para proteger seus dados:</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-gray-50 p-4 rounded-xl text-center">
              <Lock className="w-8 h-8 text-purple-600 mx-auto mb-2" />
              <p className="font-bold text-gray-800">Criptografia SSL</p>
              <p className="text-xs text-gray-500">Dados trafegam protegidos</p>
            </div>
            <div className="bg-gray-50 p-4 rounded-xl text-center">
              <Shield className="w-8 h-8 text-blue-600 mx-auto mb-2" />
              <p className="font-bold text-gray-800">Monitoramento 24/7</p>
              <p className="text-xs text-gray-500">Prevenção contra ataques</p>
            </div>
          </div>
          <p className="text-sm text-gray-600 bg-yellow-50 p-3 rounded-lg border border-yellow-100">
            Lembre-se: sua senha é pessoal e intransferível. Nunca a compartilhe com ninguém.
          </p>
        </div>
      )
    },
    {
      id: 'direitos',
      title: 'Seus direitos (LGPD)',
      icon: UserCheck,
      content: (
        <div className="space-y-4">
          <p>De acordo com a LGPD, você tem direito a:</p>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[
              'Confirmar a existência de tratamento de dados',
              'Acessar seus dados pessoais',
              'Corrigir dados incompletos ou desatualizados',
              'Solicitar a anonimização ou bloqueio',
              'Revogar seu consentimento',
              'Solicitar a exclusão dos dados'
            ].map((item, i) => (
              <li key={i} className="flex items-center gap-2 text-sm text-gray-600">
                <div className="w-1.5 h-1.5 rounded-full bg-purple-600 shrink-0" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      )
    },
    {
      id: 'criancas',
      title: 'Privacidade infantil',
      icon: Baby,
      content: (
        <div className="space-y-4">
          <p>Embora vendamos produtos para crianças, nosso site é destinado a adultos.</p>
          <div className="bg-red-50 p-4 rounded-xl border border-red-100 text-red-800">
            <p className="font-bold mb-1">Atenção:</p>
            <p className="text-sm">Não coletamos intencionalmente dados pessoais de menores de 18 anos. Se você é menor de idade, deve usar o site apenas com a supervisão de um pai ou responsável.</p>
          </div>
        </div>
      )
    },
    {
      id: 'retencao',
      title: 'Retenção de dados',
      icon: Clock,
      content: (
        <div className="space-y-4">
          <p>Mantemos seus dados pessoais apenas pelo tempo necessário para:</p>
          <ul className="list-disc list-inside space-y-2 text-gray-600 ml-4">
            <li>Cumprir as finalidades para as quais foram coletados</li>
            <li>Cumprir obrigações legais ou regulatórias</li>
            <li>Exercer direitos em processos judiciais, administrativos ou arbitrais</li>
          </ul>
        </div>
      )
    },
    {
      id: 'contato',
      title: 'Fale com o DPO',
      icon: Mail,
      content: (
        <div className="space-y-4">
          <p>Se tiver dúvidas sobre como tratamos seus dados ou quiser exercer seus direitos, entre em contato com nosso Encarregado de Proteção de Dados (DPO):</p>
          <div className="bg-purple-600 text-white p-6 rounded-2xl shadow-lg shadow-purple-200">
            <p className="text-purple-200 text-sm mb-1">E-mail para contato</p>
            <p className="text-xl font-bold">{settings?.contactEmail || 'contato@Bela Amori.com.br'}</p>
            <div className="mt-4 pt-4 border-t border-purple-500/50">
              <p className="text-sm">Prazo de resposta: até 15 dias úteis, conforme previsto na LGPD.</p>
            </div>
          </div>
        </div>
      )
    }
  ];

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
                    const Icon = section.icon;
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
                  {sections.map((section) => (
                    activeSection === section.id && (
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
                            <section.icon className="w-8 h-8 text-purple-600" />
                          </div>
                          <h2 className="text-2xl md:text-3xl font-black text-gray-800">{section.title}</h2>
                        </div>
                        
                        <div className="prose prose-purple max-w-none text-gray-600 leading-relaxed text-lg">
                          {section.content}
                        </div>
                      </motion.div>
                    )
                  ))}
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
