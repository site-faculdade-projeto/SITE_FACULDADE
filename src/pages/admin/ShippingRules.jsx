import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Truck, Plus, Trash2, Save, MapPin, Package, Scale, 
  DollarSign, Store, AlertCircle, X, Zap
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import MoneyInput from '@/components/ui/MoneyInput';
import { useToast } from '@/components/ui/use-toast';
import { motion } from 'framer-motion';

const ShippingRules = () => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  // Initial State
  const [weightRules, setWeightRules] = useState([]);
  const [volumeRules, setVolumeRules] = useState([]);
  const [regionRules, setRegionRules] = useState([]);
  
  // Shipping Methods State
  const [shippingMethods, setShippingMethods] = useState([]);
  const [isAddingMethod, setIsAddingMethod] = useState(false);
  const [newMethodName, setNewMethodName] = useState('');

  const [freeShipping, setFreeShipping] = useState({
    enabled: true,
    threshold: 299.00
  });

  const [storePickup, setStorePickup] = useState({
    enabled: true,
    cost: 0,
    label: 'Retirada em loja'
  });

  const [melhorEnvio, setMelhorEnvio] = useState({
    enabled: false,
    token: '',
    originCep: ''
  });

  useEffect(() => {
    fetchRules();
  }, []);

  const fetchRules = async () => {
    try {
      const response = await axios.get('/api/shipping');
      if (response.data.success) {
        const { data } = response.data;
        setWeightRules(data.weightRules);
        setVolumeRules(data.volumeRules);
        setRegionRules(data.regionRules);
        setFreeShipping(data.freeShipping);
        setStorePickup(data.storePickup);
        if (data.shippingMethods) {
          setShippingMethods(data.shippingMethods);
        }
        if (data.melhorEnvio) {
          setMelhorEnvio(data.melhorEnvio);
        }
      }
    } catch (error) {
      console.error("Error fetching rules:", error);
      toast({ variant: "destructive", title: "Erro", description: "Não foi possível carregar as regras." });
    }
  };

  // Handlers
  const handleAddWeightRule = () => {
    setWeightRules([...weightRules, { id: Date.now(), maxWeight: '', method: '', price: '' }]);
  };

  const handleRemoveWeightRule = (id) => {
    setWeightRules(weightRules.filter(r => r.id !== id));
  };

  const handleWeightRuleChange = (id, field, value) => {
    setWeightRules(weightRules.map(r => r.id === id ? { ...r, [field]: value } : r));
  };

  const handleAddVolumeRule = () => {
    setVolumeRules([...volumeRules, { id: Date.now(), condition: '', carrier: '', price: '' }]);
  };

  const handleRemoveVolumeRule = (id) => {
    setVolumeRules(volumeRules.filter(r => r.id !== id));
  };

  const handleVolumeRuleChange = (id, field, value) => {
    setVolumeRules(volumeRules.map(r => r.id === id ? { ...r, [field]: value } : r));
  };

  const handleAddRegionRule = () => {
    setRegionRules([...regionRules, { id: Date.now(), region: '', carrier: '', price: '' }]);
  };

  const handleRemoveRegionRule = (id) => {
    setRegionRules(regionRules.filter(r => r.id !== id));
  };

  const handleRegionRuleChange = (id, field, value) => {
    setRegionRules(regionRules.map(r => r.id === id ? { ...r, [field]: value } : r));
  };

  // Methods Handlers
  const handleAddMethod = () => {
    if (!newMethodName.trim()) return;
    const newMethod = { id: Date.now(), name: newMethodName.trim() };
    setShippingMethods([...shippingMethods, newMethod]);
    setNewMethodName('');
    setIsAddingMethod(false);
    toast({ title: "Método adicionado", description: `"${newMethod.name}" foi adicionado à lista.` });
  };

  const handleRemoveMethod = (id) => {
    setShippingMethods(shippingMethods.filter(m => m.id !== id));
  };

  const handleSave = async () => {
    setIsLoading(true);
    try {
      const payload = {
        weightRules,
        volumeRules,
        regionRules,
        freeShipping,
        storePickup,
        shippingMethods,
        melhorEnvio
      };
      
      const response = await axios.post('/api/shipping', payload);
      
      if (response.data.success) {
        toast({
          title: "Configurações Salvas",
          description: "As regras de frete foram atualizadas com sucesso.",
        });
        // Refresh to ensure IDs are synced (optional but good practice)
        fetchRules();
      }
    } catch (error) {
      console.error(error);
      toast({
        variant: "destructive",
        title: "Erro ao Salvar",
        description: "Ocorreu um erro ao salvar as regras.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto pb-20">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3 dark:text-gray-100">
            <Truck className="w-8 h-8 text-theme-primary" />
            Regras de Frete
          </h1>
          <p className="text-gray-500 mt-1 dark:text-gray-400">Configure métodos de envio, transportadoras e regras condicionais.</p>
        </div>
        <Button onClick={handleSave} disabled={isLoading} className="bg-theme-primary hover:bg-theme-primary/90 text-white shadow-lg shadow-theme-primary/20">
          {isLoading ? 'Salvando...' : 'Salvar Alterações'}
          {!isLoading && <Save className="w-4 h-4 ml-2" />}
        </Button>
      </div>

      <div className="space-y-6">

        {/* Shipping Methods Management */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 dark:bg-gray-900 dark:border-gray-800">
          <div className="flex justify-between items-center mb-6 border-b pb-4 dark:border-gray-800">
            <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2 dark:text-gray-100">
              <Truck className="w-5 h-5 text-indigo-500" />
              Métodos de Envio Disponíveis
            </h3>
            {!isAddingMethod ? (
              <Button variant="outline" size="sm" onClick={() => setIsAddingMethod(true)} className="text-indigo-600 border-indigo-200 hover:bg-indigo-50 dark:text-indigo-300 dark:border-indigo-800 dark:hover:bg-indigo-900/20">
                <Plus className="w-4 h-4 mr-2" /> Novo Método
              </Button>
            ) : (
               <div className="flex gap-2">
                 <input 
                   autoFocus
                   type="text" 
                   value={newMethodName}
                   onChange={(e) => setNewMethodName(e.target.value)}
                   onKeyDown={(e) => e.key === 'Enter' && handleAddMethod()}
                   placeholder="Nome do método..."
                   className="p-1 px-3 border rounded-lg outline-none focus:ring-2 focus:ring-indigo-200 dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                 />
                 <Button size="sm" onClick={handleAddMethod} className="bg-indigo-600 hover:bg-indigo-700 text-white">Adicionar</Button>
                 <Button size="sm" variant="ghost" onClick={() => setIsAddingMethod(false)} className="dark:text-gray-300 dark:hover:bg-gray-800"><X className="w-4 h-4" /></Button>
               </div>
            )}
          </div>
          
          <div className="flex flex-wrap gap-3">
            {shippingMethods.map((method) => (
              <div key={method.id} className="flex items-center gap-2 bg-indigo-50 text-indigo-800 px-3 py-1.5 rounded-full border border-indigo-100 shadow-sm dark:bg-indigo-900/20 dark:text-indigo-200 dark:border-indigo-800">
                <span className="font-medium">{method.name}</span>
                <button onClick={() => handleRemoveMethod(method.id)} className="text-indigo-400 hover:text-red-500 transition-colors dark:text-indigo-300">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
            {shippingMethods.length === 0 && <p className="text-gray-400 italic dark:text-gray-500">Nenhum método cadastrado. Adicione um para começar.</p>}
          </div>
        </motion.div>
        
        {/* Melhor Envio Integration */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 dark:bg-gray-900 dark:border-gray-800">
          <div className="flex justify-between items-center mb-6 border-b pb-4 dark:border-gray-800">
            <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2 dark:text-gray-100">
              <Zap className="w-5 h-5 text-yellow-500" />
              Integração Melhor Envio
            </h3>
            <div className="flex items-center gap-2">
               <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" checked={melhorEnvio.enabled} onChange={(e) => setMelhorEnvio({ ...melhorEnvio, enabled: e.target.checked })} className="sr-only peer" />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-yellow-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-yellow-500 dark:bg-gray-800 dark:after:border-gray-700"></div>
                  <span className="ml-3 text-sm font-medium text-gray-700 dark:text-gray-300">{melhorEnvio.enabled ? 'Ativado' : 'Desativado'}</span>
                </label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             <div className="space-y-2">
               <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Token de Acesso (API)</label>
               <input 
                 type="password" 
                 value={melhorEnvio.token}
                 onChange={(e) => setMelhorEnvio({ ...melhorEnvio, token: e.target.value })}
                 className="w-full p-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-200 outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                 placeholder="Insira seu token do Melhor Envio"
               />
               <p className="text-xs text-gray-500 dark:text-gray-400">Gere seu token no painel do Melhor Envio.</p>
             </div>
             <div className="space-y-2">
               <label className="text-sm font-bold text-gray-700 dark:text-gray-300">CEP de Origem</label>
               <input 
                 type="text" 
                 value={melhorEnvio.originCep}
                 onChange={(e) => {
                   const value = e.target.value
                     .replace(/\D/g, '')
                     .replace(/(\d{5})(\d)/, '$1-$2')
                     .replace(/(-\d{3})(\d+?)$/, '$1');
                   setMelhorEnvio({ ...melhorEnvio, originCep: value });
                 }}
                 className="w-full p-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-200 outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                 placeholder="00000-000"
                 maxLength={9}
               />
               <p className="text-xs text-gray-500 dark:text-gray-400">CEP de onde as mercadorias sairão.</p>
             </div>
          </div>
        </motion.div>
        
        {/* Weight Rules */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 dark:bg-gray-900 dark:border-gray-800">
          <div className="flex justify-between items-center mb-6 border-b pb-4 dark:border-gray-800">
            <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2 dark:text-gray-100">
              <Scale className="w-5 h-5 text-blue-500" />
              Regras por Peso (Kg)
            </h3>
            <Button variant="outline" size="sm" onClick={handleAddWeightRule} className="text-blue-600 border-blue-200 hover:bg-blue-50 dark:text-blue-300 dark:border-blue-800 dark:hover:bg-blue-900/20">
              <Plus className="w-4 h-4 mr-2" /> Nova Regra
            </Button>
          </div>

          <div className="space-y-4">
            {weightRules.map((rule) => (
              <div key={rule.id} className="flex items-center gap-4 bg-gray-50 p-4 rounded-xl dark:bg-gray-950">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-gray-500 dark:text-gray-400">Até</span>
                  <input 
                    type="number" 
                    value={rule.maxWeight}
                    onChange={(e) => handleWeightRuleChange(rule.id, 'maxWeight', e.target.value)}
                    className="w-24 p-2 border rounded-lg text-center font-bold focus:ring-2 focus:ring-blue-200 outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    placeholder="0"
                  />
                  <span className="text-sm font-bold text-gray-500 dark:text-gray-400">Kg</span>
                </div>
                <div className="flex-1 text-center text-gray-400 font-bold dark:text-gray-500">→</div>
                <div className="flex-1">
                  <select 
                    value={rule.method}
                    onChange={(e) => handleWeightRuleChange(rule.id, 'method', e.target.value)}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-200 outline-none bg-white mb-2 dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                  >
                    <option value="">Nome do Método (Exibição)</option>
                    {shippingMethods.map(m => (
                      <option key={m.id} value={m.name}>{m.name}</option>
                    ))}
                  </select>
                  
                  <select
                    value={rule.apiService || 'manual'}
                    onChange={(e) => handleWeightRuleChange(rule.id, 'apiService', e.target.value)}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/20 outline-none bg-theme-primary/5 text-theme-primary font-medium text-xs dark:bg-theme-primary/10 dark:border-theme-primary/20 dark:text-theme-primary-light"
                  >
                      <option value="manual">Preço Fixo (Manual)</option>
                      <option value="melhor_envio">Integração Melhor Envio</option>
                  </select>
                </div>
                
                {(!rule.apiService || rule.apiService === 'manual') ? (
                    <div className="w-32">
                      <MoneyInput 
                        value={rule.price}
                        onChange={(val) => handleWeightRuleChange(rule.id, 'price', val)}
                        className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-200 outline-none font-bold text-gray-700 dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        placeholder="R$ 0,00"
                      />
                    </div>
                ) : (
                    <div className="w-32 flex items-center justify-center text-xs font-bold text-theme-primary bg-theme-primary/10 rounded-lg h-10 px-2 text-center dark:bg-theme-primary/20 dark:text-theme-primary-light">
                        Calculado via API
                    </div>
                )}
                <button onClick={() => handleRemoveWeightRule(rule.id)} className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors dark:text-red-300 dark:hover:bg-red-900/20">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            {weightRules.length === 0 && <p className="text-center text-gray-400 py-4 italic dark:text-gray-500">Nenhuma regra de peso definida.</p>}
          </div>
        </motion.div>

        {/* Volume/Type Rules */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 dark:bg-gray-900 dark:border-gray-800">
          <div className="flex justify-between items-center mb-6 border-b pb-4 dark:border-gray-800">
            <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2 dark:text-gray-100">
              <Package className="w-5 h-5 text-orange-500" />
              Regras por Volume/Tipo
            </h3>
            <Button variant="outline" size="sm" onClick={handleAddVolumeRule} className="text-orange-600 border-orange-200 hover:bg-orange-50 dark:text-orange-300 dark:border-orange-800 dark:hover:bg-orange-900/20">
              <Plus className="w-4 h-4 mr-2" /> Nova Regra
            </Button>
          </div>

          <div className="space-y-4">
            {volumeRules.map((rule) => (
              <div key={rule.id} className="flex items-center gap-4 bg-gray-50 p-4 rounded-xl dark:bg-gray-950">
                <div className="flex-1">
                  <label className="text-xs font-bold text-gray-400 block mb-1 dark:text-gray-500">Condição</label>
                  <input 
                    type="text" 
                    value={rule.condition}
                    onChange={(e) => handleVolumeRuleChange(rule.id, 'condition', e.target.value)}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-orange-200 outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    placeholder="Ex: Produto volumoso"
                  />
                </div>
                <div className="text-center text-gray-400 font-bold pt-5 dark:text-gray-500">→</div>
                <div className="flex-1">
                  <label className="text-xs font-bold text-gray-400 block mb-1 dark:text-gray-500">Método de Envio</label>
                  <select 
                    value={rule.carrier}
                    onChange={(e) => handleVolumeRuleChange(rule.id, 'carrier', e.target.value)}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-orange-200 outline-none bg-white mb-2 dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                  >
                    <option value="">Nome do Método (Exibição)</option>
                    {shippingMethods.map(m => (
                      <option key={m.id} value={m.name}>{m.name}</option>
                    ))}
                  </select>

                   <select
                     value={rule.apiService || 'manual'}
                     onChange={(e) => handleVolumeRuleChange(rule.id, 'apiService', e.target.value)}
                     className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/20 outline-none bg-theme-primary/5 text-theme-primary font-medium text-xs dark:bg-theme-primary/10 dark:border-theme-primary/20 dark:text-theme-primary-light"
                   >
                       <option value="manual">Preço Fixo (Manual)</option>
                       <option value="melhor_envio">Integração Melhor Envio</option>
                   </select>
                </div>
                <div className="w-32">
                  <label className="text-xs font-bold text-gray-400 block mb-1 dark:text-gray-500">Custo</label>
                  {(!rule.apiService || rule.apiService === 'manual') ? (
                      <div>
                        <MoneyInput 
                          value={rule.price}
                          onChange={(val) => handleVolumeRuleChange(rule.id, 'price', val)}
                          className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-orange-200 outline-none font-bold text-gray-700 dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                          placeholder="R$ 0,00"
                        />
                      </div>
                  ) : (
                      <div className="flex items-center justify-center text-xs font-bold text-theme-primary bg-theme-primary/10 rounded-lg h-10 px-2 text-center border border-theme-primary/20 dark:bg-theme-primary/20 dark:border-theme-primary/30 dark:text-theme-primary-light">
                          Calculado via API
                      </div>
                  )}
                </div>
                <div className="pt-5">
                  <button onClick={() => handleRemoveVolumeRule(rule.id)} className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors dark:text-red-300 dark:hover:bg-red-900/20">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
             {volumeRules.length === 0 && <p className="text-center text-gray-400 py-4 italic dark:text-gray-500">Nenhuma regra de volume definida.</p>}
          </div>
        </motion.div>

        {/* Region Rules */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 dark:bg-gray-900 dark:border-gray-800">
          <div className="flex justify-between items-center mb-6 border-b pb-4 dark:border-gray-800">
            <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2 dark:text-gray-100">
              <MapPin className="w-5 h-5 text-green-500" />
              Regras por Região
            </h3>
            <Button variant="outline" size="sm" onClick={handleAddRegionRule} className="text-green-600 border-green-200 hover:bg-green-50 dark:text-green-300 dark:border-green-800 dark:hover:bg-green-900/20">
              <Plus className="w-4 h-4 mr-2" /> Nova Regra
            </Button>
          </div>

          <div className="space-y-4">
            {regionRules.map((rule) => (
              <div key={rule.id} className="flex items-center gap-4 bg-gray-50 p-4 rounded-xl dark:bg-gray-950">
                <div className="flex-1">
                  <label className="text-xs font-bold text-gray-400 block mb-1 dark:text-gray-500">Região / Estado</label>
                  <input 
                    type="text" 
                    value={rule.region}
                    onChange={(e) => handleRegionRuleChange(rule.id, 'region', e.target.value)}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-200 outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    placeholder="Ex: Norte, SP, RJ..."
                  />
                </div>
                <div className="text-center text-gray-400 font-bold pt-5 dark:text-gray-500">→</div>
                <div className="flex-1">
                  <label className="text-xs font-bold text-gray-400 block mb-1 dark:text-gray-500">Método de Envio</label>
                  <select
                    value={rule.carrier}
                    onChange={(e) => handleRegionRuleChange(rule.id, 'carrier', e.target.value)}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-200 outline-none bg-white mb-2 dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                  >
                    <option value="">Nome do Método (Exibição)</option>
                    {shippingMethods.map(m => (
                      <option key={m.id} value={m.name}>{m.name}</option>
                    ))}
                  </select>

                   <select
                     value={rule.apiService || 'manual'}
                     onChange={(e) => handleRegionRuleChange(rule.id, 'apiService', e.target.value)}
                     className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/20 outline-none bg-theme-primary/5 text-theme-primary font-medium text-xs dark:bg-theme-primary/10 dark:border-theme-primary/20 dark:text-theme-primary-light"
                   >
                       <option value="manual">Preço Fixo (Manual)</option>
                       <option value="melhor_envio">Integração Melhor Envio</option>
                   </select>
                </div>
                <div className="w-32">
                  <label className="text-xs font-bold text-gray-400 block mb-1 dark:text-gray-500">Custo</label>
                  {(!rule.apiService || rule.apiService === 'manual') ? (
                      <div>
                        <MoneyInput 
                          value={rule.price}
                          onChange={(val) => handleRegionRuleChange(rule.id, 'price', val)}
                          className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-200 outline-none font-bold text-gray-700 dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                          placeholder="R$ 0,00"
                        />
                      </div>
                  ) : (
                      <div className="flex items-center justify-center text-xs font-bold text-theme-primary bg-theme-primary/10 rounded-lg h-10 px-2 text-center border border-theme-primary/20 dark:bg-theme-primary/20 dark:border-theme-primary/30 dark:text-theme-primary-light">
                          Calculado via API
                      </div>
                  )}
                </div>
                <div className="pt-5">
                  <button onClick={() => handleRemoveRegionRule(rule.id)} className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors dark:text-red-300 dark:hover:bg-red-900/20">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            {regionRules.length === 0 && <p className="text-center text-gray-400 py-4 italic dark:text-gray-500">Nenhuma regra de região definida.</p>}
          </div>
        </motion.div>

        {/* Special Conditions */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="grid md:grid-cols-2 gap-6">
          
          {/* Free Shipping */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 dark:bg-gray-900 dark:border-gray-800">
            <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-4 dark:text-gray-100">
              <DollarSign className="w-5 h-5 text-yellow-500" />
              Frete Grátis
            </h3>
            <div className="bg-yellow-50 p-4 rounded-xl border border-yellow-100 dark:bg-yellow-900/20 dark:border-yellow-900/40">
              <label className="flex items-center gap-2 mb-3 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={freeShipping.enabled}
                  onChange={(e) => setFreeShipping({ ...freeShipping, enabled: e.target.checked })}
                  className="w-5 h-5 text-yellow-500 rounded focus:ring-yellow-400 dark:border-gray-700 dark:bg-gray-900"
                />
                <span className="font-bold text-gray-700 dark:text-gray-200">Habilitar Frete Grátis</span>
              </label>
              
              <div className={`transition-all ${freeShipping.enabled ? 'opacity-100' : 'opacity-50 pointer-events-none'}`}>
                <label className="text-xs font-bold text-gray-500 block mb-1 dark:text-gray-400">Valor Mínimo do Pedido (R$)</label>
                <MoneyInput 
                  value={freeShipping.threshold}
                  onChange={(val) => setFreeShipping({ ...freeShipping, threshold: val })}
                  className="w-full p-2 border rounded-lg font-bold text-lg text-gray-800 focus:ring-2 focus:ring-yellow-200 outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                  placeholder="R$ 0,00"
                />
              </div>
            </div>
          </div>

          {/* Store Pickup */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 dark:bg-gray-900 dark:border-gray-800">
            <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-4 dark:text-gray-100">
              <Store className="w-5 h-5 text-theme-primary" />
              Retirada em Loja
            </h3>
            <div className="bg-theme-primary/5 p-4 rounded-xl border border-theme-primary/10 dark:bg-theme-primary/10 dark:border-theme-primary/20">
              <label className="flex items-center gap-2 mb-3 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={storePickup.enabled}
                  onChange={(e) => setStorePickup({ ...storePickup, enabled: e.target.checked })}
                  className="w-5 h-5 text-theme-primary rounded focus:ring-theme-primary/50 dark:border-gray-700 dark:bg-gray-900"
                />
                <span className="font-bold text-gray-700 dark:text-gray-200">Habilitar Retirada</span>
              </label>
              
              <div className={`space-y-3 transition-all ${storePickup.enabled ? 'opacity-100' : 'opacity-50 pointer-events-none'}`}>
                <div>
                  <label className="text-xs font-bold text-gray-500 block mb-1 dark:text-gray-400">Rótulo / Nome</label>
                  <input 
                    type="text" 
                    value={storePickup.label}
                    onChange={(e) => setStorePickup({ ...storePickup, label: e.target.value })}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-500 block mb-1 dark:text-gray-400">Custo (R$)</label>
                  <MoneyInput 
                    value={storePickup.cost}
                    onChange={(val) => setStorePickup({ ...storePickup, cost: val })}
                    className="w-full p-2 border rounded-lg font-bold text-lg text-gray-800 focus:ring-2 focus:ring-theme-primary/30 outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    placeholder="R$ 0,00"
                  />
                </div>
              </div>
            </div>
          </div>

        </motion.div>
      </div>
    </div>
  );
};

export default ShippingRules;
