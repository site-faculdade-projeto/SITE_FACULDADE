﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Mail, Search, Clock, CheckCircle, XCircle, AlertCircle, Phone } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { matchesSearchText } from '@/lib/searchText';
import { Button } from '@/components/ui/button';

const ContactMessages = () => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchMessages();
  }, []);

  const fetchMessages = async (status) => {
    try {
      setLoading(true);
      const params = {};
      if (status && status !== 'ALL') {
        params.status = status;
      }
      const token = sessionStorage.getItem('Artesão ConectadoAdminToken');
      const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
      const response = await axios.get('/api/admin/contact/messages', { params, ...config });
      if (response.data.success) {
        setMessages(response.data.messages || []);
      }
    } catch (error) {
      if (error.response?.status === 401 || error.response?.status === 403) {
        toast({
          title: "Sessão expirada",
          description: "Por favor, faça login novamente.",
          variant: "destructive"
        });
        sessionStorage.removeItem('Artesão ConectadoAdminToken');
        sessionStorage.removeItem('Artesão ConectadoAdminUser');
        localStorage.removeItem('Artesão ConectadoAdminToken');
        localStorage.removeItem('Artesão ConectadoAdminUser');
        setTimeout(() => {
          window.location.href = '/entrar-99x-log/login';
        }, 1500);
        return;
      }
      toast({
        title: "Erro",
        description: "Não foi possível carregar as mensagens.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const filteredMessages = messages.filter((m) => {
    return (
      matchesSearchText(m.name, searchTerm) ||
      matchesSearchText(m.email, searchTerm) ||
      matchesSearchText(m.subject, searchTerm) ||
      matchesSearchText(m.message, searchTerm)
    );
  });

  const openDetails = (message) => {
    setSelectedMessage(message);
    setDeleteConfirmation(false);
  };

  const handleUpdateStatus = async (newStatus) => {
    if (!selectedMessage) return;
    try {
      setUpdating(true);
      const token = sessionStorage.getItem('Artesão ConectadoAdminToken');
      const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
      const response = await axios.put(
        `/api/admin/contact/messages/${selectedMessage.id}/status`,
        { status: newStatus },
        config
      );
      if (response.data.success) {
        toast({
          title: "Status atualizado",
          description: "Mensagem atualizada com sucesso.",
          variant: "success"
        });
        fetchMessages(statusFilter);
        setSelectedMessage(null);
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível atualizar o status.",
        variant: "destructive"
      });
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedMessage) return;
    try {
      setDeleting(true);
      const token = sessionStorage.getItem('Artesão ConectadoAdminToken');
      const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
      const response = await axios.delete(`/api/admin/contact/messages/${selectedMessage.id}`, config);
      if (response.data.success) {
        toast({
          title: "Mensagem excluída",
          description: "A mensagem foi removida.",
          variant: "success"
        });
        fetchMessages(statusFilter);
        setSelectedMessage(null);
        setDeleteConfirmation(false);
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível excluir a mensagem.",
        variant: "destructive"
      });
    } finally {
      setDeleting(false);
    }
  };

  const getStatusBadge = (status) => {
    if (status === 'NEW') {
      return (
        <span className="flex items-center gap-1 text-[10px] font-black text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full uppercase tracking-widest border border-orange-100">
          <Clock size={10} />
          Nova
        </span>
      );
    }
    if (status === 'OPEN') {
      return (
        <span className="flex items-center gap-1 text-[10px] font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full uppercase tracking-widest border border-blue-100">
          <AlertCircle size={10} />
          Em atendimento
        </span>
      );
    }
    return (
      <span className="flex items-center gap-1 text-[10px] font-black text-green-600 bg-green-50 px-2 py-0.5 rounded-full uppercase tracking-widest border border-green-100">
        <CheckCircle size={10} />
        Fechada
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm dark:bg-gray-900 dark:border-gray-800">
        <div>
          <h1 className="text-2xl font-black text-gray-900 uppercase tracking-tight dark:text-gray-100">Fale Conosco</h1>
          <p className="text-sm text-gray-500 font-medium dark:text-gray-400">Mensagens recebidas pelo formulário do site</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 dark:text-gray-500" />
            <input
              type="text"
              placeholder="Buscar por nome, email, assunto..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 bg-gray-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-theme-primary w-full sm:w-64 outline-none dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500"
            />
          </div>

          <div className="flex bg-gray-50 p-1 rounded-xl dark:bg-gray-950 overflow-x-auto custom-scrollbar">
            {['ALL', 'NEW', 'OPEN', 'CLOSED'].map((status) => (
              <button
                key={status}
                onClick={() => {
                  setStatusFilter(status);
                  fetchMessages(status);
                }}
                className={`px-4 py-1.5 text-xs font-black rounded-lg transition-all whitespace-nowrap ${
                  statusFilter === status
                    ? 'bg-theme-primary text-theme-primary-foreground shadow-sm'
                    : 'text-theme-primary hover:bg-theme-primary hover:text-theme-primary-foreground'
                }`}
              >
                {status === 'ALL' ? 'TUDO' :
                 status === 'NEW' ? 'NOVAS' :
                 status === 'OPEN' ? 'EM ATENDIMENTO' : 'FECHADAS'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-6">
        {loading ? (
          <div className="flex items-center justify-center py-20 bg-white rounded-2xl shadow-sm dark:bg-gray-900 dark:border-gray-800">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-theme-primary"></div>
          </div>
        ) : filteredMessages.length > 0 ? (
          filteredMessages.map((m) => (
            <button
              key={m.id}
              onClick={() => openDetails(m)}
              className="text-left bg-white rounded-2xl shadow-sm overflow-hidden border border-transparent hover:border-theme-primary/20 transition-all p-6 dark:bg-gray-900 dark:border-gray-800 dark:hover:border-theme-primary/40"
            >
              <div className="flex flex-col lg:flex-row gap-4">
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Mail className="w-4 h-4 text-theme-primary" />
                      <p className="text-sm font-bold text-gray-900 line-clamp-1 dark:text-gray-100">{m.name}</p>
                    </div>
                    <span className="text-xs text-gray-400 font-medium dark:text-gray-500">
                      {m.created_at ? new Date(m.created_at).toLocaleString('pt-BR') : ''}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{m.email}</p>
                  <p className="text-sm text-gray-700 line-clamp-2 dark:text-gray-300">{m.subject}</p>
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    {getStatusBadge(m.status)}
                  </div>
                </div>
              </div>
            </button>
          ))
        ) : (
          <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl shadow-sm border-2 border-dashed border-gray-200 dark:bg-gray-900 dark:border-gray-800">
            <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4 dark:bg-gray-950">
              <Mail className="w-10 h-10 text-gray-300 dark:text-gray-500" />
            </div>
            <h3 className="text-xl font-black text-gray-900 uppercase dark:text-gray-100">Nenhuma mensagem encontrada</h3>
            <p className="text-gray-500 text-sm dark:text-gray-400">Tente ajustar seus filtros ou busca.</p>
          </div>
        )}
      </div>

      {selectedMessage && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full mx-4 p-6 space-y-4 dark:bg-gray-900">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-black text-gray-900 mb-1 dark:text-gray-100">{selectedMessage.name}</h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {selectedMessage.created_at ? new Date(selectedMessage.created_at).toLocaleString('pt-BR') : ''}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  setSelectedMessage(null);
                  setDeleteConfirmation(false);
                }}
                className="rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <XCircle className="w-5 h-5 text-gray-400 dark:text-gray-500" />
              </Button>
            </div>

            <div className="grid gap-3">
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                <Mail className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                <span>{selectedMessage.email}</span>
              </div>
              {selectedMessage.phone && (
                <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                  <Phone className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                  <span>{selectedMessage.phone}</span>
                </div>
              )}
              <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100 dark:bg-gray-950 dark:border-gray-800">
                <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1 dark:text-gray-500">Assunto</p>
                <p className="text-sm text-gray-800 whitespace-pre-line dark:text-gray-100">{selectedMessage.subject}</p>
              </div>
              <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100 dark:bg-gray-950 dark:border-gray-800">
                <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1 dark:text-gray-500">Mensagem</p>
                <p className="text-sm text-gray-800 whitespace-pre-line dark:text-gray-100">{selectedMessage.message}</p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                <Clock className="w-4 h-4" />
                <span>Status atual: {selectedMessage.status}</span>
              </div>
              {deleteConfirmation ? (
                <div className="flex gap-2 items-center bg-red-50 px-3 py-1 rounded-xl border border-red-100 animate-in fade-in zoom-in duration-200 dark:bg-red-900/20 dark:border-red-800">
                  <span className="text-xs font-bold text-red-700 mr-2 dark:text-red-200">Tem certeza?</span>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={handleDelete}
                    disabled={deleting}
                    className="bg-red-600 hover:bg-red-700 text-white text-xs font-black h-8 rounded-lg"
                  >
                    {deleting ? 'EXCLUINDO...' : 'SIM, EXCLUIR'}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setDeleteConfirmation(false)}
                    disabled={deleting}
                    className="text-gray-500 hover:text-gray-700 hover:bg-red-100 text-xs font-black h-8 rounded-lg dark:text-gray-300 dark:hover:bg-red-900/30"
                  >
                    CANCELAR
                  </Button>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleUpdateStatus('NEW')}
                    disabled={updating || deleting}
                    className="border-orange-200 text-orange-600 hover:bg-orange-50 text-xs font-black h-9 rounded-xl dark:border-orange-800 dark:text-orange-300 dark:hover:bg-orange-900/20"
                  >
                    MARCAR COMO NOVA
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleUpdateStatus('OPEN')}
                    disabled={updating || deleting}
                    className="border-blue-200 text-blue-600 hover:bg-blue-50 text-xs font-black h-9 rounded-xl dark:border-blue-800 dark:text-blue-300 dark:hover:bg-blue-900/20"
                  >
                    EM ATENDIMENTO
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleUpdateStatus('CLOSED')}
                    disabled={updating || deleting}
                    className="border-green-200 text-green-600 hover:bg-green-50 text-xs font-black h-9 rounded-xl dark:border-green-800 dark:text-green-300 dark:hover:bg-green-900/20"
                  >
                    FECHAR
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setDeleteConfirmation(true)}
                    disabled={updating || deleting}
                    className="border-red-200 text-red-600 hover:bg-red-50 text-xs font-black h-9 rounded-xl dark:border-red-800 dark:text-red-300 dark:hover:bg-red-900/20"
                  >
                    EXCLUIR
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ContactMessages;
