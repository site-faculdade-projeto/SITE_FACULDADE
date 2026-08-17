import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Star, CheckCircle, XCircle, Trash2, Search, 
  Filter, MessageSquare, ExternalLink, Clock, AlertCircle,
  Eye, Image as ImageIcon
} from 'lucide-react';
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { matchesSearchText } from '@/lib/searchText';

const ReviewsManager = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const { toast } = useToast();

  useEffect(() => {
    fetchReviews();
  }, []);

  const fetchReviews = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/admin/reviews');
      if (response.data.success) {
        setReviews(response.data.reviews);
      }
    } catch (error) {
      console.error('Erro ao buscar avaliações:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar as avaliações.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleModerate = async (id, status) => {
    try {
      const response = await axios.patch(`/api/admin/reviews/${id}`, { status });
      if (response.data.success) {
        toast({
          title: "Sucesso!",
          description: `Avaliação ${status === 'APPROVED' ? 'aprovada' : 'rejeitada'} com sucesso.`,
          variant: "success"
        });
        fetchReviews();
      }
    } catch (error) {
      console.error('Erro ao moderar avaliação:', error);
      toast({
        title: "Erro",
        description: "Erro ao processar moderação.",
        variant: "destructive"
      });
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Tem certeza que deseja excluir esta avaliação permanentemente?')) return;

    try {
      const response = await axios.delete(`/api/admin/reviews/${id}`);
      if (response.data.success) {
        toast({
          title: "Excluído",
          description: "Avaliação removida permanentemente.",
          variant: "success"
        });
        fetchReviews();
      }
    } catch (error) {
      console.error('Erro ao excluir avaliação:', error);
      toast({
        title: "Erro",
        description: "Erro ao excluir avaliação.",
        variant: "destructive"
      });
    }
  };

  const filteredReviews = reviews.filter(review => {
    const matchesSearch = 
      matchesSearchText(review.product_name, searchTerm) ||
      matchesSearchText(review.first_name, searchTerm) ||
      matchesSearchText(review.comment, searchTerm);
    
    const matchesStatus = statusFilter === 'ALL' || review.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm dark:bg-gray-900">
        <div>
          <h1 className="text-2xl font-black text-gray-900 uppercase tracking-tight dark:text-gray-100">Moderação de Avaliações</h1>
          <p className="text-sm text-gray-500 font-medium dark:text-gray-400">Gerencie e aprove os comentários dos seus clientes</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 dark:text-gray-500" />
            <input 
              type="text"
              placeholder="Buscar produto, cliente ou texto..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 bg-gray-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-theme-primary w-full sm:w-64 outline-none dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500"
            />
          </div>
          
          <div className="flex bg-gray-50 p-1 rounded-xl dark:bg-gray-950">
            {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-4 py-1.5 text-xs font-black rounded-lg transition-all ${
                  statusFilter === status 
                    ? 'bg-white text-theme-primary shadow-sm dark:bg-gray-900 dark:text-theme-primary' 
                    : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
                }`}
              >
                {status === 'ALL' ? 'TUDO' : 
                 status === 'PENDING' ? 'PENDENTES' : 
                 status === 'APPROVED' ? 'APROVADAS' : 'REJEITADAS'}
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
        ) : filteredReviews.length > 0 ? (
          filteredReviews.map((review) => (
            <div key={review.id} className="bg-white rounded-2xl shadow-sm overflow-hidden border border-transparent hover:border-theme-primary/20 transition-all dark:bg-gray-900 dark:border-gray-800 dark:hover:border-theme-primary/40">
              <div className="p-6">
                <div className="flex flex-col lg:flex-row gap-6">
                  <div className="lg:w-1/4 flex flex-col gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-16 h-16 bg-gray-50 rounded-xl border border-gray-100 p-1 shrink-0 dark:bg-gray-950 dark:border-gray-800">
                        <img src={review.product_image} alt="" className="w-full h-full object-contain mix-blend-multiply" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-gray-900 line-clamp-1 dark:text-gray-100">{review.product_name}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">ID: #{review.product_id}</p>
                      </div>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-xl border border-gray-100 dark:bg-gray-950 dark:border-gray-800">
                      <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1 dark:text-gray-500">CLIENTE</p>
                      <p className="text-sm font-bold text-gray-800 dark:text-gray-100">{review.first_name} {review.last_name}</p>
                      <p className="text-xs text-gray-500 truncate dark:text-gray-400">{review.email}</p>
                    </div>
                  </div>

                  <div className="flex-1 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="flex text-yellow-400">
                          {[...Array(5)].map((_, i) => (
                            <Star key={i} size={16} className={i < review.rating ? 'fill-current' : 'text-gray-200'} />
                          ))}
                        </div>
                        {review.status === 'PENDING' && (
                          <span className="flex items-center gap-1 text-[10px] font-black text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full uppercase tracking-widest border border-orange-100 dark:bg-orange-900/20 dark:border-orange-800 dark:text-orange-300">
                            <Clock size={10} />
                            Aguardando
                          </span>
                        )}
                        {review.status === 'APPROVED' && (
                          <span className="flex items-center gap-1 text-[10px] font-black text-green-600 bg-green-50 px-2 py-0.5 rounded-full uppercase tracking-widest border border-green-100 dark:bg-green-900/20 dark:border-green-800 dark:text-green-300">
                            <CheckCircle size={10} />
                            Aprovada
                          </span>
                        )}
                        {review.status === 'REJECTED' && (
                          <span className="flex items-center gap-1 text-[10px] font-black text-red-600 bg-red-50 px-2 py-0.5 rounded-full uppercase tracking-widest border border-red-100 dark:bg-red-900/20 dark:border-red-800 dark:text-red-300">
                            <XCircle size={10} />
                            Rejeitada
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-gray-400 font-medium dark:text-gray-500">
                        {new Date(review.created_at).toLocaleString('pt-BR')}
                      </span>
                    </div>

                    <div>
                      <h4 className="font-black text-gray-900 mb-1 dark:text-gray-100">{review.title}</h4>
                      <p className="text-gray-600 text-sm leading-relaxed dark:text-gray-300">{review.comment}</p>
                    </div>

                    {review.media && review.media.length > 0 && (
                      <div className="flex gap-2">
                        {review.media.map((item, idx) => (
                          <div key={idx} className="relative group w-20 h-20 rounded-xl overflow-hidden border border-gray-100 bg-gray-50 dark:bg-gray-950 dark:border-gray-800">
                            <img src={item.url} alt="" className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <ImageIcon className="text-white w-5 h-5" />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="lg:w-48 flex flex-col gap-2">
                    {review.status === 'PENDING' ? (
                      <>
                        <Button 
                          onClick={() => handleModerate(review.id, 'APPROVED')}
                          className="bg-green-600 hover:bg-green-700 text-white font-black text-xs h-10 rounded-xl flex items-center justify-center gap-2"
                        >
                          <CheckCircle size={14} />
                          APROVAR
                        </Button>
                        <Button 
                          variant="outline"
                          onClick={() => handleModerate(review.id, 'REJECTED')}
                          className="border-red-200 text-red-600 hover:bg-red-50 font-black text-xs h-10 rounded-xl flex items-center justify-center gap-2 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-900/20"
                        >
                          <XCircle size={14} />
                          REJEITAR
                        </Button>
                      </>
                    ) : (
                      <Button 
                        variant="ghost"
                        onClick={() => handleModerate(review.id, 'PENDING')}
                        className="text-gray-500 hover:text-gray-700 font-bold text-xs h-10 rounded-xl flex items-center justify-center gap-2 dark:text-gray-300 dark:hover:text-gray-100"
                      >
                        <Clock size={14} />
                        VOLTAR PARA PENDENTE
                      </Button>
                    )}
                    <div className="mt-auto pt-4 flex gap-2">
                      <Button 
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(review.id)}
                        className="text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl ml-auto dark:text-gray-500 dark:hover:bg-red-900/20"
                      >
                        <Trash2 size={18} />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl shadow-sm border-2 border-dashed border-gray-200 dark:bg-gray-900 dark:border-gray-800">
            <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4 dark:bg-gray-950">
              <MessageSquare className="w-10 h-10 text-gray-300 dark:text-gray-500" />
            </div>
            <h3 className="text-xl font-black text-gray-900 uppercase dark:text-gray-100">Nenhuma avaliação encontrada</h3>
            <p className="text-gray-500 text-sm dark:text-gray-400">Tente ajustar seus filtros ou busca.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReviewsManager;
