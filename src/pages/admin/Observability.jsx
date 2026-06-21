import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Activity, AlertTriangle, Clock3, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

const StatCard = ({ title, value, subtitle }) => (
  <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
    <div className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">{title}</div>
    <div className="mt-2 text-2xl font-bold text-gray-900 dark:text-gray-100">{value}</div>
    <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">{subtitle}</div>
  </div>
);

const EVENT_LABELS_PT = {
  page_view: 'Visualização de página',
  product_view: 'Visualização de produto',
  add_to_cart: 'Adição ao carrinho',
  begin_checkout: 'Início do checkout',
  purchase: 'Pedido concluído',
  js_error: 'Erro de JavaScript'
};

const translateEventName = (eventName) => {
  const normalizedEventName = String(eventName || '').trim();
  if (!normalizedEventName) return '-';

  return EVENT_LABELS_PT[normalizedEventName]
    || normalizedEventName.replace(/_/g, ' ');
};

const Observability = () => {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    summary: {},
    slowRoutes: [],
    topAnalyticsEvents: [],
    funnel: {
      pageViews: 0,
      productViews: 0,
      addToCart: 0,
      beginCheckout: 0,
      checkoutCompleted: 0
    },
    rates: {
      productViewRate: 0,
      addToCartRate: 0,
      checkoutStartRate: 0,
      checkoutSuccessRate: 0
    }
  });

  const fetchOverview = async () => {
    setLoading(true);
    try {
      const [overviewResponse, funnelResponse] = await Promise.all([
        axios.get('/api/admin/observability/overview'),
        axios.get('/api/admin/analytics/funnel-summary')
      ]);
      if (overviewResponse.data?.success) {
        setData({
          summary: overviewResponse.data.summary || {},
          slowRoutes: overviewResponse.data.slowRoutes || [],
          topAnalyticsEvents: overviewResponse.data.topAnalyticsEvents || [],
          funnel: funnelResponse.data?.funnel || {
            pageViews: 0,
            productViews: 0,
            addToCart: 0,
            beginCheckout: 0,
            checkoutCompleted: 0
          },
          rates: funnelResponse.data?.rates || {
            productViewRate: 0,
            addToCartRate: 0,
            checkoutStartRate: 0,
            checkoutSuccessRate: 0
          }
        });
      }
    } catch (error) {
      console.error('Erro ao carregar observabilidade:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-100">Observabilidade</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Visão consolidada de segurança, desempenho e análises.</p>
        </div>
        <Button variant="secondary" className="gap-2 shrink-0" onClick={fetchOverview} disabled={loading}>
          <RefreshCw className="h-4 w-4" />
          Atualizar
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Logs de Segurança (24h)" value={data.summary.securityLogsRecent24h || 0} subtitle={`Total: ${data.summary.securityLogsTotal || 0}`} />
        <StatCard title="Eventos Críticos do Sistema (24h)" value={data.summary.systemCriticalRecent24h || 0} subtitle={`Total: ${data.summary.systemLogsTotal || 0}`} />
        <StatCard title="Eventos de Análise (24h)" value={data.summary.analyticsEventsRecent24h || 0} subtitle={`Total: ${data.summary.analyticsEventsTotal || 0}`} />
        <StatCard
          title="Latência Média (24h)"
          value={`${Math.round(Number(data.summary.performanceAvgDurationMs24h || 0))}ms`}
          subtitle={`Rotas lentas (>=2s): ${data.summary.performanceSlowCount24h || 0}`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-4 flex items-center gap-2 text-gray-700 dark:text-gray-200">
            <Clock3 className="h-4 w-4" />
            <h3 className="font-semibold">Rotas Mais Lentas (24h)</h3>
          </div>
          {loading ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">Carregando...</p>
          ) : data.slowRoutes.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">Nenhuma rota acima do limiar.</p>
          ) : (
            <div className="space-y-2">
              {data.slowRoutes.map((route, index) => (
                <div key={`${route.route}-${route.method}-${index}`} className="rounded-lg border border-gray-100 px-3 py-2 text-sm dark:border-gray-800">
                  <div className="font-medium text-gray-800 dark:text-gray-200">{route.method} {route.route}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    Média: {route.avgDurationMs}ms • Ocorrências: {route.hits}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-4 flex items-center gap-2 text-gray-700 dark:text-gray-200">
            <Activity className="h-4 w-4" />
            <h3 className="font-semibold">Principais Eventos de Análise (24h)</h3>
          </div>
          {loading ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">Carregando...</p>
          ) : data.topAnalyticsEvents.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">Nenhum evento no período.</p>
          ) : (
            <div className="space-y-2">
              {data.topAnalyticsEvents.map((eventItem, index) => (
                <div key={`${eventItem.event_name}-${index}`} className="flex items-center justify-between rounded-lg border border-gray-100 px-3 py-2 text-sm dark:border-gray-800">
                  <span className="text-gray-700 dark:text-gray-200">{translateEventName(eventItem.event_name)}</span>
                  <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-200">
                    {eventItem.total}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="mb-4 flex items-center gap-2 text-gray-700 dark:text-gray-200">
          <Activity className="h-4 w-4" />
          <h3 className="font-semibold">Funil de Conversão (24h)</h3>
        </div>
        <div className="grid gap-3 md:grid-cols-5">
          <StatCard title="Visualizações" value={data.funnel.pageViews || 0} subtitle={translateEventName('page_view')} />
          <StatCard title="Produto" value={data.funnel.productViews || 0} subtitle={`${data.rates.productViewRate || 0}%`} />
          <StatCard title="Carrinho" value={data.funnel.addToCart || 0} subtitle={`${data.rates.addToCartRate || 0}%`} />
          <StatCard title="Checkout" value={data.funnel.beginCheckout || 0} subtitle={`${data.rates.checkoutStartRate || 0}%`} />
          <StatCard title="Pedido" value={data.funnel.checkoutCompleted || 0} subtitle={`${data.rates.checkoutSuccessRate || 0}%`} />
        </div>
      </div>

      {(Number(data.summary.systemCriticalRecent24h || 0) > 0 || Number(data.summary.performanceSlowCount24h || 0) > 0) && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-700 dark:border-amber-900/40 dark:bg-amber-900/20 dark:text-amber-200">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4" />
            <p className="text-sm">
              Foram detectados eventos críticos ou lentidão nas últimas 24h. Verifique os detalhes de auditoria e performance.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Observability;
