﻿﻿﻿﻿﻿﻿import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, 
  Package, 
  Truck, 
  RefreshCw, 
  CreditCard, 
  HelpCircle, 
  User,
  ChevronDown,
  ChevronRight,
  MessageCircle,
  Mail
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BackToTop from '@/components/BackToTop';
import Cart from '@/components/Cart';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useData } from '@/context/DataContext';
import { Toaster } from '@/components/ui/toaster';
import { matchesSearchText } from '@/lib/searchText';

const HelpCenter = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [hoveredCategory, setHoveredCategory] = useState(null);
  const [ctaHover, setCtaHover] = useState(null);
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
    if (location.state?.category) {
      setActiveCategory(location.state.category);
    }

    if (heroRef.current) {
      heroRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [location]);

  const categories = [
    {
      id: 'orders',
      title: 'Meus Pedidos',
      icon: Package,
      description: 'Rastreamento, status e alterações',
      color: 'bg-blue-100 text-blue-600'
    },
    {
      id: 'delivery',
      title: 'Entregas',
      icon: Truck,
      description: 'Prazos, frete e envio',
      color: 'bg-green-100 text-green-600'
    },
    {
      id: 'returns',
      title: 'Trocas e Devoluções',
      icon: RefreshCw,
      description: 'Política de trocas e reembolsos',
      color: 'bg-orange-100 text-orange-600'
    },
    {
      id: 'payments',
      title: 'Pagamentos',
      icon: CreditCard,
      description: 'Formas de pagamento e aprovação',
      color: 'bg-purple-100 text-purple-600'
    },
    {
      id: 'account',
      title: 'Minha Conta',
      icon: User,
      description: 'Login, senha e dados cadastrais',
      color: 'bg-pink-100 text-pink-600'
    },
    {
      id: 'products',
      title: 'Produtos',
      icon: HelpCircle,
      description: 'Dúvidas sobre itens e garantia',
      color: 'bg-yellow-100 text-yellow-600'
    }
  ];

  const faqs = [
    {
      question: 'Como rastrear meu pedido?',
      answer: 'Para rastrear seu pedido, acesse "Minha Conta" > "Meus Pedidos". Lá você encontrará o código de rastreio e o link da transportadora assim que seu pedido for enviado. Também enviamos essas informações por e-mail.',
      category: 'orders'
    },
    {
      question: 'Qual o prazo de entrega?',
      answer: 'O prazo de entrega varia de acordo com seu CEP e a modalidade de frete escolhida. Você pode simular o prazo e valor do frete na página do produto ou no carrinho de compras antes de finalizar o pedido.',
      category: 'delivery'
    },
    {
      question: 'Como funciona a política de trocas?',
      answer: 'Você tem até 7 dias corridos após o recebimento para solicitar a troca ou devolução por arrependimento. Para defeitos de fabricação, o prazo é de 90 dias. Entre em contato conosco para iniciar o processo.',
      category: 'returns'
    },
    {
      question: 'Quais as formas de pagamento aceitas?',
      answer: 'Aceitamos cartão de crédito (parcelamento em até 12x), boleto bancário e PIX. Pagamentos via PIX geralmente têm aprovação imediata e podem ter desconto especial.',
      category: 'payments'
    },
    {
      question: 'Esqueci minha senha, como recuperar?',
      answer: 'Na página de login, clique em "Esqueci minha senha". Insira seu e-mail cadastrado e enviaremos um link para você redefinir sua senha com segurança.',
      category: 'account'
    },
    {
      question: 'Os brinquedos possuem garantia?',
      answer: 'Sim, todos os nossos produtos possuem garantia legal de 90 dias contra defeitos de fabricação. Alguns fabricantes podem oferecer prazos estendidos, consulte a descrição do produto.',
      category: 'products'
    },
    {
      question: 'Posso alterar meu endereço de entrega?',
      answer: 'Se o pedido ainda não foi enviado, entre em contato imediatamente com nosso suporte. Se já estiver em transporte, infelizmente não é possível alterar o endereço.',
      category: 'delivery'
    }
  ];

  const filteredFaqs = faqs.filter(faq => {
    const matchesSearch = matchesSearchText(faq.question, searchTerm) || 
                          matchesSearchText(faq.answer, searchTerm);
    const matchesCategory = activeCategory === 'all' || faq.category === activeCategory;
    return matchesSearch && matchesCategory;
  });
  const helpCenterStyle = {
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
    emailButtonHover: '#6d28d9',
    ...(settings?.themeColors?.helpCenter || {})
  };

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
      
      {/* Hero Search Section */}
      <div
        ref={heroRef}
        className="text-white py-16 md:py-24 relative overflow-hidden"
        style={{
          backgroundColor: helpCenterStyle.heroBackground,
          backgroundImage: helpCenterStyle.heroBackgroundType === 'gradient'
            ? `linear-gradient(to right, ${helpCenterStyle.heroGradientFrom}, ${helpCenterStyle.heroGradientTo})`
            : 'none'
        }}
      >
        {(helpCenterStyle.heroPatternUrl || '').trim() && (
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `url('${helpCenterStyle.heroPatternUrl}')`,
              opacity: Number(helpCenterStyle.heroPatternOpacity ?? 0.1)
            }}
          />
        )}
        <div className="absolute top-0 right-0 w-64 h-64 bg-purple-600 rounded-full blur-3xl opacity-20 -mr-32 -mt-32"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-600 rounded-full blur-3xl opacity-20 -ml-32 -mb-32"></div>
        
        <div className="max-w-4xl mx-auto px-4 relative z-10 text-center">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl md:text-5xl font-black mb-6"
            style={{ color: helpCenterStyle.heroTitle }}
          >
            Como podemos ajudar você?
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-purple-200 text-lg mb-8"
            style={{ color: helpCenterStyle.heroSubtitle }}
          >
            Encontre respostas para suas dúvidas ou entre em contato conosco
          </motion.p>
          
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="relative max-w-2xl mx-auto"
          >
            <input
              type="text"
              placeholder="Digite sua dúvida aqui (ex: rastreamento, troca, prazo)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-14 pl-14 pr-6 rounded-full text-gray-800 shadow-xl focus:outline-none focus:ring-4 focus:ring-purple-500/30 text-lg"
            />
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 w-6 h-6" />
          </motion.div>
        </div>
      </div>

      <main className="flex-grow max-w-7xl mx-auto px-4 py-12 w-full">
        
        {/* Categories Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
          {categories.map((category, index) => (
            <motion.button
              key={category.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              onClick={() => {
                setActiveCategory(activeCategory === category.id ? 'all' : category.id);
                setSearchTerm('');
              }}
              onMouseEnter={() => setHoveredCategory(category.id)}
              onMouseLeave={() => setHoveredCategory(null)}
              className="text-left p-6 rounded-2xl border-2 transition-all duration-300 hover:shadow-lg group relative overflow-hidden"
              style={{
                backgroundColor: helpCenterStyle.categoryCardBackground,
                backgroundImage: helpCenterStyle.categoryCardBackgroundType === 'gradient'
                  ? `linear-gradient(to right, ${helpCenterStyle.categoryCardGradientFrom}, ${helpCenterStyle.categoryCardGradientTo})`
                  : 'none',
                borderColor: activeCategory === category.id
                  ? helpCenterStyle.categoryCardActiveBorder
                  : (hoveredCategory === category.id ? helpCenterStyle.categoryCardHoverBorder : helpCenterStyle.categoryCardBorder),
                boxShadow: activeCategory === category.id ? `0 0 0 2px ${helpCenterStyle.categoryCardActiveBorder}33` : 'none'
              }}
            >
              {(helpCenterStyle.categoryCardPatternUrl || '').trim() && (
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    backgroundImage: `url('${helpCenterStyle.categoryCardPatternUrl}')`,
                    opacity: Number(helpCenterStyle.categoryCardPatternOpacity ?? 0.08)
                  }}
                />
              )}
              <div className="relative z-10">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${category.color}`}>
                  <category.icon className="w-6 h-6" />
                </div>
                <h3
                  className="text-lg font-bold mb-1 transition-colors"
                  style={{
                    color: activeCategory === category.id || hoveredCategory === category.id
                      ? helpCenterStyle.categoryCardTitleHover
                      : helpCenterStyle.categoryCardTitle
                  }}
                >
                  {category.title}
                </h3>
                <p className="text-sm" style={{ color: helpCenterStyle.categoryCardDescription }}>
                  {category.description}
                </p>
              </div>
            </motion.button>
          ))}
        </div>

        {/* FAQs Section */}
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Perguntas Frequentes</h2>
            <p className="text-gray-500">
              {searchTerm 
                ? `Resultados para "${searchTerm}"`
                : activeCategory !== 'all' 
                  ? `Mostrando dúvidas sobre ${categories.find(c => c.id === activeCategory)?.title}`
                  : 'As dúvidas mais comuns de nossos clientes'}
            </p>
          </div>

          <div className="space-y-4">
            {filteredFaqs.length > 0 ? (
              filteredFaqs.map((faq, index) => (
                <AccordionItem key={index} question={faq.question} answer={faq.answer} helpStyles={helpCenterStyle} />
              ))
            ) : (
              <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-gray-300">
                <HelpCircle className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">Nenhuma pergunta encontrada para sua busca.</p>
                <button 
                  onClick={() => setSearchTerm('')}
                  className="mt-2 font-bold hover:underline"
                  style={{ color: helpCenterStyle.categoryCardTitleHover }}
                >
                  Limpar busca
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Contact CTA */}
        <div
          className="mt-20 rounded-3xl p-8 md:p-12 text-center text-white relative overflow-hidden"
          style={{ backgroundImage: `linear-gradient(to bottom right, ${helpCenterStyle.ctaGradientFrom}, ${helpCenterStyle.ctaGradientTo})` }}
        >
          {(helpCenterStyle.ctaPatternUrl || '').trim() && (
            <div
              className="absolute top-0 left-0 w-full h-full"
              style={{
                backgroundImage: `url('${helpCenterStyle.ctaPatternUrl}')`,
                opacity: Number(helpCenterStyle.ctaPatternOpacity ?? 0.1)
              }}
            />
          )}
          
          <div className="relative z-10">
            <h2 className="text-2xl md:text-3xl font-bold mb-4" style={{ color: helpCenterStyle.ctaTitle }}>Ainda precisa de ajuda?</h2>
            <p className="mb-8 max-w-xl mx-auto" style={{ color: helpCenterStyle.ctaText }}>
              Nossa equipe de especialistas está pronta para te atender. Escolha o canal de sua preferência.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a 
                href="https://wa.me/5514976046774" 
                target="_blank"
                rel="noopener noreferrer"
                onMouseEnter={() => setCtaHover('whatsapp')}
                onMouseLeave={() => setCtaHover(null)}
                className="flex items-center gap-2 text-white px-8 py-4 rounded-xl font-bold transition-all transform hover:scale-105 shadow-lg w-full sm:w-auto justify-center"
                style={{ backgroundColor: ctaHover === 'whatsapp' ? helpCenterStyle.whatsappButtonHover : helpCenterStyle.whatsappButton }}
              >
                <MessageCircle className="w-5 h-5" />
                Conversar no WhatsApp
              </a>
              <a 
                href="mailto:contato@Artesão Conectado.com"
                onMouseEnter={() => setCtaHover('email')}
                onMouseLeave={() => setCtaHover(null)}
                className="flex items-center gap-2 text-white px-8 py-4 rounded-xl font-bold transition-all backdrop-blur-sm w-full sm:w-auto justify-center"
                style={{ backgroundColor: ctaHover === 'email' ? helpCenterStyle.emailButtonHover : helpCenterStyle.emailButton }}
              >
                <Mail className="w-5 h-5" />
                Enviar E-mail
              </a>
            </div>
            
            <p className="mt-6 text-sm" style={{ color: helpCenterStyle.ctaText }}>
              Atendimento de Segunda a Sexta das 9h às 18h
            </p>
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
      <Toaster />
    </div>
  );
};

