import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Search, RefreshCw, AlertTriangle, CheckCircle2, FileText, ShieldAlert, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import HorizontalDragScrollArea from '@/components/ui/horizontal-drag-scroll-area';
import { useToast } from '@/components/ui/use-toast';

const ACTION_I18N = {
  LOGIN_FAILED: {
    label: 'Falha no login',
    description: 'Alguém tentou entrar e errou as credenciais.'
  },
  LOGIN_FAILED_THRESHOLD: {
    label: 'Muitas falhas de login',
    description: 'Houve várias tentativas de login inválidas em pouco tempo.'
  },
  LOGIN_SUCCESS: {
    label: 'Login realizado',
    description: 'Um usuário entrou com sucesso.'
  },
  ADMIN_LOGIN_FAILED: {
    label: 'Falha no login admin',
    description: 'Tentativa de acesso ao painel com dados inválidos.'
  },
  ADMIN_LOGIN_FAILED_THRESHOLD: {
    label: 'Muitas falhas no login admin',
    description: 'Várias tentativas inválidas no painel admin em sequência.'
  },
  ADMIN_LOGIN_SUCCESS: {
    label: 'Login admin realizado',
    description: 'Um administrador entrou com sucesso no painel.'
  },
  ADMIN_LOGIN_SUCCESS_2FA: {
    label: 'Login admin com 2FA',
    description: 'Administrador entrou usando verificação em duas etapas.'
  },
  ADMIN_LOGIN_UNUSUAL_HOUR: {
    label: 'Login admin em horário incomum',
    description: 'Login admin detectado fora do horário padrão esperado.'
  },
  ADMIN_LOGIN_2FA_REQUIRED: {
    label: '2FA exigido no admin',
    description: 'Foi solicitado código de verificação para concluir o login admin.'
  },
  ADMIN_LOGIN_2FA_FAILED: {
    label: 'Falha no 2FA admin',
    description: 'Código de verificação do admin informado de forma incorreta.'
  },
  PASSWORD_CHANGED: {
    label: 'Senha alterada',
    description: 'A senha de uma conta foi alterada.'
  },
  PASSWORD_RESET: {
    label: 'Redefinição de senha',
    description: 'Foi solicitada ou concluída uma redefinição de senha.'
  },
  PROFILE_UPDATED: {
    label: 'Perfil atualizado',
    description: 'Dados de perfil do usuário foram atualizados.'
  },
  ORDER_CREATED: {
    label: 'Pedido criado',
    description: 'Um novo pedido foi registrado no sistema.'
  },
  ORDER_PAYMENT_STATUS: {
    label: 'Status de pagamento atualizado',
    description: 'O status do pagamento de um pedido mudou.'
  },
  ORDER_CANCELED: {
    label: 'Pedido cancelado',
    description: 'Um pedido foi cancelado.'
  },
  ADMIN_CREATED: {
    label: 'Administrador criado',
    description: 'Uma nova conta de administrador foi criada.'
  },
  ADMIN_UPDATED: {
    label: 'Administrador atualizado',
    description: 'Dados de um administrador foram alterados.'
  },
  ADMIN_PASSWORD_UPDATED: {
    label: 'Senha de admin atualizada',
    description: 'A senha de um administrador foi alterada.'
  },
  ADMIN_DELETED: {
    label: 'Administrador removido',
    description: 'Uma conta de administrador foi excluída.'
  },
  ADMIN_PERMISSION_CHANGE: {
    label: 'Permissões de admin alteradas',
    description: 'Perfil/permissões de administrador foram modificados.'
  },
  AUTH_RATE_LIMIT: {
    label: 'Limite de tentativas de autenticação',
    description: 'Muitas tentativas de autenticação em pouco tempo.'
  },
  RATE_LIMIT_EXCEEDED: {
    label: 'Limite de requisições excedido',
    description: 'Um IP fez requisições demais e foi temporariamente limitado.'
  },
  HEALTHCHECK_FAILED: {
    label: 'Falha no health check',
    description: 'Uma checagem interna de saúde do sistema falhou.'
  },
  UNHANDLED_API_ERROR: {
    label: 'Erro interno da API',
    description: 'A API registrou um erro inesperado durante uma requisição.'
  },
  ANTIFRAUD_CHECK: {
    label: 'Análise antifraude',
    description: 'O pedido passou por uma validação automática de risco.'
  }
};

