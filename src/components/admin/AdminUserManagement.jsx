import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Trash2, Search, X, Check, AlertCircle, Plus, Shield, AlertTriangle, Edit2, Monitor, KeyRound, MessageCircleMore } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import HorizontalDragScrollArea from '@/components/ui/horizontal-drag-scroll-area';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/context/AuthContext';
import {
  SCREEN_PERMISSIONS,
  GLOBAL_FUNCTION_PERMISSIONS,
  SETTINGS_ITEM_PERMISSIONS,
  describeAdminAccess,
  normalizeAdminPermissions
} from '@/lib/adminPermissions';
import { openAdminChat } from '@/lib/adminChat';

const DEFAULT_PERMISSIONS = {
  screens: ['dashboard'],
  functions: []
};

const createInitialFormData = () => ({
  name: '',
  email: '',
  password: '',
  role: 'editor',
  isActive: true,
  permissions: { ...DEFAULT_PERMISSIONS, screens: [...DEFAULT_PERMISSIONS.screens], functions: [] }
});

const buildFormDataFromAdmin = (admin) => ({
  name: admin?.name || '',
  email: admin?.email || '',
  password: '',
  role: admin?.role || 'editor',
  isActive: admin?.is_active === 1 || admin?.is_active === true,
  permissions: normalizeAdminPermissions(admin?.permissions || DEFAULT_PERMISSIONS)
});

const PermissionChecklist = ({
  title,
  icon: Icon,
  items,
  selectedKeys,
  onToggle,
  onSelectAll,
  onClear,
  emptyLabel
}) => (
  <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950">
    <div className="mb-4 flex items-start justify-between gap-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-theme-primary/10 text-theme-primary dark:bg-theme-primary/20">
            <Icon className="h-4 w-4" />
          </span>
          <div>
            <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{title}</h4>
            <p className="text-xs text-gray-500 dark:text-gray-400">{selectedKeys.length} selecionadas</p>
          </div>
        </div>
      </div>
      <div className="flex gap-2">
        <Button type="button" size="sm" variant="outline" onClick={onSelectAll}>Marcar todas</Button>
        <Button type="button" size="sm" variant="ghost" onClick={onClear}>Limpar</Button>
      </div>
    </div>

    <div className="grid gap-3 md:grid-cols-2">
      {items.map((item) => {
        const checked = selectedKeys.includes(item.key);
        return (
          <label
            key={item.key}
            className={`flex cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3 transition ${
              checked
                ? 'border-theme-primary bg-theme-primary/5 dark:border-theme-primary dark:bg-theme-primary/10'
                : 'border-gray-200 hover:border-theme-primary/40 dark:border-gray-800'
            }`}
          >
            <input
              type="checkbox"
              className="mt-1 h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
              checked={checked}
              onChange={() => onToggle(item.key)}
            />
            <span className="min-w-0">
              <span className="block text-sm font-medium text-gray-900 dark:text-gray-100">{item.label}</span>
              <span className="mt-1 block text-xs leading-relaxed text-gray-500 dark:text-gray-400">{item.description}</span>
            </span>
          </label>
        );
      })}
      {items.length === 0 && (
        <div className="rounded-2xl border border-dashed border-gray-200 px-4 py-6 text-sm text-gray-500 dark:border-gray-800 dark:text-gray-400">
          {emptyLabel}
        </div>
      )}
    </div>
  </div>
);

