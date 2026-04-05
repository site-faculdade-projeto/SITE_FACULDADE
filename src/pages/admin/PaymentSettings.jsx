import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Save, CreditCard, ShieldCheck, Key } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

const PaymentSettings = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    mp_public_key: '',
    mp_access_token: ''
  });
  
  // Para saber se já existe um token salvo (para placeholder)
  const [hasToken, setHasToken] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await axios.get('/api/settings');
      if (response.data) {
        setFormData({
            ...response.data,
            mp_public_key: response.data.mp_public_key || '',
            mp_access_token: '' // Sempre limpo por segurança
        });
        if (response.data.mp_access_token) {
            setHasToken(true);
        }
      }
    } catch (error) {
      console.error("Erro ao buscar configurações:", error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar as configurações.",
        variant: "destructive"
      });
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    setLoading(true);
    try {
        // Envia todos os dados existentes mais os novos de pagamento
        // Precisamos ter cuidado para não sobrescrever outros settings com vazio se o endpoint espera tudo
        // Mas o endpoint faz update setorial se enviarmos tudo. 
        // O ideal é enviar o objeto completo que recebemos no GET, atualizado.
        
        // Como o GET retorna tudo, o formData já tem tudo (exceto senhas limpas).
        // Vamos enviar.
        
        await axios.put('/api/settings', formData);
        
        toast({
            title: "Sucesso!",
            description: "Configurações de pagamento salvas.",
        });
        
        // Atualiza estado local de token se enviou um novo
        if (formData.mp_access_token) {
            setHasToken(true);
            setFormData(prev => ({ ...prev, mp_access_token: '' }));
        }

    } catch (error) {
        console.error("Erro ao salvar:", error);
        toast({
            title: "Erro",
            description: "Falha ao salvar configurações.",
            variant: "destructive"
        });
    } finally {
        setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-800 dark:text-gray-100">Pagamentos</h1>
          <p className="text-gray-500 dark:text-gray-400">Configure as integrações de pagamento</p>
        </div>
        <Button onClick={handleSave} disabled={loading} className="bg-theme-primary hover:bg-theme-primary/90 gap-2">
          <Save className="w-4 h-4" />
          {loading ? 'Salvando...' : 'Salvar Alterações'}
        </Button>
      </div>

      <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 dark:bg-gray-900 dark:border-gray-800">
        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100 dark:border-gray-800">
          <div className="w-10 h-10 bg-blue-50 rounded-full flex items-center justify-center text-blue-500 dark:bg-blue-900/20 dark:text-blue-200">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100">Mercado Pago</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">Configuração do Checkout Bricks</p>
          </div>
        </div>

        <div className="grid gap-6 max-w-2xl">
            
          <div className="bg-blue-50 p-4 rounded-xl text-sm text-blue-700 flex items-start gap-3 dark:bg-blue-900/10 dark:text-blue-200">
             <ShieldCheck className="w-5 h-5 mt-0.5 flex-shrink-0" />
             <div>
                <p className="font-bold mb-1">Credenciais de Produção</p>
                <p>
                    Acesse o <a href="https://www.mercadopago.com.br/developers/panel" target="_blank" rel="noopener noreferrer" className="underline hover:text-blue-900 dark:hover:text-blue-100">Painel de Desenvolvedor</a> do Mercado Pago para obter suas chaves.
                </p>
             </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 dark:text-gray-300">
              Public Key (Chave Pública)
            </label>
            <div className="relative">
                <Key className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 dark:text-gray-500" />
                <input
                  type="text"
                  name="mp_public_key"
                  value={formData.mp_public_key}
                  onChange={handleChange}
                  placeholder="APP_USR-..."
                  className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-theme-primary outline-none transition-all font-mono text-sm dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100 dark:placeholder:text-gray-500"
                />
            </div>
            <p className="text-xs text-gray-500 mt-1 dark:text-gray-400">Usada no frontend para exibir o formulário de pagamento.</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 dark:text-gray-300">
              Access Token (Token de Acesso)
            </label>
            <div className="relative">
                <Key className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 dark:text-gray-500" />
                <input
                  type="password"
                  name="mp_access_token"
                  value={formData.mp_access_token}
                  onChange={handleChange}
                  placeholder={hasToken ? "••••••••••••••••••••••••" : "APP_USR-..."}
                  className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-theme-primary outline-none transition-all font-mono text-sm dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100 dark:placeholder:text-gray-500"
                />
            </div>
            <p className="text-xs text-gray-500 mt-1 dark:text-gray-400">
                Usada no servidor para processar o pagamento. 
                {hasToken && <span className="text-green-600 font-medium ml-1 dark:text-green-400">(Chave configurada)</span>}
            </p>
            {hasToken && (
                <p className="text-[10px] text-gray-400 mt-1 italic dark:text-gray-500">
                    * Por segurança, o token salvo não é exibido. Deixe em branco para manter o atual.
                </p>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};

export default PaymentSettings;
