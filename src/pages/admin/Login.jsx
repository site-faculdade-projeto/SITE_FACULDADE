import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Lock, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';

const AdminLogin = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [requiresCaptcha, setRequiresCaptcha] = useState(false);
  const [captchaId, setCaptchaId] = useState('');
  const [captchaQuestion, setCaptchaQuestion] = useState('');
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [requiresTwoFactor, setRequiresTwoFactor] = useState(false);
  const [twoFactorRequestId, setTwoFactorRequestId] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const { login, verifyAdminTwoFactor } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const stored = localStorage.getItem('admin-theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const shouldBeDark = stored === 'dark' ? true : stored === 'light' ? false : prefersDark;
    const root = document.documentElement;
    if (shouldBeDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    return () => {
      root.classList.remove('dark');
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (requiresTwoFactor) {
      const verifyResult = await verifyAdminTwoFactor(twoFactorRequestId, twoFactorCode);
      if (verifyResult.success) {
        toast({
          title: "Login realizado",
          description: "Acesso administrativo autorizado.",
        });
        navigate('/entrar-99x-log');
      } else {
        toast({
          title: "Código inválido",
          description: verifyResult.message || "Não foi possível validar o código.",
          variant: "destructive"
        });
      }
      return;
    }
    const result = await login(username, password, { captchaId, captchaAnswer });
    if (result.success) {
      toast({
        title: "Login realizado",
        description: "Bem-vindo ao painel administrativo.",
      });
      navigate('/entrar-99x-log');
    } else {
      if (result.requiresTwoFactor) {
        setRequiresTwoFactor(true);
        setTwoFactorRequestId(result.twoFactorRequestId || '');
        setRequiresCaptcha(false);
        toast({
          title: "Verificação adicional necessária",
          description: result.message || "Enviamos um código para o e-mail de segurança.",
        });
        return;
      }
      if (result.requiresCaptcha) {
        setRequiresCaptcha(true);
        setCaptchaId(result.captchaId || '');
        setCaptchaQuestion(result.captchaQuestion || '');
      }
      toast({
        title: "Erro de acesso",
        description: result.message || "Usuário ou senha incorretos.",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-950 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl w-full max-w-md p-8 border border-transparent dark:border-gray-800">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-black text-gray-800 dark:text-gray-100 mb-2">Acesso Restrito</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Usuário</label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 dark:text-gray-500" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 dark:border-gray-700 rounded-xl focus:border-theme-primary focus:outline-none transition-colors bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                placeholder="Nome de Usuário"
                disabled={requiresTwoFactor}
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Senha</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 dark:text-gray-500" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 dark:border-gray-700 rounded-xl focus:border-theme-primary focus:outline-none transition-colors bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                placeholder="••••••••"
                disabled={requiresTwoFactor}
                required
              />
            </div>
          </div>

          {requiresCaptcha && !requiresTwoFactor && (
            <div>
              <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">CAPTCHA</label>
              <div className="text-sm text-gray-600 dark:text-gray-300 mb-2">
                {captchaQuestion || 'Confirme o desafio para continuar'}
              </div>
              <div className="relative">
                <input
                  type="text"
                  value={captchaAnswer}
                  onChange={(e) => setCaptchaAnswer(e.target.value)}
                  className="w-full pl-4 pr-4 py-3 border-2 border-gray-200 dark:border-gray-700 rounded-xl focus:border-theme-primary focus:outline-none transition-colors bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                  placeholder="Resposta"
                  required
                />
              </div>
            </div>
          )}

          {requiresTwoFactor && (
            <div>
              <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Código de Verificação (2FA)</label>
              <div className="text-sm text-gray-600 dark:text-gray-300 mb-2">
                Digite o código enviado para rg142silva@gmail.com
              </div>
              <input
                type="text"
                value={twoFactorCode}
                onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="w-full pl-4 pr-4 py-3 border-2 border-gray-200 dark:border-gray-700 rounded-xl focus:border-theme-primary focus:outline-none transition-colors bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 tracking-widest"
                placeholder="000000"
                required
              />
            </div>
          )}

          <Button 
            type="submit" 
            className="w-full h-12 bg-theme-primary hover:bg-theme-primary/90 text-white font-bold rounded-xl"
          >
            {requiresTwoFactor ? 'Validar Código' : 'Entrar'}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default AdminLogin;
