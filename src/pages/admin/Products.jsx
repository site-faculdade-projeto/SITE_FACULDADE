import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { 
  Plus, Edit, Trash2, Search, Package, 
  ChevronLeft, ChevronRight, X, PlayCircle,
  LayoutGrid, Image, FileText, CheckCircle, Truck, Copy, RefreshCw, Check, AlertTriangle, Layers, Printer
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import MoneyInput from '@/components/ui/MoneyInput';
import WeightInput from '@/components/ui/WeightInput';
import DimensionInput from '@/components/ui/DimensionInput';
import { useToast } from '@/components/ui/use-toast';
import { useData } from '@/context/DataContext';

const AdminProducts = () => {
  const { categories, settings, fetchProducts: refreshContextProducts } = useData();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [previewVideoUrl, setPreviewVideoUrl] = useState(null);
  const [confirmDeleteVideoIndex, setConfirmDeleteVideoIndex] = useState(null);
  const [activeTab, setActiveTab] = useState('general');
  const [boxValue, setBoxValue] = useState('');
  const [boxQuantity, setBoxQuantity] = useState('');
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [isAddingProductType, setIsAddingProductType] = useState(false);
  const [newProductTypeName, setNewProductTypeName] = useState('');
  const [isAddingOrigin, setIsAddingOrigin] = useState(false);
  const [newOriginName, setNewOriginName] = useState('');
  const [isAddingFiscalClass, setIsAddingFiscalClass] = useState(false);
  const [newFiscalClassName, setNewFiscalClassName] = useState('');
  const [brands, setBrands] = useState([]);
  const [isAddingBrand, setIsAddingBrand] = useState(false);
  const [isEditingBrand, setIsEditingBrand] = useState(false);
  const [brandNameDraft, setBrandNameDraft] = useState('');
  
  // Delete Confirmation States
  const [confirmDeleteProduct, setConfirmDeleteProduct] = useState(false);
  const [confirmDeleteBrand, setConfirmDeleteBrand] = useState(null);
  const [confirmDeleteMeta, setConfirmDeleteMeta] = useState(null);
  const [confirmSkuGen, setConfirmSkuGen] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  
  const { toast } = useToast();
  const envApiBase = import.meta.env.VITE_API_URL;
  const browserFallbackApiBase = typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:5000`
    : 'http://localhost:5000';
  const apiBase = (envApiBase || browserFallbackApiBase).replace(/\/$/, '');

  const normalizeId = (value) => String(value || '').toLowerCase().trim();
  const hiddenIds = new Set((settings?.navHiddenIds || []).map(normalizeId));
  const visibleCategories = (categories || []).filter((category) => {
    const catSlug = normalizeId(category.slug);
    const catId = normalizeId(category.id);
    return !hiddenIds.has(catSlug) && !hiddenIds.has(catId);
  });

  const resolveImageUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('data:')) return url;
    const normalizedUrl = url.replace(/^https?:\/\/(localhost|127\.0\.0\.1):5000/, apiBase);
    if (normalizedUrl !== url) return normalizedUrl;
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    return `${apiBase}${url}`;
  };

  const slugify = (value) => {
    return (value || '')
      .toString()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '') || 'produto';
  };

  const normalizeImages = (images) => {
    if (!Array.isArray(images)) return [];
    return images.map((img) => {
      if (typeof img === 'string') {
        return { url: img, thumb: '', alt: '' };
      }
      return {
        url: img.url || img.image_path || '',
        thumb: img.thumb || img.thumb_path || '',
        alt: img.alt || img.alt_text || ''
      };
    });
  };

  // Shipping Categories State
  const [shippingCategories, setShippingCategories] = useState([
    { id: 'normal', label: 'Normal' },
    { id: 'fragile', label: 'Frágil' },
    { id: 'bulky', label: 'Volumoso' },
    { id: 'dangerous', label: 'Perigoso' }
  ]);

  // Product Types State
  const [productTypes, setProductTypes] = useState([
    { id: 'standard', label: 'Produto Padrão' },
    { id: 'variable', label: 'Produto Variável' },
    { id: 'digital', label: 'Produto Digital' },
    { id: 'service', label: 'Serviço' }
  ]);

  // Origin State
  const [origins, setOrigins] = useState([
    { id: 'centro_sp', label: 'Centro de Distribuição SP' },
    { id: 'centro_rj', label: 'Centro de Distribuição RJ' },
    { id: 'loja_fisica', label: 'Loja Física' }
  ]);

  // Fiscal Class State
  const [fiscalClasses, setFiscalClasses] = useState([
    { id: 'normal', label: 'Normal' },
    { id: 'isento', label: 'Isento' },
    { id: 'substituicao', label: 'Substituição Tributária' }
  ]);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    brand_id: '',
    price: '',
    promotional_price: '',
    category_id: '',
    stock: '',
    sku: '',
    description: '',
    images: [],
    videos: [],
    specs: [{ label: '', value: '' }],
    weight: '',
    width: '',
    height: '',
    depth: '',
    origin: '',
    product_type: 'standard',
    shipping_category: 'normal',
    fiscal_class: 'normal',
    supplier_price: '',
    box_value: '',
    box_quantity: '',
    is_active: false
  });

  // Track initial form state for unsaved changes detection
  const [initialFormData, setInitialFormData] = useState({});
  const [showCloseConfirmation, setShowCloseConfirmation] = useState(false);
  const [confirmDeleteImageIndex, setConfirmDeleteImageIndex] = useState(null);

  // New features
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [isBulkCategoryModalOpen, setIsBulkCategoryModalOpen] = useState(false);
  const [bulkCategoryId, setBulkCategoryId] = useState('');
  const [printImageMode, setPrintImageMode] = useState('with');
  const [printLayoutMode, setPrintLayoutMode] = useState('list');
  const [printGridColumns, setPrintGridColumns] = useState(4);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);
  const [printPreviewHtml, setPrintPreviewHtml] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: 'name', direction: 'asc' });

  // Sync with URL params
  useEffect(() => {
    const categoryParam = searchParams.get('category');
    if (categoryParam) {
      setSelectedCategory(categoryParam);
    }
  }, [searchParams]);

  // Update URL when category changes
  const handleCategoryFilterChange = (slug) => {
    setSelectedCategory(slug);
    if (slug === 'all') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', slug);
    }
    setSearchParams(searchParams);
  };

  // Bulk Selection Helpers
  const toggleSelectAll = () => {
    if (selectedProducts.length === filteredProducts.length) {
      setSelectedProducts([]);
    } else {
      setSelectedProducts(filteredProducts.map(p => p.id));
    }
  };

  const toggleSelectProduct = (id) => {
    if (selectedProducts.includes(id)) {
      setSelectedProducts(selectedProducts.filter(pId => pId !== id));
    } else {
      setSelectedProducts([...selectedProducts, id]);
    }
  };

  const handleBulkCategoryUpdate = async () => {
    if (!bulkCategoryId) {
      toast({ title: "Erro", description: "Selecione uma categoria.", variant: "destructive" });
      return;
    }

    try {
      await axios.put('/api/products/bulk/category', {
        productIds: selectedProducts,
        categoryId: parseInt(bulkCategoryId)
      });

      toast({ title: "Sucesso", description: `${selectedProducts.length} produtos atualizados!` });
      setIsBulkCategoryModalOpen(false);
      setSelectedProducts([]);
      setBulkCategoryId('');
      await refreshAllProducts();
    } catch (error) {
      console.error(error);
      toast({ title: "Erro", description: "Falha ao atualizar produtos em massa.", variant: "destructive" });
    }
  };

  // Helper to check for unsaved changes
  const hasUnsavedChanges = () => {
    return JSON.stringify(formData) !== JSON.stringify(initialFormData);
  };

  const handleCloseModal = () => {
    if (hasUnsavedChanges()) {
      setShowCloseConfirmation(true);
    } else {
      setIsModalOpen(false);
      setEditingProduct(null);
    }
  };

  const handleNewProduct = () => {
      setEditingProduct(null);
      setBoxValue('');
      setBoxQuantity('');
      const emptyData = {
      name: '',
      brand_id: '',
      price: '',
      promotional_price: '',
      category_id: '',
      stock: '',
      sku: '',
      description: '',
      images: [],
      videos: [],
      specs: [{ label: '', value: '' }],
      weight: '',
      width: '',
      height: '',
      depth: '',
      origin: '',
      product_type: 'standard',
      shipping_category: 'normal',
      fiscal_class: 'normal',
      supplier_price: '',
      box_value: '',
      box_quantity: '',
      is_active: false
    };
    setFormData(emptyData);
    setInitialFormData(emptyData);
    setIsModalOpen(true);
  };


  useEffect(() => {
    fetchProducts();
    fetchBrands();
    if (typeof fetchCategories === 'function') {
      fetchCategories();
    }
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await axios.get('/api/products?show_all=true');
      setProducts(response.data);
    } catch (error) {
      toast({ title: "Erro", description: "Falha ao carregar produtos.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const refreshAllProducts = async () => {
    await Promise.allSettled([
      fetchProducts(),
      typeof refreshContextProducts === 'function' ? refreshContextProducts() : Promise.resolve()
    ]);
  };

  const fetchBrands = async () => {
    try {
      const response = await axios.get('/api/products/brands/all');
      setBrands(response.data);
      return response.data;
    } catch (error) {
      toast({ title: "Erro", description: "Falha ao carregar marcas.", variant: "destructive" });
      return [];
    }
  };

  const handleEdit = async (product) => {
      setEditingProduct(product);
      setBoxValue('');
      setBoxQuantity('');
      let parsedInitialSpecs = [{ label: '', value: '' }];
      if (product.specs) {
        if (typeof product.specs === 'string') {
          try { parsedInitialSpecs = JSON.parse(product.specs); } catch (e) { parsedInitialSpecs = [{ label: '', value: '' }]; }
        } else if (Array.isArray(product.specs)) {
          parsedInitialSpecs = product.specs;
        }
      }

      // Initial state from list (fallback)
      const initialData = {
        name: product.name,
        brand_id: product.brandId ? String(product.brandId) : '',
        price: product.price,
        promotional_price: product.promotionalPrice || '',
        category_id: product.categoryId ? String(product.categoryId) : '',
        stock: product.stock || 0,
        sku: product.sku || '',
        description: product.description || '',
        images: normalizeImages((product.images && product.images.length > 0) ? product.images : (product.image ? [product.image] : [])),
        videos: (product.videos && product.videos.length > 0) ? product.videos : [],
        specs: parsedInitialSpecs,
      weight: product.weight || '',
      width: product.width || '',
      height: product.height || '',
      depth: product.depth || '',
      origin: product.origin || '',
      product_type: product.productType || 'standard',
      shipping_category: product.shippingCategory || 'normal',
      fiscal_class: product.fiscalClass || 'normal',
      supplier_price: product.supplierPrice || product.supplier_price || '',
      box_value: product.boxValue || product.box_value || '',
      box_quantity: product.boxQuantity || product.box_quantity || '',
      is_active: product.isActive !== undefined ? product.isActive : true
    };

    setFormData(initialData);
    setInitialFormData(initialData);

    setActiveTab('general');

    setTimeout(() => {
        if (categoryListRef.current) {
            const selectedCategory = categoryListRef.current.querySelector('.border-indigo-200');
            if (selectedCategory) {
                selectedCategory.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
        }
        if (brandListRef.current) {
            const selectedBrand = brandListRef.current.querySelector('.border-indigo-200');
            if (selectedBrand) {
                selectedBrand.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
        }
    }, 100);
    setConfirmDeleteProduct(false);
    setConfirmSkuGen(false);
    setIsModalOpen(true);

    // Fetch fresh details from API to ensure we have all images correctly
    try {
      const response = await axios.get(`/api/products/${product.id}?show_all=true&t=${Date.now()}`);
      const freshData = response.data;
      
      let imagesToUse = [];
      if (freshData.imagesDetailed && freshData.imagesDetailed.length > 0) {
        imagesToUse = freshData.imagesDetailed;
      } else if (freshData.images && freshData.images.length > 0) {
        imagesToUse = freshData.images;
      } else if (product.images && product.images.length > 0) {
        imagesToUse = product.images;
      } else if (product.image) {
        imagesToUse = [product.image];
      }
      
      let parsedSpecs = [{ label: '', value: '' }];
        if (freshData.specs) {
          if (typeof freshData.specs === 'string') {
            try { parsedSpecs = JSON.parse(freshData.specs); } catch (e) { parsedSpecs = [{ label: '', value: '' }]; }
          } else if (Array.isArray(freshData.specs)) {
            parsedSpecs = freshData.specs;
          }
        }

        const mergedData = {
          ...initialData,
          brand_id: freshData.brand_id ? String(freshData.brand_id) : initialData.brand_id,
          category_id: freshData.category_id ? String(freshData.category_id) : initialData.category_id,
          description: freshData.description || '',
          images: normalizeImages(imagesToUse),
          videos: freshData.videos && freshData.videos.length > 0 ? freshData.videos : (product.videos && product.videos.length > 0 ? product.videos : []),
          specs: parsedSpecs,
          weight: freshData.weight || product.weight || '',
        width: freshData.width || product.width || '',
        height: freshData.height || product.height || '',
        depth: freshData.depth || product.depth || '',
        origin: freshData.origin || product.origin || '',
        product_type: freshData.productType || product.productType || 'standard',
        shipping_category: freshData.shippingCategory || product.shippingCategory || 'normal',
        fiscal_class: freshData.fiscalClass || product.fiscalClass || 'normal',
        supplier_price: freshData.supplierPrice || product.supplierPrice || '',
        box_value: freshData.boxValue || product.boxValue || freshData.box_value || product.box_value || '',
        box_quantity: freshData.boxQuantity || product.boxQuantity || freshData.box_quantity || product.box_quantity || '',
        is_active: freshData.isActive !== undefined ? freshData.isActive : (product.isActive !== undefined ? product.isActive : true)
      };

      setFormData(mergedData);
      setInitialFormData(mergedData);
    } catch (error) {
      console.error("Erro ao buscar detalhes do produto:", error);
      toast({
        title: "Erro ao carregar detalhes",
        description: "Não foi possível carregar as imagens atualizadas. Tente novamente.",
        variant: "destructive"
      });
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Tem certeza que deseja excluir este produto?')) {
      try {
        await axios.delete(`/api/products/${id}`);
        toast({ title: "Sucesso", description: "Produto removido." });
        await refreshAllProducts();
      } catch (error) {
        toast({ title: "Erro", description: "Falha ao remover produto.", variant: "destructive" });
      }
    }
  };

  const handleDuplicateProduct = () => {
    // Deep copy current form data but clear unique identifiers
    const duplicatedData = {
        ...formData,
        name: '', // Clear name to force user input
        sku: '', // Clear SKU for auto-generation or manual input
        // Ensure arrays are copied by value
        images: [...formData.images],
        videos: [...formData.videos],
        specs: formData.specs.map(spec => ({ ...spec })),
    };
    
    // Reset editing state so it's treated as a NEW product
    setEditingProduct(null);
    setFormData(duplicatedData);
    
    // Switch to general tab to focus on name
    setActiveTab('general');
    
    toast({ title: "Produto Duplicado", description: "Preencha o nome e salve para criar o novo produto." });
  };

  const generateSku = () => {
    // Generates a random SKU in BBM-XXXXXX format to match the backend style
    const randomPart = Math.floor(Math.random() * 1000000).toString().padStart(6, '0');
    setFormData(prev => ({ ...prev, sku: `BBM-${randomPart}` }));
    setConfirmSkuGen(false);
  };

  const handleSkuClick = () => {
    if (formData.sku) {
        setConfirmSkuGen(true);
    } else {
        generateSku();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validação Manual
    if (!formData.name || !formData.price || !formData.category_id || !formData.stock) {
        toast({ title: "Campos Obrigatórios", description: "Por favor, preencha todos os campos obrigatórios na aba Geral.", variant: "destructive" });
        setActiveTab('general');
        return;
    }

    try {
      const payload = {
        ...formData,
        brand_id: formData.brand_id ? parseInt(formData.brand_id) : null,
        price: parseFloat(formData.price),
        promotional_price: formData.promotional_price ? parseFloat(formData.promotional_price) : null,
        supplier_price: formData.supplier_price ? parseFloat(formData.supplier_price) : null,
        box_value: formData.box_value ? parseFloat(formData.box_value) : null,
        box_quantity: formData.box_quantity ? parseInt(formData.box_quantity) : null,
        stock: parseInt(formData.stock),
        category_id: parseInt(formData.category_id),
        images: formData.images
          .map((img) => ({
            url: img.url?.trim() || '',
            thumb: img.thumb?.trim() || '',
            alt: img.alt?.trim() || ''
          }))
          .filter(img => img.url || img.thumb), // Allow if url OR thumb exists
        videos: formData.videos.filter(v => v && v.trim() !== ''),
        specs: formData.specs.filter(s => s.label && s.value), // Clean empty specs
        weight: formData.weight ? parseFloat(formData.weight) : null,
        width: formData.width ? parseFloat(formData.width) : null,
        height: formData.height ? parseFloat(formData.height) : null,
        depth: formData.depth ? parseFloat(formData.depth) : null,
        shipping_category: formData.shipping_category,
        fiscal_class: formData.fiscal_class
      };

      if (editingProduct) {
        await axios.put(`/api/products/${editingProduct.id}`, payload);
        toast({ title: "Sucesso", description: "Produto atualizado!" });
      } else {
        await axios.post('/api/products', payload);
        toast({ title: "Sucesso", description: "Produto criado!" });
      }
      setIsModalOpen(false);
      setEditingProduct(null);
      setBoxValue('');
      setBoxQuantity('');
      const emptyData = {
      name: '', brand_id: '', price: '', promotional_price: '', category_id: '', 
        stock: '', sku: '', description: '', images: [], videos: [], specs: [{ label: '', value: '' }],
        weight: '', width: '', height: '', depth: '', origin: '', product_type: 'standard', shipping_category: 'normal', fiscal_class: 'normal',
        supplier_price: '',
        is_active: false
      };
      setFormData(emptyData);
      setInitialFormData(emptyData);
      await refreshAllProducts();
      setShowCloseConfirmation(false);
    } catch (error) {
      toast({ title: "Erro", description: error.response?.data?.message || "Erro ao salvar.", variant: "destructive" });
    }
  };

  const categoryFilterOptions = (categories || []).slice().sort((a, b) =>
    String(a?.name || '').localeCompare(String(b?.name || ''), 'pt-BR', { sensitivity: 'base' })
  );

  const matchesCategoryFilter = (product) => {
    if (selectedCategory === 'all') return true;

    const selectedSlug = normalizeId(selectedCategory);
    const selectedCategoryObj = categoryFilterOptions.find(
      (category) => normalizeId(category.slug) === selectedSlug
    );

    const productCategorySlug = normalizeId(product.category || product.categorySlug || '');
    if (productCategorySlug && productCategorySlug === selectedSlug) return true;

    const productCategoryId = String(product.categoryId || product.category_id || '');
    if (selectedCategoryObj && productCategoryId && String(selectedCategoryObj.id) === productCategoryId) return true;

    const productCategoryName = normalizeId(product.categoryName || '');
    if (selectedCategoryObj && productCategoryName && productCategoryName === normalizeId(selectedCategoryObj.name)) return true;

    return false;
  };

  const filteredProducts = React.useMemo(() => {
    let result = products.filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.sku?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesCategory = matchesCategoryFilter(p);

      return matchesSearch && matchesCategory;
    });

    if (sortConfig.key) {
      result.sort((a, b) => {
        let aValue = a[sortConfig.key];
        let bValue = b[sortConfig.key];

        if (sortConfig.key === 'supplierPrice' || sortConfig.key === 'supplier_price') {
            aValue = a.supplierPrice ?? a.supplier_price ?? 0;
            bValue = b.supplierPrice ?? b.supplier_price ?? 0;
        } else if (sortConfig.key === 'boxValue' || sortConfig.key === 'box_value') {
            aValue = a.boxValue ?? a.box_value ?? 0;
            bValue = b.boxValue ?? b.box_value ?? 0;
        } else if (sortConfig.key === 'boxQuantity' || sortConfig.key === 'box_quantity') {
            aValue = a.boxQuantity ?? a.box_quantity ?? 0;
            bValue = b.boxQuantity ?? b.box_quantity ?? 0;
        } else if (sortConfig.key === 'promotionalPrice') {
            aValue = a.promotionalPrice ?? 0;
            bValue = b.promotionalPrice ?? 0;
        } else if (sortConfig.key === 'price') {
            aValue = a.price ?? 0;
            bValue = b.price ?? 0;
        } else if (sortConfig.key === 'stock') {
            aValue = Number(a.stock) ?? 0;
            bValue = Number(b.stock) ?? 0;
        } else if (typeof aValue === 'string') {
            aValue = aValue.toLowerCase();
            bValue = (bValue || '').toLowerCase();
        }

        if (aValue < bValue) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }

    return result;
  }, [products, searchTerm, selectedCategory, sortConfig, categoryFilterOptions]);

  const handleSort = (key) => {
    let direction = 'desc';
    if (sortConfig.key === key && sortConfig.direction === 'desc') {
      direction = 'asc';
    }
    setSortConfig({ key, direction });
  };

  const escapeHtml = (value) => String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

  const formatPrice = (value) => new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(Number(value) || 0);

  const buildProductsPrintHtml = (includeImage, autoPrint = false, layoutMode = 'list', columns = 4) => {
    const selectedCategoryObj = categoryFilterOptions.find(
      (category) => normalizeId(category.slug) === normalizeId(selectedCategory)
    );
    const generatedAt = `Gerado em ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}`;

    const rows = filteredProducts.map((product, index) => {
      const imageUrl = resolveImageUrl(product.imageThumb || product.image || '');
      const imageCell = includeImage
        ? (imageUrl
          ? `<img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(product.name)}" class="product-img" />`
          : `<div class="product-img-placeholder">Sem imagem</div>`)
        : '';

      if (layoutMode === 'grid') {
        return `
          <div class="product-card">
            ${includeImage ? `<div class="product-card-image-container">${imageCell}</div>` : ''}
            <div class="product-card-details">
              <div class="product-card-title">${escapeHtml(product.name)}</div>
              <div class="product-card-sku">SKU: ${escapeHtml(product.sku || '-')}</div>
              <div class="product-card-category">Categoria: ${escapeHtml(product.categoryName || '-')}</div>
              <div class="product-card-category">Marca: ${escapeHtml(product.brand || '-')}</div>
              <div class="product-card-prices">
                <div class="price-item admin-cost" style="color: #ca8a04;">
                  <span class="price-label">Valor do Box:</span>
                  <span class="price-value">${formatPrice(product.boxValue || product.box_value || 0)}</span>
                </div>
                <div class="price-item admin-cost" style="color: #ca8a04;">
                  <span class="price-label">Qtd. Box:</span>
                  <span class="price-value">${product.boxQuantity || product.box_quantity || 0} un</span>
                </div>
                <div class="price-item admin-cost" style="color: #ca8a04;">
                  <span class="price-label">Custo Unit.:</span>
                  <span class="price-value">${formatPrice(product.supplierPrice || product.supplier_price || 0)}</span>
                </div>
                <div class="price-item">
                  <span class="price-label">Base:</span>
                  <span class="price-value">${formatPrice(product.price)}</span>
                </div>
                ${product.promotionalPrice ? `
                <div class="price-item promo">
                  <span class="price-label">Promo:</span>
                  <span class="price-value">${formatPrice(product.promotionalPrice)}</span>
                </div>` : ''}
              </div>
              <div class="product-card-stock">
                <span class="stock-label">Estoque:</span> ${escapeHtml(String(product.stock ?? 0))} un
              </div>
            </div>
          </div>
        `;
      }

      return `
        <tr>
          <td>${index + 1}</td>
          ${includeImage ? `<td>${imageCell}</td>` : ''}
          <td>${escapeHtml(product.name)}</td>
          <td>${escapeHtml(product.sku || '-')}</td>
          <td>${escapeHtml(product.categoryName || '-')}</td>
          <td>${escapeHtml(product.brand || '-')}</td>
          <td>${formatPrice(product.boxValue ?? product.box_value)}</td>
          <td>${escapeHtml(String(product.boxQuantity ?? product.box_quantity ?? 0))} un</td>
          <td>${formatPrice(product.supplierPrice ?? product.supplier_price)}</td>
          <td>${formatPrice(product.price)}</td>
          <td>${product.promotionalPrice ? formatPrice(product.promotionalPrice) : '-'}</td>
          <td>${escapeHtml(String(product.stock ?? 0))} un</td>
        </tr>
      `;
    }).join('');

    return `
      <html>
        <head>
          <title>Impressão de Produtos</title>
          <style>
            @page { margin: 0; }
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 20px; color: #1f2937; transform-origin: 0 0; }
            h1 { margin: 0 0 10px 0; font-size: 22px; color: #ffffff; }
            .meta { margin-bottom: 16px; font-size: 12px; color: #6b7280; display: flex; gap: 16px; flex-wrap: wrap; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; background: #fff; }
            th, td { border: 1px solid #e5e7eb; padding: 8px; text-align: left; vertical-align: middle; }
            th { background: #f9fafb; font-weight: 700; }
            .product-img, .product-img-placeholder { width: 80px; height: 80px; border-radius: 8px; border: 1px solid #e5e7eb; display: block; }
            .product-img { object-fit: contain; }
            .product-img-placeholder { display: flex; align-items: center; justify-content: center; font-size: 10px; color: #9ca3af; background: #f3f4f6; }
            .subtitle { position: fixed; bottom: 0; left: 0; width: 100%; text-align: left; padding: 10px 20px; font-size: 12px; color: #9ca3af; background: white; }
            
            /* Grid Layout Styles */
            .grid-container { display: grid; grid-template-columns: repeat(${columns}, 1fr); gap: 16px; margin-bottom: 40px; }
            .product-card { border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px; background: #fff; display: flex; flex-direction: column; gap: 12px; break-inside: avoid; }
            .product-card-image-container { display: flex; justify-content: center; }
            .product-card .product-img, .product-card .product-img-placeholder { width: 100%; height: auto; aspect-ratio: 1 / 1; }
            .product-card-details { display: flex; flex-direction: column; gap: 4px; }
            .product-card-title { font-weight: 700; font-size: 14px; margin-bottom: 4px; }
            .product-card-sku, .product-card-category { font-size: 11px; color: #6b7280; }
            .product-card-prices { margin-top: 8px; padding-top: 8px; border-top: 1px solid #f3f4f6; display: flex; flex-direction: column; gap: 2px; }
            .price-item { display: flex; justify-content: space-between; font-size: 12px; }
            .price-item.promo { color: #16a34a; font-weight: 700; }
            .product-card-stock { margin-top: 4px; font-size: 12px; font-weight: 700; color: #1f2937; }
            
            @media print {
              body { padding: 0; transform: none !important; }
              .subtitle { padding: 10px 0; }
              h1 { color: #111827; }
            }
          </style>
        </head>
        <body>
          <h1>Lista de Produtos</h1>
          <div class="meta">
            <span><strong>Total:</strong> ${filteredProducts.length} produto(s)</span>
          </div>

          ${layoutMode === 'grid' ? `
            <div class="grid-container">
              ${rows || `<div style="text-align:center; grid-column: 1 / -1;">Nenhum produto para imprimir.</div>`}
            </div>
          ` : `
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  ${includeImage ? '<th>Foto</th>' : ''}
                  <th>Produto</th>
                  <th>SKU</th>
                  <th>Categoria</th>
                  <th>Marca</th>
                    <th>Valor do Box</th>
                    <th>Qtd. Box</th>
                    <th>Valor Unitário</th>
                    <th>Preço Base</th>
                  <th>Preço Promocional</th>
                  <th>Estoque</th>
                </tr>
              </thead>
              <tbody>
                ${rows || `<tr><td colspan="${includeImage ? 10 : 9}" style="text-align:center;">Nenhum produto para imprimir.</td></tr>`}
              </tbody>
            </table>
          `}

          <p class="subtitle">${generatedAt}</p>

          ${autoPrint ? `
            <script>
              window.onload = () => { window.print(); window.close(); }
            </script>
          ` : ''}
          <script>
            (function() {
              let scale = 1;
              const minScale = 0.6;
              const maxScale = 2.5;
              const step = 0.1;
              let panX = 0;
              let panY = 0;
              let isPanning = false;
              let startX = 0;
              let startY = 0;
              let startPanX = 0;
              let startPanY = 0;

              const applyTransform = () => {
                const body = document.body;
                body.style.transform = 'translate(' + panX + 'px, ' + panY + 'px) scale(' + scale + ')';
                body.style.cursor = scale > 1 ? 'grab' : 'default';
              };

              document.addEventListener('wheel', (e) => {
                if (!e.ctrlKey) return;
                e.preventDefault();
                const rect = document.body.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                const oldScale = scale;
                if (e.deltaY > 0) {
                  scale = Math.max(minScale, +(scale - step).toFixed(2));
                } else {
                  scale = Math.min(maxScale, +(scale + step).toFixed(2));
                }
                if (scale !== oldScale) {
                  const scaleRatio = scale / oldScale;
                  panX = panX + (1 - scaleRatio) * (x - panX);
                  panY = panY + (1 - scaleRatio) * (y - panY);
                }
                applyTransform();
              }, { passive: false });

              document.addEventListener('mousedown', (e) => {
                if (scale <= 1) return;
                isPanning = true;
                startX = e.clientX;
                startY = e.clientY;
                startPanX = panX;
                startPanY = panY;
                document.body.style.cursor = 'grabbing';
                document.body.style.userSelect = 'none';
              });

              document.addEventListener('mousemove', (e) => {
                if (!isPanning) return;
                panX = startPanX + (e.clientX - startX);
                panY = startPanY + (e.clientY - startY);
                applyTransform();
              });

              const stopPan = () => {
                if (!isPanning) return;
                isPanning = false;
                document.body.style.userSelect = '';
                document.body.style.cursor = scale > 1 ? 'grab' : 'default';
              };

              document.addEventListener('mouseup', stopPan);
              document.addEventListener('mouseleave', stopPan);
            })();
          </script>
        </body>
      </html>
    `;
  };

  const handleOpenProductsPrintPreview = () => {
    const includeImage = printImageMode === 'with';
    setPrintPreviewHtml(buildProductsPrintHtml(includeImage, false, printLayoutMode, printGridColumns));
    setIsPrintPreviewOpen(true);
  };

  const handleConfirmProductsPrint = () => {
    const includeImage = printImageMode === 'with';
    const html = buildProductsPrintHtml(includeImage, true, printLayoutMode, printGridColumns);
    const printWindow = window.open('', '', 'width=1200,height=900');
    if (!printWindow) return;
    printWindow.document.write(html);
    printWindow.document.close();
  };

  // Reset selection when filter changes
  useEffect(() => {
    setSelectedProducts([]);
  }, [searchTerm, selectedCategory]);

  const categoryListRef = useRef(null);
  const brandListRef = useRef(null);

  const getYouTubeId = (url) => {
    if (!url) return null;
    const trimmedUrl = url.trim();
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=|shorts\/)([^#&?]*)/;
    const match = trimmedUrl.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
  };

  const addImage = () => {
    setFormData({ ...formData, images: [...formData.images, { url: '', thumb: '', alt: '' }] });
  };

  const updateImageField = (index, field, value) => {
    setFormData((prev) => {
      const newImages = [...prev.images];
      newImages[index] = { ...newImages[index], [field]: value };
      return { ...prev, images: newImages };
    });
  };

  const removeImage = (index) => {
    const newImages = formData.images.filter((_, i) => i !== index);
    setFormData({ ...formData, images: newImages });
    setConfirmDeleteImageIndex(null);
  };

  const handleProductImageUpload = async (e, index, variant) => {
    const file = e.target.files[0];
    if (!file) return;

    const category = categories.find((cat) => cat.id === Number(formData.category_id));
    const categorySlug = category?.slug || slugify(category?.name || 'sem-categoria');
    const productSlug = slugify(formData.name || 'produto');

    const formUpload = new FormData();
    formUpload.append('image', file);
    formUpload.append('category_slug', categorySlug);
    formUpload.append('product_slug', productSlug);
    formUpload.append('product_name', formData.name || 'produto');
    formUpload.append('variant', variant);

    setUploadingImage(true);
    try {
      const response = await axios.post('/api/upload/products', formUpload, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (response.data.success) {
        const uploadedUrl = response.data.imageUrl;
        const uploadedThumb = response.data.thumbUrl;

        if (variant === 'thumb') {
          updateImageField(index, 'thumb', uploadedThumb || uploadedUrl);
        } else {
          setFormData((prev) => {
            const newImages = [...prev.images];
            const current = newImages[index] || { url: '', thumb: '', alt: '' };
            newImages[index] = {
              ...current,
              url: uploadedUrl || current.url,
              thumb: uploadedThumb || current.thumb
            };
            return { ...prev, images: newImages };
          });
        }
        toast({ title: "Imagem enviada com sucesso!" });
      }
    } catch (error) {
      toast({ title: "Erro ao enviar imagem", variant: "destructive" });
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const addVideo = () => {
    setFormData({ ...formData, videos: [...formData.videos, ''] });
  };

  const updateVideo = (index, value) => {
    const newVideos = [...formData.videos];
    newVideos[index] = value;
    setFormData({ ...formData, videos: newVideos });
  };

  const removeVideo = (index) => {
    const newVideos = formData.videos.filter((_, i) => i !== index);
    setFormData({ ...formData, videos: newVideos });
  };

  const addSpec = () => {
    setFormData({ ...formData, specs: [...formData.specs, { label: '', value: '' }] });
  };

  const updateSpec = (index, field, value) => {
    const newSpecs = [...formData.specs];
    newSpecs[index][field] = value;
    setFormData({ ...formData, specs: newSpecs });
  };

  const removeSpec = (index) => {
    const newSpecs = formData.specs.filter((_, i) => i !== index);
    setFormData({ ...formData, specs: newSpecs });
  };

  const handleConfirmDeleteProduct = async () => {
    if (!editingProduct) return;
    try {
      await axios.delete(`/api/products/${editingProduct.id}`);
      toast({ title: "Sucesso", description: "Produto removido." });
      await refreshAllProducts();
      setIsModalOpen(false);
      setConfirmDeleteProduct(false);
    } catch (error) {
      toast({ title: "Erro", description: "Falha ao remover produto.", variant: "destructive" });
    }
  };

  const handleConfirmDeleteBrand = async () => {
    if (!confirmDeleteBrand?.id) return;
    try {
      await axios.delete(`/api/products/brands/${confirmDeleteBrand.id}`);
      await fetchBrands();
      if (String(formData.brand_id) === String(confirmDeleteBrand.id)) {
        setFormData({ ...formData, brand_id: '' });
      }
      toast({ title: "Sucesso", description: "Marca excluída." });
    } catch (error) {
      toast({ title: "Erro", description: error.response?.data?.message || "Falha ao excluir marca.", variant: "destructive" });
    } finally {
      setConfirmDeleteBrand(null);
    }
  };

  const confirmAddCategory = () => {
    if (newCategoryName && newCategoryName.trim() !== "") {
      const id = newCategoryName.toLowerCase().trim().replace(/\s+/g, '_');
      
      // Check if already exists
      if (shippingCategories.some(cat => cat.id === id)) {
        toast({ title: "Atenção", description: "Esta categoria já existe.", variant: "warning" });
        return;
      }

      setShippingCategories([...shippingCategories, { id, label: newCategoryName.trim() }]);
      setFormData({ ...formData, shipping_category: id });
      toast({ title: "Sucesso", description: "Categoria de frete adicionada!" });
      setNewCategoryName('');
      setIsAddingCategory(false);
    }
  };

  const handleStartAddBrand = () => {
    setBrandNameDraft('');
    setIsAddingBrand(true);
    setIsEditingBrand(false);
  };

  const handleStartEditBrand = () => {
    if (!formData.brand_id) {
      toast({ title: "Atenção", description: "Selecione uma marca para editar.", variant: "warning" });
      return;
    }
    const currentBrand = brands.find(b => String(b.id) === String(formData.brand_id));
    setBrandNameDraft(currentBrand?.name || '');
    setIsEditingBrand(true);
    setIsAddingBrand(false);
  };

  const cancelBrandForm = () => {
    setBrandNameDraft('');
    setIsAddingBrand(false);
    setIsEditingBrand(false);
  };

  const confirmAddBrand = async () => {
    if (!brandNameDraft || !brandNameDraft.trim()) {
      toast({ title: "Atenção", description: "Informe o nome da marca.", variant: "warning" });
      return;
    }
    try {
      await axios.post('/api/products/brands', { name: brandNameDraft.trim() });
      const updatedBrands = await fetchBrands();
      const created = updatedBrands.find(b => b.name.toLowerCase() === brandNameDraft.trim().toLowerCase());
      if (created) {
        setFormData({ ...formData, brand_id: String(created.id) });
      }
      toast({ title: "Sucesso", description: "Marca adicionada!" });
      cancelBrandForm();
    } catch (error) {
      toast({ title: "Erro", description: error.response?.data?.message || "Falha ao adicionar marca.", variant: "destructive" });
    }
  };

  const confirmUpdateBrand = async () => {
    if (!formData.brand_id) {
      toast({ title: "Atenção", description: "Selecione uma marca para editar.", variant: "warning" });
      return;
    }
    if (!brandNameDraft || !brandNameDraft.trim()) {
      toast({ title: "Atenção", description: "Informe o nome da marca.", variant: "warning" });
      return;
    }
    try {
      await axios.put(`/api/products/brands/${formData.brand_id}`, { name: brandNameDraft.trim() });
      await fetchBrands();
      toast({ title: "Sucesso", description: "Marca atualizada!" });
      cancelBrandForm();
    } catch (error) {
      toast({ title: "Erro", description: error.response?.data?.message || "Falha ao atualizar marca.", variant: "destructive" });
    }
  };

  const handleDeleteBrand = async () => {
    if (!formData.brand_id) {
      toast({ title: "Atenção", description: "Selecione uma marca para excluir.", variant: "warning" });
      return;
    }
    const currentBrand = brands.find(b => String(b.id) === String(formData.brand_id));
    setConfirmDeleteBrand({ id: formData.brand_id, name: currentBrand?.name || '' });
  };

  const confirmAddProductType = () => {
    if (newProductTypeName && newProductTypeName.trim() !== "") {
      const id = newProductTypeName.toLowerCase().trim().replace(/\s+/g, '_');
      
      // Check if already exists
      if (productTypes.some(type => type.id === id)) {
        toast({ title: "Atenção", description: "Este tipo de produto já existe.", variant: "warning" });
        return;
      }

      setProductTypes([...productTypes, { id, label: newProductTypeName.trim() }]);
      setFormData({ ...formData, product_type: id });
      toast({ title: "Sucesso", description: "Tipo de produto adicionado!" });
      setNewProductTypeName('');
      setIsAddingProductType(false);
    }
  };

  const confirmAddOrigin = () => {
    if (newOriginName && newOriginName.trim() !== "") {
      const id = newOriginName.toLowerCase().trim().replace(/\s+/g, '_');
      
      // Check if already exists
      if (origins.some(origin => origin.id === id)) {
        toast({ title: "Atenção", description: "Esta origem já existe.", variant: "warning" });
        return;
      }

      setOrigins([...origins, { id, label: newOriginName.trim() }]);
      setFormData({ ...formData, origin: id });
      toast({ title: "Sucesso", description: "Origem adicionada!" });
      setNewOriginName('');
      setIsAddingOrigin(false);
    }
  };

  const confirmAddFiscalClass = () => {
    if (newFiscalClassName && newFiscalClassName.trim() !== "") {
      const id = newFiscalClassName.toLowerCase().trim().replace(/\s+/g, '_');
      
      // Check if already exists
      if (fiscalClasses.some(fc => fc.id === id)) {
        toast({ title: "Atenção", description: "Esta classe fiscal já existe.", variant: "warning" });
        return;
      }

      setFiscalClasses([...fiscalClasses, { id, label: newFiscalClassName.trim() }]);
      setFormData({ ...formData, fiscal_class: id });
      toast({ title: "Sucesso", description: "Classe fiscal adicionada!" });
      setNewFiscalClassName('');
      setIsAddingFiscalClass(false);
    }
  };

  const handleDeleteShippingCategory = () => {
    const currentId = formData.shipping_category;
    if (!currentId) return;

    if (shippingCategories.length <= 1) {
        toast({ title: "Erro", description: "Você deve manter pelo menos uma categoria.", variant: "destructive" });
        return;
    }

    setConfirmDeleteMeta({ type: 'shippingCategory' });
  };

  const executeDeleteShippingCategory = () => {
    const currentId = formData.shipping_category;
    const newCategories = shippingCategories.filter(c => c.id !== currentId);
    setShippingCategories(newCategories);
    setFormData({ ...formData, shipping_category: newCategories[0].id });
    toast({ title: "Sucesso", description: "Categoria removida." });
    setConfirmDeleteMeta(null);
  };

  const handleDeleteProductType = () => {
    const currentId = formData.product_type;
    if (!currentId) return;

    if (productTypes.length <= 1) {
        toast({ title: "Erro", description: "Você deve manter pelo menos um tipo de produto.", variant: "destructive" });
        return;
    }

    setConfirmDeleteMeta({ type: 'productType' });
  };

  const executeDeleteProductType = () => {
    const currentId = formData.product_type;
    const newTypes = productTypes.filter(t => t.id !== currentId);
    setProductTypes(newTypes);
    setFormData({ ...formData, product_type: newTypes[0].id });
    toast({ title: "Sucesso", description: "Tipo de produto removido." });
    setConfirmDeleteMeta(null);
  };

  const handleDeleteOrigin = () => {
    const currentId = formData.origin;
    if (!currentId) return;

    if (origins.length <= 1) {
        toast({ title: "Erro", description: "Você deve manter pelo menos uma origem.", variant: "destructive" });
        return;
    }

    setConfirmDeleteMeta({ type: 'origin' });
  };

  const executeDeleteOrigin = () => {
    const currentId = formData.origin;
    const newOrigins = origins.filter(o => o.id !== currentId);
    setOrigins(newOrigins);
    setFormData({ ...formData, origin: newOrigins[0].id });
    toast({ title: "Sucesso", description: "Origem removida." });
    setConfirmDeleteMeta(null);
  };

  const handleDeleteFiscalClass = () => {
    const currentId = formData.fiscal_class;
    if (!currentId) return;

    if (fiscalClasses.length <= 1) {
        toast({ title: "Erro", description: "Você deve manter pelo menos uma classe fiscal.", variant: "destructive" });
        return;
    }

    setConfirmDeleteMeta({ type: 'fiscalClass' });
  };

  const executeDeleteFiscalClass = () => {
    const currentId = formData.fiscal_class;
    const newClasses = fiscalClasses.filter(fc => fc.id !== currentId);
    setFiscalClasses(newClasses);
    setFormData({ ...formData, fiscal_class: newClasses[0].id });
    toast({ title: "Sucesso", description: "Classe fiscal removida." });
    setConfirmDeleteMeta(null);
  };

  const confirmMetaTitle = confirmDeleteMeta?.type === 'productType'
    ? 'Excluir tipo de produto?'
    : confirmDeleteMeta?.type === 'origin'
      ? 'Excluir origem?'
      : confirmDeleteMeta?.type === 'shippingCategory'
        ? 'Excluir categoria de frete?'
        : confirmDeleteMeta?.type === 'fiscalClass'
          ? 'Excluir classe fiscal?'
          : '';

  const confirmMetaTarget = confirmDeleteMeta?.type === 'productType'
    ? (productTypes.find((type) => type.id === formData.product_type)?.label || '')
    : confirmDeleteMeta?.type === 'origin'
      ? (origins.find((origin) => origin.id === formData.origin)?.label || '')
      : confirmDeleteMeta?.type === 'shippingCategory'
        ? (shippingCategories.find((category) => category.id === formData.shipping_category)?.label || '')
        : confirmDeleteMeta?.type === 'fiscalClass'
          ? (fiscalClasses.find((fiscalClass) => fiscalClass.id === formData.fiscal_class)?.label || '')
          : '';

  const confirmMetaDescription = confirmDeleteMeta
    ? `Tem certeza que deseja excluir${confirmMetaTarget ? ` "${confirmMetaTarget}"` : ''}?`
    : '';

  const handleConfirmDeleteMeta = () => {
    if (!confirmDeleteMeta) return;
    if (confirmDeleteMeta.type === 'productType') executeDeleteProductType();
    if (confirmDeleteMeta.type === 'origin') executeDeleteOrigin();
    if (confirmDeleteMeta.type === 'shippingCategory') executeDeleteShippingCategory();
    if (confirmDeleteMeta.type === 'fiscalClass') executeDeleteFiscalClass();
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100">Produtos</h1>
          <p className="text-gray-500 dark:text-gray-400">Gerencie seu catálogo de produtos</p>
        </div>
        <Button onClick={handleNewProduct} className="bg-theme-primary hover:bg-theme-primary/90">
          <Plus className="w-4 h-4 mr-2" />
          Novo Produto
        </Button>
      </div>

      {/* Search */}
      <div className="bg-white p-4 rounded-xl shadow-sm mb-6 border border-gray-100 flex flex-wrap gap-4 dark:bg-gray-900 dark:border-gray-800">
        <div className="relative flex-1 min-w-[260px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 dark:text-gray-500" />
          <input
            type="text"
            placeholder="Buscar por nome ou SKU..."
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-theme-primary dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100 dark:placeholder:text-gray-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="w-full sm:w-64">
          <select
            className="w-full py-2 px-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-theme-primary bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
            value={selectedCategory}
            onChange={(e) => handleCategoryFilterChange(e.target.value)}
          >
            <option value="all">Todas as categorias</option>
            {categoryFilterOptions.map((category) => (
              <option key={category.id} value={category.slug}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto sm:ml-auto">
          <div className="flex gap-2 w-full sm:w-auto">
            <select
              className="py-2 px-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-theme-primary bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100 flex-1 sm:flex-none"
              value={printLayoutMode}
              onChange={(e) => setPrintLayoutMode(e.target.value)}
            >
              <option value="list">Em lista</option>
              <option value="grid">Em blocos</option>
            </select>
            {printLayoutMode === 'grid' && (
              <select
                className="py-2 px-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-theme-primary bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100 flex-1 sm:flex-none"
                value={printGridColumns}
                onChange={(e) => setPrintGridColumns(Number(e.target.value))}
              >
                <option value={1}>1 coluna</option>
                <option value={2}>2 colunas</option>
                <option value={3}>3 colunas</option>
                <option value={4}>4 colunas</option>
                <option value={5}>5 colunas</option>
                <option value={6}>6 colunas</option>
              </select>
            )}
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            <select
              className="py-2 px-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-theme-primary bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100 flex-1 sm:flex-none"
              value={printImageMode}
              onChange={(e) => setPrintImageMode(e.target.value)}
            >
              <option value="with">Com foto</option>
              <option value="without">Sem foto</option>
            </select>
            <Button
              variant="outline"
              className="gap-2 flex-1 sm:flex-none"
              onClick={handleOpenProductsPrintPreview}
              disabled={filteredProducts.length === 0}
            >
              <Printer size={16} />
              <span className="hidden sm:inline">Prévia de Impressão</span>
              <span className="sm:hidden">Imprimir</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Bulk Actions */}
      {selectedProducts.length > 0 && (
        <div className="bg-theme-primary/5 border border-theme-primary/10 p-4 rounded-xl shadow-sm mb-6 flex items-center justify-between animate-in slide-in-from-top-2 dark:bg-theme-primary/20 dark:border-theme-primary/30">
          <div className="flex items-center gap-3">
            <div className="bg-theme-primary/10 text-theme-primary p-2 rounded-lg dark:bg-theme-primary/30 dark:text-theme-primary-foreground">
              <Layers size={20} />
            </div>
            <div>
              <p className="font-bold text-theme-primary dark:text-theme-primary-foreground">{selectedProducts.length} produtos selecionados</p>
              <p className="text-xs text-theme-primary/70 dark:text-theme-primary-foreground/70">Selecione uma ação em massa</p>
            </div>
          </div>
          <div className="flex gap-3">
            <Button 
              variant="outline" 
              className="border-theme-primary/20 text-theme-primary hover:bg-theme-primary/5 dark:border-theme-primary/50 dark:text-theme-primary-foreground dark:hover:bg-theme-primary/20"
              onClick={() => setSelectedProducts([])}
            >
              Cancelar
            </Button>
            <Button 
              className="bg-theme-primary hover:bg-theme-primary/90 text-white"
              onClick={() => setIsBulkCategoryModalOpen(true)}
            >
              <Edit className="w-4 h-4 mr-2" />
              Alterar Categoria
            </Button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-x-auto dark:bg-gray-900 dark:border-gray-800 custom-scrollbar w-full max-w-full">
        <table className="w-full min-w-[1200px]">
          <thead className="bg-gray-50 text-left dark:bg-gray-950">
            <tr>
              <th className="p-4 w-10">
                <input 
                  type="checkbox" 
                  className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer dark:border-gray-700 dark:bg-gray-900"
                  checked={filteredProducts.length > 0 && selectedProducts.length === filteredProducts.length}
                  onChange={toggleSelectAll}
                />
              </th>
              <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 cursor-pointer select-none hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors group" onClick={() => handleSort('name')}>
                <div className="flex items-center gap-2">
                  Produto
                  <span className="text-gray-400 group-hover:text-theme-primary">{sortConfig.key === 'name' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}</span>
                </div>
              </th>
              <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 cursor-pointer select-none hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors group" onClick={() => handleSort('categoryName')}>
                <div className="flex items-center gap-2">
                  Categoria
                  <span className="text-gray-400 group-hover:text-theme-primary">{sortConfig.key === 'categoryName' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}</span>
                </div>
              </th>
              <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 cursor-pointer select-none hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors group" onClick={() => handleSort('brandName')}>
                <div className="flex items-center gap-2">
                  Marca
                  <span className="text-gray-400 group-hover:text-theme-primary">{sortConfig.key === 'brandName' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}</span>
                </div>
              </th>
              <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 cursor-pointer select-none hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors group" onClick={() => handleSort('boxValue')}>
                <div className="flex items-center gap-2">
                  Valor do Box
                  <span className="text-gray-400 group-hover:text-theme-primary">{sortConfig.key === 'boxValue' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}</span>
                </div>
              </th>
              <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 cursor-pointer select-none hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors group" onClick={() => handleSort('boxQuantity')}>
                <div className="flex items-center gap-2">
                  Qtd. Box
                  <span className="text-gray-400 group-hover:text-theme-primary">{sortConfig.key === 'boxQuantity' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}</span>
                </div>
              </th>
              <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 cursor-pointer select-none hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors group" onClick={() => handleSort('supplierPrice')}>
                <div className="flex items-center gap-2">
                  Custo Unit.
                  <span className="text-gray-400 group-hover:text-theme-primary">{sortConfig.key === 'supplierPrice' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}</span>
                </div>
              </th>
              <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 cursor-pointer select-none hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors group" onClick={() => handleSort('price')}>
                <div className="flex items-center gap-2">
                  Preço Base
                  <span className="text-gray-400 group-hover:text-theme-primary">{sortConfig.key === 'price' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}</span>
                </div>
              </th>
              <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 cursor-pointer select-none hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors group" onClick={() => handleSort('promotionalPrice')}>
                <div className="flex items-center gap-2">
                  Preço Promocional
                  <span className="text-gray-400 group-hover:text-theme-primary">{sortConfig.key === 'promotionalPrice' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}</span>
                </div>
              </th>
              <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 cursor-pointer select-none hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors group" onClick={() => handleSort('stock')}>
                <div className="flex items-center gap-2">
                  Estoque
                  <span className="text-gray-400 group-hover:text-theme-primary">{sortConfig.key === 'stock' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}</span>
                </div>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {loading ? (
              <tr>
                <td colSpan="7" className="p-8 text-center text-gray-500 dark:text-gray-400">
                  Carregando produtos...
                </td>
              </tr>
            ) : filteredProducts.length === 0 ? (
              <tr>
                <td colSpan="7" className="p-8 text-center text-gray-500 dark:text-gray-400">
                  Nenhum produto encontrado.
                </td>
              </tr>
            ) : (
              filteredProducts.map((product) => (
              <tr key={product.id} className={`hover:bg-gray-50 dark:hover:bg-gray-900/60 ${selectedProducts.includes(product.id) ? 'bg-theme-primary/5 dark:bg-theme-primary/20' : ''}`}>
                <td className="p-4 w-10">
                  <input 
                    type="checkbox" 
                    className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer dark:border-gray-700 dark:bg-gray-900"
                    checked={selectedProducts.includes(product.id)}
                    onChange={() => toggleSelectProduct(product.id)}
                  />
                </td>
                <td className="p-4">
                  <div 
                    className="flex items-center gap-3 cursor-pointer group"
                    onClick={() => handleEdit(product)}
                  >
                    <div className="w-16 h-16 bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center relative transition-all group-hover:ring-2 group-hover:ring-theme-primary dark:bg-gray-800 shrink-0">
                      {product.imageThumb || product.image ? (
                        <>
                          <img src={resolveImageUrl(product.imageThumb || product.image)} alt="" className="w-full h-full object-contain" loading="lazy" />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                        </>
                      ) : (
                        <Package className="text-gray-400" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-gray-800 group-hover:text-theme-primary-foreground transition-colors dark:text-gray-100">{product.name}</p>
                        {product.isActive ? (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-green-100 text-green-700 border border-green-200 uppercase">
                            Ativo
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-700 border border-red-200 uppercase">
                            Inativo
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">SKU: {product.sku}</p>
                    </div>
                  </div>
                </td>
                <td className="p-4 text-gray-600 dark:text-gray-300">{product.categoryName}</td>
                <td className="p-4 text-gray-600 dark:text-gray-300">{product.brand || '-'}</td>
                <td className="p-4">
                  <span className="font-bold text-gray-800 dark:text-gray-100">R$ {product.boxValue ? product.boxValue.toFixed(2) : '-'}</span>
                </td>
                <td className="p-4 text-gray-600 dark:text-gray-300">{product.boxQuantity || '-'} un</td>
                <td className="p-4">
                  <span className="font-bold text-gray-800 dark:text-gray-100">R$ {product.supplierPrice ? product.supplierPrice.toFixed(2) : '-'}</span>
                </td>
                <td className="p-4">
                  <span className="font-bold text-gray-800 dark:text-gray-100">R$ {product.price.toFixed(2)}</span>
                </td>
                <td className="p-4">
                  {product.promotionalPrice ? (
                    <span className="text-sm text-green-600 font-bold dark:text-green-400">R$ {product.promotionalPrice.toFixed(2)}</span>
                  ) : (
                    <span className="text-sm text-gray-400 dark:text-gray-500">-</span>
                  )}
                </td>
                <td className="p-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-bold ${product.stock > 10 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {product.stock} un
                  </span>
                </td>
              </tr>
            ))
          )}
        </tbody>
        </table>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
          <div className="bg-white dark:bg-gray-900 w-full h-full flex flex-col shadow-2xl">
            {/* Header */}
            <div className="p-6 border-b flex justify-between items-center shrink-0 bg-white dark:bg-gray-900 z-10 dark:border-gray-800">
              <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">{editingProduct ? 'Editar Produto' : 'Novo Produto'}</h2>
              <button onClick={handleCloseModal}><X className="w-6 h-6 text-gray-500 dark:text-gray-400" /></button>
            </div>
            
            <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
                {/* Sidebar */}
                <aside className="w-full md:w-64 border-r bg-gray-50 p-4 overflow-y-auto shrink-0 dark:bg-gray-950 dark:border-gray-800">
                    <p className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest px-4 mb-4">Seções</p>
                    <div className="space-y-2 grid grid-cols-1 sm:grid-cols-3 md:grid-cols-1 gap-2 md:gap-0">
                        <button 
                            type="button"
                            onClick={() => setActiveTab('general')}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-300 group text-sm font-bold text-left ${activeTab === 'general' ? 'bg-theme-primary text-theme-primary-foreground shadow-lg shadow-theme-primary/20 md:translate-x-2' : 'text-gray-600 hover:bg-theme-primary/10 dark:text-gray-300 dark:hover:bg-theme-primary/20'}`}
                        >
                            <LayoutGrid className={`w-5 h-5 shrink-0 ${activeTab === 'general' ? 'text-theme-primary-foreground' : 'text-gray-400 group-hover:text-theme-primary-foreground dark:text-gray-500 dark:group-hover:text-theme-primary-foreground/80'}`} />
                            <span className={`${activeTab === 'general' ? 'text-theme-primary-foreground' : 'group-hover:text-theme-primary-foreground dark:group-hover:text-theme-primary-foreground/80'} transition-colors`}>
                              Informações Gerais
                            </span>
                        </button>
                        <button 
                            type="button"
                            onClick={() => setActiveTab('media')}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-300 group text-sm font-bold text-left ${activeTab === 'media' ? 'bg-theme-primary text-theme-primary-foreground shadow-lg shadow-theme-primary/20 md:translate-x-2' : 'text-gray-600 hover:bg-theme-primary/10 dark:text-gray-300 dark:hover:bg-theme-primary/20'}`}
                        >
                            <Image className={`w-5 h-5 shrink-0 ${activeTab === 'media' ? 'text-theme-primary-foreground' : 'text-gray-400 group-hover:text-theme-primary-foreground dark:text-gray-500 dark:group-hover:text-theme-primary-foreground/80'}`} />
                            <span className={`${activeTab === 'media' ? 'text-theme-primary-foreground' : 'group-hover:text-theme-primary-foreground dark:group-hover:text-theme-primary-foreground/80'} transition-colors`}>
                              Mídia (Fotos/Vídeos)
                            </span>
                        </button>
                        <button 
                            type="button"
                            onClick={() => setActiveTab('shipping')}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-300 group text-sm font-bold text-left ${activeTab === 'shipping' ? 'bg-theme-primary text-theme-primary-foreground shadow-lg shadow-theme-primary/20 md:translate-x-2' : 'text-gray-600 hover:bg-theme-primary/10 dark:text-gray-300 dark:hover:bg-theme-primary/20'}`}
                        >
                            <Truck className={`w-5 h-5 shrink-0 ${activeTab === 'shipping' ? 'text-theme-primary-foreground' : 'text-gray-400 group-hover:text-theme-primary-foreground dark:text-gray-500 dark:group-hover:text-theme-primary-foreground/80'}`} />
                            <span className={`${activeTab === 'shipping' ? 'text-theme-primary-foreground' : 'group-hover:text-theme-primary-foreground dark:group-hover:text-theme-primary-foreground/80'} transition-colors`}>
                              Expedição & Frete
                            </span>
                        </button>
                        <button 
                            type="button"
                            onClick={() => setActiveTab('details')}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-300 group text-sm font-bold text-left ${activeTab === 'details' ? 'bg-theme-primary text-theme-primary-foreground shadow-lg shadow-theme-primary/20 md:translate-x-2' : 'text-gray-600 hover:bg-theme-primary/10 dark:text-gray-300 dark:hover:bg-theme-primary/20'}`}
                        >
                            <FileText className={`w-5 h-5 shrink-0 ${activeTab === 'details' ? 'text-theme-primary-foreground' : 'text-gray-400 group-hover:text-theme-primary-foreground dark:text-gray-500 dark:group-hover:text-theme-primary-foreground/80'}`} />
                            <span className={`${activeTab === 'details' ? 'text-theme-primary-foreground' : 'group-hover:text-theme-primary-foreground dark:group-hover:text-theme-primary-foreground/80'} transition-colors`}>
                              Detalhes & Descrição
                            </span>
                        </button>
                    </div>
                </aside>

                {/* Content */}
                <main className="flex-1 overflow-y-auto bg-white dark:bg-gray-900 relative">
                    <div className="p-8 pb-0 max-w-7xl mx-auto flex justify-start items-center">
                        {/* Active Status Toggle */}
                        <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-100 dark:bg-gray-950 dark:border-gray-800 self-start">
                            <div className="relative inline-flex items-center cursor-pointer">
                              <input 
                                type="checkbox" 
                                id="is_active_toggle"
                                className="sr-only peer"
                                checked={formData.is_active}
                                onChange={(e) => setFormData({...formData, is_active: e.target.checked})}
                              />
                              <label htmlFor="is_active_toggle" className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-theme-primary/50 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500 cursor-pointer dark:bg-gray-800 dark:after:bg-gray-100 dark:after:border-gray-700"></label>
                            </div>
                            <div className="flex flex-col">
                                <span className="text-sm font-bold text-gray-900 dark:text-gray-100">
                                    {formData.is_active ? 'Ativo' : 'Inativo'}
                                </span>
                                <span className="text-[10px] text-gray-500 dark:text-gray-400 leading-tight">
                                    {formData.is_active ? 'Visível na loja.' : 'Oculto na loja.'}
                                </span>
                            </div>
                        </div>
                    </div>
                    <form onSubmit={handleSubmit} className="flex flex-col xl:flex-row p-8 pt-4 pb-24 gap-8 mx-auto max-w-7xl">
                        
                        <div className="flex-1 space-y-8 min-w-0">
                            {/* Tab: General */}
                            <div className={activeTab === 'general' ? 'block space-y-6' : 'hidden'}>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Nome do Produto <span className="text-red-500">*</span></label>
                                        <input type="text" className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100" 
                                            value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="Ex: Boneca de Pano" />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-gray-700 dark:text-gray-300">SKU (Código)</label>
                                    <div className="flex gap-2">
                                        <input type="text" className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none placeholder:text-gray-400 dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100 dark:placeholder:text-gray-500" 
                                            value={formData.sku} onChange={e => setFormData({...formData, sku: e.target.value})} placeholder="Deixe vazio para gerar automaticamente" />
                                        
                                        {confirmSkuGen ? (
                                            <div className="flex gap-2 animate-in fade-in slide-in-from-right-2">
                                                <Button 
                                                    type="button" 
                                                    variant="outline" 
                                                    onClick={() => setConfirmSkuGen(false)} 
                                                    title="Cancelar"
                                                    className="px-3 border-gray-200 hover:border-red-200 hover:bg-red-50 hover:text-red-600 transition-colors"
                                                >
                                                    <X className="w-4 h-4" />
                                                </Button>
                                                <Button 
                                                    type="button" 
                                                    onClick={generateSku} 
                                                    title="Confirmar novo SKU" 
                                                    className="bg-green-50 text-green-600 border border-green-200 hover:bg-green-600 hover:text-white hover:border-green-600 shadow-sm hover:shadow-md transition-all duration-300 group whitespace-nowrap px-4"
                                                >
                                                    <Check className="w-4 h-4 mr-2 group-hover:text-white transition-colors" /> Confirma geração
                                                </Button>
                                            </div>
                                        ) : (
                                            <Button 
                                                type="button" 
                                                variant="outline" 
                                                onClick={handleSkuClick}
                                                title="Gerar SKU aleatório"
                                                className="px-3"
                                            >
                                                <RefreshCw className="w-4 h-4 text-theme-primary" />
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </div>



                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="space-y-2">
                                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Preço (R$) <span className="text-red-500">*</span></label>
                                    <MoneyInput 
                                        className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100" 
                                        value={formData.price}  
                                        onChange={val => setFormData({...formData, price: val})} 
                                        placeholder="R$ 0,00" 
                                    />
                                </div>
                                <div className="space-y-2">
                                      <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Preço Promocional</label>
                                      <MoneyInput
                                          className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                          value={formData.promotional_price}
                                          onChange={val => setFormData({...formData, promotional_price: val})}
                                          placeholder="R$ 0,00"
                                      />
                                  </div>
                                  <div className="space-y-2">
                                      <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Estoque <span className="text-red-500">*</span></label>
                                      <input 
                                          type="number" 
                                          className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100" 
                                          value={formData.stock} 
                                          onChange={e => setFormData({...formData, stock: e.target.value})} 
                                          onFocus={e => e.target.select()}
                                          placeholder="0" 
                                      />
                                  </div>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6 p-4 rounded-xl border border-yellow-200 bg-yellow-50/30 dark:bg-yellow-900/10 dark:border-yellow-800/60">
                                  <div className="space-y-2">
                                      <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Valor do Box</label>
                                      <MoneyInput
                                          className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                          value={formData.box_value}
                                          onChange={val => {
                                              setFormData(prev => {
                                                  const newBoxValue = val;
                                                  const newData = { ...prev, box_value: newBoxValue };
                                                  if (newBoxValue && prev.box_quantity) {
                                                      newData.supplier_price = newBoxValue / prev.box_quantity;
                                                  }
                                                  return newData;
                                              });
                                          }}
                                          placeholder="R$ 0,00"
                                      />
                                  </div>
                                  <div className="space-y-2">
                                      <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Quantidade do Box</label>
                                      <input
                                          type="number"
                                          className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                          value={formData.box_quantity}
                                          onChange={e => {
                                              const qty = parseFloat(e.target.value);
                                              setFormData(prev => {
                                                  const newData = { ...prev, box_quantity: e.target.value };
                                                  if (prev.box_value && qty) {
                                                      newData.supplier_price = prev.box_value / qty;
                                                  }
                                                  return newData;
                                              });
                                          }}
                                          onFocus={e => e.target.select()}
                                          placeholder="0"
                                      />
                                  </div>
                                  <div className="space-y-2">
                                      <label className="text-sm font-bold text-gray-700 dark:text-gray-300 flex items-center gap-2">
                                        Valor Unitário
                                        <span className="text-[10px] bg-yellow-200 text-yellow-800 px-1.5 py-0.5 rounded border border-yellow-300 dark:bg-yellow-800 dark:text-yellow-200 dark:border-yellow-700">Admin</span>
                                      </label>
                                      <MoneyInput
                                          className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                          value={formData.supplier_price}
                                          onChange={val => setFormData({...formData, supplier_price: val})}
                                          placeholder="R$ 0,00"
                                      />
                                  </div>
                              </div>
                            
                            {/* Brand Selection inside General Tab */}
                            <div className="bg-gray-50 dark:bg-gray-950/50 p-5 rounded-2xl border border-gray-100 dark:border-gray-800 flex flex-col mt-6" ref={brandListRef}>
                                <div className="flex justify-between items-center mb-4 shrink-0">
                                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Marca</label>
                                    <div className="flex gap-2">
                                        <Button
                                            type="button"
                                            size="icon"
                                            variant="outline"
                                            onClick={handleStartAddBrand}
                                            title="Adicionar"
                                            disabled={isAddingBrand || isEditingBrand}
                                            className="h-8 w-8 rounded-full border-emerald-200 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300 shadow-sm hover:shadow-md transition-all duration-300"
                                        >
                                            <Plus className="w-4 h-4" />
                                        </Button>
                                        <Button
                                            type="button"
                                            size="icon"
                                            variant="outline"
                                            onClick={handleStartEditBrand}
                                            title="Editar"
                                            disabled={isAddingBrand || isEditingBrand || !formData.brand_id}
                                            className="h-8 w-8 rounded-full border-sky-200 text-sky-600 hover:bg-sky-50 hover:text-sky-700 hover:border-sky-300 shadow-sm hover:shadow-md transition-all duration-300"
                                        >
                                            <Edit className="w-4 h-4" />
                                        </Button>
                                        <Button
                                            type="button"
                                            size="icon"
                                            variant="outline"
                                            onClick={handleDeleteBrand}
                                            title="Excluir"
                                            disabled={isAddingBrand || isEditingBrand || !formData.brand_id}
                                            className="h-8 w-8 rounded-full border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 hover:border-red-300 shadow-sm hover:shadow-md transition-all duration-300"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                </div>
                                
                                {isAddingBrand || isEditingBrand ? (
                                    <div className="flex gap-2 mb-4">
                                        <input
                                            type="text"
                                            className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100 dark:placeholder:text-gray-500"
                                            value={brandNameDraft}
                                            onChange={e => setBrandNameDraft(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                e.preventDefault();
                                                if (isEditingBrand) {
                                                    confirmUpdateBrand();
                                                } else {
                                                    confirmAddBrand();
                                                }
                                                }
                                            }}
                                            placeholder="Ex: Mattel"
                                        />
                                        <Button
                                            type="button"
                                            size="icon"
                                            onClick={isEditingBrand ? confirmUpdateBrand : confirmAddBrand}
                                            title="Salvar"
                                            className="h-8 w-8 rounded-full bg-theme-primary text-white hover:bg-theme-primary/90 shadow-sm hover:shadow-md transition-all duration-300"
                                        >
                                            <Check className="w-4 h-4" />
                                        </Button>
                                        <Button
                                            type="button"
                                            size="icon"
                                            variant="outline"
                                            onClick={cancelBrandForm}
                                            title="Cancelar"
                                            className="h-8 w-8 rounded-full border-gray-200 text-gray-500 hover:bg-gray-50 hover:text-gray-700 hover:border-gray-300 shadow-sm hover:shadow-md transition-all duration-300"
                                        >
                                            <X className="w-4 h-4" />
                                        </Button>
                                    </div>
                                ) : null}

                                <div className="space-y-2 overflow-y-auto max-h-[300px] pr-2 custom-scrollbar">
                                    <div 
                                        className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${!formData.brand_id ? 'border-indigo-200 bg-indigo-50 dark:border-indigo-900 dark:bg-indigo-950/50' : 'border-gray-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/50 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-indigo-900 dark:hover:bg-indigo-950/30'}`}
                                        onClick={() => setFormData({...formData, brand_id: ''})}
                                    >
                                        <span className={`text-sm font-medium ${!formData.brand_id ? 'text-gray-800 dark:text-gray-100' : 'text-gray-600 dark:text-gray-400'}`}>
                                            Sem marca
                                        </span>
                                        {!formData.brand_id && <Check className="w-4 h-4 text-indigo-500" />}
                                    </div>
                                    
                                    {brands.map(brand => (
                                        <div 
                                            key={brand.id}
                                            className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${formData.brand_id === String(brand.id) ? 'border-indigo-200 bg-indigo-50 dark:border-indigo-900 dark:bg-indigo-950/50' : 'border-gray-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/50 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-indigo-900 dark:hover:bg-indigo-950/30'}`}
                                            onClick={() => setFormData({...formData, brand_id: String(brand.id)})}
                                        >
                                            <span className={`text-sm font-medium truncate pr-2 ${formData.brand_id === String(brand.id) ? 'text-gray-800 dark:text-gray-100' : 'text-gray-700 dark:text-gray-300'}`}>
                                                {brand.name}
                                            </span>
                                            {formData.brand_id === String(brand.id) && <Check className="w-4 h-4 shrink-0 text-indigo-500" />}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Tab: Media */}
                        <div className={activeTab === 'media' ? 'block space-y-8' : 'hidden'}>
                            {/* Images Section */}
                            <div className="space-y-4">
                                <div className="flex justify-between items-center">
                                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Imagens do Produto</label>
                                    <Button type="button" size="sm" variant="outline" onClick={addImage}>
                                        <Plus className="w-4 h-4 mr-2" /> Adicionar Imagem
                                    </Button>
                                </div>
                                
                                {formData.images.length === 0 && (
                                <p className="text-sm text-gray-500 dark:text-gray-400 italic bg-gray-50 dark:bg-gray-950 p-4 rounded-lg text-center border border-dashed dark:border-gray-800">Nenhuma imagem adicionada.</p>
                                )}

                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                                {formData.images.map((img, index) => (
                                  <div key={index} className="flex flex-col rounded-xl border bg-white dark:bg-gray-900 dark:border-gray-800 shadow-sm overflow-hidden transition hover:shadow-lg">
                                    <div className="flex items-center justify-between px-3 py-2 border-b bg-gradient-to-r from-theme-primary/5 to-white dark:from-theme-primary/20 dark:to-gray-900 dark:border-gray-800">
                                      <div className="flex items-center gap-2">
                                        <div className="h-6 w-6 rounded-full bg-theme-primary/10 text-theme-primary text-[11px] font-bold grid place-items-center dark:bg-theme-primary/20 dark:text-theme-primary">
                                          {index + 1}
                                        </div>
                                        <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">Imagem</span>
                                        {index === 0 && (
                                          <span className="ml-1 inline-flex items-center rounded-full bg-theme-primary/90 px-2 py-0.5 text-[10px] font-bold text-white">
                                            Principal
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                    <div
                                      className={`relative aspect-square w-full bg-gray-50 dark:bg-gray-950 border-b p-2 dark:border-gray-800 ${uploadingImage ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
                                      role="button"
                                      tabIndex={0}
                                      onClick={() => {
                                        if (uploadingImage) return;
                                        const input = document.getElementById(`upload-main-${index}`);
                                        if (input) input.click();
                                      }}
                                      onKeyDown={(e) => {
                                        if (uploadingImage) return;
                                        if (e.key === 'Enter' || e.key === ' ') {
                                          e.preventDefault();
                                          const input = document.getElementById(`upload-main-${index}`);
                                          if (input) input.click();
                                        }
                                      }}
                                      title="Clique para enviar a imagem principal"
                                    >
                                      {img.url ? (
                                        <img src={resolveImageUrl(img.url)} alt={img.alt || ''} className="w-full h-full object-contain" loading="lazy" />
                                      ) : (
                                        <div className="w-full h-full rounded-lg border border-dashed border-gray-200 dark:border-gray-800 grid place-items-center text-gray-300 dark:text-gray-600">
                                          <Package className="w-8 h-8" />
                                        </div>
                                      )}
                                      <input
                                        id={`upload-main-${index}`}
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(e) => handleProductImageUpload(e, index, 'main')}
                                      />
                                    </div>
                                    <div
                                      className={`flex items-center gap-3 px-3 py-2 border-b bg-gray-50/50 dark:bg-gray-950 dark:border-gray-800 ${uploadingImage ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
                                      role="button"
                                      tabIndex={0}
                                      onClick={() => {
                                        if (uploadingImage) return;
                                        const input = document.getElementById(`upload-thumb-${index}`);
                                        if (input) input.click();
                                      }}
                                      onKeyDown={(e) => {
                                        if (uploadingImage) return;
                                        if (e.key === 'Enter' || e.key === ' ') {
                                          e.preventDefault();
                                          const input = document.getElementById(`upload-thumb-${index}`);
                                          if (input) input.click();
                                        }
                                      }}
                                      title="Clique para enviar a miniatura"
                                    >
                                      <div className="h-12 w-12 rounded-lg border bg-white dark:bg-gray-900 dark:border-gray-800 grid place-items-center overflow-hidden">
                                        {img.thumb ? (
                                          <img src={resolveImageUrl(img.thumb)} alt="" className="w-full h-full object-contain" loading="lazy" />
                                        ) : (
                                          <Image className="w-4 h-4 text-gray-300 dark:text-gray-600" />
                                        )}
                                      </div>
                                      <div className="flex-1">
                                        <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">Miniatura</p>
                                        <p className="text-[11px] text-gray-400 dark:text-gray-500 truncate">
                                          {img.thumb ? 'Gerada' : 'Não enviada'}
                                        </p>
                                      </div>
                                      <input
                                        id={`upload-thumb-${index}`}
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(e) => handleProductImageUpload(e, index, 'thumb')}
                                      />
                                    </div>
                                    <div className="p-3 flex flex-col gap-3 bg-white dark:bg-gray-900">
                                      <div className="space-y-1">
                                        <label className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">Texto alternativo</label>
                                        <input
                                          type="text"
                                          placeholder="Ex: Boneca de pano rosa"
                                          className="w-full border rounded-lg p-2 text-xs bg-gray-50 dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100 dark:placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-theme-primary"
                                          value={img.alt}
                                          onChange={(e) => updateImageField(index, 'alt', e.target.value)}
                                        />
                                      </div>
                                      <p className="text-[11px] text-gray-400 dark:text-gray-500">
                                        Clique na imagem acima para enviar a principal e na área da miniatura para enviar a thumbnail.
                                      </p>
                                      <details className="group rounded-lg border bg-gray-50 dark:bg-gray-950 dark:border-gray-800">
                                        <summary className="cursor-pointer list-none select-none px-3 py-2 text-[11px] font-semibold text-gray-600 dark:text-gray-300 flex items-center justify-between">
                                          <span>URLs da imagem</span>
                                          <span className="text-[10px] text-gray-400 dark:text-gray-500 group-open:hidden">Mostrar</span>
                                          <span className="text-[10px] text-gray-400 dark:text-gray-500 hidden group-open:inline">Ocultar</span>
                                        </summary>
                                        <div className="px-3 pb-3 pt-1 space-y-2">
                                          <div className="space-y-1">
                                            <label className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">URL da imagem</label>
                                            <input
                                              type="text"
                                              placeholder="Cole a URL principal..."
                                              className="w-full border rounded-lg p-2 text-xs bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100 dark:placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-theme-primary"
                                              value={img.url}
                                              onChange={(e) => updateImageField(index, 'url', e.target.value)}
                                            />
                                          </div>
                                          <div className="space-y-1">
                                            <label className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">URL da miniatura</label>
                                            <input
                                              type="text"
                                              placeholder="Cole a URL da miniatura..."
                                              className="w-full border rounded-lg p-2 text-xs bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100 dark:placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-theme-primary"
                                              value={img.thumb}
                                              onChange={(e) => updateImageField(index, 'thumb', e.target.value)}
                                            />
                                          </div>
                                        </div>
                                      </details>
                                      <div className="pt-1">
                                        <button
                                          type="button"
                                          onClick={() => setConfirmDeleteImageIndex(index)}
                                          className="w-full inline-flex items-center justify-center gap-2 h-9 rounded-lg bg-red-600 text-white text-xs font-semibold shadow-sm transition transform-gpu hover:scale-105 hover:bg-red-700 hover:shadow-[0_0_16px_rgba(239,68,68,0.6)]"
                                        >
                                          <X className="w-3.5 h-3.5" />
                                          Excluir
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                                </div>
                            </div>

                            <div className="border-t pt-8"></div>

                            {/* Videos Section */}
                            <div className="space-y-4">
                                <div className="flex justify-between items-center">
                                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Vídeos do Produto (URL)</label>
                                    <Button type="button" size="sm" variant="outline" onClick={addVideo}>
                                        <Plus className="w-4 h-4 mr-2" /> Adicionar Vídeo
                                    </Button>
                                </div>
                                
                                {formData.videos.length === 0 && (
                                <p className="text-sm text-gray-500 dark:text-gray-400 italic bg-gray-50 dark:bg-gray-950 p-4 rounded-lg text-center border border-dashed dark:border-gray-800">Nenhum vídeo adicionado.</p>
                                )}

                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                                {formData.videos.map((video, index) => (
                                    <div key={index} className="flex flex-col border rounded-lg overflow-hidden relative group bg-gray-50 dark:bg-gray-950 dark:border-gray-800 shadow-sm">
                                    <div className="aspect-square w-full bg-slate-900 flex items-center justify-center border-b p-1 relative">
                                        {video ? (
                                        <div 
                                            className="relative w-full h-full flex items-center justify-center group/video cursor-pointer"
                                            onClick={() => setPreviewVideoUrl(video)}
                                        >
                                            <PlayCircle className="text-white w-10 h-10 opacity-70 group-hover/video:opacity-100 transition-opacity z-10" />
                                            <div className="absolute inset-0 bg-black/30"></div>
                                            {/* Hint */}
                                            {video.includes('youtube.com') || video.includes('youtu.be') ? (
                                            <span className="absolute bottom-2 right-2 text-[10px] text-white bg-red-600 px-1.5 py-0.5 rounded font-bold">YOUTUBE</span>
                                            ) : (
                                            <span className="absolute bottom-2 right-2 text-[10px] text-white bg-blue-600 px-1.5 py-0.5 rounded font-bold">VIDEO</span>
                                            )}
                                        </div>
                                        ) : (
                                        <PlayCircle className="text-gray-600 w-8 h-8" />
                                        )}
                                    </div>
                                    <div className="p-2 flex gap-1 items-center bg-white dark:bg-gray-900">
                                        <input
                                        type="text"
                                        placeholder="Link..."
                                        className="flex-1 border rounded p-1.5 text-xs bg-gray-50 dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100 dark:placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-theme-primary"
                                        value={video}
                                        onChange={(e) => updateVideo(index, e.target.value)}
                                        />
                                        <button 
                                        type="button" 
                                        onClick={() => setConfirmDeleteVideoIndex(index)}
                                        className="p-1.5 bg-red-100 text-red-600 rounded hover:bg-red-200 transition-colors dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50"
                                        >
                                        <X className="w-3 h-3" />
                                        </button>
                                    </div>
                                    </div>
                                ))}
                                </div>
                            </div>
                        </div>

                        {/* Tab: Shipping */}
                        <div className={activeTab === 'shipping' ? 'block space-y-8' : 'hidden'}>
                            <div className="grid grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Peso (kg)</label>
                                    <div className="relative">
                                        <WeightInput 
                                            className="w-full border rounded-lg p-2.5 pr-8 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100" 
                                            value={formData.weight} 
                                            onChange={val => setFormData({...formData, weight: val})} 
                                            placeholder="0,000" 
                                        />
                                        <span className="absolute right-3 top-2.5 text-gray-400 text-sm">kg</span>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <div className="flex justify-between items-center">
                                         <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Tipo de Produto</label>
                                         {!isAddingProductType ? (
                                             <div className="flex gap-2">
                                            <Button 
                                                type="button" 
                                                size="sm" 
                                                variant="ghost" 
                                                onClick={handleDeleteProductType} 
                                                className="h-7 w-7 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                                                title="Excluir selecionado"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </Button>
                                            <Button type="button" size="sm" variant="outline" onClick={() => setIsAddingProductType(true)} className="h-7 text-xs">
                                                <Plus className="w-3 h-3 mr-1" /> Novo
                                            </Button>
                                             </div>
                                         ) : (
                                            <div className="flex gap-2">
                                                <Button type="button" size="sm" variant="ghost" onClick={() => setIsAddingProductType(false)} className="h-7 text-xs text-red-500 hover:text-red-700 hover:bg-red-50">
                                                    Cancelar
                                                </Button>
                                                <Button type="button" size="sm" onClick={confirmAddProductType} className="h-7 text-xs bg-theme-primary hover:bg-theme-primary/90 text-white">
                                                    Salvar
                                                </Button>
                                            </div>
                                        )}
                                    </div>

                                    {isAddingProductType ? (
                                        <input 
                                            type="text" 
                                            className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none animate-in fade-in zoom-in-95 duration-200 dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                            placeholder="Nome do novo tipo..."
                                            value={newProductTypeName}
                                            onChange={(e) => setNewProductTypeName(e.target.value)}
                                            autoFocus
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    confirmAddProductType();
                                                }
                                            }}
                                        />
                                    ) : (
                                        <select 
                                            className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                            value={formData.product_type} 
                                            onChange={e => setFormData({...formData, product_type: e.target.value})}
                                        >
                                            {productTypes.map(type => (
                                                <option key={type.id} value={type.id}>{type.label}</option>
                                            ))}
                                        </select>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Dimensões (cm)</label>
                                <div className="grid grid-cols-3 gap-4">
                                    <div className="space-y-1">
                                        <label className="text-xs text-gray-500 dark:text-gray-400">Altura</label>
                                        <div className="relative">
                                            <DimensionInput 
                                                className="w-full border rounded-lg p-2.5 pr-8 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100" 
                                                value={formData.height} 
                                                onChange={val => setFormData({...formData, height: val})} 
                                                placeholder="0,0" 
                                            />
                                            <span className="absolute right-3 top-2.5 text-gray-400 text-sm">cm</span>
                                        </div>
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-xs text-gray-500 dark:text-gray-400">Largura</label>
                                        <div className="relative">
                                            <DimensionInput 
                                                className="w-full border rounded-lg p-2.5 pr-8 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100" 
                                                value={formData.width} 
                                                onChange={val => setFormData({...formData, width: val})} 
                                                placeholder="0,0" 
                                            />
                                            <span className="absolute right-3 top-2.5 text-gray-400 text-sm">cm</span>
                                        </div>
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-xs text-gray-500 dark:text-gray-400">Profundidade</label>
                                        <div className="relative">
                                            <DimensionInput 
                                                className="w-full border rounded-lg p-2.5 pr-8 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100" 
                                                value={formData.depth} 
                                                onChange={val => setFormData({...formData, depth: val})} 
                                                placeholder="0,0" 
                                            />
                                            <span className="absolute right-3 top-2.5 text-gray-400 text-sm">cm</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Origem</label>
                                    {!isAddingOrigin ? (
                                        <div className="flex gap-2">
                                            <Button 
                                                type="button" 
                                                size="sm" 
                                                variant="ghost" 
                                                onClick={handleDeleteOrigin} 
                                                className="h-7 w-7 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                                                title="Excluir selecionado"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </Button>
                                            <Button type="button" size="sm" variant="outline" onClick={() => setIsAddingOrigin(true)} className="h-7 text-xs">
                                                <Plus className="w-3 h-3 mr-1" /> Nova
                                            </Button>
                                        </div>
                                    ) : (
                                        <div className="flex gap-2">
                                            <Button type="button" size="sm" variant="ghost" onClick={() => setIsAddingOrigin(false)} className="h-7 text-xs text-red-500 hover:text-red-700 hover:bg-red-50">
                                                Cancelar
                                            </Button>
                                            <Button type="button" size="sm" onClick={confirmAddOrigin} className="h-7 text-xs bg-theme-primary hover:bg-theme-primary/90 text-white">
                                                Salvar
                                            </Button>
                                        </div>
                                    )}
                                </div>

                                    {isAddingOrigin ? (
                                    <input 
                                        type="text" 
                                            className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none animate-in fade-in zoom-in-95 duration-200 dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                        placeholder="Nome da nova origem..."
                                        value={newOriginName}
                                        onChange={(e) => setNewOriginName(e.target.value)}
                                        autoFocus
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                                confirmAddOrigin();
                                            }
                                        }}
                                    />
                                ) : (
                                    <select 
                                            className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                        value={formData.origin} 
                                        onChange={e => setFormData({...formData, origin: e.target.value})}
                                    >
                                        <option value="">Selecione...</option>
                                        {origins.map(origin => (
                                            <option key={origin.id} value={origin.id}>{origin.label}</option>
                                        ))}
                                    </select>
                                )}
                            </div>

                            <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Categoria de Frete</label>
                                    {!isAddingCategory ? (
                                        <div className="flex gap-2">
                                            <Button 
                                                type="button" 
                                                size="sm" 
                                                variant="ghost" 
                                                onClick={handleDeleteShippingCategory} 
                                                className="h-7 w-7 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                                                title="Excluir selecionado"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </Button>
                                            <Button type="button" size="sm" variant="outline" onClick={() => setIsAddingCategory(true)} className="h-7 text-xs">
                                                <Plus className="w-3 h-3 mr-1" /> Nova
                                            </Button>
                                        </div>
                                    ) : (
                                        <div className="flex gap-2">
                                            <Button type="button" size="sm" variant="ghost" onClick={() => setIsAddingCategory(false)} className="h-7 text-xs text-red-500 hover:text-red-700 hover:bg-red-50">
                                                Cancelar
                                            </Button>
                                            <Button type="button" size="sm" onClick={confirmAddCategory} className="h-7 text-xs bg-theme-primary hover:bg-theme-primary/90 text-white">
                                                Salvar
                                            </Button>
                                        </div>
                                    )}
                                </div>
                                
                                {isAddingCategory ? (
                                    <input 
                                        type="text" 
                                        className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none animate-in fade-in zoom-in-95 duration-200 dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                        placeholder="Nome da nova categoria..."
                                        value={newCategoryName}
                                        onChange={(e) => setNewCategoryName(e.target.value)}
                                        autoFocus
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                                confirmAddCategory();
                                            }
                                        }}
                                    />
                                ) : (
                                    <select 
                                        className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                        value={formData.shipping_category} 
                                        onChange={e => setFormData({...formData, shipping_category: e.target.value})}
                                    >
                                        {shippingCategories.map(cat => (
                                            <option key={cat.id} value={cat.id}>{cat.label}</option>
                                        ))}
                                    </select>
                                )}
                            </div>

                            <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Classe Fiscal</label>
                                    {!isAddingFiscalClass ? (
                                        <div className="flex gap-2">
                                            <Button 
                                                type="button" 
                                                size="sm" 
                                                variant="ghost" 
                                                onClick={handleDeleteFiscalClass} 
                                                className="h-7 w-7 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                                                title="Excluir selecionado"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </Button>
                                            <Button type="button" size="sm" variant="outline" onClick={() => setIsAddingFiscalClass(true)} className="h-7 text-xs">
                                                <Plus className="w-3 h-3 mr-1" /> Nova
                                            </Button>
                                        </div>
                                    ) : (
                                        <div className="flex gap-2">
                                            <Button type="button" size="sm" variant="ghost" onClick={() => setIsAddingFiscalClass(false)} className="h-7 text-xs text-red-500 hover:text-red-700 hover:bg-red-50">
                                                Cancelar
                                            </Button>
                                            <Button type="button" size="sm" onClick={confirmAddFiscalClass} className="h-7 text-xs bg-theme-primary hover:bg-theme-primary/90 text-white">
                                                Salvar
                                            </Button>
                                        </div>
                                    )}
                                </div>
                                
                                {isAddingFiscalClass ? (
                                    <input 
                                        type="text" 
                                        className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none animate-in fade-in zoom-in-95 duration-200 dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                        placeholder="Nome da nova classe fiscal..."
                                        value={newFiscalClassName}
                                        onChange={(e) => setNewFiscalClassName(e.target.value)}
                                        autoFocus
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                                confirmAddFiscalClass();
                                            }
                                        }}
                                    />
                                ) : (
                                    <select 
                                        className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                        value={formData.fiscal_class} 
                                        onChange={e => setFormData({...formData, fiscal_class: e.target.value})}
                                    >
                                        {fiscalClasses.map(fc => (
                                            <option key={fc.id} value={fc.id}>{fc.label}</option>
                                        ))}
                                    </select>
                                )}
                            </div>
                        </div>

                        {/* Tab: Details */}
                        <div className={activeTab === 'details' ? 'block space-y-8' : 'hidden'}>
                             {/* Specs */}
                             <div className="space-y-4">
                                <div className="flex justify-between items-center">
                                  <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Especificações Técnicas</label>
                                  <Button type="button" size="sm" variant="outline" onClick={addSpec}>
                                    <Plus className="w-4 h-4 mr-2" /> Adicionar
                                  </Button>
                                </div>
                                <div className="space-y-2 bg-gray-50 p-4 rounded-xl border dark:bg-gray-950 dark:border-gray-800">
                                    {formData.specs && formData.specs.map((spec, index) => (
                                        <div key={index} className="flex gap-2">
                                            <input type="text" placeholder="Nome (ex: Peso)" className="flex-1 border rounded-lg p-2 text-sm focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100" 
                                                value={spec.label} onChange={(e) => updateSpec(index, 'label', e.target.value)} />
                                            <input type="text" placeholder="Valor (ex: 0,5 kg)" className="flex-1 border rounded-lg p-2 text-sm focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100" 
                                                value={spec.value} onChange={(e) => updateSpec(index, 'value', e.target.value)} />
                                            <button type="button" onClick={() => removeSpec(index)} className="p-2 bg-red-100 text-red-600 rounded hover:bg-red-200 transition-colors dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50">
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    ))}
                                    {(!formData.specs || formData.specs.length === 0) && <p className="text-sm text-gray-400 dark:text-gray-500 italic text-center">Nenhuma especificação.</p>}
                                </div>
                             </div>

                             {/* Description */}
                             <div className="space-y-2">
                               <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Descrição Detalhada</label>
                               <div className="w-full border rounded-lg p-3 h-48 focus-within:ring-2 focus-within:ring-theme-primary bg-white dark:bg-gray-950 dark:border-gray-800 flex flex-col overflow-hidden relative" onClick={() => document.getElementById('product-desc-input').focus()}>
                                   <strong className="text-gray-900 dark:text-gray-100 select-none block mb-1">
                                        {formData.name || 'Nome do Produto'}
                                    </strong>
                                    <textarea
                                        id="product-desc-input"
                                        className="w-full flex-1 outline-none resize-none text-gray-600 dark:text-gray-300 bg-transparent p-0"
                                        value={
                                            formData.description 
                                            ? (formData.description.toLowerCase().startsWith((formData.name || '').toLowerCase()) 
                                                ? formData.description.substring((formData.name || '').length).trim() 
                                                : formData.description) 
                                            : ''
                                        }
                                        onChange={e => {
                                            const namePrefix = formData.name ? formData.name.trim() : '';
                                            const separator = e.target.value ? ' ' : '';
                                            setFormData({...formData, description: namePrefix + separator + e.target.value});
                                        }}
                                        placeholder="Descreva o produto com detalhes..."
                                    />
                                 </div>
                             </div>
                        </div>

                        </div>

                        {/* Right Sidebar for Categories */}
                        <div className={`w-full xl:w-80 shrink-0 flex-col gap-6 max-h-[calc(100vh-12rem)] sticky top-4 ${activeTab === 'general' ? 'flex' : 'hidden'}`}>
                            {/* Sidebar Category List */}
                            <div className="bg-gray-50 dark:bg-gray-950/50 p-5 rounded-2xl border border-gray-100 dark:border-gray-800 flex flex-col flex-1 min-h-[250px]" ref={categoryListRef}>
                                <div className="flex justify-between items-center mb-4 shrink-0">
                                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Categoria <span className="text-red-500">*</span></label>
                                </div>
                                
                                <div className="space-y-2 overflow-y-auto pr-2 custom-scrollbar flex-1">
                                    <div 
                                        className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${!formData.category_id ? 'border-indigo-200 bg-indigo-50 dark:border-indigo-900 dark:bg-indigo-950/50' : 'border-gray-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/50 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-indigo-900 dark:hover:bg-indigo-950/30'}`}
                                        onClick={() => setFormData({...formData, category_id: ''})}
                                    >
                                        <span className={`text-sm font-medium ${!formData.category_id ? 'text-gray-800 dark:text-gray-100' : 'text-gray-600 dark:text-gray-400'}`}>
                                            Sem categoria
                                        </span>
                                        {!formData.category_id && <Check className="w-4 h-4 text-indigo-500" />}
                                    </div>
                                    
                                    {visibleCategories.map(category => (
                                        <div 
                                            key={category.id}
                                            className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${formData.category_id === String(category.id) ? 'border-indigo-200 bg-indigo-50 dark:border-indigo-900 dark:bg-indigo-950/50' : 'border-gray-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/50 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-indigo-900 dark:hover:bg-indigo-950/30'}`}
                                            onClick={() => setFormData({...formData, category_id: String(category.id)})}
                                        >
                                            <span className={`text-sm font-medium ${formData.category_id === String(category.id) ? 'text-gray-800 dark:text-gray-100' : 'text-gray-700 dark:text-gray-300'}`}>
                                                {category.name}
                                            </span>
                                            {formData.category_id === String(category.id) && <Check className="w-4 h-4 text-indigo-500" />}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Floating Action Bar */}
                        <div className="fixed bottom-0 right-0 w-full md:w-[calc(100%-16rem)] bg-white dark:bg-gray-900 border-t p-4 flex justify-between gap-3 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)] z-20 dark:border-gray-800">
                            <div>
                                {editingProduct && (
                                    <Button 
                                        type="button" 
                                        onClick={() => setConfirmDeleteProduct(true)}
                                        className="bg-red-50 text-red-600 border border-red-200 hover:bg-red-600 hover:text-white hover:border-red-600 shadow-sm hover:shadow-md transition-all duration-300 group"
                                    >
                                        <Trash2 className="w-4 h-4 mr-2 group-hover:text-white transition-colors" /> Excluir Produto
                                    </Button>
                                )}
                            </div>
                            <div className="flex gap-3">
                                {editingProduct && (
                                    <Button 
                                        type="button" 
                                        onClick={handleDuplicateProduct}
                                        className="bg-theme-primary text-theme-primary-foreground border border-theme-primary hover:bg-theme-primary/90 hover:text-theme-primary-foreground hover:border-theme-primary shadow-sm hover:shadow-md transition-all duration-300 group"
                                    >
                                        <Copy className="w-4 h-4 mr-2 group-hover:text-theme-primary-foreground transition-colors" /> Duplicar Produto
                                    </Button>
                                )}
                                <Button type="button" variant="outline" onClick={handleCloseModal}>Cancelar</Button>
                                <Button type="submit" disabled={uploadingImage} className={`bg-theme-primary hover:bg-theme-primary/90 text-white min-w-[150px] ${uploadingImage ? 'opacity-50 cursor-not-allowed' : ''}`}>
                                    {uploadingImage ? 'Enviando...' : (editingProduct ? 'Salvar Alterações' : 'Criar Produto')}
                                </Button>
                            </div>
                        </div>
                    </form>
                </main>
            </div>
          </div>
        </div>
      )}
      {/* Video Preview Modal */}
      {previewVideoUrl && (
        <div className="fixed inset-0 bg-black/90 z-[60] flex items-center justify-center p-4 md:p-12">
          <button 
            onClick={() => setPreviewVideoUrl(null)}
            className="absolute top-4 right-4 text-white hover:text-red-500 transition-colors z-[70]"
          >
            <X className="w-8 h-8" />
          </button>
          
          <div className="w-full max-w-5xl aspect-video bg-black rounded-lg overflow-hidden shadow-2xl relative">
            {getYouTubeId(previewVideoUrl) ? (
              <iframe
                className="w-full h-full bg-black dark:bg-gray-900"
                src={`https://www.youtube-nocookie.com/embed/${getYouTubeId(previewVideoUrl)}?autoplay=1`}
                title="YouTube video player"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            ) : (
              <video 
                className="w-full h-full" 
                controls 
                autoPlay
                src={previewVideoUrl}
              >
                Seu navegador não suporta a exibição de vídeos.
              </video>
            )}
          </div>
        </div>
      )}
      {isPrintPreviewOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-0 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 w-full h-full rounded-none shadow-2xl p-6 flex flex-col animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-black text-gray-900 dark:text-gray-100">Prévia de impressão</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Use Ctrl + scroll para zoom e arraste para mover quando estiver ampliado.
                </p>
              </div>
              <button
                type="button"
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                onClick={() => setIsPrintPreviewOpen(false)}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="border border-gray-100 dark:border-gray-800 rounded-2xl overflow-hidden bg-white dark:bg-gray-900 flex-1 min-h-0 mt-4">
              <iframe title="Prévia de impressão de produtos" srcDoc={printPreviewHtml} className="w-full h-full bg-white dark:bg-gray-900" />
            </div>

            <div className="flex gap-3 justify-end mt-4">
              <Button variant="outline" onClick={() => setIsPrintPreviewOpen(false)}>
                Cancelar
              </Button>
              <Button className="bg-blue-600 hover:bg-blue-700 text-white" onClick={handleConfirmProductsPrint}>
                Imprimir
              </Button>
            </div>
          </div>
        </div>
      )}
      {confirmDeleteProduct && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-6 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-4 text-red-600">
              <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                <Trash2 size={24} />
              </div>
              <div>
                <h3 className="text-xl font-black dark:text-gray-100">Excluir produto?</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Esta ação não poderá ser desfeita.</p>
              </div>
            </div>

            <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-2xl flex gap-3 border border-red-100 dark:border-red-800">
              <AlertTriangle className="text-red-600 shrink-0" size={20} />
              <p className="text-xs text-red-700 dark:text-red-200 leading-relaxed">
                Você está prestes a excluir o produto {editingProduct?.name ? `"${editingProduct.name}"` : 'selecionado'}.
              </p>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setConfirmDeleteProduct(false)}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                onClick={handleConfirmDeleteProduct}
              >
                Confirmar Exclusão
              </Button>
            </div>
          </div>
        </div>
      )}
      {confirmDeleteBrand && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-6 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-4 text-red-600">
              <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                <Trash2 size={24} />
              </div>
              <div>
                <h3 className="text-xl font-black dark:text-gray-100">Excluir marca?</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Esta ação não poderá ser desfeita.</p>
              </div>
            </div>

            <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-2xl flex gap-3 border border-red-100 dark:border-red-800">
              <AlertTriangle className="text-red-600 shrink-0" size={20} />
              <p className="text-xs text-red-700 dark:text-red-200 leading-relaxed">
                Você está prestes a excluir a marca {confirmDeleteBrand.name ? `"${confirmDeleteBrand.name}"` : 'selecionada'}.
              </p>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setConfirmDeleteBrand(null)}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                onClick={handleConfirmDeleteBrand}
              >
                Confirmar Exclusão
              </Button>
            </div>
          </div>
        </div>
      )}
      {confirmDeleteMeta && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-6 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-4 text-red-600">
              <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                <Trash2 size={24} />
              </div>
              <div>
                <h3 className="text-xl font-black dark:text-gray-100">{confirmMetaTitle}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Confirme a exclusão.</p>
              </div>
            </div>

            <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-2xl flex gap-3 border border-red-100 dark:border-red-800">
              <AlertTriangle className="text-red-600 shrink-0" size={20} />
              <p className="text-xs text-red-700 dark:text-red-200 leading-relaxed">
                {confirmMetaDescription}
              </p>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setConfirmDeleteMeta(null)}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                onClick={handleConfirmDeleteMeta}
              >
                Confirmar Exclusão
              </Button>
            </div>
          </div>
        </div>
      )}
      {confirmDeleteImageIndex !== null && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-6 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-4 text-red-600">
              <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                <Trash2 size={24} />
              </div>
              <div>
                <h3 className="text-xl font-black dark:text-gray-100">Excluir imagem?</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Confirme a exclusão da imagem.</p>
              </div>
            </div>

            <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-2xl flex gap-3 border border-red-100 dark:border-red-800">
              <AlertTriangle className="text-red-600 shrink-0" size={20} />
              <p className="text-xs text-red-700 dark:text-red-200 leading-relaxed">
                Você está prestes a excluir a imagem {confirmDeleteImageIndex + 1}.
              </p>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setConfirmDeleteImageIndex(null)}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                onClick={() => {
                  removeImage(confirmDeleteImageIndex);
                  setConfirmDeleteImageIndex(null);
                }}
              >
                Confirmar Exclusão
              </Button>
            </div>
          </div>
        </div>
      )}
      {confirmDeleteVideoIndex !== null && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-6 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-4 text-red-600">
              <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                <Trash2 size={24} />
              </div>
              <div>
                <h3 className="text-xl font-black dark:text-gray-100">Excluir vídeo?</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Confirme a exclusão do vídeo.</p>
              </div>
            </div>

            <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-2xl flex gap-3 border border-red-100 dark:border-red-800">
              <AlertTriangle className="text-red-600 shrink-0" size={20} />
              <p className="text-xs text-red-700 dark:text-red-200 leading-relaxed">
                Você está prestes a excluir o vídeo {confirmDeleteVideoIndex + 1}.
              </p>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setConfirmDeleteVideoIndex(null)}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                onClick={() => {
                  removeVideo(confirmDeleteVideoIndex);
                  setConfirmDeleteVideoIndex(null);
                }}
              >
                Confirmar Exclusão
              </Button>
            </div>
          </div>
        </div>
      )}
      {/* Close Confirmation Modal */}
      {showCloseConfirmation && (
        <div className="fixed inset-0 bg-black/50 z-[70] flex items-center justify-center animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 p-6 rounded-xl shadow-2xl max-w-sm w-full mx-4 transform transition-all scale-100">
             <div className="flex items-center gap-3 mb-4 text-amber-600">
                <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-full">
                   <AlertTriangle className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">Alterações não salvas</h3>
             </div>
             
             <p className="text-gray-600 dark:text-gray-300 mb-6 leading-relaxed">
               Você tem alterações pendentes neste produto. O que deseja fazer?
             </p>
             
             <div className="flex flex-col gap-3">
                <Button 
                    onClick={() => {
                        setShowCloseConfirmation(false);
                        handleSubmit({ preventDefault: () => {} });
                    }} 
                    className="bg-theme-primary hover:bg-theme-primary/90 w-full justify-center text-base py-5"
                >
                    Salvar Alterações
                </Button>
                
                <Button 
                    variant="outline" 
                    onClick={() => {
                        setShowCloseConfirmation(false);
                        setIsModalOpen(false);
                        setEditingProduct(null);
                    }}
                    className="text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300 w-full justify-center text-base py-5 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-900/30"
                >
                    Descartar e Sair
                </Button>
                
                 <Button 
                    variant="ghost" 
                    onClick={() => setShowCloseConfirmation(false)}
                    className="text-gray-500 hover:text-gray-700 w-full justify-center dark:text-gray-400 dark:hover:text-gray-200"
                >
                    Continuar Editando
                </Button>
             </div>
          </div>
        </div>
      )}
      {/* Bulk Category Modal */}
      {isBulkCategoryModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-6 animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100">Alterar Categoria em Massa</h3>
              <Button variant="ghost" size="sm" onClick={() => setIsBulkCategoryModalOpen(false)}>
                <X size={20} />
              </Button>
            </div>
            
            <div className="bg-theme-primary/10 dark:bg-theme-primary/20 p-4 rounded-xl border border-theme-primary/20 dark:border-theme-primary/30">
              <p className="text-sm text-theme-primary dark:text-theme-primary/90 mb-2">
                Você está alterando a categoria de <strong>{selectedProducts.length}</strong> produtos.
              </p>
              <div className="flex items-center gap-2 text-xs text-theme-primary/80 dark:text-theme-primary/70">
                <AlertTriangle size={14} />
                <span>Esta ação atualizará todos os produtos selecionados.</span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Nova Categoria</label>
              <select
                className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                value={bulkCategoryId}
                onChange={(e) => setBulkCategoryId(e.target.value)}
              >
                <option value="">Selecione a categoria...</option>
                {visibleCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setIsBulkCategoryModalOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1 bg-theme-primary hover:bg-theme-primary/90 text-white"
                onClick={handleBulkCategoryUpdate}
                disabled={!bulkCategoryId}
              >
                Confirmar Alteração
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProducts;
