import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Package, Plus, Trash2, Edit, Save, X, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { motion } from 'framer-motion';

const ShippingPackages = () => {
    const { toast } = useToast();
    const [packages, setPackages] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(null);
    const [isAdding, setIsAdding] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        type: 'envelope',
        length: '',
        width: '',
        height: '',
        max_weight: '',
        package_weight: '',
        is_active: true
    });

    useEffect(() => {
        fetchPackages();
    }, []);

    const fetchPackages = async () => {
        try {
            const response = await axios.get('/api/shipping/packages');
            setPackages(response.data);
        } catch (error) {
            console.error('Error fetching packages:', error);
            toast({
                title: 'Erro',
                description: 'Não foi possível carregar as embalagens.',
                variant: 'destructive'
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleAdd = () => {
        setIsAdding(true);
        setFormData({
            name: '',
            type: 'envelope',
            length: '',
            width: '',
            height: '',
            max_weight: '',
            package_weight: '',
            is_active: true
        });
        setIsEditing(null);
    };

    const handleEdit = (pkg) => {
        setIsEditing(pkg.id);
        setIsAdding(false);
        setFormData({
            name: pkg.name,
            type: pkg.type,
            length: pkg.length,
            width: pkg.width,
            height: pkg.height,
            max_weight: pkg.max_weight,
            package_weight: pkg.package_weight,
            is_active: !!pkg.is_active
        });
    };

    const handleCancel = () => {
        setIsEditing(null);
        setIsAdding(false);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (isEditing) {
                await axios.put(`/api/shipping/packages/${isEditing}`, formData);
                toast({
                    title: 'Sucesso',
                    description: 'Embalagem atualizada com sucesso.',
                });
            } else {
                await axios.post('/api/shipping/packages', formData);
                toast({
                    title: 'Sucesso',
                    description: 'Embalagem criada com sucesso.',
                });
            }
            fetchPackages();
            setIsEditing(null);
            setIsAdding(false);
        } catch (error) {
            console.error('Error saving package:', error);
            toast({
                title: 'Erro',
                description: 'Não foi possível salvar a embalagem.',
                variant: 'destructive'
            });
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Tem certeza que deseja remover esta embalagem?')) return;
        try {
            await axios.delete(`/api/shipping/packages/${id}`);
            toast({
                title: 'Sucesso',
                description: 'Embalagem removida com sucesso.',
            });
            fetchPackages();
        } catch (error) {
            console.error('Error deleting package:', error);
            toast({
                title: 'Erro',
                description: 'Não foi possível remover a embalagem.',
                variant: 'destructive'
            });
        }
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-screen bg-gray-50 dark:bg-gray-950">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-theme-primary"></div>
            </div>
        );
    }

    return (
        <div className="p-8 max-w-6xl mx-auto space-y-8 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex flex-col gap-4 mb-8">
                <div>
                    <h1 className="text-4xl font-black text-gray-900 dark:text-gray-100 flex items-center gap-3">
                        <Package className="w-10 h-10 text-theme-primary" />
                        Tipos de Embalagem
                    </h1>
                    <p className="text-gray-500 mt-2">
                        Gerencie as caixas e envelopes que serão utilizados para o cálculo e acondicionamento do frete.
                    </p>
                </div>
            </div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 dark:bg-gray-900 dark:border-gray-800">
                <div className="flex justify-between items-center mb-6 border-b pb-4 dark:border-gray-800">
                    <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
                        Lista de Embalagens
                    </h3>
                    {!isAdding && !isEditing && (
                        <Button onClick={handleAdd} className="bg-theme-primary hover:bg-theme-primary/90 text-white">
                            <Plus className="w-4 h-4 mr-2" /> Nova Embalagem
                        </Button>
                    )}
                </div>

                {(isAdding || isEditing) && (
                    <form onSubmit={handleSubmit} className="mb-8 bg-gray-50 dark:bg-gray-950 p-6 rounded-xl border border-gray-200 dark:border-gray-800">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            <div>
                                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Nome da Embalagem</label>
                                <input
                                    type="text"
                                    required
                                    className="w-full p-2.5 border rounded-lg focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                    placeholder="Ex: Caixa P, Envelope Plástico"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Tipo</label>
                                <select
                                    required
                                    className="w-full p-2.5 border rounded-lg focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100 bg-white"
                                    value={formData.type}
                                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                                >
                                    <option value="envelope">Envelope</option>
                                    <option value="caixa">Caixa</option>
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                            <div>
                                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Comprimento (cm)</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    required
                                    className="w-full p-2.5 border rounded-lg focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                    placeholder="Ex: 20"
                                    value={formData.length}
                                    onChange={(e) => setFormData({ ...formData, length: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Largura (cm)</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    required
                                    className="w-full p-2.5 border rounded-lg focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                    placeholder="Ex: 15"
                                    value={formData.width}
                                    onChange={(e) => setFormData({ ...formData, width: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Altura (cm)</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    required
                                    className="w-full p-2.5 border rounded-lg focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                    placeholder="Ex: 5"
                                    value={formData.height}
                                    onChange={(e) => setFormData({ ...formData, height: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                            <div>
                                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Peso Máximo Suportado (Kg)</label>
                                <input
                                    type="number"
                                    step="0.001"
                                    required
                                    className="w-full p-2.5 border rounded-lg focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                    placeholder="Ex: 0.5 para 500g"
                                    value={formData.max_weight}
                                    onChange={(e) => setFormData({ ...formData, max_weight: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Peso da Embalagem Vazia (Kg)</label>
                                <input
                                    type="number"
                                    step="0.001"
                                    required
                                    className="w-full p-2.5 border rounded-lg focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                    placeholder="Ex: 0.01 para 10g"
                                    value={formData.package_weight}
                                    onChange={(e) => setFormData({ ...formData, package_weight: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="flex justify-end gap-3">
                            <Button type="button" variant="ghost" onClick={handleCancel}>
                                <X className="w-4 h-4 mr-2" /> Cancelar
                            </Button>
                            <Button type="submit" className="bg-theme-primary hover:bg-theme-primary/90 text-white">
                                <Save className="w-4 h-4 mr-2" /> Salvar
                            </Button>
                        </div>
                    </form>
                )}

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-bold border-b dark:border-gray-700">
                            <tr>
                                <th className="p-3">Nome</th>
                                <th className="p-3">Tipo</th>
                                <th className="p-3">Dimensões (C×L×A)</th>
                                <th className="p-3">Capacidade</th>
                                <th className="p-3">Tara</th>
                                <th className="p-3 text-right">Ações</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y dark:divide-gray-800">
                            {packages.map(pkg => (
                                <tr key={pkg.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                    <td className="p-3 font-medium text-gray-900 dark:text-gray-100">{pkg.name}</td>
                                    <td className="p-3 text-gray-600 dark:text-gray-400 capitalize">{pkg.type}</td>
                                    <td className="p-3 text-gray-600 dark:text-gray-400">
                                        {pkg.length} × {pkg.width} × {pkg.height} cm
                                    </td>
                                    <td className="p-3 text-gray-600 dark:text-gray-400">
                                        {pkg.max_weight} kg
                                    </td>
                                    <td className="p-3 text-gray-600 dark:text-gray-400">
                                        {pkg.package_weight} kg
                                    </td>
                                    <td className="p-3 text-right">
                                        <div className="flex justify-end gap-2">
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="ghost"
                                                onClick={() => handleEdit(pkg)}
                                                className="text-blue-500 hover:text-blue-700 hover:bg-blue-50 h-8 w-8 p-0"
                                            >
                                                <Edit className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="ghost"
                                                onClick={() => handleDelete(pkg.id)}
                                                className="text-red-500 hover:text-red-700 hover:bg-red-50 h-8 w-8 p-0"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {packages.length === 0 && (
                                <tr>
                                    <td colSpan="6" className="p-8 text-center text-gray-500">
                                        Nenhuma embalagem cadastrada.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </motion.div>
        </div>
    );
};

export default ShippingPackages;