const getActionLabel = (action) => ACTION_I18N[action]?.label || action;
const getActionDescription = (action) => ACTION_I18N[action]?.description || 'Evento interno registrado pelo sistema.';

const AuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [controlsVisible, setControlsVisible] = useState(false);
  const [titleClicks, setTitleClicks] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { toast } = useToast();
  const limit = 50;

  const fetchLogs = async ({ reset = false } = {}) => {
    const nextOffset = reset ? 0 : offset;
    if (reset) {
      setLoading(true);
    }
    try {
      const response = await axios.get('/api/admin/audit-logs', {
        params: {
          limit,
          offset: nextOffset,
          action: actionFilter || undefined
        }
      });
      if (response.data?.success) {
        const incoming = response.data.logs || [];
        setLogs(prev => (reset ? incoming : [...prev, ...incoming]));
        setHasMore(incoming.length === limit);
        setOffset(nextOffset + incoming.length);
      } else {
        setHasMore(false);
      }
    } catch (error) {
      console.error('Erro ao buscar auditoria:', error);
      toast({
        variant: 'destructive',
        title: 'Erro',
        description: 'Não foi possível carregar os logs.'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setOffset(0);
    fetchLogs({ reset: true });
  }, [actionFilter]);

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const filteredLogs = useMemo(() => {
    if (!normalizedSearch) return logs;
    return logs.filter(log => {
      const action = String(log.action || '').toLowerCase();
      const details = (() => {
        try {
          if (!log.details) return '';
          if (typeof log.details === 'string') return log.details.toLowerCase();
          return JSON.stringify(log.details).toLowerCase();
        } catch {
          return '';
        }
      })();
      return action.includes(normalizedSearch) || details.includes(normalizedSearch);
    });
  }, [logs, normalizedSearch]);

  const formatDetails = (details) => {
    if (!details) return '-';
    if (typeof details === 'string') return details;
    try {
      return JSON.stringify(details, null, 2);
    } catch {
      return String(details);
    }
  };

  const formatDate = (value) => {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleString('pt-BR');
  };

  const handleTitleClick = () => {
    const now = Date.now();
    setTitleClicks(prev => {
      const next = [...prev.filter(time => now - time <= 5000), now];
      if (next.length >= 10) {
        setControlsVisible(true);
        return [];
      }
      return next;
    });
  };

  const visibleIds = filteredLogs.map(log => log.id);
  const isAllVisibleSelected = visibleIds.length > 0 && visibleIds.every(id => selectedIds.includes(id));

  useEffect(() => {
    setSelectedIds(prev => prev.filter(id => logs.some(log => log.id === id)));
  }, [logs]);

  const toggleSelectAll = (checked) => {
    if (checked) {
      setSelectedIds(prev => Array.from(new Set([...prev, ...visibleIds])));
    } else {
      setSelectedIds(prev => prev.filter(id => !visibleIds.includes(id)));
    }
  };

  const toggleSelectOne = (id, checked) => {
    if (checked) {
      setSelectedIds(prev => (prev.includes(id) ? prev : [...prev, id]));
    } else {
      setSelectedIds(prev => prev.filter(item => item !== id));
    }
  };

  const openDeleteModalForIds = (ids) => {
    if (ids.length === 0) return;
    setSelectedIds(ids);
    setDeleteModalOpen(true);
  };

  const hideControls = () => {
    setControlsVisible(false);
    setSelectedIds([]);
    setDeleteModalOpen(false);
  };

  const confirmDelete = async () => {
    if (selectedIds.length === 0) return;
    setDeleting(true);
    try {
      if (selectedIds.length === 1) {
        await axios.delete(`/api/admin/audit-logs/${selectedIds[0]}`);
      } else {
        await axios.delete('/api/admin/audit-logs', { data: { ids: selectedIds } });
      }
      toast({
        title: 'Sucesso',
        description: 'Logs removidos.'
      });
      setDeleteModalOpen(false);
      setSelectedIds([]);
      setOffset(0);
      await fetchLogs({ reset: true });
    } catch (error) {
      console.error('Erro ao excluir auditoria:', error);
      toast({
        variant: 'destructive',
        title: 'Erro',
        description: 'Não foi possível excluir os logs.'
      });
    } finally {
      setDeleting(false);
    }
  };

  const getBadgeStyles = (action) => {
    const value = String(action || '');
    if (value.includes('FAILED') || value.includes('RATE_LIMIT')) {
      return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300';
    }
    if (value.includes('SUCCESS')) {
      return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300';
    }
    if (value.includes('PASSWORD') || value.includes('PROFILE')) {
      return 'bg-theme-primary/10 text-theme-primary dark:bg-theme-primary/30 dark:text-theme-primary';
    }
    return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';
  };

  const getBadgeIcon = (action) => {
    const value = String(action || '');
    if (value.includes('FAILED') || value.includes('RATE_LIMIT')) return ShieldAlert;
    if (value.includes('SUCCESS')) return CheckCircle2;
    if (value.includes('PASSWORD') || value.includes('PROFILE')) return FileText;
    return AlertTriangle;
  };

  const filterOptions = [
    '',
    'LOGIN_FAILED',
    'LOGIN_FAILED_THRESHOLD',
    'LOGIN_SUCCESS',
    'ADMIN_LOGIN_FAILED',
    'ADMIN_LOGIN_FAILED_THRESHOLD',
    'ADMIN_LOGIN_SUCCESS',
    'ADMIN_LOGIN_SUCCESS_2FA',
    'ADMIN_LOGIN_UNUSUAL_HOUR',
    'PASSWORD_CHANGED',
    'PASSWORD_RESET',
    'PROFILE_UPDATED',
    'ORDER_CREATED',
    'ORDER_PAYMENT_STATUS',
    'ORDER_CANCELED',
    'ADMIN_CREATED',
    'ADMIN_UPDATED',
    'ADMIN_PASSWORD_UPDATED',
    'ADMIN_DELETED',
    'ADMIN_PERMISSION_CHANGE',
    'AUTH_RATE_LIMIT',
    'RATE_LIMIT_EXCEEDED',
    'HEALTHCHECK_FAILED',
    'UNHANDLED_API_ERROR',
    'ANTIFRAUD_CHECK'
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2
            className="text-xl font-semibold text-gray-800 dark:text-gray-100 select-none"
            onClick={handleTitleClick}
          >
            Auditoria e Alertas
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Acompanhe eventos críticos e tentativas suspeitas.</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 dark:text-gray-500" />
            <Input
              placeholder="Buscar por ação ou detalhe..."
              className="pl-10"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>
          <select
            className="h-10 rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-700 shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary/40 focus-visible:ring-offset-2 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:ring-offset-gray-950"
            value={actionFilter}
            onChange={(event) => setActionFilter(event.target.value)}
          >
            {filterOptions.map((option) => (
              <option key={option || 'all'} value={option}>
                {option ? getActionLabel(option) : 'Todas as ações'}
              </option>
            ))}
          </select>
          <Button
            variant="secondary"
            className="gap-2 shrink-0"
            onClick={() => fetchLogs({ reset: true })}
            disabled={loading}
          >
            <RefreshCw className="h-4 w-4" />
            Atualizar
          </Button>
          {controlsVisible && (
            <Button
              variant="outline"
              onClick={hideControls}
              className="border-red-100 text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:text-red-200 dark:hover:bg-red-900/20 dark:border-red-900/40"
            >
              Ocultar
            </Button>
          )}
        </div>
      </div>

      {controlsVisible && (
        <div className="flex flex-col gap-3 rounded-xl border border-red-100 bg-red-50/60 p-4 text-sm text-red-700 shadow-sm dark:border-red-900/40 dark:bg-red-900/10 dark:text-red-200">
          <div className="flex flex-wrap items-center gap-3">
            <div className="text-xs font-semibold">
              {selectedIds.length > 0 ? `${selectedIds.length} selecionado(s)` : 'Nenhum log selecionado'}
            </div>
            <div className="ml-auto">
              <Button
                variant="outline"
                className="gap-2 border-red-100 text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:text-red-200 dark:hover:bg-red-900/20 dark:border-red-900/40"
                onClick={() => openDeleteModalForIds(selectedIds)}
                disabled={selectedIds.length === 0 || deleting}
              >
                <Trash2 className="h-4 w-4" />
                Excluir selecionados
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-100 overflow-hidden shadow-sm dark:bg-gray-900 dark:border-gray-800 w-full max-w-full">
        <HorizontalDragScrollArea className="custom-scrollbar w-full">
          <table className="w-full min-w-[800px] text-left text-sm">
          <thead className="bg-gray-50 border-b border-gray-100 dark:bg-gray-950 dark:border-gray-800">
            <tr>
              {controlsVisible && (
                <th className="p-4 font-medium text-gray-500 dark:text-gray-400">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                    checked={isAllVisibleSelected}
                    onChange={(event) => toggleSelectAll(event.target.checked)}
                  />
                </th>
              )}
              <th className="p-4 font-medium text-gray-500 dark:text-gray-400">Data</th>
              <th className="p-4 font-medium text-gray-500 dark:text-gray-400">Ação</th>
              <th className="p-4 font-medium text-gray-500 dark:text-gray-400">Admin</th>
              <th className="p-4 font-medium text-gray-500 dark:text-gray-400">Detalhes</th>
              {controlsVisible && (
                <th className="p-4 font-medium text-gray-500 dark:text-gray-400 text-right">Ações</th>
              )}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={controlsVisible ? 6 : 4} className="p-8 text-center text-gray-500 dark:text-gray-400">Carregando...</td>
              </tr>
            ) : filteredLogs.length === 0 ? (
              <tr>
                <td colSpan={controlsVisible ? 6 : 4} className="p-8 text-center text-gray-500 dark:text-gray-400">Nenhum log encontrado.</td>
              </tr>
            ) : (
              filteredLogs.map((log) => {
                const BadgeIcon = getBadgeIcon(log.action);
                return (
                  <tr key={log.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors dark:border-gray-800 dark:hover:bg-gray-900/60">
                    {controlsVisible && (
                      <td className="p-4">
                        <input
                          type="checkbox"
                          className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                          checked={selectedIds.includes(log.id)}
                          onChange={(event) => toggleSelectOne(log.id, event.target.checked)}
                        />
                      </td>
                    )}
                    <td className="p-4 text-gray-600 dark:text-gray-300">{formatDate(log.created_at)}</td>
                    <td className="p-4">
                      <span
                        className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ${getBadgeStyles(log.action)}`}
                        title={getActionDescription(log.action)}
                      >
                        <BadgeIcon className="h-3.5 w-3.5" />
                        {getActionLabel(log.action)}
                      </span>
                    </td>
                    <td className="p-4 text-gray-600 dark:text-gray-300">{log.admin_id ?? 'Sistema'}</td>
                    <td className="p-4 text-gray-600 dark:text-gray-300">
                      <pre className="max-h-32 overflow-auto whitespace-pre-wrap rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600 dark:bg-gray-950 dark:text-gray-300">
                        {formatDetails(log.details)}
                      </pre>
                    </td>
                    {controlsVisible && (
                      <td className="p-4 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openDeleteModalForIds([log.id])}
                          disabled={deleting}
                        >
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </Button>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        </HorizontalDragScrollArea>
      </div>

      {hasMore && !loading && (
        <div className="flex justify-center">
          <Button variant="secondary" onClick={() => fetchLogs()} className="gap-2">
            Carregar mais
          </Button>
        </div>
      )}

      {deleteModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden dark:bg-gray-900">
            <div className="p-6 text-center">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4 dark:bg-red-900/30">
                <Trash2 className="w-6 h-6 text-red-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2 dark:text-gray-100">Excluir log(s)?</h3>
              <p className="text-gray-500 mb-6 dark:text-gray-400">
                Tem certeza que deseja excluir {selectedIds.length} log(s)? 
                Esta ação não pode ser desfeita.
              </p>
              <div className="flex justify-center space-x-3">
                <Button variant="outline" onClick={() => setDeleteModalOpen(false)} disabled={deleting}>Cancelar</Button>
                <Button variant="destructive" onClick={confirmDelete} disabled={deleting}>
                  {deleting ? 'Excluindo...' : 'Sim, Excluir'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuditLogs;
