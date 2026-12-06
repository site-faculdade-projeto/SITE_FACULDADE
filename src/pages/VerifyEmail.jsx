import React, { useEffect, useState } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Check, X, AlertTriangle } from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();
  const { user, logoutUser } = useAuth();
  
  const [status, setStatus] = useState('verifying'); // verifying, success, error
  const [message, setMessage] = useState('Verificando seu e-mail...');

  const { 
    cartItems, 
    cartItemsCount, 
    setIsCartOpen, 
    updateCartQuantity, 
    removeFromCart, 
    clearCart 
  } = useCart();

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Token de verificação inválido ou ausente.');
      return;
    }

    const verifyToken = async () => {
      try {
        const response = await axios.get(`/api/auth/verify-email?token=${token}`);
        if (response.data.success) {
          setStatus('success');
          setMessage(response.data.message);
        } else {
          setStatus('error');
          setMessage(response.data.message || 'Falha na verificação.');
        }
      } catch (error) {
        console.error("Verification error:", error);
        setStatus('error');
        setMessage(error.response?.data?.message || 'Ocorreu um erro ao verificar o e-mail. O link pode ter expirado.');
      }
    };

    verifyToken();
  }, [token]);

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
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg overflow-hidden p-8 text-center">
          
          {status === 'verifying' && (
            <div className="flex flex-col items-center">
              <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-[#00AEC7] mb-6"></div>
              <h2 className="text-xl font-semibold text-gray-700">{message}</h2>
            </div>
          )}

          {status === 'success' && (
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-6">
                <Check className="w-8 h-8 text-green-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-4">E-mail Verificado!</h2>
              <p className="text-gray-600 mb-8">{message}</p>
              <Link 
                to="/login"
                className="inline-block w-full bg-[#00AEC7] hover:bg-[#009bb3] text-white py-3 px-8 rounded-md font-bold text-lg transition-colors shadow-sm"
              >
                Fazer Login
              </Link>
            </div>
          )}

          {status === 'error' && (
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-6">
                <X className="w-8 h-8 text-red-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-4">Falha na Verificação</h2>
              <p className="text-gray-600 mb-8">{message}</p>
              <div className="space-y-4 w-full">
                <Link 
                  to="/login"
                  className="block w-full bg-gray-200 hover:bg-gray-300 text-gray-800 py-3 px-8 rounded-md font-bold text-lg transition-colors shadow-sm"
                >
                  Voltar para Login
                </Link>
                {/* Potentially add a "Resend Link" button here later if backend supports it */}
              </div>
            </div>
          )}

        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default VerifyEmail;
