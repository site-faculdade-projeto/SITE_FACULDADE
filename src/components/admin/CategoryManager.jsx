import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Plus, Trash2, Edit, AlertTriangle, X, Save, Loader2, Eye, EyeOff, ImagePlus, Sparkles, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { useData } from '@/context/DataContext';
import { resolveMediaUrl } from '@/lib/mediaUrl';

const EMPTY_CATEGORY_FORM = {
  name: '',
  image_path: '',
  display_shape: 'round',
  display_svg_path: '',
  image_fit_mode: 'contain',
  display_size: 84,
  display_width: 84,
  display_height: 84
};

const SHAPE_OPTIONS = [
  { value: 'round', label: 'Redondo' },
  { value: 'rounded', label: 'Quadrado' },
  { value: 'rectangle_horizontal', label: 'Retângulo horizontal' },
  { value: 'rectangle_vertical', label: 'Retângulo vertical' },
  { value: 'svg', label: 'SVG' }
];

const FIT_OPTIONS = [
  { value: 'contain', label: 'Enquadrada' },
  { value: 'cover', label: 'Expandida' }
];

const normalizeShape = (value) => {
  const normalized = String(value || '').trim().toLowerCase();
  if (normalized === 'rounded') return 'rounded';
  if (normalized === 'rectangle_horizontal') return 'rectangle_horizontal';
  if (normalized === 'rectangle_vertical') return 'rectangle_vertical';
  if (normalized === 'svg') return 'svg';
  return 'round';
};

const normalizeFitMode = (value) => {
  const normalized = String(value || '').trim().toLowerCase();
  if (normalized === 'cover') return 'cover';
  return 'contain';
};

const normalizeDisplaySize = (value) => {
  if (value === '' || value === null || value === undefined) return 84;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 84;
  return Math.min(160, Math.max(56, Math.round(parsed)));
};

const normalizeDisplayDimension = (value, fallback = 84) => {
  if (value === '' || value === null || value === undefined) return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(220, Math.max(56, Math.round(parsed)));
};

const getDisplayDimensions = (value) => {
  const fallbackSize = normalizeDisplaySize(value?.display_size);
  return {
    width: normalizeDisplayDimension(value?.display_width, fallbackSize),
    height: normalizeDisplayDimension(value?.display_height, fallbackSize)
  };
};

