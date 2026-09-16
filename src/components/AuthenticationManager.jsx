import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ChevronLeft, Eye, EyeOff, CheckCircle2, XCircle } from 'lucide-react';
import SessionManager from './SessionManager';
import { useAuth } from '../context/AuthContext';

const AuthenticationManager = ({ onBack }) => {
  const { user } = useAuth();
  const [view, setView] = useState('main'); // 'main', 'sessions', 'password_setup'
  const [sessionCount, setSessionCount] = useState(null);
  
  // Password setup state
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);

  const validations = {
    length: newPassword.length >= 8,
    number: /\d/.test(newPassword),
    lower: /[a-z]/.test(newPassword),
    upper: /[A-Z]/.test(newPassword)
  };

  const isPasswordValid = Object.values(validations).every(Boolean);

  useEffect(() => {
    const fetchSessionCount = async () => {
      try {
        const token = localStorage.getItem('Artesão ConectadoToken');
        if (token) {
          const response = await axios.get('/api/user/sessions', {
             headers: { Authorization: `Bearer ${token}` }
          });
          setSessionCount(response.data.sessions.length);
        }
      } catch (error) {
        console.error("Error fetching session count", error);
      }
    };
    
    if (view === 'main' || view === 'password_setup') {
        fetchSessionCount();
    }
  }, [view]);

  const handlePasswordSetupClick = () => {
    setNewPassword('');
    setShowPassword(false);
    setSaving(false);
    setView('password_setup');
  };

  const handleSavePassword = async () => {
    if (!isPasswordValid || saving) return;

    try {
      setSaving(true);
      const token = localStorage.getItem('Artesão ConectadoToken');
      if (!token) return;

      const response = await axios.post('/api/user/set-password', {
        newPassword
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        alert("Senha definida com sucesso!");
        setView('main');
      }
    } catch (error) {
      console.error("Erro ao salvar senha:", error);
      alert(error.response?.data?.message || "Erro ao salvar senha.");
    } finally {
      setSaving(false);
    }
  };

  if (view === 'sessions') {
    return <SessionManager onBack={() => setView('main')} />;
  }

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

  return (
    <div className="bg-transparent p-0">
      <div 
        className="flex items-center gap-2 mb-4 text-gray-500 cursor-pointer hover:text-[#5c3c92] w-fit"
        onClick={view === 'password_setup' ? () => setView('main') : onBack}
      >
         <ChevronLeft size={16} />
         <span className="font-bold text-xs uppercase">
           {view === 'password_setup' ? 'AUTENTICAÇÃO' : 'DADOS PESSOAIS'}
         </span>
      </div>
      
      <h2 className="text-3xl font-bold text-black mb-8">Autenticação</h2>
      
      <div className="space-y-6">
        {view === 'main' ? (
          <div className="bg-white border border-gray-200 rounded-lg p-8 shadow-sm">
              <h3 className="text-lg font-normal text-gray-800 mb-2">Senha</h3>
              <p className="text-gray-500 mb-6">Você ainda não possui uma senha definida.</p>
              <button 
                onClick={handlePasswordSetupClick}
                className="bg-[#5c3c92] hover:bg-[#4a2f7a] text-white px-12 py-3 rounded-md font-bold transition-colors shadow-sm"
              >
                  definir senha
              </button>
          </div>
        ) : (
          <div className="bg-white border border-gray-200 rounded-lg p-8 shadow-sm">
            <p className="text-gray-600 mb-6">
              Digite sua nova senha abaixo.
            </p>

            <div className="space-y-6">
              <div className="relative">
                <label className="block text-sm font-medium text-gray-700 mb-2">Nova senha</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full p-3 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-[#5c3c92] pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-sm text-gray-700 font-medium">Sua senha deve ter pelo menos:</p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                  {renderValidationItem(validations.length, "8 caracteres")}
                  {renderValidationItem(validations.lower, "1 letra minúscula")}
                  {renderValidationItem(validations.number, "1 número")}
                  {renderValidationItem(validations.upper, "1 letra maiúscula")}
                </div>
              </div>

              <button
                disabled={!isPasswordValid || saving}
                onClick={handleSavePassword}
                className={`px-12 py-3 rounded-md font-bold transition-colors shadow-sm ${
                  isPasswordValid 
                    ? 'bg-[#5c3c92] hover:bg-[#4a2f7a] text-white' 
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                {saving ? 'salvando...' : 'salvar senha'}
              </button>
            </div>
          </div>
        )}

        {/* Sessions Card */}
        <div className="bg-white border border-gray-200 rounded-lg p-8 shadow-sm">
            <h3 className="text-lg font-normal text-gray-800 mb-2">Gerenciamento de Sessões</h3>
            <p className="text-gray-500 mb-6">
              {sessionCount !== null ? `Você tem ${sessionCount} sessões ativas` : 'Carregando...'}
            </p>
            <button 
              className="bg-[#5c3c92] hover:bg-[#4a2f7a] text-white px-12 py-3 rounded-md font-bold transition-colors shadow-sm"
              onClick={() => setView('sessions')}
            >
                ver sessões
            </button>
        </div>
      </div>
    </div>
  );
};

export default AuthenticationManager;
