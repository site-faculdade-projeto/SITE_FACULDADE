import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Package, Plus, Trash2, Edit, Save, X, Image as ImageIcon, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { motion } from 'framer-motion';

const getAdminRequestConfig = () => {
    const adminToken = localStorage.getItem('adminToken');
    return adminToken ? { headers: { Authorization: `Bearer ${adminToken}` } } : {};
};

const resolveImageUrl = (url) => {
    if (typeof url !== 'string' || !url.trim()) return '';
    if (/^https?:\/\//i.test(url)) return url;
    return url.startsWith('/') ? url : `/${url}`;
};

const formatWeightInGramsLabel = (value) => {
    const numeric = Number(String(value ?? '').replace(',', '.'));
    if (!Number.isFinite(numeric) || numeric < 0) return '';
    return new Intl.NumberFormat('pt-BR', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    }).format(numeric * 1000) + ' g';
};

const ShippingPackages = () => {
    const { toast } = useToast();
    const [packages, setPackages] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(null);
    const [isAdding, setIsAdding] = useState(false);
    const [isUploadingImage, setIsUploadingImage] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        type: 'envelope',
        length: '',
        width: '',
        height: '',
        max_weight: '',
        package_weight: '',
        image_path: '',
        is_active: true
    });

    useEffect(() => {
        fetchPackages();
    }, []);

    const fetchPackages = async () => {
        try {
            const response = await axios.get('/api/shipping/packages', getAdminRequestConfig());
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
            image_path: '',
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
            image_path: pkg.image_path || '',
            is_active: !!pkg.is_active
        });
    };

    const handleCancel = () => {
        setIsEditing(null);
        setIsAdding(false);
    };

    const handleImageUpload = async (event) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;

        setIsUploadingImage(true);
        try {
            const payload = new FormData();
            payload.append('image', file);
            payload.append('package_name', formData.name || 'embalagem');

            const response = await axios.post('/api/upload/shipping-packages', payload, {
                ...getAdminRequestConfig(),
                headers: {
                    ...getAdminRequestConfig().headers,
                    'Content-Type': 'multipart/form-data'
                }
            });

            setFormData((prev) => ({
                ...prev,
                image_path: response.data?.imageUrl || ''
            }));

            toast({
                title: 'Sucesso',
                description: 'Imagem da embalagem enviada com sucesso.'
            });
        } catch (error) {
            console.error('Error uploading shipping package image:', error);
            toast({
                title: 'Erro',
                description: 'Não foi possível enviar a imagem da embalagem.',
                variant: 'destructive'
            });
        } finally {
            setIsUploadingImage(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (isEditing) {
                await axios.put(`/api/shipping/packages/${isEditing}`, formData, getAdminRequestConfig());
                toast({
                    title: 'Sucesso',
                    description: 'Embalagem atualizada com sucesso.',
                });
            } else {
                await axios.post('/api/shipping/packages', formData, getAdminRequestConfig());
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
            await axios.delete(`/api/shipping/packages/${id}`, getAdminRequestConfig());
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
                                <div className="flex items-stretch gap-3">
                                    <select
                                        required
                                        className="flex-1 p-2.5 border rounded-lg focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100 bg-white"
                                        value={formData.type}
                                        onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                                    >
                                        <option value="envelope">Envelope</option>
                                        <option value="caixa">Caixa</option>
                                    </select>
                                    {formData.image_path ? (
                                        <div className="w-14 h-14 rounded-lg border border-gray-200 dark:border-gray-700 bg-white overflow-hidden shrink-0 flex items-center justify-center">
                                            <img
                                                src={resolveImageUrl(formData.image_path)}
                                                alt={formData.name || 'Imagem da embalagem'}
                                                className="w-full h-full object-contain"
                                            />
                                        </div>
                                    ) : null}
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                            <div>
                                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Profundidade (cm)</label>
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

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            <div>
                                <div className="mb-1 flex items-center justify-between gap-3">
                                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300">
                                        Peso Máximo Suportado (Kg)
                                    </label>
                                    {formatWeightInGramsLabel(formData.max_weight) ? (
                                        <label className="text-xs font-bold text-green-700 dark:text-green-300 whitespace-nowrap">
                                            {formatWeightInGramsLabel(formData.max_weight)}
                                        </label>
                                    ) : null}
                                </div>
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
                                <div className="mb-1 flex items-center justify-between gap-3">
                                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300">
                                        Peso da Embalagem Vazia (Kg)
                                    </label>
                                    {formatWeightInGramsLabel(formData.package_weight) ? (
                                        <label className="text-xs font-bold text-green-700 dark:text-green-300 whitespace-nowrap">
                                            {formatWeightInGramsLabel(formData.package_weight)}
                                        </label>
                                    ) : null}
                                </div>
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

                        <div className="mb-6 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-3">Imagem da Embalagem</label>
                            <div className="flex flex-col md:flex-row gap-4 md:items-center">
                                <div className="w-28 h-28 rounded-xl border border-dashed border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 flex items-center justify-center overflow-hidden shrink-0">
                                    {formData.image_path ? (
                                        <img
                                            src={resolveImageUrl(formData.image_path)}
                                            alt={formData.name || 'Imagem da embalagem'}
                                            className="w-full h-full object-contain bg-white"
                                        />
                                    ) : (
                                        <div className="text-center text-gray-400 dark:text-gray-500">
                                            <ImageIcon className="w-8 h-8 mx-auto mb-2" />
                                            <span className="text-xs font-medium">Sem imagem</span>
                                        </div>
                                    )}
                                </div>
                                <div className="flex-1 space-y-3">
                                    <input
                                        type="text"
                                        className="w-full p-2.5 border rounded-lg focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                        placeholder="/uploads/shipping-packages/minha-embalagem.webp"
                                        value={formData.image_path}
                                        onChange={(e) => setFormData({ ...formData, image_path: e.target.value })}
                                    />
                                    <div className="flex flex-wrap gap-2">
                                        <input
                                            id="shipping-package-image-upload"
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={handleImageUpload}
                                        />
                                        <Button
                                            type="button"
                                            variant="outline"
                                            disabled={isUploadingImage}
                                            onClick={() => document.getElementById('shipping-package-image-upload')?.click()}
                                        >
                                            <Upload className="w-4 h-4 mr-2" />
                                            {isUploadingImage ? 'Enviando...' : (formData.image_path ? 'Alterar Imagem' : 'Upload de Imagem')}
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            disabled={!formData.image_path}
                                            onClick={() => setFormData({ ...formData, image_path: '' })}
                                        >
                                            <X className="w-4 h-4 mr-2" /> Remover Imagem
                                        </Button>
                                    </div>
                                </div>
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
                                <th className="p-3">Imagem</th>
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
                                    <td className="p-3">
                                        <div className="w-16 h-16 rounded-xl border border-gray-200 dark:border-gray-700 bg-white overflow-hidden flex items-center justify-center">
                                            {pkg.image_path ? (
                                                <img
                                                    src={resolveImageUrl(pkg.image_path)}
                                                    alt={pkg.name}
                                                    className="w-full h-full object-contain"
                                                />
                                            ) : (
                                                <Package className="w-6 h-6 text-gray-300 dark:text-gray-600" />
                                            )}
                                        </div>
                                    </td>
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
                                    <td colSpan="7" className="p-8 text-center text-gray-500">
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
