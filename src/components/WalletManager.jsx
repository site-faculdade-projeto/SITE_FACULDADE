import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import { 
    Wallet, 
    History, 
    TrendingUp, 
    AlertCircle, 
    Clock,
    CheckCircle,
    XCircle,
    ArrowUpRight,
    ArrowDownLeft
} from 'lucide-react';
import { motion } from 'framer-motion';

const WalletManager = () => {
    const { user } = useAuth();
    const [wallet, setWallet] = useState({
        balance_available: 0,
        balance_pending: 0,
        expiring_amount: 0,
        next_expiry_date: null
    });
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (user) {
            fetchWalletData();
        }
    }, [user]);

    const fetchWalletData = async () => {
        try {
            setLoading(true);
            // Fetch wallet summary
            const walletResponse = await axios.get(`/api/wallet?user_id=${user.id}`);
            if (walletResponse.data.success) {
                setWallet(walletResponse.data.wallet);
            }

            // Fetch transactions
            const transactionsResponse = await axios.get(`/api/wallet/transactions?user_id=${user.id}`);
            if (transactionsResponse.data.success) {
                setTransactions(transactionsResponse.data.transactions);
            }
        } catch (error) {
            console.error('Error fetching wallet data:', error);
        } finally {
            setLoading(false);
        }
    };

    const formatCurrency = (value) => {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(value);
    };

    const formatDate = (dateString) => {
        if (!dateString) return '-';
        return new Date(dateString).toLocaleDateString('pt-BR', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center py-20">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-theme-primary"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-theme-primary/10 rounded-full">
                    <Wallet className="w-6 h-6 text-theme-primary" />
                </div>
                <div>
                    <h2 className="text-2xl font-bold text-gray-800">Minha Carteira</h2>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Available Balance */}
                <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-gradient-to-br from-theme-primary to-theme-secondary rounded-2xl p-6 text-white shadow-lg relative overflow-hidden"
                >
                    <div className="relative z-10">
                        <p className="text-white/90 text-sm font-medium mb-1">Saldo Disponível</p>
                        <h3 className="text-3xl font-black mb-4">{formatCurrency(wallet.balance_available)}</h3>
                        <div className="flex items-center gap-2 text-xs bg-white/20 w-fit px-3 py-1 rounded-full backdrop-blur-sm">
                            <CheckCircle size={12} />
                            <span>Pronto para usar</span>
                        </div>
                    </div>
                    <div className="absolute right-0 bottom-0 opacity-10 transform translate-x-1/4 translate-y-1/4">
                        <Wallet size={120} />
                    </div>
                </motion.div>

                {/* Pending Balance */}
                <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm"
                >
                    <div className="flex items-start justify-between mb-4">
                        <div className="p-2 bg-orange-50 rounded-lg">
                            <Clock className="w-5 h-5 text-orange-500" />
                        </div>
                    </div>
                    <p className="text-gray-500 text-sm font-medium mb-1">Saldo Pendente</p>
                    <h3 className="text-2xl font-bold text-gray-800">{formatCurrency(wallet.balance_pending)}</h3>
                    <p className="text-xs text-gray-400 mt-2">Aguardando aprovação de pedidos</p>
                </motion.div>

                {/* Expiring Soon */}
                <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm"
                >
                    <div className="flex items-start justify-between mb-4">
                        <div className="p-2 bg-red-50 rounded-lg">
                            <AlertCircle className="w-5 h-5 text-red-500" />
                        </div>
                    </div>
                    <p className="text-gray-500 text-sm font-medium mb-1">Expira em breve</p>
                    <h3 className="text-2xl font-bold text-gray-800">{formatCurrency(wallet.expiring_amount || 0)}</h3>
                    {wallet.next_expiry_date ? (
                        <p className="text-xs text-red-500 mt-2 font-medium">
                            Vence em {formatDate(wallet.next_expiry_date)}
                        </p>
                    ) : (
                        <p className="text-xs text-green-600 mt-2">Nenhum vencimento próximo</p>
                    )}
                </motion.div>
            </div>

            {/* Transaction History */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-gray-50 flex items-center justify-between">
                    <h3 className="font-bold text-gray-800 flex items-center gap-2">
                        <History className="w-5 h-5 text-theme-primary" />
                        Histórico de Transações
                    </h3>
                </div>
                
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                            <tr>
                                <th className="px-6 py-4 text-left">Data</th>
                                <th className="px-6 py-4 text-left">Pedido</th>
                                <th className="px-6 py-4 text-left">Tipo</th>
                                <th className="px-6 py-4 text-right">Valor</th>
                                <th className="px-6 py-4 text-center">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {transactions.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-12 text-center text-gray-500">
                                        Nenhuma transação encontrada.
                                    </td>
                                </tr>
                            ) : (
                                transactions.map((tx) => (
                                    <tr key={tx.id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-6 py-4 text-sm text-gray-600">
                                            {formatDate(tx.created_at)}
                                        </td>
                                        <td className="px-6 py-4 text-sm font-medium text-gray-800">
                                            {tx.order_id ? `#${tx.order_id}` : '-'}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2 text-sm">
                                                {tx.type === 'CREDIT' ? (
                                                    <div className="flex items-center gap-1 text-green-600 font-medium">
                                                        <ArrowDownLeft size={14} />
                                                        Crédito
                                                    </div>
                                                ) : tx.type === 'DEBIT' ? (
                                                    <div className="flex items-center gap-1 text-red-600 font-medium">
                                                        <ArrowUpRight size={14} />
                                                        Uso
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center gap-1 text-gray-500">
                                                        <XCircle size={14} />
                                                        Expirado
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                        <td className={`px-6 py-4 text-right font-bold text-sm ${
                                            tx.type === 'CREDIT' ? 'text-green-600' : 
                                            tx.type === 'DEBIT' ? 'text-red-600' : 'text-gray-500'
                                        }`}>
                                            {tx.type === 'DEBIT' || tx.type === 'EXPIRE' ? '-' : '+'}
                                            {formatCurrency(Math.abs(tx.amount))}
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                                tx.status === 'AVAILABLE' ? 'bg-green-100 text-green-800' :
                                                tx.status === 'PENDING' ? 'bg-orange-100 text-orange-800' :
                                                tx.status === 'USED' ? 'bg-blue-100 text-blue-800' :
                                                'bg-gray-100 text-gray-800'
                                            }`}>
                                                {tx.status === 'AVAILABLE' ? 'Disponível' :
                                                 tx.status === 'PENDING' ? 'Pendente' :
                                                 tx.status === 'USED' ? 'Usado' : 'Expirado'}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default WalletManager;
