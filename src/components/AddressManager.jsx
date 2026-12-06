import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { MapPin, Loader, ChevronLeft, Home } from 'lucide-react';
import { getApiBaseUrl } from '@/lib/mediaUrl';

const AddressManager = () => {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [cepLoading, setCepLoading] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    country: 'Brasil',
    zipCode: '',
    street: '',
    neighborhood: '',
    city: '',
    state: '',
    number: '',
    complement: '',
    recipient: ''
  });

const api = axios.create({
  baseURL: `${getApiBaseUrl()}/api`,
  withCredentials: true
});

  // Add auth token to requests
  api.interceptors.request.use(config => {
    const token = localStorage.getItem('Artesão ConectadoToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  useEffect(() => {
    fetchAddresses();
  }, []);

  const fetchAddresses = async () => {
    try {
      setLoading(true);
      const response = await api.get('/user/addresses');
      setAddresses(response.data.addresses);
    } catch (err) {
      console.error('Erro ao buscar endereços:', err);
      setError('Não foi possível carregar os endereços.');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (address) => {
    setFormData({
      country: address.country || 'Brasil',
      zipCode: address.zip_code,
      street: address.street,
      neighborhood: address.neighborhood,
      city: address.city,
      state: address.state,
      number: address.number,
      complement: address.complement || '',
      recipient: address.recipient || ''
    });
    setEditingId(address.id);
    setIsAdding(true);
  };

  const handleAddNew = () => {
    setFormData({
      country: 'Brasil',
      zipCode: '',
      street: '',
      neighborhood: '',
      city: '',
      state: '',
      number: '',
      complement: '',
      recipient: ''
    });
    setEditingId(null);
    setIsAdding(true);
  };

  const handleCepBlur = async (e) => {
    const cep = e.target.value.replace(/\D/g, '');
    if (cep.length !== 8) return;

    try {
      setCepLoading(true);
      const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      if (!response.ok) {
        throw new Error('CEP fetch failed');
      }
      const data = await response.json();
      if (!data.erro) {
        setFormData(prev => ({
          ...prev,
          street: data.logradouro,
          neighborhood: data.bairro,
          city: data.localidade,
          state: data.uf
        }));
        setError(''); // Limpa erro ao carregar endereço correto
      } else {
        setError('CEP não encontrado.');
      }
    } catch (err) {
      console.error('Erro ao buscar CEP:', err);
    } finally {
      setCepLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === 'zipCode') {
      const formattedValue = value
        .replace(/\D/g, '')
        .replace(/(\d{5})(\d)/, '$1-$2')
        .replace(/(-\d{3})(\d+?)$/, '$1');
      
      setFormData(prev => ({
        ...prev,
        [name]: formattedValue
      }));
      return;
    }

    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      if (editingId) {
        await api.put(`/user/addresses/${editingId}`, formData);
      } else {
        await api.post('/user/addresses', formData);
      }
      await fetchAddresses();
      setIsAdding(false);
      setEditingId(null);
    } catch (err) {
      console.error('Erro ao salvar endereço:', err);
      setError('Erro ao salvar endereço. Verifique os dados.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/user/addresses/${id}`);
      setAddresses(addresses.filter(addr => addr.id !== id));
      setIsAdding(false);
      setEditingId(null);
    } catch (err) {
      console.error('Erro ao deletar endereço:', err);
      setError('Erro ao remover endereço.');
    }
  };

  if (loading) {
    return <div className="flex justify-center p-8"><Loader className="animate-spin text-[#5c3c92]" /></div>;
  }

  const isFormValid = formData.street && formData.number && formData.zipCode && !cepLoading;

  if (isAdding) {
    return (
      <div className="bg-white rounded-lg p-0">
        <div className="flex items-center gap-2 mb-6 text-gray-500 cursor-pointer hover:text-[#5c3c92]" onClick={() => setIsAdding(false)}>
            <ChevronLeft size={20} />
            <span className="font-medium text-sm">VOLTAR</span>
        </div>
        <h2 className="text-3xl font-bold text-gray-900 mb-8">
          {editingId ? 'Editar endereço' : 'Adicionar endereço'}
        </h2>
        
        {error && <div className="bg-red-50 text-red-600 p-4 rounded mb-4">{error}</div>}

        <form onSubmit={handleSubmit} className="max-w-md">
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-gray-900 mb-2">País</label>
              <select
                name="country"
                value={formData.country}
                onChange={handleChange}
                className="w-full p-3 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-[#5c3c92] bg-gray-50 text-gray-500"
                disabled
              >
                <option value="Brasil">Brasil</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-900 mb-2">CEP</label>
              <div className="relative">
                <input
                  type="text"
                  name="zipCode"
                  value={formData.zipCode}
                  onChange={handleChange}
                  onBlur={handleCepBlur}
                  placeholder="00000-000"
                  className="w-full p-3 border border-gray-200 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-[#5c3c92]"
                  maxLength={9}
                  required
                />
                {cepLoading && <Loader className="absolute right-3 top-3 animate-spin text-gray-400" size={20} />}
              </div>
              <a 
                href="https://buscacepinter.correios.com.br/app/endereco/index.php" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-[#5c3c92] text-sm mt-2 inline-block hover:underline"
              >
                Não sei meu CEP ↗
              </a>
            </div>

            {formData.street && (
              <>
                 <div className="text-gray-900 text-lg mb-6 leading-relaxed">
                    {formData.street && <div>{formData.street}</div>}
                    {formData.neighborhood && formData.city && formData.state && (
                        <div className="mt-1">{formData.neighborhood} - {formData.city} - {formData.state}</div>
                    )}
                 </div>

                 <div className="mb-4">
                     <label className="block text-sm font-bold text-gray-900 mb-1">Número</label>
                     <input
                        type="text"
                        name="number"
                        value={formData.number}
                        onChange={handleChange}
                        className="w-24 p-3 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-[#5c3c92]"
                        placeholder="Número"
                        required
                    />
                 </div>

                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-2">Complemento e referência</label>
                  <input
                    type="text"
                    name="complement"
                    value={formData.complement}
                    onChange={handleChange}
                    className="w-full p-3 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-[#5c3c92]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-2">Destinatário</label>
                  <input
                    type="text"
                    name="recipient"
                    value={formData.recipient}
                    onChange={handleChange}
                    className="w-full p-3 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-[#5c3c92]"
                  />
                </div>

                <div className="space-y-3 pt-4">
                    <button
                      type="submit"
                      disabled={saving || !isFormValid}
                      className="w-full bg-[#48bb36] hover:bg-[#3da32c] text-white font-bold py-4 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {saving ? 'Salvando...' : (editingId ? 'salvar endereço' : 'adicionar endereço')}
                    </button>
                    
                    {editingId && (
                        <button
                          type="button"
                          onClick={() => handleDelete(editingId)}
                          className="w-full bg-[#e53e3e] hover:bg-[#c53030] text-white font-bold py-4 rounded-md transition-colors"
                        >
                          remover endereço
                        </button>
                    )}
                </div>
              </>
            )}
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="bg-transparent p-0">
      <div className="flex items-center gap-2 mb-2 text-gray-500 cursor-pointer hover:text-[#5c3c92]" onClick={() => {}}>
         <ChevronLeft size={16} />
         <span className="font-bold text-xs">VOLTAR</span>
      </div>
      
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-4xl font-bold text-black">Endereços</h2>
        <button
          onClick={handleAddNew}
          className="bg-[#5c3c92] hover:bg-[#4a2f7a] text-white px-6 py-3 rounded-md font-bold transition-colors shadow-sm"
        >
          adicionar endereço
        </button>
      </div>

      {addresses.length === 0 ? (
        <div className="text-center py-12 text-gray-500 bg-white rounded-lg shadow-sm border border-gray-100">
          <MapPin size={48} className="mx-auto mb-4 text-gray-300" />
          <p>Você ainda não tem endereços cadastrados.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {addresses.map((addr) => (
            <div key={addr.id} className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
              <div className="flex items-start gap-4">
                <div className="text-[#5c3c92] mt-1">
                   <Home size={24} fill="#5c3c92" className="text-[#5c3c92]" />
                </div>
                <div className="flex-grow">
                  <div className="font-bold text-gray-900 text-lg mb-1">{addr.street}</div>
                  <div className="text-gray-600 text-sm leading-relaxed">
                    {addr.number}
                    <br />
                    {addr.neighborhood} - {addr.city} - {addr.state}
                    <br />
                    {addr.zip_code}
                    <br />
                    {addr.country || 'Brasil'}
                  </div>
                  
                  <button 
                    className="text-[#5c3c92] font-bold text-sm mt-4 hover:underline block"
                    onClick={() => handleEdit(addr)}
                  >
                    editar
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AddressManager;
