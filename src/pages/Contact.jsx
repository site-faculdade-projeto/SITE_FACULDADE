import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Phone, MessageCircle, Clock, Send, MapPin, CheckCircle } from 'lucide-react';
import axios from 'axios';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BackToTop from '@/components/BackToTop';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { useCart } from '@/context/CartContext';
import Cart from '@/components/Cart';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';

const ContactPage = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { user, logoutUser } = useAuth();
  const { 
    cartItems, 
    cartItemsCount, 
    isCartOpen, 
    setIsCartOpen, 
    updateCartQuantity, 
    removeFromCart, 
    clearCart 
  } = useCart();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const location = useLocation();
  const heroRef = useRef(null);

  useEffect(() => {
    if (heroRef.current) {
      heroRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [location]);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: ''
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const token = localStorage.getItem('Artesão ConectadoToken');
      const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};

      await axios.post('/api/user/contact', formData, config);

      toast({
        title: "Mensagem enviada com sucesso!",
        description: "Nossa equipe entrará em contato em breve.",
        className: "bg-green-500 text-white border-none"
      });
      setFormData({
        name: '',
        email: '',
        phone: '',
        subject: '',
        message: ''
      });
    } catch (error) {
      toast({
        title: "Erro",
        description: error.response?.data?.message || "Não foi possível enviar sua mensagem.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const contactChannels = [
    {
      icon: MessageCircle,
      title: 'WhatsApp',
      description: 'Atendimento rápido e personalizado',
      action: 'Conversar Agora',
      link: 'https://wa.me/5514976046774',
      color: 'bg-green-100 text-green-600',
      btnColor: 'bg-green-500 hover:bg-green-600'
    },
    {
      icon: Mail,
      title: 'E-mail',
      description: 'Para dúvidas detalhadas ou parcerias',
      action: 'Enviar E-mail',
      link: 'mailto:contato@Artesão Conectado.com',
      color: 'bg-theme-primary/10 text-theme-primary',
      btnColor: 'bg-theme-primary hover:bg-theme-primary/90'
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
      <div ref={heroRef} className="bg-gray-900 text-white py-16 md:py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-10"></div>
        <div className="absolute top-0 right-0 w-64 h-64 bg-theme-primary rounded-full blur-3xl opacity-20 -mr-32 -mt-32"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-600 rounded-full blur-3xl opacity-20 -ml-32 -mb-32"></div>
        
        <div className="max-w-7xl mx-auto px-4 relative z-10 text-center">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl md:text-5xl font-black mb-6"
          >
            Fale Conosco
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-gray-300 text-lg max-w-2xl mx-auto"
          >
            Estamos aqui para ouvir você! Escolha o canal de sua preferência ou envie uma mensagem diretamente pelo formulário abaixo.
          </motion.p>
        </div>
      </div>

      <main className="flex-grow max-w-7xl mx-auto px-4 py-12 w-full -mt-10 relative z-20">
        
        {/* Contact Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          {contactChannels.map((channel, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-white rounded-2xl shadow-lg p-8 text-center hover:shadow-xl transition-shadow border border-gray-100"
            >
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 ${channel.color}`}>
                <channel.icon className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">{channel.title}</h3>
              <p className="text-gray-500 mb-6 min-h-[48px]">{channel.description}</p>
              <a 
                href={channel.link}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center justify-center w-full py-3 px-4 rounded-xl text-white font-bold transition-transform hover:scale-105 ${channel.btnColor}`}
              >
                {channel.action}
              </a>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Form Section */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-3xl shadow-lg border border-gray-100 p-8 md:p-10">
              <div className="mb-8">
                <h2 className="text-2xl font-black text-gray-800 mb-2 flex items-center gap-3">
                  <Mail className="w-6 h-6 text-theme-primary" />
                  Envie uma mensagem
                </h2>
                <p className="text-gray-500">
                  Preencha o formulário abaixo e responderemos o mais breve possível.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700 ml-1">Nome Completo</label>
                    <input
                      type="text"
                      name="name"
                      required
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="Seu nome"
                      className="w-full px-4 py-3 rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-theme-primary focus:bg-white transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700 ml-1">E-mail</label>
                    <input
                      type="email"
                      name="email"
                      required
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="seu@email.com"
                      className="w-full px-4 py-3 rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-theme-primary focus:bg-white transition-all"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700 ml-1">Telefone (opcional)</label>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="(00) 00000-0000"
                      className="w-full px-4 py-3 rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-theme-primary focus:bg-white transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700 ml-1">Assunto</label>
                    <select
                      name="subject"
                      required
                      value={formData.subject}
                      onChange={handleChange}
                      className="w-full px-4 py-3 rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-theme-primary focus:bg-white transition-all appearance-none cursor-pointer"
                    >
                      <option value="" disabled>Selecione um assunto</option>
                      <option value="duvida_produto">Dúvida sobre Produto</option>
                      <option value="pedido">Status do Pedido</option>
                      <option value="troca">Troca ou Devolução</option>
                      <option value="financeiro">Financeiro / Pagamento</option>
                      <option value="sugestao">Sugestão ou Elogio</option>
                      <option value="outros">Outros assuntos</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700 ml-1">Mensagem</label>
                  <textarea
                    name="message"
                    required
                    value={formData.message}
                    onChange={handleChange}
                    rows="5"
                    spellCheck={false}
                    placeholder="Como podemos ajudar você hoje?"
                    className="w-full px-4 py-3 rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-theme-primary focus:bg-white transition-all resize-none"
                  ></textarea>
                </div>

                <div className="pt-2">
                  <Button 
                    type="submit" 
                    disabled={isSubmitting}
                    className="w-full md:w-auto px-8 py-6 bg-theme-primary hover:bg-theme-primary/90 text-lg rounded-xl shadow-lg shadow-theme-primary/20"
                  >
                    {isSubmitting ? (
                      <span className="flex items-center gap-2">
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Enviando...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        Enviar Mensagem
                        <Send className="w-5 h-5" />
                      </span>
                    )}
                  </Button>
                </div>
              </form>
            </div>
          </div>

          {/* Info Section */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
               <div className="absolute top-0 right-0 w-32 h-32 bg-theme-primary rounded-full blur-3xl opacity-20 -mr-10 -mt-10"></div>
               
               <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                 <Clock className="w-5 h-5 text-gray-400" />
                 Horário de Atendimento
               </h3>
               
               <div className="space-y-4 text-gray-300">
                 <div className="flex justify-between border-b border-white/10 pb-2">
                   <span>Segunda a Sexta</span>
                   <span className="text-white font-semibold">09:00 - 18:00</span>
                 </div>
                 <div className="flex justify-between border-b border-white/10 pb-2">
                   <span>Sábado</span>
                   <span className="text-white font-semibold">09:00 - 13:00</span>
                 </div>
                 <div className="flex justify-between text-gray-500">
                   <span>Domingo e Feriados</span>
                   <span>Fechado</span>
                 </div>
               </div>

               <div className="mt-8 pt-6 border-t border-white/10">
                 <p className="text-sm text-gray-400 leading-relaxed">
                   Nossa equipe se esforça para responder todas as solicitações em até 24 horas úteis.
                 </p>
               </div>
            </div>

            <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-lg">
               <h3 className="text-xl font-bold text-gray-800 mb-4">Perguntas Frequentes</h3>
               <p className="text-gray-500 mb-6 text-sm">
                 Talvez sua dúvida já tenha sido respondida em nossa Central de Ajuda.
               </p>
               <a 
                 href="/central-de-ajuda"
                 className="flex items-center justify-between w-full p-4 rounded-xl bg-theme-primary/5 text-theme-primary font-bold hover:bg-theme-primary/10 transition-colors group"
               >
                 Acessar FAQ
                 <CheckCircle className="w-5 h-5 group-hover:scale-110 transition-transform" />
               </a>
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

export default ContactPage;
