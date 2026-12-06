import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Edit2, Trash2, Search, X, Check, AlertCircle, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import HorizontalDragScrollArea from '@/components/ui/horizontal-drag-scroll-area';
import { useToast } from '@/components/ui/use-toast';

const CustomerManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingUser, setEditingUser] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);
  const [initialEditForm, setInitialEditForm] = useState({});
  const [showCloseConfirmation, setShowCloseConfirmation] = useState(false);
  const { toast } = useToast();

  const hasUnsavedChanges = () => {
    return JSON.stringify(editForm) !== JSON.stringify(initialEditForm);
  };

  const handleCloseModal = () => {
    if (hasUnsavedChanges()) {
      setShowCloseConfirmation(true);
    } else {
      setIsEditModalOpen(false);
      setEditingUser(null);
    }
  };

  const formatPhone = (phone) => {
    if (!phone) return '-';
    return phone
      .replace(/\D/g, '')
      .replace(/(\d{2})(\d)/, '($1) $2')
      .replace(/(\d{5})(\d)/, '$1-$2')
      .replace(/(-\d{4})(\d+?)$/, '$1');
  };

  const formatCPF = (cpf) => {
    if (!cpf) return '-';
    return cpf
      .replace(/\D/g, '')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})/, '$1-$2')
      .replace(/(-\d{2})(\d+?)$/, '$1');
  };

  // Form State for Editing
  const [editForm, setEditForm] = useState({
    name: '',
    surname: '',
    email: '',
    phone: '',
    gender: '',
    birthDate: '',
    cpf: '',
    address: {
      zipCode: '',
      street: '',
      number: '',
      neighborhood: '',
      city: '',
      state: '',
      complement: ''
    }
  });

  const fetchUsers = async () => {
    setLoading(true);
    try {
      // #region debug-point B:customers-fetch-start
      fetch('http://127.0.0.1:7777/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: 'register-not-saving',
          runId: 'post-fix',
          hypothesisId: 'B',
          location: 'CustomerManagement.jsx:fetchUsers',
          msg: '[DEBUG] customer list fetch started',
          data: {
            searchTerm
          },
          ts: Date.now()
        })
      }).catch(() => {});
      // #endregion
      const response = await axios.get('/api/admin/users');
      if (response.data.success) {
        // #region debug-point B:customers-fetch-success
        fetch('http://127.0.0.1:7777/event', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId: 'register-not-saving',
            runId: 'post-fix',
            hypothesisId: 'B',
            location: 'CustomerManagement.jsx:fetchUsers',
            msg: '[DEBUG] customer list fetch succeeded',
            data: {
              count: Array.isArray(response.data.users) ? response.data.users.length : null,
              firstUserEmail: Array.isArray(response.data.users) && response.data.users[0] ? response.data.users[0].email : null
            },
            ts: Date.now()
          })
        }).catch(() => {});
        // #endregion
        setUsers(response.data.users);
      }
    } catch (error) {
      // #region debug-point B:customers-fetch-error
      fetch('http://127.0.0.1:7777/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: 'register-not-saving',
          runId: 'post-fix',
          hypothesisId: 'B',
          location: 'CustomerManagement.jsx:fetchUsers',
          msg: '[DEBUG] customer list fetch failed',
          data: {
            message: error?.message,
            status: error?.response?.status,
            data: error?.response?.data
          },
          ts: Date.now()
        })
      }).catch(() => {});
      // #endregion
      console.error("Erro ao buscar usuários:", error);
      toast({
        variant: "destructive",
        title: "Erro",
        description: "Não foi possível carregar a lista de clientes."
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleEditClick = async (user) => {
    setEditingUser(user);
    
    // Format date from YYYY-MM-DD to DD/MM/YYYY
    let formattedDate = '';
    if (user.birthDate) {
      const dateObj = new Date(user.birthDate);
      if (!isNaN(dateObj.getTime())) {
        const day = String(dateObj.getUTCDate()).padStart(2, '0');
        const month = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
        const year = dateObj.getUTCFullYear();
        formattedDate = `${day}/${month}/${year}`;
      }
    }

    // Format phone if it exists but isn't formatted (optional, but good for UX)
    let formattedPhone = formatPhone(user.phone);
    if (formattedPhone === '-') formattedPhone = '';
    
    let formattedCPF = formatCPF(user.cpf);
    if (formattedCPF === '-') formattedCPF = '';

    const initialData = {
      name: user.name || '',
      surname: user.surname || '',
      email: user.email || '',
      phone: formattedPhone,
      gender: user.gender || '',
      birthDate: formattedDate,
      cpf: formattedCPF,
      address: {
        zipCode: '',
        street: '',
        number: '',
        neighborhood: '',
        city: '',
        state: '',
        complement: ''
      }
    };

    setEditForm(initialData);
    setInitialEditForm(initialData);
    setIsEditModalOpen(true);

    // Fetch full details including address
    try {
      const response = await axios.get(`/api/admin/users/${user.id}/details`);
      if (response.data.success) {
        const fullUser = response.data.user;
        if (fullUser.address) {
          setEditForm(prev => {
             const newData = {
                ...prev,
                address: {
                  zipCode: fullUser.address.zipCode || '',
                  street: fullUser.address.street || '',
                  number: fullUser.address.number || '',
                  neighborhood: fullUser.address.neighborhood || '',
                  city: fullUser.address.city || '',
                  state: fullUser.address.state || '',
                  complement: fullUser.address.complement || ''
                }
             };
             setInitialEditForm(newData);
             return newData;
          });
        }
      }
    } catch (error) {
      console.error("Erro ao buscar detalhes do endereço:", error);
    }
  };

  const handleDeleteClick = (user) => {
    setUserToDelete(user);
    setIsDeleteModalOpen(true);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    
    // Address fields
    if (['zipCode', 'street', 'number', 'neighborhood', 'city', 'state', 'complement'].includes(name)) {
      if (name === 'zipCode') {
        const maskedValue = value
          .replace(/\D/g, '')
          .replace(/(\d{5})(\d)/, '$1-$2')
          .replace(/(-\d{3})(\d+?)$/, '$1');
        setEditForm(prev => ({ ...prev, address: { ...prev.address, [name]: maskedValue } }));
      } else {
        setEditForm(prev => ({ ...prev, address: { ...prev.address, [name]: value } }));
      }
      return;
    }

    if (name === 'cpf') {
      const maskedValue = value
        .replace(/\D/g, '')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d{1,2})/, '$1-$2')
        .replace(/(-\d{2})(\d+?)$/, '$1');
      setEditForm(prev => ({ ...prev, [name]: maskedValue }));
      return;
    }

    if (name === 'birthDate') {
      // Apply DD/MM/YYYY mask
      const maskedValue = value
        .replace(/\D/g, '')
        .replace(/(\d{2})(\d)/, '$1/$2')
        .replace(/(\d{2})(\d)/, '$1/$2')
        .replace(/(\d{4})(\d+?)$/, '$1');
      
      setEditForm(prev => ({ ...prev, [name]: maskedValue }));
      return;
    }

    if (name === 'phone') {
      // Apply (XX) XXXXX-XXXX mask
      const maskedValue = value
        .replace(/\D/g, '')
        .replace(/(\d{2})(\d)/, '($1) $2')
        .replace(/(\d{5})(\d)/, '$1-$2')
        .replace(/(-\d{4})(\d+?)$/, '$1');
      
      setEditForm(prev => ({ ...prev, [name]: maskedValue }));
      return;
    }

    setEditForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSaveEdit = async () => {
    try {
      // Prepare data for submission
      const dataToSubmit = { ...editForm };
      
      // Convert DD/MM/YYYY to YYYY-MM-DD for the API
      if (dataToSubmit.birthDate) {
        const parts = dataToSubmit.birthDate.split('/');
        if (parts.length === 3) {
          const [day, month, year] = parts;
          dataToSubmit.birthDate = `${year}-${month}-${day}`;
        }
      }

      // Clean phone number (remove mask)
      if (dataToSubmit.phone) {
        dataToSubmit.phone = dataToSubmit.phone.replace(/\D/g, '');
      }

      // Clean CPF (remove mask)
      if (dataToSubmit.cpf) {
        dataToSubmit.cpf = dataToSubmit.cpf.replace(/\D/g, '');
      }

      // Clean Address ZipCode
      if (dataToSubmit.address && dataToSubmit.address.zipCode) {
        dataToSubmit.address.zipCode = dataToSubmit.address.zipCode.replace(/\D/g, '');
      }

      const response = await axios.put(`/api/admin/users/${editingUser.id}`, dataToSubmit);
      if (response.data.success) {
        toast({
          title: "Sucesso",
          description: "Dados do cliente atualizados."
        });
        setIsEditModalOpen(false);
        setInitialEditForm({});
        setShowCloseConfirmation(false);
        fetchUsers();
      }
    } catch (error) {
      console.error("Erro ao atualizar usuário:", error);
      toast({
        variant: "destructive",
        title: "Erro",
        description: "Falha ao atualizar cliente."
      });
    }
  };

  const confirmDelete = async () => {
    try {
      const response = await axios.delete(`/api/admin/users/${userToDelete.id}`);
      if (response.data.success) {
        toast({
          title: "Sucesso",
          description: "Cliente removido."
        });
        setIsDeleteModalOpen(false);
        fetchUsers();
      }
    } catch (error) {
      console.error("Erro ao excluir usuário:", error);
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.response?.data?.message || "Falha ao excluir cliente."
      });
    }
  };

  const filteredUsers = users.filter(user => 
    (user.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (user.email?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (user.cpf?.includes(searchTerm))
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-100">Gerenciar Clientes</h2>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 dark:text-gray-500" />
          <Input
            placeholder="Buscar por nome, email ou CPF..."
            className="pl-10"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-100 overflow-hidden shadow-sm dark:bg-gray-900 dark:border-gray-800 w-full max-w-full">
        <HorizontalDragScrollArea className="custom-scrollbar w-full">
          <table className="w-full min-w-[800px] text-left text-sm">
          <thead className="bg-gray-50 border-b border-gray-100 dark:bg-gray-950 dark:border-gray-800">
            <tr>
              <th className="p-4 font-medium text-gray-500 dark:text-gray-400">Nome</th>
              <th className="p-4 font-medium text-gray-500 dark:text-gray-400">Email</th>
              <th className="p-4 font-medium text-gray-500 dark:text-gray-400">CPF</th>
              <th className="p-4 font-medium text-gray-500 dark:text-gray-400">Telefone</th>
              <th className="p-4 font-medium text-gray-500 dark:text-gray-400">Status</th>
              <th className="p-4 font-medium text-gray-500 text-right dark:text-gray-400">Ações</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" className="p-8 text-center text-gray-500 dark:text-gray-400">Carregando...</td>
              </tr>
            ) : filteredUsers.length === 0 ? (
              <tr>
                <td colSpan="6" className="p-8 text-center text-gray-500 dark:text-gray-400">Nenhum cliente encontrado.</td>
              </tr>
            ) : (
              filteredUsers.map(user => (
                <tr key={user.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors group dark:border-gray-800 dark:hover:bg-gray-900/60">
                  <td 
                    className="p-4 font-medium text-gray-900 cursor-pointer group-hover:text-theme-primary-foreground transition-colors dark:text-gray-100 dark:group-hover:text-theme-primary-foreground"
                    onClick={() => handleEditClick(user)}
                  >
                    {user.name} {user.surname}
                  </td>
                  <td className="p-4 text-gray-600 dark:text-gray-300">{user.email}</td>
                  <td className="p-4 text-gray-600 dark:text-gray-300">{formatCPF(user.cpf)}</td>
                  <td className="p-4 text-gray-600 dark:text-gray-300">{formatPhone(user.phone)}</td>
                  <td className="p-4">
                    {user.isVerified ? (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300">
                        <Check className="w-3 h-3 mr-1" /> Verificado
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300">
                        Pendente
                      </span>
                    )}
                  </td>
                  <td className="p-4 text-right space-x-2">
                    <Button variant="ghost" size="sm" onClick={() => handleDeleteClick(user)}>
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

      {/* Edit Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh] dark:bg-gray-900">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center flex-shrink-0 dark:border-gray-800">
              <h3 className="text-lg font-semibold dark:text-gray-100">Editar Cliente</h3>
              <button onClick={handleCloseModal} className="text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto flex-grow">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Nome</label>
                  <Input 
                    name="name"
                    value={editForm.name} 
                    onChange={handleFormChange} 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Sobrenome</label>
                  <Input 
                    name="surname"
                    value={editForm.surname} 
                    onChange={handleFormChange} 
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Email</label>
                <Input 
                  name="email"
                  value={editForm.email} 
                  onChange={handleFormChange} 
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Telefone</label>
                  <Input 
                    name="phone"
                    value={editForm.phone} 
                    onChange={handleFormChange}
                    maxLength="15"
                    placeholder="(XX) XXXXX-XXXX"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Data de Nascimento</label>
                  <Input 
                    name="birthDate"
                    type="text"
                    value={editForm.birthDate} 
                    onChange={handleFormChange}
                    maxLength="10"
                    placeholder="DD/MM/AAAA"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">CPF</label>
                <Input 
                  name="cpf"
                  value={editForm.cpf} 
                  onChange={handleFormChange}
                  maxLength="14"
                  placeholder="000.000.000-00"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Gênero</label>
                <select 
                  name="gender"
                  className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                  value={editForm.gender}
                  onChange={handleFormChange}
                >
                  <option value="">Selecione</option>
                  <option value="masculino">Masculino</option>
                  <option value="feminino">Feminino</option>
                  <option value="outro">Outro</option>
                  <option value="nao_informar">Prefiro não informar</option>
                </select>
              </div>

              {/* Address Section */}
              <div className="pt-4 border-t border-gray-100 dark:border-gray-800">
                <h3 className="text-md font-medium text-gray-900 mb-4 dark:text-gray-100">Endereço</h3>
                <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">CEP</label>
                            <Input name="zipCode" value={editForm.address.zipCode} onChange={handleFormChange} placeholder="00000-000" maxLength="9" />
                        </div>
                        <div className="col-span-2 space-y-2">
                            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Rua</label>
                            <Input name="street" value={editForm.address.street} onChange={handleFormChange} />
                        </div>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Número</label>
                            <Input name="number" value={editForm.address.number} onChange={handleFormChange} />
                        </div>
                        <div className="col-span-2 space-y-2">
                            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Bairro</label>
                            <Input name="neighborhood" value={editForm.address.neighborhood} onChange={handleFormChange} />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Cidade</label>
                            <Input name="city" value={editForm.address.city} onChange={handleFormChange} />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Estado (UF)</label>
                            <Input name="state" value={editForm.address.state} onChange={handleFormChange} maxLength="2" />
                        </div>
                    </div>
                     <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Complemento</label>
                        <Input name="complement" value={editForm.address.complement} onChange={handleFormChange} />
                    </div>
                </div>
              </div>
            </div>
            <div className="p-6 bg-gray-50 flex justify-end space-x-3 flex-shrink-0 dark:bg-gray-950">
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
              <h3 className="text-lg font-semibold text-gray-900 mb-2 dark:text-gray-100">Excluir Cliente?</h3>
              <p className="text-gray-500 mb-6 dark:text-gray-400">
                Tem certeza que deseja excluir <strong>{userToDelete?.name}</strong>? 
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
               Você tem alterações pendentes neste cliente. O que deseja fazer?
             </p>
             
             <div className="flex flex-col gap-3">
                <Button 
                    onClick={() => {
                        setShowCloseConfirmation(false);
                        handleSaveEdit();
                    }} 
                    className="bg-theme-primary hover:bg-theme-primary-dark w-full justify-center text-base py-5"
                >
                    Salvar Alterações
                </Button>
                
                <Button 
                    variant="outline" 
                    onClick={() => {
                        setShowCloseConfirmation(false);
                        setIsEditModalOpen(false);
                        setEditingUser(null);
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

export default CustomerManagement;
