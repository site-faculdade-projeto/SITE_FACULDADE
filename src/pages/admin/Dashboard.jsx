import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useData } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageCircle, X, Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';

const AdminDashboard = () => {
  const { banners, products } = useData();
  const { adminToken } = useAuth();
  const navigate = useNavigate();
  const [ordersCount, setOrdersCount] = useState(0);
  const [newMessagesCount, setNewMessagesCount] = useState(0);
  const [pendingQuestionsCount, setPendingQuestionsCount] = useState(0);
  const [artisanMessagesCount, setArtisanMessagesCount] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = adminToken || sessionStorage.getItem('Artesão ConectadoAdminToken');
        if (!token) {
          return;
        }

        // Fetch orders count
        const ordersRes = await axios.get('/api/admin/orders/count', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (ordersRes.data.success) {
          setOrdersCount(ordersRes.data.count);
        }

        // Fetch new messages count & pending questions count
        // New Messages
        const msgRes = await axios.get('/api/admin/contact/messages/count', {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (msgRes.data.success) {
          const count = Number(msgRes.data.count);
          if (count > 0) {
            setNewMessagesCount(count);
          }
        }

        // Pending Questions
        const qaRes = await axios.get('/api/admin/qa/questions/count', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (qaRes.data.success) {
          const count = Number(qaRes.data.count);
          if (count > 0) {
            setPendingQuestionsCount(count);
          }
        }

        // Artisan Messages
        const artisanMsgRes = await axios.get('/api/admin/artisan/messages/count', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (artisanMsgRes.data.success) {
          const count = Number(artisanMsgRes.data.count);
          if (count > 0) {
            setArtisanMessagesCount(count);
          }
        }
      } catch (error) {
        console.error('Erro ao buscar dados do dashboard:', error);
      }
    };

    fetchData();
  }, [adminToken]);

  return (
    <div className="relative min-h-[80vh]">
      <h2 className="text-3xl font-bold text-gray-800 mb-8 dark:text-gray-100">Visão Geral</h2>

      <AnimatePresence>
        {newMessagesCount > 0 && (
          <motion.div
            key="dashboard-new-messages"
            initial={{ opacity: 0, y: -20, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -20, height: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="mb-8"
          >
            <div className="bg-gradient-to-r from-theme-primary to-theme-secondary rounded-2xl p-1 shadow-lg shadow-theme-primary/20">
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
                {/* Decorative background elements */}
                <div className="absolute top-0 right-0 -mt-8 -mr-8 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
                <div className="absolute bottom-0 left-0 -mb-8 -ml-8 w-32 h-32 bg-theme-primary/20 rounded-full blur-2xl"></div>

                <div className="flex items-center gap-6 relative z-10">
                  <div className="relative">
                    <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-lg transform rotate-3 transition-transform group-hover:rotate-6 dark:bg-gray-100">
                      <MessageCircle className="w-8 h-8 text-theme-primary" />
                    </div>
                    <span className="absolute -top-2 -right-2 flex h-6 w-6">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-6 w-6 bg-red-500 border-2 border-white items-center justify-center text-[10px] font-bold text-white">
                        {newMessagesCount}
                      </span>
                    </span>
                  </div>
                  
                  <div>
                    <h3 className="text-2xl font-black text-white mb-1">
                      Novas Mensagens Recebidas!
                    </h3>
                    <p className="text-white/90 font-medium">
                      Você tem <span className="font-black text-white bg-white/20 px-2 py-0.5 rounded-lg">{newMessagesCount}</span> mensagens aguardando resposta no Fale Conosco.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 relative z-10 w-full md:w-auto">
                  <Button 
                    onClick={() => navigate('/entrar-99x-log/contact-messages')}
                    className="bg-white text-theme-primary hover:bg-theme-primary/10 font-black px-8 py-6 rounded-xl shadow-xl transition-all hover:scale-105 active:scale-95 w-full md:w-auto text-lg dark:bg-gray-100 dark:text-theme-primary"
                  >
                    RESPONDER AGORA
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {pendingQuestionsCount > 0 && (
          <motion.div
            key="dashboard-pending-questions"
            initial={{ opacity: 0, y: -20, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -20, height: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 30, delay: 0.1 }}
            className="mb-8"
          >
            <div className="bg-gradient-to-r from-orange-500 to-pink-500 rounded-2xl p-1 shadow-lg shadow-orange-200">
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
                {/* Decorative background elements */}
                <div className="absolute top-0 right-0 -mt-8 -mr-8 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
                <div className="absolute bottom-0 left-0 -mb-8 -ml-8 w-32 h-32 bg-orange-500/20 rounded-full blur-2xl"></div>

                <div className="flex items-center gap-6 relative z-10">
                  <div className="relative">
                    <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-lg transform -rotate-3 transition-transform group-hover:-rotate-6 dark:bg-gray-100">
                      <MessageCircle className="w-8 h-8 text-orange-500" />
                    </div>
                    <span className="absolute -top-2 -right-2 flex h-6 w-6">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-6 w-6 bg-yellow-500 border-2 border-white items-center justify-center text-[10px] font-bold text-white">
                        {pendingQuestionsCount}
                      </span>
                    </span>
                  </div>
                  
                  <div>
                    <h3 className="text-2xl font-black text-white mb-1">
                      Novas Perguntas!
                    </h3>
                    <p className="text-orange-100 font-medium">
                      Existem <span className="font-black text-white bg-white/20 px-2 py-0.5 rounded-lg">{pendingQuestionsCount}</span> perguntas de clientes aguardando resposta.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 relative z-10 w-full md:w-auto">
                  <Button 
                    onClick={() => navigate('/entrar-99x-log/qa')}
                    className="bg-white text-orange-600 hover:bg-orange-50 font-black px-8 py-6 rounded-xl shadow-xl transition-all hover:scale-105 active:scale-95 w-full md:w-auto text-lg dark:bg-gray-100 dark:text-orange-700"
                  >
                    RESPONDER AGORA
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {artisanMessagesCount > 0 && (
          <motion.div
            key="dashboard-artisan-messages"
            initial={{ opacity: 0, y: -20, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -20, height: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 30, delay: 0.2 }}
            className="mb-8"
          >
            <div className="bg-gradient-to-r from-blue-500 to-indigo-500 rounded-2xl p-1 shadow-lg shadow-blue-200">
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 -mt-8 -mr-8 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
                <div className="absolute bottom-0 left-0 -mb-8 -ml-8 w-32 h-32 bg-blue-500/20 rounded-full blur-2xl"></div>

                <div className="flex items-center gap-6 relative z-10">
                  <div className="relative">
                    <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-lg transform rotate-3 transition-transform group-hover:rotate-6 dark:bg-gray-100">
                      <Bell className="w-8 h-8 text-blue-500" />
                    </div>
                    <span className="absolute -top-2 -right-2 flex h-6 w-6">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-6 w-6 bg-cyan-500 border-2 border-white items-center justify-center text-[10px] font-bold text-white">
                        {artisanMessagesCount}
                      </span>
                    </span>
                  </div>
                  
                  <div>
                    <h3 className="text-2xl font-black text-white mb-1">
                      Mensagens de Artesãos!
                    </h3>
                    <p className="text-blue-100 font-medium">
                      Existem <span className="font-black text-white bg-white/20 px-2 py-0.5 rounded-lg">{artisanMessagesCount}</span> mensagens aguardando sua verificação.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 relative z-10 w-full md:w-auto">
                  <Button 
                    onClick={() => navigate('/entrar-99x-log/artisan-products')}
                    className="bg-white text-blue-600 hover:bg-blue-50 font-black px-8 py-6 rounded-xl shadow-xl transition-all hover:scale-105 active:scale-95 w-full md:w-auto text-lg dark:bg-gray-100 dark:text-blue-700"
                  >
                    VERIFICAR AGORA
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 dark:bg-gray-900 dark:border-gray-800">
          <h3 className="text-gray-500 font-medium mb-2 dark:text-gray-400">Banners Ativos</h3>
          <p className="text-4xl font-black text-gray-900 dark:text-gray-100">
            {banners.filter(b => b.active).length}
          </p>
        </div>
        
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 dark:bg-gray-900 dark:border-gray-800">
          <h3 className="text-gray-500 font-medium mb-2 dark:text-gray-400">Produtos Cadastrados</h3>
          <p className="text-4xl font-black text-gray-900 dark:text-gray-100">
            {products.length}
          </p>
        </div>
        
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 dark:bg-gray-900 dark:border-gray-800">
          <h3 className="text-gray-500 font-medium mb-2 dark:text-gray-400">Pedidos</h3>
          <p className="text-4xl font-black text-gray-900 dark:text-gray-100">{ordersCount}</p>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