const AdminUserManagement = () => {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const [editingAdmin, setEditingAdmin] = useState(null);
  const [adminToDelete, setAdminToDelete] = useState(null);
  const [initialFormData, setInitialFormData] = useState({});
  const [showCloseConfirmation, setShowCloseConfirmation] = useState(false);
  const [formData, setFormData] = useState(createInitialFormData);

  const { toast } = useToast();
  const { adminUser, refreshAdminSession } = useAuth();

  const isSuperAdmin = adminUser?.role === 'superadmin';

  const hasUnsavedChanges = () => JSON.stringify(formData) !== JSON.stringify(initialFormData);

  const closeEditorState = () => {
    setIsCreateModalOpen(false);
    setIsEditModalOpen(false);
    setEditingAdmin(null);
    setInitialFormData({});
    setShowCloseConfirmation(false);
  };

  const handleCloseModal = () => {
    if (hasUnsavedChanges()) {
      setShowCloseConfirmation(true);
      return;
    }
    closeEditorState();
  };

  const fetchAdmins = async () => {
    setLoading(true);
    try {
      const response = await axios.get('/api/admin/admins');
      if (response.data?.success) {
        setAdmins(Array.isArray(response.data.admins) ? response.data.admins : []);
      }
    } catch (error) {
      console.error('Erro ao buscar administradores:', error);
      toast({
        variant: 'destructive',
        title: 'Erro',
        description: 'Não foi possível carregar a lista de administradores.'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  const setPermissionList = (type, nextValues) => {
    setFormData((prev) => ({
      ...prev,
      permissions: {
        ...prev.permissions,
        [type]: nextValues
      }
    }));
  };

  const togglePermission = (type, key) => {
    const currentValues = formData.permissions?.[type] || [];
    const nextValues = currentValues.includes(key)
      ? currentValues.filter((value) => value !== key)
      : [...currentValues, key];
    setPermissionList(type, nextValues);
  };

  const handleCreateClick = () => {
    const initialData = createInitialFormData();
    setFormData(initialData);
    setInitialFormData(initialData);
    setEditingAdmin(null);
    setIsCreateModalOpen(true);
  };

  const handleEditClick = (admin) => {
    if (!isSuperAdmin) return;
    const initialData = buildFormDataFromAdmin(admin);
    setEditingAdmin(admin);
    setFormData(initialData);
    setInitialFormData(initialData);
    setIsEditModalOpen(true);
  };

  const handleDeleteClick = (admin) => {
    if (!isSuperAdmin) return;
    setAdminToDelete(admin);
    setIsDeleteModalOpen(true);
  };

  const handleChatClick = (admin) => {
    if (!admin?.id || Number(admin.id) === Number(adminUser?.id)) return;
    openAdminChat({
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role
    });
  };

  const buildPayload = () => ({
    name: formData.name.trim(),
    email: formData.email.trim(),
    password: formData.password,
    role: formData.role,
    isActive: formData.isActive,
    permissions: formData.role === 'superadmin'
      ? { screens: [], functions: [] }
      : normalizeAdminPermissions(formData.permissions)
  });

  const handleSaveCreate = async () => {
    try {
      const response = await axios.post('/api/admin/admins', buildPayload());
      if (response.data?.success) {
        toast({
          title: 'Sucesso',
          description: 'Administrador criado com sucesso.'
        });
        closeEditorState();
        await fetchAdmins();
      }
    } catch (error) {
      console.error('Erro ao criar administrador:', error);
      toast({
        variant: 'destructive',
        title: 'Erro',
        description: error.response?.data?.message || 'Falha ao criar administrador.'
      });
    }
  };

  const handleSaveEdit = async () => {
    try {
      const response = await axios.put(`/api/admin/admins/${editingAdmin.id}`, buildPayload());
      if (response.data?.success) {
        toast({
          title: 'Sucesso',
          description: 'Administrador atualizado.'
        });
        closeEditorState();
        await Promise.all([fetchAdmins(), refreshAdminSession()]);
      }
    } catch (error) {
      console.error('Erro ao atualizar administrador:', error);
      toast({
        variant: 'destructive',
        title: 'Erro',
        description: error.response?.data?.message || 'Falha ao atualizar administrador.'
      });
    }
  };

  const confirmDelete = async () => {
    try {
      const response = await axios.delete(`/api/admin/admins/${adminToDelete.id}`);
      if (response.data?.success) {
        toast({
          title: 'Sucesso',
          description: 'Administrador removido.'
        });
        setIsDeleteModalOpen(false);
        setAdminToDelete(null);
        await fetchAdmins();
      }
    } catch (error) {
      console.error('Erro ao excluir administrador:', error);
      toast({
        variant: 'destructive',
        title: 'Erro',
        description: error.response?.data?.message || 'Falha ao excluir administrador.'
      });
    }
  };

  const filteredAdmins = admins.filter((admin) =>
    (admin.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (admin.email?.toLowerCase() || '').includes(searchTerm.toLowerCase())
  );

  const renderPermissionsEditor = () => {
    if (!isSuperAdmin) {
      return (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900/40 dark:bg-amber-900/10 dark:text-amber-200">
          Somente o super admin pode autorizar telas e funções para os demais administradores.
        </div>
      );
    }

    if (formData.role === 'superadmin') {
      return (
        <div className="rounded-2xl border border-green-200 bg-green-50 px-4 py-4 text-sm text-green-700 dark:border-green-900/40 dark:bg-green-900/10 dark:text-green-300">
          O papel <strong>Super Admin</strong> recebe acesso total automaticamente a todas as telas e funções.
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-600 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-300">
          Defina exatamente quais telas e funções este administrador poderá usar. Sem autorização, a tela não aparece no menu e o acesso direto também fica bloqueado.
        </div>

        <PermissionChecklist
          title="Telas autorizadas"
          icon={Monitor}
          items={SCREEN_PERMISSIONS}
          selectedKeys={formData.permissions?.screens || []}
          onToggle={(key) => togglePermission('screens', key)}
          onSelectAll={() => setPermissionList('screens', SCREEN_PERMISSIONS.map((item) => item.key))}
          onClear={() => setPermissionList('screens', [])}
          emptyLabel="Nenhuma tela disponível."
        />

        <PermissionChecklist
          title="Funções autorizadas"
          icon={KeyRound}
          items={GLOBAL_FUNCTION_PERMISSIONS}
          selectedKeys={formData.permissions?.functions || []}
          onToggle={(key) => togglePermission('functions', key)}
          onSelectAll={() => setPermissionList('functions', Array.from(new Set([
            ...(formData.permissions?.functions || []),
            ...GLOBAL_FUNCTION_PERMISSIONS.map((item) => item.key)
          ])))}
          onClear={() => setPermissionList('functions', (formData.permissions?.functions || [])
            .filter((key) => !GLOBAL_FUNCTION_PERMISSIONS.some((item) => item.key === key)))}
          emptyLabel="Nenhuma função global disponível."
        />

        <PermissionChecklist
          title="Itens de Configurações"
          icon={Monitor}
          items={SETTINGS_ITEM_PERMISSIONS}
          selectedKeys={formData.permissions?.functions || []}
          onToggle={(key) => togglePermission('functions', key)}
          onSelectAll={() => setPermissionList('functions', Array.from(new Set([
            ...(formData.permissions?.functions || []),
            ...SETTINGS_ITEM_PERMISSIONS.map((item) => item.key)
          ])))}
          onClear={() => setPermissionList('functions', (formData.permissions?.functions || [])
            .filter((key) => !SETTINGS_ITEM_PERMISSIONS.some((item) => item.key === key)))}
          emptyLabel="Nenhum item interno de Configurações disponível."
        />
      </div>
    );
  };

  const renderForm = (isEdit = false) => (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Nome</label>
          <Input
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Email</label>
          <Input
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {isEdit ? 'Nova Senha (deixe em branco para manter a atual)' : 'Senha'}
          </label>
          <Input
            type="password"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Função</label>
            <select
              className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}
            >
              <option value="superadmin">Super Admin</option>
              <option value="editor">Editor</option>
              <option value="support">Suporte</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Status</label>
            <select
              className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
              value={formData.isActive ? 'true' : 'false'}
              onChange={(e) => setFormData({ ...formData, isActive: e.target.value === 'true' })}
            >
              <option value="true">Ativo</option>
              <option value="false">Inativo</option>
            </select>
          </div>
        </div>
      </div>

      {renderPermissionsEditor()}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-100">Gerenciar Administradores</h2>
          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 w-full sm:w-auto">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 dark:text-gray-500" />
              <Input
                placeholder="Buscar por nome ou email..."
                className="w-full pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            {isSuperAdmin && (
              <Button onClick={handleCreateClick} className="w-full whitespace-nowrap bg-theme-primary hover:bg-theme-primary-dark sm:w-auto">
                <Plus className="mr-2 h-4 w-4" /> Novo Admin
              </Button>
            )}
          </div>
        </div>

        <div className={`rounded-2xl border px-4 py-3 text-sm ${
          isSuperAdmin
            ? 'border-theme-primary/20 bg-theme-primary/5 text-gray-700 dark:border-theme-primary/30 dark:bg-theme-primary/10 dark:text-gray-200'
            : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/40 dark:bg-amber-900/10 dark:text-amber-200'
        }`}>
          {isSuperAdmin
            ? 'Somente o super admin pode criar administradores, editar dados, excluir contas e autorizar telas e funções.'
            : 'Você pode visualizar os administradores cadastrados, mas apenas o super admin pode conceder ou alterar autorizações.'}
        </div>
      </div>

      <div className="w-full max-w-full overflow-hidden rounded-lg border border-gray-100 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <HorizontalDragScrollArea className="custom-scrollbar w-full">
          <table className="w-full min-w-[1080px] text-left text-sm">
            <thead className="border-b border-gray-100 bg-gray-50 dark:border-gray-800 dark:bg-gray-950">
              <tr>
                <th className="p-4 font-medium text-gray-500 dark:text-gray-400">Nome</th>
                <th className="p-4 font-medium text-gray-500 dark:text-gray-400">Email</th>
                <th className="p-4 font-medium text-gray-500 dark:text-gray-400">Função</th>
                <th className="p-4 font-medium text-gray-500 dark:text-gray-400">Autorizações</th>
                <th className="p-4 font-medium text-gray-500 dark:text-gray-400">Status</th>
                <th className="p-4 text-right font-medium text-gray-500 dark:text-gray-400">Ações</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-gray-500 dark:text-gray-400">Carregando...</td>
                </tr>
              ) : filteredAdmins.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-gray-500 dark:text-gray-400">Nenhum administrador encontrado.</td>
                </tr>
              ) : (
                filteredAdmins.map((admin) => (
                  <tr key={admin.id} className="group border-b border-gray-50 transition-colors hover:bg-gray-50/50 dark:border-gray-800 dark:hover:bg-gray-900/60">
                    <td
                      className={`p-4 font-medium text-gray-900 transition-colors dark:text-gray-100 ${
                        isSuperAdmin ? 'cursor-pointer group-hover:text-theme-primary-foreground dark:group-hover:text-theme-primary-foreground' : ''
                      }`}
                      onClick={() => handleEditClick(admin)}
                    >
                      {admin.name}
                    </td>
                    <td className="p-4 text-gray-600 dark:text-gray-300">{admin.email}</td>
                    <td className="p-4">
                      <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${
                        admin.role === 'superadmin'
                          ? 'bg-theme-primary/10 text-theme-primary dark:bg-theme-primary/30 dark:text-theme-secondary'
                          : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                      }`}>
                        <Shield className="mr-1 h-3 w-3" />
                        {admin.role === 'superadmin' ? 'Super Admin' : admin.role.charAt(0).toUpperCase() + admin.role.slice(1)}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="space-y-2">
                        <p className="text-sm font-medium text-gray-800 dark:text-gray-100">{describeAdminAccess(admin)}</p>
                        {admin.permissionsSource === 'legacy-full-access' && admin.role !== 'superadmin' ? (
                          <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-1 text-xs font-medium text-amber-700 dark:bg-amber-900/20 dark:text-amber-300">
                            Sem configuração explícita
                          </span>
                        ) : (
                          <div className="flex flex-wrap gap-2 text-xs text-gray-500 dark:text-gray-400">
                            <span>{admin.permissions?.screens?.length || 0} telas</span>
                            <span>{admin.permissions?.functions?.length || 0} funções</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="p-4">
                      {(admin.is_active === 1 || admin.is_active === true) ? (
                        <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-700 dark:bg-green-900/30 dark:text-green-300">
                          <Check className="mr-1.5 h-4 w-4 text-green-700 dark:text-green-300" /> Ativo
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-red-100 px-2 py-1 text-xs font-medium text-red-700 dark:bg-red-900/30 dark:text-red-300">
                          Inativo
                        </span>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="flex justify-end gap-1">
                        {Number(admin.id) !== Number(adminUser?.id) ? (
                          <Button variant="ghost" size="sm" onClick={() => handleChatClick(admin)} title="Abrir chat com administrador">
                            <MessageCircleMore className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                          </Button>
                        ) : null}
                        {isSuperAdmin && (
                          <Button variant="ghost" size="sm" onClick={() => handleEditClick(admin)} title="Editar administrador">
                            <Edit2 className="h-4 w-4 text-gray-600 dark:text-gray-300" />
                          </Button>
                        )}
                        {isSuperAdmin && (
                          <Button variant="ghost" size="sm" onClick={() => handleDeleteClick(admin)} title="Excluir administrador">
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </HorizontalDragScrollArea>
      </div>

      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-5xl overflow-hidden rounded-xl bg-white shadow-xl dark:bg-gray-900">
            <div className="flex items-center justify-between border-b border-gray-100 p-6 dark:border-gray-800">
              <h3 className="text-lg font-semibold dark:text-gray-100">Novo Administrador</h3>
              <button onClick={handleCloseModal} className="text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="max-h-[calc(90vh-148px)] overflow-y-auto p-6">
              {renderForm(false)}
            </div>
            <div className="flex justify-end space-x-3 bg-gray-50 p-6 dark:bg-gray-950">
              <Button variant="outline" onClick={handleCloseModal}>Cancelar</Button>
              <Button onClick={handleSaveCreate} className="bg-theme-primary hover:bg-theme-primary-dark">Criar Administrador</Button>
            </div>
          </div>
        </div>
      )}

      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-5xl overflow-hidden rounded-xl bg-white shadow-xl dark:bg-gray-900">
            <div className="flex items-center justify-between border-b border-gray-100 p-6 dark:border-gray-800">
              <h3 className="text-lg font-semibold dark:text-gray-100">Editar Administrador</h3>
              <button onClick={handleCloseModal} className="text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="max-h-[calc(90vh-148px)] overflow-y-auto p-6">
              {renderForm(true)}
            </div>
            <div className="flex justify-end space-x-3 bg-gray-50 p-6 dark:bg-gray-950">
              <Button variant="outline" onClick={handleCloseModal}>Cancelar</Button>
              <Button onClick={handleSaveEdit} className="bg-theme-primary hover:bg-theme-primary-dark">Salvar Alterações</Button>
            </div>
          </div>
        </div>
      )}

      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md overflow-hidden rounded-xl bg-white shadow-xl dark:bg-gray-900">
            <div className="p-6 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
                <AlertCircle className="h-6 w-6 text-red-600" />
              </div>
              <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-gray-100">Excluir Administrador?</h3>
              <p className="mb-6 text-gray-500 dark:text-gray-400">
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

      {showCloseConfirmation && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 animate-in fade-in duration-200">
          <div className="mx-4 w-full max-w-sm rounded-xl bg-white p-6 shadow-2xl transition-all dark:bg-gray-900">
            <div className="mb-4 flex items-center gap-3 text-amber-600 dark:text-amber-400">
              <div className="rounded-full bg-amber-100 p-2 dark:bg-amber-900/30">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">Alterações não salvas</h3>
            </div>

            <p className="mb-6 text-gray-600 dark:text-gray-300">
              Você tem alterações pendentes neste administrador. O que deseja fazer?
            </p>

            <div className="flex flex-col gap-3">
              <Button
                onClick={() => {
                  setShowCloseConfirmation(false);
                  if (isCreateModalOpen) handleSaveCreate();
                  else if (isEditModalOpen) handleSaveEdit();
                }}
                className="w-full justify-center bg-theme-primary py-5 text-base hover:bg-theme-primary-dark"
              >
                {isCreateModalOpen ? 'Criar Administrador' : 'Salvar Alterações'}
              </Button>

              <Button
                variant="outline"
                onClick={closeEditorState}
                className="w-full justify-center border-red-200 py-5 text-base text-red-600 hover:border-red-300 hover:bg-red-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-900/20"
              >
                Descartar e Sair
              </Button>

              <Button
                variant="ghost"
                onClick={() => setShowCloseConfirmation(false)}
                className="w-full justify-center text-gray-500 dark:text-gray-300 dark:hover:text-gray-100"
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
