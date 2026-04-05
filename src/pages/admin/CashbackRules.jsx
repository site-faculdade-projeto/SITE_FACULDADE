import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Wallet, Plus, Trash2, Save, Calendar, DollarSign, Percent, CheckCircle, XCircle, Edit2 
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';

const CashbackRules = () => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [rules, setRules] = useState([]);
  const [ruleToDelete, setRuleToDelete] = useState(null);

  // Helper to format YYYY-MM-DD to DD/MM/YYYY
  const formatDateToBR = (dateStr) => {
    if (!dateStr) return '';
    // Take first 10 chars to handle ISO (2023-01-01T00:00) or MySQL (2023-01-01 00:00:00)
    const datePart = dateStr.substring(0, 10);
    const [year, month, day] = datePart.split('-');
    
    // Validate if it is a real date structure
    if (!year || !month || !day || year.length !== 4 || month.length !== 2 || day.length !== 2) {
      return dateStr; // Return as is if format is unexpected
    }

    return `${day}/${month}/${year}`;
  };

  // Helper to format DD/MM/YYYY to YYYY-MM-DD
  const formatDateToISO = (brDateStr) => {
    const cleaned = brDateStr.replace(/\D/g, '');
    if (cleaned.length !== 8) return null;
    const day = cleaned.substring(0, 2);
    const month = cleaned.substring(2, 4);
    const year = cleaned.substring(4, 8);
    return `${year}-${month}-${day}`;
  };

  const handleDateInput = (id, field, value) => {
    // Only allow numbers and slashes
    let v = value.replace(/[^\d]/g, '');
    
    // Limit length to 8 digits
    v = v.slice(0, 8);
    
    // Apply mask DD/MM/YYYY
    if (v.length >= 5) {
      v = `${v.slice(0, 2)}/${v.slice(2, 4)}/${v.slice(4)}`;
    } else if (v.length >= 3) {
      v = `${v.slice(0, 2)}/${v.slice(2)}`;
    }
    
    // Update local state for display
    setRules(rules.map(r => {
      if (r.id === id) {
        const updated = { ...r, [`${field}_display`]: v };
        // If complete, update the real ISO field
        if (v.length === 10) {
          const isoDate = formatDateToISO(v);
          if (isoDate) updated[field] = isoDate;
        }
        return updated;
      }
      return r;
    }));
  };

  // Helper to format number to currency display (R$ 0,00)
  const formatToCurrencyDisplay = (value) => {
    if (value === undefined || value === null) return '';
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  // Helper to handle currency input changes
  const handleCurrencyInput = (id, field, value) => {
    // Remove everything except numbers
    const cleaned = value.replace(/\D/g, '');
    const floatValue = parseFloat(cleaned) / 100;
    
    setRules(rules.map(r => {
      if (r.id === id) {
        return { 
          ...r, 
          [field]: floatValue,
          [`${field}_display`]: formatToCurrencyDisplay(floatValue)
        };
      }
      return r;
    }));
  };

  useEffect(() => {
    fetchRules();
  }, []);

  const fetchRules = async () => {
    setIsLoading(true);
    try {
      const response = await axios.get('/api/cashback-rules');
      const rulesWithDisplay = response.data.map(rule => ({
        ...rule,
        start_at_display: formatDateToBR(rule.start_at),
        end_at_display: formatDateToBR(rule.end_at),
        value_display: rule.type === 'VALOR_FIXO' ? formatToCurrencyDisplay(rule.value) : rule.value.toString(),
        min_order_value_display: formatToCurrencyDisplay(rule.min_order_value),
        isEditing: false
      }));
      setRules(rulesWithDisplay);
    } catch (error) {
      console.error("Error fetching cashback rules:", error);
      setRules([]);
      
      toast({ 
        variant: "destructive", 
        title: "Erro de Conexão", 
        description: "Não foi possível carregar as regras do servidor. Verifique se o backend está rodando." 
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddRule = () => {
    const today = new Date();
    const nextYear = new Date();
    nextYear.setFullYear(today.getFullYear() + 1);

    const startISO = today.toISOString().split('T')[0];
    const endISO = nextYear.toISOString().split('T')[0];

    const newRule = {
      id: `temp_${Date.now()}`,
      name: 'Nova Regra',
      type: 'PERCENTUAL',
      value: 0,
      min_order_value: 0,
      start_at: startISO,
      end_at: endISO,
      start_at_display: formatDateToBR(startISO),
      end_at_display: formatDateToBR(endISO),
      value_display: '0',
      min_order_value_display: formatToCurrencyDisplay(0),
      status: 'active',
      isEditing: true
    };
    setRules([...rules, newRule]);
  };

  const handleToggleEdit = (id) => {
    setRules(rules.map(r => r.id === id ? { ...r, isEditing: !r.isEditing } : r));
  };

  const handleRemoveRule = (id) => {
    setRuleToDelete(id);
  };

  const handleCancelNewRule = (id) => {
    setRules(rules.filter(r => r.id !== id));
  };

  const confirmDelete = async () => {
    if (!ruleToDelete) return;
    
    try {
        // Optimistic update
        setRules(rules.filter(r => r.id !== ruleToDelete));
        
        // Only delete from server if it's not a temporary rule
        if (!ruleToDelete.toString().startsWith('temp_')) {
          await axios.delete(`/api/cashback-rules/${ruleToDelete}`);
        }
        
        toast({ title: "Regra removida", description: "A regra foi removida com sucesso." });
        setRuleToDelete(null);
    } catch (error) {
        fetchRules(); // Revert
        toast({ variant: "destructive", title: "Erro", description: "Erro ao remover regra." });
    }
  };

  const cancelDelete = () => {
    setRuleToDelete(null);
  };

  const handleRuleChange = (id, field, value) => {
    setRules(rules.map(r => r.id === id ? { ...r, [field]: value } : r));
  };

  const handleSave = async () => {
    setIsLoading(true);
    try {
      // Save all rules (update existing or create new)
      await Promise.all(rules.map(async (rule) => {
        // Prepare rule object for saving
        const ruleToSave = {
          name: rule.name,
          type: rule.type,
          value: rule.value,
          min_order_value: rule.min_order_value,
          start_at: rule.start_at,
          end_at: rule.end_at,
          status: rule.status
        };

        if (rule.id.toString().startsWith('temp_')) {
          // Create new rule
          await axios.post('/api/cashback-rules', ruleToSave);
        } else {
          // Update existing rule
          await axios.put(`/api/cashback-rules/${rule.id}`, ruleToSave);
        }
      }));
      
      toast({ 
        title: "Sucesso", 
        description: "Regras de Cashback salvas com sucesso!",
        className: "bg-green-500 text-white"
      });
      
      // Refresh to ensure sync
      fetchRules();
    } catch (error) {
      console.error("Error saving rules:", error);
      toast({ 
        variant: "destructive", 
        title: "Erro", 
        description: "Erro ao salvar as regras." 
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full pb-20">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-black text-gray-800 flex items-center gap-3 dark:text-gray-100">
            <Wallet className="w-8 h-8 text-theme-primary" />
            Regras de Cashback
          </h1>
          <p className="text-gray-500 mt-2 dark:text-gray-400">
            Gerencie como e quando seus clientes ganham cashback.
          </p>
        </div>
        <Button onClick={handleSave} disabled={isLoading} className="bg-theme-primary hover:bg-theme-primary-dark text-theme-primary-foreground">
          <Save className="w-4 h-4 mr-2" />
          Salvar Alterações
        </Button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-8 dark:bg-gray-900 dark:border-gray-800">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Regras Ativas</h2>
          <Button onClick={handleAddRule} variant="outline" className="border-dashed border-2 dark:border-gray-700 dark:text-gray-200">
            <Plus className="w-4 h-4 mr-2" />
            Adicionar Regra
          </Button>
        </div>

        <div className="space-y-4">
          {rules.length === 0 ? (
            <div className="text-center py-10 bg-gray-50 rounded-lg border border-dashed border-gray-200 dark:bg-gray-950 dark:border-gray-800">
              <p className="text-gray-500 dark:text-gray-400">Nenhuma regra de cashback configurada.</p>
            </div>
          ) : (
            rules.map((rule) => (
              <div key={rule.id} className={`bg-gray-50 p-4 rounded-xl border transition-all hover:shadow-md dark:bg-gray-950 dark:border-gray-800 ${rule.isEditing ? 'border-theme-primary/30 bg-theme-primary/5 dark:border-theme-primary/40 dark:bg-theme-primary/10' : 'border-gray-200'}`}>
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    {!rule.isEditing && (
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`px-2 py-0.5 rounded text-xs font-bold ${rule.status === 'active' ? 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-300' : 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-300'}`}>
                          {rule.status === 'active' ? 'ATIVO' : 'INATIVO'}
                        </span>
                        <h3 className="font-bold text-gray-800 dark:text-gray-100">{rule.name}</h3>
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      variant="ghost" 
                      size="sm"
                      className="text-gray-500 hover:text-theme-primary hover:bg-theme-primary/10 dark:text-gray-300 dark:hover:text-theme-primary-light dark:hover:bg-theme-primary/20"
                      onClick={() => handleToggleEdit(rule.id)}
                    >
                      {rule.isEditing ? <CheckCircle className="w-4 h-4 mr-1" /> : <Edit2 className="w-4 h-4 mr-1" />}
                      {rule.isEditing ? 'Concluir' : 'Editar'}
                    </Button>
                    {rule.isEditing && rule.id.toString().startsWith('temp_') && (
                      <Button 
                        variant="ghost" 
                        size="sm"
                        className="text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:text-gray-100 dark:hover:bg-gray-800"
                        onClick={() => handleCancelNewRule(rule.id)}
                      >
                        <XCircle className="w-4 h-4 mr-1" />
                        Cancelar
                      </Button>
                    )}
                    {rule.isEditing && (
                      <Button 
                        variant="ghost" 
                        size="sm"
                        className="text-red-500 hover:bg-red-50 hover:text-red-700 dark:text-red-300 dark:hover:bg-red-900/20"
                        onClick={() => handleRemoveRule(rule.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Nome da Regra</label>
                    <input
                      type="text"
                      disabled={!rule.isEditing}
                      value={rule.name}
                      onChange={(e) => handleRuleChange(rule.id, 'name', e.target.value)}
                      className={`w-full p-2 border rounded-lg outline-none transition-colors ${
                        rule.isEditing 
                          ? 'border-gray-300 focus:ring-2 focus:ring-theme-primary bg-white dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100' 
                          : 'border-transparent bg-transparent text-gray-800 font-medium px-0 dark:text-gray-100'
                      }`}
                      placeholder="Ex: Cashback de Natal"
                    />
                  </div>
                  
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Tipo</label>
                    <select
                      disabled={!rule.isEditing}
                      value={rule.type}
                      onChange={(e) => handleRuleChange(rule.id, 'type', e.target.value)}
                      className={`w-full p-2 border rounded-lg outline-none transition-colors ${
                        rule.isEditing 
                          ? 'border-gray-300 focus:ring-2 focus:ring-theme-primary bg-white dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100' 
                          : 'border-transparent bg-transparent text-gray-800 font-medium px-0 appearance-none dark:text-gray-100'
                      }`}
                    >
                      <option value="PERCENTUAL">Percentual (%)</option>
                      <option value="VALOR_FIXO">Valor Fixo (R$)</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Valor {rule.type === 'PERCENTUAL' ? '(%)' : '(R$)'}</label>
                    <div className="relative">
                      {rule.type === 'VALOR_FIXO' ? (
                        <>
                          <DollarSign className={`absolute left-3 top-2.5 w-4 h-4 text-gray-400 ${!rule.isEditing && 'hidden'} dark:text-gray-500`} />
                          <input
                            type="text"
                            disabled={!rule.isEditing}
                            value={rule.value_display || ''}
                            onChange={(e) => handleCurrencyInput(rule.id, 'value', e.target.value)}
                            className={`w-full p-2 border rounded-lg outline-none transition-colors ${
                              rule.isEditing 
                                ? 'pl-9 border-gray-300 focus:ring-2 focus:ring-theme-primary bg-white dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100' 
                                : 'border-transparent bg-transparent text-gray-800 font-medium px-0 dark:text-gray-100'
                            }`}
                          />
                        </>
                      ) : (
                        <>
                          <Percent className={`absolute left-3 top-2.5 w-4 h-4 text-gray-400 ${!rule.isEditing && 'hidden'} dark:text-gray-500`} />
                          <input
                            type="number"
                            disabled={!rule.isEditing}
                            value={rule.value}
                            onChange={(e) => handleRuleChange(rule.id, 'value', parseFloat(e.target.value))}
                            className={`w-full p-2 border rounded-lg outline-none transition-colors ${
                              rule.isEditing 
                                ? 'pl-9 border-gray-300 focus:ring-2 focus:ring-theme-primary bg-white dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100' 
                                : 'border-transparent bg-transparent text-gray-800 font-medium px-0 dark:text-gray-100'
                            }`}
                          />
                        </>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Pedido Mínimo (R$)</label>
                    <div className="relative">
                      <DollarSign className={`absolute left-3 top-2.5 w-4 h-4 text-gray-400 ${!rule.isEditing && 'hidden'} dark:text-gray-500`} />
                      <input
                        type="text"
                        disabled={!rule.isEditing}
                        value={rule.min_order_value_display || ''}
                        onChange={(e) => handleCurrencyInput(rule.id, 'min_order_value', e.target.value)}
                        className={`w-full p-2 border rounded-lg outline-none transition-colors ${
                          rule.isEditing 
                            ? 'pl-9 border-gray-300 focus:ring-2 focus:ring-theme-primary bg-white dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100' 
                            : 'border-transparent bg-transparent text-gray-800 font-medium px-0 dark:text-gray-100'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-gray-200 pt-4 dark:border-gray-800">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-500 flex items-center gap-1 dark:text-gray-400">
                      <Calendar className="w-3 h-3" /> Início
                    </label>
                    <input
                      type="text"
                      disabled={!rule.isEditing}
                      placeholder="DD/MM/AAAA"
                      maxLength={10}
                      value={rule.start_at_display || ''}
                      onChange={(e) => handleDateInput(rule.id, 'start_at', e.target.value)}
                      className={`w-full p-2 border rounded-lg outline-none transition-colors ${
                        rule.isEditing 
                          ? 'border-gray-300 focus:ring-2 focus:ring-theme-primary bg-white dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100' 
                          : 'border-transparent bg-transparent text-gray-800 font-medium px-0 dark:text-gray-100'
                      }`}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-500 flex items-center gap-1 dark:text-gray-400">
                      <Calendar className="w-3 h-3" /> Fim
                    </label>
                    <input
                      type="text"
                      disabled={!rule.isEditing}
                      placeholder="DD/MM/AAAA"
                      maxLength={10}
                      value={rule.end_at_display || ''}
                      onChange={(e) => handleDateInput(rule.id, 'end_at', e.target.value)}
                      className={`w-full p-2 border rounded-lg outline-none transition-colors ${
                        rule.isEditing 
                          ? 'border-gray-300 focus:ring-2 focus:ring-theme-primary bg-white dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100' 
                          : 'border-transparent bg-transparent text-gray-800 font-medium px-0 dark:text-gray-100'
                      }`}
                    />
                  </div>

                  <div className="flex items-end justify-between gap-4">
                    <div className="flex-1 space-y-1">
                      <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Status</label>
                      <select
                        disabled={!rule.isEditing}
                        value={rule.status}
                        onChange={(e) => handleRuleChange(rule.id, 'status', e.target.value)}
                        className={`w-full p-2 border rounded-lg outline-none font-medium transition-colors ${
                          rule.isEditing 
                            ? (rule.status === 'active' 
                                ? 'bg-green-50 border-green-200 text-green-700 focus:ring-green-500 dark:bg-green-900/20 dark:border-green-800 dark:text-green-300' 
                                : 'bg-red-50 border-red-200 text-red-700 focus:ring-red-500 dark:bg-red-900/20 dark:border-red-800 dark:text-red-300')
                            : 'border-transparent bg-transparent px-0 appearance-none ' + (rule.status === 'active' ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300')
                        }`}
                      >
                        <option value="active">Ativo</option>
                        <option value="inactive">Inativo</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-100 rounded-xl p-6 dark:bg-blue-900/10 dark:border-blue-900/40">
        <h3 className="text-lg font-bold text-blue-900 mb-2 flex items-center gap-2 dark:text-blue-200">
          <CheckCircle className="w-5 h-5" />
          Boas Práticas de Cashback
        </h3>
        <ul className="space-y-2 text-sm text-blue-800 dark:text-blue-200">
          <li className="flex items-start gap-2">
            <span className="mt-1">•</span>
            O cashback deve ser gerado apenas quando o pedido estiver com status <strong>PEDIDO_ENTREGUE</strong> ou <strong>PEDIDO_CONFIRMADO</strong>.
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1">•</span>
            Mantenha sempre uma data de expiração para os créditos gerados (recomendado: 30 a 90 dias).
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1">•</span>
            Não permita o uso de cashback para pagar frete ou impostos; limite o uso apenas para produtos.
          </li>
        </ul>
      </div>

      {/* Delete Confirmation Modal */}
      {ruleToDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in duration-200 dark:bg-gray-900">
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4 dark:bg-red-900/30">
                <Trash2 className="w-6 h-6 text-red-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2 dark:text-gray-100">Excluir Regra?</h3>
              <p className="text-gray-500 mb-6 dark:text-gray-400">
                Tem certeza que deseja excluir esta regra de cashback? Esta ação não pode ser desfeita.
              </p>
              <div className="flex gap-3 w-full">
                <Button 
                  variant="outline" 
                  className="flex-1 border-gray-300 dark:border-gray-700 dark:text-gray-200"
                  onClick={cancelDelete}
                >
                  Cancelar
                </Button>
                <Button 
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                  onClick={confirmDelete}
                >
                  Sim, Excluir
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CashbackRules;
