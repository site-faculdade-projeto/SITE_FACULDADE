import React, { useState } from 'react';
import { Star, X, Camera, Send, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { Button } from './ui/button';

const ReviewModal = ({ isOpen, onClose, product, orderId, onSuccess }) => {
    const [rating, setRating] = useState(0);
    const [hover, setHover] = useState(0);
    const [title, setTitle] = useState('');
    const [comment, setComment] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const envApiBase = import.meta.env.VITE_API_URL;
    const browserFallbackApiBase = typeof window !== 'undefined'
        ? `${window.location.protocol}//${window.location.hostname}:5000`
        : 'http://localhost:5000';
    const apiBase = (envApiBase || browserFallbackApiBase).replace(/\/$/, '');

    const resolveImageUrl = (url) => {
        if (!url) return '';
        if (url.startsWith('data:')) return url;
        const normalizedUrl = url.replace(/^https?:\/\/(localhost|127\.0\.0\.1):5000/, apiBase);
        if (normalizedUrl !== url) return normalizedUrl;
        if (url.startsWith('http://') || url.startsWith('https://')) {
            return url;
        }
        return `${apiBase}${url}`;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (rating === 0) {
            setError('Por favor, selecione uma nota de 1 a 5 estrelas.');
            return;
        }
        if (comment.length < 20) {
            setError('O comentário deve ter pelo menos 20 caracteres.');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const token = localStorage.getItem('token');
            const response = await axios.post('/api/reviews', {
                product_id: product.id,
                order_id: orderId,
                rating,
                title,
                comment,
                media: [] // Media upload can be implemented later
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (response.data.success) {
                onSuccess(response.data.message);
                onClose();
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Erro ao enviar avaliação.');
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden"
            >
                {/* Header */}
                <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                    <h3 className="text-xl font-black text-gray-800 uppercase tracking-tight">Avaliar Produto</h3>
                    <button 
                        onClick={onClose} 
                        className="p-2 hover:bg-white rounded-xl transition-all shadow-sm hover:shadow-md border border-transparent hover:border-gray-100"
                    >
                        <X size={20} className="text-gray-400" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-8 space-y-6">
                    {/* Product Info */}
                    <div className="flex items-center gap-4 p-4 bg-primary-50 rounded-2xl border border-primary/20">
                        <div className="w-16 h-16 bg-white rounded-xl border border-primary/20 p-1 shrink-0">
                            <img src={resolveImageUrl(product.images?.[0] || product.image)} alt="" className="w-full h-full object-contain mix-blend-multiply" loading="lazy" />
                        </div>
                        <p className="font-bold text-gray-800 line-clamp-2 leading-tight">{product.name}</p>
                    </div>

                    {/* Star Rating */}
                    <div className="space-y-3 text-center">
                        <p className="text-sm font-black text-gray-500 uppercase tracking-widest">Sua nota</p>
                        <div className="flex justify-center gap-2">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                    key={star}
                                    type="button"
                                    onClick={() => setRating(star)}
                                    onMouseEnter={() => setHover(star)}
                                    onMouseLeave={() => setHover(0)}
                                    className="transition-transform active:scale-90"
                                >
                                    <Star 
                                        size={40} 
                                        className={`transition-colors duration-200 ${
                                            (hover || rating) >= star 
                                            ? 'fill-yellow-400 text-yellow-400' 
                                            : 'text-gray-200'
                                        }`} 
                                    />
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Inputs */}
                    <div className="space-y-4">
                        <div className="space-y-1">
                            <label className="text-xs font-black text-gray-500 uppercase tracking-widest ml-1">Título (Opcional)</label>
                            <input 
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Ex: Excelente produto!"
                                className="w-full px-5 py-4 bg-gray-50 border-2 border-transparent focus:border-primary focus:bg-white rounded-2xl transition-all outline-none font-medium text-gray-800"
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs font-black text-gray-500 uppercase tracking-widest ml-1">Seu Comentário</label>
                            <textarea 
                                value={comment}
                                onChange={(e) => setComment(e.target.value)}
                                rows={4}
                                placeholder="Conte o que achou do produto... (mínimo 20 caracteres)"
                                className="w-full px-5 py-4 bg-gray-50 border-2 border-transparent focus:border-primary focus:bg-white rounded-2xl transition-all outline-none font-medium text-gray-800 resize-none"
                            />
                        </div>
                    </div>

                    {error && (
                        <div className="p-4 bg-red-50 text-red-600 rounded-2xl text-sm font-bold border border-red-100 flex items-center gap-2">
                            <X size={16} />
                            {error}
                        </div>
                    )}

                    <Button 
                        type="submit"
                        disabled={loading}
                        className="w-full py-7 btn-primary font-black text-lg rounded-2xl shadow-lg shadow-primary/30 transition-all flex items-center justify-center gap-3"
                    >
                        {loading ? (
                            <Loader2 className="animate-spin" />
                        ) : (
                            <>
                                <Send size={20} />
                                ENVIAR AVALIAÇÃO
                            </>
                        )}
                    </Button>
                </form>
            </motion.div>
        </div>
    );
};

export default ReviewModal;
