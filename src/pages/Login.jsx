import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useData } from '../context/DataContext';
import { resolveMediaUrl } from '@/lib/mediaUrl';

const getDefaultPageBackground = () => ({
  type: 'gradient',
  solid: '#f0f9ff',
  gradientFrom: '#f0f9ff',
  gradientTo: '#faf5ff',
  image: '',
  imageBaseType: 'solid',
  imageBaseSolid: '#f0f9ff',
  imageBaseGradientFrom: '#f0f9ff',
  imageBaseGradientTo: '#faf5ff',
  linksColor: '#7e22ce'
});
const normalizePageBackground = (value) => {
  const defaults = getDefaultPageBackground();
  if (typeof value === 'string') {
    return { ...defaults, image: value, type: value ? 'image' : defaults.type };
  }
  return { ...defaults, ...(value || {}) };
};

const Login = () => {
  const { loginUser, loginWithGoogle } = useAuth();
  const { settings } = useData();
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
  const [isLogoHovered, setIsLogoHovered] = useState(false);
  const loginLogoSrc = resolveMediaUrl(settings?.headerLogo || '');
  const loginLogoAlt = settings?.siteName || 'Logo da loja';
  const loginBackgroundConfig = normalizePageBackground(
    settings?.mainBackground?.loginBackground || settings?.mainBackground
  );
  const loginLinksColor = loginBackgroundConfig.linksColor || '#7e22ce';
  const imageBaseType = loginBackgroundConfig.imageBaseType || 'solid';
  const imageBaseGradient = `linear-gradient(to bottom, ${loginBackgroundConfig.imageBaseGradientFrom || '#f0f9ff'}, ${loginBackgroundConfig.imageBaseGradientTo || '#faf5ff'})`;
  const resolvedLoginImage = loginBackgroundConfig.image ? resolveMediaUrl(loginBackgroundConfig.image) : '';
  const loginPageBackgroundStyle = loginBackgroundConfig.type === 'image'
    ? (
      resolvedLoginImage
        ? (
          imageBaseType === 'gradient'
            ? {
                backgroundImage: `url('${resolvedLoginImage}'), ${imageBaseGradient}`,
                backgroundSize: 'cover, cover',
                backgroundPosition: 'center, center',
                backgroundRepeat: 'no-repeat, no-repeat'
              }
            : {
                backgroundColor: loginBackgroundConfig.imageBaseSolid || '#f0f9ff',
                backgroundImage: `url('${resolvedLoginImage}')`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat'
              }
        )
        : (
          imageBaseType === 'gradient'
            ? { backgroundImage: imageBaseGradient }
            : { backgroundColor: loginBackgroundConfig.imageBaseSolid || '#f0f9ff' }
        )
    )
    : loginBackgroundConfig.type === 'solid'
      ? { backgroundColor: loginBackgroundConfig.solid || '#f0f9ff' }
      : { backgroundImage: `linear-gradient(to bottom, ${loginBackgroundConfig.gradientFrom || '#f0f9ff'}, ${loginBackgroundConfig.gradientTo || '#faf5ff'})` };
  const logoSparklesBase = [
    { id: 'spark-1', top: '9%', left: '10%', size: 16, duration: 1.95, delay: 0.03, driftX: -3, driftY: 2, rotate: 7 },
    { id: 'spark-2', top: '18%', left: '80%', size: 18, duration: 2.2, delay: 0.28, driftX: 2, driftY: -3, rotate: -6 },
    { id: 'spark-3', top: '48%', left: '4%', size: 13, duration: 1.8, delay: 0.46, driftX: -2, driftY: 2, rotate: 8 },
    { id: 'spark-4', top: '60%', left: '90%', size: 15, duration: 2.15, delay: 0.21, driftX: 2, driftY: 2, rotate: -8 },
    { id: 'spark-5', top: '84%', left: '20%', size: 14, duration: 1.75, delay: 0.35, driftX: -2, driftY: -2, rotate: 6 },
    { id: 'spark-6', top: '86%', left: '74%', size: 12, duration: 1.7, delay: 0.54, driftX: 1, driftY: -2, rotate: -7 },
    { id: 'spark-7', top: '31%', left: '30%', size: 11, duration: 1.65, delay: 0.16, driftX: -1, driftY: 2, rotate: 5 },
    { id: 'spark-8', top: '33%', left: '64%', size: 10, duration: 1.72, delay: 0.62, driftX: 1, driftY: -1, rotate: -5 },
    { id: 'spark-9', top: '73%', left: '46%', size: 13, duration: 1.9, delay: 0.26, driftX: 1, driftY: 2, rotate: 6 },
    { id: 'spark-10', top: '15%', left: '48%', size: 12, duration: 1.82, delay: 0.4, driftX: -1, driftY: 1, rotate: -4 },
    { id: 'spark-11', top: '66%', left: '14%', size: 10, duration: 1.58, delay: 0.58, driftX: -1, driftY: 1, rotate: 4 },
    { id: 'spark-12', top: '66%', left: '82%', size: 10, duration: 1.58, delay: 0.12, driftX: 1, driftY: -1, rotate: -4 }
  ];
  const normalizeHeaderStarsEffect = (value) => {
    const next = {
      enabled: true,
      logoSparklesEnabled: true,
      logoSparklesCount: 6,
      logoSparklesIntensity: 70,
      logoSparklesSpeed: 'normal',
      ...(value || {})
    };
    return {
      ...next,
      logoSparklesEnabled: next.logoSparklesEnabled !== false,
      logoSparklesCount: Math.max(2, Math.min(12, Number(next.logoSparklesCount) || 6)),
      logoSparklesIntensity: Math.max(0, Math.min(100, Number(next.logoSparklesIntensity) || 70)),
      logoSparklesSpeed: ['slow', 'normal', 'fast'].includes(next.logoSparklesSpeed) ? next.logoSparklesSpeed : 'normal'
    };
  };
  const headerStarsEffect = normalizeHeaderStarsEffect(settings?.headerStarsEffect);
  const logoSparklesIntensityFactor = Math.max(0, Math.min(1.4, headerStarsEffect.logoSparklesIntensity / 70));
  const logoSparklesSpeedMultiplier = headerStarsEffect.logoSparklesSpeed === 'slow'
    ? 1.22
    : headerStarsEffect.logoSparklesSpeed === 'fast'
      ? 0.82
      : 1;
  const logoSparkles = logoSparklesBase.slice(0, headerStarsEffect.logoSparklesCount).map((sparkle) => ({
    ...sparkle,
    size: Math.round(sparkle.size * (0.82 + (logoSparklesIntensityFactor * 0.28))),
    duration: sparkle.duration * logoSparklesSpeedMultiplier
  }));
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
    <div className="min-h-screen">
      <main className="min-h-screen flex items-center justify-center py-10 px-4 sm:px-6 lg:px-8" style={loginPageBackgroundStyle}>
        <div className="w-full max-w-md -mt-8 sm:mt-0">
          <div className="mb-7 flex items-center justify-center">
            <motion.div
              className="relative"
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.96 }}
              onHoverStart={() => setIsLogoHovered(true)}
              onHoverEnd={() => setIsLogoHovered(false)}
              onFocusCapture={() => setIsLogoHovered(true)}
              onBlurCapture={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) {
                  setIsLogoHovered(false);
                }
              }}
            >
              <button
                type="button"
                onClick={() => navigate('/')}
                className="relative inline-flex items-center justify-center overflow-visible"
                aria-label="Ir para a página inicial"
              >
                {loginLogoSrc ? (
                  <>
                    <img
                      src={loginLogoSrc}
                      alt={loginLogoAlt}
                      className="h-24 sm:h-28 w-auto object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.3)] filter brightness-110 transition-all duration-300"
                      loading="eager"
                      draggable={false}
                      onDragStart={(e) => e.preventDefault()}
                    />
                    <AnimatePresence>
                      {isLogoHovered && headerStarsEffect.logoSparklesEnabled && (
                        <div className="pointer-events-none absolute inset-0 z-10">
                          {logoSparkles.map((sparkle) => (
                            <motion.span
                              key={sparkle.id}
                              className="absolute"
                              style={{ top: sparkle.top, left: sparkle.left }}
                              initial={{ opacity: 0, scale: 0.55, rotate: -4 }}
                              animate={{
                                opacity: [0, 0.95, 0.3, 1, 0],
                                scale: [0.55, 1.08, 0.78, 1.12, 0.62],
                                x: [0, sparkle.driftX, -sparkle.driftX * 0.35, 0],
                                y: [0, sparkle.driftY, -sparkle.driftY * 0.4, 0],
                                rotate: [0, sparkle.rotate, -sparkle.rotate * 0.55, 0]
                              }}
                              exit={{ opacity: 0, scale: 0.45 }}
                              transition={{
                                duration: sparkle.duration,
                                delay: sparkle.delay,
                                repeat: Infinity,
                                repeatType: 'loop',
                                ease: [0.2, 0.8, 0.2, 1]
                              }}
                            >
                              <span
                                className="relative block"
                                style={{
                                  width: `${sparkle.size}px`,
                                  height: `${sparkle.size}px`,
                                  filter: `drop-shadow(0 0 ${Math.max(4, Math.round(6 * logoSparklesIntensityFactor))}px rgba(255, 159, 67, ${Math.min(0.9, 0.56 + (logoSparklesIntensityFactor * 0.2))})) drop-shadow(0 0 ${Math.max(8, Math.round(12 * logoSparklesIntensityFactor))}px rgba(255, 204, 102, ${Math.min(0.75, 0.33 + (logoSparklesIntensityFactor * 0.2))}))`,
                                  transform: 'translate(-50%, -50%)'
                                }}
                              >
                                <span
                                  className="absolute left-1/2 top-1/2 rounded-full"
                                  style={{
                                    width: `${Math.max(2, Math.round(sparkle.size * 0.2))}px`,
                                    height: `${Math.max(2, Math.round(sparkle.size * 0.2))}px`,
                                    transform: 'translate(-50%, -50%)',
                                    background: 'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(255,236,196,0.95) 45%, rgba(255,177,92,0.65) 75%, rgba(255,142,44,0) 100%)'
                                  }}
                                />
                                <span
                                  className="absolute left-1/2 top-1/2 rounded-full"
                                  style={{
                                    width: `${Math.max(8, Math.round(sparkle.size * 1.8))}px`,
                                    height: '1px',
                                    transform: 'translate(-50%, -50%)',
                                    background: 'linear-gradient(90deg, rgba(255,128,24,0) 0%, rgba(255,170,92,0.95) 42%, rgba(255,255,255,1) 50%, rgba(255,170,92,0.95) 58%, rgba(255,128,24,0) 100%)'
                                  }}
                                />
                                <span
                                  className="absolute left-1/2 top-1/2 rounded-full"
                                  style={{
                                    width: '1px',
                                    height: `${Math.max(8, Math.round(sparkle.size * 1.8))}px`,
                                    transform: 'translate(-50%, -50%)',
                                    background: 'linear-gradient(180deg, rgba(255,128,24,0) 0%, rgba(255,170,92,0.95) 42%, rgba(255,255,255,1) 50%, rgba(255,170,92,0.95) 58%, rgba(255,128,24,0) 100%)'
                                  }}
                                />
                              </span>
                            </motion.span>
                          ))}
                        </div>
                      )}
                    </AnimatePresence>
                  </>
                ) : (
                  <span className="text-3xl sm:text-4xl font-bold tracking-tight text-black">
                    {settings?.siteName || 'SITE'}
                  </span>
                )}
              </button>
            </motion.div>
          </div>

          <div className="w-full bg-white rounded-xl shadow-lg overflow-hidden p-8 border border-gray-100">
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

          <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-6 text-sm font-semibold text-center">
            <Link to="/privacidade" className="whitespace-nowrap hover:underline transition-opacity hover:opacity-80" style={{ color: loginLinksColor }}>
              Política de privacidade
            </Link>
            <Link to="/fale-conosco" className="whitespace-nowrap hover:underline transition-opacity hover:opacity-80" style={{ color: loginLinksColor }}>
              Relacionamento com o cliente
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Login;
