import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Search, Eye, Archive, Trash2, X, AlertCircle, 
  ChevronRight, MapPin, Package, CreditCard, Clock,
  CheckCircle, XCircle, AlertTriangle, FileText, Info
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import HorizontalDragScrollArea from '@/components/ui/horizontal-drag-scroll-area';
import { useToast } from '@/components/ui/use-toast';
import { matchesSearchText } from '@/lib/searchText';
import { motion, AnimatePresence } from 'framer-motion';

const AdminOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [actionReason, setActionReason] = useState('');
  const [actionDescription, setActionDescription] = useState('');
  const [showDeleted, setShowDeleted] = useState(false);
  const { toast } = useToast();

  const DELETE_REASONS = [
    { code: 'TEST_ORDER', label: 'Pedido de teste' },
    { code: 'SYSTEM_ERROR', label: 'Erro técnico de sistema' },
    { code: 'DUPLICATE_GENERATION', label: 'Pedido gerado em duplicidade' },
    { code: 'LGPD_REQUEST', label: 'Exigência legal (LGPD)' },
    { code: 'FRAUD_INVALIDATED', label: 'Fraude invalidada' }
  ];

  const ARCHIVE_REASONS = [
    { code: 'OPERATIONAL_CLEANUP', label: 'Limpeza operacional' },
    { code: 'COMPLETED_FLOW', label: 'Fluxo finalizado' },
    { code: 'OLD_HISTORY', label: 'Histórico antigo' }
  ];

  useEffect(() => {
    fetchOrders();
  }, [showDeleted]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`/api/admin/orders?include_deleted=${showDeleted}`);
      if (response.data.success) {
        setOrders(response.data.orders);
      }
    } catch (error) {
      toast({ title: "Erro", description: "Falha ao carregar pedidos.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = async (order) => {
    setSelectedOrder(order); // Open immediately with available data
    try {
      // Fetch full details including address fallback
      const response = await axios.get(`/api/admin/orders/${order.id}`);
      if (response.data.success) {
        // Only update if the user is still viewing this order (simple check)
        setSelectedOrder(prev => (prev && prev.id === order.id ? response.data.order : prev));
      }
    } catch (error) {
      console.error("Erro ao buscar detalhes completos do pedido:", error);
      // Optional: toast warning?
    }
  };

  const handleAction = async (type) => {
    if (!actionReason) {
      toast({ title: "Atenção", description: "Selecione um motivo.", variant: "warning" });
      return;
    }

    try {
      const response = await axios.post(`/api/admin/orders/${selectedOrder.id}/archive`, {
        reason_code: actionReason,
        reason_text: actionDescription,
        type: type // 'ARCHIVE' or 'DELETE'
      });

      if (response.data.success) {
        toast({ 
          title: "Sucesso", 
          description: `Pedido ${type === 'DELETE' ? 'excluído' : 'arquivado'} com sucesso.`,
          className: "bg-green-600 text-white"
        });
        setIsArchiveModalOpen(false);
        setIsDeleteModalOpen(false);
        setSelectedOrder(null);
        setActionReason('');
        setActionDescription('');
        fetchOrders();
      }
    } catch (error) {
      toast({ title: "Erro", description: "Falha ao processar ação.", variant: "destructive" });
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  const getStatusBadge = (status) => {
    const statusMap = {
      'pending': { label: 'Pendente', class: 'bg-orange-100 text-orange-700' },
      'paid': { label: 'Pago', class: 'bg-green-100 text-green-700' },
      'shipped': { label: 'Enviado', class: 'bg-blue-100 text-blue-700' },
      'delivered': { label: 'Entregue', class: 'bg-theme-primary/10 text-theme-primary dark:bg-theme-primary/30 dark:text-theme-secondary' },
      'canceled': { label: 'Cancelado', class: 'bg-red-100 text-red-700' },
      'refunded': { label: 'Reembolsado', class: 'bg-gray-100 text-gray-700' }
    };
    const s = statusMap[status] || { label: status, class: 'bg-gray-100 text-gray-700' };
    return <span className={`px-2 py-1 rounded-full text-xs font-bold uppercase ${s.class}`}>{s.label}</span>;
  };

  const filteredOrders = orders.filter(o => 
    matchesSearchText(o.id.toString(), searchTerm) || 
    matchesSearchText(o.email, searchTerm) ||
    matchesSearchText(o.transaction_id, searchTerm)
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-black text-gray-800 dark:text-gray-100">Gestão de Pedidos</h2>
          <p className="text-gray-500 dark:text-gray-400">Administre, arquive ou remova pedidos operacionalmente.</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex gap-4 items-center dark:bg-gray-900 dark:border-gray-800">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500" size={18} />
          <input 
            type="text" 
            placeholder="Buscar por ID, Email ou Transação..."
            className="w-full pl-10 pr-4 py-2 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-theme-primary transition-all dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer select-none dark:text-gray-300">
            <div className={`w-10 h-6 rounded-full p-1 transition-colors ${showDeleted ? 'bg-red-500' : 'bg-gray-200 dark:bg-gray-700'}`}
              onClick={() => setShowDeleted(!showDeleted)}
            >
              <div className={`bg-white w-4 h-4 rounded-full shadow-sm transition-transform ${showDeleted ? 'translate-x-4' : ''} dark:bg-gray-100`} />
            </div>
            Mostrar Excluídos
          </label>
        </div>
      </div>

      {/* Table */}
      <HorizontalDragScrollArea className="bg-white rounded-2xl shadow-sm border border-gray-100 custom-scrollbar w-full max-w-full dark:bg-gray-900 dark:border-gray-800">
        <table className="w-full min-w-[800px] text-left">
          <thead className="bg-gray-50 text-gray-500 text-xs uppercase font-bold dark:bg-gray-950 dark:text-gray-400">
            <tr>
              <th className="px-6 py-4">ID / Data</th>
              <th className="px-6 py-4">Cliente</th>
              <th className="px-6 py-4">Total</th>
              <th className="px-6 py-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {loading ? (
              <tr>
                <td colSpan="4" className="px-6 py-10 text-center">
                  <div className="animate-spin w-8 h-8 border-4 border-theme-primary border-t-transparent rounded-full mx-auto"></div>
                </td>
              </tr>
            ) : filteredOrders.length === 0 ? (
              <tr>
                <td colSpan="4" className="px-6 py-10 text-center text-gray-500 dark:text-gray-400">Nenhum pedido encontrado.</td>
              </tr>
            ) : (
              filteredOrders.map(order => (
                <tr key={order.id} className={`transition-colors ${order.deleted_at ? 'bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/30' : 'hover:bg-gray-50 dark:hover:bg-gray-900/60'}`}>
                  <td 
                    className="px-6 py-4 cursor-pointer group"
                    onClick={() => handleViewDetails(order)}
                  >
                    <p className={`font-bold group-hover:text-theme-primary-foreground transition-colors ${order.deleted_at ? 'text-red-800 dark:text-red-300' : 'text-gray-800 dark:text-gray-100'}`}>#{order.id}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{formatDate(order.created_at)}</p>
                    {order.deleted_at && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-600 uppercase mt-1 dark:text-red-300">
                        <Trash2 size={10} /> Excluído
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <p className="font-medium text-gray-700 dark:text-gray-200">{order.first_name} {order.last_name}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{order.email}</p>
                  </td>
                  <td className="px-6 py-4 font-bold text-theme-primary-foreground">
                    {formatCurrency(order.total_amount)}
                  </td>
                  <td className="px-6 py-4">
                    {getStatusBadge(order.status)}
                    {Boolean(order.is_archived) && !order.deleted_at && (
                      <span className="ml-2 bg-gray-200 text-gray-600 px-2 py-1 rounded-full text-[10px] font-bold uppercase dark:bg-gray-800 dark:text-gray-300">Arquivado</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </HorizontalDragScrollArea>

      {/* Details Modal */}
      <AnimatePresence>
        {selectedOrder && !isArchiveModalOpen && !isDeleteModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col dark:bg-gray-900"
            >
              <div className="p-6 border-b flex justify-between items-center dark:border-gray-800">
                <h3 className="text-xl font-black dark:text-gray-100">Detalhes do Pedido #{selectedOrder.id}</h3>
                <button onClick={() => setSelectedOrder(null)} className="p-2 hover:bg-gray-100 rounded-full dark:hover:bg-gray-800"><X size={20}/></button>
              </div>
              <div className="flex-1 overflow-y-auto p-6 space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h4 className="font-bold text-gray-800 flex items-center gap-2 dark:text-gray-100"><MapPin size={18} className="text-theme-primary"/> Entrega</h4>
                    <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 text-sm dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100">
                      {selectedOrder.street ? (
                        <>
                          <p className="font-bold">{selectedOrder.street}, {selectedOrder.number}</p>
                          <p>{selectedOrder.neighborhood} - {selectedOrder.city}/{selectedOrder.state}</p>
                          <p>CEP: {selectedOrder.zip_code}</p>
                          {selectedOrder.address_source === 'fallback' && (
                             <p className="text-xs text-orange-500 mt-2 flex items-center gap-1 dark:text-orange-300">
                               <Info size={12}/> Endereço obtido do cadastro do usuário (fallback)
                             </p>
                          )}
                        </>
                      ) : (
                        <p className="text-gray-500 italic flex items-center gap-2 dark:text-gray-400">
                           <AlertCircle size={16}/> Endereço não disponível
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="space-y-4">
                    <h4 className="font-bold text-gray-800 flex items-center gap-2 dark:text-gray-100"><CreditCard size={18} className="text-theme-primary"/> Pagamento</h4>
                    <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 text-sm dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100">
                      <p>Método: <span className="font-bold uppercase">{selectedOrder.payment_method}</span></p>
                      <p>Status: {getStatusBadge(selectedOrder.latest_payment_status)}</p>
                      <p className="text-xs text-gray-500 mt-1 font-mono dark:text-gray-400">{selectedOrder.transaction_id}</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="font-bold text-gray-800 flex items-center gap-2 dark:text-gray-100"><Package size={18} className="text-theme-primary"/> Itens</h4>
                  <div className="border border-gray-100 rounded-2xl overflow-hidden dark:border-gray-800">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 dark:bg-gray-950">
                        <tr>
                          <th className="px-4 py-2">Produto</th>
                          <th className="px-4 py-2 text-center">Qtd</th>
                          <th className="px-4 py-2 text-right">Preço</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                        {selectedOrder.items?.map((item, idx) => (
                          <tr key={idx}>
                            <td className="px-4 py-3 font-medium flex items-center gap-4">
                              <div className="w-16 h-16 rounded-lg bg-gray-100 overflow-hidden flex-shrink-0 border border-gray-200 shadow-sm dark:bg-gray-800 dark:border-gray-700">
                                {item.images && item.images[0] ? (
                                  <img 
                                    src={item.images[0]} 
                                    alt={item.name} 
                                    className="w-full h-full object-cover transition-transform hover:scale-110"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-gray-300 dark:text-gray-500">
                                    <Package size={24} />
                                  </div>
                                )}
                              </div>
                              <div className="flex flex-col">
                                <span className="line-clamp-2 text-base dark:text-gray-100">{item.name}</span>
                                {item.selected_color_name && (
                                  <span className="text-xs text-gray-500 mt-1">Cor: {item.selected_color_name}</span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-center dark:text-gray-200">x{item.quantity}</td>
                            <td className="px-4 py-3 text-right font-black text-theme-primary text-lg">{formatCurrency(item.price_snapshot)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
              <div className="p-6 bg-gray-50 border-t flex justify-between items-center dark:bg-gray-950 dark:border-gray-800">
                <div className="flex gap-2">
                  {!selectedOrder.is_archived && !selectedOrder.deleted_at && (
                    <Button 
                      variant="outline" size="sm" 
                      className="text-orange-600 border-orange-200 hover:bg-orange-50 dark:border-orange-800 dark:text-orange-300 dark:hover:bg-orange-900/20"
                      onClick={() => {
                        // Keep selectedOrder set so we know which one to act on
                        setIsArchiveModalOpen(true);
                      }}
                    >
                      <Archive size={16} className="mr-2"/> Arquivar
                    </Button>
                  )}
                  {!selectedOrder.deleted_at && (
                     <Button 
                       variant="outline" size="sm" 
                       className="text-red-600 border-red-200 hover:bg-red-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-900/20"
                       onClick={() => {
                          setIsDeleteModalOpen(true);
                       }}
                     >
                       <Trash2 size={16} className="mr-2"/> Excluir
                     </Button>
                   )}
                </div>
                <div className="flex items-center gap-4">
                  <Button 
                    variant="outline"
                    onClick={() => setSelectedOrder(null)}
                    className="border-gray-300 text-gray-600 hover:bg-gray-100 font-medium dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                  >
                    Fechar
                  </Button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Archive Confirmation Modal */}
      <AnimatePresence>
        {isArchiveModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-6 dark:bg-gray-900"
            >
              <div className="flex items-center gap-4 text-orange-600">
                <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center dark:bg-orange-900/30">
                  <Archive size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-black dark:text-gray-100">Arquivar Pedido</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">O pedido sairá da lista principal, mas continuará no banco.</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase dark:text-gray-500">Motivo do Arquivamento</label>
                  <select 
                    className="w-full mt-1 p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                    value={actionReason}
                    onChange={(e) => setActionReason(e.target.value)}
                  >
                    <option value="">Selecione um motivo...</option>
                    {ARCHIVE_REASONS.map(r => <option key={r.code} value={r.code}>{r.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase dark:text-gray-500">Descrição Adicional (Opcional)</label>
                  <textarea 
                    className="w-full mt-1 p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none resize-none h-24 dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                    placeholder="Detalhes internos sobre o arquivamento..."
                    value={actionDescription}
                    onChange={(e) => setActionDescription(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex gap-3">
                <Button variant="outline" className="flex-1" onClick={() => setIsArchiveModalOpen(false)}>Cancelar</Button>
                <Button className="flex-1 bg-orange-600 hover:bg-orange-700" onClick={() => handleAction('ARCHIVE')}>Arquivar Agora</Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete (Soft-Delete) Confirmation Modal */}
      <AnimatePresence>
        {isDeleteModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-6 dark:bg-gray-900"
            >
              <div className="flex items-center gap-4 text-red-600">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center dark:bg-red-900/30">
                  <Trash2 size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-black dark:text-gray-100">Exclusão Lógica</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">O pedido será anonimizado e ocultado definitivamente.</p>
                </div>
              </div>

              <div className="bg-red-50 p-4 rounded-2xl flex gap-3 border border-red-100 dark:bg-red-900/20 dark:border-red-800">
                <AlertTriangle className="text-red-600 shrink-0" size={20} />
                <p className="text-xs text-red-700 leading-relaxed dark:text-red-200">
                  <strong>AVISO:</strong> Esta ação é irreversível na interface. O registro será mantido apenas para fins de auditoria e conformidade legal (LGPD).
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase dark:text-gray-500">Motivo da Exclusão</label>
                  <select 
                    className="w-full mt-1 p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-red-500 outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                    value={actionReason}
                    onChange={(e) => setActionReason(e.target.value)}
                  >
                    <option value="">Selecione um motivo...</option>
                    {DELETE_REASONS.map(r => <option key={r.code} value={r.code}>{r.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase dark:text-gray-500">Descrição Adicional (Opcional)</label>
                  <textarea 
                    className="w-full mt-1 p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-red-500 outline-none resize-none h-24 dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                    placeholder="Justificativa para auditoria..."
                    value={actionDescription}
                    onChange={(e) => setActionDescription(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex gap-3">
                <Button variant="outline" className="flex-1" onClick={() => setIsDeleteModalOpen(false)}>Cancelar</Button>
                <Button className="flex-1 bg-red-600 hover:bg-red-700" onClick={() => handleAction('DELETE')}>Confirmar Exclusão</Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminOrders;
