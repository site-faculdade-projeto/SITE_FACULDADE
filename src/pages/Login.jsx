import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { Chrome, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { useCart } from '../context/CartContext';
import { useData } from '../context/DataContext';
import Cart from '../components/Cart';

const Login = () => {
  const { loginUser, loginWithGoogle, user, logoutUser } = useAuth();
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
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [requiresCaptcha, setRequiresCaptcha] = useState(false);
  const [captchaId, setCaptchaId] = useState('');
  const [captchaQuestion, setCaptchaQuestion] = useState('');
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const googleAttemptRef = useRef(0);
  const googleTokenProcessedRef = useRef(false);

  useEffect(() => {
    // Load Google Identity Services script
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    document.body.appendChild(script);
    
    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, []);

  const handleGoogleLogin = () => {
    setError('');
    googleAttemptRef.current += 1;
    const currentAttempt = googleAttemptRef.current;
    googleTokenProcessedRef.current = false;
    if (typeof google === 'undefined') {
      setError('Erro ao carregar serviço do Google. Tente recarregar a página.');
      return;
    }

    const oauthEnabled = settings?.googleOauthEnabled !== false;
    if (!oauthEnabled) {
      setError('Login com Google está desativado no momento.');
      return;
    }

    // Prefer backend-configured Client ID, fallback to .env
    const CLIENT_ID = settings?.googleClientId || import.meta.env.VITE_GOOGLE_CLIENT_ID;

    if (!CLIENT_ID || CLIENT_ID === 'COLE_SEU_CLIENT_ID_AQUI') {
       setError('Erro de configuração: ID do Cliente Google não definido no arquivo .env');
       return;
    }

    try {
      const client = google.accounts.oauth2.initTokenClient({
        client_id: CLIENT_ID,
        scope: 'https://www.googleapis.com/auth/userinfo.profile https://www.googleapis.com/auth/userinfo.email',
        callback: async (tokenResponse) => {
          if (currentAttempt !== googleAttemptRef.current) return;
          if (!tokenResponse) {
            setError('Não foi possível receber resposta do Google.');
            return;
          }

          if (tokenResponse.error) {
            const errorCode = String(tokenResponse.error);
            if (errorCode === 'access_denied') {
              setError('Você cancelou a autorização do Google.');
            } else {
              setError(`Falha no login Google (${errorCode}).`);
            }
            return;
          }

          if (!tokenResponse.access_token) {
            setError('Google não retornou token de acesso. Verifique as configurações OAuth.');
            return;
          }

          googleTokenProcessedRef.current = true;
          setLoading(true);
          try {
            // Fetch user info directly to show immediate progress or get basic data
            const userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
              headers: { Authorization: `Bearer ${tokenResponse.access_token}` }
            });

            if (!userInfoResponse.ok) {
              setError('Não foi possível obter dados do perfil Google.');
              return;
            }

            const userInfo = await userInfoResponse.json();
            // Send to backend for verification and login/registration
            const result = await loginWithGoogle({ 
              email: userInfo.email,
              name: userInfo.name,
              googleId: userInfo.sub,
              accessToken: tokenResponse.access_token
            });
            
            if (result.success) {
              const searchParams = new URLSearchParams(location.search);
              const redirect = searchParams.get('redirect') || '/minha-conta';
              navigate(redirect);
            } else {
              setError(result.message);
            }
          } catch (err) {
            console.error('Google Login Error:', err);
            setError('Erro ao processar login com Google.');
          } finally {
            setLoading(false);
          }
        },
        error_callback: (googleError) => {
          if (currentAttempt !== googleAttemptRef.current) return;
          const reason = String(googleError?.type || 'erro_desconhecido');
          if (reason === 'popup_closed') {
            // Some browsers fire this early; confirm after a short delay.
            setTimeout(() => {
              if (currentAttempt !== googleAttemptRef.current) return;
              if (googleTokenProcessedRef.current) return;
              setError('Janela do Google foi fechada antes da conclusão.');
            }, 1200);
            return;
          }
          if (reason === 'popup_failed_to_open') {
            setError('O navegador bloqueou o popup do Google.');
            return;
          }
          setError(`Falha ao iniciar login Google (${reason}).`);
        }
      });
      
      client.requestAccessToken({ prompt: 'select_account' });
    } catch (err) {
      console.error(err);
      setError('Configuração do Google Login incompleta (Client ID necessário).');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await loginUser(email, password, { captchaId, captchaAnswer });
    
    if (result.success) {
      const searchParams = new URLSearchParams(location.search);
      const redirect = searchParams.get('redirect') || '/minha-conta';
      navigate(redirect);
    } else {
      setError(result.message);
      if (result.requiresCaptcha) {
        setRequiresCaptcha(true);
        setCaptchaId(result.captchaId || '');
        setCaptchaQuestion(result.captchaQuestion || '');
      }
    }
    setLoading(false);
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
      
      <main className="flex-grow flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg overflow-hidden p-8">
          <div className="space-y-8">
            
            {settings?.googleOauthEnabled !== false && (
              <div className="space-y-4">
                <button 
                  type="button"
                  onClick={handleGoogleLogin}
                  className="w-full flex items-center justify-center gap-3 bg-white text-gray-700 hover:bg-gray-50 py-3 px-4 rounded-md font-medium transition-colors border border-gray-300"
                >
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                  </svg>
                  ENTRAR COM GOOGLE
                </button>
              </div>
            )}

            {/* Email/Password Login */}
            <div className="space-y-6 pt-4 border-t border-gray-100">
              <h2 className="text-xl font-semibold text-center text-gray-700 mb-8">
                Entrar com email e senha
              </h2>

              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="bg-red-50 text-red-600 p-3 rounded-md text-sm border border-red-100">
                    {error}
                  </div>
                )}

                <div className="space-y-1">
                  <div className="relative">
                    <input
                      type="email"
                      id="email"
                      placeholder="Ex.: exemplo@mail.com"
                      className="w-full pl-4 pr-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-theme-primary focus:border-transparent"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      id="password"
                      placeholder="Adicione sua senha"
                      className="w-full pl-4 pr-12 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-theme-primary focus:border-transparent"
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

                {requiresCaptcha && (
                  <div className="space-y-1">
                    <div className="text-sm text-gray-600">
                      {captchaQuestion || 'Confirme o desafio para continuar'}
                    </div>
                    <div className="relative">
                      <input
                        type="text"
                        id="captchaAnswer"
                        placeholder="Resposta do desafio"
                        className="w-full pl-4 pr-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-theme-primary focus:border-transparent"
                        value={captchaAnswer}
                        onChange={(e) => setCaptchaAnswer(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                )}

                <div className="flex justify-end">
                  <Link to="/recuperar-senha" className="text-sm text-gray-600 hover:text-theme-primary hover:underline">
                    Esqueci minha senha
                  </Link>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-theme-primary hover:bg-theme-primary/90 text-white py-3 rounded-md font-bold text-lg transition-colors shadow-sm disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {loading ? 'Entrando...' : 'Entrar'}
                </button>

              <div className="text-center mt-6">
                <p className="text-gray-600">
                  Não tem uma conta?{' '}
                  <Link to="/cadastro#register-form" className="text-theme-primary font-semibold hover:text-theme-primary/80 hover:underline">
                    Cadastre-se
                  </Link>
                </p>
              </div>
              </form>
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

export default Login;