const AccordionItem = ({ question, answer, helpStyles }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div
      className="rounded-xl border overflow-hidden transition-shadow hover:shadow-md"
      style={{
        backgroundColor: helpStyles.categoryCardBackground,
        backgroundImage: helpStyles.categoryCardBackgroundType === 'gradient'
          ? `linear-gradient(to right, ${helpStyles.categoryCardGradientFrom}, ${helpStyles.categoryCardGradientTo})`
          : 'none',
        borderColor: helpStyles.categoryCardBorder
      }}
    >
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 relative overflow-hidden"
        style={{
          backgroundColor: helpStyles.categoryCardBackground,
          backgroundImage: helpStyles.categoryCardBackgroundType === 'gradient'
            ? `linear-gradient(to right, ${helpStyles.categoryCardGradientFrom}, ${helpStyles.categoryCardGradientTo})`
            : 'none'
        }}
      >
        {(helpStyles.categoryCardPatternUrl || '').trim() && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage: `url('${helpStyles.categoryCardPatternUrl}')`,
              opacity: Number(helpStyles.categoryCardPatternOpacity ?? 0.08)
            }}
          />
        )}
        <span className="font-bold text-lg relative z-10" style={{ color: isOpen ? helpStyles.categoryCardTitleHover : helpStyles.categoryCardTitle }}>
          {question}
        </span>
        <div className={`shrink-0 transition-transform duration-300 relative z-10 ${isOpen ? 'rotate-180' : ''}`}>
          <ChevronDown className="w-5 h-5" style={{ color: isOpen ? helpStyles.categoryCardTitleHover : '#9ca3af' }} />
        </div>
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="px-6 pb-6 pt-0 leading-relaxed border-t mt-2" style={{ color: helpStyles.categoryCardDescription, borderColor: helpStyles.categoryCardBorder }}>
              {answer}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default HelpCenter;
