import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import { ChevronLeft, Loader, Monitor, Smartphone, Globe, LogOut } from 'lucide-react';

const SessionManager = ({ onBack }) => {
  const { logoutUser } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmModal, setConfirmModal] = useState({ show: false, sessionId: null, isCurrent: false });

  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async () => {
    try {
      const token = localStorage.getItem('Artesão ConectadoToken');
      const response = await axios.get('/api/user/sessions', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSessions(response.data.sessions);
    } catch (err) {
      console.error('Erro ao buscar sessões:', err);
      setError('Não foi possível carregar as sessões.');
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = (sessionId, isCurrent) => {
    setConfirmModal({ show: true, sessionId, isCurrent });
  };

  const executeDisconnect = async () => {
    const { sessionId, isCurrent } = confirmModal;
    
    try {
      const token = localStorage.getItem('Artesão ConectadoToken');
      await axios.delete(`/api/user/sessions/${sessionId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (isCurrent) {
          // If current session, logout completely
          logoutUser();
          window.location.href = '/'; // Redirect to main screen
      } else {
          // Remove from list
          setSessions(sessions.filter(s => s.id !== sessionId));
      }
      setConfirmModal({ show: false, sessionId: null, isCurrent: false });
    } catch (err) {
      console.error('Erro ao desconectar sessão:', err);
      alert('Erro ao desconectar sessão.');
      setConfirmModal({ show: false, sessionId: null, isCurrent: false });
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('pt-BR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  const timeAgo = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);

    let interval = seconds / 31536000;
    if (interval > 1) return `há ${Math.floor(interval)} anos`;
    interval = seconds / 2592000;
    if (interval > 1) return `há ${Math.floor(interval)} meses`;
    interval = seconds / 86400;
    if (interval > 1) return `há ${Math.floor(interval)} dias`;
    interval = seconds / 3600;
    if (interval > 1) return `há ${Math.floor(interval)} horas`;
    interval = seconds / 60;
    if (interval > 1) return `há ${Math.floor(interval)} minutos`;
    return 'agora mesmo';
  };

  const getDeviceIcon = (type) => {
    if (type?.toLowerCase().includes('mobile')) return <Smartphone size={24} className="text-gray-600" />;
    return <Monitor size={24} className="text-gray-600" />;
  };

  if (loading) {
    return <div className="flex justify-center p-8"><Loader className="animate-spin text-[#5c3c92]" /></div>;
  }

  return (
    <div className="bg-transparent p-0">
      <div 
        className="flex items-center gap-2 mb-4 text-gray-500 cursor-pointer hover:text-[#5c3c92] w-fit"
        onClick={onBack}
      >
         <ChevronLeft size={16} />
         <span className="font-bold text-xs uppercase">AUTENTICAÇÃO</span>
      </div>
      
      <h2 className="text-3xl font-bold text-black mb-8">Gerenciamento de Sessões</h2>

      {error && <div className="bg-red-50 text-red-600 p-4 rounded mb-4">{error}</div>}
      
      <div className="space-y-4">
        {sessions.map((session) => (
          <div key={session.id} className={`bg-white border ${session.isCurrent ? 'border-blue-500 ring-1 ring-blue-500' : 'border-gray-200'} rounded-lg p-6 shadow-sm`}>
            {session.isCurrent && (
              <div className="flex items-center gap-2 mb-4 pb-4 border-b border-gray-100">
                <div className="w-3 h-3 bg-blue-600 rounded-sm"></div>
                <span className="text-blue-600 font-bold">Sessão Atual (Você)</span>
              </div>
            )}
            
            <div className="flex items-start gap-4">
              <div className="mt-1">
                {getDeviceIcon(session.device_type)}
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-medium text-gray-800">{session.device_type || 'Dispositivo Desconhecido'}</h3>
                <p className="text-gray-500 mt-1">
                  Último acesso: {timeAgo(session.last_active)}
                </p>
                <p className="text-gray-500 mt-1">
                  {session.browser}, {session.os} e IP: {session.ip_address}
                </p>
                <p className="text-gray-500 mt-1">
                  Primeiro acesso: {formatDate(session.created_at)}
                </p>
              </div>
              <button 
                onClick={() => handleDisconnect(session.id, session.isCurrent)}
                className="text-red-500 hover:text-red-700 hover:bg-red-50 p-2 rounded-lg transition-colors flex items-center gap-2 text-sm font-medium"
                title="Desconectar sessão"
              >
                <LogOut size={18} />
                <span className="hidden sm:inline">Desconectar</span>
              </button>
            </div>
          </div>
        ))}

        {sessions.length === 0 && (
          <div className="text-center text-gray-500 py-8">
            Nenhuma sessão encontrada. Tente fazer login novamente.
          </div>
        )}
      </div>

      {confirmModal.show && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 shadow-xl">
            <h3 className="text-xl font-bold mb-4 text-gray-800">Confirmar desconexão</h3>
            <p className="text-gray-600 mb-6">
              {confirmModal.isCurrent 
                ? 'Esta é sua sessão atual. Desconectar fará com que você saia da conta. Deseja continuar?' 
                : 'Tem certeza que deseja desconectar esta sessão?'}
            </p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setConfirmModal({ show: false, sessionId: null, isCurrent: false })}
                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium transition-colors"
              >
                Cancelar
              </button>
              <button 
                onClick={executeDisconnect}
                className="px-4 py-2 bg-red-600 text-white hover:bg-red-700 rounded-lg font-medium transition-colors"
              >
                Desconectar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SessionManager;
