import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import Cart from '../components/Cart';
import { ArrowLeft } from 'lucide-react';
import axios from 'axios';

const ForgotPassword = () => {
  const { 
    cartItems, 
    cartItemsCount, 
    isCartOpen, 
    setIsCartOpen, 
    updateCartQuantity, 
    removeFromCart, 
    clearCart 
  } = useCart();
  const { user, logoutUser } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const response = await axios.post('/api/auth/forgot-password', { email });
      if (response.data.success) {
        setMessage(response.data.message);
      } else {
        setError(response.data.message || 'Erro ao processar solicitação.');
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Erro ao conectar com o servidor.');
    } finally {
      setLoading(false);
    }
  };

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
      
      <main className="flex-grow flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg overflow-hidden p-8">
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-center text-gray-800">
              Recuperar Senha
            </h2>
            <p className="text-center text-gray-600">
              Digite seu email abaixo para receber as instruções de recuperação de senha.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-md text-sm border border-red-100">
                  {error}
                </div>
              )}
              {message && (
                <div className="bg-green-50 text-green-600 p-3 rounded-md text-sm border border-green-100">
                  {message}
                </div>
              )}

              <div className="space-y-1">
                <div className="relative">
                  <input
                    type="email"
                    id="email"
                    placeholder="Ex.: exemplo@mail.com"
                    className="w-full pl-4 pr-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#00AEC7] focus:border-transparent"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className={`w-full bg-[#5c3c92] hover:bg-[#4a2f7a] text-white py-3 rounded-md font-bold transition-colors shadow-md ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
              >
                {loading ? 'Enviando...' : 'Enviar Link de Recuperação'}
              </button>

              <div className="flex justify-center pt-4">
                <Link to="/login" className="text-sm text-gray-600 hover:text-[#00AEC7] hover:underline flex items-center gap-1">
                  <ArrowLeft size={16} /> Voltar para o Login
                </Link>
              </div>
            </form>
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
    </div>
  );
};

export default ForgotPassword;
