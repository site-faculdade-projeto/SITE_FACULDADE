import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import Cart from '../components/Cart';
import { Eye, EyeOff, CheckCircle2, XCircle, ArrowLeft } from 'lucide-react';
import axios from 'axios';

const ResetPassword = () => {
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
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const [validations, setValidations] = useState({
    length: false,
    lower: false,
    upper: false,
    number: false
  });

  useEffect(() => {
    setValidations({
      length: password.length >= 8,
      lower: /[a-z]/.test(password),
      upper: /[A-Z]/.test(password),
      number: /\d/.test(password)
    });
  }, [password]);

  const isPasswordValid = Object.values(validations).every(Boolean);

  const renderValidationItem = (isValid, text) => (
    <div className="flex items-center gap-2 text-sm">
      {isValid ? (
        <CheckCircle2 size={16} className="text-green-500" fill="currentColor" />
      ) : (
        <XCircle size={16} className="text-red-500" fill="currentColor" />
      )}
      <span className={isValid ? 'text-gray-700' : 'text-gray-500'}>{text}</span>
    </div>
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
        setError('Token inválido ou ausente.');
        return;
    }
    if (!isPasswordValid) return;
    if (password !== confirmPassword) {
      setError('As senhas não coincidem.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const response = await axios.post('/api/auth/reset-password', {
        token,
        newPassword: password
      });

      if (response.data.success) {
        setSuccess(true);
        setTimeout(() => {
            navigate('/login');
        }, 3000);
      } else {
        setError(response.data.message);
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Erro ao redefinir senha.');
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
              Redefinir Senha
            </h2>

            {success ? (
                <div className="text-center space-y-4">
                    <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                        <CheckCircle2 size={32} className="text-green-600" />
                    </div>
                    <p className="text-green-600 font-medium">Senha redefinida com sucesso!</p>
                    <p className="text-gray-500 text-sm">Você será redirecionado para o login em instantes...</p>
                    <button 
                        onClick={() => navigate('/login')}
                        className="text-[#00AEC7] hover:underline font-medium"
                    >
                        Ir para Login agora
                    </button>
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                    <div className="bg-red-50 text-red-600 p-3 rounded-md text-sm border border-red-100">
                    {error}
                    </div>
                )}
                
                {!token && (
                     <div className="bg-yellow-50 text-yellow-600 p-3 rounded-md text-sm border border-yellow-100 mb-4">
                        Token de recuperação não encontrado. Verifique o link no seu email.
                    </div>
                )}

                <div className="space-y-4">
                    <div className="relative">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nova Senha</label>
                    <div className="relative">
                        <input
                        type={showPassword ? "text" : "password"}
                        className="w-full pl-4 pr-12 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#00AEC7] focus:border-transparent"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        />
                        <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                        </button>
                    </div>
                    </div>

                    <div className="relative">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Confirmar Nova Senha</label>
                    <input
                        type={showPassword ? "text" : "password"}
                        className="w-full pl-4 pr-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#00AEC7] focus:border-transparent"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                    />
                    </div>
                </div>

                <div className="space-y-2 pt-2">
                    <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">Requisitos da senha:</p>
                    <div className="grid grid-cols-1 gap-2">
                    {renderValidationItem(validations.length, "Mínimo 8 caracteres")}
                    {renderValidationItem(validations.lower, "Uma letra minúscula")}
                    {renderValidationItem(validations.number, "Um número")}
                    {renderValidationItem(validations.upper, "Uma letra maiúscula")}
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={loading || !isPasswordValid || !token}
                    className={`w-full bg-[#5c3c92] hover:bg-[#4a2f7a] text-white py-3 rounded-md font-bold transition-colors shadow-md mt-4 ${loading || !isPasswordValid || !token ? 'opacity-70 cursor-not-allowed' : ''}`}
                >
                    {loading ? 'Salvando...' : 'Redefinir Senha'}
                </button>
                
                 <div className="flex justify-center pt-4">
                    <Link to="/login" className="text-sm text-gray-600 hover:text-[#00AEC7] hover:underline flex items-center gap-1">
                    <ArrowLeft size={16} /> Cancelar
                    </Link>
                </div>
                </form>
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
    </div>
  );
};

export default ResetPassword;
