import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Trash2, Edit, AlertTriangle, X, Check, Save, Loader2, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { useData } from '@/context/DataContext';

const CategoryManager = () => {
  const { categories, fetchCategories } = useData();
  const { toast } = useToast();
  
  const [loading, setLoading] = useState(false);
  const [newCategory, setNewCategory] = useState({ name: '' });
  const [isCreating, setIsCreating] = useState(false);
  const [statusLoadingId, setStatusLoadingId] = useState(null);
  
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  
  // Deletion state
  const [deleteConfirmation, setDeleteConfirmation] = useState(null); // { category, inUse, count }

  useEffect(() => {
    fetchCategories();
  }, []);
  
  const handleNameChange = (e) => {
    const name = e.target.value;
    setNewCategory({ name });
  };

  const handleUpdate = async (categoryId) => {
    if (!editName || !editName.trim()) return;

    setLoading(true);
    try {
      await axios.put(`/api/products/categories/${categoryId}`, { name: editName.trim() });
      toast({ title: "Sucesso", description: "Categoria atualizada com sucesso!" });
      setEditingId(null);
      setEditName('');
      fetchCategories();
    } catch (error) {
      toast({
        title: "Erro",
        description: error.response?.data?.message || "Erro ao atualizar categoria.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!newCategory.name) return;
    
    setLoading(true);
    try {
      await axios.post('/api/products/categories', { name: newCategory.name });
      toast({ title: "Sucesso", description: "Categoria criada com sucesso!" });
      setNewCategory({ name: '' });
      setIsCreating(false);
      fetchCategories();
    } catch (error) {
      toast({ 
        title: "Erro", 
        description: error.response?.data?.message || "Erro ao criar categoria.", 
        variant: "destructive" 
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = async (category) => {
    try {
      // Check usage
      const response = await axios.get(`/api/products/categories/check-usage/${category.slug}`);
      
      setDeleteConfirmation({
        category,
        inUse: response.data.inUse,
        count: response.data.count
      });
      
    } catch (error) {
      console.error(error);
      toast({ title: "Erro", description: "Erro ao verificar categoria.", variant: "destructive" });
    }
  };

  const confirmDelete = async () => {
    if (!deleteConfirmation || !deleteConfirmation.category) return;
    
    setLoading(true);
    try {
      await axios.delete(`/api/products/categories/${deleteConfirmation.category.id}`);
      toast({ title: "Sucesso", description: "Categoria excluída com sucesso!" });
      setDeleteConfirmation(null);
      fetchCategories();
    } catch (error) {
      toast({ 
        title: "Erro", 
        description: error.response?.data?.message || "Erro ao excluir categoria.", 
        variant: "destructive" 
      });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleCategoryStatus = async (category) => {
    const nextStatus = !Boolean(category.is_active);
    setStatusLoadingId(category.id);
    try {
      await axios.put(`/api/products/categories/${category.id}/status`, { is_active: nextStatus });
      toast({
        title: 'Sucesso',
        description: nextStatus
          ? 'Categoria habilitada para aparecer no site.'
          : 'Categoria definida como uso interno (somente admin).'
      });
      await fetchCategories();
    } catch (error) {
      toast({
        title: 'Erro',
        description: error.response?.data?.message || 'Erro ao atualizar status da categoria.',
        variant: 'destructive'
      });
    } finally {
      setStatusLoadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Gerenciar Categorias</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Adicione ou remova categorias de produtos.</p>
        </div>
        <Button onClick={() => setIsCreating(true)} disabled={isCreating} className="bg-theme-primary hover:bg-theme-primary-dark">
          <Plus className="w-4 h-4 mr-2" />
          Nova Categoria
        </Button>
      </div>

      {isCreating && (
        <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 animate-in slide-in-from-top-2 dark:bg-gray-950 dark:border-gray-800">
          <h3 className="font-bold text-gray-700 mb-3 dark:text-gray-100">Nova Categoria</h3>
          <div className="flex gap-4 items-end">
            <div className="flex-1 space-y-1">
              <label className="text-xs font-bold text-gray-500 uppercase dark:text-gray-400">Nome</label>
              <input 
                type="text" 
                value={newCategory.name}
                onChange={handleNameChange}
                className="w-full border rounded-md p-2 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-900 dark:border-gray-700 dark:text-gray-100 dark:placeholder:text-gray-500"
                placeholder="Ex: Brinquedos"
              />
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setIsCreating(false)}>
                <X className="w-4 h-4" />
              </Button>
              <Button onClick={handleCreate} disabled={loading || !newCategory.name} className="bg-green-600 hover:bg-green-700 text-white">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                Salvar
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white border rounded-lg overflow-hidden shadow-sm dark:bg-gray-900 dark:border-gray-800">
        <table className="w-full">
          <thead className="bg-gray-50 text-left dark:bg-gray-950">
            <tr>
              <th className="p-3 text-sm font-semibold text-gray-600 dark:text-gray-400">Nome</th>
              <th className="p-3 text-sm font-semibold text-gray-600 dark:text-gray-400">Visibilidade no Site</th>
              <th className="p-3 text-sm font-semibold text-gray-600 text-right dark:text-gray-400">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {categories.map((cat) => (
              <tr key={cat.id} className="hover:bg-gray-50 group dark:hover:bg-gray-900/60">
                <td className="p-3 font-medium text-gray-800 dark:text-gray-100">
                  {editingId === cat.id ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="border rounded-md p-1.5 text-sm focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-900 dark:border-gray-700 dark:text-gray-100 w-full max-w-xs"
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleUpdate(cat.id);
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                      />
                      <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-green-600 hover:text-green-700 hover:bg-green-50" onClick={() => handleUpdate(cat.id)} disabled={loading}>
                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                      </Button>
                      <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-gray-500 hover:bg-gray-100" onClick={() => setEditingId(null)} disabled={loading}>
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ) : (
                    cat.name
                  )}
                </td>
                <td className="p-3">
                  <Button
                    variant={cat.is_active ? 'default' : 'outline'}
                    size="sm"
                    className={cat.is_active ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'border-amber-300 text-amber-700 hover:bg-amber-50 dark:border-amber-700 dark:text-amber-300 dark:hover:bg-amber-900/20'}
                    onClick={() => handleToggleCategoryStatus(cat)}
                    disabled={statusLoadingId === cat.id}
                  >
                    {statusLoadingId === cat.id ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : cat.is_active ? (
                      <Eye className="w-4 h-4 mr-2" />
                    ) : (
                      <EyeOff className="w-4 h-4 mr-2" />
                    )}
                    {cat.is_active ? 'Habilitada no site' : 'Uso interno (admin)'}
                  </Button>
                </td>
                <td className="p-3 text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-[#809fff] hover:bg-gray-100 dark:hover:bg-gray-800 mr-2"
                    title="Editar"
                    onClick={() => {
                      setEditingId(cat.id);
                      setEditName(cat.name);
                      setEditSlug(cat.slug);
                    }}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-900/20"
                    onClick={() => handleDeleteClick(cat)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </td>
              </tr>
            ))}
            {categories.length === 0 && (
              <tr>
                <td colSpan="3" className="p-8 text-center text-gray-500 dark:text-gray-400">
                  Nenhuma categoria encontrada.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modern Modal Implementation */}
      {deleteConfirmation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-300 transform transition-all dark:bg-gray-900">
            
            {deleteConfirmation.inUse ? (
              // BLOCKED STATE - FLASHY
              <>
                <div className="bg-red-50 p-8 flex flex-col items-center justify-center text-center border-b border-red-100 relative dark:bg-red-900/10 dark:border-red-900/30">
                  <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-[0_8px_30px_rgb(0,0,0,0.05)] mb-4 z-10 dark:bg-gray-900">
                      <AlertTriangle className="w-12 h-12 text-red-500 fill-red-50 dark:text-red-400 dark:fill-red-900/30" />
                  </div>
                  <h3 className="text-2xl font-black text-gray-900 z-10 tracking-tight dark:text-gray-100">
                    Não é possível excluir
                  </h3>
                  <p className="text-red-600 font-bold z-10 mt-1 uppercase tracking-wider text-xs dark:text-red-400">
                    Categoria em uso
                  </p>
                </div>

                <div className="p-6 space-y-6">
                  <div className="bg-white border-2 border-red-50 rounded-xl p-4 flex items-center gap-4 shadow-sm dark:bg-gray-900 dark:border-red-900/30">
                    <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center text-red-700 font-black text-2xl shrink-0 border-4 border-white shadow-sm dark:bg-red-900/30 dark:text-red-300 dark:border-gray-900">
                        {deleteConfirmation.count}
                    </div>
                    <div>
                        <p className="text-sm font-bold text-gray-900 dark:text-gray-100">Produtos Encontrados</p>
                        <p className="text-xs text-gray-500 leading-tight mt-0.5 dark:text-gray-400">
                          Existem produtos ativos vinculados à categoria <strong>{deleteConfirmation.category.name}</strong>.
                        </p>
                    </div>
                  </div>

                  <div className="text-center px-4">
                     <p className="text-sm text-gray-500 leading-relaxed dark:text-gray-400">
                        O sistema protege seus dados impedindo a exclusão de categorias com produtos.
                     </p>
                     <p className="text-sm font-bold text-theme-primary mt-2 flex items-center justify-center gap-2">
                        <Edit className="w-4 h-4" />
                        Reatribua os produtos antes de excluir.
                     </p>
                  </div>

                  <Button 
                    className="w-full bg-gray-900 hover:bg-gray-800 text-white font-bold py-6 rounded-xl shadow-lg hover:shadow-xl transition-all active:scale-95"
                    onClick={() => setDeleteConfirmation(null)}
                  >
                    Entendi
                  </Button>
                </div>
              </>
            ) : (
              // CONFIRMATION STATE - CLEAN
              <>
                <div className="p-8 text-center pb-0">
                  <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6 dark:bg-red-900/30">
                    <Trash2 className="w-10 h-10 text-red-600 dark:text-red-300" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Excluir Categoria?</h3>
                  <p className="text-gray-500 mt-2 dark:text-gray-400">
                    Você está prestes a remover <strong>{deleteConfirmation.category.name}</strong>.
                    <br/>Esta ação é permanente.
                  </p>
                </div>
                <div className="p-8 flex gap-3">
                  <Button
                    variant="outline"
                    className="flex-1 h-12 font-semibold border-gray-200 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                    onClick={() => setDeleteConfirmation(null)}
                  >
                    Cancelar
                  </Button>
                  <Button
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white h-12 font-bold shadow-red-200 shadow-lg"
                    onClick={confirmDelete}
                    disabled={loading}
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Sim, Excluir"}
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CategoryManager;
