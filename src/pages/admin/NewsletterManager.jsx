import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Mail, Users, Send, CheckCircle, AlertCircle, Loader2, Edit2, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import HorizontalDragScrollArea from '@/components/ui/horizontal-drag-scroll-area';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/components/ui/use-toast';
import { useData } from '@/context/DataContext';

const NewsletterManager = () => {
  const { settings } = useData();
  const [activeTab, setActiveTab] = useState('campaign'); // 'campaign', 'subscribers', 'history'
  const [subscribers, setSubscribers] = useState([]);
  const [selectedSubscribers, setSelectedSubscribers] = useState([]); // IDs dos selecionados
  const [searchTerm, setSearchTerm] = useState('');
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const { toast } = useToast();

  const [campaign, setCampaign] = useState({
    id: null,
    subject: '',
    content: ''
  });

  useEffect(() => {
    fetchSubscribers();
    fetchCampaigns();
  }, []);

  const fetchCampaigns = async () => {
    try {
      const response = await axios.get('/api/newsletter/campaigns');
      if (response.data.success) {
        setCampaigns(response.data.campaigns);
      }
    } catch (error) {
      console.error("Erro ao buscar campanhas:", error);
    }
  };

  const fetchSubscribers = async () => {
    setLoading(true);
    try {
      const response = await axios.get('/api/newsletter/subscribers');
      if (response.data.success) {
        setSubscribers(response.data.subscribers);
        // Inicialmente seleciona todos os assinantes
        setSelectedSubscribers(response.data.subscribers.map(s => s.id));
      }
    } catch (error) {
      console.error("Erro ao buscar assinantes:", error);
      toast({
        variant: "destructive",
        title: "Erro",
        description: "Não foi possível carregar a lista de assinantes."
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleSubscriber = (id) => {
    setSelectedSubscribers(prev => 
      prev.includes(id) 
        ? prev.filter(subId => subId !== id)
        : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedSubscribers.length === subscribers.length) {
      setSelectedSubscribers([]);
    } else {
      setSelectedSubscribers(subscribers.map(s => s.id));
    }
  };

  const filteredSubscribers = subscribers.filter(sub => 
    (sub.first_name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) || 
    (sub.email?.toLowerCase() || '').includes(searchTerm.toLowerCase())
  );

  const handleSendCampaign = async (e) => {
    e.preventDefault();
    if (!campaign.subject.trim() || !campaign.content.trim()) {
      toast({
        variant: "destructive",
        title: "Campos obrigatórios",
        description: "Preencha o assunto e o conteúdo do e-mail."
      });
      return;
    }

    if (selectedSubscribers.length === 0) {
      toast({
        variant: "destructive",
        title: "Sem destinatários",
        description: "Selecione pelo menos um assinante para enviar a campanha."
      });
      return;
    }

    if (!confirm(`Deseja enviar esta campanha para ${selectedSubscribers.length} assinantes selecionados?`)) {
      return;
    }

    setSending(true);
    try {
      const response = await axios.post('/api/newsletter/send', {
        ...campaign,
        recipientIds: selectedSubscribers
      });
      if (response.data.success) {
        toast({
          title: "Sucesso! 🚀",
          description: response.data.message,
          variant: "primary"
        });
        setCampaign({ id: null, subject: '', content: '' });
      }
    } catch (error) {
      console.error("Erro ao enviar campanha:", error);
      toast({
        variant: "destructive",
        title: "Erro no envio",
        description: error.response?.data?.message || "Ocorreu um erro ao enviar a campanha."
      });
    } finally {
      setSending(false);
    }
  };

  const handleSaveDraft = async (e) => {
    e.preventDefault();
    if (!campaign.subject.trim() || !campaign.content.trim()) {
      toast({
        variant: "destructive",
        title: "Campos obrigatórios",
        description: "Preencha o assunto e o conteúdo para salvar o rascunho."
      });
      return;
    }

    try {
      const response = await axios.post('/api/newsletter/save', campaign);
      if (response.data.success) {
        toast({
          title: "Rascunho salvo!",
          description: response.data.message,
          variant: "default"
        });
        setCampaign({ id: null, subject: '', content: '' });
        fetchCampaigns(); // Atualiza a lista
      }
    } catch (error) {
      console.error("Erro ao salvar rascunho:", error);
      toast({
        variant: "destructive",
        title: "Erro ao salvar",
        description: "Não foi possível salvar o rascunho."
      });
    }
  };

  const handleEditCampaign = (camp) => {
    setCampaign({
      id: camp.id,
      subject: camp.subject,
      content: camp.content
    });
    setActiveTab('campaign');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    toast({
      title: "Modo de edição",
      description: "Você está editando o rascunho da campanha.",
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Newsletter</h2>
          <p className="text-gray-500 dark:text-gray-400">Gerencie suas campanhas de e-mail e assinantes.</p>
        </div>
        <div className="flex items-center gap-4 bg-white p-2 rounded-lg shadow-sm border border-gray-100 dark:bg-gray-900 dark:border-gray-800">
          <div className="flex items-center gap-2 px-3">
            <Users className="w-5 h-5 text-theme-primary" />
            <div className="flex flex-col">
              <span className="text-xs text-gray-500 uppercase font-bold dark:text-gray-400">Assinantes</span>
              <span className="text-xl font-black text-gray-900 leading-none dark:text-gray-100">{subscribers.length}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex space-x-1 bg-gray-100 p-1 rounded-xl w-full sm:w-fit overflow-x-auto custom-scrollbar dark:bg-gray-900">
        <button
          onClick={() => setActiveTab('campaign')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
            activeTab === 'campaign' 
              ? 'bg-theme-primary text-theme-primary-foreground shadow-sm dark:bg-theme-primary dark:text-theme-primary-foreground' 
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200 dark:text-gray-300 dark:hover:text-gray-100 dark:hover:bg-gray-800'
          }`}
        >
          Nova Campanha
        </button>
        <button
          onClick={() => setActiveTab('subscribers')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
            activeTab === 'subscribers' 
              ? 'bg-white text-theme-primary shadow-sm dark:bg-gray-800 dark:text-theme-primary' 
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200 dark:text-gray-300 dark:hover:text-gray-100 dark:hover:bg-gray-800'
          }`}
        >
          Ver Assinantes
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
            activeTab === 'history' 
              ? 'bg-white text-theme-primary shadow-sm dark:bg-gray-800 dark:text-theme-primary' 
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200 dark:text-gray-300 dark:hover:text-gray-100 dark:hover:bg-gray-800'
          }`}
        >
          Campanhas
        </button>
      </div>

      {activeTab === 'campaign' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden dark:bg-gray-900 dark:border-gray-800">
          <div className="p-6 border-b border-gray-100 bg-gray-50/50 dark:border-gray-800 dark:bg-gray-950">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2 dark:text-gray-100">
              <Mail className="w-5 h-5 text-theme-primary" />
              Compor E-mail
            </h3>
            <p className="text-sm text-gray-500 mt-1 dark:text-gray-400">
              O e-mail será enviado com o template padrão da Artesão Conectado.
            </p>
          </div>
          
          <form onSubmit={handleSendCampaign} className="p-6 space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Assunto do E-mail</label>
              <Input
                placeholder="Ex: Promoção Imperdível de Fraldas! 👶"
                value={campaign.subject}
                onChange={(e) => setCampaign({ ...campaign, subject: e.target.value })}
                className="text-lg font-medium dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Conteúdo (HTML suportado)</label>
              <div className="relative">
                <Textarea
                  placeholder="Escreva sua mensagem aqui... Você pode usar tags HTML básicas como <b>negrito</b>, <br>quebra de linha, etc."
                  value={campaign.content}
                  onChange={(e) => setCampaign({ ...campaign, content: e.target.value })}
                  className="min-h-[300px] font-mono text-sm leading-relaxed p-4 dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                />
                <div className="absolute bottom-4 right-4 text-xs text-gray-400 pointer-events-none dark:text-gray-500">
                  HTML Habilitado
                </div>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Dica: O cabeçalho (Logo) e o rodapé da {settings?.siteName || 'Artesão Conectado'} serão adicionados automaticamente.
              </p>
            </div>

            <div className="flex items-center justify-end pt-4 border-t border-gray-100 gap-3 dark:border-gray-800">
              <Button 
                type="button" 
                variant="outline"
                onClick={handleSaveDraft}
                disabled={sending}
                className="py-6 px-6 text-lg rounded-xl transition-all flex items-center gap-2 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
              >
                Salvar Rascunho
              </Button>

              <Button 
                type="submit" 
                disabled={sending || subscribers.length === 0}
                className="bg-theme-primary hover:bg-theme-primary-dark text-white font-bold py-6 px-8 text-lg rounded-xl shadow-lg shadow-theme-primary/30 transition-all flex items-center gap-3 disabled:opacity-50 disabled:shadow-none"
              >
                {sending ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Enviando...
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    Enviar Campanha
                  </>
                )}
              </Button>
            </div>
          </form>
        </div>
      )}

      {activeTab === 'subscribers' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden dark:bg-gray-900 dark:border-gray-800">
          <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex flex-col md:flex-row md:items-center justify-between gap-4 dark:border-gray-800 dark:bg-gray-950">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-theme-primary" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Gerenciar Assinantes</h3>
            </div>
            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 dark:text-gray-500" />
              <Input 
                placeholder="Buscar por nome ou e-mail..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
              />
            </div>
          </div>
          <HorizontalDragScrollArea>
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100 dark:bg-gray-950 dark:border-gray-800">
                <tr>
                  <th className="py-4 px-6 w-12 text-center">
                    <Checkbox 
                      checked={subscribers.length > 0 && selectedSubscribers.length === subscribers.length}
                      onCheckedChange={toggleSelectAll}
                    />
                  </th>
                  <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider dark:text-gray-400">Nome</th>
                  <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider dark:text-gray-400">E-mail</th>
                  <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider dark:text-gray-400">Data de Inscrição</th>
                  <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider dark:text-gray-400">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {loading ? (
                  <tr>
                    <td colSpan="5" className="py-8 text-center text-gray-500 dark:text-gray-400">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                      Carregando assinantes...
                    </td>
                  </tr>
                ) : filteredSubscribers.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="py-8 text-center text-gray-500 dark:text-gray-400">
                      {searchTerm ? 'Nenhum assinante encontrado para a busca.' : 'Nenhum assinante cadastrado.'}
                    </td>
                  </tr>
                ) : (
                  filteredSubscribers.map((sub) => (
                    <tr key={sub.id} className={`transition-colors ${selectedSubscribers.includes(sub.id) ? 'bg-theme-primary/10 hover:bg-theme-primary/20 dark:bg-theme-primary/20 dark:hover:bg-theme-primary/30' : 'hover:bg-gray-50 dark:hover:bg-gray-800'}`}>
                      <td className="py-4 px-6 text-center">
                        <Checkbox 
                          checked={selectedSubscribers.includes(sub.id)}
                          onCheckedChange={() => toggleSubscriber(sub.id)}
                        />
                      </td>
                      <td className="py-4 px-6 text-sm font-medium text-gray-900 dark:text-gray-100">
                        {sub.first_name} {sub.last_name}
                      </td>
                      <td className="py-4 px-6 text-sm text-gray-600 dark:text-gray-300">
                        {sub.email}
                      </td>
                      <td className="py-4 px-6 text-sm text-gray-500 dark:text-gray-400">
                        {new Date(sub.created_at).toLocaleDateString('pt-BR')}
                      </td>
                      <td className="py-4 px-6">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-300">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Ativo
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </HorizontalDragScrollArea>
          <div className="p-4 border-t border-gray-100 bg-gray-50 text-xs text-gray-500 flex justify-between items-center dark:border-gray-800 dark:bg-gray-950 dark:text-gray-400">
            <span>{selectedSubscribers.length} assinantes selecionados de {subscribers.length} totais.</span>
            {selectedSubscribers.length < subscribers.length && (
              <Button variant="ghost" size="sm" onClick={toggleSelectAll} className="text-theme-primary h-auto p-0 hover:bg-transparent dark:text-theme-primary-light">
                Selecionar Todos
              </Button>
            )}
          </div>
        </div>
      )}
      {activeTab === 'history' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden dark:bg-gray-900 dark:border-gray-800">
          <HorizontalDragScrollArea>
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100 dark:bg-gray-950 dark:border-gray-800">
                  <tr>
                    <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider dark:text-gray-400">Assunto</th>
                    <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider dark:text-gray-400">Enviado em</th>
                    <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider dark:text-gray-400">Destinatários</th>
                    <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider dark:text-gray-400">Status</th>
                    <th className="text-right py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider dark:text-gray-400">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {campaigns.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="py-8 text-center text-gray-500 dark:text-gray-400">
                        Nenhuma campanha enviada ou salva ainda.
                      </td>
                    </tr>
                  ) : (
                    campaigns.map((camp) => (
                      <tr key={camp.id} className="hover:bg-gray-50 transition-colors dark:hover:bg-gray-800">
                        <td className="py-4 px-6 text-sm font-medium text-gray-900 dark:text-gray-100">
                          {camp.subject}
                        </td>
                        <td className="py-4 px-6 text-sm text-gray-600 dark:text-gray-300">
                          {camp.sent_at 
                            ? new Date(camp.sent_at).toLocaleString('pt-BR')
                            : <span className="text-gray-400 italic dark:text-gray-500">Não enviado</span>
                          }
                        </td>
                        <td className="py-4 px-6 text-sm text-gray-600 dark:text-gray-300">
                          {camp.status === 'draft' ? '-' : `${camp.total_recipients} assinantes`}
                        </td>
                        <td className="py-4 px-6">
                          {camp.status === 'draft' ? (
                             <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 w-fit dark:bg-gray-800 dark:text-gray-200">
                               Rascunho
                             </span>
                          ) : (
                            <div className="flex flex-col gap-1">
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 w-fit dark:bg-green-900/20 dark:text-green-300">
                                <CheckCircle className="w-3 h-3 mr-1" />
                                {camp.success_count} Sucessos
                              </span>
                              {camp.failed_count > 0 && (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 w-fit dark:bg-red-900/20 dark:text-red-300">
                                  <AlertCircle className="w-3 h-3 mr-1" />
                                  {camp.failed_count} Falhas
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="py-4 px-6 text-right">
                          {camp.status === 'draft' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditCampaign(camp)}
                              className="text-theme-primary hover:text-theme-primary-dark hover:bg-theme-primary/10 dark:text-theme-primary-light dark:hover:bg-theme-primary/20"
                            >
                              <Edit2 className="w-4 h-4 mr-2" />
                              Editar
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
            </table>
          </HorizontalDragScrollArea>
        </div>
      )}
    </div>
  );
};

export default NewsletterManager;
