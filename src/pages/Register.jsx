import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { Eye, EyeOff, Check, X, ArrowLeft } from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import TopBar from '../components/TopBar';
import { useCart } from '../context/CartContext';
import Cart from '../components/Cart';

const Register = () => {
  const { registerUser, user, logoutUser } = useAuth();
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
  
  useEffect(() => {
    if (location.hash === '#register-form') {
      const element = document.getElementById('register-form');
      if (element) {
        const yOffset = -120; 
        const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset;
        window.scrollTo({ top: y, behavior: 'smooth' });
      }
    }
  }, [location]);
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    cpf: '',
    birthDate: '',
    gender: 'nao_informar',
    phone: '',
    newsletter: false
  });
  
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [registrationSuccess, setRegistrationSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  // Password Strength State
  const [strength, setStrength] = useState({
    hasUpper: false,
    hasLower: false,
    hasNumber: false,
    hasMinLength: false
  });

  useEffect(() => {
    const pwd = formData.password;
    setStrength({
      hasUpper: /[A-Z]/.test(pwd),
      hasLower: /[a-z]/.test(pwd),
      hasNumber: /[0-9]/.test(pwd),
      hasMinLength: pwd.length >= 8
    });
  }, [formData.password]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    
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

    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const traceId = `register-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    // Validation
    if (!strength.hasUpper || !strength.hasLower || !strength.hasNumber || !strength.hasMinLength) {
      setError('A senha não atende aos requisitos de segurança.');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('As senhas não coincidem.');
      return;
    }

    if (!formData.name || !formData.email || !formData.cpf || !formData.birthDate) {
      setError('Preencha todos os campos obrigatórios.');
      return;
    }

    if (formData.cpf.length !== 11) {
      setError('CPF inválido. Digite apenas os 11 números.');
      return;
    }

    // Prepare data for submission
    const dataToSubmit = { ...formData };
    
    // Convert DD/MM/YYYY to YYYY-MM-DD for the API
    if (dataToSubmit.birthDate) {
      const [day, month, year] = dataToSubmit.birthDate.split('/');
      if (day && month && year && year.length === 4) {
        dataToSubmit.birthDate = `${year}-${month}-${day}`;
      } else {
        setError('Data de nascimento inválida. Use o formato DD/MM/AAAA');
        return;
      }
    }

    // Convert phone mask back to digits only
    if (dataToSubmit.phone) {
      dataToSubmit.phone = dataToSubmit.phone.replace(/\D/g, '');
    }

    setLoading(true);
    try {
      // #region debug-point A:register-submit
      fetch('http://127.0.0.1:7777/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: 'register-not-saving',
          runId: 'post-fix',
          hypothesisId: 'A',
          traceId,
          location: 'Register.jsx:handleSubmit',
          msg: '[DEBUG] register submit started',
          data: {
            email: dataToSubmit.email,
            cpfLength: String(dataToSubmit.cpf || '').length,
            birthDate: dataToSubmit.birthDate,
            gender: dataToSubmit.gender,
            hasPhone: Boolean(dataToSubmit.phone)
          },
          ts: Date.now()
        })
      }).catch(() => {});
      // #endregion
      const result = await registerUser(dataToSubmit);
      // #region debug-point B:register-result
      fetch('http://127.0.0.1:7777/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: 'register-not-saving',
          runId: 'post-fix',
          hypothesisId: 'B',
          traceId,
          location: 'Register.jsx:handleSubmit',
          msg: '[DEBUG] register submit completed',
          data: {
            success: Boolean(result?.success),
            message: result?.message,
            requiresCaptcha: Boolean(result?.requiresCaptcha)
          },
          ts: Date.now()
        })
      }).catch(() => {});
      // #endregion
      
      if (result.success) {
        setRegistrationSuccess(true);
        setSuccessMessage(result.message);
      } else {
        setError(result.message);
      }
    } catch (err) {
      // #region debug-point C:register-exception
      fetch('http://127.0.0.1:7777/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: 'register-not-saving',
          runId: 'post-fix',
          hypothesisId: 'C',
          traceId,
          location: 'Register.jsx:handleSubmit',
          msg: '[DEBUG] register submit threw exception',
          data: {
            message: err?.message
          },
          ts: Date.now()
        })
      }).catch(() => {});
      // #endregion
      setError('Erro ao criar conta.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header 
        cartItemsCount={cartItemsCount}
        onCartClick={() => setIsCartOpen(true)}
        onAuthClick={() => navigate('/login')}
        user={user}
        onLogout={logoutUser}
        onSelectCategory={() => navigate('/')}
      />
      
      <main className="flex-grow flex items-center justify-center py-12 px-2 sm:px-6 lg:px-8">
        <div id="register-form" className="max-w-5xl w-full bg-white rounded-xl shadow-lg overflow-hidden p-4 sm:p-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
            
            {/* Left Column - Instructions/Welcome (Optional or just filler to match 2-col layout) 
                Or keep it single column centered if strict registration.
                The reference image 3 has "Escolha uma opção..." on left and Form on right.
                I'll mimic that structure.
            */}
            <div className="space-y-6 hidden md:block">
               <h2 className="text-xl font-semibold text-center text-gray-700 mb-8">
                Já tem uma conta?
              </h2>
              <div className="flex flex-col items-center justify-center h-64 space-y-4 text-center text-gray-600">
                <p>Faça login para acompanhar seus pedidos e acessar sua lista de desejos.</p>
                <Link 
                  to="/login"
                  className="w-full bg-white text-[#00AEC7] border-2 border-[#00AEC7] hover:bg-blue-50 py-3 rounded-md font-bold text-lg transition-colors shadow-sm text-center"
                >
                  Entrar
                </Link>
              </div>
            </div>

            {/* Right Column - Register Form */}
            <div className="space-y-6 border-t md:border-t-0 md:border-l border-gray-200 pt-8 md:pt-0 md:pl-10">
              <h2 className="text-xl font-semibold text-center text-gray-700 mb-6">
                Criar nova conta
              </h2>

              {registrationSuccess ? (
                <div className="space-y-4">
                  <div className="bg-green-50 text-green-700 p-4 rounded-md text-sm border border-green-100">
                    <p className="font-semibold">Conta criada com sucesso.</p>
                    <p className="whitespace-pre-line mt-1">
                      {successMessage || 'Você já pode entrar com seu e-mail e senha.'}
                    </p>
                  </div>

                  <Link
                    to="/login"
                    className="w-full bg-[#00AEC7] hover:bg-[#009bb3] text-white py-3 px-8 rounded-md font-bold text-lg transition-colors shadow-sm text-center block"
                  >
                    Ir para Login
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {error && (
                    <div className="bg-red-50 text-red-600 p-3 rounded-md text-sm border border-red-100">
                      {error}
                    </div>
                  )}

                  <div className="space-y-1">
                    <input
                      type="text"
                      name="name"
                      placeholder="Nome completo"
                      className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#00AEC7] focus:border-transparent"
                      value={formData.name}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <input
                      type="email"
                      name="email"
                      placeholder="Ex.: exemplo@mail.com"
                      className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#00AEC7] focus:border-transparent"
                      value={formData.email}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <input
                      type="text"
                      name="cpf"
                      placeholder="CPF (apenas números)"
                      maxLength="11"
                      className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#00AEC7] focus:border-transparent"
                      value={formData.cpf}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block text-xs text-gray-500 ml-1 mb-1">Data de Nascimento</label>
                      <input
                        type="text"
                        name="birthDate"
                        placeholder="DD/MM/AAAA"
                        maxLength="10"
                        className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#00AEC7] focus:border-transparent"
                        value={formData.birthDate}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs text-gray-500 ml-1 mb-1">Gênero</label>
                      <select
                        name="gender"
                        className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#00AEC7] focus:border-transparent"
                        value={formData.gender}
                        onChange={handleChange}
                        required
                      >
                        <option value="nao_informar">Prefiro não dizer</option>
                        <option value="masculino">Masculino</option>
                        <option value="feminino">Feminino</option>
                        <option value="outro">Outro</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <input
                      type="tel"
                      name="phone"
                      placeholder="Telefone / WhatsApp (Opcional)"
                      className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#00AEC7] focus:border-transparent"
                      value={formData.phone}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="space-y-1 relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      placeholder="Crie uma senha"
                      className="w-full pl-4 pr-12 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#00AEC7] focus:border-transparent"
                      value={formData.password}
                      onChange={handleChange}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>

                  <div className="bg-gray-50 p-4 rounded-md space-y-2 text-sm">
                    <div className={`flex items-center gap-2 ${strength.hasUpper ? 'text-green-600' : 'text-red-500'}`}>
                      <span className="font-mono font-bold w-8 text-center">ABC</span>
                      <span>1 letra maiúscula</span>
                      {strength.hasUpper && <Check size={16} />}
                    </div>
                    <div className={`flex items-center gap-2 ${strength.hasLower ? 'text-green-600' : 'text-red-500'}`}>
                      <span className="font-mono font-bold w-8 text-center">abc</span>
                      <span>1 letra minúscula</span>
                      {strength.hasLower && <Check size={16} />}
                    </div>
                    <div className={`flex items-center gap-2 ${strength.hasNumber ? 'text-green-600' : 'text-red-500'}`}>
                      <span className="font-mono font-bold w-8 text-center">123</span>
                      <span>1 número</span>
                      {strength.hasNumber && <Check size={16} />}
                    </div>
                    <div className={`flex items-center gap-2 ${strength.hasMinLength ? 'text-green-600' : 'text-red-500'}`}>
                      <span className="font-mono font-bold w-8 text-center">***</span>
                      <span>No mínimo 8 caracteres</span>
                      {strength.hasMinLength && <Check size={16} />}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <input
                      type="password"
                      name="confirmPassword"
                      placeholder="Confirmar senha"
                      className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#00AEC7] focus:border-transparent"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        name="newsletter"
                        checked={formData.newsletter}
                        onChange={handleChange}
                        className="mt-1 w-4 h-4 text-[#00AEC7] border-gray-300 rounded focus:ring-[#00AEC7]"
                      />
                      <span className="text-sm text-gray-600">
                        Quero receber ofertas e novidades por e-mail (Opcional).
                      </span>
                    </label>
                  </div>

                  <div className="flex justify-between items-center pt-4">
                    <Link to="/login" className="text-sm text-blue-600 hover:underline flex items-center gap-1">
                      <ArrowLeft size={16} /> Voltar
                    </Link>
                    <button
                      type="submit"
                      disabled={loading}
                      className="bg-[#00AEC7] hover:bg-[#009bb3] text-white py-3 px-8 rounded-md font-bold text-lg transition-colors shadow-sm disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                      {loading ? 'Criando...' : 'Criar'}
                    </button>
                  </div>

                </form>
              )}
            </div>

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

export default Register;
