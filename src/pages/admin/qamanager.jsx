﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  MessageSquare,
  Search,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle
} from 'lucide-react';
import { useToast } from "@/components/ui/use-toast";
import { matchesSearchText } from '@/lib/searchText';
import { Button } from "@/components/ui/button";

const QAManager = () => {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedQuestion, setSelectedQuestion] = useState(null);
  const [answerText, setAnswerText] = useState('');
  const [savingAnswer, setSavingAnswer] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState(false);
  const [moderating, setModerating] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchQuestions();
  }, []);

  const fetchQuestions = async (status) => {
    try {
      setLoading(true);
      const params = {};
      if (status && status !== 'ALL') {
        params.status = status;
      }
      const token = sessionStorage.getItem('Artesão ConectadoAdminToken');
      const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
      
      const response = await axios.get('/api/admin/qa/questions', { params, ...config });
      if (response.data.success) {
        setQuestions(response.data.questions || []);
      }
    } catch (error) {
      console.error('Erro ao buscar perguntas:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar as perguntas.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    return questions.filter(q => {
      const matchesSearch =
        matchesSearchText(q.product_name, searchTerm) ||
        matchesSearchText(q.question, searchTerm) ||
        matchesSearchText(q.first_name, searchTerm) ||
        matchesSearchText(q.last_name, searchTerm);

      const matchesStatus =
        statusFilter === 'ALL' || q.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  };

  const filteredQuestions = applyFilters();

  const openDetails = (q) => {
    setSelectedQuestion(q);
    setAnswerText(q.answer || '');
    setDeleteConfirmation(false);
  };

  const handleSaveAnswer = async () => {
    if (!selectedQuestion) return;
    const text = answerText.trim();
    if (text.length < 5) {
      toast({
        title: "Resposta muito curta",
        description: "A resposta deve ter pelo menos 5 caracteres.",
        variant: "destructive"
      });
      return;
    }
    try {
      setSavingAnswer(true);
      const token = sessionStorage.getItem('Artesão ConectadoAdminToken');
      const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};

      const response = await axios.post(`/api/admin/qa/questions/${selectedQuestion.id}/answer`, {
        answer: text
      }, config);
      if (response.data.success) {
        toast({
          title: "Resposta salva",
          description: "A resposta foi salva e a pergunta marcada como publicada.",
          variant: "success"
        });
        fetchQuestions(statusFilter);
        setSelectedQuestion(null);
      }
    } catch (error) {
      console.error('Erro ao salvar resposta:', error);
      if (error.response) {
        console.error('Detalhes do erro:', error.response.data);
        console.error('Status:', error.response.status);
        
        if (error.response.status === 401 || error.response.status === 403) {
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
      }
      toast({
        title: "Erro",
        description: error.response?.data?.message || "Não foi possível salvar a resposta.",
        variant: "destructive"
      });
    } finally {
      setSavingAnswer(false);
    }
  };

  const handleModerate = async (question, newStatus) => {
    try {
      setModerating(true);
      const token = sessionStorage.getItem('Artesão ConectadoAdminToken');
      const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};

      const response = await axios.post(`/api/admin/qa/questions/${question.id}/moderate`, {
        status: newStatus
      }, config);

      if (response.data.success) {
        toast({
          title: "Status atualizado",
          description: `A pergunta foi marcada como ${newStatus}.`,
          variant: "success"
        });
        fetchQuestions(statusFilter);
        setSelectedQuestion(null);
      }
    } catch (error) {
      console.error('Erro ao moderar pergunta:', error);
      toast({
        title: "Erro",
        description: "Não foi possível atualizar o status.",
        variant: "destructive"
      });
    } finally {
      setModerating(false);
    }
  };

  const confirmDelete = async (question) => {
    try {
      setDeleting(true);
      const token = sessionStorage.getItem('Artesão ConectadoAdminToken');
      const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};

      const response = await axios.delete(`/api/admin/qa/questions/${question.id}`, config);

      if (response.data.success) {
        toast({
          title: "Pergunta excluída",
          description: "A pergunta foi removida permanentemente.",
          variant: "success"
        });
        fetchQuestions(statusFilter);
        setSelectedQuestion(null);
        setDeleteConfirmation(false);
      }
    } catch (error) {
      console.error('Erro ao excluir pergunta:', error);
      toast({
        title: "Erro",
        description: "Não foi possível excluir a pergunta.",
        variant: "destructive"
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm dark:bg-gray-900">
        <div>
          <h1 className="text-2xl font-black text-gray-900 uppercase tracking-tight dark:text-gray-100">Perguntas de Produtos</h1>
          <p className="text-sm text-gray-500 font-medium dark:text-gray-400">Gerencie perguntas e respostas dos clientes</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 dark:text-gray-500" />
            <input
              type="text"
              placeholder="Buscar produto, cliente ou pergunta..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 bg-gray-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-theme-primary w-full sm:w-64 outline-none dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500"
            />
          </div>

          <div className="flex bg-gray-50 p-1 rounded-xl dark:bg-gray-950 overflow-x-auto custom-scrollbar">
            {['ALL', 'PENDING', 'PUBLISHED', 'REJECTED'].map((status) => (
              <button
                key={status}
                onClick={() => {
                  setStatusFilter(status);
                  fetchQuestions(status);
                }}
                className={`px-4 py-1.5 text-xs font-black rounded-lg transition-all whitespace-nowrap ${
                  statusFilter === status
                    ? 'bg-theme-primary text-theme-primary-foreground shadow-sm'
                    : 'text-theme-primary hover:bg-theme-primary hover:text-theme-primary-foreground'
                }`}
              >
                {status === 'ALL' ? 'TUDO' :
                 status === 'PENDING' ? 'PENDENTES' :
                 status === 'PUBLISHED' ? 'PUBLICADAS' : 'REJEITADAS'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-6">
        {loading ? (
          <div className="flex items-center justify-center py-20 bg-white rounded-2xl shadow-sm dark:bg-gray-900">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-theme-primary"></div>
          </div>
        ) : filteredQuestions.length > 0 ? (
          filteredQuestions.map((q) => (
            <button
              key={q.id}
              onClick={() => openDetails(q)}
              className="text-left bg-white rounded-2xl shadow-sm overflow-hidden border border-transparent hover:border-theme-primary/20 transition-all p-6 dark:bg-gray-900 dark:border-gray-800 dark:hover:border-theme-primary/40"
            >
              <div className="flex flex-col lg:flex-row gap-4">
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <MessageSquare className="w-4 h-4 text-theme-primary" />
                      <p className="text-sm font-bold text-gray-900 line-clamp-1 dark:text-gray-100">
                        {q.product_name || 'Produto'}
                      </p>
                    </div>
                    <span className="text-xs text-gray-400 font-medium dark:text-gray-500">
                      {q.created_at ? new Date(q.created_at).toLocaleString('pt-BR') : ''}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700 line-clamp-2 dark:text-gray-300">{q.question}</p>
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <span className="font-medium text-gray-500 dark:text-gray-400">
                      Cliente: {q.first_name || ''} {q.last_name || ''}
                    </span>
                    {q.status === 'PENDING' && (
                      <span className="flex items-center gap-1 text-[10px] font-black text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full uppercase tracking-widest border border-orange-100 dark:bg-orange-900/20 dark:border-orange-800 dark:text-orange-300">
                        <Clock size={10} />
                        Aguardando
                      </span>
                    )}
                    {q.status === 'PUBLISHED' && (
                      <span className="flex items-center gap-1 text-[10px] font-black text-green-600 bg-green-50 px-2 py-0.5 rounded-full uppercase tracking-widest border border-green-100 dark:bg-green-900/20 dark:border-green-800 dark:text-green-300">
                        <CheckCircle size={10} />
                        Publicada
                      </span>
                    )}
                    {q.status === 'REJECTED' && (
                      <span className="flex items-center gap-1 text-[10px] font-black text-red-600 bg-red-50 px-2 py-0.5 rounded-full uppercase tracking-widest border border-red-100 dark:bg-red-900/20 dark:border-red-800 dark:text-red-300">
                        <XCircle size={10} />
                        Rejeitada
                      </span>
                    )}
                    {q.answer && (
                      <span className="flex items-center gap-1 text-[10px] font-black text-theme-primary bg-theme-primary/10 px-2 py-0.5 rounded-full uppercase tracking-widest border border-theme-primary/20 dark:bg-theme-primary/20 dark:border-theme-primary/30 dark:text-theme-primary">
                        <CheckCircle size={10} />
                        Respondida
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </button>
          ))
        ) : (
          <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl shadow-sm border-2 border-dashed border-gray-200 dark:bg-gray-900 dark:border-gray-800">
            <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4 dark:bg-gray-950">
              <MessageSquare className="w-10 h-10 text-gray-300 dark:text-gray-500" />
            </div>
            <h3 className="text-xl font-black text-gray-900 uppercase dark:text-gray-100">Nenhuma pergunta encontrada</h3>
            <p className="text-gray-500 text-sm dark:text-gray-400">Tente ajustar seus filtros ou busca.</p>
          </div>
        )}
      </div>

      {selectedQuestion && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full mx-4 p-6 space-y-4 dark:bg-gray-900">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-black text-gray-900 mb-1 dark:text-gray-100">
                  {selectedQuestion.product_name || 'Produto'}
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Pergunta de {selectedQuestion.first_name || ''} {selectedQuestion.last_name || ''}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  setSelectedQuestion(null);
                  setAnswerText('');
                  setDeleteConfirmation(false);
                }}
                className="rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <XCircle className="w-5 h-5 text-gray-400 dark:text-gray-500" />
              </Button>
            </div>

            <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100 dark:bg-gray-950 dark:border-gray-800">
              <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1 dark:text-gray-500">Pergunta</p>
              <p className="text-sm text-gray-800 whitespace-pre-line dark:text-gray-100">{selectedQuestion.question}</p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-black text-gray-500 uppercase tracking-widest dark:text-gray-400">Resposta da loja</p>
                {selectedQuestion.answer && (
                  <span className="text-[10px] text-gray-400 dark:text-gray-500">
                    Última resposta em {selectedQuestion.answer_created_at ? new Date(selectedQuestion.answer_created_at).toLocaleString('pt-BR') : ''}
                  </span>
                )}
              </div>
              <textarea
                rows={4}
                value={answerText}
                spellCheck="false"
                onChange={(e) => setAnswerText(e.target.value)}
                className="w-full border-2 border-gray-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-theme-primary resize-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                placeholder="Escreva aqui a resposta oficial da loja para esta pergunta..."
              />
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                  <AlertCircle className="w-3 h-3" />
                  <span>Evite dados sensíveis (telefone, e-mail, links externos).</span>
                </div>
                <Button
                  onClick={handleSaveAnswer}
                  disabled={savingAnswer}
                  className="h-9 px-4 bg-theme-primary hover:bg-theme-primary/90 text-white text-xs font-black rounded-xl disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {savingAnswer ? 'Salvando...' : 'Salvar resposta e publicar'}
                </Button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                <Clock className="w-4 h-4" />
                <span>Status atual: {selectedQuestion.status}</span>
              </div>
              {deleteConfirmation ? (
                <div className="flex gap-2 items-center bg-red-50 px-3 py-1 rounded-xl border border-red-100 animate-in fade-in zoom-in duration-200 dark:bg-red-900/20 dark:border-red-800">
                  <span className="text-xs font-bold text-red-700 mr-2 dark:text-red-200">Tem certeza?</span>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => confirmDelete(selectedQuestion)}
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
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setDeleteConfirmation(true)}
                    disabled={deleting || moderating}
                    className="border-red-200 text-red-600 hover:bg-red-50 text-xs font-black h-9 rounded-xl dark:border-red-800 dark:text-red-300 dark:hover:bg-red-900/20"
                  >
                    EXCLUIR
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleModerate(selectedQuestion, 'REJECTED')}
                    disabled={moderating || deleting}
                    className="border-orange-200 text-orange-600 hover:bg-orange-50 text-xs font-black h-9 rounded-xl dark:border-orange-800 dark:text-orange-300 dark:hover:bg-orange-900/20"
                  >
                    REJEITAR
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleModerate(selectedQuestion, 'PENDING')}
                    disabled={moderating || deleting}
                    className="border-gray-200 text-gray-700 hover:bg-gray-50 text-xs font-black h-9 rounded-xl dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                  >
                    VOLTAR PARA PENDENTE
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

export default QAManager;

