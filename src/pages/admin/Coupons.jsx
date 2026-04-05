import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Ticket, Plus, Trash2, Save, Calendar, DollarSign, Percent, CheckCircle, XCircle, Edit2, Copy, AlertCircle 
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';

const Coupons = () => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [coupons, setCoupons] = useState([]);
  const [couponToDelete, setCouponToDelete] = useState(null);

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
    
    setCoupons(coupons.map(c => {
      if (c.id === id) {
        const updated = { ...c, [`${field}_display`]: v, hasChanged: true };
        if (v.length === 10) {
          const isoDate = formatDateToISO(v);
          if (isoDate) updated[field] = isoDate;
        }
        return updated;
      }
      return c;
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
    const cleaned = value.replace(/\D/g, '');
    const floatValue = parseFloat(cleaned) / 100;
    
    setCoupons(coupons.map(c => {
      if (c.id === id) {
        return { 
          ...c, 
          [field]: floatValue,
          [`${field}_display`]: formatToCurrencyDisplay(floatValue),
          hasChanged: true
        };
      }
      return c;
    }));
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  const fetchCoupons = async () => {
    setIsLoading(true);
    try {
      const response = await axios.get('/api/coupons');
      const formatted = response.data.coupons.map(c => ({
        ...c,
        start_at_display: formatDateToBR(c.start_at),
        end_at_display: formatDateToBR(c.end_at),
        value_display: c.type === 'PERCENTUAL' ? c.value.toString() : formatToCurrencyDisplay(c.value),
        min_order_value_display: formatToCurrencyDisplay(c.min_order_value),
        max_discount_display: c.max_discount ? formatToCurrencyDisplay(c.max_discount) : '',
        isEditing: false
      }));
      setCoupons(formatted);
    } catch (error) {
      console.error("Error fetching coupons:", error);
      toast({ 
        variant: "destructive", 
        title: "Erro de Conexão", 
        description: "Não foi possível carregar os cupons." 
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddCoupon = () => {
    const today = new Date();
    const nextMonth = new Date();
    nextMonth.setMonth(today.getMonth() + 1);

    const startISO = today.toISOString().split('T')[0];
    const endISO = nextMonth.toISOString().split('T')[0];

    const newCoupon = {
      id: `temp_${Date.now()}`,
      code: '',
      type: 'PERCENTUAL',
      value: 0,
      min_order_value: 0,
      max_discount: null,
      start_at: startISO,
      end_at: endISO,
      usage_limit: null,
      usage_per_user: 1,
      stackable: 0,
      status: 'active',
      start_at_display: formatDateToBR(startISO),
      end_at_display: formatDateToBR(endISO),
      value_display: '0',
      min_order_value_display: formatToCurrencyDisplay(0),
      max_discount_display: '',
      isEditing: true,
      hasChanged: true
    };
    setCoupons([newCoupon, ...coupons]);
  };

  const handleToggleEdit = (id) => {
    setCoupons(coupons.map(c => c.id === id ? { ...c, isEditing: !c.isEditing } : c));
  };

  const handleRemoveCoupon = (id) => {
    setCouponToDelete(id);
  };

  const handleCancelNewCoupon = (id) => {
    setCoupons(coupons.filter(c => c.id !== id));
  };

  const confirmDelete = async () => {
    if (!couponToDelete) return;
    
    try {
        setCoupons(coupons.filter(c => c.id !== couponToDelete));
        
        if (!couponToDelete.toString().startsWith('temp_')) {
          await axios.delete(`/api/coupons/${couponToDelete}`);
        }
        
        toast({ title: "Cupom removido", description: "O cupom foi excluído com sucesso." });
        setCouponToDelete(null);
    } catch (error) {
        fetchCoupons();
        toast({ variant: "destructive", title: "Erro", description: "Erro ao excluir cupom." });
    }
  };

  const handleCouponChange = (id, field, value) => {
    setCoupons(coupons.map(c => c.id === id ? { ...c, [field]: value, hasChanged: true } : c));
  };

  const handleSave = async () => {
    setIsLoading(true);
    try {
      // Filter only editing or new coupons could be an optimization, but for now we check isEditing
      // Actually, standard is to save everything or just what changed. 
      // To simplify, we will iterate and save those marked as hasChanged or new.
      
      const couponsToSave = coupons.filter(c => c.hasChanged || c.id.toString().startsWith('temp_'));
      
      if (couponsToSave.length === 0) {
        toast({ description: "Nenhuma alteração para salvar." });
        setIsLoading(false);
        return;
      }

      for (const coupon of couponsToSave) {
        if (!coupon.code) {
          toast({ variant: "destructive", title: "Erro", description: "O código do cupom é obrigatório." });
          setIsLoading(false);
          return;
        }

        const payload = {
          code: coupon.code,
          type: coupon.type,
          value: coupon.value,
          min_order_value: coupon.min_order_value,
          max_discount: coupon.max_discount,
          start_at: coupon.start_at,
          end_at: coupon.end_at,
          usage_limit: (coupon.usage_limit === '' || coupon.usage_limit === null || coupon.usage_limit === undefined) ? null : parseInt(coupon.usage_limit, 10),
          usage_per_user: (coupon.usage_per_user === '' || coupon.usage_per_user === null || coupon.usage_per_user === undefined) ? null : parseInt(coupon.usage_per_user, 10),
          stackable: coupon.stackable,
          status: coupon.status
        };

        if (coupon.id.toString().startsWith('temp_')) {
          await axios.post('/api/coupons', payload);
        } else {
          await axios.put(`/api/coupons/${coupon.id}`, payload);
        }
      }
      
      toast({ 
        title: "Sucesso", 
        description: "Cupons salvos com sucesso!",
        className: "bg-green-500 text-white"
      });
      
      fetchCoupons();
    } catch (error) {
      console.error("Error saving coupons:", error);
      toast({ 
        variant: "destructive", 
        title: "Erro ao salvar", 
        description: error.response?.data?.message || "Erro ao salvar os cupons." 
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto pb-20">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-black text-gray-800 flex items-center gap-3 dark:text-gray-100">
            <Ticket className="w-8 h-8 text-theme-primary" />
            Gerenciamento de Cupons
          </h1>
          <p className="text-gray-500 mt-2 dark:text-gray-400">
            Crie e gerencie códigos de desconto para suas campanhas.
          </p>
        </div>
        <Button onClick={handleSave} disabled={isLoading} className="bg-theme-primary hover:bg-theme-primary-dark text-theme-primary-foreground">
          <Save className="w-4 h-4 mr-2" />
          Salvar Alterações
        </Button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-8 dark:bg-gray-900 dark:border-gray-800">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Cupons Cadastrados</h2>
          <Button onClick={handleAddCoupon} variant="outline" className="border-dashed border-2 dark:border-gray-700 dark:text-gray-200">
            <Plus className="w-4 h-4 mr-2" />
            Novo Cupom
          </Button>
        </div>

        <div className="space-y-4">
          {coupons.length === 0 ? (
            <div className="text-center py-10 bg-gray-50 rounded-lg border border-dashed border-gray-200 dark:bg-gray-950 dark:border-gray-800">
              <p className="text-gray-500 dark:text-gray-400">Nenhum cupom cadastrado.</p>
            </div>
          ) : (
            coupons.map((coupon) => (
              <div key={coupon.id} className={`bg-gray-50 p-4 rounded-xl border transition-all hover:shadow-md dark:bg-gray-950 dark:border-gray-800 ${coupon.isEditing ? 'border-theme-primary/20 bg-theme-primary/5 dark:border-theme-primary/20 dark:bg-theme-primary/10' : 'border-gray-200'}`}>
                {/* Header Row */}
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    {!coupon.isEditing && (
                      <div className="flex items-center gap-3 mb-2">
                        <span className={`px-2 py-0.5 rounded text-xs font-bold ${coupon.status === 'active' ? 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-300' : 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-300'}`}>
                          {coupon.status === 'active' ? 'ATIVO' : 'INATIVO'}
                        </span>
                        <h3 className="text-lg font-black text-gray-800 tracking-wider flex items-center gap-2 dark:text-gray-100">
                          {coupon.code}
                          <button onClick={() => navigator.clipboard.writeText(coupon.code)} className="text-gray-400 hover:text-theme-primary dark:text-gray-500 dark:hover:text-theme-primary">
                            <Copy className="w-4 h-4" />
                          </button>
                        </h3>
                        <span className="text-sm text-gray-500 bg-gray-200 px-2 py-0.5 rounded-full dark:bg-gray-800 dark:text-gray-300">
                          {coupon.type === 'PERCENTUAL' ? 'Desconto %' : coupon.type === 'VALOR_FIXO' ? 'Desconto R$' : 'Frete Grátis'}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      variant="ghost" 
                      size="sm"
                      className="text-gray-500 hover:text-theme-primary hover:bg-theme-primary/10 dark:text-gray-300 dark:hover:text-theme-primary dark:hover:bg-theme-primary/20"
                      onClick={() => handleToggleEdit(coupon.id)}
                    >
                      {coupon.isEditing ? <CheckCircle className="w-4 h-4 mr-1" /> : <Edit2 className="w-4 h-4 mr-1" />}
                      {coupon.isEditing ? 'Pronto' : 'Editar'}
                    </Button>
                    {coupon.isEditing && coupon.id.toString().startsWith('temp_') && (
                      <Button 
                        variant="ghost" 
                        size="sm"
                        className="text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:text-gray-100 dark:hover:bg-gray-800"
                        onClick={() => handleCancelNewCoupon(coupon.id)}
                      >
                        <XCircle className="w-4 h-4 mr-1" />
                        Cancelar
                      </Button>
                    )}
                    {coupon.isEditing && (
                      <Button 
                        variant="ghost" 
                        size="sm"
                        className="text-red-500 hover:bg-red-50 hover:text-red-700 dark:text-red-300 dark:hover:bg-red-900/20"
                        onClick={() => handleRemoveCoupon(coupon.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>

                {/* Form Fields Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                  {/* Code */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">CÓDIGO (Ex: DESC10)</label>
                    <input
                      type="text"
                      disabled={!coupon.isEditing}
                      value={coupon.code}
                      onChange={(e) => handleCouponChange(coupon.id, 'code', e.target.value.toUpperCase())}
                      className={`w-full p-2 border rounded-lg outline-none uppercase font-bold tracking-wider transition-colors ${
                        coupon.isEditing 
                          ? 'border-gray-300 focus:ring-2 focus:ring-theme-primary bg-white dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100' 
                          : 'border-transparent bg-transparent text-gray-800 px-0 dark:text-gray-100'
                      }`}
                      placeholder="CÓDIGO"
                    />
                  </div>
                  
                  {/* Type */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Tipo de Desconto</label>
                    <select
                      disabled={!coupon.isEditing}
                      value={coupon.type}
                      onChange={(e) => handleCouponChange(coupon.id, 'type', e.target.value)}
                      className={`w-full p-2 border rounded-lg outline-none transition-colors ${
                        coupon.isEditing 
                          ? 'border-gray-300 focus:ring-2 focus:ring-theme-primary bg-white dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100' 
                          : 'border-transparent bg-transparent text-gray-800 font-medium px-0 appearance-none dark:text-gray-100'
                      }`}
                    >
                      <option value="PERCENTUAL">Percentual (%)</option>
                      <option value="VALOR_FIXO">Valor Fixo (R$)</option>
                      <option value="FRETE_GRATIS">Frete Grátis</option>
                    </select>
                  </div>

                  {/* Value */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Valor do Desconto</label>
                    <div className="relative">
                      {coupon.type === 'VALOR_FIXO' ? (
                        <>
                          <DollarSign className={`absolute left-3 top-2.5 w-4 h-4 text-gray-400 ${!coupon.isEditing && 'hidden'} dark:text-gray-500`} />
                          <input
                            type="text"
                            disabled={!coupon.isEditing}
                            value={coupon.value_display || ''}
                            onChange={(e) => handleCurrencyInput(coupon.id, 'value', e.target.value)}
                            className={`w-full p-2 border rounded-lg outline-none transition-colors ${
                              coupon.isEditing 
                                ? 'pl-9 border-gray-300 focus:ring-2 focus:ring-theme-primary bg-white dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100' 
                                : 'border-transparent bg-transparent text-gray-800 font-medium px-0 dark:text-gray-100'
                            }`}
                          />
                        </>
                      ) : coupon.type === 'PERCENTUAL' ? (
                        <>
                          <Percent className={`absolute left-3 top-2.5 w-4 h-4 text-gray-400 ${!coupon.isEditing && 'hidden'} dark:text-gray-500`} />
                          <input
                            type="number"
                            disabled={!coupon.isEditing}
                            value={coupon.value}
                            onChange={(e) => handleCouponChange(coupon.id, 'value', parseFloat(e.target.value))}
                            className={`w-full p-2 border rounded-lg outline-none transition-colors ${
                              coupon.isEditing 
                                ? 'pl-9 border-gray-300 focus:ring-2 focus:ring-theme-primary bg-white dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100' 
                                : 'border-transparent bg-transparent text-gray-800 font-medium px-0 dark:text-gray-100'
                            }`}
                          />
                        </>
                      ) : (
                        <div className="p-2 text-gray-500 italic text-sm dark:text-gray-400">N/A</div>
                      )}
                    </div>
                  </div>

                  {/* Min Order */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Mínimo do Pedido</label>
                    <div className="relative">
                      <DollarSign className={`absolute left-3 top-2.5 w-4 h-4 text-gray-400 ${!coupon.isEditing && 'hidden'} dark:text-gray-500`} />
                      <input
                        type="text"
                        disabled={!coupon.isEditing}
                        value={coupon.min_order_value_display || ''}
                        onChange={(e) => handleCurrencyInput(coupon.id, 'min_order_value', e.target.value)}
                        className={`w-full p-2 border rounded-lg outline-none transition-colors ${
                          coupon.isEditing 
                            ? 'pl-9 border-gray-300 focus:ring-2 focus:ring-theme-primary bg-white dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100' 
                            : 'border-transparent bg-transparent text-gray-800 font-medium px-0 dark:text-gray-100'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {/* Advanced Fields Row */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 border-t border-gray-200 pt-4 dark:border-gray-800">
                   {/* Dates */}
                   <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-500 flex items-center gap-1 dark:text-gray-400">
                      <Calendar className="w-3 h-3" /> Validade (Início - Fim)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        disabled={!coupon.isEditing}
                        placeholder="DD/MM/AAAA"
                        maxLength={10}
                        value={coupon.start_at_display || ''}
                        onChange={(e) => handleDateInput(coupon.id, 'start_at', e.target.value)}
                        className={`w-1/2 p-2 border rounded-lg outline-none text-sm transition-colors ${
                          coupon.isEditing 
                            ? 'border-gray-300 focus:ring-2 focus:ring-theme-primary bg-white dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100' 
                            : 'border-transparent bg-transparent text-gray-800 font-medium px-0 dark:text-gray-100'
                        }`}
                      />
                      <span className="text-gray-400 self-center dark:text-gray-500">-</span>
                      <input
                        type="text"
                        disabled={!coupon.isEditing}
                        placeholder="DD/MM/AAAA"
                        maxLength={10}
                        value={coupon.end_at_display || ''}
                        onChange={(e) => handleDateInput(coupon.id, 'end_at', e.target.value)}
                        className={`w-1/2 p-2 border rounded-lg outline-none text-sm transition-colors ${
                          coupon.isEditing 
                            ? 'border-gray-300 focus:ring-2 focus:ring-theme-primary bg-white dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100' 
                            : 'border-transparent bg-transparent text-gray-800 font-medium px-0 dark:text-gray-100'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Limits */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Limites (Global / Por Usuário)</label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        disabled={!coupon.isEditing}
                        placeholder="∞"
                        value={coupon.usage_limit ?? ''}
                        onChange={(e) => handleCouponChange(coupon.id, 'usage_limit', e.target.value)}
                        className={`w-1/2 p-2 border rounded-lg outline-none text-sm transition-colors ${
                          coupon.isEditing 
                            ? 'border-gray-300 focus:ring-2 focus:ring-theme-primary bg-white dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100' 
                            : 'border-transparent bg-transparent text-gray-800 font-medium px-0 dark:text-gray-100'
                        }`}
                        title="Limite Total de Usos"
                      />
                      <span className="text-gray-400 self-center dark:text-gray-500">/</span>
                      <input
                        type="number"
                        disabled={!coupon.isEditing}
                        placeholder="∞"
                        value={coupon.usage_per_user ?? ''}
                        onChange={(e) => handleCouponChange(coupon.id, 'usage_per_user', e.target.value)}
                        className={`w-1/2 p-2 border rounded-lg outline-none text-sm transition-colors ${
                          coupon.isEditing 
                            ? 'border-gray-300 focus:ring-2 focus:ring-theme-primary bg-white dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100' 
                            : 'border-transparent bg-transparent text-gray-800 font-medium px-0 dark:text-gray-100'
                        }`}
                        title="Limite por Usuário"
                      />
                    </div>
                  </div>

                  {/* Max Discount */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Teto de Desconto</label>
                    <div className="relative">
                      <DollarSign className={`absolute left-3 top-2.5 w-4 h-4 text-gray-400 ${!coupon.isEditing && 'hidden'} dark:text-gray-500`} />
                      <input
                        type="text"
                        disabled={!coupon.isEditing}
                        value={coupon.max_discount_display || ''}
                        onChange={(e) => handleCurrencyInput(coupon.id, 'max_discount', e.target.value)}
                        placeholder="Sem limite"
                        className={`w-full p-2 border rounded-lg outline-none transition-colors ${
                          coupon.isEditing 
                            ? 'pl-9 border-gray-300 focus:ring-2 focus:ring-theme-primary bg-white dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100' 
                            : 'border-transparent bg-transparent text-gray-800 font-medium px-0 dark:text-gray-100'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Status & Stackable */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Status</label>
                    <div className="flex items-center gap-4">
                      <select
                        disabled={!coupon.isEditing}
                        value={coupon.status}
                        onChange={(e) => handleCouponChange(coupon.id, 'status', e.target.value)}
                        className={`p-2 border rounded-lg outline-none font-medium transition-colors ${
                          coupon.isEditing 
                            ? (coupon.status === 'active' 
                                ? 'bg-green-50 border-green-200 text-green-700 dark:bg-green-900/20 dark:border-green-800 dark:text-green-300' 
                                : 'bg-red-50 border-red-200 text-red-700 dark:bg-red-900/20 dark:border-red-800 dark:text-red-300')
                            : 'border-transparent bg-transparent px-0 appearance-none ' + (coupon.status === 'active' ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300')
                        }`}
                      >
                        <option value="active">Ativo</option>
                        <option value="inactive">Inativo</option>
                      </select>

                      {coupon.isEditing && (
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input 
                            type="checkbox" 
                            checked={!!coupon.stackable}
                            onChange={(e) => handleCouponChange(coupon.id, 'stackable', e.target.checked ? 1 : 0)}
                            className="w-4 h-4 text-theme-primary rounded focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-900"
                          />
                          <span className="text-xs text-gray-600 dark:text-gray-300">Acumulativo?</span>
                        </label>
                      )}
                      {!coupon.isEditing && coupon.stackable === 1 && (
                         <span className="text-xs bg-theme-primary/10 text-theme-primary px-2 py-0.5 rounded-full border border-theme-primary/20 dark:bg-theme-primary/20 dark:border-theme-primary/20 dark:text-theme-primary">Acumulativo</span>
                      )}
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
          <AlertCircle className="w-5 h-5" />
          Regras de Cupons
        </h3>
        <ul className="space-y-2 text-sm text-blue-800 dark:text-blue-200">
          <li className="flex items-start gap-2">
            <span className="mt-1">•</span>
            Cupons são aplicados no <strong>Subtotal</strong> do pedido, antes do cálculo de frete.
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1">•</span>
            Defina sempre um <strong>Teto de Desconto</strong> para cupons percentuais para evitar prejuízos.
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1">•</span>
            <strong>Acumulativo:</strong> Se marcado, este cupom pode ser usado junto com outras promoções.
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1">•</span>
            <strong>Limite Global:</strong> Define quantas vezes o cupom pode ser usado no total por toda a loja (Ex: "Válido para os primeiros 100 pedidos"). Deixe em branco para ilimitado.
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1">•</span>
            <strong>Limite por Usuário:</strong> Define quantas vezes um único cliente (CPF) pode usar este mesmo cupom. O padrão é 1 vez.
          </li>
        </ul>
      </div>

      {/* Delete Modal */}
      {couponToDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 dark:bg-gray-900">
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4 dark:bg-red-900/30">
                <Trash2 className="w-6 h-6 text-red-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2 dark:text-gray-100">Excluir Cupom?</h3>
              <p className="text-gray-500 mb-6 dark:text-gray-400">
                Tem certeza que deseja excluir este cupom? O histórico de uso será mantido, mas ele não poderá mais ser usado.
              </p>
              <div className="flex gap-3 w-full">
                <Button variant="outline" className="flex-1" onClick={() => setCouponToDelete(null)}>Cancelar</Button>
                <Button className="flex-1 bg-red-600 hover:bg-red-700 text-white" onClick={confirmDelete}>Excluir</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Coupons;
