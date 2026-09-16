import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { BellRing, CheckCircle, Clock3, Mail, Search, Send, XCircle, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { resolveMediaUrl } from '@/lib/mediaUrl';
import { matchesSearchText } from '@/lib/searchText';

const STATUS_OPTIONS = ['ALL', 'PENDING', 'NOTIFIED', 'CANCELED'];

const formatPhone = (value) => {
  const digits = String(value || '').replace(/\D/g, '');
  if (!digits) return '';
  const local = digits.startsWith('55') ? digits.slice(2) : digits;
  if (local.length <= 2) return `+55 ${local}`;
  if (local.length <= 7) return `+55 ${local.slice(0, 2)} ${local.slice(2)}`;
  return `+55 ${local.slice(0, 2)} ${local.slice(2, 7)}-${local.slice(7, 11)}`;
};

const getStatusBadge = (status) => {
  if (status === 'PENDING') {
    return {
      label: 'Pendente',
      className: 'border-amber-200 bg-amber-50 text-amber-700'
    };
  }
  if (status === 'NOTIFIED') {
    return {
      label: 'Notificado',
      className: 'border-green-200 bg-green-50 text-green-700'
    };
  }
  return {
    label: 'Cancelado',
    className: 'border-gray-200 bg-gray-100 text-gray-600'
  };
};

const StockAlerts = () => {
  const [subscriptions, setSubscriptions] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, notified: 0, canceled: 0 });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedSubscription, setSelectedSubscription] = useState(null);
  const [sending, setSending] = useState(false);
  const [updating, setUpdating] = useState(false);
  const { toast } = useToast();

  const getAdminConfig = () => {
    const token = sessionStorage.getItem('Artesão ConectadoAdminToken');
    return token ? { headers: { Authorization: `Bearer ${token}` } } : {};
  };

  const fetchStats = async () => {
    const response = await axios.get('/api/stock-alerts/admin/stats', getAdminConfig());
    if (response.data.success) {
      setStats(response.data.stats || { total: 0, pending: 0, notified: 0, canceled: 0 });
    }
  };

  const fetchSubscriptions = async (status = statusFilter) => {
    setLoading(true);
    try {
      const response = await axios.get('/api/stock-alerts/admin/subscriptions', {
        params: { status },
        ...getAdminConfig()
      });
      if (response.data.success) {
        setSubscriptions(response.data.subscriptions || []);
      }
    } catch (error) {
      toast({
        title: 'Erro',
        description: error.response?.data?.message || 'Não foi possível carregar os avisos de reposição.',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchSubscriptions('ALL');
  }, []);

  const filteredSubscriptions = useMemo(() => {
    if (!searchTerm.trim()) return subscriptions;
    return subscriptions.filter((item) => (
      matchesSearchText(String(item.email || ''), searchTerm)
      || matchesSearchText(String(item.phone || ''), searchTerm)
      || matchesSearchText(String(item.product_name_snapshot || ''), searchTerm)
      || matchesSearchText(String(item.color_name_snapshot || ''), searchTerm)
    ));
  }, [searchTerm, subscriptions]);

  const handleChangeStatusFilter = (nextStatus) => {
    setStatusFilter(nextStatus);
    fetchSubscriptions(nextStatus);
  };

  const handleUpdateStatus = async (subscription, nextStatus) => {
    try {
      setUpdating(true);
      const response = await axios.put(`/api/stock-alerts/admin/${subscription.id}/status`, { status: nextStatus }, getAdminConfig());
      if (response.data.success) {
        toast({
          title: 'Status atualizado',
          description: response.data.message,
          variant: 'default'
        });
        setSelectedSubscription(null);
        await fetchStats();
        await fetchSubscriptions(statusFilter);
      }
    } catch (error) {
      toast({
        title: 'Erro',
        description: error.response?.data?.message || 'Não foi possível atualizar o status.',
        variant: 'destructive'
      });
    } finally {
      setUpdating(false);
    }
  };

  const handleSendNow = async (subscription) => {
    try {
      setSending(true);
      const response = await axios.post(`/api/stock-alerts/admin/${subscription.id}/send`, {}, getAdminConfig());
      if (response.data.success) {
        toast({
          title: 'Aviso enviado',
          description: response.data.message,
          variant: 'default'
        });
        setSelectedSubscription(null);
        await fetchStats();
        await fetchSubscriptions(statusFilter);
      }
    } catch (error) {
      toast({
        title: 'Erro ao enviar',
        description: error.response?.data?.message || 'Não foi possível enviar a notificação.',
        variant: 'destructive'
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl bg-white p-6 shadow-sm dark:bg-gray-900 dark:border dark:border-gray-800">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-tight text-gray-900 dark:text-gray-100">Avisos de Reposição</h1>
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Gerencie quem pediu para ser avisado quando um produto voltar ao estoque.</p>
        </div>

        <div className="grid gap-3 md:grid-cols-4">
          <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-950">
            <span className="text-[11px] font-black uppercase tracking-widest text-gray-400 dark:text-gray-500">Total</span>
            <p className="mt-2 text-3xl font-black text-gray-900 dark:text-gray-100">{stats.total}</p>
          </div>
          <div className="rounded-2xl border border-amber-100 bg-amber-50 p-4 dark:border-amber-900/40 dark:bg-amber-950/20">
            <span className="text-[11px] font-black uppercase tracking-widest text-amber-600">Pendentes</span>
            <p className="mt-2 text-3xl font-black text-amber-700 dark:text-amber-300">{stats.pending}</p>
          </div>
          <div className="rounded-2xl border border-green-100 bg-green-50 p-4 dark:border-green-900/40 dark:bg-green-950/20">
            <span className="text-[11px] font-black uppercase tracking-widest text-green-600">Notificados</span>
            <p className="mt-2 text-3xl font-black text-green-700 dark:text-green-300">{stats.notified}</p>
          </div>
          <div className="rounded-2xl border border-gray-200 bg-gray-100 p-4 dark:border-gray-800 dark:bg-gray-950">
            <span className="text-[11px] font-black uppercase tracking-widest text-gray-500">Cancelados</span>
            <p className="mt-2 text-3xl font-black text-gray-700 dark:text-gray-300">{stats.canceled}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm dark:bg-gray-900 dark:border dark:border-gray-800">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 dark:text-gray-500" />
          <input
            type="text"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Buscar por produto, cor, e-mail ou telefone..."
            className="w-full rounded-xl border-none bg-gray-50 py-3 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-theme-primary dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500"
          />
        </div>

        <div className="flex overflow-x-auto rounded-xl bg-gray-50 p-1 dark:bg-gray-950">
          {STATUS_OPTIONS.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => handleChangeStatusFilter(status)}
              className={`whitespace-nowrap rounded-lg px-4 py-2 text-xs font-black uppercase tracking-wide transition-all ${
                statusFilter === status
                  ? 'bg-theme-primary text-theme-primary-foreground shadow-sm'
                  : 'text-theme-primary hover:bg-theme-primary hover:text-theme-primary-foreground'
              }`}
            >
              {status === 'ALL' ? 'Tudo' : status === 'PENDING' ? 'Pendentes' : status === 'NOTIFIED' ? 'Notificados' : 'Cancelados'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4">
        {loading ? (
          <div className="flex items-center justify-center rounded-2xl bg-white py-20 shadow-sm dark:bg-gray-900 dark:border dark:border-gray-800">
            <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-theme-primary" />
          </div>
        ) : filteredSubscriptions.length > 0 ? (
          filteredSubscriptions.map((subscription) => {
            const statusBadge = getStatusBadge(subscription.status);
            return (
              <button
                key={subscription.id}
                type="button"
                onClick={() => setSelectedSubscription(subscription)}
                className="overflow-hidden rounded-2xl border border-transparent bg-white p-5 text-left shadow-sm transition-all hover:border-theme-primary/20 dark:bg-gray-900 dark:border-gray-800 dark:hover:border-theme-primary/40"
              >
                <div className="flex flex-col gap-4 md:flex-row">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gray-50 dark:bg-gray-950">
                    {subscription.current_image_path || subscription.product_image_snapshot ? (
                      <img
                        src={resolveMediaUrl(subscription.current_image_path || subscription.product_image_snapshot)}
                        alt=""
                        className="h-full w-full object-contain"
                        loading="lazy"
                      />
                    ) : (
                      <Package className="h-8 w-8 text-gray-300 dark:text-gray-600" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full border px-2.5 py-1 text-[10px] font-black uppercase tracking-widest ${statusBadge.className}`}>
                        {statusBadge.label}
                      </span>
                      {subscription.current_is_available ? (
                        <span className="rounded-full border border-green-200 bg-green-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-green-700">
                          Disponível agora
                        </span>
                      ) : null}
                    </div>
                    <h2 className="truncate text-lg font-black text-gray-900 dark:text-gray-100">{subscription.current_product_name || subscription.product_name_snapshot}</h2>
                    {subscription.color_name_snapshot ? (
                      <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Cor: {subscription.color_name_snapshot}</p>
                    ) : null}
                    <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 dark:text-gray-300">
                      <span className="inline-flex items-center gap-2">
                        <Mail className="h-4 w-4 text-theme-primary" />
                        {subscription.email}
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <BellRing className="h-4 w-4 text-theme-primary" />
                        {formatPhone(subscription.phone)}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-start gap-1 text-xs text-gray-400 dark:text-gray-500">
                    <span>Criado em</span>
                    <span className="font-semibold text-gray-500 dark:text-gray-400">
                      {subscription.created_at ? new Date(subscription.created_at).toLocaleString('pt-BR') : ''}
                    </span>
                  </div>
                </div>
              </button>
            );
          })
        ) : (
          <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-200 bg-white py-20 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gray-50 dark:bg-gray-950">
              <BellRing className="h-10 w-10 text-gray-300 dark:text-gray-600" />
            </div>
            <h3 className="text-xl font-black uppercase text-gray-900 dark:text-gray-100">Nenhum aviso encontrado</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">Ajuste a busca ou o filtro para ver outros resultados.</p>
          </div>
        )}
      </div>

      {selectedSubscription && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl dark:bg-gray-900">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-black text-gray-900 dark:text-gray-100">{selectedSubscription.current_product_name || selectedSubscription.product_name_snapshot}</h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {selectedSubscription.color_name_snapshot ? `Cor: ${selectedSubscription.color_name_snapshot}` : 'Aviso para o produto inteiro'}
                </p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setSelectedSubscription(null)}>
                <XCircle className="h-5 w-5" />
              </Button>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-950">
                <span className="text-[11px] font-black uppercase tracking-widest text-gray-400 dark:text-gray-500">Contato</span>
                <p className="mt-3 text-sm font-semibold text-gray-800 dark:text-gray-100">{selectedSubscription.email}</p>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{formatPhone(selectedSubscription.phone)}</p>
              </div>
              <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-950">
                <span className="text-[11px] font-black uppercase tracking-widest text-gray-400 dark:text-gray-500">Situação atual</span>
                <p className="mt-3 text-sm font-semibold text-gray-800 dark:text-gray-100">
                  {selectedSubscription.current_is_available
                    ? `Estoque disponível agora: ${selectedSubscription.current_available_stock}`
                    : 'Ainda sem estoque disponível'}
                </p>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {selectedSubscription.notified_at
                    ? `Último envio: ${new Date(selectedSubscription.notified_at).toLocaleString('pt-BR')}`
                    : 'Nenhum aviso enviado ainda'}
                </p>
              </div>
            </div>

            {selectedSubscription.last_error ? (
              <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                Último erro de envio: {selectedSubscription.last_error}
              </div>
            ) : null}

            <div className="mt-6 flex flex-wrap gap-3">
              {selectedSubscription.status !== 'CANCELED' ? (
                <Button
                  type="button"
                  onClick={() => handleUpdateStatus(selectedSubscription, 'CANCELED')}
                  disabled={updating}
                  className="rounded-xl bg-gray-900 text-white hover:bg-gray-800"
                >
                  <XCircle className="mr-2 h-4 w-4" />
                  Cancelar inscrição
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={() => handleUpdateStatus(selectedSubscription, 'PENDING')}
                  disabled={updating}
                  className="rounded-xl bg-theme-primary text-theme-primary-foreground hover:bg-theme-primary/90"
                >
                  <Clock3 className="mr-2 h-4 w-4" />
                  Reativar inscrição
                </Button>
              )}

              {selectedSubscription.current_is_available && selectedSubscription.status === 'PENDING' ? (
                <Button
                  type="button"
                  onClick={() => handleSendNow(selectedSubscription)}
                  disabled={sending}
                  className="rounded-xl bg-green-600 text-white hover:bg-green-700"
                >
                  <Send className="mr-2 h-4 w-4" />
                  {sending ? 'Enviando...' : 'Enviar aviso agora'}
                </Button>
              ) : null}

              <Button type="button" variant="outline" onClick={() => setSelectedSubscription(null)} className="rounded-xl">
                Fechar
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StockAlerts;