const CategoryManager = () => {
  const { categories, fetchCategories } = useData();
  const { toast } = useToast();

  const [loading, setLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [newCategory, setNewCategory] = useState(EMPTY_CATEGORY_FORM);
  const [newCategoryDisplayWidthInput, setNewCategoryDisplayWidthInput] = useState(String(EMPTY_CATEGORY_FORM.display_width));
  const [newCategoryDisplayHeightInput, setNewCategoryDisplayHeightInput] = useState(String(EMPTY_CATEGORY_FORM.display_height));
  const [editingId, setEditingId] = useState(null);
  const [editCategory, setEditCategory] = useState(EMPTY_CATEGORY_FORM);
  const [editCategoryDisplayWidthInput, setEditCategoryDisplayWidthInput] = useState(String(EMPTY_CATEGORY_FORM.display_width));
  const [editCategoryDisplayHeightInput, setEditCategoryDisplayHeightInput] = useState(String(EMPTY_CATEGORY_FORM.display_height));
  const [statusLoadingId, setStatusLoadingId] = useState(null);
  const [assetLoadingKey, setAssetLoadingKey] = useState('');
  const [deleteConfirmation, setDeleteConfirmation] = useState(null);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const getAssetUrl = (value) => resolveMediaUrl(value);

  const buildFormFromCategory = (category) => {
    const dimensions = getDisplayDimensions(category);
    return {
    name: category?.name || '',
    image_path: category?.image_path || '',
    display_shape: normalizeShape(category?.display_shape),
    display_svg_path: category?.display_svg_path || '',
    image_fit_mode: normalizeFitMode(category?.image_fit_mode),
    display_size: normalizeDisplaySize(category?.display_size),
    display_width: dimensions.width,
    display_height: dimensions.height
  };
  };

  const updateNewCategory = (field, value) => {
    setNewCategory((prev) => ({ ...prev, [field]: value }));
  };

  const updateEditCategory = (field, value) => {
    setEditCategory((prev) => ({ ...prev, [field]: value }));
  };

  const getFormState = (mode) => (mode === 'create' ? newCategory : editCategory);
  const getDimensionInputValue = (mode, field) => {
    if (mode === 'create') {
      return field === 'display_width' ? newCategoryDisplayWidthInput : newCategoryDisplayHeightInput;
    }
    return field === 'display_width' ? editCategoryDisplayWidthInput : editCategoryDisplayHeightInput;
  };
  const setDimensionInputValue = (mode, field, value) => {
    if (mode === 'create') {
      if (field === 'display_width') {
        setNewCategoryDisplayWidthInput(value);
        return;
      }
      setNewCategoryDisplayHeightInput(value);
      return;
    }
    if (field === 'display_width') {
      setEditCategoryDisplayWidthInput(value);
      return;
    }
    setEditCategoryDisplayHeightInput(value);
  };
  const setFormField = (mode, field, value) => {
    if (mode === 'create') {
      updateNewCategory(field, value);
      return;
    }
    updateEditCategory(field, value);
  };

  const syncDimensionField = (mode, field, value) => {
    setFormField(mode, field, value);
    setDimensionInputValue(mode, field, value === '' ? '' : String(value));
  };

  const handleDimensionInputChange = (mode, field, rawValue) => {
    setDimensionInputValue(mode, field, rawValue);
    if (rawValue === '') {
      setFormField(mode, field, '');
      return;
    }

    const parsed = Number(rawValue);
    if (Number.isFinite(parsed)) {
      setFormField(mode, field, parsed);
    }
  };

  const commitDimensionInput = (mode, field) => {
    const rawValue = getDimensionInputValue(mode, field).trim();
    const fallback = field === 'display_width' ? EMPTY_CATEGORY_FORM.display_width : EMPTY_CATEGORY_FORM.display_height;
    const normalized = normalizeDisplayDimension(rawValue === '' ? fallback : rawValue, fallback);
    syncDimensionField(mode, field, normalized);
  };

  const applyShapePreset = (mode, shape) => {
    const normalizedShape = normalizeShape(shape);
    setFormField(mode, 'display_shape', normalizedShape);
    if (normalizedShape === 'rectangle_horizontal') {
      syncDimensionField(mode, 'display_width', 132);
      syncDimensionField(mode, 'display_height', 84);
      return;
    }
    if (normalizedShape === 'rectangle_vertical') {
      syncDimensionField(mode, 'display_width', 84);
      syncDimensionField(mode, 'display_height', 132);
    }
  };

  const uploadVisualAsset = async (file, type) => {
    const payload = new FormData();
    payload.append('image', file);
    payload.append('type', type);
    const response = await axios.post('/api/upload/visual', payload, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data?.imageUrl || '';
  };

  const deleteVisualAsset = async (path) => {
    if (!path) return;
    await axios.delete('/api/upload/visual', { data: { path } });
  };

  const handleAssetUpload = async (mode, field, file) => {
    if (!file) return;
    const allowedSvg = field === 'display_svg_path';
    const loadingKey = `${mode}-${field}`;
    setAssetLoadingKey(loadingKey);

    const currentValue = getFormState(mode)?.[field] || '';
    try {
      const uploadedPath = await uploadVisualAsset(
        file,
        field === 'display_svg_path' ? 'category-svg' : 'category-image'
      );
      if (!uploadedPath) {
        throw new Error('O upload não retornou o caminho da imagem.');
      }

      setFormField(mode, field, uploadedPath);
      if (field === 'display_svg_path') {
        setFormField(mode, 'display_shape', 'svg');
      }

      if (currentValue && currentValue !== uploadedPath) {
        await deleteVisualAsset(currentValue).catch(() => {});
      }

      toast({
        title: 'Sucesso',
        description: allowedSvg
          ? 'SVG da categoria enviado com sucesso.'
          : 'Imagem da categoria enviada com sucesso.'
      });
    } catch (error) {
      toast({
        title: 'Erro',
        description: error.response?.data?.message || 'Não foi possível enviar o arquivo da categoria.',
        variant: 'destructive'
      });
    } finally {
      setAssetLoadingKey('');
    }
  };

  const handleAssetRemove = async (mode, field) => {
    const currentValue = getFormState(mode)?.[field] || '';
    if (!currentValue) return;
    const loadingKey = `${mode}-${field}-remove`;
    setAssetLoadingKey(loadingKey);
    try {
      await deleteVisualAsset(currentValue);
      setFormField(mode, field, '');
      if (field === 'display_svg_path' && getFormState(mode)?.display_shape === 'svg') {
        setFormField(mode, 'display_shape', 'round');
      }
      toast({ title: 'Sucesso', description: 'Arquivo removido com sucesso.' });
    } catch (error) {
      toast({
        title: 'Erro',
        description: error.response?.data?.message || 'Não foi possível remover o arquivo.',
        variant: 'destructive'
      });
    } finally {
      setAssetLoadingKey('');
    }
  };

  const handleCreate = async () => {
    if (!newCategory.name.trim()) return;

    setLoading(true);
    try {
      await axios.post('/api/products/categories', {
        name: newCategory.name.trim(),
        image_path: newCategory.image_path || null,
        display_shape: normalizeShape(newCategory.display_shape),
        display_svg_path: newCategory.display_svg_path || null,
        image_fit_mode: normalizeFitMode(newCategory.image_fit_mode),
        display_size: normalizeDisplaySize(Math.min(
          normalizeDisplayDimension(newCategory.display_width, EMPTY_CATEGORY_FORM.display_width),
          normalizeDisplayDimension(newCategory.display_height, EMPTY_CATEGORY_FORM.display_height)
        )),
        display_width: normalizeDisplayDimension(newCategory.display_width, EMPTY_CATEGORY_FORM.display_width),
        display_height: normalizeDisplayDimension(newCategory.display_height, EMPTY_CATEGORY_FORM.display_height)
      });
      toast({ title: 'Sucesso', description: 'Categoria criada com sucesso!' });
      setNewCategory(EMPTY_CATEGORY_FORM);
      setNewCategoryDisplayWidthInput(String(EMPTY_CATEGORY_FORM.display_width));
      setNewCategoryDisplayHeightInput(String(EMPTY_CATEGORY_FORM.display_height));
      setIsCreating(false);
      await fetchCategories();
    } catch (error) {
      toast({
        title: 'Erro',
        description: error.response?.data?.message || 'Erro ao criar categoria.',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (categoryId) => {
    if (!editCategory.name.trim()) return;

    setLoading(true);
    try {
      await axios.put(`/api/products/categories/${categoryId}`, {
        name: editCategory.name.trim(),
        image_path: editCategory.image_path || null,
        display_shape: normalizeShape(editCategory.display_shape),
        display_svg_path: editCategory.display_svg_path || null,
        image_fit_mode: normalizeFitMode(editCategory.image_fit_mode),
        display_size: normalizeDisplaySize(Math.min(
          normalizeDisplayDimension(editCategory.display_width, EMPTY_CATEGORY_FORM.display_width),
          normalizeDisplayDimension(editCategory.display_height, EMPTY_CATEGORY_FORM.display_height)
        )),
        display_width: normalizeDisplayDimension(editCategory.display_width, EMPTY_CATEGORY_FORM.display_width),
        display_height: normalizeDisplayDimension(editCategory.display_height, EMPTY_CATEGORY_FORM.display_height)
      });
      toast({ title: 'Sucesso', description: 'Categoria atualizada com sucesso!' });
      setEditingId(null);
      setEditCategory(EMPTY_CATEGORY_FORM);
      setEditCategoryDisplayWidthInput(String(EMPTY_CATEGORY_FORM.display_width));
      setEditCategoryDisplayHeightInput(String(EMPTY_CATEGORY_FORM.display_height));
      await fetchCategories();
    } catch (error) {
      toast({
        title: 'Erro',
        description: error.response?.data?.message || 'Erro ao atualizar categoria.',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = async (category) => {
    try {
      const response = await axios.get(`/api/products/categories/check-usage/${category.slug}`);
      setDeleteConfirmation({
        category,
        inUse: response.data.inUse,
        count: response.data.count
      });
    } catch (error) {
      console.error(error);
      toast({ title: 'Erro', description: 'Erro ao verificar categoria.', variant: 'destructive' });
    }
  };

  const confirmDelete = async () => {
    if (!deleteConfirmation?.category) return;

    setLoading(true);
    try {
      await axios.delete(`/api/products/categories/${deleteConfirmation.category.id}`);
      if (deleteConfirmation.category.image_path) {
        await deleteVisualAsset(deleteConfirmation.category.image_path).catch(() => {});
      }
      if (deleteConfirmation.category.display_svg_path) {
        await deleteVisualAsset(deleteConfirmation.category.display_svg_path).catch(() => {});
      }
      toast({ title: 'Sucesso', description: 'Categoria excluída com sucesso!' });
      setDeleteConfirmation(null);
      if (editingId === deleteConfirmation.category.id) {
        setEditingId(null);
        setEditCategory(EMPTY_CATEGORY_FORM);
        setEditCategoryDisplayWidthInput(String(EMPTY_CATEGORY_FORM.display_width));
        setEditCategoryDisplayHeightInput(String(EMPTY_CATEGORY_FORM.display_height));
      }
      await fetchCategories();
    } catch (error) {
      toast({
        title: 'Erro',
        description: error.response?.data?.message || 'Erro ao excluir categoria.',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleCategoryStatus = async (category) => {
    const nextStatus = !Boolean(category.is_active);
    setStatusLoadingId(category.id);
    try {
      await axios.put(`/api/products/categories/${category.id}/status`, { is_active: nextStatus });
      toast({
        title: 'Sucesso',
        description: nextStatus
          ? 'Categoria habilitada para aparecer no site.'
          : 'Categoria definida como uso interno (somente admin).'
      });
      await fetchCategories();
    } catch (error) {
      toast({
        title: 'Erro',
        description: error.response?.data?.message || 'Erro ao atualizar status da categoria.',
        variant: 'destructive'
      });
    } finally {
      setStatusLoadingId(null);
    }
  };

  const renderCategoryVisual = (source, sizeClass = 'w-16 h-16') => {
    const shape = normalizeShape(source?.display_shape);
    const fitMode = normalizeFitMode(source?.image_fit_mode);
    const { width: displayWidth, height: displayHeight } = getDisplayDimensions(source);
    const displaySvgPath = source?.display_svg_path || '';
    const imagePath = source?.image_path || '';
    const visualSource = shape === 'svg' && displaySvgPath ? displaySvgPath : imagePath;
    const wrapperShapeClass = shape === 'round' ? 'rounded-full' : 'rounded-2xl';
    const assetClass = shape === 'svg' && displaySvgPath
      ? 'w-full h-full object-contain p-2'
      : `w-full h-full ${fitMode === 'cover' ? 'object-cover' : 'object-contain'}`;

    return (
      <div
        className={`${sizeClass} shrink-0 overflow-hidden border-2 border-[#d58ab1] bg-white flex items-center justify-center ${wrapperShapeClass}`}
        style={sizeClass ? undefined : { width: `${displayWidth}px`, height: `${displayHeight}px` }}
      >
        {visualSource ? (
          <img src={getAssetUrl(visualSource)} alt={source?.name || 'Categoria'} className={assetClass} />
        ) : (
          <Sparkles className="w-5 h-5 text-[#a51b64]" />
        )}
      </div>
    );
  };

  const renderCategoryForm = ({ mode, title, form, onChange, onCancel, onSubmit, submitLabel }) => {
    const isSvgMode = normalizeShape(form.display_shape) === 'svg';
    return (
      <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 animate-in slide-in-from-top-2 dark:bg-gray-950 dark:border-gray-800">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="font-bold text-gray-700 dark:text-gray-100">{title}</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Defina a imagem da categoria e como ela será exibida no provador virtual.
            </p>
          </div>
          <Button variant="outline" onClick={onCancel} className="dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800">
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-500 uppercase dark:text-gray-400">Nome</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => onChange('name', e.target.value)}
                className="w-full border rounded-md p-2 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-900 dark:border-gray-700 dark:text-gray-100 dark:placeholder:text-gray-500"
                placeholder="Ex: Maquiagem"
              />
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
              <label className="block text-xs font-bold text-gray-500 uppercase mb-2 dark:text-gray-400">Formato da categoria</label>
              <div className="flex flex-wrap items-center gap-2">
                {SHAPE_OPTIONS.map((option) => {
                  const selected = normalizeShape(form.display_shape) === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => applyShapePreset(mode, option.value)}
                      className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors ${
                        selected
                          ? 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100'
                          : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2 dark:text-gray-400">Imagem no campo</label>
                <div className="flex flex-wrap items-center gap-2">
                  {FIT_OPTIONS.map((option) => {
                    const selected = normalizeFitMode(form.image_fit_mode) === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => onChange('image_fit_mode', option.value)}
                        className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors ${
                          selected
                            ? 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100'
                            : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                <label className="block text-xs font-bold text-gray-500 uppercase dark:text-gray-400">Medidas do campo</label>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <label className="block text-[11px] font-semibold text-gray-500 uppercase dark:text-gray-400">Largura</label>
                    <input
                      type="range"
                      min="56"
                      max="220"
                      step="2"
                      value={normalizeDisplayDimension(form.display_width, EMPTY_CATEGORY_FORM.display_width)}
                      onChange={(e) => syncDimensionField(mode, 'display_width', Number(e.target.value))}
                      className="w-full accent-theme-primary"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="56"
                        max="220"
                        step="2"
                        value={getDimensionInputValue(mode, 'display_width')}
                        onChange={(e) => handleDimensionInputChange(mode, 'display_width', e.target.value)}
                        onBlur={() => commitDimensionInput(mode, 'display_width')}
                        className="w-24 border rounded-md p-2 text-sm focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-900 dark:border-gray-700 dark:text-gray-100"
                      />
                      <span className="text-xs text-gray-500 dark:text-gray-400">px</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-[11px] font-semibold text-gray-500 uppercase dark:text-gray-400">Altura</label>
                    <input
                      type="range"
                      min="56"
                      max="220"
                      step="2"
                      value={normalizeDisplayDimension(form.display_height, EMPTY_CATEGORY_FORM.display_height)}
                      onChange={(e) => syncDimensionField(mode, 'display_height', Number(e.target.value))}
                      className="w-full accent-theme-primary"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="56"
                        max="220"
                        step="2"
                        value={getDimensionInputValue(mode, 'display_height')}
                        onChange={(e) => handleDimensionInputChange(mode, 'display_height', e.target.value)}
                        onBlur={() => commitDimensionInput(mode, 'display_height')}
                        className="w-24 border rounded-md p-2 text-sm focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-900 dark:border-gray-700 dark:text-gray-100"
                      />
                      <span className="text-xs text-gray-500 dark:text-gray-400">px</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                <label className="block text-xs font-bold text-gray-500 uppercase dark:text-gray-400">Imagem da categoria</label>
                <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  Usada no seletor da categoria do provador virtual.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <label className="inline-flex cursor-pointer items-center rounded-md bg-theme-primary px-3 py-2 text-sm font-medium text-white hover:bg-theme-primary-dark">
                    {assetLoadingKey === `${mode}-image_path` ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <ImagePlus className="w-4 h-4 mr-2" />}
                    {form.image_path ? 'Trocar imagem' : 'Enviar imagem'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                      className="hidden"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        handleAssetUpload(mode, 'image_path', file);
                        event.target.value = '';
                      }}
                    />
                  </label>
                  {form.image_path ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleAssetRemove(mode, 'image_path')}
                      disabled={assetLoadingKey === `${mode}-image_path-remove`}
                      className="dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                    >
                      {assetLoadingKey === `${mode}-image_path-remove` ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Trash2 className="w-4 h-4 mr-2" />}
                      Remover
                    </Button>
                  ) : null}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                <label className="block text-xs font-bold text-gray-500 uppercase dark:text-gray-400">SVG da categoria</label>
                <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  Opcional para quando o formato for SVG.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <label className="inline-flex cursor-pointer items-center rounded-md bg-gray-900 px-3 py-2 text-sm font-medium text-white hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-900 dark:hover:bg-gray-200">
                    {assetLoadingKey === `${mode}-display_svg_path` ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Upload className="w-4 h-4 mr-2" />}
                    {form.display_svg_path ? 'Trocar SVG' : 'Enviar SVG'}
                    <input
                      type="file"
                      accept=".svg,image/svg+xml"
                      className="hidden"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        handleAssetUpload(mode, 'display_svg_path', file);
                        event.target.value = '';
                      }}
                    />
                  </label>
                  {form.display_svg_path ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleAssetRemove(mode, 'display_svg_path')}
                      disabled={assetLoadingKey === `${mode}-display_svg_path-remove`}
                      className="dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                    >
                      {assetLoadingKey === `${mode}-display_svg_path-remove` ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Trash2 className="w-4 h-4 mr-2" />}
                      Remover
                    </Button>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
            <label className="block text-xs font-bold text-gray-500 uppercase dark:text-gray-400">Prévia</label>
            <div className="mt-4 flex flex-col items-center text-center">
              {renderCategoryVisual({
                ...form,
                display_width: normalizeDisplayDimension(form.display_width, EMPTY_CATEGORY_FORM.display_width),
                display_height: normalizeDisplayDimension(form.display_height, EMPTY_CATEGORY_FORM.display_height)
              }, '')}
              <span className="mt-3 text-sm font-semibold text-gray-800 dark:text-gray-100">
                {form.name.trim() || 'Nome da categoria'}
              </span>
              <span className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {isSvgMode
                  ? (form.display_svg_path ? 'Exibição em SVG' : 'Envie um SVG para esta exibição.')
                  : (form.image_path ? 'Exibição com imagem da categoria' : 'Envie uma imagem para a categoria.')}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={onCancel} className="dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800">
            Cancelar
          </Button>
          <Button onClick={onSubmit} disabled={loading || !form.name.trim()} className="bg-green-600 hover:bg-green-700 text-white">
            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
            {submitLabel}
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-end items-center">
        <Button
          onClick={() => {
            setEditingId(null);
            setEditCategory(EMPTY_CATEGORY_FORM);
            setEditCategoryDisplayWidthInput(String(EMPTY_CATEGORY_FORM.display_width));
            setEditCategoryDisplayHeightInput(String(EMPTY_CATEGORY_FORM.display_height));
            setNewCategory(EMPTY_CATEGORY_FORM);
            setNewCategoryDisplayWidthInput(String(EMPTY_CATEGORY_FORM.display_width));
            setNewCategoryDisplayHeightInput(String(EMPTY_CATEGORY_FORM.display_height));
            setIsCreating(true);
          }}
          disabled={isCreating}
          className="bg-theme-primary hover:bg-theme-primary-dark"
        >
          <Plus className="w-4 h-4 mr-2" />
          Nova Categoria
        </Button>
      </div>

      {isCreating ? renderCategoryForm({
        mode: 'create',
        title: 'Nova Categoria',
        form: newCategory,
        onChange: updateNewCategory,
        onCancel: () => {
          setIsCreating(false);
          setNewCategory(EMPTY_CATEGORY_FORM);
          setNewCategoryDisplayWidthInput(String(EMPTY_CATEGORY_FORM.display_width));
          setNewCategoryDisplayHeightInput(String(EMPTY_CATEGORY_FORM.display_height));
        },
        onSubmit: handleCreate,
        submitLabel: 'Salvar'
      }) : null}

      {editingId ? renderCategoryForm({
        mode: 'edit',
        title: 'Editar Categoria',
        form: editCategory,
        onChange: updateEditCategory,
        onCancel: () => {
          setEditingId(null);
          setEditCategory(EMPTY_CATEGORY_FORM);
          setEditCategoryDisplayWidthInput(String(EMPTY_CATEGORY_FORM.display_width));
          setEditCategoryDisplayHeightInput(String(EMPTY_CATEGORY_FORM.display_height));
        },
        onSubmit: () => handleUpdate(editingId),
        submitLabel: 'Atualizar'
      }) : null}

      <div className="bg-white border rounded-lg overflow-hidden shadow-sm dark:bg-gray-900 dark:border-gray-800">
        <table className="w-full">
          <thead className="bg-gray-50 text-left dark:bg-gray-950">
            <tr>
              <th className="p-3 text-sm font-semibold text-gray-600 dark:text-gray-400">Nome</th>
              <th className="p-3 text-sm font-semibold text-gray-600 dark:text-gray-400">Aparência</th>
              <th className="p-3 text-sm font-semibold text-gray-600 dark:text-gray-400">Visibilidade no Site</th>
              <th className="p-3 text-sm font-semibold text-gray-600 text-right dark:text-gray-400">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {categories.map((cat) => (
              <tr key={cat.id} className="hover:bg-gray-50 group dark:hover:bg-gray-900/60">
                <td className="p-3">
                  <div className="flex items-center gap-3">
                    {renderCategoryVisual(cat, 'w-12 h-12')}
                    <div>
                      <div className="font-medium text-gray-800 dark:text-gray-100">{cat.name}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">Slug interno: {cat.slug}</div>
                    </div>
                  </div>
                </td>
                <td className="p-3">
                  <div className="flex flex-wrap justify-start gap-2">
                    <div className="inline-flex items-center rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-200">
                      {normalizeShape(cat.display_shape) === 'round'
                        ? 'Redondo'
                        : normalizeShape(cat.display_shape) === 'rounded'
                          ? 'Quadrado com cantos arredondados'
                          : normalizeShape(cat.display_shape) === 'rectangle_horizontal'
                            ? 'Retângulo horizontal'
                            : normalizeShape(cat.display_shape) === 'rectangle_vertical'
                              ? 'Retângulo vertical'
                              : 'SVG'}
                    </div>
                    <div className="inline-flex items-center rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-200">
                      {normalizeFitMode(cat.image_fit_mode) === 'cover' ? 'Expandida' : 'Enquadrada'}
                    </div>
                    <div className="inline-flex items-center rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-200">
                      {getDisplayDimensions(cat).width}x{getDisplayDimensions(cat).height}px
                    </div>
                  </div>
                </td>
                <td className="p-3">
                  <Button
                    variant={cat.is_active ? 'default' : 'outline'}
                    size="sm"
                    className={cat.is_active ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'border-amber-300 text-amber-700 hover:bg-amber-50 dark:border-amber-700 dark:text-amber-300 dark:hover:bg-amber-900/20'}
                    onClick={() => handleToggleCategoryStatus(cat)}
                    disabled={statusLoadingId === cat.id}
                  >
                    {statusLoadingId === cat.id ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : cat.is_active ? (
                      <Eye className="w-4 h-4 mr-2" />
                    ) : (
                      <EyeOff className="w-4 h-4 mr-2" />
                    )}
                    {cat.is_active ? 'Habilitada no site' : 'Uso interno (admin)'}
                  </Button>
                </td>
                <td className="p-3 text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-[#809fff] hover:bg-gray-100 dark:hover:bg-gray-800 mr-2"
                    title="Editar"
                    onClick={() => {
                      const nextForm = buildFormFromCategory(cat);
                      setIsCreating(false);
                      setNewCategory(EMPTY_CATEGORY_FORM);
                      setNewCategoryDisplayWidthInput(String(EMPTY_CATEGORY_FORM.display_width));
                      setNewCategoryDisplayHeightInput(String(EMPTY_CATEGORY_FORM.display_height));
                      setEditingId(cat.id);
                      setEditCategory(nextForm);
                      setEditCategoryDisplayWidthInput(String(nextForm.display_width));
                      setEditCategoryDisplayHeightInput(String(nextForm.display_height));
                    }}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-900/20"
                    onClick={() => handleDeleteClick(cat)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </td>
              </tr>
            ))}
            {categories.length === 0 && (
              <tr>
                <td colSpan="4" className="p-8 text-center text-gray-500 dark:text-gray-400">
                  Nenhuma categoria encontrada.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {deleteConfirmation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-300 transform transition-all dark:bg-gray-900">
            {deleteConfirmation.inUse ? (
              <>
                <div className="bg-red-50 p-8 flex flex-col items-center justify-center text-center border-b border-red-100 relative dark:bg-red-900/10 dark:border-red-900/30">
                  <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-[0_8px_30px_rgb(0,0,0,0.05)] mb-4 z-10 dark:bg-gray-900">
                    <AlertTriangle className="w-12 h-12 text-red-500 fill-red-50 dark:text-red-400 dark:fill-red-900/30" />
                  </div>
                  <h3 className="text-2xl font-black text-gray-900 z-10 tracking-tight dark:text-gray-100">
                    Não é possível excluir
                  </h3>
                  <p className="text-red-600 font-bold z-10 mt-1 uppercase tracking-wider text-xs dark:text-red-400">
                    Categoria em uso
                  </p>
                </div>

                <div className="p-6 space-y-6">
                  <div className="bg-white border-2 border-red-50 rounded-xl p-4 flex items-center gap-4 shadow-sm dark:bg-gray-900 dark:border-red-900/30">
                    <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center text-red-700 font-black text-2xl shrink-0 border-4 border-white shadow-sm dark:bg-red-900/30 dark:text-red-300 dark:border-gray-900">
                      {deleteConfirmation.count}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900 dark:text-gray-100">Produtos Encontrados</p>
                      <p className="text-xs text-gray-500 leading-tight mt-0.5 dark:text-gray-400">
                        Existem produtos ativos vinculados à categoria <strong>{deleteConfirmation.category.name}</strong>.
                      </p>
                    </div>
                  </div>

                  <div className="text-center px-4">
                    <p className="text-sm text-gray-500 leading-relaxed dark:text-gray-400">
                      O sistema protege seus dados impedindo a exclusão de categorias com produtos.
                    </p>
                    <p className="text-sm font-bold text-theme-primary mt-2 flex items-center justify-center gap-2">
                      <Edit className="w-4 h-4" />
                      Reatribua os produtos antes de excluir.
                    </p>
                  </div>

                  <Button
                    className="w-full bg-gray-900 hover:bg-gray-800 text-white font-bold py-6 rounded-xl shadow-lg hover:shadow-xl transition-all active:scale-95"
                    onClick={() => setDeleteConfirmation(null)}
                  >
                    Entendi
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div className="p-8 text-center pb-0">
                  <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6 dark:bg-red-900/30">
                    <Trash2 className="w-10 h-10 text-red-600 dark:text-red-300" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Excluir Categoria?</h3>
                  <p className="text-gray-500 mt-2 dark:text-gray-400">
                    Você está prestes a remover <strong>{deleteConfirmation.category.name}</strong>.
                    <br />Esta ação é permanente.
                  </p>
                </div>
                <div className="p-8 flex gap-3">
                  <Button
                    variant="outline"
                    className="flex-1 h-12 font-semibold border-gray-200 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                    onClick={() => setDeleteConfirmation(null)}
                  >
                    Cancelar
                  </Button>
                  <Button
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white h-12 font-bold shadow-red-200 shadow-lg"
                    onClick={confirmDelete}
                    disabled={loading}
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Sim, Excluir'}
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CategoryManager;
