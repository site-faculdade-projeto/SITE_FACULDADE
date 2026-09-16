import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mail, Lock, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { useData } from '@/context/DataContext';

const AuthModal = ({ isOpen, onClose, onLogin }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });
  const { toast } = useToast();
  const { settings } = useData();

  const handleSubmit = (e) => {
    e.preventDefault();
    const user = {
      name: formData.name || formData.email.split('@')[0],
      email: formData.email,
    };
    onLogin(user);
    localStorage.setItem('Artesão ConectadoUser', JSON.stringify(user));
    toast({
      title: isSignUp ? "Bem-vindo a bordo! 🎉" : "Bem-vindo de volta! 👋",
      description: `Sucesso ao ${isSignUp ? 'cadastrar' : 'entrar'} como ${user.name}`,
    });
    onClose();
    setFormData({ name: '', email: '', password: '' });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          />
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
          >
            <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl overflow-hidden pointer-events-auto">
              <div className="relative p-8">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onClose}
                  className="absolute top-4 right-4 rounded-full hover:bg-gray-100"
                >
                  <X className="w-5 h-5" />
                </Button>

                <div className="text-center mb-8">
                  <div className="w-16 h-16 bg-gradient-to-br from-theme-secondary via-theme-primary to-theme-accent rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                    <User className="w-8 h-8 text-white" />
                  </div>
                  <h2 className="text-3xl font-black text-gray-800 mb-2">
                    {isSignUp ? `Junte-se a ${settings?.siteName || 'Artesão Conectado'}` : 'Bem-vindo de volta'}
                  </h2>
                  <p className="text-gray-600">
                    {isSignUp ? 'Crie sua conta para começar a comprar' : 'Faça login para continuar comprando'}
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  {isSignUp && (
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">Nome</label>
                      <div className="relative">
                        <User className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                        <input
                          type="text"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-full focus:border-theme-primary focus:outline-none transition-colors"
                          placeholder="Seu nome"
                          required={isSignUp}
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">E-mail</label>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-full focus:border-theme-primary focus:outline-none transition-colors"
                        placeholder="seu@email.com"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">Senha</label>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        type="password"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-full focus:border-theme-primary focus:outline-none transition-colors"
                        placeholder="••••••••"
                        required
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="w-full bg-gradient-to-r from-theme-secondary via-theme-primary to-theme-accent hover:opacity-90 text-white font-bold py-6 rounded-full shadow-xl hover:shadow-2xl transition-all duration-300"
                  >
                    {isSignUp ? 'Cadastrar' : 'Entrar'}
                  </Button>
                </form>

                <div className="mt-6 text-center">
                  <button
                    onClick={() => setIsSignUp(!isSignUp)}
                    className="text-theme-primary hover:text-theme-primary-dark font-semibold transition-colors"
                  >
                    {isSignUp ? 'Já tem uma conta? Entrar' : "Não tem uma conta? Cadastre-se"}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default AuthModal;
