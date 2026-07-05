import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Edit2, Trash2, Search, X, Check, AlertCircle, Plus, Shield, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import HorizontalDragScrollArea from '@/components/ui/horizontal-drag-scroll-area';
import { useToast } from '@/components/ui/use-toast';

const AdminUserManagement = () => {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modals
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [adminToDelete, setAdminToDelete] = useState(null);
  
  const { toast } = useToast();
  const [initialFormData, setInitialFormData] = useState({});
  const [showCloseConfirmation, setShowCloseConfirmation] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'editor',
    isActive: true
  });

  const hasUnsavedChanges = () => {
    return JSON.stringify(formData) !== JSON.stringify(initialFormData);
  };

  const handleCloseModal = () => {
    if (hasUnsavedChanges()) {
      setShowCloseConfirmation(true);
    } else {
      setIsCreateModalOpen(false);
      setIsEditModalOpen(false);
      setEditingAdmin(null);
    }
  };

  const fetchAdmins = async () => {
    setLoading(true);
    try {
      const response = await axios.get('/api/admin/admins');
      if (response.data.success) {
        setAdmins(response.data.admins);
      }
    } catch (error) {
      console.error("Erro ao buscar administradores:", error);
      toast({
        variant: "destructive",
        title: "Erro",
        description: "Não foi possível carregar a lista de administradores."
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  const handleCreateClick = () => {
    const initialData = {
      name: '',
      email: '',
      password: '',
      role: 'editor',
      isActive: true
    };
    setFormData(initialData);
    setInitialFormData(initialData);
    setIsCreateModalOpen(true);
  };

  const handleEditClick = (admin) => {
    setEditingAdmin(admin);
    const initialData = {
      name: admin.name || '',
      email: admin.email || '',
      password: '', // Password is blank on edit unless changed
      role: admin.role || 'editor',
      isActive: admin.is_active === 1 || admin.is_active === true
    };
    setFormData(initialData);
    setInitialFormData(initialData);
    setIsEditModalOpen(true);
  };

  const handleDeleteClick = (admin) => {
    setAdminToDelete(admin);
    setIsDeleteModalOpen(true);
  };

  const handleSaveCreate = async () => {
    try {
      const response = await axios.post('/api/admin/admins', formData);
      if (response.data.success) {
        toast({
          title: "Sucesso",
          description: "Administrador criado com sucesso."
        });
        setIsCreateModalOpen(false);
        setInitialFormData({});
        setShowCloseConfirmation(false);
        fetchAdmins();
      }
    } catch (error) {
      console.error("Erro ao criar administrador:", error);
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.response?.data?.message || "Falha ao criar administrador."
      });
    }
  };

  const handleSaveEdit = async () => {
    try {
      const response = await axios.put(`/api/admin/admins/${editingAdmin.id}`, formData);
      if (response.data.success) {
        toast({
          title: "Sucesso",
          description: "Administrador atualizado."
        });
        setIsEditModalOpen(false);
        setInitialFormData({});
        setShowCloseConfirmation(false);
        fetchAdmins();
      }
    } catch (error) {
      console.error("Erro ao atualizar administrador:", error);
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.response?.data?.message || "Falha ao atualizar administrador."
      });
    }
  };

  const confirmDelete = async () => {
    try {
      const response = await axios.delete(`/api/admin/admins/${adminToDelete.id}`);
      if (response.data.success) {
        toast({
          title: "Sucesso",
          description: "Administrador removido."
        });
        setIsDeleteModalOpen(false);
        fetchAdmins();
      }
    } catch (error) {
      console.error("Erro ao excluir administrador:", error);
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.response?.data?.message || "Falha ao excluir administrador."
      });
    }
  };

  const filteredAdmins = admins.filter(admin => 
    (admin.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (admin.email?.toLowerCase() || '').includes(searchTerm.toLowerCase())
  );

  const renderForm = (isEdit = false) => (
    <div className="space-y-4">
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Nome</label>
        <Input 
          value={formData.name} 
          onChange={(e) => setFormData({...formData, name: e.target.value})} 
        />
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Email</label>
        <Input 
          type="email"
          value={formData.email} 
          onChange={(e) => setFormData({...formData, email: e.target.value})} 
        />
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
          {isEdit ? "Nova Senha (deixe em branco para manter a atual)" : "Senha"}
        </label>
        <Input 
          type="password"
          value={formData.password} 
          onChange={(e) => setFormData({...formData, password: e.target.value})} 
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Função</label>
          <select 
            className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
            value={formData.role}
            onChange={(e) => setFormData({...formData, role: e.target.value})}
          >
            <option value="superadmin">Super Admin</option>
            <option value="editor">Editor</option>
            <option value="support">Suporte</option>
          </select>
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Status</label>
          <select 
            className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
            value={formData.isActive ? 'true' : 'false'}
            onChange={(e) => setFormData({...formData, isActive: e.target.value === 'true'})}
          >
            <option value="true">Ativo</option>
            <option value="false">Inativo</option>
          </select>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-100">Gerenciar Administradores</h2>
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 w-full sm:w-auto">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 dark:text-gray-500" />
            <Input
              placeholder="Buscar por nome ou email..."
              className="pl-10 w-full"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Button onClick={handleCreateClick} className="bg-theme-primary hover:bg-theme-primary-dark w-full sm:w-auto whitespace-nowrap">
            <Plus className="w-4 h-4 mr-2" /> Novo Admin
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-100 overflow-hidden shadow-sm dark:bg-gray-900 dark:border-gray-800 w-full max-w-full">
        <HorizontalDragScrollArea className="custom-scrollbar w-full">
          <table className="w-full min-w-[800px] text-left text-sm">
          <thead className="bg-gray-50 border-b border-gray-100 dark:bg-gray-950 dark:border-gray-800">
            <tr>
              <th className="p-4 font-medium text-gray-500 dark:text-gray-400">Nome</th>
              <th className="p-4 font-medium text-gray-500 dark:text-gray-400">Email</th>
              <th className="p-4 font-medium text-gray-500 dark:text-gray-400">Função</th>
              <th className="p-4 font-medium text-gray-500 dark:text-gray-400">Status</th>
              <th className="p-4 font-medium text-gray-500 text-right dark:text-gray-400">Ações</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="5" className="p-8 text-center text-gray-500 dark:text-gray-400">Carregando...</td>
              </tr>
            ) : filteredAdmins.length === 0 ? (
              <tr>
                <td colSpan="5" className="p-8 text-center text-gray-500 dark:text-gray-400">Nenhum administrador encontrado.</td>
              </tr>
            ) : (
              filteredAdmins.map(admin => (
                <tr key={admin.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors group dark:border-gray-800 dark:hover:bg-gray-900/60">
                  <td 
                    className="p-4 font-medium text-gray-900 cursor-pointer group-hover:text-theme-primary-foreground transition-colors dark:text-gray-100 dark:group-hover:text-theme-primary-foreground"
                    onClick={() => handleEditClick(admin)}
                  >
                    {admin.name}
                  </td>
                  <td className="p-4 text-gray-600 dark:text-gray-300">{admin.email}</td>
                  <td className="p-4">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      admin.role === 'superadmin' ? 'bg-theme-primary/10 text-theme-primary dark:bg-theme-primary/30 dark:text-theme-secondary' : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                    }`}>
                      <Shield className="w-3 h-3 mr-1" />
                      {admin.role === 'superadmin' ? 'Super Admin' : admin.role.charAt(0).toUpperCase() + admin.role.slice(1)}
                    </span>
                  </td>
                  <td className="p-4">
                    {(admin.is_active === 1 || admin.is_active === true) ? (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300">
                        <Check className="mr-1.5 h-4 w-4 text-green-700 dark:text-green-300" /> Ativo
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300">
                        Inativo
                      </span>
                    )}
                  </td>
                  <td className="p-4 text-right space-x-2">
                    <Button variant="ghost" size="sm" onClick={() => handleDeleteClick(admin)}>
                      <Trash2 className="w-4 h-4 text-red-600" />
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </HorizontalDragScrollArea>
      </div>

      {/* Create Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden dark:bg-gray-900">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center dark:border-gray-800">
              <h3 className="text-lg font-semibold dark:text-gray-100">Novo Administrador</h3>
              <button onClick={handleCloseModal} className="text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              {renderForm(false)}
            </div>
            <div className="p-6 bg-gray-50 flex justify-end space-x-3 dark:bg-gray-950">
              <Button variant="outline" onClick={handleCloseModal}>Cancelar</Button>
              <Button onClick={handleSaveCreate} className="bg-theme-primary hover:bg-theme-primary-dark">Criar Administrador</Button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden dark:bg-gray-900">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center dark:border-gray-800">
              <h3 className="text-lg font-semibold dark:text-gray-100">Editar Administrador</h3>
              <button onClick={handleCloseModal} className="text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              {renderForm(true)}
            </div>
            <div className="p-6 bg-gray-50 flex justify-end space-x-3 dark:bg-gray-950">
              <Button variant="outline" onClick={handleCloseModal}>Cancelar</Button>
              <Button onClick={handleSaveEdit} className="bg-theme-primary hover:bg-theme-primary-dark">Salvar Alterações</Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden dark:bg-gray-900">
            <div className="p-6 text-center">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4 dark:bg-red-900/30">
                <AlertCircle className="w-6 h-6 text-red-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2 dark:text-gray-100">Excluir Administrador?</h3>
              <p className="text-gray-500 mb-6 dark:text-gray-400">
                Tem certeza que deseja excluir <strong>{adminToDelete?.name}</strong>? 
                Esta ação não pode ser desfeita.
              </p>
              <div className="flex justify-center space-x-3">
                <Button variant="outline" onClick={() => setIsDeleteModalOpen(false)}>Cancelar</Button>
                <Button variant="destructive" onClick={confirmDelete}>Sim, Excluir</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Close Confirmation Modal */}
      {showCloseConfirmation && (
        <div className="fixed inset-0 bg-black/50 z-[70] flex items-center justify-center animate-in fade-in duration-200">
          <div className="bg-white p-6 rounded-xl shadow-2xl max-w-sm w-full mx-4 transform transition-all scale-100 dark:bg-gray-900">
             <div className="flex items-center gap-3 mb-4 text-amber-600 dark:text-amber-400">
                <div className="p-2 bg-amber-100 rounded-full dark:bg-amber-900/30">
                   <AlertTriangle className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">Alterações não salvas</h3>
             </div>
             
             <p className="text-gray-600 mb-6 leading-relaxed dark:text-gray-300">
               Você tem alterações pendentes neste administrador. O que deseja fazer?
             </p>
             
             <div className="flex flex-col gap-3">
                <Button 
                    onClick={() => {
                        setShowCloseConfirmation(false);
                        if (isCreateModalOpen) handleSaveCreate();
                        else if (isEditModalOpen) handleSaveEdit();
                    }} 
                    className="bg-theme-primary hover:bg-theme-primary-dark w-full justify-center text-base py-5"
                >
                    {isCreateModalOpen ? 'Criar Administrador' : 'Salvar Alterações'}
                </Button>
                
                <Button 
                    variant="outline" 
                    onClick={() => {
                        setShowCloseConfirmation(false);
                        setIsCreateModalOpen(false);
                        setIsEditModalOpen(false);
                        setEditingAdmin(null);
                    }}
                    className="text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300 w-full justify-center text-base py-5 dark:text-red-300 dark:border-red-800 dark:hover:bg-red-900/20"
                >
                    Descartar e Sair
                </Button>
                
                 <Button 
                    variant="ghost" 
                    onClick={() => setShowCloseConfirmation(false)}
                    className="text-gray-500 hover:text-gray-700 w-full justify-center dark:text-gray-300 dark:hover:text-gray-100"
                >
                    Continuar Editando
                </Button>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUserManagement;
