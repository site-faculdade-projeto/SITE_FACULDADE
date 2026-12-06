import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Search, Plus, Trash2, Check, X, TrendingUp, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import HorizontalDragScrollArea from '@/components/ui/horizontal-drag-scroll-area';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/context/AuthContext';
import { matchesSearchText } from '@/lib/searchText';

const SearchTrendsManager = () => {
  const [trends, setTrends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTrend, setEditingTrend] = useState(null);
  const [formData, setFormData] = useState({
    term: '',
    count: 0,
    active: true
  });
  
  const [confirmDeleteTrend, setConfirmDeleteTrend] = useState(false);
  const [trendToDelete, setTrendToDelete] = useState(null);

  const { toast } = useToast();
  const { adminToken } = useAuth();

  const fetchTrends = async () => {
    try {
      if (!adminToken) {
         console.warn("Token de autenticação não encontrado.");
         // toast({ title: "Erro", description: "Sessão expirada. Faça login novamente.", variant: "destructive" });
         // return; // Deixa o erro 401 acontecer para tratar no catch
      }

      const response = await axios.get('/api/admin/search-trends', {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      if (response.data.success) {
        setTrends(response.data.trends);
      }
    } catch (error) {
      console.error('Erro ao buscar tendências:', error.response || error);
      // Fallback para rota pública em caso de erro de permissão (apenas para visualização)
      if (error.response && (error.response.status === 401 || error.response.status === 403)) {
          try {
            const publicResponse = await axios.get('/api/search/trends');
            if (publicResponse.data.success) {
                setTrends(publicResponse.data.trends);
                toast({
                    title: "Aviso",
                    description: "Visualizando modo somente leitura (permissão de admin pendente).",
                    variant: "warning"
                });
                return;
            }
          } catch (e) {
             console.error('Erro no fallback:', e);
          }
      }
      
      toast({
        title: "Erro",
        description: "Não foi possível carregar as tendências. Verifique se você está logado como administrador.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrends();
  }, []);

  const handleOpenModal = (trend = null) => {
    if (trend) {
      setEditingTrend(trend);
      setFormData({
        term: trend.term,
        count: trend.count,
        active: trend.active === 1 || trend.active === true
      });
    } else {
      setEditingTrend(null);
      setFormData({
        term: '',
        count: 0,
        active: true
      });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingTrend(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingTrend) {
        await axios.put(`/api/admin/search-trends/${editingTrend.id}`, formData, {
          headers: { Authorization: `Bearer ${adminToken}` }
        });
        toast({ title: "Sucesso", description: "Tendência atualizada com sucesso." });
      } else {
        await axios.post('/api/admin/search-trends', formData, {
          headers: { Authorization: `Bearer ${adminToken}` }
        });
        toast({ title: "Sucesso", description: "Tendência criada com sucesso." });
      }
      fetchTrends();
      handleCloseModal();
    } catch (error) {
      console.error('Erro ao salvar tendência:', error);
      toast({
        title: "Erro",
        description: "Erro ao salvar a tendência.",
        variant: "destructive"
      });
    }
  };

  const handleDelete = (trend) => {
    setTrendToDelete(trend);
    setConfirmDeleteTrend(true);
  };

  const handleConfirmDeleteTrend = async () => {
    if (!trendToDelete) return;

    try {
      await axios.delete(`/api/admin/search-trends/${trendToDelete.id}`, {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      toast({ title: "Sucesso", description: "Tendência removida com sucesso." });
      fetchTrends();
      setConfirmDeleteTrend(false);
      setTrendToDelete(null);
    } catch (error) {
      console.error('Erro ao excluir tendência:', error);
      toast({
        title: "Erro",
        description: "Erro ao excluir a tendência.",
        variant: "destructive"
      });
    }
  };

  const filteredTrends = trends.filter(trend => 
    matchesSearchText(trend.term, searchTerm)
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2 dark:text-gray-100">
            <TrendingUp className="w-6 h-6 text-theme-primary" />
            Tendências de Busca
          </h2>
          <p className="text-gray-500 dark:text-gray-400">Gerencie os termos sugeridos na barra de busca</p>
        </div>
        <Button onClick={() => handleOpenModal()} className="bg-theme-primary hover:bg-theme-primary/90">
          <Plus className="w-4 h-4 mr-2" />
          Nova Tendência
        </Button>
      </div>

      <div className="flex items-center space-x-4 bg-white p-4 rounded-xl shadow-sm border border-gray-100 dark:bg-gray-900 dark:border-gray-800">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 dark:text-gray-500" />
          <Input 
            placeholder="Buscar tendência..." 
            className="pl-10 dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden shadow-sm dark:bg-gray-900 dark:border-gray-800 w-full max-w-full">
        <HorizontalDragScrollArea className="custom-scrollbar w-full">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead className="bg-gray-50 border-b border-gray-100 dark:bg-gray-950 dark:border-gray-800">
              <tr>
                <th className="p-4 font-medium text-gray-500 dark:text-gray-400">Termo</th>
                <th className="p-4 font-medium text-gray-500 dark:text-gray-400">Contagem (Popularidade)</th>
                <th className="p-4 font-medium text-gray-500 dark:text-gray-400">Status</th>
                <th className="p-4 font-medium text-gray-500 text-right dark:text-gray-400">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {loading ? (
                <tr>
                  <td colSpan="4" className="p-8 text-center text-gray-500 dark:text-gray-400">Carregando...</td>
                </tr>
              ) : filteredTrends.length === 0 ? (
                <tr>
                  <td colSpan="4" className="p-8 text-center text-gray-500 dark:text-gray-400">Nenhuma tendência encontrada.</td>
                </tr>
              ) : (
                filteredTrends.map((trend) => (
                  <tr key={trend.id} className="hover:bg-gray-50 transition-colors group/row dark:hover:bg-gray-800">
                    <td className="p-4 font-medium text-gray-900 dark:text-gray-100">
                      <div 
                        className="cursor-pointer flex items-center gap-2 group"
                        onClick={() => handleOpenModal(trend)}
                      >
                        <span className="group-hover:text-theme-primary transition-colors dark:group-hover:text-theme-primary-light">{trend.term}</span>
                      </div>
                    </td>
                    <td className="p-4 text-gray-600 dark:text-gray-300">{trend.count}</td>
                    <td className="p-4">
                      {(trend.active === 1 || trend.active === true) ? (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-300">
                          <Check className="w-3 h-3 mr-1" /> Ativo
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-300">
                          Inativo
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-right space-x-2">
                      <Button variant="ghost" size="sm" onClick={() => handleDelete(trend)}>
                        <Trash2 className="w-4 h-4 text-red-600 dark:text-red-400" />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </HorizontalDragScrollArea>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200 dark:bg-gray-900">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50 dark:border-gray-800 dark:bg-gray-950">
              <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
                {editingTrend ? 'Editar Tendência' : 'Nova Tendência'}
              </h3>
              <button onClick={handleCloseModal} className="text-gray-400 hover:text-gray-600 transition-colors dark:text-gray-500 dark:hover:text-gray-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Termo de Busca</label>
                <Input 
                  required
                  value={formData.term}
                  onChange={(e) => setFormData({...formData, term: e.target.value})}
                  placeholder="Ex: Brinquedos Educativos"
                  className="focus:ring-theme-primary dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Contagem (Popularidade)</label>
                <Input 
                  type="number"
                  min="0"
                  value={formData.count}
                  onChange={(e) => setFormData({...formData, count: parseInt(e.target.value) || 0})}
                  className="focus:ring-theme-primary dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400">Quanto maior o número, mais acima aparecerá na lista.</p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Status</label>
                <select 
                  className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-theme-primary dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                  value={formData.active ? 'true' : 'false'}
                  onChange={(e) => setFormData({...formData, active: e.target.value === 'true'})}
                >
                  <option value="true">Ativo</option>
                  <option value="false">Inativo</option>
                </select>
              </div>

              <div className="pt-4 flex justify-end space-x-3">
                <Button type="button" variant="outline" onClick={handleCloseModal} className="dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800">Cancelar</Button>
                <Button type="submit" className="bg-theme-primary hover:bg-theme-primary/90">
                  {editingTrend ? 'Salvar Alterações' : 'Criar Tendência'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteTrend && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-6 animate-in zoom-in-95 duration-200 dark:bg-gray-900">
            <div className="flex items-center gap-4 text-red-600 dark:text-red-400">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center dark:bg-red-900/30">
                <Trash2 size={24} />
              </div>
              <div>
                <h3 className="text-xl font-black">Excluir tendência?</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Esta ação não poderá ser desfeita.</p>
              </div>
            </div>

            <div className="bg-red-50 p-4 rounded-2xl flex gap-3 border border-red-100 dark:bg-red-900/10 dark:border-red-900/30">
              <AlertTriangle className="text-red-600 shrink-0 dark:text-red-400" size={20} />
              <p className="text-xs text-red-700 leading-relaxed dark:text-red-300">
                Você está prestes a excluir a tendência {trendToDelete?.term ? `"${trendToDelete.term}"` : 'selecionada'}.
              </p>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                onClick={() => setConfirmDeleteTrend(false)}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                onClick={handleConfirmDeleteTrend}
              >
                Confirmar Exclusão
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchTrendsManager;
