import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useCart } from '../context/CartContext';
import { 
    Search, 
    Trash2, 
    MessageSquare, 
    ShoppingBag, 
    Store, 
    ChevronRight,
    ChevronDown,
    Copy,
    Clock, 
    Package, 
    CheckCircle, 
    XCircle, 
    AlertCircle,
    Truck,
    Check,
    X,
    MapPin,
    CreditCard,
    Calendar,
    Receipt,
    Wallet,
    Star
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from "@/components/ui/use-toast";
import { motion, AnimatePresence } from 'framer-motion';
import ReviewModal from './ReviewModal';

const OrdersManager = () => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [activeTab, setActiveTab] = useState('all');
    const [searchTerm, setSearchTerm] = useState('');
    const [timeFilter, setTimeFilter] = useState('all');
    const [isTimeDropdownOpen, setIsTimeDropdownOpen] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const { addToCart } = useCart();
    const { toast } = useToast();

    const [cancelModalOpen, setCancelModalOpen] = useState(false);
    const [orderToCancel, setOrderToCancel] = useState(null);
    const [cancelReason, setCancelReason] = useState('');
    const [cancelDescription, setCancelDescription] = useState('');

    // Review Modal States
    const [reviewModalOpen, setReviewModalOpen] = useState(false);
    const [productToReview, setProductToReview] = useState(null);

    const CANCELLATION_REASONS = [
        { code: 'CUSTOMER_CHANGED_MIND', label: 'Desisti da compra' },
        { code: 'PAYMENT_FAILED', label: 'Problemas com o pagamento' },
        { code: 'PRICE_ERROR', label: 'Encontrei um preço melhor' },
        { code: 'ADDRESS_ERROR', label: 'Endereço incorreto' },
        { code: 'DELIVERY_DELAY', label: 'Entrega vai demorar muito' },
        { code: 'DUPLICATE_ORDER', label: 'Pedido duplicado' },
        { code: 'OTHER', label: 'Outro motivo' }
    ];

    useEffect(() => {
        fetchOrders();
    }, []);

    useEffect(() => {
        if (selectedOrder) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [selectedOrder]);

    const fetchOrders = async () => {
        try {
            setLoading(true);
            const response = await axios.get('/api/orders');
            if (response.data.success) {
                setOrders(response.data.orders);
            }
        } catch (err) {
            console.error('Error fetching orders:', err);
            setError('Não foi possível carregar seus pedidos.');
        } finally {
            setLoading(false);
        }
    };

    const handleCopyId = (id) => {
        navigator.clipboard.writeText(id);
        toast({
            title: "Sucesso",
            description: `ID do pedido #${id} copiado!`,
            variant: "primary"
        });
    };

    const handleBuyAgain = (items) => {
        items.forEach(item => {
            addToCart({
                id: item.product_id,
                name: item.name,
                price: parseFloat(item.price_snapshot),
                image: item.images && item.images.length > 0 ? item.images[0] : null,
                quantity: item.quantity,
                selectedColor: item.selected_color_id ? {
                    id: item.selected_color_id,
                    name: item.selected_color_name
                } : null
            });
        });
        toast({
            title: "Carrinho atualizado",
            description: "Itens adicionados ao carrinho!",
            variant: "primary"
        });
    };

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('pt-BR', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    };

    const formatCurrency = (value) => {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(value);
    };

    const getStatusInfo = (status) => {
        switch (status) {
            case 'pending':
                return { label: 'Aguardando pagamento', color: 'text-orange-600', icon: Clock };
            case 'paid':
            case 'approved':
                return { label: 'A ser enviado', color: 'text-theme-primary', icon: Package };
            case 'shipped':
                return { label: 'Enviado', color: 'text-theme-primary', icon: Truck };
            case 'delivered':
                return { label: 'Concluído', color: 'text-green-600', icon: CheckCircle };
            case 'canceled':
            case 'cancelled':
            case 'cancel_approved':
            case 'rejected':
                return { label: 'Cancelado', color: 'text-red-600', icon: XCircle };
            case 'cancel_requested':
                return { label: 'Cancelamento Solicitado', color: 'text-orange-500', icon: AlertCircle };
            case 'return_requested':
                return { label: 'Devolução Solicitada', color: 'text-orange-500', icon: AlertCircle };
            case 'refunded':
                return { label: 'Reembolsado', color: 'text-gray-500', icon: CheckCircle };
            default:
                return { label: status, color: 'text-gray-600', icon: AlertCircle };
        }
    };

    const getPaymentStatusLabel = (status) => {
        if (!status) return 'Em processamento';
        const lowerStatus = status.toLowerCase();
        switch (lowerStatus) {
            case 'approved':
            case 'succeeded':
                return 'Aprovado';
            case 'pending':
                return 'Pendente';
            case 'cancelled':
            case 'canceled':
                return 'Cancelado';
            case 'failed':
                return 'Falhou';
            case 'refunded':
                return 'Reembolsado';
            case 'processing':
                return 'Em processamento';
            default:
                return status;
        }
    };

    const getStatusTheme = (status) => {
        if (['canceled', 'cancelled', 'cancel_approved', 'rejected', 'refunded'].includes(status)) {
            return {
                bg: 'bg-red-50',
                border: 'border-red-100',
                iconBg: 'bg-red-600',
                text: 'text-red-600',
                title: 'text-red-900',
                barBg: 'bg-red-200',
                barFill: 'bg-red-600'
            };
        }
        if (status === 'pending' || status === 'return_requested') {
            return {
                bg: 'bg-orange-50',
                border: 'border-orange-100',
                iconBg: 'bg-orange-500',
                text: 'text-orange-600',
                title: 'text-orange-900',
                barBg: 'bg-orange-200',
                barFill: 'bg-orange-500'
            };
        }
        if (status === 'delivered' || status === 'completed') {
            return {
                bg: 'bg-green-50',
                border: 'border-green-100',
                iconBg: 'bg-green-600',
                text: 'text-green-600',
                title: 'text-green-900',
                barBg: 'bg-green-200',
                barFill: 'bg-green-600'
            };
        }
        // Default Primary Theme
        return {
            bg: 'bg-theme-primary/10',
            border: 'border-theme-primary/20',
            iconBg: 'bg-theme-primary',
            text: 'text-theme-primary',
            title: 'text-theme-primary-dark',
            barBg: 'bg-theme-primary/30',
            barFill: 'bg-theme-primary'
        };
    };

    // Filter Logic
    const timeOptions = [
        { id: 'all', label: 'Todo tempo' },
        { id: '6_months', label: 'últimos 6 meses' },
        { id: '1_year', label: 'último 1 ano' },
        { id: '2_years', label: 'últimos 2 anos' }
    ];

    const filteredOrders = orders.filter(order => {
        // Time Filter
        if (timeFilter !== 'all') {
            const orderDate = new Date(order.created_at);
            const now = new Date();
            let cutoffDate = new Date();

            if (timeFilter === '6_months') {
                cutoffDate.setMonth(now.getMonth() - 6);
            } else if (timeFilter === '1_year') {
                cutoffDate.setFullYear(now.getFullYear() - 1);
            } else if (timeFilter === '2_years') {
                cutoffDate.setFullYear(now.getFullYear() - 2);
            }

            if (orderDate < cutoffDate) return false;
        }

        // Tab Filter
        if (activeTab === 'pending' && order.status !== 'pending') return false;
        if (activeTab === 'to_ship' && (order.status !== 'paid' && order.status !== 'approved')) return false;
        if (activeTab === 'shipped' && order.status !== 'shipped') return false;
        if (activeTab === 'completed' && order.status !== 'delivered') return false;
        if (activeTab === 'canceled' && !['canceled', 'cancelled', 'cancel_approved', 'rejected', 'refunded'].includes(order.status)) return false;
        // Search Filter
        if (searchTerm) {
            const searchLower = searchTerm.toLowerCase();
            const idMatch = order.id.toString().includes(searchLower);
            const transactionIdMatch = order.transaction_id && order.transaction_id.toString().toLowerCase().includes(searchLower);
            const itemMatch = order.items?.some(item => item.name.toLowerCase().includes(searchLower));
            return idMatch || transactionIdMatch || itemMatch;
        }
        return true;
    });

    // Count for tabs
    const getCount = (statusCheck) => {
        return orders.filter(order => {
            if (statusCheck === 'pending') return order.status === 'pending';
            if (statusCheck === 'to_ship') return order.status === 'paid' || order.status === 'approved';
            if (statusCheck === 'shipped') return order.status === 'shipped';
            if (statusCheck === 'completed') return order.status === 'delivered';
            if (statusCheck === 'canceled') return ['canceled', 'cancelled', 'cancel_approved', 'rejected', 'refunded'].includes(order.status);
            return true;
        }).length;
    };

    const tabs = [
        { id: 'all', label: 'Ver tudo' },
        { id: 'pending', label: `A ser pago (${getCount('pending')})` },
        { id: 'to_ship', label: `A ser enviado (${getCount('to_ship')})` },
        { id: 'shipped', label: `Enviado (${getCount('shipped')})` },
        { id: 'completed', label: 'Concluído' },
        { id: 'canceled', label: `Cancelados (${getCount('canceled')})` },
    ];

    const initiateCancel = (order) => {
        setOrderToCancel(order);
        setCancelReason('');
        setCancelDescription('');
        setCancelModalOpen(true);
    };

    const submitCancellation = async () => {
        if (!cancelReason) {
            toast({
                title: "Selecione um motivo",
                description: "Por favor, selecione um motivo para o cancelamento.",
                variant: "destructive"
            });
            return;
        }

        try {
            const response = await axios.post(`/api/orders/${orderToCancel.id}/cancel`, {
                reason_code: cancelReason,
                reason_text: cancelDescription
            });

            if (response.data.success) {
                toast({
                    title: "Solicitação enviada",
                    description: "O cancelamento do pedido foi processado com sucesso.",
                    className: "bg-green-500 text-white"
                });
                fetchOrders();
                setCancelModalOpen(false);
                setOrderToCancel(null);
                setSelectedOrder(null);
            }
        } catch (error) {
            console.error('Error canceling order:', error);
            toast({
                title: "Erro ao cancelar",
                description: error.response?.data?.message || "Não foi possível cancelar o pedido.",
                variant: "destructive"
            });
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center py-20">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-theme-primary"></div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="text-center py-12 text-red-600 bg-red-50 rounded-lg">
                <p>{error}</p>
                <Button onClick={fetchOrders} variant="link" className="mt-2 text-red-700">Tentar novamente</Button>
            </div>
        );
    }

    return (
        <div className="bg-transparent min-h-screen font-sans">
            {/* Tabs Header */}
            <div className="bg-white rounded-t-lg shadow-sm mb-4 sticky top-0 z-10">
                <div className="flex items-center overflow-x-auto no-scrollbar border-b border-gray-100">
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`px-6 py-4 text-sm font-medium whitespace-nowrap transition-colors relative ${
                                activeTab === tab.id 
                                ? 'text-theme-primary' 
                                : 'text-gray-600 hover:text-theme-primary'
                            } ${tab.id === 'canceled' ? 'ml-auto' : ''}`}
                        >
                            {tab.label}
                            {activeTab === tab.id && (
                                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-theme-primary mx-4 rounded-t-full" />
                            )}
                        </button>
                    ))}
                </div>

                {/* Search Bar */}
                <div className="p-4 flex flex-col sm:flex-row gap-3 bg-white">
                    <div className="flex-1 flex gap-0 shadow-sm rounded-md overflow-hidden border border-gray-200 focus-within:ring-1 focus-within:ring-theme-primary transition-shadow">
                        <input 
                            type="text" 
                            placeholder="ID do pedido ou nome do produto"
                            className="flex-1 px-4 py-2 text-sm outline-none text-gray-700 placeholder:text-gray-400"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        <button className="bg-theme-primary hover:bg-theme-primary-dark text-white px-4 flex items-center justify-center transition-colors">
                            <Search size={18} />
                        </button>
                    </div>
                    
                    <div className="sm:w-48 relative">
                        <button 
                            onClick={() => setIsTimeDropdownOpen(!isTimeDropdownOpen)}
                            className={`w-full border rounded-md px-3 py-2 text-sm text-gray-600 flex items-center justify-between bg-white cursor-pointer transition-colors ${isTimeDropdownOpen ? 'border-theme-primary ring-1 ring-theme-primary' : 'border-gray-200 hover:border-theme-primary'}`}
                        >
                            {timeOptions.find(opt => opt.id === timeFilter)?.label || 'Todo tempo'} 
                            <ChevronDown size={14} className={`transition-transform duration-200 ${isTimeDropdownOpen ? 'rotate-180' : ''}`} />
                        </button>
                        
                        {isTimeDropdownOpen && (
                            <div className="absolute top-full left-0 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg z-20 py-1 animate-in fade-in zoom-in-95 duration-100">
                                {timeOptions.map(option => (
                                    <button
                                        key={option.id}
                                        onClick={() => {
                                            setTimeFilter(option.id);
                                            setIsTimeDropdownOpen(false);
                                        }}
                                        className="w-full text-left px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 flex items-center justify-between group"
                                    >
                                        <span className={timeFilter === option.id ? 'text-theme-primary font-medium' : ''}>
                                            {option.label}
                                        </span>
                                        {timeFilter === option.id && (
                                            <Check size={14} className="text-theme-primary" />
                                        )}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Orders List */}
            <div className="space-y-4">
                {filteredOrders.length === 0 ? (
                    <div className="bg-white rounded-lg p-12 text-center shadow-sm">
                        <div className="bg-gray-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Package size={40} className="text-gray-300" />
                        </div>
                        <h3 className="text-lg font-medium text-gray-800">Nenhum pedido encontrado</h3>
                        <p className="text-gray-500 mt-1 text-sm">Tente mudar os filtros ou faça uma nova busca.</p>
                    </div>
                ) : (
                    filteredOrders.map(order => {
                        const status = getStatusInfo(order.status);
                        
                        return (
                            <div key={order.id} className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow duration-200">
                                {/* Order Header */}
                                <div className="px-6 py-4 border-b border-gray-50 flex flex-wrap items-center justify-between gap-4 bg-white">
                                    <div className="flex items-center gap-2">
                                        <h3 className={`font-bold text-lg ${status.color}`}>{status.label}</h3>
                                    </div>
                                    <div className="flex items-center gap-4 text-xs sm:text-sm text-gray-500">
                                        <span className="flex items-center gap-1">
                                            Pedido feito em: {formatDate(order.created_at)}
                                        </span>
                                        <span className="hidden sm:inline text-gray-300">|</span>
                                        <div className="flex items-center gap-1">
                                            <span>ID do pedido: <span className="font-bold text-gray-800">{order.transaction_id || order.id}</span></span>
                                            <button 
                                                onClick={() => handleCopyId(order.transaction_id || order.id)}
                                                className="text-blue-500 hover:text-blue-700 font-medium ml-1 text-xs uppercase"
                                            >
                                                Copiar
                                            </button>
                                        </div>
                                        <span className="hidden sm:inline text-gray-300">|</span>
                                        <button 
                                            onClick={() => setSelectedOrder(order)}
                                            className="flex items-center gap-1 font-bold text-gray-700 hover:text-theme-primary transition-colors"
                                        >
                                            Detalhes do pedido <ChevronRight size={14} />
                                        </button>
                                    </div>
                                </div>

                                {/* Order Items */}
                                <div className="p-6">
                                    {/* Items List */}
                                    <div className="space-y-6">
                                        {order.items && order.items.map((item, idx) => (
                                            <div key={idx} className="flex flex-col md:flex-row gap-6">
                                                {/* Image */}
                                                <div className="w-24 h-24 bg-gray-50 rounded-md overflow-hidden border border-gray-100 flex-shrink-0">
                                                    {item.images && item.images.length > 0 ? (
                                                        <img src={item.images[0]} alt={item.name} className="w-full h-full object-cover mix-blend-multiply" />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center text-gray-300">
                                                            <Package size={24} />
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Details */}
                                                <div className="flex-1 min-w-0">
                                                    <h4 className="font-medium text-gray-800 text-sm md:text-base line-clamp-2 leading-snug mb-1">
                                                        {item.name || `Produto #${item.product_id}`}
                                                    </h4>
                                                    {item.selected_color_name && (
                                                        <p className="text-xs text-gray-500 mb-1">Cor: {item.selected_color_name}</p>
                                                    )}
                                                    <p className="text-gray-500 text-sm mb-2">{formatCurrency(item.price_snapshot)} <span className="text-gray-400">x{item.quantity}</span></p>
                                                    <div className="flex items-center gap-3 text-xs text-green-600 font-medium">
                                                        <span>Envio: {order.shipping_method || 'Entrega rápida'}</span>
                                                    </div>
                                                </div>

                                                {/* Total & Actions */}
                                                <div className="flex flex-col items-end gap-3 min-w-[200px]">
                                                    <div className="text-right mb-2">
                                                        <span className="text-sm text-gray-500 mr-2">Total:</span>
                                                        <span className="text-xl font-bold text-gray-800">
                                                            {formatCurrency(item.price_snapshot * item.quantity)}
                                                        </span>
                                                    </div>
                                                    
                                                    <div className="flex flex-col gap-2 w-full sm:w-auto">
                                                        {status.label === 'Concluído' && (
                                                            <button className="px-6 py-2 bg-theme-primary hover:bg-theme-primary-dark text-white text-sm font-bold rounded-full transition-colors shadow-sm hover:shadow">
                                                                Escrever um comentário
                                                            </button>
                                                        )}
                                                        
                                                        <button 
                                                            onClick={() => handleBuyAgain([item])}
                                                            className={`px-6 py-2 text-sm font-bold rounded-full transition-colors ${
                                                                status.label !== 'Concluído' 
                                                                ? 'bg-theme-primary text-white hover:bg-theme-primary-dark' 
                                                                : 'bg-white border border-gray-300 text-gray-700 hover:border-theme-primary hover:text-theme-primary'
                                                            }`}
                                                        >
                                                            {status.label === 'Concluído' ? 'Adicionar ao Carrinho' : 'Comprar Novamente'}
                                                        </button>

                                                        {/* Optional Delete Button */}
                                                        {/* <button className="px-6 py-2 border border-gray-200 hover:bg-gray-50 text-gray-500 text-sm font-medium rounded-full transition-colors">
                                                            Deletar
                                                        </button> */}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {/* Order Details Modal */}
            <AnimatePresence>
                {selectedOrder && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                        <motion.div 
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col"
                        >
                            {/* Modal Header */}
                            <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-white sticky top-0 z-10">
                                <div>
                                    <h2 className="text-xl font-black text-gray-800">Detalhes do Pedido</h2>
                                    <p className="text-sm text-gray-500">#{selectedOrder.transaction_id || selectedOrder.id} • {formatDate(selectedOrder.created_at)}</p>
                                </div>
                                <button 
                                    onClick={() => handleBuyAgain(selectedOrder.items)}
                                    className="inline-flex items-center justify-center text-sm ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 px-4 py-2 bg-theme-primary hover:bg-theme-primary-dark text-white font-bold h-10 rounded-xl shadow-sm"
                                >
                                    Comprar Novamente
                                </button>
                            </div>

                            {/* Modal Content */}
                            <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
                                {/* Status & Progress */}
                                {(() => {
                                    const theme = getStatusTheme(selectedOrder.status);
                                    return (
                                        <div className={`${theme.bg} rounded-2xl p-6 border ${theme.border}`}>
                                            <div className="flex items-center gap-4 mb-4">
                                                <div className={`w-12 h-12 ${theme.iconBg} rounded-full flex items-center justify-center text-white`}>
                                                    {React.createElement(getStatusInfo(selectedOrder.status).icon, { size: 24 })}
                                                </div>
                                                <div>
                                                    <p className={`text-sm ${theme.text} font-bold uppercase tracking-wider`}>Status Atual</p>
                                                    <h3 className={`text-xl font-black ${theme.title}`}>{getStatusInfo(selectedOrder.status).label}</h3>
                                                </div>
                                            </div>
                                            {/* Simple Progress Bar */}
                                            <div className={`relative h-2 ${theme.barBg} rounded-full overflow-hidden`}>
                                                <div 
                                                    className={`absolute top-0 left-0 h-full ${theme.barFill} transition-all duration-500`}
                                                    style={{ 
                                                        width: selectedOrder.status === 'pending' ? '20%' : 
                                                               (selectedOrder.status === 'paid' || selectedOrder.status === 'approved') ? '50%' :
                                                               selectedOrder.status === 'shipped' ? '80%' :
                                                               selectedOrder.status === 'delivered' ? '100%' : 
                                                               ['canceled', 'cancel_approved', 'rejected', 'refunded'].includes(selectedOrder.status) ? '100%' : '0%'
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })()}

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    {/* Delivery Info */}
                                    <div className="space-y-4">
                                        <h4 className="font-bold text-gray-800 flex items-center gap-2">
                                            <MapPin size={18} className="text-theme-primary" />
                                            Informações de Entrega
                                        </h4>
                                        <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                                            {selectedOrder.shipping_method === 'Retirada em loja' ? (
                                                <div className="space-y-2">
                                                    <p className="font-bold text-gray-800">Retirada em Loja</p>
                                                    <p className="text-sm text-gray-600 italic">Você escolheu retirar seu pedido em nossa loja física.</p>
                                                </div>
                                            ) : (
                                                <div className="space-y-1">
                                                    {selectedOrder.street ? (
                                                        <>
                                                            <p className="font-bold text-gray-800">{selectedOrder.street}, {selectedOrder.number}</p>
                                                            {selectedOrder.complement && <p className="text-sm text-gray-600">{selectedOrder.complement}</p>}
                                                            <p className="text-sm text-gray-600">{selectedOrder.neighborhood}</p>
                                                            <p className="text-sm text-gray-600">{selectedOrder.city} - {selectedOrder.state}</p>
                                                            <p className="text-sm text-gray-600">{selectedOrder.zip_code}</p>
                                                        </>
                                                    ) : (
                                                        <p className="text-sm text-gray-500 italic">Endereço não disponível para este pedido antigo.</p>
                                                    )}
                                                    <div className="mt-3 pt-3 border-t border-gray-200">
                                                        <div className="grid grid-cols-2 gap-4">
                                                            <div>
                                                                <p className="text-xs text-gray-500 uppercase font-bold mb-1">Método de Envio</p>
                                                                <p className="text-sm font-medium text-gray-800">{selectedOrder.shipping_method || 'Envio Padrão'}</p>
                                                            </div>
                                                            <div>
                                                                <p className="text-xs text-gray-500 uppercase font-bold mb-1">Status da Entrega</p>
                                                                <div className="flex items-center gap-2">
                                                                    {React.createElement(getStatusInfo(selectedOrder.status).icon, { size: 14, className: getStatusInfo(selectedOrder.status).color })}
                                                                    <p className={`text-sm font-medium ${getStatusInfo(selectedOrder.status).color}`}>
                                                                        {getStatusInfo(selectedOrder.status).label}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        {selectedOrder.shipping_cost > 0 && (
                                                            <div className="mt-2">
                                                                <p className="text-xs text-gray-500 uppercase font-bold mb-1">CUSTO DO ENVIO</p>
                                                                <p className="text-sm font-medium text-gray-800">{formatCurrency(selectedOrder.shipping_cost)}</p>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Payment Info */}
                                    <div className="space-y-4">
                                        <h4 className="font-bold text-gray-800 flex items-center gap-2">
                                            <CreditCard size={18} className="text-theme-primary" />
                                            Pagamento
                                        </h4>
                                        <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                                            <div className="space-y-3">
                                                <div className="flex justify-between items-center">
                                                    <p className="text-sm text-gray-600">Método:</p>
                                                    <p className="text-sm font-bold text-gray-800 uppercase">{selectedOrder.payment_method || 'Não informado'}</p>
                                                </div>
                                                <div className="flex justify-between items-center">
                                                    <p className="text-sm text-gray-600">Status:</p>
                                                    <p className={`text-sm font-bold ${
                                                        ['approved', 'succeeded'].includes(selectedOrder.latest_payment_status?.toLowerCase()) ? 'text-green-600' : 
                                                        ['cancelled', 'canceled', 'failed'].includes(selectedOrder.latest_payment_status?.toLowerCase()) ? 'text-red-600' :
                                                        'text-orange-600'
                                                    }`}>
                                                        {getPaymentStatusLabel(selectedOrder.latest_payment_status)}
                                                    </p>
                                                </div>
                                                {selectedOrder.transaction_id && (
                                                    <div className="flex justify-between items-center">
                                                        <p className="text-sm text-gray-600">Transação:</p>
                                                        <p className="text-xs font-mono text-gray-500">{selectedOrder.transaction_id}</p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Order Items */}
                                <div className="space-y-4">
                                    <h4 className="font-bold text-gray-800 flex items-center gap-2">
                                        <Package size={18} className="text-theme-primary" />
                                        Itens do Pedido
                                    </h4>
                                    <div className="border border-gray-100 rounded-2xl overflow-hidden">
                                        <table className="w-full text-left">
                                            <thead className="bg-gray-50 text-xs uppercase font-bold text-gray-500">
                                                <tr>
                                                    <th className="px-4 py-3">Produto</th>
                                                    <th className="px-4 py-3 text-center">Qtd</th>
                                                    <th className="px-4 py-3 text-right">Preço</th>
                                                    <th className="px-4 py-3 text-right">Total</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100">
                                                {selectedOrder.items?.map((item, idx) => (
                                                    <tr key={idx} className="text-sm">
                                                        <td className="px-4 py-4">
                                                            <div className="flex items-center gap-4">
                                                                <div className="w-20 h-20 rounded-lg bg-gray-50 border border-gray-100 p-1 shrink-0">
                                                                    <img src={item.images?.[0]} alt="" className="w-full h-full object-contain mix-blend-multiply" />
                                                                </div>
                                                                <div className="flex flex-col gap-1">
                                                                    <span className="font-medium text-gray-800 line-clamp-2">{item.name}</span>
                                                                    {item.selected_color_name && (
                                                                        <span className="text-xs text-gray-500">Cor: {item.selected_color_name}</span>
                                                                    )}
                                                                    {['delivered', 'completed', 'entregue'].includes(selectedOrder.status?.toLowerCase()) && (
                                                                        <button 
                                                                            onClick={() => {
                                                                                setProductToReview(item);
                                                                                setReviewModalOpen(true);
                                                                            }}
                                                                            className="flex items-center gap-1.5 text-xs font-black text-theme-primary hover:text-theme-primary-dark uppercase tracking-tighter w-fit bg-theme-primary/10 px-2 py-1 rounded-md transition-all active:scale-95"
                                                                        >
                                                                            <Star size={12} className="fill-theme-primary" />
                                                                            Avaliar Produto
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-4 text-center font-medium text-gray-600">x{item.quantity}</td>
                                                        <td className="px-4 py-4 text-right text-gray-600">{formatCurrency(item.price_snapshot)}</td>
                                                        <td className="px-4 py-4 text-right font-bold text-gray-800">{formatCurrency(item.price_snapshot * item.quantity)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                {/* Order Summary */}
                                <div className="bg-gray-50 rounded-2xl p-6 space-y-3">
                                    <div className="flex justify-between text-sm text-gray-600">
                                        <span>Subtotal</span>
                                        <span>{formatCurrency(selectedOrder.subtotal_amount || (selectedOrder.total_amount - (selectedOrder.shipping_cost || 0)))}</span>
                                    </div>
                                    <div className="flex justify-between text-sm text-gray-600">
                                        <span>Frete ({selectedOrder.shipping_method})</span>
                                        <span>{formatCurrency(selectedOrder.shipping_cost || 0)}</span>
                                    </div>
                                    {selectedOrder.discount_amount > 0 && (
                                        <div className="flex justify-between text-sm text-green-600">
                                            <span>Desconto</span>
                                            <span>- {formatCurrency(selectedOrder.discount_amount)}</span>
                                        </div>
                                    )}
                                    {selectedOrder.cashback_used > 0 && (
                                        <div className="flex justify-between text-sm text-theme-primary">
                                            <span>Cashback utilizado</span>
                                            <span>- {formatCurrency(selectedOrder.cashback_used)}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between items-center pt-3 border-t border-gray-200">
                                        <span className="font-black text-gray-800 text-lg uppercase">Total</span>
                                        <span className="font-black text-theme-primary-dark text-2xl">{formatCurrency(selectedOrder.total_amount)}</span>
                                    </div>
                                    
                                    {selectedOrder.cashback_earned > 0 && (
                                        <div className="mt-3 pt-3 border-t border-gray-200 border-dashed">
                                            <div className="flex justify-between items-center text-sm text-green-600 font-bold bg-green-50 p-3 rounded-lg">
                                                <span className="flex items-center gap-2">
                                                    <Wallet size={16} />
                                                    Você ganhou de volta
                                                </span>
                                                <span>{formatCurrency(selectedOrder.cashback_earned)}</span>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Modal Footer */}
                            <div className="p-6 border-t border-gray-100 bg-gray-50 flex flex-col sm:flex-row gap-3 justify-end">
                                {['pending', 'paid', 'approved', 'created'].includes(selectedOrder.status) && (
                                    <Button 
                                        onClick={() => initiateCancel(selectedOrder)}
                                        className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 font-bold h-10 text-sm rounded-xl px-4 sm:mr-auto"
                                    >
                                        Cancelar Pedido
                                    </Button>
                                )}
                                <Button 
                                    variant="outline"
                                    onClick={() => setSelectedOrder(null)}
                                    className="border-gray-200 text-gray-600 hover:bg-white h-10 rounded-xl px-6"
                                >
                                    Fechar
                                </Button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Cancel Modal */}
            <AnimatePresence>
                {cancelModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                        <motion.div 
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
                        >
                            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                                <h3 className="text-lg font-bold text-gray-800">Cancelar Pedido</h3>
                                <button onClick={() => setCancelModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                                    <X size={20} className="text-gray-400" />
                                </button>
                            </div>
                            
                            <div className="p-6 space-y-4">
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-gray-700">Por que deseja cancelar?</label>
                                    <select 
                                        value={cancelReason}
                                        onChange={(e) => setCancelReason(e.target.value)}
                                        className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-theme-primary focus:border-transparent outline-none bg-white"
                                    >
                                        <option value="">Selecione um motivo...</option>
                                        {CANCELLATION_REASONS.map(reason => (
                                            <option key={reason.code} value={reason.code}>{reason.label}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-gray-700">Comentários adicionais (opcional)</label>
                                    <textarea 
                                        value={cancelDescription}
                                        onChange={(e) => setCancelDescription(e.target.value)}
                                        placeholder="Conte-nos mais detalhes sobre o motivo do cancelamento..."
                                        className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-theme-primary focus:border-transparent outline-none min-h-[100px] resize-none"
                                    />
                                </div>

                                <div className="bg-orange-50 p-4 rounded-xl flex gap-3 text-orange-800 text-sm">
                                    <AlertCircle size={20} className="shrink-0" />
                                    <p>O estorno do valor pago será processado conforme a forma de pagamento original. Cupons e cashback utilizados serão revertidos.</p>
                                </div>
                            </div>

                            <div className="p-6 border-t border-gray-100 bg-gray-50 flex gap-3">
                                <Button 
                                    onClick={() => setCancelModalOpen(false)}
                                    variant="outline"
                                    className="flex-1 border-gray-200 h-12 rounded-xl"
                                >
                                    Voltar
                                </Button>
                                <Button 
                                    onClick={submitCancellation}
                                    className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold h-12 rounded-xl"
                                >
                                    Confirmar Cancelamento
                                </Button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
            {/* Review Modal */}
            {productToReview && (
                <ReviewModal 
                    isOpen={reviewModalOpen}
                    onClose={() => {
                        setReviewModalOpen(false);
                        setProductToReview(null);
                    }}
                    product={productToReview}
                    orderId={selectedOrder?.id}
                    onSuccess={(msg) => {
                        toast({
                            title: "Sucesso!",
                            description: msg,
                            variant: "success"
                        });
                    }}
                />
            )}
        </div>
    );
};

export default OrdersManager;
