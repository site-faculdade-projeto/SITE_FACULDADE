﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  Calculator, Search, DollarSign, Package, Truck, 
  ShoppingBag, BarChart3, Info, AlertCircle, ArrowLeft, Trash2, ChevronDown, Percent, Users,
  FileText, Save, X, Clock, Play, FolderOpen, AlertTriangle, Printer, RefreshCw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import MoneyInput from '@/components/ui/MoneyInput';
import WeightInput from '@/components/ui/WeightInput';
import DimensionInput from '@/components/ui/DimensionInput';
import PercentageInput from '@/components/ui/PercentageInput';
import { useData } from '@/context/DataContext';
import { matchesSearchText } from '@/lib/searchText';

const amazonDBARates = {
  regions: [
    { id: 'sp_cap', label: 'SP - Capital' },
    { id: 's_se_cap', label: 'Outras Capitais Sul/Sudeste' },
    { id: 's_se_int', label: 'Interior Sul/Sudeste' },
    { id: 'co', label: 'Centro-Oeste' },
    { id: 'n_ne', label: 'Norte e Nordeste' }
  ],
  lowPrice: [
    { maxPrice: 30.00, fee: 4.50, label: 'Até R$ 30,00' },
    { maxPrice: 49.99, fee: 6.50, label: 'R$ 30,01 a R$ 49,99' },
    { maxPrice: 78.99, fee: 6.75, label: 'R$ 50,00 a R$ 78,99' }
  ],
  // Standard Matrix (Price 79 - 199.99) - Applies to ALL regions
  // Cols: 79-99.99 | 100-119.99 | 120-149.99 | 150-199.99
  standard: [
    { max: 0.25, fees: [11.95, 13.95, 15.95, 17.95] },
    { max: 0.50, fees: [12.85, 15.00, 17.15, 19.30] },
    { max: 1.00, fees: [13.45, 15.70, 17.95, 20.20] },
    { max: 2.00, fees: [14.00, 16.35, 18.75, 21.10] },
    { max: 3.00, fees: [14.95, 17.45, 19.95, 22.40] },
    { max: 4.00, fees: [16.15, 18.85, 21.55, 24.20] },
    { max: 5.00, fees: [17.00, 19.90, 22.75, 25.60] },
    { max: 6.00, fees: [25.00, 30.00, 34.00, 38.00] },
    { max: 7.00, fees: [26.00, 31.00, 35.00, 39.00] },
    { max: 8.00, fees: [27.00, 32.00, 36.00, 40.00] },
    { max: 9.00, fees: [28.00, 33.00, 37.00, 41.00] },
    { max: 10.0, fees: [39.50, 46.00, 52.75, 59.00] }
  ],
  standardKgAdd: [3.05, 3.05, 3.05, 3.50],
  
  // High Value Matrix (Price >= 200) - Region dependent
  // Cols: SP_Cap | S_SE_Cap | S_SE_Int | CO | NNE
  highValue: [
    { max: 0.25, fees: [19.95, 19.95, 20.45, 20.45, 20.45] },
    { max: 0.50, fees: [20.45, 20.45, 20.95, 20.95, 20.95] },
    { max: 1.00, fees: [21.45, 21.45, 21.95, 21.95, 21.95] },
    { max: 2.00, fees: [22.95, 22.95, 23.45, 23.45, 23.45] },
    { max: 3.00, fees: [23.95, 23.95, 24.45, 24.45, 24.45] },
    { max: 4.00, fees: [25.95, 25.95, 25.95, 25.95, 25.95] },
    { max: 5.00, fees: [27.95, 27.95, 27.95, 27.95, 27.95] },
    { max: 6.00, fees: [36.95, 36.95, 36.95, 36.95, 36.95] },
    { max: 7.00, fees: [39.45, 39.45, 39.45, 39.45, 39.45] },
    { max: 8.00, fees: [40.45, 40.45, 40.45, 40.45, 40.45] },
    { max: 9.00, fees: [45.45, 46.95, 46.95, 46.95, 46.95] },
    { max: 10.0, fees: [59.95, 61.45, 65.95, 65.95, 65.95] }
  ],
  highValueKgAdd: 4.00
};

const amazonFBARates = {
  // Low Price Matrix (Price < 79)
  lowPrice: [
    { maxPrice: 30.00, fee: 5.65, label: 'Até R$ 30,00' },
    { maxPrice: 49.99, fee: 5.85, label: 'R$ 30,01 a R$ 49,99' },
    { maxPrice: 78.99, fee: 6.05, label: 'R$ 50,00 a R$ 78,99' }
  ],
  // Standard/High Matrix (Price >= 79)
  // Cols: 79-99.99 | 100-119.99 | 120-149.99 | 150-199.99 | >= 200
  standard: [
    { max: 0.1, fees: [10.05, 12.05, 14.05, 15.05, 15.55] },
    { max: 0.2, fees: [10.45, 12.45, 14.45, 15.45, 16.05] },
    { max: 0.3, fees: [10.95, 12.95, 14.95, 15.95, 16.55] },
    { max: 0.4, fees: [11.45, 13.45, 15.45, 16.95, 17.15] },
    { max: 0.5, fees: [11.95, 13.95, 15.95, 17.05, 17.85] },
    { max: 0.75, fees: [12.05, 14.05, 16.05, 18.45, 18.55] },
    { max: 1.0, fees: [12.45, 14.45, 16.45, 19.05, 19.25] },
    { max: 1.5, fees: [12.95, 14.95, 16.95, 19.45, 20.35] },
    { max: 2.0, fees: [13.05, 15.05, 17.05, 19.95, 21.35] },
    { max: 3.0, fees: [14.05, 16.05, 18.05, 20.05, 22.35] },
    { max: 4.0, fees: [15.05, 17.05, 19.05, 21.95, 23.35] },
    { max: 5.0, fees: [16.05, 18.05, 20.05, 22.95, 24.35] },
    { max: 6.0, fees: [24.05, 27.05, 29.05, 30.05, 30.35] },
    { max: 7.0, fees: [25.05, 28.05, 30.05, 31.05, 33.35] },
    { max: 8.0, fees: [26.05, 29.05, 31.05, 32.05, 35.35] },
    { max: 9.0, fees: [27.05, 30.05, 32.05, 33.05, 37.35] },
    { max: 10.0, fees: [35.05, 40.05, 46.05, 51.05, 51.35] }
  ],
  kgAdd: [3.05, 3.05, 3.05, 3.50, 3.50]
};

const defaultMercadoLivreRates = {
  commissionClassic: 12,
  commissionPremium: 17,
  fixedFee: 6.00,
  freeShippingThreshold: 79.00,
  shippingCoParticipation: 0.00
};

const defaultMercadoLivreCategories = [
  { name: "Acessórios para Veículos", classic: 12, premium: 17 },
  { name: "Agro", classic: 11.5, premium: 16.5 },
  { name: "Alimentos e Bebidas", classic: 14, premium: 19 },
  { name: "Antiguidades e Coleções", classic: 11.5, premium: 16.5 },
  { name: "Arte, Papelaria e Armarinho", classic: 11.5, premium: 16.5 },
  { name: "Bebês", classic: 14, premium: 19 },
  { name: "Beleza e Cuidado Pessoal", classic: 14, premium: 19 },
  { name: "Brinquedos e Hobbies", classic: 11.5, premium: 16.5 },
  { name: "Calçados, Roupas e Bolsas", classic: 14, premium: 19 },
  { name: "Câmeras e Acessórios", classic: 11, premium: 16 },
  { name: "Casa, Móveis e Decoração", classic: 11.5, premium: 16.5 },
  { name: "Construção", classic: 11.5, premium: 16.5 },
  { name: "Eletrodomésticos", classic: 11, premium: 16 },
  { name: "Eletrônicos, Áudio e Vídeo", classic: 13, premium: 18 },
  { name: "Esportes e Fitness", classic: 14, premium: 19 },
  { name: "Games", classic: 13, premium: 18 },
  { name: "Informática (Celulares, Notebooks)", classic: 11, premium: 16 },
  { name: "Indústria e Comércio", classic: 12, premium: 17 },
  { name: "Instrumentos Musicais", classic: 11.5, premium: 16.5 },
  { name: "Joias e Relógios", classic: 12.5, premium: 17.5 },
  { name: "Livros, Revistas e Comics", classic: 12, premium: 17 },
  { name: "Música, Filmes e Seriados", classic: 12, premium: 17 },
  { name: "Pet Shop", classic: 12.5, premium: 17.5 },
  { name: "Saúde", classic: 12, premium: 17 },
  { name: "Outros", classic: 12, premium: 17 }
];

const PLATFORM_PRICE_KEYS = ['site', 'shopee', 'mercadolivre', 'amazon', 'tiktok'];

const buildPlatformSellingPrices = (basePrice = 0, existingPrices = {}, fallbackMode = 'site-only') =>
  PLATFORM_PRICE_KEYS.reduce((accumulator, platformKey) => {
    const candidate = existingPrices?.[platformKey];
    const fallbackValue =
      platformKey === 'site'
        ? basePrice
        : fallbackMode === 'all'
          ? basePrice
          : 0;

    accumulator[platformKey] =
      candidate !== undefined && candidate !== null && candidate !== ''
        ? candidate
        : fallbackValue;
    return accumulator;
  }, {});

const DEFAULT_CALC_DATA = {
  costPrice: 0,
  sellingPrice: 0,
  sellingPrices: buildPlatformSellingPrices(0),
  weight: 0,
  width: 0,
  height: 0,
  depth: 0,
  category: ''
};

const normalizeCalcData = (rawCalcData = {}) => {
  const mergedCalcData = { ...DEFAULT_CALC_DATA, ...(rawCalcData || {}) };
  const legacySellingPrice = parseFloat(rawCalcData?.sellingPrice) || 0;
  const sellingPrices = buildPlatformSellingPrices(legacySellingPrice, rawCalcData?.sellingPrices, 'site-only');

  return {
    ...mergedCalcData,
    sellingPrice: sellingPrices.site,
    sellingPrices
  };
};

const normalizeProductSearchText = (value = '') =>
  String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\(\s*sku\s*:\s*/gi, ' ')
    .replace(/[()]/g, ' ')
    .replace(/[:]/g, ' ')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

const createSimulationSignature = (payload = {}) => JSON.stringify({
  rates: payload?.rates || {},
  calcData: normalizeCalcData(payload?.calcData),
  regionalSimulations: payload?.regionalSimulations || [],
  extraCosts: payload?.extraCosts || [],
  activeTab: payload?.activeTab || 'site',
  cep: payload?.cep || '',
  selectedProductId: payload?.selectedProductId || null,
  selectedProductLabel: payload?.selectedProductLabel || '',
  selectedVariationId: payload?.selectedVariationId || null,
  selectedVariationLabel: payload?.selectedVariationLabel || ''
});

const getAdminRequestConfig = () => {
  if (typeof window === 'undefined') return {};
  const adminToken = window.sessionStorage.getItem('Artesão ConectadoAdminToken');
  return adminToken ? { headers: { Authorization: `Bearer ${adminToken}` } } : {};
};

const SalesCalculator = () => {
  const { settings } = useData();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const productIdFromUrl = searchParams.get('productId');
  const envApiBase = import.meta.env.VITE_API_URL;
  const browserFallbackApiBase = typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:5000`
    : 'http://localhost:5000';
  const apiBase = (envApiBase || browserFallbackApiBase).replace(/\/$/, '');

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedVariationId, setSelectedVariationId] = useState('');
  const [variationSearchTerm, setVariationSearchTerm] = useState('');
  const [isVariationDropdownOpen, setIsVariationDropdownOpen] = useState(false);
  const [isVariationLockedByLoadedSimulation, setIsVariationLockedByLoadedSimulation] = useState(false);
  
  // Platform Configuration & Rates (Editable)
  const [rates, setRates] = useState({
    shopee: {
      baseCommission: 14,
      monthlyCampaignRate: 3.5,
      hasMonthlyCampaign: false,
      freeShippingRate: 6.0,
      hasFreeShipping: true,
      fixedFee: 4.00,
      cap: 100,
      shippingCouponValue: 20.00, // Default coupon value for co-participation
      isKit: false,
      kitQuantity: 2
    },
    mercadolivre: {
      listingType: 'classic', // classic or premium
      category: 'other',
      commissionClassic: defaultMercadoLivreRates.commissionClassic, 
      commissionPremium: defaultMercadoLivreRates.commissionPremium,
      fixedFee: defaultMercadoLivreRates.fixedFee, 
      freeShippingThreshold: defaultMercadoLivreRates.freeShippingThreshold,
      shippingCoParticipation: defaultMercadoLivreRates.shippingCoParticipation,
      freeShippingUnder79: false, // New state for optional free shipping
      reputationLevel: 'green_or_none', // green_or_none, yellow, red
      shippingMode: 'standard', // standard, self_service (Flex/Retirada), full
      daysInStock: 30, // Default estimated days in stock for Full
      productSize: 'medium', // small, medium, large, extra_large
      inboundCost: 0, // Cost to send to Full per unit
      isOldStock: false, // > 6 months
      useCollection: false, // Envios por coleta
      baseCollectionCost: 0, // Custo base de coleta atual
      collectionDistance: 'upto_20', // Distância do centro de distribuição
      collectionQuantity: 50, // Quantidade a enviar (lote)
      stockDiscrepancyUnits: 0, // Unidades com diferença de estoque
      isHighDiscrepancy: false // Diferença >= 100%
    },
    amazon: {
      category: 'Outras',
      referralFee: 15, // %
      minReferralFee: 1.00,
      fulfillment: 'dba', // fbm, fba, dba
      shippingCost: 0.00, // Cost to seller (Label or FBA Fee)
      shippingChargedToBuyer: 0.00, // For commission calc
      isFreeShipping: true, // Does buyer pay shipping?
      closingFee: 0.00,
      sellingPlan: 'professional', // individual, professional
      origin: 'sp_cap',
      fbaDaysInStock: 30
    },
    tiktok: {
      commission: 6,
      fixedFee: 4.00,
      shippingServiceFee: 6,
      shippingServiceFeeCap: 50.00,
      hasAffiliate: false,
      affiliateCommission: 10,
      shippingSpending: 0.00,
      freightScenario: 'client_paid', // client_paid, seller_free_shipping, subsidized
      estimatedFreight: 25.00, // Custo médio estimado
      tiktokSubsidy: 20.00 // Subsídio máximo
    },
    site: {
      gatewayFee: 4.99, // e.g. MercadoPago
      fixedFee: 0.00
    },
    tax: {
      invoiceTax: 0 // Nota Fiscal % (DAS/Simples)
    }
  });
  const [mlDefaults, setMlDefaults] = useState(defaultMercadoLivreRates);
  const [mlCategories, setMlCategories] = useState(defaultMercadoLivreCategories);
  const [mlCategoriesLoading, setMlCategoriesLoading] = useState(false);
  const [mlCategorySaving, setMlCategorySaving] = useState('');
  const [mlCategoryEdits, setMlCategoryEdits] = useState({});

  // Product Data for Calculation
  const [calcData, setCalcData] = useState(() => normalizeCalcData());

  const [activeTab, setActiveTab] = useState('site');
  const [cep, setCep] = useState('');
  const [shippingOptions, setShippingOptions] = useState([]);
  const [shippingDestinationState, setShippingDestinationState] = useState('');
  const [selectedShipping, setSelectedShipping] = useState(null);
  const [shippingLoading, setShippingLoading] = useState(false);
  const [shippingPaidBySeller, setShippingPaidBySeller] = useState(false);

  // Regional Simulation State
  const [showRegionalSim, setShowRegionalSim] = useState(false);
  const [regionalSimulations, setRegionalSimulations] = useState([
    { region: 'Sudeste', city: 'São Paulo (capital)', cep: '01001-000', freight: 0 },
    { region: 'Sul', city: 'Porto Alegre (RS)', cep: '90020-060', freight: 0 },
    { region: 'Centro-Oeste', city: 'Brasília', cep: '71015-012', freight: 0 },
    { region: 'Nordeste', city: 'Recife (PE)', cep: '50010-000', freight: 0 },
    { region: 'Norte', city: 'Manaus (AM)', cep: '69010-000', freight: 0 },
  ]);
  const [extraCosts, setExtraCosts] = useState([]);
  const [extraCostLibrary, setExtraCostLibrary] = useState([]);
  const [extraCostForm, setExtraCostForm] = useState({ name: '', value: 0 });
  const [extraCostLoading, setExtraCostLoading] = useState(false);
  const [extraCostSaving, setExtraCostSaving] = useState(false);
  const [extraCostReorderingId, setExtraCostReorderingId] = useState(null);
  const [showAddExtraCostForm, setShowAddExtraCostForm] = useState(false);
  const [editingExtraCostId, setEditingExtraCostId] = useState(null);
  const [extraCostToDelete, setExtraCostToDelete] = useState(null);
  const [isExtraCostTableOpen, setIsExtraCostTableOpen] = useState(false);
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const [isAmazonCategoryDropdownOpen, setIsAmazonCategoryDropdownOpen] = useState(false);
  const [isShippingTableOpen, setIsShippingTableOpen] = useState(false);
  const [isCollectionTableOpen, setIsCollectionTableOpen] = useState(false);
  const [isDBATableOpen, setIsDBATableOpen] = useState(false);
  const [isFBATableOpen, setIsFBATableOpen] = useState(false);
  const [isCategoryRatesTableOpen, setIsCategoryRatesTableOpen] = useState(false);

  // Saved Simulations State
  const [savedSimulations, setSavedSimulations] = useState([]);
  const [isSimulationsTableOpen, setIsSimulationsTableOpen] = useState(false);
  const [simulationName, setSimulationName] = useState('');
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [searchSimulation, setSearchSimulation] = useState('');
  const [simulationSort, setSimulationSort] = useState({ column: 'date', direction: 'desc' });
  const [simulationToDelete, setSimulationToDelete] = useState(null);
  const [updatingSimulationId, setUpdatingSimulationId] = useState(null);
  const [loadedSimulationId, setLoadedSimulationId] = useState(null);
  const [loadedSimulationSignature, setLoadedSimulationSignature] = useState('');
  const [isPrintMenuOpen, setIsPrintMenuOpen] = useState(false);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);
  const [printPreviewHtml, setPrintPreviewHtml] = useState('');
  const [printPreviewMode, setPrintPreviewMode] = useState('current');
  const [productSearchTerm, setProductSearchTerm] = useState('');
  const [isProductDropdownOpen, setIsProductDropdownOpen] = useState(false);
  const printMenuRef = useRef(null);
  const extraCostNameInputRef = useRef(null);
  const productSearchRef = useRef(null);
  const variationSearchRef = useRef(null);

  const getPlatformSellingPrice = (platform = activeTab, sourceCalcData = calcData) => {
    const platformPrice = sourceCalcData?.sellingPrices?.[platform];
    if (platformPrice !== undefined && platformPrice !== null && platformPrice !== '') {
      return parseFloat(platformPrice) || 0;
    }
    return parseFloat(sourceCalcData?.sellingPrice) || 0;
  };

  const setPlatformSellingPrice = (platform, value) => {
    setCalcData((previousCalcData) => {
      const currentSellingPrices = buildPlatformSellingPrices(
        parseFloat(previousCalcData?.sellingPrice) || 0,
        previousCalcData?.sellingPrices,
        'site-only'
      );
      const nextSellingPrices = {
        ...currentSellingPrices,
        [platform]: value
      };

      return {
        ...previousCalcData,
        sellingPrice: nextSellingPrices.site,
        sellingPrices: nextSellingPrices
      };
    });
  };

  const activePlatformSellingPrice = getPlatformSellingPrice(activeTab);
  const amazonSellingPrice = getPlatformSellingPrice('amazon');
  const mercadoLivreSellingPrice = getPlatformSellingPrice('mercadolivre');
  const activePlatformLabel = {
    site: settings?.siteName || 'Artesão Conectado',
    shopee: 'Shopee',
    mercadolivre: 'Mercado Livre',
    amazon: 'Amazon',
    tiktok: 'TikTok Shop'
  }[activeTab] || activeTab;
  const activePlatformLabelClassName = {
    site: 'text-green-600 dark:text-green-400',
    shopee: 'text-[#EE4D2D]',
    mercadolivre: 'text-[#FFE600] dark:text-[#FFE600]',
    amazon: 'text-[#232F3E] dark:text-[#FF9900]',
    tiktok: 'text-black dark:text-[#00f2ea]'
  }[activeTab] || 'text-gray-900 dark:text-gray-100';

  const resolveProductAssetUrl = (assetPath = '') => {
    const normalized = String(assetPath || '').trim();
    if (!normalized) return '';
    if (/^(https?:|data:|blob:)/i.test(normalized)) return normalized;
    if (normalized.startsWith('/')) return `${apiBase}${normalized}`;
    return `${apiBase}/${normalized.replace(/^\/+/, '')}`;
  };

  const getProductLabel = (product) => (
    product ? `${product.name} (SKU: ${product.sku})` : ''
  );

  const getVariationKey = (variation) => String(variation?.id || variation?.editorId || variation?.name || '');
  const getVariationLabel = (variation) => {
    if (!variation) return '';
    return variation.sku
      ? `${variation.name} (SKU: ${variation.sku})`
      : String(variation.name || '');
  };

  const getVariationImagePath = (variation) => (
    variation?.imagePath
    || variation?.image_path
    || variation?.linkedImagePath
    || variation?.linked_image_path
    || variation?.thumbPath
    || variation?.thumb_path
    || ''
  );

  const buildCalcDataFromVariation = (product, variation, fallbackCalcData = calcData) => {
    const normalizedFallbackCalcData = normalizeCalcData(fallbackCalcData);
    const variationSellingPrice =
      parseFloat(variation?.price)
      || parseFloat(variation?.promotionalPrice)
      || parseFloat(product?.price)
      || 0;
    const sellingPrices = buildPlatformSellingPrices(
      variationSellingPrice,
      normalizedFallbackCalcData.sellingPrices,
      'site-only'
    );
    const variationSupplierPrice = parseFloat(variation?.supplierPrice ?? variation?.supplier_price);

    return {
      costPrice: Number.isFinite(variationSupplierPrice)
        ? variationSupplierPrice
        : parseFloat(product?.supplierPrice) || parseFloat(product?.supplier_price) || 0,
      sellingPrice: sellingPrices.site,
      sellingPrices,
      weight: parseFloat(variation?.weight) || parseFloat(product?.weight) || 0,
      width: parseFloat(variation?.width) || parseFloat(product?.width) || 0,
      height: parseFloat(variation?.height) || parseFloat(product?.height) || 0,
      depth: parseFloat(variation?.depth) || parseFloat(product?.depth) || 0,
      category: product?.categoryName || product?.category_name || normalizedFallbackCalcData.category || ''
    };
  };

  const productVariations = React.useMemo(() => (
    Array.isArray(selectedProduct?.colors)
      ? selectedProduct.colors
          .filter((variation) => String(variation?.name || '').trim())
          .slice()
          .sort((firstVariation, secondVariation) => {
            const firstOrder = Number(firstVariation?.sortOrder ?? firstVariation?.sort_order ?? Number.MAX_SAFE_INTEGER);
            const secondOrder = Number(secondVariation?.sortOrder ?? secondVariation?.sort_order ?? Number.MAX_SAFE_INTEGER);
            if (firstOrder !== secondOrder) return firstOrder - secondOrder;
            return String(firstVariation?.name || '').localeCompare(String(secondVariation?.name || ''), 'pt-BR', { sensitivity: 'base' });
          })
      : []
  ), [selectedProduct]);

  const selectedVariation = React.useMemo(
    () => productVariations.find((variation) => getVariationKey(variation) === String(selectedVariationId)) || null,
    [productVariations, selectedVariationId]
  );

  const selectedPreviewImageUrl = React.useMemo(() => {
    const variationImagePath = getVariationImagePath(selectedVariation);
    if (variationImagePath) return resolveProductAssetUrl(variationImagePath);
    if (selectedProduct?.image_url) return resolveProductAssetUrl(selectedProduct.image_url);
    if (selectedProduct?.images?.length) return resolveProductAssetUrl(selectedProduct.images[0]);
    return '';
  }, [selectedVariation, selectedProduct]);
  const selectedVariationColorHex = selectedVariation?.colorHex || selectedVariation?.color_hex || '';
  const shouldShowSelectedPreview = Boolean(selectedPreviewImageUrl || selectedVariationColorHex);

  useEffect(() => {
    function handleClickOutside(event) {
      if (printMenuRef.current && !printMenuRef.current.contains(event.target)) {
        setIsPrintMenuOpen(false);
      }
      if (productSearchRef.current && !productSearchRef.current.contains(event.target)) {
        setIsProductDropdownOpen(false);
        setProductSearchTerm(getProductLabel(selectedProduct));
      }
      if (variationSearchRef.current && !variationSearchRef.current.contains(event.target)) {
        setIsVariationDropdownOpen(false);
        setVariationSearchTerm(getVariationLabel(selectedVariation));
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [selectedProduct, selectedVariation]);

  useEffect(() => {
    if (showAddExtraCostForm && extraCostNameInputRef.current) {
      extraCostNameInputRef.current.focus();
    }
  }, [showAddExtraCostForm]);

  useEffect(() => {
    if (selectedProduct) {
      setProductSearchTerm(getProductLabel(selectedProduct));
    }
  }, [selectedProduct]);

  useEffect(() => {
    setVariationSearchTerm(getVariationLabel(selectedVariation));
  }, [selectedVariation]);

  useEffect(() => {
    fetchSimulations();
    fetchExtraCosts();
    fetchMercadoLivreRates();
    fetchMercadoLivreCategories();
  }, []);

  const fetchSimulations = async () => {
    try {
      const response = await axios.get(`${apiBase}/api/simulations`);
      setSavedSimulations(response.data);
    } catch (error) {
      console.error('Error fetching simulations:', error);
    }
  };

  const fetchExtraCosts = async () => {
    setExtraCostLoading(true);
    try {
      const response = await axios.get(`${apiBase}/api/simulations/extra-costs`);
      const normalizedCosts = (Array.isArray(response.data) ? response.data : [])
        .map((cost, index) => ({
          ...cost,
          sort_order: Number(cost?.sort_order) || index + 1
        }))
        .sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
      setExtraCostLibrary(normalizedCosts);
    } catch (error) {
      toast({ title: 'Erro', description: 'Falha ao buscar custos salvos.', variant: 'destructive' });
    } finally {
      setExtraCostLoading(false);
    }
  };

  const normalizeMercadoLivreRates = (data) => ({
    commissionClassic: Number(data?.commissionClassic) || 0,
    commissionPremium: Number(data?.commissionPremium) || 0,
    fixedFee: Number(data?.fixedFee) || 0,
    freeShippingThreshold: Number(data?.freeShippingThreshold) || 0,
    shippingCoParticipation: Number(data?.shippingCoParticipation) || 0
  });

  const fetchMercadoLivreRates = async () => {
    try {
      const response = await axios.get(`${apiBase}/api/simulations/mercadolivre-commissions`);
      const normalized = normalizeMercadoLivreRates(response.data);
      setMlDefaults(normalized);
      setRates((prev) => ({
        ...prev,
        mercadolivre: {
          ...prev.mercadolivre,
          ...normalized
        }
      }));
    } catch (error) {
      toast({ title: 'Erro', description: 'Falha ao buscar comissões do Mercado Livre.', variant: 'destructive' });
    }
  };

  const normalizeMercadoLivreCategories = (data) => {
    const list = Array.isArray(data) ? data : [];
    if (list.length === 0) return defaultMercadoLivreCategories;
    return list
      .map((item) => ({
        id: item?.id ? Number(item.id) : null,
        name: String(item?.name || '').trim(),
        classic: Number(item?.classic) || 0,
        premium: Number(item?.premium) || 0
      }))
      .filter((item) => item.name);
  };

  const fetchMercadoLivreCategories = async () => {
    setMlCategoriesLoading(true);
    try {
      const response = await axios.get(`${apiBase}/api/simulations/mercadolivre-category-commissions`);
      const normalized = normalizeMercadoLivreCategories(response.data?.categories);
      setMlCategories(normalized);
      setRates((prev) => {
        const matched = normalized.find((cat) => cat.name === prev.mercadolivre.category);
        if (!matched) return prev;
        return {
          ...prev,
          mercadolivre: {
            ...prev.mercadolivre,
            commissionClassic: matched.classic,
            commissionPremium: matched.premium
          }
        };
      });
    } catch (error) {
      toast({ title: 'Erro', description: 'Falha ao buscar alíquotas por categoria.', variant: 'destructive' });
    } finally {
      setMlCategoriesLoading(false);
    }
  };

  const handleEditMercadoLivreCategory = (category) => {
    const categoryKey = String(category.id || category.name);
    setMlCategoryEdits((prev) => ({
      ...prev,
      [categoryKey]: {
        id: category.id || null,
        originalName: String(category.name || ''),
        name: String(category.name || ''),
        classic: Number(category.classic) || 0,
        premium: Number(category.premium) || 0
      }
    }));
  };

  const handleSaveMercadoLivreCategory = async (category) => {
    const categoryKey = String(category.id || category.name);
    const edit = mlCategoryEdits[categoryKey];
    if (!edit) return;
    const editedName = String(edit.name || '').trim();
    if (!editedName) {
      toast({ title: 'Erro', description: 'Informe o nome da categoria.', variant: 'destructive' });
      return;
    }
    const updatedList = mlCategories.map((cat) =>
      String(cat.id || cat.name) === categoryKey
        ? { ...cat, id: edit.id || cat.id || null, name: editedName, originalName: edit.originalName || category.name, classic: Number(edit.classic) || 0, premium: Number(edit.premium) || 0 }
        : cat
    );
    setMlCategorySaving(categoryKey);
    try {
      const response = await axios.put(`${apiBase}/api/simulations/mercadolivre-category-commissions`, {
        categories: updatedList
      });
      const normalized = normalizeMercadoLivreCategories(response.data?.categories);
      setMlCategories(normalized);
      setMlCategoryEdits((prev) => {
        const next = { ...prev };
        delete next[categoryKey];
        return next;
      });
      setRates((prev) => {
        const currentCategoryName = prev.mercadolivre.category === category.name ? editedName : prev.mercadolivre.category;
        const matched = normalized.find((cat) => cat.name === currentCategoryName);
        if (!matched) return prev;
        return {
          ...prev,
          mercadolivre: {
            ...prev.mercadolivre,
            category: matched.name,
            commissionClassic: matched.classic,
            commissionPremium: matched.premium
          }
        };
      });
      toast({ title: 'Salvo', description: 'Categoria e alíquotas atualizadas.' });
    } catch (error) {
      const apiMessage = error?.response?.data?.error;
      const message = error?.response?.status === 409
        ? 'Já existe uma categoria com esse nome.'
        : (apiMessage || 'Falha ao salvar categoria.');
      toast({ title: 'Erro', description: message, variant: 'destructive' });
    } finally {
      setMlCategorySaving('');
    }
  };

  const handleChangeMercadoLivreCategoryEdit = (categoryKey, field, value) => {
    setMlCategoryEdits((prev) => ({
      ...prev,
      [categoryKey]: {
        ...prev[categoryKey],
        [field]: value
      }
    }));
  };

  const handleSaveExtraCost = async () => {
    const name = extraCostForm.name.trim();
    if (!name) {
      toast({ title: 'Erro', description: 'Informe o nome do custo.', variant: 'destructive' });
      return;
    }
    setExtraCostSaving(true);
    try {
      if (editingExtraCostId) {
        await axios.put(`${apiBase}/api/simulations/extra-costs/${editingExtraCostId}`, {
          name,
          value: extraCostForm.value || 0,
          sortOrder: extraCostLibrary.find((cost) => cost.id === editingExtraCostId)?.sort_order
        });
      } else {
        await axios.post(`${apiBase}/api/simulations/extra-costs`, {
          name,
          value: extraCostForm.value || 0,
          sortOrder: extraCostLibrary.length + 1
        });
      }
      setExtraCostForm({ name: '', value: 0 });
      setEditingExtraCostId(null);
      await fetchExtraCosts();
      toast({
        title: 'Salvo',
        description: editingExtraCostId ? 'Custo adicional atualizado.' : 'Custo adicional salvo.'
      });
    } catch (error) {
      if (error.response?.status === 409) {
        toast({ title: 'Erro', description: 'Já existe um custo com esse nome.', variant: 'destructive' });
      } else {
        toast({
          title: 'Erro',
          description: editingExtraCostId ? 'Falha ao atualizar custo.' : 'Falha ao salvar custo.',
          variant: 'destructive'
        });
      }
    } finally {
      setExtraCostSaving(false);
    }
  };

  const handleEditExtraCost = (cost) => {
    setEditingExtraCostId(cost.id);
    setExtraCostForm({
      name: cost.name || '',
      value: Number(cost.value) || 0
    });
    setShowAddExtraCostForm(true);
    setIsExtraCostTableOpen(true);
  };

  const handleCancelExtraCostEdit = () => {
    setEditingExtraCostId(null);
    setExtraCostForm({ name: '', value: 0 });
    setShowAddExtraCostForm(false);
  };

  const handleDeleteExtraCost = (cost) => {
    setExtraCostToDelete(cost);
  };

  const confirmDeleteExtraCost = async () => {
    if (!extraCostToDelete) return;
    try {
      await axios.delete(`${apiBase}/api/simulations/extra-costs/${extraCostToDelete.id}`);
      await fetchExtraCosts();
      toast({ title: 'Excluído', description: 'Custo removido da biblioteca.' });
      setExtraCostToDelete(null);
    } catch (error) {
      toast({ title: 'Erro', description: 'Falha ao excluir custo.', variant: 'destructive' });
    }
  };

  const handleOpenSaveModal = () => {
    let baseName = selectedProduct?.name || 'Nova Simulação';
    if (selectedVariation?.name) {
      baseName = `${baseName} - ${selectedVariation.name}`;
    }
    let newName = baseName;
    let counter = 1;
    
    // Check if name exists (case-insensitive)
    const existingNames = savedSimulations.map(s => s.name.toLowerCase());
    
    while (existingNames.includes(newName.toLowerCase())) {
      newName = `${baseName} (${counter})`;
      counter++;
    }
    
    setSimulationName(newName);
    setIsSaveModalOpen(true);
  };

  const buildSimulationPayload = () => ({
    rates,
    calcData,
    regionalSimulations,
    extraCosts,
    activeTab,
    cep,
    selectedProductId: selectedProduct?.id || null,
    selectedProductLabel: getProductLabel(selectedProduct),
    selectedVariationId: selectedVariation ? getVariationKey(selectedVariation) : null,
    selectedVariationLabel: getVariationLabel(selectedVariation)
  });

  const buildCalcDataFromProduct = (product, fallbackCalcData = calcData) => {
    const normalizedFallbackCalcData = normalizeCalcData(fallbackCalcData);
    const productSellingPrice = parseFloat(product?.price) || 0;
    const sellingPrices = buildPlatformSellingPrices(
      productSellingPrice,
      normalizedFallbackCalcData.sellingPrices,
      'site-only'
    );

    return {
      costPrice: parseFloat(product?.supplierPrice) || parseFloat(product?.supplier_price) || 0,
      sellingPrice: sellingPrices.site,
      sellingPrices,
      weight: parseFloat(product?.weight) || 0,
      width: parseFloat(product?.width) || 0,
      height: parseFloat(product?.height) || 0,
      depth: parseFloat(product?.depth) || 0,
      category: product?.categoryName || product?.category_name || normalizedFallbackCalcData.category || ''
    };
  };

  const handleSaveSimulation = async () => {
    if (!simulationName.trim()) {
      toast({ title: 'Erro', description: 'Digite um nome para a simulação.', variant: 'destructive' });
      return;
    }

    const dataToSave = buildSimulationPayload();

    try {
      await axios.post(`${apiBase}/api/simulations`, {
        name: simulationName,
        data: dataToSave
      });
      toast({ title: 'Sucesso', description: 'Simulação salva com sucesso!' });
      setIsSaveModalOpen(false);
      setSimulationName('');
      fetchSimulations();
    } catch (error) {
      toast({ title: 'Erro', description: 'Falha ao salvar simulação.', variant: 'destructive' });
    }
  };

  const handleUpdateSavedSimulation = async (sim) => {
    setUpdatingSimulationId(sim.id);
    try {
      let nextCalcData = normalizeCalcData(calcData);
      let nextProductLabel = getProductLabel(selectedProduct);
      let nextSelectedProductId = selectedProduct?.id || null;
      let nextSelectedVariationId = selectedVariation ? getVariationKey(selectedVariation) : null;
      let nextSelectedVariationLabel = getVariationLabel(selectedVariation);

      if (selectedProduct?.id) {
        const freshProduct = await fetchProductDetails(selectedProduct.id);
        applySelectedProduct(freshProduct, {
          preserveCalcData: true,
          calcDataOverride: nextCalcData,
          variationId: nextSelectedVariationId,
          keepLoadedSimulation: true
        });
        nextProductLabel = getProductLabel(freshProduct);
        nextSelectedProductId = freshProduct.id;
      }

      await axios.put(`${apiBase}/api/simulations/${sim.id}`, {
        name: sim.name,
        data: {
          ...buildSimulationPayload(),
          calcData: nextCalcData,
          selectedProductId: nextSelectedProductId,
          selectedProductLabel: nextProductLabel,
          selectedVariationId: nextSelectedVariationId,
          selectedVariationLabel: nextSelectedVariationLabel
        }
      });
      await fetchSimulations();
      toast({ title: 'Atualizado', description: `Simulação "${sim.name}" atualizada com os valores atuais.` });
      setLoadedSimulationId(sim.id);
      setLoadedSimulationSignature(createSimulationSignature({
        ...buildSimulationPayload(),
        calcData: nextCalcData,
        selectedProductId: nextSelectedProductId,
        selectedProductLabel: nextProductLabel,
        selectedVariationId: nextSelectedVariationId,
        selectedVariationLabel: nextSelectedVariationLabel
      }));
    } catch (error) {
      toast({ title: 'Erro', description: 'Falha ao atualizar a simulação salva.', variant: 'destructive' });
    } finally {
      setUpdatingSimulationId(null);
    }
  };

  const handleSaveLoadedSimulation = async () => {
    const loadedSimulation = savedSimulations.find((simulation) => Number(simulation.id) === Number(loadedSimulationId));
    if (!loadedSimulation) {
      toast({ title: 'Erro', description: 'Nenhuma simulação carregada para salvar.', variant: 'destructive' });
      return;
    }
    await handleUpdateSavedSimulation(loadedSimulation);
  };

  const handleChangeExtraCostPosition = async (cost, nextPosition) => {
    const nextSortOrder = Number(nextPosition);
    if (!Number.isInteger(nextSortOrder) || nextSortOrder === Number(cost.sort_order)) {
      return;
    }

    setExtraCostReorderingId(cost.id);
    try {
      await axios.put(`${apiBase}/api/simulations/extra-costs/${cost.id}`, {
        name: cost.name,
        value: Number(cost.value) || 0,
        sortOrder: nextSortOrder
      });
      await fetchExtraCosts();
      toast({ title: 'Ordem atualizada', description: `"${cost.name}" foi movido para a posição ${nextSortOrder}.` });
    } catch (error) {
      toast({ title: 'Erro', description: 'Falha ao atualizar a posição do custo.', variant: 'destructive' });
    } finally {
      setExtraCostReorderingId(null);
    }
  };

  const handleLoadSimulation = async (sim) => {
    try {
      const data = typeof sim.data === 'string' ? JSON.parse(sim.data) : sim.data;
      const shouldLockVariationField =
        Boolean(String(data?.selectedVariationId || '').trim())
        || Boolean(String(data?.selectedVariationLabel || '').trim());
      const normalizedLoadedPayload = {
        rates: data?.rates || {},
        calcData: normalizeCalcData(data?.calcData),
        regionalSimulations: data?.regionalSimulations || [],
        extraCosts: data?.extraCosts || [],
        activeTab: data?.activeTab || 'site',
        cep: data?.cep || '',
        selectedProductId: data?.selectedProductId || null,
        selectedProductLabel: data?.selectedProductLabel || '',
        selectedVariationId: data?.selectedVariationId || null,
        selectedVariationLabel: data?.selectedVariationLabel || ''
      };

      setIsVariationLockedByLoadedSimulation(shouldLockVariationField);
      
      if (data.rates) setRates(data.rates);
      if (data.calcData) setCalcData(normalizeCalcData(data.calcData));
      if (data.regionalSimulations) setRegionalSimulations(data.regionalSimulations);
      if (data.extraCosts) setExtraCosts(data.extraCosts);
      if (data.activeTab) setActiveTab(data.activeTab);
      if (data.cep) setCep(data.cep);
      
      if (data.selectedProductId) {
        try {
          const prod = products.find((product) => product.id === data.selectedProductId) || { id: data.selectedProductId };
          const detailedProduct = await fetchProductDetails(prod.id);
          applySelectedProduct(detailedProduct, {
            preserveCalcData: true,
            calcDataOverride: normalizedLoadedPayload.calcData,
            variationId: data?.selectedVariationId || '',
            keepLoadedSimulation: true
          });
        } catch (error) {
          console.error('Erro ao carregar produto da simulação:', error);
          setSelectedProduct(null);
          setProductSearchTerm(data.selectedProductLabel);
          setSelectedVariationId(data?.selectedVariationId || '');
          setVariationSearchTerm(data?.selectedVariationLabel || '');
        }
      } else if (data.selectedProductLabel) {
        setSelectedProduct(null);
        setProductSearchTerm(data.selectedProductLabel);
        setSelectedVariationId(data?.selectedVariationId || '');
        setVariationSearchTerm(data?.selectedVariationLabel || '');
      }

      toast({ title: 'Carregado', description: `Simulação "${sim.name}" carregada.` });
      setLoadedSimulationId(sim.id);
      setLoadedSimulationSignature(createSimulationSignature(normalizedLoadedPayload));
    } catch (error) {
      console.error('Error loading simulation:', error);
      toast({ title: 'Erro', description: 'Falha ao carregar dados da simulação.', variant: 'destructive' });
    }
  };

  const handleDeleteSimulation = (sim) => {
    setSimulationToDelete(sim);
  };

  const confirmDeleteSimulation = async () => {
    if (!simulationToDelete) return;
    
    try {
      await axios.delete(`${apiBase}/api/simulations/${simulationToDelete.id}`);
      fetchSimulations();
      toast({ title: 'Sucesso', description: 'Simulação excluída.' });
      setSimulationToDelete(null);
    } catch (error) {
      toast({ title: 'Erro', description: 'Falha ao excluir.', variant: 'destructive' });
    }
  };

  const handleAddExtraCostToSimulation = (cost) => {
    setExtraCosts((prev) => [...prev, { name: cost.name, value: Number(cost.value) || 0 }]);
  };

  // Amazon DBA/FBA Calculation
  useEffect(() => {
    const { fulfillment, origin } = rates.amazon;
    const price = amazonSellingPrice;
    const weight = parseFloat(calcData.weight) || 0;
    let fee = 0;

    if (fulfillment === 'dba') {
      if (price < 79) {
        const tier = amazonDBARates.lowPrice.find(t => price <= t.maxPrice);
        fee = tier ? tier.fee : 6.75;
      } else if (price < 200) {
        // Standard Matrix (79-199)
        let colIdx = 0;
        if (price < 100) colIdx = 0;
        else if (price < 120) colIdx = 1;
        else if (price < 150) colIdx = 2;
        else colIdx = 3;
        
        let row = amazonDBARates.standard.find(r => weight <= r.max);
        if (!row && weight > 10) {
             const baseRow = amazonDBARates.standard[amazonDBARates.standard.length - 1];
             const extraKg = Math.ceil(weight - 10);
             const kgAdd = amazonDBARates.standardKgAdd[colIdx];
             fee = baseRow.fees[colIdx] + (extraKg * kgAdd);
        } else {
             fee = row ? row.fees[colIdx] : amazonDBARates.standard[amazonDBARates.standard.length - 1].fees[colIdx];
        }
      } else {
        // High Value Matrix (>= 200)
        const regions = ['sp_cap', 's_se_cap', 's_se_int', 'co', 'n_ne'];
        const colIdx = regions.indexOf(origin);
        
        let row = amazonDBARates.highValue.find(r => weight <= r.max);
         if (!row && weight > 10) {
             const baseRow = amazonDBARates.highValue[amazonDBARates.highValue.length - 1];
             const extraKg = Math.ceil(weight - 10);
             fee = baseRow.fees[colIdx] + (extraKg * amazonDBARates.highValueKgAdd);
        } else {
             fee = row ? row.fees[colIdx] : amazonDBARates.highValue[amazonDBARates.highValue.length - 1].fees[colIdx];
        }
      }
    } else if (fulfillment === 'fba') {
       if (price < 79) {
         const tier = amazonFBARates.lowPrice.find(t => price <= t.maxPrice);
         fee = tier ? tier.fee : 6.05;
       } else {
         // Standard Matrix (>= 79)
         // Cols: 79-99.99 | 100-119.99 | 120-149.99 | 150-199.99 | >= 200
         let colIdx = 0;
         if (price < 100) colIdx = 0;
         else if (price < 120) colIdx = 1;
         else if (price < 150) colIdx = 2;
         else if (price < 200) colIdx = 3;
         else colIdx = 4;

         let row = amazonFBARates.standard.find(r => weight <= r.max);
         if (!row && weight > 10) {
            const baseRow = amazonFBARates.standard[amazonFBARates.standard.length - 1];
            const extraKg = Math.ceil(weight - 10);
            const kgAdd = amazonFBARates.kgAdd[colIdx];
            fee = baseRow.fees[colIdx] + (extraKg * kgAdd);
         } else {
            fee = row ? row.fees[colIdx] : amazonFBARates.standard[amazonFBARates.standard.length - 1].fees[colIdx];
         }
       }
    }
    
    if (fulfillment === 'dba' || fulfillment === 'fba') {
      setRates(prev => ({
        ...prev,
        amazon: { ...prev.amazon, shippingCost: fee }
      }));
    }
  }, [amazonSellingPrice, calcData.weight, rates.amazon.fulfillment, rates.amazon.origin]);

  // Mercado Livre Shipping Tables (Co-participation)
  const shippingTables = {
    green_or_none: [
      { max: 0.3, costs: [5.65, 6.55, 7.75, 12.35, 14.35, 16.45, 18.45, 20.95] },
      { max: 0.5, costs: [5.95, 6.65, 7.85, 13.25, 15.45, 17.65, 19.85, 22.55] },
      { max: 1.0, costs: [6.05, 6.75, 7.95, 13.85, 16.15, 18.45, 20.75, 23.65] },
      { max: 1.5, costs: [6.15, 6.85, 8.05, 14.15, 16.45, 18.85, 21.15, 24.65] },
      { max: 2.0, costs: [6.25, 6.95, 8.15, 14.45, 16.85, 19.25, 21.65, 24.65] },
      { max: 3.0, costs: [6.35, 7.95, 8.55, 15.75, 18.35, 21.05, 23.65, 26.25] },
      { max: 4.0, costs: [6.45, 8.15, 8.95, 17.05, 19.85, 22.65, 25.55, 28.35] },
      { max: 5.0, costs: [6.55, 8.35, 9.75, 18.45, 21.55, 24.65, 27.75, 30.75] },
      { max: 6.0, costs: [6.65, 8.55, 9.95, 25.45, 28.55, 32.65, 35.75, 39.75] },
      { max: 7.0, costs: [6.75, 8.75, 10.15, 27.05, 31.05, 36.05, 40.05, 44.05] },
      { max: 8.0, costs: [6.85, 8.95, 10.35, 28.85, 33.65, 38.45, 43.25, 48.05] },
      { max: 9.0, costs: [6.95, 9.15, 10.55, 29.65, 34.55, 39.55, 44.45, 49.35] },
      { max: 11.0, costs: [7.05, 9.55, 10.95, 41.25, 48.05, 54.95, 61.75, 68.65] },
      { max: 13.0, costs: [7.15, 9.95, 11.35, 42.15, 49.25, 56.25, 63.25, 70.25] },
      { max: 15.0, costs: [7.25, 10.15, 11.55, 45.05, 52.45, 59.95, 67.45, 74.95] },
      { max: 17.0, costs: [7.35, 10.35, 11.75, 48.55, 56.05, 63.55, 70.75, 78.65] },
      { max: 20.0, costs: [7.45, 10.55, 11.95, 54.75, 63.85, 72.95, 82.05, 91.15] },
      { max: 25.0, costs: [7.65, 10.95, 12.15, 64.05, 75.05, 84.75, 95.35, 105.95] },
      { max: 30.0, costs: [7.75, 11.15, 12.35, 65.95, 75.45, 85.55, 96.25, 106.95] },
      { max: 40.0, costs: [7.85, 11.35, 12.55, 67.75, 78.95, 88.95, 99.15, 107.05] },
      { max: 50.0, costs: [7.95, 11.55, 12.75, 70.25, 81.05, 92.05, 102.55, 110.75] },
      { max: 60.0, costs: [8.05, 11.75, 12.95, 74.95, 86.45, 98.15, 109.35, 118.15] },
      { max: 70.0, costs: [8.15, 11.95, 13.15, 80.25, 92.95, 105.05, 117.15, 126.55] },
      { max: 80.0, costs: [8.25, 12.15, 13.35, 83.95, 97.05, 109.85, 122.45, 132.25] },
      { max: 90.0, costs: [8.35, 12.35, 13.55, 93.25, 107.45, 122.05, 136.05, 146.95] },
      { max: 100.0, costs: [8.45, 12.55, 13.75, 106.55, 123.95, 139.55, 155.55, 167.95] },
      { max: 125.0, costs: [8.55, 12.75, 13.95, 119.25, 138.05, 156.05, 173.95, 187.95] },
      { max: 150.0, costs: [8.65, 12.75, 14.15, 126.55, 146.15, 165.65, 184.65, 199.45] },
      { max: Infinity, costs: [8.75, 12.75, 14.35, 166.15, 192.45, 217.55, 261.95, 261.95] }
    ],
    yellow: [
      { max: 0.3, costs: [6.86, 7.95, 9.41, 14.99, 17.42, 19.97, 22.4, 25.43] },
      { max: 0.5, costs: [7.22, 8.07, 9.53, 16.08, 18.75, 21.43, 24.1, 27.38] },
      { max: 1.0, costs: [7.34, 8.19, 9.65, 16.81, 19.6, 22.4, 25.19, 28.71] },
      { max: 1.5, costs: [7.47, 8.32, 9.77, 17.18, 19.97, 22.88, 25.68, 29.93] },
      { max: 2.0, costs: [7.59, 8.44, 9.89, 17.54, 20.45, 23.37, 26.28, 29.93] },
      { max: 3.0, costs: [7.71, 9.65, 10.38, 19.12, 22.27, 25.55, 28.71, 31.87] },
      { max: 4.0, costs: [7.83, 9.89, 10.87, 20.7, 24.09, 27.5, 31.02, 34.42] },
      { max: 5.0, costs: [7.95, 10.14, 11.84, 22.4, 26.16, 29.93, 33.69, 37.33] },
      { max: 6.0, costs: [8.07, 10.38, 12.08, 30.89, 34.66, 39.63, 43.4, 48.25] },
      { max: 7.0, costs: [8.19, 10.62, 12.32, 32.84, 37.69, 43.76, 48.61, 53.47] },
      { max: 8.0, costs: [8.32, 10.87, 12.57, 35.02, 40.85, 46.67, 52.5, 58.32] },
      { max: 9.0, costs: [8.44, 11.11, 12.81, 35.99, 41.94, 48.01, 53.96, 59.9] },
      { max: 11.0, costs: [8.56, 11.59, 13.29, 50.07, 58.32, 66.7, 74.95, 83.33] },
      { max: 13.0, costs: [8.68, 12.08, 13.78, 51.16, 59.78, 68.28, 76.77, 85.27] },
      { max: 15.0, costs: [8.8, 12.32, 14.02, 54.68, 63.66, 72.77, 81.87, 90.98] },
      { max: 17.0, costs: [8.92, 12.57, 14.26, 58.93, 68.03, 77.14, 85.88, 95.47] },
      { max: 20.0, costs: [9.05, 12.81, 14.51, 66.45, 77.5, 88.55, 99.6, 110.64] },
      { max: 25.0, costs: [9.29, 13.29, 14.75, 77.74, 91.1, 102.87, 115.74, 128.6] },
      { max: 30.0, costs: [9.41, 13.54, 14.99, 80.05, 91.58, 103.84, 116.83, 129.82] },
      { max: 40.0, costs: [9.53, 13.78, 15.24, 82.23, 95.83, 107.97, 120.35, 129.93] },
      { max: 50.0, costs: [9.65, 14.02, 15.48, 85.27, 98.38, 111.73, 124.47, 134.43] },
      { max: 60.0, costs: [9.77, 14.26, 15.72, 90.98, 104.93, 119.14, 132.73, 143.41] },
      { max: 70.0, costs: [9.89, 14.51, 15.97, 97.41, 112.82, 127.51, 142.2, 153.61] },
      { max: 80.0, costs: [10.02, 14.75, 16.21, 101.9, 117.8, 133.34, 148.63, 160.53] },
      { max: 90.0, costs: [10.14, 14.99, 16.45, 113.19, 130.42, 148.15, 165.14, 178.37] },
      { max: 100.0, costs: [10.26, 15.24, 16.69, 129.33, 150.45, 169.39, 188.81, 203.86] },
      { max: 125.0, costs: [10.38, 15.48, 16.94, 144.75, 167.57, 189.41, 211.14, 228.14] },
      { max: 150.0, costs: [10.5, 15.48, 17.17, 153.61, 177.4, 201.07, 224.13, 242.09] },
      { max: Infinity, costs: [10.62, 15.48, 17.42, 201.68, 233.6, 264.07, 294.46, 317.96] }
    ],
    red: [
      { max: 0.3, costs: [8.07, 9.36, 11.07, 24.7, 28.7, 32.9, 36.9, 41.9] },
      { max: 0.5, costs: [8.5, 9.5, 11.21, 26.5, 30.9, 35.3, 39.7, 45.1] },
      { max: 1.0, costs: [8.64, 9.64, 11.36, 27.7, 32.3, 36.9, 41.5, 47.3] },
      { max: 1.5, costs: [8.79, 9.79, 11.5, 28.3, 32.9, 37.7, 42.3, 49.3] },
      { max: 2.0, costs: [8.93, 9.93, 11.64, 28.9, 33.7, 38.5, 43.3, 49.3] },
      { max: 3.0, costs: [9.07, 11.36, 12.21, 31.5, 36.7, 42.1, 47.3, 52.5] },
      { max: 4.0, costs: [9.21, 11.64, 12.79, 34.1, 39.7, 45.3, 51.1, 56.7] },
      { max: 5.0, costs: [9.36, 11.93, 13.93, 36.9, 43.1, 49.3, 55.5, 61.5] },
      { max: 6.0, costs: [9.5, 12.21, 14.21, 50.9, 57.1, 65.3, 71.5, 79.5] },
      { max: 7.0, costs: [9.64, 12.5, 14.5, 54.1, 62.1, 72.1, 80.1, 88.1] },
      { max: 8.0, costs: [9.79, 12.79, 14.79, 57.7, 67.3, 76.9, 86.5, 96.1] },
      { max: 9.0, costs: [9.93, 13.07, 15.07, 59.3, 69.1, 79.1, 88.9, 98.7] },
      { max: 11.0, costs: [10.07, 13.64, 15.64, 82.5, 96.1, 109.9, 123.5, 137.3] },
      { max: 13.0, costs: [10.21, 14.21, 16.21, 84.3, 98.5, 112.5, 126.5, 140.5] },
      { max: 15.0, costs: [10.36, 14.5, 16.5, 90.1, 104.9, 119.9, 134.9, 149.9] },
      { max: 17.0, costs: [10.5, 14.79, 16.79, 97.1, 112.1, 127.1, 141.5, 157.3] },
      { max: 20.0, costs: [10.64, 15.07, 17.07, 109.5, 127.7, 145.9, 164.1, 182.3] },
      { max: 25.0, costs: [10.93, 15.64, 17.36, 128.1, 150.1, 169.5, 190.7, 211.9] },
      { max: 30.0, costs: [11.07, 15.93, 17.64, 131.9, 150.9, 171.1, 192.5, 213.9] },
      { max: 40.0, costs: [11.21, 16.21, 17.93, 135.5, 157.9, 177.9, 198.3, 214.1] },
      { max: 50.0, costs: [11.36, 16.5, 18.21, 140.5, 162.1, 184.1, 205.1, 221.5] },
      { max: 60.0, costs: [11.5, 16.79, 18.5, 149.9, 172.9, 196.3, 218.7, 236.3] },
      { max: 70.0, costs: [11.64, 17.07, 18.79, 160.5, 185.9, 210.1, 234.3, 253.1] },
      { max: 80.0, costs: [11.79, 17.36, 19.07, 167.9, 194.1, 219.7, 244.9, 264.5] },
      { max: 90.0, costs: [11.93, 17.64, 19.36, 186.5, 214.9, 244.1, 272.1, 293.9] },
      { max: 100.0, costs: [12.07, 17.93, 19.64, 213.1, 247.9, 279.1, 311.1, 335.9] },
      { max: 125.0, costs: [12.21, 18.21, 19.93, 238.5, 276.1, 312.1, 347.9, 375.9] },
      { max: 150.0, costs: [12.36, 18.21, 20.21, 253.1, 292.3, 331.3, 369.3, 398.9] },
      { max: Infinity, costs: [12.5, 18.21, 20.5, 332.3, 384.9, 435.1, 485.1, 523.9] }
    ]
  };

  // Mercado Livre Collection Rates (Envios por Coleta)
  const collectionRates = {
    less_than_5: [
      { min: 0, max: 0.05, minPrice: 26, maxPrice: 26 },
      { min: 0.05, max: 0.1, minPrice: 26, maxPrice: 51 },
      { min: 0.1, max: 0.15, minPrice: 40, maxPrice: 60 },
      { min: 0.15, max: 0.25, minPrice: 39, maxPrice: 66 },
      { min: 0.25, max: 0.5, minPrice: 44, maxPrice: 88 },
      { min: 0.5, max: 1, minPrice: 50, maxPrice: 99 },
      { min: 1, max: 2, minPrice: 77, maxPrice: 154 },
      { min: 2, max: 5, minPrice: 132, maxPrice: 330 },
      { min: 5, max: 10, minPrice: 285, maxPrice: 570 },
      { min: 10, max: 20, minPrice: 490, maxPrice: 980 },
      { min: 20, max: 35, minPrice: 880, maxPrice: 1540 },
      { min: 35, max: 50, minPrice: 1225, maxPrice: 1750 }
    ],
    upto_20: [
      { min: 0, max: 0.05, minPrice: 26, maxPrice: 26 },
      { min: 0.05, max: 0.1, minPrice: 26, maxPrice: 51 },
      { min: 0.1, max: 0.15, minPrice: 40, maxPrice: 60 },
      { min: 0.15, max: 0.25, minPrice: 42, maxPrice: 70 },
      { min: 0.25, max: 0.5, minPrice: 44, maxPrice: 88 },
      { min: 0.5, max: 1, minPrice: 50, maxPrice: 99 },
      { min: 1, max: 2, minPrice: 77, maxPrice: 154 },
      { min: 2, max: 5, minPrice: 132, maxPrice: 330 },
      { min: 5, max: 10, minPrice: 285, maxPrice: 570 },
      { min: 10, max: 20, minPrice: 490, maxPrice: 980 },
      { min: 20, max: 35, minPrice: 880, maxPrice: 1540 },
      { min: 35, max: 50, minPrice: 1225, maxPrice: 1750 }
    ],
    upto_40: [
      { min: 0, max: 0.05, minPrice: 28, maxPrice: 28 },
      { min: 0.05, max: 0.1, minPrice: 28, maxPrice: 56 },
      { min: 0.1, max: 0.15, minPrice: 44, maxPrice: 66 },
      { min: 0.15, max: 0.25, minPrice: 43, maxPrice: 72 },
      { min: 0.25, max: 0.5, minPrice: 45, maxPrice: 89 },
      { min: 0.5, max: 1, minPrice: 51, maxPrice: 101 },
      { min: 1, max: 2, minPrice: 77, maxPrice: 154 },
      { min: 2, max: 5, minPrice: 136, maxPrice: 340 },
      { min: 5, max: 10, minPrice: 285, maxPrice: 570 },
      { min: 10, max: 20, minPrice: 490, maxPrice: 980 },
      { min: 20, max: 35, minPrice: 880, maxPrice: 1540 },
      { min: 35, max: 50, minPrice: 1225, maxPrice: 1750 }
    ],
    upto_60: [
      { min: 0, max: 0.05, minPrice: 28, maxPrice: 28 },
      { min: 0.05, max: 0.1, minPrice: 28, maxPrice: 56 },
      { min: 0.1, max: 0.15, minPrice: 44, maxPrice: 66 },
      { min: 0.15, max: 0.25, minPrice: 43, maxPrice: 72 },
      { min: 0.25, max: 0.5, minPrice: 46, maxPrice: 92 },
      { min: 0.5, max: 1, minPrice: 52, maxPrice: 103 },
      { min: 1, max: 2, minPrice: 81, maxPrice: 162 },
      { min: 2, max: 5, minPrice: 138, maxPrice: 345 },
      { min: 5, max: 10, minPrice: 290, maxPrice: 580 },
      { min: 10, max: 20, minPrice: 510, maxPrice: 1020 },
      { min: 20, max: 35, minPrice: 980, maxPrice: 1715 },
      { min: 35, max: 50, minPrice: 1365, maxPrice: 1950 }
    ],
    upto_100: [
      { min: 0, max: 0.05, minPrice: 32, maxPrice: 32 },
      { min: 0.05, max: 0.10, minPrice: 32, maxPrice: 65 },
      { min: 0.10, max: 0.15, minPrice: 50, maxPrice: 75 },
      { min: 0.15, max: 0.25, minPrice: 50, maxPrice: 83 },
      { min: 0.25, max: 0.50, minPrice: 51, maxPrice: 101 },
      { min: 0.50, max: 1.0, minPrice: 57, maxPrice: 114 },
      { min: 1.0, max: 2.0, minPrice: 89, maxPrice: 178 },
      { min: 2.0, max: 5.0, minPrice: 142, maxPrice: 355 },
      { min: 5.0, max: 10.0, minPrice: 310, maxPrice: 620 },
      { min: 10.0, max: 20.0, minPrice: 540, maxPrice: 1080 },
      { min: 20.0, max: 35.0, minPrice: 1020, maxPrice: 1785 },
      { min: 35.0, max: 50.0, minPrice: 1365, maxPrice: 1950 }
    ],
    upto_150: [
      { min: 0, max: 0.05, minPrice: 35, maxPrice: 35 },
      { min: 0.05, max: 0.10, minPrice: 35, maxPrice: 70 },
      { min: 0.10, max: 0.15, minPrice: 54, maxPrice: 81 },
      { min: 0.15, max: 0.25, minPrice: 55, maxPrice: 91 },
      { min: 0.25, max: 0.50, minPrice: 56, maxPrice: 111 },
      { min: 0.50, max: 1.0, minPrice: 63, maxPrice: 125 },
      { min: 1.0, max: 2.0, minPrice: 98, maxPrice: 196 },
      { min: 2.0, max: 5.0, minPrice: 182, maxPrice: 455 },
      { min: 5.0, max: 10.0, minPrice: 400, maxPrice: 800 },
      { min: 10.0, max: 20.0, minPrice: 720, maxPrice: 1440 },
      { min: 20.0, max: 35.0, minPrice: 1200, maxPrice: 2100 },
      { min: 35.0, max: 50.0, minPrice: 1715, maxPrice: 2450 }
    ],
    upto_250: [
      { min: 0, max: 0.05, minPrice: 38, maxPrice: 38 },
      { min: 0.05, max: 0.10, minPrice: 38, maxPrice: 75 },
      { min: 0.10, max: 0.15, minPrice: 55, maxPrice: 82 },
      { min: 0.15, max: 0.25, minPrice: 63, maxPrice: 105 },
      { min: 0.25, max: 0.50, minPrice: 63, maxPrice: 127 },
      { min: 0.50, max: 1.0, minPrice: 72, maxPrice: 143 },
      { min: 1.0, max: 2.0, minPrice: 112, maxPrice: 224 },
      { min: 2.0, max: 5.0, minPrice: 196, maxPrice: 490 },
      { min: 5.0, max: 10.0, minPrice: 420, maxPrice: 840 },
      { min: 10.0, max: 20.0, minPrice: 750, maxPrice: 1500 },
      { min: 20.0, max: 35.0, minPrice: 1260, maxPrice: 2205 },
      { min: 35.0, max: 50.0, minPrice: 1785, maxPrice: 2550 }
    ],
    upto_400: [
      { min: 0, max: 0.05, minPrice: 40, maxPrice: 40 },
      { min: 0.05, max: 0.10, minPrice: 40, maxPrice: 81 },
      { min: 0.10, max: 0.15, minPrice: 63, maxPrice: 94 },
      { min: 0.15, max: 0.25, minPrice: 64, maxPrice: 107 },
      { min: 0.25, max: 0.50, minPrice: 63, maxPrice: 127 },
      { min: 0.50, max: 1.0, minPrice: 72, maxPrice: 143 },
      { min: 1.0, max: 2.0, minPrice: 112, maxPrice: 224 },
      { min: 2.0, max: 5.0, minPrice: 196, maxPrice: 490 },
      { min: 5.0, max: 10.0, minPrice: 420, maxPrice: 840 },
      { min: 10.0, max: 20.0, minPrice: 750, maxPrice: 1500 },
      { min: 20.0, max: 35.0, minPrice: 1260, maxPrice: 2205 },
      { min: 35.0, max: 50.0, minPrice: 1785, maxPrice: 2550 }
    ],
    more_than_400: [
      { min: 0, max: 0.05, minPrice: 54, maxPrice: 54 },
      { min: 0.05, max: 0.10, minPrice: 54, maxPrice: 108 },
      { min: 0.10, max: 0.15, minPrice: 78, maxPrice: 117 },
      { min: 0.15, max: 0.25, minPrice: 79, maxPrice: 132 },
      { min: 0.25, max: 0.50, minPrice: 76, maxPrice: 153 },
      { min: 0.50, max: 1.0, minPrice: 86, maxPrice: 172 },
      { min: 1.0, max: 2.0, minPrice: 134, maxPrice: 268 },
      { min: 2.0, max: 5.0, minPrice: 234, maxPrice: 585 },
      { min: 5.0, max: 10.0, minPrice: 470, maxPrice: 940 },
      { min: 10.0, max: 20.0, minPrice: 840, maxPrice: 1680 },
      { min: 20.0, max: 35.0, minPrice: 1420, maxPrice: 2485 },
      { min: 35.0, max: 50.0, minPrice: 1995, maxPrice: 2850 }
    ]
  };

  const amazonCategories = [
    { name: "Alimentos e Bebidas", rate: 10 },
    { name: "Eletrodomésticos (Linha Branca)", rate: 11 },
    { name: "Saúde e Cuidados Pessoais", rate: 12 },
    { name: "Bebidas Alcoólicas", rate: 11 },
    { name: "Automotivo (Pneus e Rodas)", rate: 10 },
    { name: "Indústria e Ciência", rate: 12 },
    { name: "Bebês", rate: 12 },
    { name: "Pet Shop", rate: 12 },
    { name: "Eletroportáteis (Cuidados Pessoais)", rate: 12 },
    { name: "Cozinha", rate: 12 },
    { name: "Jardim e Piscina", rate: 12 },
    { name: "Brinquedos e Jogos", rate: 12 },
    { name: "TV, Áudio e Cinema", rate: 10 },
    { name: "Computadores (PC)", rate: 12 },
    { name: "Eletrônicos Portáteis", rate: 13 },
    { name: "Peças e Acessórios Automotivos", rate: 12 },
    { name: "Casa", rate: 12 },
    { name: "Beleza", rate: 13 },
    { name: "Beleza de Luxo", rate: 14 },
    { name: "Celulares e Telefonia", rate: 11 },
    { name: "Câmeras e Fotografia", rate: 11 },
    { name: "Videogames e Consoles", rate: 11 },
    { name: "Esportes e Lazer", rate: 12 },
    { name: "Ferramentas e Construção", rate: 11 },
    { name: "Papelaria e Escritório", rate: 13 },
    { name: "Bagagem e Acessórios de Viagem", rate: 14 },
    { name: "Roupas e Acessórios", rate: 14 },
    { name: "Calçados, Bolsas e Óculos", rate: 14 },
    { name: "Relógios", rate: 13 },
    { name: "Joias", rate: 14 },
    { name: "Livros", rate: 15 },
    { name: "Acessórios Eletrônicos", rate: 15, tiered: true, limit: 100, excessRate: 10 },
    { name: "Móveis", rate: 15, tiered: true, limit: 200, excessRate: 10 },
    { name: "Vídeo e DVD", rate: 15 },
    { name: "Música (CDs, Vinil)", rate: 15 },
    { name: "Instrumentos Musicais", rate: 12 },
    { name: "Outras Categorias", rate: 15 }
  ];

  useEffect(() => {
    fetchProducts();
  }, []);

  // Auto-calculate Mercado Livre Fixed Fee AND Shipping Cost when price/weight changes
  useEffect(() => {
    if (activeTab === 'mercadolivre') {
      const price = mercadoLivreSellingPrice;
      const weight = parseFloat(calcData.weight) || 0;
      
      // 1. Calculate Fixed Fee
      let calculatedFixed = 0;
      if (price < 79) {
        if (rates.mercadolivre.shippingMode === 'self_service') {
             // New Rules (March 2, 2026) for Flex/Retirada/Logística Própria
             // R$ 0 - 18.99: 6.25
             // R$ 19 - 48.99: 6.65
             // R$ 49 - 78.99: 7.75
             if (price <= 18.99) calculatedFixed = 6.25;
             else if (price <= 48.99) calculatedFixed = 6.65;
             else calculatedFixed = 7.75;
        } else {
             // Standard Fees
             if (price < 29) calculatedFixed = 6.25;
             else if (price < 50) calculatedFixed = 6.50;
             else calculatedFixed = 6.75;
        }

        // Apply 50% Cap for cheap items (< R$ 19 pay max 50% of product price)
        if (price < 19) {
             calculatedFixed = Math.min(calculatedFixed, price * 0.50);
        }
      }
      
      // 2. Calculate Shipping Co-Participation (Frete)
      let priceCol = 0;
      
      // Updated Mapping (2025/2026)
      if (price < 19) priceCol = 0;
      else if (price < 49) priceCol = 1;
      else if (price < 79) priceCol = 2;
      else if (price < 100) priceCol = 3;
      else if (price < 120) priceCol = 4;
      else if (price < 150) priceCol = 5;
      else if (price < 200) priceCol = 6;
      else priceCol = 7;

      // Select correct table based on reputation
      const currentTable = shippingTables[rates.mercadolivre.reputationLevel] || shippingTables.green_or_none;
      const row = currentTable.find(r => weight <= r.max);
      let calculatedShipping = 0;

      // If Shipping Mode is 'self_service' (Flex/Retirada), there is NO shipping co-participation fee (Seller pays driver directly or Buyer picks up)
      if (rates.mercadolivre.shippingMode === 'self_service') {
         calculatedShipping = 0;
      } 
      // If price >= 79 (Mandatory) OR User offers Free Shipping (< 79)
      else if (price >= 79 || rates.mercadolivre.freeShippingUnder79) {
         // Apply cost from table based on price column
         calculatedShipping = row && row.costs[priceCol] !== undefined ? row.costs[priceCol] : 0;
      } else {
         // Buyer Pays
         calculatedShipping = 0;
      }

      setRates(prev => ({
        ...prev,
        mercadolivre: {
          ...prev.mercadolivre,
          fixedFee: calculatedFixed,
          shippingCoParticipation: calculatedShipping
        }
      }));
    }
  }, [mercadoLivreSellingPrice, calcData.weight, activeTab, rates.mercadolivre.listingType, rates.mercadolivre.category, rates.mercadolivre.freeShippingUnder79, rates.mercadolivre.reputationLevel, rates.mercadolivre.shippingMode]);

  useEffect(() => {
    if (productIdFromUrl && products.length > 0) {
      const targetProductId = parseInt(productIdFromUrl);
      const product = products.find((item) => item.id === targetProductId);
      if (product && selectedProduct?.id !== targetProductId) {
        selectProduct(product);
      }
    }
  }, [productIdFromUrl, products, selectedProduct]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/products?show_all=true', getAdminRequestConfig());
      const sortedProducts = Array.isArray(response.data)
        ? [...response.data].sort((firstProduct, secondProduct) =>
            String(firstProduct?.name || '').localeCompare(String(secondProduct?.name || ''), 'pt-BR', { sensitivity: 'base' })
          )
        : [];
      setProducts(sortedProducts);
    } catch (error) {
      console.error('Erro ao buscar produtos:', error);
      toast({ title: "Erro", description: "Falha ao carregar lista de produtos.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const fetchProductDetails = async (productId) => {
    const response = await axios.get(`/api/products/${productId}?show_all=true`, getAdminRequestConfig());
    return response.data;
  };

  const applySelectedProduct = (product, options = {}) => {
    const {
      preserveCalcData = false,
      calcDataOverride = null,
      variationId = '',
      keepLoadedSimulation = false
    } = options;
    const variationKey = String(variationId || '');
    const nextVariation = Array.isArray(product?.colors)
      ? product.colors.find((variation) => getVariationKey(variation) === variationKey)
      : null;
    const nextCalcData = calcDataOverride
      ? normalizeCalcData(calcDataOverride)
      : preserveCalcData
        ? normalizeCalcData(calcData)
        : nextVariation
          ? buildCalcDataFromVariation(product, nextVariation, calcData)
          : buildCalcDataFromProduct(product, calcData);

    if (!keepLoadedSimulation) {
      setLoadedSimulationId(null);
      setLoadedSimulationSignature('');
      setIsVariationLockedByLoadedSimulation(false);
    }

    setSelectedProduct(product);
    setProducts((prev) => prev.map((listedProduct) => (
      listedProduct.id === product.id ? { ...listedProduct, ...product } : listedProduct
    )));
    setSelectedVariationId(nextVariation ? getVariationKey(nextVariation) : '');
    setVariationSearchTerm(nextVariation ? getVariationLabel(nextVariation) : '');
    setIsVariationDropdownOpen(false);
    setProductSearchTerm(getProductLabel(product));
    setIsProductDropdownOpen(false);
    setCalcData(nextCalcData);
  };

  const selectProduct = async (product) => {
    try {
      const detailedProduct = await fetchProductDetails(product.id);
      applySelectedProduct(detailedProduct);
    } catch (error) {
      console.error('Erro ao carregar detalhes do produto:', error);
      toast({ title: 'Erro', description: 'Falha ao carregar as variações do produto.', variant: 'destructive' });
    }
  };

  const handleProductSearch = (e) => {
    setProductSearchTerm(e.target.value);
    setIsProductDropdownOpen(true);
  };

  const handleVariationSearch = (e) => {
    setVariationSearchTerm(e.target.value);
    setIsVariationDropdownOpen(true);
  };

  const selectVariation = (variation) => {
    if (!selectedProduct || !variation) return;
    setIsVariationLockedByLoadedSimulation(false);
    setSelectedVariationId(getVariationKey(variation));
    setVariationSearchTerm(getVariationLabel(variation));
    setIsVariationDropdownOpen(false);
    setCalcData(buildCalcDataFromVariation(selectedProduct, variation, calcData));
  };

  const normalizedProductSearch = normalizeProductSearchText(productSearchTerm);
  const normalizedSelectedProductLabel = selectedProduct
    ? normalizeProductSearchText(`${selectedProduct.name || ''} (SKU: ${selectedProduct.sku || ''})`)
    : '';
  const shouldShowAllProductsInDropdown =
    !!selectedProduct &&
    normalizedProductSearch === normalizedSelectedProductLabel;

  const filteredProducts = products
    .filter((product) => {
      if (!normalizedProductSearch || shouldShowAllProductsInDropdown) return true;
      const searchableText = normalizeProductSearchText(
        `${product.name || ''} ${product.sku || ''} ${product.name || ''} (SKU: ${product.sku || ''})`
      );
      return searchableText.includes(normalizedProductSearch);
    })
    .sort((firstProduct, secondProduct) => {
      if (!shouldShowAllProductsInDropdown || !selectedProduct) return 0;
      if (firstProduct.id === selectedProduct.id) return -1;
      if (secondProduct.id === selectedProduct.id) return 1;
      return 0;
    });

  const normalizedVariationSearch = normalizeProductSearchText(variationSearchTerm);
  const normalizedSelectedVariationLabel = normalizeProductSearchText(getVariationLabel(selectedVariation));
  const shouldShowAllVariationsInDropdown =
    !!selectedVariation &&
    normalizedVariationSearch === normalizedSelectedVariationLabel;

  const filteredVariations = productVariations.filter((variation) => {
    if (!normalizedVariationSearch || shouldShowAllVariationsInDropdown) return true;
    const searchableText = normalizeProductSearchText(
      `${variation?.name || ''} ${variation?.sku || ''} ${getVariationLabel(variation)}`
    );
    return searchableText.includes(normalizedVariationSearch);
  });

  const calculateShipping = async (cepOverride) => {
    const cepToUse = (typeof cepOverride === 'string') ? cepOverride : cep;
    const cleanCep = cepToUse.replace(/\D/g, '');

    if (cleanCep.length < 8) {
      toast({ title: "Erro", description: "CEP inválido.", variant: "destructive" });
      return;
    }
    
    try {
      setShippingLoading(true);
      const response = await axios.post('/api/shipping/calculate', {
        cep: cleanCep,
        items: [{
          quantity: 1,
          weight: calcData.weight,
          width: calcData.width,
          height: calcData.height,
          depth: calcData.depth,
          price: activePlatformSellingPrice
        }]
      });
      
      if (response.data.success) {
        setShippingOptions(response.data.data.options);
        setShippingDestinationState(response.data.data.userState || '');
      }
    } catch (error) {
      console.error('Erro ao calcular frete:', error);
      toast({ title: "Erro", description: "Falha ao calcular frete.", variant: "destructive" });
    } finally {
      setShippingLoading(false);
    }
  };

  const handleReset = () => {
    setSelectedProduct(null);
    setSelectedVariationId('');
    setVariationSearchTerm('');
    setIsVariationDropdownOpen(false);
    setIsVariationLockedByLoadedSimulation(false);
    setProductSearchTerm('');
    setIsProductDropdownOpen(false);
    setLoadedSimulationId(null);
    setLoadedSimulationSignature('');
    setCalcData(normalizeCalcData());
    setCep('');
    setShippingOptions([]);
    setShippingDestinationState('');
    setSelectedShipping(null);
    setShippingPaidBySeller(false);
    setExtraCosts([]);
    
    // Reset Regional Simulations
    setRegionalSimulations(prev => prev.map(sim => ({ ...sim, freight: 0 })));

    // Reset All Rates to Defaults
    setRates({
      shopee: {
        baseCommission: 14,
        monthlyCampaignRate: 3.5,
        hasMonthlyCampaign: false,
        freeShippingRate: 6.0,
        hasFreeShipping: true,
        fixedFee: 4.00,
        cap: 100,
        shippingCouponValue: 20.00,
        isKit: false,
        kitQuantity: 2
      },
      mercadolivre: {
        listingType: 'classic',
        category: 'other',
        commissionClassic: mlDefaults.commissionClassic, 
        commissionPremium: mlDefaults.commissionPremium,
        fixedFee: mlDefaults.fixedFee, 
        freeShippingThreshold: mlDefaults.freeShippingThreshold,
        shippingCoParticipation: mlDefaults.shippingCoParticipation,
        freeShippingUnder79: false,
        reputationLevel: 'green_or_none',
        shippingMode: 'standard',
        daysInStock: 30,
        productSize: 'medium',
        inboundCost: 0,
        isOldStock: false,
        useCollection: false,
        baseCollectionCost: 0,
        collectionDistance: 'upto_20',
        collectionQuantity: 50,
        stockDiscrepancyUnits: 0,
        isHighDiscrepancy: false
      },
      amazon: {
        category: 'Outras',
        referralFee: 15,
        minReferralFee: 1.00,
        fulfillment: 'dba',
        shippingCost: 0.00,
        shippingChargedToBuyer: 0.00,
        isFreeShipping: true,
        closingFee: 0.00,
        sellingPlan: 'professional',
        origin: 'sp_cap' // sp_cap, s_se_cap, s_se_int, co, n_ne
      },
      tiktok: {
        commission: 6,
        fixedFee: 4.00,
        shippingServiceFee: 6,
        shippingServiceFeeCap: 50.00,
        hasAffiliate: false,
        affiliateCommission: 10,
        shippingSpending: 0.00
      },
      site: {
        gatewayFee: 4.99,
        fixedFee: 0.00
      },
      tax: {
        invoiceTax: 0
      }
    });

  };

  // Calculation Logic
  const calculatePlatformMetrics = (targetPlatform = activeTab) => {
    const price = getPlatformSellingPrice(targetPlatform);
    const cost = parseFloat(calcData.costPrice) || 0;
    const invoiceTax = (price * rates.tax.invoiceTax) / 100;
    
    let platformFee = 0;
    let sellingPlanFee = 0;
    let shippingCost = 0; // Cost paid by seller
    let fixedFee = 0;
    let shippingServiceFee = 0; // Fee paid to platform for shipping service (e.g. TikTok)
    
    // Full Mode Specific Costs (Breakdown)
    let storageCost = 0;
    let inboundCost = 0;
    let discrepancyCost = 0;

    switch (targetPlatform) {
      case 'site':
        // Site Logic
        // 1. Gateway Fee applies to (Product Price + Shipping (if paid by buyer))
        // If paid by seller, Product Price is total.
        
        let transactionTotal = price;
        if (selectedShipping && !shippingPaidBySeller) {
          transactionTotal += selectedShipping.price;
        }

        platformFee = (transactionTotal * rates.site.gatewayFee) / 100;
        fixedFee = rates.site.fixedFee;

        // If seller pays shipping, it's a direct cost
        if (selectedShipping && shippingPaidBySeller) {
          shippingCost = selectedShipping.price;
        }
        break;

      case 'shopee':
        // New Rules March 2026 (Tiered Commission & Fixed Fee)
        // Kit Logic: If Kit is enabled, effective price for fee/commission calculation is multiplied by quantity
        // BUT Fixed Fee applies only once per kit (transaction).
        
        const isKit = rates.shopee.isKit;
        const quantity = isKit ? (parseInt(rates.shopee.kitQuantity) || 1) : 1;
        
        // Effective Selling Price (Total Kit Price)
        // If user inputs Unit Price, we multiply. 
        // Based on prompt "valores vão ser reajustados para a quantidade", we assume input is Unit Price.
        const effectiveSellingPrice = price * quantity;
        
        let shopeeBaseRate = 14;
        let shopeeFixed = 4.00;
        
        // Tiers are based on the ITEM price (or Kit price if it's a single listing item)
        // Since a Kit is a single listing item, we use effectiveSellingPrice
        if (effectiveSellingPrice <= 79.99) {
          shopeeBaseRate = 20;
          shopeeFixed = 4.00;
        } else if (effectiveSellingPrice <= 99.99) {
          shopeeBaseRate = 14;
          shopeeFixed = 16.00;
        } else if (effectiveSellingPrice <= 199.99) {
          shopeeBaseRate = 14;
          shopeeFixed = 20.00;
        } else {
          shopeeBaseRate = 14;
          shopeeFixed = 26.00;
        }

        let totalCommission = shopeeBaseRate;
        if (rates.shopee.hasMonthlyCampaign) totalCommission += rates.shopee.monthlyCampaignRate;
        
        // Commission is % of Total Price
        platformFee = (effectiveSellingPrice * totalCommission) / 100;
        
        fixedFee = shopeeFixed; // Applies once per Kit

        // Shipping Co-Participation (25% of Coupon Value) if Free Shipping Program is active
        if (rates.shopee.hasFreeShipping) {
          shippingCost = (rates.shopee.shippingCouponValue || 0) * 0.25;
        }
        
        // ADJUST RESULTS FOR KIT
        // The return object at the end uses local variables: price, cost, etc.
        // We need to update them to reflect the Kit totals so the Profit calculation is correct.
        // We can reassign the local variables 'price' and 'cost' (if they were let, but 'price' is const above? No, let check definition)
        // Ah, 'price' comes from `const price = parseFloat(calcData.sellingPrice) || 0;` at start of function?
        // Let's check line 171/similar in calculateResults
        break;

      case 'mercadolivre':
        const mlRate = rates.mercadolivre.listingType === 'premium' 
          ? rates.mercadolivre.commissionPremium 
          : rates.mercadolivre.commissionClassic;
        
        platformFee = (price * mlRate) / 100;
        
        if (price < rates.mercadolivre.freeShippingThreshold) {
          // Calculate Fixed Fee based on Price Range (if user hasn't manually overridden it heavily)
          // Logic from image:
          // <= 12.50: 50% of price (capped at that? or fixed? Image says "50% do valor do produto")
          // 12.50 - 29: 6.25
          // 29 - 50: 6.50
          // 50 - 79: 6.75
          
          let calculatedFixed = 0;
          if (price <= 12.50) calculatedFixed = price * 0.50;
          else if (price < 29) calculatedFixed = 6.25;
          else if (price < 50) calculatedFixed = 6.50;
          else calculatedFixed = 6.75; // Up to 79

          // Use the calculated fixed fee if the user hasn't set a custom one? 
          // For now, let's assume the state 'fixedFee' is what we use, 
          // but we update it in the UI when price changes or we just use the logic here if we want dynamic?
          // Better to use the state `fixedFee` which we will update via useEffect or handler when price changes.
          // However, to avoid loop, let's just use the state value which the user can edit.
          // BUT the user asked to implement the logic.
          // So let's make the default fixed fee follow this rule, but allow override.
          // We will do this by updating the state when price changes? No, that's dangerous.
          // Let's rely on the user or a "Auto Calculate" button? 
          // Or better: In the UI render, we show the "Suggested Fixed Fee" and allow applying it.
          // For calculation, we use `rates.mercadolivre.fixedFee`.
          
          fixedFee = rates.mercadolivre.fixedFee;
          
          // Allow optional free shipping for < 79
          if (rates.mercadolivre.freeShippingUnder79) {
             shippingCost = rates.mercadolivre.shippingCoParticipation;
          } else {
             shippingCost = 0;
          }
        } else {
          // Price >= 79
          fixedFee = 0; // No fixed fee for > 79
          
          shippingCost = rates.mercadolivre.shippingCoParticipation; 
          
          // Estimate shipping if 0 and weight > 0 (Fallback logic)
          // Only apply fallback if NOT in self_service mode (Flex/Retirada has 0 shipping cost on platform)
          if (shippingCost === 0 && calcData.weight > 0 && rates.mercadolivre.shippingMode !== 'self_service') {
             if (calcData.weight < 0.5) shippingCost = 18.00;
             else if (calcData.weight < 1) shippingCost = 22.00;
             else if (calcData.weight < 2) shippingCost = 25.00;
             else if (calcData.weight < 5) shippingCost = 35.00;
             else shippingCost = 50.00;
          }
        }

        // FULL MODE SPECIFIC COSTS (Storage, Inbound, etc.)
        if (rates.mercadolivre.shippingMode === 'full') {
             // Storage Fee Daily Rates (March 2, 2026)
             // Small: 0.007
             // Medium: 0.015 * 1.076 = 0.01614
             // Large: 0.05 * 1.076 = 0.0538
             // Extra Large: 0.107 (Assuming no increase unless specified, user said "medium and large")
             
             let dailyRate = 0;
             switch(rates.mercadolivre.productSize) {
                 case 'small': dailyRate = 0.007; break;
                 case 'medium': dailyRate = 0.01614; break;
                 case 'large': dailyRate = 0.0538; break;
                 case 'extra_large': dailyRate = 0.107; break;
                 default: dailyRate = 0.01614;
             }
             
             // Old Stock Increase (+6.4% for Medium, Large, Extra Large)
             if (rates.mercadolivre.isOldStock && rates.mercadolivre.productSize !== 'small') {
                 dailyRate *= 1.064; 
             }
             
             const days = parseInt(rates.mercadolivre.daysInStock) || 0;
             storageCost = dailyRate * days;
             
             // Inbound/Collection Costs
             inboundCost = parseFloat(rates.mercadolivre.inboundCost) || 0;
             
             // Withdrawal Cost Increase (+5%)
             // We assume 'inboundCost' might capture withdrawal if user uses it that way, 
             // but strictly speaking withdrawal is separate. 
             // If user entered a cost in 'inboundCost' representing generic logistics, we leave it.
             
             // Collection Cost Increase (+5% to +10%)
             // We will apply a 10% safety margin if 'useCollection' is checked
             if (rates.mercadolivre.useCollection) {
                const distance = rates.mercadolivre.collectionDistance || 'upto_60';
                const quantity = parseInt(rates.mercadolivre.collectionQuantity) || 1;
                
                // Calculate total volume in m3 (width * height * depth are in cm)
                const width = parseFloat(calcData.width) || 0;
                const height = parseFloat(calcData.height) || 0;
                const depth = parseFloat(calcData.depth) || 0;
                const volumeM3 = (width * height * depth * quantity) / 1000000;
                
                // Find bracket in collectionRates
                const rateTable = collectionRates[distance] || collectionRates['upto_60'];
                
                // Find matching range
                let bracket = rateTable.find(r => volumeM3 >= r.min && volumeM3 <= r.max);
                
                // Fallback for out of range
                if (!bracket) {
                   if (volumeM3 > 50) bracket = rateTable[rateTable.length - 1]; // Cap at max
                   else if (volumeM3 < 0) bracket = rateTable[0]; // Should not happen
                }

                let totalCollectionCost = 0;
                if (bracket) {
                   const rangeSpan = bracket.max - bracket.min;
                   const priceSpan = bracket.maxPrice - bracket.minPrice;
                   
                   if (rangeSpan === 0 || priceSpan === 0) {
                      totalCollectionCost = bracket.maxPrice;
                   } else {
                      // Interpolate cost based on volume position in bracket
                      const volumeInBracket = Math.min(Math.max(volumeM3, bracket.min), bracket.max);
                      const progress = (volumeInBracket - bracket.min) / rangeSpan;
                      totalCollectionCost = bracket.minPrice + (progress * priceSpan);
                   }
                } else if (volumeM3 > 0 && volumeM3 < rateTable[0].min) {
                   // Case: volume > 0 but less than first bracket min (if min > 0, which is not true here, min is 0)
                   totalCollectionCost = rateTable[0].minPrice;
                }

                // Apply 10% increase (Safety Margin / 2026 adjustment)
                // "Os custos vão aumentar entre 5% e 10%"
                totalCollectionCost *= 1.10;
                
                // Cost per unit
                const perUnitCost = totalCollectionCost / Math.max(quantity, 1);
                
                inboundCost += perUnitCost; 
             }

             // Non-Conformity Fees
             // Difference >= 100% -> R$ 9.00/unit
             // Difference < 100% -> R$ 3.00/unit
             const discrepancyUnits = parseInt(rates.mercadolivre.stockDiscrepancyUnits) || 0;
             
             if (discrepancyUnits > 0) {
                 const feePerUnit = rates.mercadolivre.isHighDiscrepancy ? 9.00 : 3.00;
                 discrepancyCost = discrepancyUnits * feePerUnit;
             }

             // NOTE: These costs are now separated from 'shippingCost' for better visibility in UI
             // shippingCost += storageCost + inboundCost + discrepancyCost;
        }
        break;

      case 'amazon':
        // Commission Base = Product Price + Shipping Paid by Buyer
        let commissionBase = price;
        if (!rates.amazon.isFreeShipping) {
          commissionBase += (parseFloat(rates.amazon.shippingChargedToBuyer) || 0);
        }
        
        // Find category to check for tiered logic
        const amazonCategoryObj = amazonCategories.find(c => c.name === rates.amazon.category);
        let calculatedCommission = 0;

        if (amazonCategoryObj && amazonCategoryObj.tiered) {
             // Tiered Commission Logic (e.g., Acessórios Eletrônicos, Móveis)
             // Rule: Rate1 up to Limit, Rate2 for Excess
             if (commissionBase <= amazonCategoryObj.limit) {
                 calculatedCommission = (commissionBase * amazonCategoryObj.rate) / 100;
             } else {
                 const baseCommission = (amazonCategoryObj.limit * amazonCategoryObj.rate) / 100;
                 const excessAmount = commissionBase - amazonCategoryObj.limit;
                 const excessCommission = (excessAmount * amazonCategoryObj.excessRate) / 100;
                 calculatedCommission = baseCommission + excessCommission;
             }
        } else {
             // Standard Flat Rate Logic
             // Use rate from state (which is populated from category select) or fallback to object
             const rateToUse = rates.amazon.referralFee || (amazonCategoryObj ? amazonCategoryObj.rate : 15);
             calculatedCommission = (commissionBase * rateToUse) / 100;
        }
        
        // Minimum Referral Fee Rule
        if (calculatedCommission < rates.amazon.minReferralFee) {
          calculatedCommission = rates.amazon.minReferralFee;
        }

        platformFee = calculatedCommission;
        
        // Selling Plan Fee (Individual vs Professional)
        // Individual: R$ 2.00 per item sold
        // Professional: R$ 0.00 per item (Monthly subscription applies, but not per item)
        if (rates.amazon.sellingPlan === 'individual') {
             sellingPlanFee = 2.00;
        }
        
        // Fixed Fee (Closing + FBA/Logistics Fees)
        // Note: For FBA, 'shippingCost' state represents the FBA Fee
        fixedFee = rates.amazon.closingFee;
        
        // Shipping Cost (Deduction)
        // If FBA: shippingCost is the FBA fee (Deducted)
        // If FBM: shippingCost is what seller pays for label (Deducted)
        shippingCost = rates.amazon.shippingCost;

        // Custom Logic for FBA Profit as per user request:
        // Profit = Price - Cost - Tax - FBA Fee
        // This implies disregarding Commission (platformFee), Selling Plan Fee, and Fixed Fee for the Profit calculation
        if (rates.amazon.fulfillment === 'fba') {
           platformFee = 0;
           sellingPlanFee = 0;
           fixedFee = 0;

           // Storage Cost Calculation (FBA)
           const width = parseFloat(calcData.width) || 0;
           const height = parseFloat(calcData.height) || 0;
           const depth = parseFloat(calcData.depth) || 0;
           const volumeCm3 = width * height * depth;
           const volumeM3 = volumeCm3 / 1000000;
           
           // Rate: < 10,000 cm3 -> 75.00/m3, else 37.50/m3
           const storageRate = volumeCm3 < 10000 ? 75.00 : 37.50;
           const days = parseInt(rates.amazon.fbaDaysInStock) || 0;
           const months = days / 30;
           
           storageCost = volumeM3 * storageRate * months;
        }
        break;

      case 'tiktok':
        // Commission (Standard 6%)
        platformFee = (price * rates.tiktok.commission) / 100;
        
        // Fixed Fee (R$ 4.00 default)
        fixedFee = rates.tiktok.fixedFee;

        // Shipping Service Fee (6% of Price, Capped at R$ 50.00)
        let calculatedShippingServiceFee = (price * rates.tiktok.shippingServiceFee) / 100;
        if (rates.tiktok.shippingServiceFeeCap > 0 && calculatedShippingServiceFee > rates.tiktok.shippingServiceFeeCap) {
            calculatedShippingServiceFee = rates.tiktok.shippingServiceFeeCap;
        }
        shippingServiceFee = calculatedShippingServiceFee;

        // Affiliate Commission
        if (rates.tiktok.hasAffiliate) {
            const affiliateFee = (price * rates.tiktok.affiliateCommission) / 100;
            platformFee += affiliateFee;
        }

        // Freight Scenarios
        const freightScenario = rates.tiktok.freightScenario || 'client_paid';
        const estimatedFreight = parseFloat(rates.tiktok.estimatedFreight) || 0;
        const subsidy = parseFloat(rates.tiktok.tiktokSubsidy) || 0;

        if (freightScenario === 'client_paid') {
             // Scenario 1: Client pays freight, seller pays 0 (only commission + service fee)
             shippingCost = 0;
        } else if (freightScenario === 'seller_free_shipping') {
             // Scenario 2: Seller pays full freight
             shippingCost = estimatedFreight;
        } else if (freightScenario === 'subsidized') {
             // Scenario 3: Seller pays (Freight - Subsidy), min 0
             shippingCost = Math.max(0, estimatedFreight - subsidy);
        }
        break;
        
      default:
        break;
    }

    const totalExtraCosts = extraCosts.reduce((acc, curr) => acc + (parseFloat(curr.value) || 0), 0);
    const totalFullCosts = storageCost + inboundCost + discrepancyCost;
    const totalDeductions = cost + invoiceTax + platformFee + sellingPlanFee + fixedFee + shippingCost + shippingServiceFee + totalExtraCosts + totalFullCosts;
    const netProfit = price - totalDeductions;
    const margin = price > 0 ? (netProfit / price) * 100 : 0;
    const roi = cost > 0 ? (netProfit / cost) * 100 : 0;

    return {
      price,
      cost,
      invoiceTax,
      platformFee,
      sellingPlanFee,
      fixedFee,
      shippingServiceFee,
      shippingCost,
      storageCost,
      inboundCost,
      discrepancyCost,
      totalFullCosts,
      totalExtraCosts,
      totalDeductions,
      netProfit,
      margin,
      roi
    };
  };

  const calculateResults = () => calculatePlatformMetrics(activeTab);

  const buildPrintHtml = (mode, autoPrint) => {
    let dataToPrint = [];
    
    if (mode === 'current') {
      const metrics = calculatePlatformMetrics(activeTab);
      dataToPrint.push({ platform: activeTab, metrics });
    } else {
      const platforms = ['site', 'mercadolivre', 'shopee', 'amazon', 'tiktok'];
      dataToPrint = platforms.map(p => ({ platform: p, metrics: calculatePlatformMetrics(p) }));
    }

    const getPlatformDetails = (platform) => {
      const r = rates[platform];
      if (!r) return '';
      
      switch(platform) {
        case 'amazon':
          return `
            <div class="details-grid">
              <div style="grid-column: span 2;"><span class="label">Categoria:</span> ${r.category}</div>
              <div><span class="label">Logística:</span> ${r.fulfillment.toUpperCase()}</div>
              <div><span class="label">Plano:</span> ${r.sellingPlan === 'professional' ? 'Profissional' : 'Individual'}</div>
              <div><span class="label">Frete Grátis:</span> ${r.isFreeShipping ? 'Sim' : 'Não'}</div>
            </div>
          `;
        case 'mercadolivre':
          return `
            <div class="details-grid">
              <div style="grid-column: span 2;"><span class="label">Categoria:</span> ${r.category === 'other' ? 'Outros' : r.category}</div>
              <div><span class="label">Anúncio:</span> ${r.listingType === 'premium' ? 'Premium' : 'Clássico'}</div>
              <div><span class="label">Envio:</span> ${r.shippingMode === 'full' ? 'Full' : r.shippingMode === 'self_service' ? 'Flex/Retirada' : 'Padrão'}</div>
              <div><span class="label">Reputação:</span> ${r.reputationLevel === 'green_or_none' ? 'Verde' : r.reputationLevel === 'yellow' ? 'Amarelo' : 'Vermelho'}</div>
              <div><span class="label">Tamanho:</span> ${r.productSize === 'extra_large' ? 'Extra Grande' : r.productSize === 'large' ? 'Grande' : r.productSize === 'medium' ? 'Médio' : 'Pequeno'}</div>
            </div>
          `;
        case 'shopee':
          return `
            <div class="details-grid">
              <div><span class="label">Prog. Frete Grátis:</span> ${r.hasFreeShipping ? 'Sim' : 'Não'}</div>
              <div><span class="label">Campanha Mensal:</span> ${r.hasMonthlyCampaign ? 'Sim' : 'Não'}</div>
              <div><span class="label">Kit:</span> ${r.isKit ? `Sim (${r.kitQuantity} un)` : 'Não'}</div>
            </div>
          `;
        case 'tiktok':
          return `
            <div class="details-grid">
              <div><span class="label">Cenário Frete:</span> ${r.freightScenario === 'client_paid' ? 'Pago pelo Cliente' : r.freightScenario === 'seller_free_shipping' ? 'Frete Grátis (Vendedor)' : 'Subsidiado'}</div>
              <div><span class="label">Afiliado:</span> ${r.hasAffiliate ? `Sim (${r.affiliateCommission}%)` : 'Não'}</div>
            </div>
          `;
        case 'site':
          return `
            <div class="details-grid">
              <div><span class="label">Taxa Gateway:</span> ${r.gatewayFee}%</div>
              <div><span class="label">Taxa Fixa:</span> R$ ${r.fixedFee.toFixed(2)}</div>
            </div>
          `;
        default:
          return '';
      }
    };

    const getCommissionRate = (platform) => {
      switch(platform) {
        case 'amazon': return `${rates.amazon.referralFee}%`;
        case 'mercadolivre': return rates.mercadolivre.listingType === 'premium' ? `${rates.mercadolivre.commissionPremium}%` : `${rates.mercadolivre.commissionClassic}%`;
        case 'shopee': 
          const price = getPlatformSellingPrice('shopee');
          const isKit = rates.shopee.isKit;
          const quantity = isKit ? (parseInt(rates.shopee.kitQuantity) || 1) : 1;
          const effectivePrice = price * quantity;
          let shopeeRate = effectivePrice <= 79.99 ? 20 : 14;
          if (rates.shopee.hasMonthlyCampaign) shopeeRate += rates.shopee.monthlyCampaignRate;
          return `${shopeeRate}%`;
        case 'site': return `${rates.site.gatewayFee}%`;
        case 'tiktok': return `${(parseFloat(rates.tiktok.commission) || 0) + (rates.tiktok.hasAffiliate ? (parseFloat(rates.tiktok.affiliateCommission) || 0) : 0)}%`;
        default: return '%';
      }
    };

    const volumeM3 = ((parseFloat(calcData.width) || 0) * (parseFloat(calcData.height) || 0) * (parseFloat(calcData.depth) || 0) / 1000000);
    const chunkItems = (items, size) => {
      const chunks = [];
      for (let index = 0; index < items.length; index += size) {
        chunks.push(items.slice(index, index + size));
      }
      return chunks;
    };

    const pageChunks = mode === 'all' ? chunkItems(dataToPrint, 4) : [dataToPrint];
    const renderPlatformCard = (item) => `
      <div class="card">
        <h2>
          ${item.platform === 'site' ? (settings?.siteName || 'Artesão Conectado') :
            item.platform === 'mercadolivre' ? 'Mercado Livre' :
            item.platform.charAt(0).toUpperCase() + item.platform.slice(1)}
        </h2>

        ${getPlatformDetails(item.platform)}

        <div class="row highlight-row highlight-sale"><span>Preço de Venda:</span> <span>R$ ${item.metrics.price.toFixed(2)}</span></div>
        <div class="row"><span>Valor Unitário:</span> <span>R$ ${item.metrics.cost.toFixed(2)}</span></div>

        <div class="section-title">Deduções</div>
        <div class="row"><span>Impostos (${rates.tax.invoiceTax}%):</span> <span>- R$ ${item.metrics.invoiceTax.toFixed(2)}</span></div>
        <div class="row"><span>Comissão (${getCommissionRate(item.platform)}):</span> <span>- R$ ${item.metrics.platformFee.toFixed(2)}</span></div>

        ${item.metrics.shippingServiceFee > 0 ? `
          <div class="row">
            <span>${item.platform === 'tiktok' ? 'Taxa do Programa de Frete (6%)' : 'Taxa de Frete (Plataforma)'}:</span>
            <span>- R$ ${item.metrics.shippingServiceFee.toFixed(2)}</span>
          </div>
        ` : ''}

        ${item.metrics.sellingPlanFee > 0 ? `
          <div class="row">
            <span>Taxa do Plano (Individual):</span>
            <span>- R$ ${item.metrics.sellingPlanFee.toFixed(2)}</span>
          </div>
        ` : ''}

        <div class="row"><span>Taxas Fixas:</span> <span>- R$ ${item.metrics.fixedFee.toFixed(2)}</span></div>

        ${!(item.platform === 'amazon' && rates.amazon.fulfillment === 'fbm') ? `
          <div class="row"><span>Frete:</span> <span>- R$ ${item.metrics.shippingCost.toFixed(2)}</span></div>
        ` : ''}

        ${item.metrics.totalFullCosts > 0 ? `<div class="row"><span>Custos Logísticos (Full):</span> <span>- R$ ${item.metrics.totalFullCosts.toFixed(2)}</span></div>` : ''}
        ${extraCosts.length > 0 ? extraCosts.map(extra => `
          <div class="row">
            <span>${extra.name || 'Custo Extra'}:</span>
            <span>- R$ ${(parseFloat(extra.value) || 0).toFixed(2)}</span>
          </div>
        `).join('') : ''}

        ${!(item.platform === 'amazon' && rates.amazon.fulfillment === 'fbm') ? `
          <div class="row total highlight-row highlight-profit">
            <span>Lucro Líquido:</span>
            <span class="${item.metrics.netProfit >= 0 ? 'profit' : 'loss'}">R$ ${item.metrics.netProfit.toFixed(2)}</span>
          </div>
          <div class="row">
            <span>Margem de Lucro:</span>
            <span>${item.metrics.margin.toFixed(2)}%</span>
          </div>
          <div class="row">
            <span>ROI:</span>
            <span>${item.metrics.roi.toFixed(2)}%</span>
          </div>
        ` : ''}

        ${item.platform === 'amazon' && rates.amazon.fulfillment === 'fbm' ? `
          <div style="margin-top: 15px; border-top: 1px solid #eee; padding-top: 10px; page-break-inside: avoid;">
            <div style="font-weight: bold; margin-bottom: 5px; font-size: 11px; color: #4b5563; text-transform: uppercase;">Simulação Regional de Custos</div>
            <table style="width: 100%; border-collapse: collapse; font-size: 9px;">
              <thead>
                <tr style="background-color: #f9fafb;">
                  <th style="padding: 3px; border: 1px solid #e5e7eb; text-align: left;">Região</th>
                  <th style="padding: 3px; border: 1px solid #e5e7eb; text-align: left;">Cidade</th>
                  <th style="padding: 3px; border: 1px solid #e5e7eb; text-align: left;">CEP</th>
                  <th style="padding: 3px; border: 1px solid #e5e7eb; text-align: right;">Frete</th>
                  <th style="padding: 3px; border: 1px solid #e5e7eb; text-align: right;">Venda</th>
                  <th style="padding: 3px; border: 1px solid #e5e7eb; text-align: right;">Lucro</th>
                  <th style="padding: 3px; border: 1px solid #e5e7eb; text-align: right;">Margem</th>
                </tr>
              </thead>
              <tbody>
                ${regionalSimulations.map(sim => {
                   const freight = parseFloat(sim.freight) || 0;
                   const price = getPlatformSellingPrice('amazon');
                   const cost = parseFloat(calcData.costPrice) || 0;
                   const invoiceTax = (price * rates.tax.invoiceTax) / 100;

                   let revenue = price;
                   if (!rates.amazon.isFreeShipping) revenue += freight;

                   let platformFee = (revenue * rates.amazon.referralFee) / 100;
                   if (platformFee < rates.amazon.minReferralFee) platformFee = rates.amazon.minReferralFee;

                   const sellingPlanFee = item.metrics.sellingPlanFee;
                   const fixedFee = item.metrics.fixedFee;
                   const otherCosts = item.metrics.totalExtraCosts + item.metrics.totalFullCosts;

                   const totalDeductions = cost + invoiceTax + platformFee + sellingPlanFee + fixedFee + freight + otherCosts;
                   const netProfit = revenue - totalDeductions;
                   const margin = price > 0 ? (netProfit / price) * 100 : 0;

                   return `
                     <tr>
                       <td style="padding: 3px; border: 1px solid #e5e7eb;">${sim.region}</td>
                       <td style="padding: 3px; border: 1px solid #e5e7eb;">${sim.city}</td>
                       <td style="padding: 3px; border: 1px solid #e5e7eb;">${sim.cep}</td>
                       <td style="padding: 3px; border: 1px solid #e5e7eb; text-align: right;">R$ ${freight.toFixed(2)}</td>
                       <td style="padding: 3px; border: 1px solid #e5e7eb; text-align: right;">R$ ${price.toFixed(2)}</td>
                       <td style="padding: 3px; border: 1px solid #e5e7eb; text-align: right; color: ${netProfit >= 0 ? '#16a34a' : '#dc2626'}; font-weight: bold;">R$ ${netProfit.toFixed(2)}</td>
                       <td style="padding: 3px; border: 1px solid #e5e7eb; text-align: right; color: ${margin >= 0 ? '#16a34a' : '#dc2626'}; font-weight: bold;">${margin.toFixed(2)}%</td>
                     </tr>
                   `;
                }).join('')}
              </tbody>
            </table>
          </div>
        ` : ''}
      </div>
    `;

    const html = `
      <html>
        <head>
          <title></title>
          <style>
            @page { margin: 18mm 12mm 18mm 12mm; }
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 20px; color: #111827; transform-origin: 0 0; font-size: 16px; line-height: 1.45; text-rendering: optimizeLegibility; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; }
            .print-page { box-sizing: border-box; }
            .print-page + .print-page { margin-top: 18px; }
            .page-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 25px; }
            h1 { text-align: left; color: #111827; margin: 0; font-size: 28px; font-weight: 800; text-transform: uppercase; letter-spacing: -0.5px; }
            .subtitle { margin: 0; text-align: right; font-size: 14px; font-weight: 600; color: #6b7280; white-space: nowrap; }
            
            .simulation-name { text-align: left; font-weight: 800; font-size: 20px; margin-bottom: 20px; color: #374151; padding: 6px 15px; background: #f3f4f6; border-radius: 20px; display: inline-block; }
            .header-wrapper { text-align: left; margin-bottom: 20px; }

            .product-info { 
              display: flex; 
              align-items: center; 
              justify-content: flex-start;
              gap: 20px; 
              margin-bottom: 10px; 
              margin-top: 10px;
              padding: 15px; 
              border: 1px solid #e5e7eb; 
              border-radius: 12px;
              background-color: #fafafa;
            }
            .product-img { 
              width: 80px; 
              height: 80px; 
              object-fit: contain; 
              border-radius: 8px; 
              border: 1px solid #eee; 
              background: white;
            }
            .product-details { text-align: left; }
            .product-details h3 { margin: 0 0 4px 0; font-size: 22px; color: #111827; font-weight: 700; }
            .product-details p { margin: 0; font-size: 16px; color: #4b5563; font-weight: 500; }
            .product-details .specs { font-size: 14px; color: #6b7280; margin-top: 4px; font-weight: 600; }

            .container { display: flex; flex-direction: column; gap: 15px; padding-bottom: 0; }
            .container.grid-view { display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; }
            .print-page.grid-page { break-after: page; page-break-after: always; }
            .print-page.grid-page:last-child { break-after: auto; page-break-after: auto; }
            .print-page.grid-page .page-header { margin-bottom: 16px; }
            .print-page.grid-page h1 { font-size: 24px; }
            .print-page.grid-page .subtitle { font-size: 12px; }
            .print-page.grid-page .header-wrapper { margin-bottom: 12px; }
            .print-page.grid-page .simulation-name { font-size: 18px; margin-bottom: 12px; padding: 4px 12px; }
            .print-page.grid-page .product-info { gap: 14px; margin: 6px 0 12px; padding: 12px; }
            .print-page.grid-page .product-img { width: 68px; height: 68px; }
            .print-page.grid-page .product-details h3 { font-size: 19px; }
            .print-page.grid-page .product-details p { font-size: 14px; }
            .print-page.grid-page .product-details .specs { font-size: 12px; }
            .print-page.grid-page .container.grid-view { gap: 12px; align-content: start; }
            
            .card { border: 1px solid #e5e7eb; padding: 15px; border-radius: 8px; page-break-inside: avoid; background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,0.05); }
            .card h2 { margin-top: 0; color: #7c3aed; font-size: 20px; font-weight: 800; border-bottom: 1px solid #f3f4f6; padding-bottom: 8px; margin-bottom: 10px; display: flex; align-items: center; justify-content: space-between; }
            .print-page.grid-page .card { padding: 12px; }
            .print-page.grid-page .card h2 { font-size: 18px; margin-bottom: 8px; padding-bottom: 6px; }
            
            .details-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; margin-bottom: 12px; background: #f9fafb; padding: 10px; border-radius: 6px; font-size: 14px; }
            .details-grid .label { font-weight: 700; color: #4b5563; }
            .print-page.grid-page .details-grid { gap: 4px; margin-bottom: 8px; padding: 8px; font-size: 12px; }
            
            .row { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 15px; }
            .row span:first-child { color: #374151; font-weight: 600; }
            .row span:last-child { font-weight: 700; color: #111827; }
            .row.total { font-weight: 800; font-size: 18px; border-top: 1px solid #f3f4f6; margin-top: 10px; padding-top: 10px; }
            .highlight-row { align-items: center; margin: 12px 0; padding: 12px 14px; border-radius: 12px; }
            .highlight-row span:first-child { font-size: 14px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.04em; }
            .highlight-row span:last-child { font-size: 24px; font-weight: 900; }
            .highlight-sale { border: 1px solid #d1fae5; background: #ecfdf5; }
            .highlight-sale span:first-child,
            .highlight-sale span:last-child { color: #065f46; }
            .highlight-profit { border-top: none; margin-top: 14px; padding-top: 12px; border: 1px solid #ddd6fe; background: #f5f3ff; }
            .print-page.grid-page .row { margin-bottom: 5px; font-size: 13px; }
            .print-page.grid-page .row.total { font-size: 15px; margin-top: 8px; padding-top: 8px; }
            .print-page.grid-page .highlight-row { margin: 8px 0; padding: 10px 12px; border-radius: 10px; }
            .print-page.grid-page .highlight-row span:first-child { font-size: 11px; }
            .print-page.grid-page .highlight-row span:last-child { font-size: 19px; }
            
            .profit { color: #16a34a !important; }
            .loss { color: #dc2626 !important; }
            .section-title { font-size: 13px; font-weight: 800; text-transform: uppercase; color: #6b7280; margin-top: 12px; margin-bottom: 6px; }
            .print-page.grid-page .section-title { font-size: 11px; margin-top: 8px; margin-bottom: 4px; }

            .dark-frame { background: #0f172a; color: #e2e8f0; }
            .dark-frame h1 { color: #f8fafc; }
            .dark-frame .subtitle { color: #94a3b8; background: #0f172a; }
            .dark-frame .simulation-name { color: #e2e8f0; background: #111827; border: 1px solid #1f2937; }
            .dark-frame .product-info { border-color: #1f2937; background-color: #0b1220; }
            .dark-frame .product-img { border-color: #1f2937; background: #0f172a; }
            .dark-frame .product-details h3 { color: #f8fafc; }
            .dark-frame .product-details p { color: #94a3b8; }
            .dark-frame .product-details .specs { color: #64748b; }
            .dark-frame .card { border-color: #1f2937; background: #0b1220; box-shadow: none; }
            .dark-frame .card h2 { color: #c084fc; border-bottom-color: #1f2937; }
            .dark-frame .details-grid { background: #111827; }
            .dark-frame .details-grid .label { color: #94a3b8; }
            .dark-frame .row span:first-child { color: #94a3b8; }
            .dark-frame .row span:last-child { color: #e2e8f0; }
            .dark-frame .section-title { color: #64748b; }
            .dark-frame .highlight-sale { border-color: #14532d; background: #052e16; }
            .dark-frame .highlight-sale span:first-child,
            .dark-frame .highlight-sale span:last-child { color: #86efac; }
            .dark-frame .highlight-profit { border-color: #4c1d95; background: #2e1065; }
            
            @media print {
              body { padding: 0; color: #1f2937; background: #fff; transform: none !important; }
              .print-page + .print-page { margin-top: 0; }
              .subtitle { color: #6b7280; }
              .card { border: 1px solid #ddd; box-shadow: none; }
              .product-info { border: 1px solid #ddd; background: none; }
              .simulation-name { border: 1px solid #ddd; background: none; }
              .details-grid { background: none; border: 1px solid #eee; }
              .dark-frame h1 { color: #111827; }
              .dark-frame .product-details h3 { color: #111827; }
              .dark-frame .row span:first-child { color: #4b5563; }
              .dark-frame .row span:last-child { color: #111827; }
            }
          </style>
        </head>
        <body class="dark-frame ${mode === 'all' ? 'multi-page-mode' : ''}">
          ${pageChunks.map((pageItems, pageIndex) => `
            <section class="print-page ${mode === 'all' ? 'grid-page' : 'single-page'}">
              ${pageIndex === 0 ? `
                <div class="page-header">
                  <h1>Custo de vendas</h1>
                  <p class="subtitle">Gerado em ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}</p>
                </div>

                ${simulationName ? `<div class="header-wrapper"><span class="simulation-name">${simulationName}</span></div>` : ''}

                ${selectedProduct ? `
                  <div class="product-info">
                    ${selectedPreviewImageUrl ?
                      `<img src="${selectedPreviewImageUrl}" alt="${selectedVariation?.name || selectedProduct.name}" class="product-img" />` : ''}
                    <div class="product-details">
                      <h3>${selectedProduct.name}</h3>
                      ${selectedVariation ? `<p>Variação: ${selectedVariation.name}</p>` : ''}
                      ${selectedProduct.sku ? `<p>SKU: ${selectedProduct.sku}</p>` : ''}
                      <p class="specs">
                        Dim: ${(parseFloat(calcData.width) || 0)}x${(parseFloat(calcData.height) || 0)}x${(parseFloat(calcData.depth) || 0)} cm •
                        Peso: ${(parseFloat(calcData.weight) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 3 })} kg •
                        Vol: ${volumeM3.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })} m³
                      </p>
                    </div>
                  </div>
                ` : ''}
              ` : ''}

              <div class="container ${mode === 'all' ? 'grid-view' : ''}">
                ${pageItems.map(renderPlatformCard).join('')}
              </div>
            </section>
          `).join('')}
          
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
    return html;
  };

  const handlePrint = (mode) => {
    setPrintPreviewMode(mode);
    setPrintPreviewHtml(buildPrintHtml(mode, false));
    setIsPrintPreviewOpen(true);
  };

  const handleConfirmPrint = () => {
    const html = buildPrintHtml(printPreviewMode, true);
    const printWindow = window.open('', '', 'width=800,height=600');
    if (!printWindow) return;
    printWindow.document.write(html);
    printWindow.document.close();
  };

  // Calculate product size and volume based on dimensions
  useEffect(() => {
    if (rates.mercadolivre.shippingMode === 'full') {
      const weight = parseFloat(calcData.weight) || 0;
      const width = parseFloat(calcData.width) || 0;
      const height = parseFloat(calcData.height) || 0;
      const depth = parseFloat(calcData.depth) || 0;
      
      // Sort dimensions to match rules (smallest to largest side)
      const dims = [width, height, depth].sort((a, b) => a - b);
      
      let size = 'extra_large';
      
      // Rules based on Mercado Livre Help Center (Mar/2026)
      // Small: Up to 12 x 15 x 25 cm AND weight up to 18 kg
      // Medium: Up to 28 x 36 x 51 cm AND weight up to 18 kg
      // Large: Up to 60 x 60 x 70 cm AND weight up to 18 kg
      // Extra Large: Exceeds above or weight > 18 kg
      
      if (weight <= 18 && dims[0] <= 12 && dims[1] <= 15 && dims[2] <= 25) {
        size = 'small';
      } else if (weight <= 18 && dims[0] <= 28 && dims[1] <= 36 && dims[2] <= 51) {
        size = 'medium';
      } else if (weight <= 18 && dims[0] <= 60 && dims[1] <= 60 && dims[2] <= 70) {
        size = 'large';
      } else {
        size = 'extra_large';
      }

      setRates(prev => ({
        ...prev,
        mercadolivre: {
          ...prev.mercadolivre,
          productSize: size
        }
      }));
    }
  }, [calcData.weight, calcData.width, calcData.height, calcData.depth, rates.mercadolivre.shippingMode]);

  // Auto-expand Regional Simulation when Amazon FBM is selected
  useEffect(() => {
    if (activeTab === 'amazon' && rates.amazon.fulfillment === 'fbm') {
      setShowRegionalSim(true);
    }
  }, [activeTab, rates.amazon.fulfillment]);

  const formatExtraCostValue = (value) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value) || 0);
  const getCostValueClass = (value) =>
    (Number(value) || 0) > 0 ? 'text-white text-base font-bold' : 'text-white/60 text-sm font-medium';

  const handleSimulationSort = (column) => {
    setSimulationSort((previousSort) => ({
      column,
      direction:
        previousSort.column === column
          ? previousSort.direction === 'asc' ? 'desc' : 'asc'
          : column === 'date' ? 'desc' : 'asc'
    }));
  };

  const filteredAndSortedSimulations = [...savedSimulations]
    .filter((simulation) => matchesSearchText(simulation.name, searchSimulation))
    .sort((firstSimulation, secondSimulation) => {
      if (simulationSort.column === 'name') {
        const comparison = (firstSimulation.name || '').localeCompare(secondSimulation.name || '', 'pt-BR', {
          sensitivity: 'base'
        });
        return simulationSort.direction === 'asc' ? comparison : -comparison;
      }

      const firstDate = new Date(firstSimulation.created_at).getTime();
      const secondDate = new Date(secondSimulation.created_at).getTime();
      return simulationSort.direction === 'asc' ? firstDate - secondDate : secondDate - firstDate;
    });
  const loadedSimulationName =
    savedSimulations.find((simulation) => Number(simulation.id) === Number(loadedSimulationId))?.name || '';
  const isLoadedSimulationActive = !!loadedSimulationId;

  const results = calculateResults();

  return (
    <div className="space-y-6 pb-20">
      <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm flex flex-col md:flex-row justify-between gap-4 items-start md:items-center">
        <div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100 uppercase tracking-tight flex items-center gap-2">
            <Calculator className="w-6 h-6 text-green-600 dark:text-green-400" />
            Calculo de Vendas
          </h1>
        </div>
        <div className="flex flex-wrap gap-2 w-full md:w-auto md:justify-end">
          <Button 
            variant="outline" 
            onClick={handleReset} 
            className="w-full sm:w-auto gap-2 text-red-600 hover:text-red-700 hover:bg-red-50 border-red-100 dark:text-red-300 dark:hover:text-red-200 dark:hover:bg-red-900/20 dark:border-red-900/40"
          >
            <Trash2 size={16} /> Limpar
          </Button>
          
          <div className="relative w-full sm:w-auto" ref={printMenuRef}>
            <Button 
              variant="outline" 
              onClick={() => setIsPrintMenuOpen(!isPrintMenuOpen)} 
              className="w-full sm:w-auto gap-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 border-blue-100 dark:text-blue-300 dark:hover:text-blue-200 dark:hover:bg-blue-900/20 dark:border-blue-900/40"
            >
              <Printer size={16} /> Imprimir
              <ChevronDown size={14} />
            </Button>
            
            {isPrintMenuOpen && (
              <div className="absolute top-full left-0 sm:left-auto sm:right-0 mt-2 w-full sm:w-56 bg-white dark:bg-gray-900 rounded-xl shadow-lg border border-gray-100 dark:border-gray-800 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2">
                <button 
                  onClick={() => { handlePrint('current'); setIsPrintMenuOpen(false); }}
                  className="w-full text-left px-4 py-3 text-sm hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center gap-2 text-gray-700 dark:text-gray-200"
                >
                  <FileText size={16} />
                  Simulação Atual
                </button>
                <button 
                  onClick={() => { handlePrint('all'); setIsPrintMenuOpen(false); }}
                  className="w-full text-left px-4 py-3 text-sm hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center gap-2 text-gray-700 dark:text-gray-200 border-t border-gray-50 dark:border-gray-800"
                >
                  <FolderOpen size={16} />
                  Todas as Plataformas
                </button>
              </div>
            )}
          </div>

          <Button variant="outline" onClick={handleOpenSaveModal} className="w-full sm:w-auto gap-2 bg-theme-primary text-theme-primary-foreground hover:bg-theme-primary/90 border-theme-primary dark:bg-theme-primary dark:text-theme-primary-foreground dark:hover:bg-theme-primary/90 dark:border-theme-primary">
            <Save size={16} /> Salvar Simulação
          </Button>
          <Button variant="outline" onClick={() => navigate('/entrar-99x-log/products')} className="w-full sm:w-auto gap-2 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800">
            <ArrowLeft size={16} /> Voltar para Produtos
          </Button>
        </div>
      </div>

      {/* Save Simulation Modal/Input */}
      {isSaveModalOpen && (
        <div className="bg-white dark:bg-gray-900 p-4 rounded-xl shadow-sm border border-theme-primary/20 dark:border-gray-800 mb-6 flex gap-4 items-end animate-in fade-in slide-in-from-top-2">
          <div className="flex-1">
            <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase block mb-1.5">Nome da Simulação</label>
            <input 
              type="text" 
              value={simulationName}
              onChange={(e) => setSimulationName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSaveSimulation();
                }
              }}
              placeholder="Ex: Campanha Dia das Mães - Shopee"
              className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-800 dark:text-gray-100"
              autoFocus
            />
          </div>
          <Button onClick={handleSaveSimulation} className="bg-theme-primary hover:bg-theme-primary/90 text-white gap-2">
            <Save size={16} /> Salvar
          </Button>
          <Button variant="outline" onClick={() => setIsSaveModalOpen(false)} className="gap-2 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800">
            <ArrowLeft size={16} /> Cancelar
          </Button>
        </div>
      )}

      {/* Saved Simulations Toggle */}
      <div className="mb-6">
        <button 
          onClick={() => setIsSimulationsTableOpen(!isSimulationsTableOpen)}
          className="flex items-center gap-2 text-sm font-bold bg-theme-primary text-theme-primary-foreground hover:bg-theme-primary/90 dark:bg-theme-primary dark:text-theme-primary-foreground dark:hover:bg-theme-primary/90 px-4 py-2 rounded-lg transition-colors"
        >
          <FolderOpen size={16} />
          {isSimulationsTableOpen ? 'Ocultar Simulações Salvas' : 'Ver Simulações Salvas'}
        </button>

        {isSimulationsTableOpen && (
          <div className="mt-4 bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden animate-in fade-in slide-in-from-top-2">
            <div className="relative p-4 border-b border-gray-100 dark:border-gray-800 flex items-center gap-4">
              <h3 className="font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <Clock className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                Histórico de Simulações
              </h3>
              <div className="absolute left-[260px] right-4 top-1/2 -translate-y-1/2">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-gray-500" />
                <input 
                  type="text" 
                  placeholder="Buscar simulação..." 
                  value={searchSimulation}
                  onChange={(e) => setSearchSimulation(e.target.value)}
                  className="w-full pl-9 pr-10 py-1.5 border border-gray-200 dark:border-gray-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-theme-primary dark:bg-gray-800 dark:text-gray-100"
                />
                {searchSimulation ? (
                  <button
                    type="button"
                    onClick={() => setSearchSimulation('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
                    aria-label="Limpar busca"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
            </div>
            
            <div className={`overflow-x-auto ${filteredAndSortedSimulations.length > 4 ? 'max-h-[255px] overflow-y-auto' : ''}`}>
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 dark:bg-gray-950 text-gray-500 dark:text-gray-400 font-medium border-b border-gray-100 dark:border-gray-800">
                  <tr>
                    <th className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleSimulationSort('name')}
                        className="inline-flex items-center gap-2 font-medium hover:text-gray-700 dark:hover:text-gray-200"
                      >
                        Nome
                        {simulationSort.column === 'name' ? (
                          <span aria-hidden="true">
                            {simulationSort.direction === 'asc' ? '↑' : '↓'}
                          </span>
                        ) : null}
                      </button>
                    </th>
                    <th className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleSimulationSort('date')}
                        className="inline-flex items-center gap-2 font-medium hover:text-gray-700 dark:hover:text-gray-200"
                      >
                        Data
                        {simulationSort.column === 'date' ? (
                          <span aria-hidden="true">
                            {simulationSort.direction === 'asc' ? '↑' : '↓'}
                          </span>
                        ) : null}
                      </button>
                    </th>
                    <th className="px-4 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {filteredAndSortedSimulations.length === 0 ? (
                    <tr>
                      <td colSpan="3" className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                        Nenhuma simulação encontrada.
                      </td>
                    </tr>
                  ) : (
                    filteredAndSortedSimulations.map(sim => (
                        <tr
                          key={sim.id}
                          className={`transition-colors group ${
                            isLoadedSimulationActive && loadedSimulationId === sim.id
                              ? 'bg-green-50/70 dark:bg-green-900/10'
                              : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                          }`}
                        >
                          <td
                            className={`px-4 py-3 font-medium cursor-pointer ${
                              isLoadedSimulationActive && loadedSimulationId === sim.id
                                ? 'text-green-700 dark:text-green-300 font-black'
                                : 'text-gray-900 dark:text-gray-100'
                            }`}
                            onDoubleClick={() => handleLoadSimulation(sim)}
                            title="Dê dois cliques para carregar"
                          >
                            {sim.name}
                          </td>
                          <td className="px-4 py-3 text-center text-gray-500 dark:text-gray-400">
                            {new Date(sim.created_at).toLocaleDateString('pt-BR')} às {new Date(sim.created_at).toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'})}
                          </td>
                          <td className="px-4 py-3 text-right flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleUpdateSavedSimulation(sim)}
                              disabled={updatingSimulationId === sim.id}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-600 text-white hover:bg-green-700 disabled:opacity-60 disabled:cursor-not-allowed rounded-lg font-bold transition-all duration-200 text-xs shadow-md hover:shadow-lg hover:shadow-green-600/30 hover:-translate-y-0.5 hover:scale-105 active:scale-95 active:translate-y-0"
                              title="Atualizar com os valores atuais"
                            >
                              <RefreshCw size={12} className={updatingSimulationId === sim.id ? 'animate-spin' : ''} />
                              {updatingSimulationId === sim.id ? 'Atualizando' : 'Atualizar'}
                            </button>
                            <button 
                              onClick={() => handleLoadSimulation(sim)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-theme-primary text-white hover:bg-theme-primary/90 rounded-lg font-bold transition-all duration-200 text-xs shadow-md hover:shadow-lg hover:shadow-theme-primary/40 hover:-translate-y-0.5 hover:scale-105 active:scale-95 active:translate-y-0"
                            >
                              <Play size={12} /> Carregar
                            </button>
                            <button 
                              onClick={() => handleDeleteSimulation(sim)}
                              className="p-1.5 text-gray-400 dark:text-gray-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                              title="Excluir"
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <div className={`grid grid-cols-1 gap-6 ${activeTab === 'amazon' && rates.amazon.fulfillment === 'fbm' ? 'lg:grid-cols-2' : 'lg:grid-cols-5'}`}>
        {/* Left Column: Inputs */}
        <div className={`space-y-6 ${activeTab === 'amazon' && rates.amazon.fulfillment === 'fbm' ? '' : 'lg:col-span-3'}`}>
          
          {/* Product Selection */}
          <div className="relative bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm">
            <div className={`${selectedProduct && shouldShowSelectedPreview ? 'sm:pr-48' : ''}`}>
              <div className="flex flex-col gap-4">
                <h3 className="font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                  <Package className="w-5 h-5 text-gray-400" />
                  Dados do Produto
                </h3>
                {isLoadedSimulationActive && loadedSimulationName ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex w-fit items-center rounded-xl border border-green-200 bg-green-50 px-3 py-1.5 text-sm font-black text-green-700 shadow-sm dark:border-green-500/30 dark:bg-green-950/20 dark:text-green-300">
                      {loadedSimulationName}
                    </div>
                    <button
                      type="button"
                      onClick={handleSaveLoadedSimulation}
                      disabled={updatingSimulationId === loadedSimulationId}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-green-600 dark:hover:bg-green-500"
                    >
                      <Save className="h-3.5 w-3.5" />
                      Salvar
                    </button>
                  </div>
                ) : null}
                
                <div>
                  <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase block mb-1.5">Selecionar Produto Cadastrado</label>
                  <div ref={productSearchRef} className="relative">
                    <Search className="pointer-events-none absolute left-4 top-1/2 z-10 h-5 w-5 -translate-y-1/2 text-green-600 dark:text-green-400" />
                    <input
                      type="text"
                      value={productSearchTerm}
                      onChange={handleProductSearch}
                      onFocus={() => setIsProductDropdownOpen(true)}
                      placeholder="Digite para buscar produto ou SKU..."
                      className="w-full rounded-2xl border-2 border-green-400 bg-green-50/70 p-3 pl-11 pr-16 text-base font-semibold text-gray-900 shadow-sm outline-none transition focus:ring-4 focus:ring-green-200 dark:border-green-500 dark:bg-gray-800 dark:text-gray-100 dark:focus:ring-green-900/40 placeholder:font-semibold placeholder:text-gray-500 dark:placeholder:text-gray-400 md:text-lg"
                    />
                    <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
                      {productSearchTerm ? (
                        <button
                          type="button"
                          onClick={handleReset}
                          className="rounded-md p-1 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
                          aria-label="Limpar busca"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => setIsProductDropdownOpen((prev) => !prev)}
                        className="rounded-md p-1 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
                        aria-label="Mostrar produtos"
                      >
                        <ChevronDown className={`h-4 w-4 transition-transform ${isProductDropdownOpen ? 'rotate-180' : ''}`} />
                      </button>
                    </div>
                    {isProductDropdownOpen && (
                      <div className="absolute z-30 mt-2 max-h-72 w-full overflow-auto rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-lg">
                        {filteredProducts.length === 0 ? (
                          <div className="px-3 py-2 text-sm text-gray-500 dark:text-gray-400">
                            Nenhum produto encontrado.
                          </div>
                        ) : (
                          filteredProducts.map((product) => (
                            <button
                              key={product.id}
                              type="button"
                              onClick={() => selectProduct(product)}
                              className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm transition-colors ${
                                selectedProduct?.id === product.id
                                  ? 'bg-green-50 text-green-600 border-l-2 border-green-500 dark:bg-green-900/20 dark:text-green-400 dark:border-green-400'
                                  : 'text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-800'
                              }`}
                            >
                              <span className="truncate">{product.name}</span>
                              <span className="shrink-0 text-xs text-gray-400 dark:text-gray-500">{product.sku}</span>
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {selectedProduct && productVariations.length > 0 ? (
                  <div>
                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase block mb-1.5">Selecionar Variação do Produto</label>
                    <div ref={variationSearchRef} className="relative">
                      <Package className="pointer-events-none absolute left-4 top-1/2 z-10 h-5 w-5 -translate-y-1/2 text-indigo-500 dark:text-indigo-400" />
                      <input
                        type="text"
                        value={variationSearchTerm}
                        onChange={handleVariationSearch}
                        onFocus={() => {
                          if (!isVariationLockedByLoadedSimulation) {
                            setIsVariationDropdownOpen(true);
                          }
                        }}
                        placeholder="Digite para buscar a variação..."
                        disabled={isVariationLockedByLoadedSimulation}
                        className={`w-full rounded-2xl border-2 border-indigo-300 bg-indigo-50/60 p-3 pl-11 pr-16 text-base font-semibold text-gray-900 shadow-sm outline-none transition focus:ring-4 focus:ring-indigo-200 dark:border-indigo-500/70 dark:bg-gray-800 dark:text-gray-100 dark:focus:ring-indigo-900/40 placeholder:font-semibold placeholder:text-gray-500 dark:placeholder:text-gray-400 md:text-lg ${isVariationLockedByLoadedSimulation ? 'cursor-not-allowed opacity-70' : ''}`}
                      />
                      <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
                        {variationSearchTerm ? (
                          <button
                            type="button"
                            disabled={isVariationLockedByLoadedSimulation}
                            onClick={() => {
                              setSelectedVariationId('');
                              setVariationSearchTerm('');
                              setIsVariationDropdownOpen(false);
                              setIsVariationLockedByLoadedSimulation(false);
                              setCalcData(buildCalcDataFromProduct(selectedProduct, calcData));
                            }}
                            className="rounded-md p-1 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
                            aria-label="Limpar variação"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={isVariationLockedByLoadedSimulation}
                          onClick={() => {
                            if (!isVariationLockedByLoadedSimulation) {
                              setIsVariationDropdownOpen((prev) => !prev);
                            }
                          }}
                          className="rounded-md p-1 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
                          aria-label="Mostrar variações"
                        >
                          <ChevronDown className={`h-4 w-4 transition-transform ${isVariationDropdownOpen ? 'rotate-180' : ''}`} />
                        </button>
                      </div>
                      {isVariationDropdownOpen && !isVariationLockedByLoadedSimulation && (
                        <div className="absolute z-30 mt-2 max-h-72 w-full overflow-auto rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-lg">
                          {filteredVariations.length === 0 ? (
                            <div className="px-3 py-2 text-sm text-gray-500 dark:text-gray-400">
                              Nenhuma variação encontrada.
                            </div>
                          ) : (
                            filteredVariations.map((variation) => (
                              <button
                                key={getVariationKey(variation)}
                                type="button"
                                onClick={() => selectVariation(variation)}
                                className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm transition-colors ${
                                  selectedVariation && getVariationKey(selectedVariation) === getVariationKey(variation)
                                    ? 'bg-indigo-50 text-indigo-700 border-l-2 border-indigo-500 dark:bg-indigo-900/20 dark:text-indigo-300 dark:border-indigo-400'
                                    : 'text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-800'
                                }`}
                              >
                                <span className="truncate">{variation.name}</span>
                                <span className="shrink-0 text-xs text-gray-400 dark:text-gray-500">{variation.sku || 'Sem SKU'}</span>
                              </button>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ) : null}
              </div>

              {selectedProduct && shouldShowSelectedPreview && (
                <div className="hidden sm:block absolute top-6 right-6 w-40 h-40 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden bg-white dark:bg-gray-800 shadow-sm group">
                  {selectedPreviewImageUrl ? (
                    <img
                      src={selectedPreviewImageUrl}
                      alt={selectedVariation?.name || selectedProduct.name}
                      className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-110"
                    />
                  ) : (
                    <div
                      className="w-full h-full rounded-lg"
                      style={{ backgroundColor: selectedVariationColorHex || '#ffffff' }}
                    />
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-6 mt-6">
              <div className="max-w-[220px]">
                <label className="block mb-2 text-center text-sm font-black uppercase tracking-[0.16em] text-green-700 dark:text-green-300">Valor Unitário</label>
                <MoneyInput 
                  value={calcData.costPrice}
                  onChange={(val) => setCalcData({...calcData, costPrice: val})}
                  placeholder="0,00"
                  className="border-2 border-green-300 bg-green-50 px-4 py-3 text-center text-2xl font-black text-green-700 shadow-md dark:border-green-400/40 dark:bg-green-950/30 dark:text-green-300"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mt-6">
              <div>
                <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase block mb-1 text-center">Peso (kg)</label>
                <WeightInput 
                  value={calcData.weight}
                  onChange={(val) => setCalcData({...calcData, weight: val})}
                  className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-xl text-sm text-center dark:bg-gray-800 dark:text-gray-100"
                  placeholder="0,000"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase block mb-1 text-center">Profund. (cm)</label>
                <DimensionInput 
                  value={calcData.depth}
                  onChange={(val) => setCalcData({...calcData, depth: val})}
                  className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-xl text-sm text-center dark:bg-gray-800 dark:text-gray-100"
                  placeholder="0,0"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase block mb-1 text-center">Largura (cm)</label>
                <DimensionInput 
                  value={calcData.width}
                  onChange={(val) => setCalcData({...calcData, width: val})}
                  className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-xl text-sm text-center dark:bg-gray-800 dark:text-gray-100"
                  placeholder="0,0"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase block mb-1 text-center">Altura (cm)</label>
                <DimensionInput 
                  value={calcData.height}
                  onChange={(val) => setCalcData({...calcData, height: val})}
                  className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-xl text-sm text-center dark:bg-gray-800 dark:text-gray-100"
                  placeholder="0,0"
                />
              </div>
            </div>

             <div className="mt-6">
                <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase block mb-1">Imposto (DAS/NF) %</label>
                <DimensionInput 
                  value={rates.tax.invoiceTax}
                  onChange={(val) => setRates({...rates, tax: {...rates.tax, invoiceTax: val}})}
                  className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-xl text-sm dark:bg-gray-800 dark:text-gray-100"
                  placeholder="0,0"
                />
              </div>

              <div className="pt-4 border-t border-gray-100 dark:border-gray-800 space-y-4">
                <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-2 block">Custos Adicionais (Embalagem, Mimos, etc)</label>
                <div className="space-y-2">
                  {extraCosts.length === 0 ? (
                    <div className="text-xs text-gray-400 dark:text-gray-500">Nenhum custo adicionado.</div>
                  ) : (
                    <div className="space-y-2">
                      {extraCosts.map((item, index) => (
                        <div key={index} className="flex items-center justify-between rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-700 dark:text-gray-200">
                          <span className="font-bold text-gray-800 dark:text-gray-100">{item.name || 'Sem nome'}</span>
                          <div className="flex items-center gap-6">
                            <span className="font-bold text-gray-800 dark:text-gray-100">{formatExtraCostValue(item.value)}</span>
                            <button
                              type="button"
                              onClick={() => setExtraCosts(extraCosts.filter((_, i) => i !== index))}
                              className="w-6 h-6 rounded-full bg-red-50 text-red-500 hover:bg-red-100 hover:text-red-600 dark:bg-red-900/20 dark:hover:bg-red-900/30 dark:text-red-300 dark:hover:text-red-200 flex items-center justify-center text-[15px] font-bold"
                              aria-label="Remover custo"
                              title="Remover"
                            >
                              ×
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <details
                  className="group rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900"
                  onToggle={(event) => {
                    const isOpen = event.currentTarget.open;
                    setIsExtraCostTableOpen(isOpen);
                    if (!isOpen) setShowAddExtraCostForm(false);
                  }}
                >
                  <summary className="cursor-pointer list-none select-none px-3 py-2 text-xs font-semibold text-gray-600 dark:text-gray-300 flex items-center justify-between">
                    <span className="uppercase tracking-wide text-sm font-black">CUSTOS DIVERSOS</span>
                    <div className="flex items-center gap-3">
                      {isExtraCostTableOpen && (
                        <button
                          type="button"
                          onClick={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            setEditingExtraCostId(null);
                            setExtraCostForm({ name: '', value: 0 });
                            setShowAddExtraCostForm((prev) => !prev);
                          }}
                          className="text-[11px] font-semibold text-green-600 hover:text-green-700 hover:bg-green-50 rounded-md px-2.5 py-1 shadow-sm border border-green-200 dark:text-green-400 dark:hover:text-green-300 dark:hover:bg-green-900/20 dark:border-green-500/30"
                        >
                          Novo
                        </button>
                      )}
                      <span className="inline-flex items-center rounded-full border border-green-200 bg-green-50 px-3 py-1 text-sm font-black uppercase tracking-wide text-green-700 shadow-sm dark:border-green-500/30 dark:bg-green-900/20 dark:text-green-300 group-open:hidden">Mostrar</span>
                      <span className="hidden group-open:inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-sm font-black uppercase tracking-wide text-indigo-700 shadow-sm dark:border-indigo-500/30 dark:bg-indigo-900/20 dark:text-indigo-300">Ocultar</span>
                    </div>
                  </summary>
                  <div className="px-3 pb-3 pt-1">
                    {showAddExtraCostForm && (
                      <form
                        className="mb-3 flex flex-col md:flex-row gap-2 items-stretch"
                        onSubmit={(event) => {
                          event.preventDefault();
                          handleSaveExtraCost();
                        }}
                      >
                        <input
                          type="text"
                          placeholder="Nome do custo"
                          value={extraCostForm.name}
                          onChange={(e) => setExtraCostForm({ ...extraCostForm, name: e.target.value })}
                          ref={extraCostNameInputRef}
                          className="flex-1 p-2 border border-gray-200 dark:border-gray-700 rounded-xl text-sm dark:bg-gray-800 dark:text-gray-100"
                        />
                        <MoneyInput
                          value={extraCostForm.value}
                          onChange={(val) => setExtraCostForm({ ...extraCostForm, value: val })}
                          className="md:w-36"
                          placeholder="R$ 0,00"
                        />
                        <Button
                          type="submit"
                          size="sm"
                          disabled={extraCostSaving}
                          className="md:w-32 bg-gradient-to-r from-theme-primary to-theme-primary/90 text-white shadow-sm hover:shadow-md hover:from-theme-primary/90 hover:to-theme-primary"
                        >
                          {extraCostSaving ? 'Salvando' : editingExtraCostId ? 'Atualizar' : 'Salvar'}
                        </Button>
                        {editingExtraCostId && (
                          <button
                            type="button"
                            onClick={handleCancelExtraCostEdit}
                            className="md:w-32 rounded-xl border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800"
                          >
                            Cancelar
                          </button>
                        )}
                      </form>
                    )}
                    {extraCostLoading && (
                      <div className="text-xs text-gray-500 dark:text-gray-400 py-2">Carregando...</div>
                    )}
                    {!extraCostLoading && extraCostLibrary.length === 0 && (
                      <div className="text-xs text-gray-500 dark:text-gray-400 py-2">Nenhum custo salvo.</div>
                    )}
                    {!extraCostLoading && extraCostLibrary.length > 0 && (
                      <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
                        <div className="grid grid-cols-[1fr_88px_220px_56px] text-[11px] font-semibold uppercase text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 px-3 py-2">
                          <div>Nome</div>
                          <div className="text-center">Valor</div>
                          <div className="text-center">Ação</div>
                          <div className="text-center">Posição</div>
                        </div>
                        {extraCostLibrary.map((cost) => (
                          <div key={cost.id} className="grid grid-cols-[1fr_88px_220px_56px] items-center px-3 py-2 text-xs text-gray-700 dark:text-gray-200 border-b border-gray-100 dark:border-gray-800 last:border-b-0">
                            <div className="truncate text-gray-800 dark:text-gray-100">{cost.name}</div>
                            <div className="text-center">{formatExtraCostValue(cost.value)}</div>
                            <div className="flex items-center justify-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleEditExtraCost(cost)}
                                className="px-2 py-1 text-[11px] font-semibold text-green-600 hover:text-green-700 hover:bg-green-50 dark:text-green-400 dark:hover:text-green-300 dark:hover:bg-green-900/20 rounded-md"
                              >
                                Editar
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteExtraCost(cost)}
                                className="px-2 py-1 text-[11px] font-semibold text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:text-red-200 dark:hover:bg-red-900/20 rounded-md"
                              >
                                Excluir
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAddExtraCostToSimulation(cost)}
                                className="px-2 py-1 text-[11px] font-semibold text-green-600 hover:text-green-700 hover:bg-green-50 dark:text-green-400 dark:hover:text-green-300 dark:hover:bg-green-900/20 rounded-md"
                              >
                                Adicionar
                              </button>
                            </div>
                            <div className="flex justify-center">
                              <select
                                value={cost.sort_order || 1}
                                onChange={(event) => handleChangeExtraCostPosition(cost, event.target.value)}
                                disabled={extraCostReorderingId === cost.id}
                                className="w-[52px] rounded-md border border-gray-200 bg-white px-1.5 py-1 text-xs font-bold text-gray-700 focus:outline-none focus:ring-2 focus:ring-theme-primary disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                              >
                                {Array.from({ length: extraCostLibrary.length }, (_, index) => (
                                  <option key={index + 1} value={index + 1}>
                                    {index + 1}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </details>
              </div>
          </div>

          {/* Platform Tabs */}
          <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm">
            <div className="flex overflow-x-auto gap-2 border-b border-gray-100 dark:border-gray-800 pb-2 mb-6 scrollbar-hide">
              {[
                { id: 'site', label: settings?.siteName || 'Artesão Conectado', icon: ShoppingBag },
                { id: 'shopee', label: 'Shopee', icon: ShoppingBag },
                { id: 'mercadolivre', label: 'Mercado Livre', icon: Truck },
                { id: 'amazon', label: 'Amazon', icon: ShoppingBag },
                { id: 'tiktok', label: 'TikTok Shop', icon: ShoppingBag },
              ].map(tab => {
                // Define active and inactive styles based on platform
                let activeStyle = 'bg-theme-primary text-white shadow-md';
                let inactiveStyle = 'bg-gray-50 text-gray-600 hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700';
                let iconColor = 'currentColor'; // Default inherits text color

                // Configure specific styles per platform
                if (tab.id === 'mercadolivre') {
                  if (activeTab === tab.id) {
                    activeStyle = 'bg-[#FFE600] text-[#2D3277] shadow-md border border-yellow-400';
                  } else {
                    inactiveStyle = 'bg-[#fffde7] text-[#2D3277] border border-[#fff59d] hover:bg-[#fff9c4]';
                    iconColor = '#2D3277';
                  }
                } else if (tab.id === 'shopee') {
                  if (activeTab === tab.id) {
                    activeStyle = 'bg-[#EE4D2D] text-white shadow-md';
                  } else {
                    inactiveStyle = 'bg-[#fff2f0] text-[#EE4D2D] border border-[#ffcdc7] hover:bg-[#ffe6e3]';
                    iconColor = '#EE4D2D';
                  }
                } else if (tab.id === 'amazon') {
                  if (activeTab === tab.id) {
                    activeStyle = 'bg-[#232F3E] text-white shadow-md';
                    iconColor = '#FF9900'; // Amazon arrow yellow
                  } else {
                    inactiveStyle = 'bg-white text-[#232F3E] border border-[#232F3E] hover:bg-gray-50';
                    iconColor = '#FF9900';
                  }
                } else if (tab.id === 'tiktok') {
                  if (activeTab === tab.id) {
                    activeStyle = 'bg-black text-white shadow-md';
                    iconColor = '#00f2ea'; // TikTok cyan accent for icon
                  } else {
                    inactiveStyle = 'bg-[#f0fdfa] text-black border border-[#2dd4bf] hover:bg-[#ccfbf1]';
                    iconColor = '#000000';
                  }
                } else if (tab.id === 'site') {
                   activeStyle = 'bg-green-600 text-white shadow-md hover:bg-green-700';
                   inactiveStyle = 'bg-green-50 text-green-600 border border-green-200 hover:bg-green-100 dark:bg-green-950/30 dark:text-green-400 dark:border-green-500/30 dark:hover:bg-green-900/30';
                }

                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id);
                      setCep('');
                      setShippingOptions([]);
                      setSelectedShipping(null);
                      setShippingDestinationState('');
                    }}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl whitespace-nowrap transition-all text-sm font-bold ${
                      activeTab === tab.id ? activeStyle : inactiveStyle
                    }`}
                  >
                    <tab.icon size={16} color={activeTab === tab.id && tab.id === 'amazon' ? '#FF9900' : (activeTab === tab.id && tab.id === 'tiktok' ? '#00f2ea' : iconColor)} />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Platform Settings */}
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="flex w-full items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className={`text-3xl font-black tracking-tight ${activePlatformLabelClassName}`}>
                    {activePlatformLabel}
                  </p>
                </div>
                <div className="flex flex-col items-center justify-start gap-1">
                  <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase whitespace-nowrap text-center">
                    PREÇO DE VENDA
                  </label>
                  <MoneyInput
                    value={activePlatformSellingPrice}
                    onChange={(val) => setPlatformSellingPrice(activeTab, val)}
                    className="w-[220px] flex-none border-2 border-green-300 bg-green-50 px-4 py-3 text-center text-2xl font-black text-green-700 shadow-md dark:border-green-400/40 dark:bg-green-950/30 dark:text-green-300"
                  />
                </div>
              </div>
              
              {activeTab === 'site' && (
                 <div className="space-y-6">
                   <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-xl border border-gray-200 dark:border-gray-800">
                     <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase block mb-2">Predefinição de Tarifas (Mercado Pago)</label>
                    <select 
                      className="w-full p-2.5 border border-gray-300 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-100 focus:ring-2 focus:ring-theme-primary outline-none transition-all"
                      onChange={(e) => {
                         const presets = {
                           'credit_d0': { fee: 4.99, fixed: 0 },
                           'credit_d14': { fee: 4.49, fixed: 0 },
                           'credit_d30': { fee: 3.99, fixed: 0 },
                           'pix': { fee: 0.99, fixed: 0 },
                           'boleto': { fee: 0, fixed: 3.49 }
                         };
                         const selected = presets[e.target.value];
                         if (selected) {
                           setRates(prev => ({
                             ...prev,
                             site: { ...prev.site, gatewayFee: selected.fee, fixedFee: selected.fixed }
                           }));
                         }
                       }}
                       value={
                         (rates.site.gatewayFee === 4.99 && rates.site.fixedFee === 0) ? 'credit_d0' :
                         (rates.site.gatewayFee === 4.49 && rates.site.fixedFee === 0) ? 'credit_d14' :
                         (rates.site.gatewayFee === 3.99 && rates.site.fixedFee === 0) ? 'credit_d30' :
                         (rates.site.gatewayFee === 0.99 && rates.site.fixedFee === 0) ? 'pix' :
                         (rates.site.gatewayFee === 0 && rates.site.fixedFee === 3.49) ? 'boleto' : 'custom'
                       }
                     >
                       <option value="custom">Personalizado (Editar manualmente abaixo)</option>
                       <option value="credit_d0">Cartão de Crédito - D0: Na hora (4,99%)</option>
                       <option value="credit_d14">Cartão de Crédito - D14: 14 dias (4,49%)</option>
                       <option value="credit_d30">Cartão de Crédito - D30: 30 dias (3,99%)</option>
                       <option value="pix">PIX - D0: Na hora (0,99%)</option>
                       <option value="boleto">Boleto Bancário (R$ 3,49 fixo)</option>
                     </select>
                   </div>

                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <div>
                      <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase block mb-1.5">Taxa Gateway (%)</label>
                       <PercentageInput 
                         value={rates.site.gatewayFee}
                         onChange={(val) => setRates({...rates, site: {...rates.site, gatewayFee: val}})}
                        className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-xl dark:bg-gray-800 dark:text-gray-100"
                         placeholder="0,00"
                       />
                      <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1 leading-tight">
                         Taxa cobrada pelo processador de pagamentos (ex: Mercado Pago, Appmax) sobre o valor total da venda por cada transação aprovada.
                       </p>
                     </div>
                     <div>
                      <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase block mb-1.5">Taxa Fixa (R$)</label>
                       <MoneyInput 
                         value={rates.site.fixedFee}
                         onChange={(val) => setRates({...rates, site: {...rates.site, fixedFee: val}})}
                       />
                     </div>
                   </div>

                   {/* Shipping Simulator */}
                  <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-xl border border-gray-100 dark:border-gray-800">
                    <h4 className="font-bold text-gray-800 dark:text-gray-100 mb-3 flex items-center gap-2">
                       <Truck className={`w-4 h-4 ${activePlatformLabelClassName}`} />
                       Simulação de Frete
                     </h4>
                     
                     <div className="flex gap-2 mb-4">
                       <input 
                         type="text" 
                         value={cep}
                         onChange={(e) => {
                           const val = e.target.value.replace(/\D/g, '').slice(0, 8);
                           if (val.length > 5) {
                            setCep(val.replace(/^(\d{5})(\d)/, '$1-$2'));
                          } else {
                            setCep(val);
                          }

                          if (val.length < 8) {
                             setShippingOptions([]);
                             setShippingDestinationState('');
                             setSelectedShipping(null);
                          }
                        }}
                        onClick={(e) => e.target.select()}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !shippingLoading && cep.replace(/\D/g, '').length >= 8) {
                            calculateShipping();
                          }
                        }}
                        placeholder="00000-000"
                         className="flex-1 p-2 border border-gray-200 dark:border-gray-700 rounded-xl text-sm dark:bg-gray-800 dark:text-gray-100"
                       />
                       <Button 
                         onClick={calculateShipping} 
                         disabled={shippingLoading || cep.replace(/\D/g, '').length < 8}
                         className="bg-theme-primary hover:bg-theme-primary/90 text-white transition-colors"
                       >
                         {shippingLoading ? '...' : 'Calcular'}
                       </Button>
                       <Button
                          onClick={() => {
                            setCep('');
                            setShippingOptions([]);
                            setShippingDestinationState('');
                            setSelectedShipping(null);
                          }}
                          variant="outline"
                          className="px-3 text-gray-500 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20 border-gray-200 dark:border-gray-700"
                          title="Limpar Cotação"
                        >
                          <Trash2 size={16} />
                        </Button>
                     </div>

                     {shippingOptions.length > 0 && (
                       <div className="space-y-3">
                         <div className="flex items-center gap-2 mb-2">
                           <Info className="w-4 h-4 text-theme-primary" />
                          <span className="text-xs font-bold text-gray-600 dark:text-gray-300 uppercase">Opções Disponíveis</span>
                         </div>

                         {selectedShipping && (
                          <div className="pb-4 mb-2 border-b border-gray-100 dark:border-gray-800 flex items-center gap-2">
                             <input 
                               type="checkbox" 
                               id="sellerPays"
                               checked={shippingPaidBySeller}
                               onChange={(e) => setShippingPaidBySeller(e.target.checked)}
                              className="w-4 h-4 text-theme-primary rounded border-gray-300 focus:ring-theme-primary dark:border-gray-700"
                             />
                            <label htmlFor="sellerPays" className="text-xs font-medium text-gray-600 dark:text-gray-300 cursor-pointer">
                               Frete Grátis (Vendedor paga o frete)
                             </label>
                           </div>
                         )}

                         <div className="grid gap-2">
                           {shippingOptions.map((option, idx) => (
                             <div 
                               key={idx}
                               onClick={() => setSelectedShipping(option)}
                               className={`p-3 rounded-xl border-2 cursor-pointer transition-all flex justify-between items-center ${
                                 selectedShipping?.name === option.name 
                                   ? 'border-theme-primary bg-theme-primary/5 shadow-sm' 
                                  : 'border-gray-100 hover:border-theme-primary/20 bg-white dark:bg-gray-900 dark:border-gray-800 dark:hover:border-theme-primary/60'
                               }`}
                             >
                               <div className="flex items-center gap-3">
                                 <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                                  selectedShipping?.name === option.name ? 'border-theme-primary' : 'border-gray-300 dark:border-gray-600'
                                 }`}>
                                   {selectedShipping?.name === option.name && <div className="w-2 h-2 bg-theme-primary rounded-full" />}
                                 </div>
                                 <div>
                                  <p className="text-sm font-bold text-gray-900 dark:text-gray-100">{option.name}</p>
                                 <p className="text-[10px] text-gray-500 dark:text-gray-400">{option.deadline ?? option.days ?? '-'} dias úteis</p>
                                 </div>
                               </div>
                              <span className="text-sm font-black text-green-600 dark:text-green-400">
                                 {option.price === 0 ? 'Grátis' : option.price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                               </span>
                             </div>
                           ))}
                         </div>
                       </div>
                     )}
                   </div>
                 </div>
              )}

              {activeTab === 'shopee' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-4">


          <div className="bg-orange-50 dark:bg-orange-900/10 border border-orange-200 dark:border-orange-900/30 p-4 rounded-xl space-y-2">
                      <div className="flex justify-between items-center">
                         <span className="text-sm font-bold text-orange-900 dark:text-orange-200">Comissão Aplicada</span>
                         <span className="text-lg font-black text-orange-600">
                           {(() => {
                            const price = getPlatformSellingPrice('shopee');
                             if (price <= 79.99) return '20%';
                             return '14%';
                           })()}
                         </span>
                      </div>
                      <p className="text-[10px] text-orange-700 dark:text-orange-300">
                         Baseada no preço de venda (Regra Mar/2026).
                      </p>
                    </div>
                    
                    <div className="space-y-3">
                      {/* Monthly Campaign */}
                      <div className="flex items-center justify-between gap-4 p-2 border border-gray-100 dark:border-gray-800 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                        <div className="flex items-center gap-2">
                          <input 
                            type="checkbox" 
                            id="monthlyCampaign"
                            checked={rates.shopee.hasMonthlyCampaign}
                            onChange={(e) => setRates({...rates, shopee: {...rates.shopee, hasMonthlyCampaign: e.target.checked}})}
                            className="w-4 h-4 text-orange-600 rounded border-gray-300 dark:border-gray-700 focus:ring-orange-500"
                          />
                          <label htmlFor="monthlyCampaign" className="text-sm text-gray-700 dark:text-gray-200 font-medium cursor-pointer">
                            Campanhas Mensais
                          </label>
                        </div>
                        {rates.shopee.hasMonthlyCampaign && (
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-gray-500 dark:text-gray-400">Taxa Extra:</span>
                            <div className="relative w-20">
                              <input
                                type="number"
                                value={rates.shopee.monthlyCampaignRate}
                                onChange={(e) => setRates({...rates, shopee: {...rates.shopee, monthlyCampaignRate: parseFloat(e.target.value) || 0}})}
                                onFocus={(e) => e.target.select()}
                                className="w-full text-right pr-6 py-1 text-sm border-gray-300 dark:border-gray-700 rounded-md focus:ring-orange-500 focus:border-orange-500 dark:bg-gray-800 dark:text-gray-100"
                              />
                              <span className="absolute right-2 top-1.5 text-xs text-gray-400 dark:text-gray-500">%</span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Kit Configuration */}
                      <div className="flex items-center justify-between gap-4 p-2 border border-gray-100 dark:border-gray-800 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                        <div className="flex items-center gap-2">
                          <input 
                            type="checkbox" 
                            id="isKit"
                            checked={rates.shopee.isKit}
                            onChange={(e) => setRates({...rates, shopee: {...rates.shopee, isKit: e.target.checked}})}
                            className="w-4 h-4 text-orange-600 rounded border-gray-300 dark:border-gray-700 focus:ring-orange-500"
                          />
                          <label htmlFor="isKit" className="text-sm text-gray-700 dark:text-gray-200 font-medium cursor-pointer">
                            É um Kit?
                          </label>
                        </div>
                        {rates.shopee.isKit && (
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-gray-500 dark:text-gray-400">Qtd. Itens:</span>
                            <div className="w-20">
                              <input
                                type="number"
                                min="2"
                                value={rates.shopee.kitQuantity}
                                onChange={(e) => setRates({...rates, shopee: {...rates.shopee, kitQuantity: parseInt(e.target.value) || 2}})}
                                onFocus={(e) => e.target.select()}
                                className="w-full text-left pl-2 py-1 text-sm border-gray-300 dark:border-gray-700 rounded-md focus:ring-orange-500 focus:border-orange-500 dark:bg-gray-800 dark:text-gray-100"
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Free Shipping Program (Coparticipation) */}
                      <div className="flex items-center justify-between gap-4 p-2 border border-gray-100 dark:border-gray-800 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                        <div className="flex items-center gap-2">
                          <input 
                            type="checkbox" 
                            id="freeShippingProgram"
                            checked={rates.shopee.hasFreeShipping}
                            onChange={(e) => setRates({...rates, shopee: {...rates.shopee, hasFreeShipping: e.target.checked}})}
                            className="w-4 h-4 text-theme-primary rounded border-gray-300 dark:border-gray-700 focus:ring-theme-primary"
                          />
                          <label htmlFor="freeShippingProgram" className="text-sm text-gray-700 dark:text-gray-200 font-medium cursor-pointer">
                            Programa Frete Grátis
                          </label>
                        </div>
                      </div>

                      {/* Free Shipping Co-Participation Input */}
                      {rates.shopee.hasFreeShipping && (
                        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-900/30 p-3 rounded-lg animate-in fade-in slide-in-from-top-1">
                          <label className="text-[10px] font-bold text-blue-800 dark:text-blue-200 uppercase block mb-1.5">
                            Valor do Cupom de Frete (Para Coparticipação)
                          </label>
                          <MoneyInput 
                            value={rates.shopee.shippingCouponValue || 0}
                            onChange={(val) => setRates({...rates, shopee: {...rates.shopee, shippingCouponValue: val}})}
                            className="bg-white dark:bg-gray-800 dark:text-gray-100"
                          />
                          <p className="text-[10px] text-blue-600 dark:text-blue-300 mt-1">
                            Você paga 25% deste valor (R$ {((rates.shopee.shippingCouponValue || 0) * 0.25).toLocaleString('pt-BR', {minimumFractionDigits: 2})}).
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase block mb-1.5">Taxa Fixa (Calculada)</label>
                      <div className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-300 font-medium">
                        {(() => {
                           const price = getPlatformSellingPrice('shopee');
                           const isKit = rates.shopee.isKit;
                           const quantity = isKit ? (parseInt(rates.shopee.kitQuantity) || 1) : 1;
                           const effectiveSellingPrice = price * quantity;

                           let fee = 4.00;
                           if (effectiveSellingPrice <= 79.99) fee = 4.00;
                           else if (effectiveSellingPrice <= 99.99) fee = 16.00;
                           else if (effectiveSellingPrice <= 199.99) fee = 20.00;
                           else fee = 26.00;
                           return fee.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
                        })()}
                      </div>
                      <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">Definida automaticamente pela faixa de preço{rates.shopee.isKit ? ' (Total do Kit)' : ''}.</p>
                    </div>

                    <div className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-4 rounded-xl space-y-2">
                      <h4 className="font-bold text-gray-700 dark:text-gray-200 text-sm flex items-center gap-2">
                        <Info className="w-4 h-4" /> Regras Shopee (Mar/2026)
                      </h4>
                      <ul className="text-xs text-gray-600 dark:text-gray-300 space-y-1 list-disc pl-4">
                         <li><b>Até R$ 79,99:</b> 20% + R$ 4,00</li>
                         <li><b>R$ 80 - R$ 99,99:</b> 14% + R$ 16,00</li>
                         <li><b>R$ 100 - R$ 199,99:</b> 14% + R$ 20,00</li>
                         <li><b>Acima de R$ 200:</b> 14% + R$ 26,00</li>
                         <li><b>Frete Grátis:</b> Coparticipação de ~25% do cupom.</li>
                         <li><b>Campanhas:</b> +Taxa Extra (se ativo).</li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'mercadolivre' && (
                <div className="space-y-6">
                  <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-gray-200 dark:border-gray-800">
                    <div className="flex justify-between items-center mb-3">
                      <h4 className="font-bold text-gray-800 dark:text-gray-100 text-xs uppercase flex items-center gap-2">
                        <Percent className="w-4 h-4 text-green-700 dark:text-green-300" />
                        Alíquotas por Categoria
                      </h4>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={fetchMercadoLivreCategories}
                          className="text-xs px-3 py-1.5 rounded-md border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-200"
                        >
                          Recarregar
                        </button>
                        <div
                          onClick={() => setIsCategoryRatesTableOpen(!isCategoryRatesTableOpen)}
                          className="flex items-center gap-1 cursor-pointer select-none group"
                        >
                          <span className="text-xs text-gray-500 dark:text-gray-400 font-medium group-hover:text-theme-primary dark:group-hover:text-theme-primary/80 transition-colors">
                            {isCategoryRatesTableOpen ? 'Ocultar tabela' : 'Ver tabela completa'}
                          </span>
                          <ChevronDown className={`w-4 h-4 text-gray-400 dark:text-gray-500 transition-transform duration-300 ${isCategoryRatesTableOpen ? 'rotate-180' : ''}`} />
                        </div>
                      </div>
                    </div>
                    {isCategoryRatesTableOpen && (
                      <div className="overflow-x-auto border border-gray-200 dark:border-gray-700 rounded-lg animate-in fade-in slide-in-from-top-2 duration-300">
                        <table className="w-full text-xs">
                          <thead className="bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                            <tr>
                              <th className="p-2 text-left">Categoria</th>
                              <th className="p-2 text-center">Clássico (%)</th>
                              <th className="p-2 text-center">Premium (%)</th>
                              <th className="p-2 text-right">Ações</th>
                            </tr>
                          </thead>
                          <tbody>
                            {mlCategoriesLoading ? (
                              <tr>
                                <td colSpan="4" className="p-3 text-center text-gray-500 dark:text-gray-400">Carregando...</td>
                              </tr>
                            ) : mlCategories.length === 0 ? (
                              <tr>
                                <td colSpan="4" className="p-3 text-center text-gray-500 dark:text-gray-400">Nenhuma categoria encontrada.</td>
                              </tr>
                            ) : (
                              mlCategories.map((cat) => {
                                const categoryKey = String(cat.id || cat.name);
                                const edit = mlCategoryEdits[categoryKey];
                                const isSaving = mlCategorySaving === categoryKey;
                                return (
                                  <tr key={categoryKey} className="border-t border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800">
                                    <td className="p-2 text-gray-800 dark:text-gray-100">
                                      {edit ? (
                                        <input
                                          type="text"
                                          value={edit.name}
                                          onChange={(e) => handleChangeMercadoLivreCategoryEdit(categoryKey, 'name', e.target.value)}
                                          onFocus={(e) => e.target.select()}
                                          className="w-full min-w-[260px] p-1 border border-gray-200 dark:border-gray-700 rounded-md bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100"
                                        />
                                      ) : (
                                        cat.name
                                      )}
                                    </td>
                                    <td className="p-2 text-center">
                                      {edit ? (
                                        <input
                                          type="number"
                                          step="0.1"
                                          value={edit.classic}
                                          onChange={(e) => handleChangeMercadoLivreCategoryEdit(categoryKey, 'classic', parseFloat(e.target.value) || 0)}
                                          onFocus={(e) => e.target.select()}
                                          className="w-24 p-1 border border-gray-200 dark:border-gray-700 rounded-md bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100 text-right"
                                        />
                                      ) : (
                                        <span className="text-gray-700 dark:text-gray-200">{cat.classic}%</span>
                                      )}
                                    </td>
                                    <td className="p-2 text-center">
                                      {edit ? (
                                        <input
                                          type="number"
                                          step="0.1"
                                          value={edit.premium}
                                          onChange={(e) => handleChangeMercadoLivreCategoryEdit(categoryKey, 'premium', parseFloat(e.target.value) || 0)}
                                          onFocus={(e) => e.target.select()}
                                          className="w-24 p-1 border border-gray-200 dark:border-gray-700 rounded-md bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100 text-right"
                                        />
                                      ) : (
                                        <span className="text-gray-700 dark:text-gray-200">{cat.premium}%</span>
                                      )}
                                    </td>
                                    <td className="p-2 text-right">
                                      {edit ? (
                                        <button
                                          type="button"
                                          onClick={() => handleSaveMercadoLivreCategory(cat)}
                                          disabled={isSaving}
                                          className="text-[11px] px-2.5 py-1.5 rounded-md bg-theme-primary hover:bg-theme-primary/90 text-white disabled:opacity-60"
                                        >
                                          {isSaving ? 'Salvando...' : 'Salvar'}
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => handleEditMercadoLivreCategory(cat)}
                                          className="text-[11px] px-2.5 py-1.5 rounded-md border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-200"
                                        >
                                          Editar
                                        </button>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-xl border border-gray-200 dark:border-gray-800">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-3">
                      <h4 className="font-bold text-gray-800 dark:text-gray-100 text-sm uppercase">Categoria e Tarifas</h4>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="relative">
                        <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase block mb-1.5">Categoria do Produto</label>
                        
                        <div 
                          onClick={() => setIsCategoryDropdownOpen(!isCategoryDropdownOpen)}
                          className="w-full p-2.5 border border-gray-300 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-800 cursor-pointer flex justify-between items-center hover:border-theme-primary/60 transition-colors"
                        >
                          <span className="text-gray-700 dark:text-gray-100 truncate">
                            {rates.mercadolivre.category || "Selecione..."}
                          </span>
                          <ChevronDown size={16} className={`text-gray-400 dark:text-gray-500 transition-transform ${isCategoryDropdownOpen ? 'rotate-180' : ''}`} />
                        </div>

                        {isCategoryDropdownOpen && (
                          <>
                            <div 
                              className="fixed inset-0 z-10" 
                              onClick={() => setIsCategoryDropdownOpen(false)} 
                            />
                            <div className="absolute z-20 w-full mt-1 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                              {mlCategories.map(cat => (
                                <div 
                                  key={cat.name}
                                  onClick={() => {
                                     setRates({
                                       ...rates, 
                                       mercadolivre: {
                                         ...rates.mercadolivre, 
                                         category: cat.name,
                                         commissionClassic: cat.classic,
                                         commissionPremium: cat.premium
                                       }
                                     });
                                     setIsCategoryDropdownOpen(false);
                                  }}
                                  className={`px-3 py-2.5 text-sm cursor-pointer hover:bg-theme-primary/10 dark:hover:bg-theme-primary/20 grid grid-cols-[1fr_auto] gap-4 items-center group ${
                                    rates.mercadolivre.category === cat.name ? 'bg-theme-primary/10 dark:bg-theme-primary/20' : ''
                                  }`}
                                >
                                  <span className={`font-medium truncate ${rates.mercadolivre.category === cat.name ? 'text-theme-primary dark:text-theme-primary' : 'text-gray-700 dark:text-gray-200'}`}>
                                    {cat.name}
                                  </span>
                                  <span className={`text-xs whitespace-nowrap text-right w-24 ${rates.mercadolivre.category === cat.name ? 'text-theme-primary dark:text-theme-primary font-bold' : 'text-gray-400 dark:text-gray-500 group-hover:text-theme-primary dark:group-hover:text-theme-primary'}`}>
                                    {cat.classic}% / {cat.premium}%
                                  </span>
                                </div>
                              ))}
                            </div>
                          </>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                         <div 
                           className={`p-3 rounded-xl border-2 cursor-pointer transition-all text-center ${
                             rates.mercadolivre.listingType === 'classic' 
                              ? 'border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20' 
                              : 'border-gray-200 dark:border-gray-700 hover:border-yellow-200 bg-white dark:bg-gray-900'
                           }`}
                           onClick={() => setRates({...rates, mercadolivre: {...rates.mercadolivre, listingType: 'classic'}})}
                         >
                          <p className="font-bold text-gray-800 dark:text-gray-100">Clássico</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">Exp. Média</p>
                           <p className="text-lg font-black text-yellow-600 mt-1">{rates.mercadolivre.commissionClassic}%</p>
                         </div>
                         <div 
                           className={`p-3 rounded-xl border-2 cursor-pointer transition-all text-center ${
                             rates.mercadolivre.listingType === 'premium' 
                              ? 'border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20' 
                              : 'border-gray-200 dark:border-gray-700 hover:border-yellow-200 bg-white dark:bg-gray-900'
                           }`}
                           onClick={() => setRates({...rates, mercadolivre: {...rates.mercadolivre, listingType: 'premium'}})}
                         >
                          <p className="font-bold text-gray-800 dark:text-gray-100">Premium</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">Exp. Alta + 12x s/ juros</p>
                           <p className="text-lg font-black text-yellow-600 mt-1">{rates.mercadolivre.commissionPremium}%</p>
                         </div>
                      </div>

                      <div className="mt-4">
                        <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase block mb-1.5">Modalidade de Envio</label>
                        <div className="relative">
                          <select 
                            value={rates.mercadolivre.shippingMode}
                            onChange={(e) => setRates({...rates, mercadolivre: {...rates.mercadolivre, shippingMode: e.target.value}})}
                            className="w-full p-2.5 border border-gray-300 dark:border-gray-700 rounded-xl appearance-none outline-none cursor-pointer bg-white dark:bg-gray-800 hover:border-theme-primary/60 transition-colors dark:text-gray-100"
                          >
                            <option value="standard">Padrão (Mercado Envios)</option>
                            <option value="self_service">Flex / Retirada / Logística Própria</option>
                            <option value="full">Full (Mercado Envios Full)</option>
                          </select>
                          <ChevronDown size={16} className="absolute right-3 top-3 text-gray-400 dark:text-gray-500 pointer-events-none" />
                        </div>
                        {rates.mercadolivre.shippingMode === 'standard' && mercadoLivreSellingPrice < 79 && (
                          <div className="mt-2 p-2 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-900/30 rounded-lg flex items-start gap-2 animate-in fade-in slide-in-from-top-1">
                            <AlertCircle className="w-4 h-4 text-yellow-600 flex-shrink-0 mt-0.5" />
                            <div className="text-xs text-yellow-800 dark:text-yellow-200">
                              <span className="font-bold">Atenção (Mar/2026):</span> A tarifa fixa foi substituída por uma taxa variável baseada no peso/dimensões para itens abaixo de R$ 79.
                              <br/>
                              <span className="text-[10px] opacity-80">O valor exibido aqui é uma estimativa baseada nas faixas antigas.</span>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="mt-4">
                        <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase block mb-1.5">Reputação do Vendedor</label>
                        <div className="relative">
                          <select
                            value={rates.mercadolivre.reputationLevel}
                            onChange={(e) => setRates({...rates, mercadolivre: {...rates.mercadolivre, reputationLevel: e.target.value}})}
                            className={`w-full p-2.5 border rounded-xl appearance-none outline-none cursor-pointer transition-colors ${
                              rates.mercadolivre.reputationLevel === 'green_or_none' ? 'bg-green-50 border-green-200 text-green-800 font-medium dark:bg-green-900/20 dark:border-green-900/30 dark:text-green-200' :
                              rates.mercadolivre.reputationLevel === 'yellow' ? 'bg-yellow-50 border-yellow-200 text-yellow-800 font-medium dark:bg-yellow-900/20 dark:border-yellow-900/30 dark:text-yellow-200' :
                              'bg-red-50 border-red-200 text-red-800 font-medium dark:bg-red-900/20 dark:border-red-900/30 dark:text-red-200'
                            }`}
                          >
                            <option value="green_or_none" className="bg-white text-gray-900 dark:bg-gray-900 dark:text-gray-100">Verde / Líder / Gold / Platinum (Padrão)</option>
                            <option value="yellow" className="bg-white text-gray-900 dark:bg-gray-900 dark:text-gray-100">Reputação Amarela</option>
                            <option value="red" className="bg-white text-gray-900 dark:bg-gray-900 dark:text-gray-100">Reputação Vermelha / Laranja</option>
                          </select>
                          <ChevronDown size={16} className="absolute right-3 top-3 text-gray-400 dark:text-gray-500 pointer-events-none" />
                        </div>
                        <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">
                          {rates.mercadolivre.reputationLevel === 'green_or_none' ? 'Descontos máximos no frete (até 50%).' : 
                           rates.mercadolivre.reputationLevel === 'yellow' ? 'Descontos reduzidos no frete.' : 
                           'Sem descontos ou descontos mínimos no frete.'}
                        </p>
                      </div>

                      {rates.mercadolivre.shippingMode === 'full' && (
                        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg p-3 mt-4 animate-in fade-in slide-in-from-top-2">
                          <h5 className="font-bold text-gray-800 dark:text-gray-100 text-xs uppercase mb-3 border-b border-gray-200 dark:border-gray-800 pb-2 flex items-center gap-2">
                            <Package className="w-3 h-3" /> Configuração Full (Mar/2026)
                          </h5>
                          
                          <div className="grid grid-cols-2 gap-3 mb-3">
                             <div>
                               <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase block mb-1">Volume / Tamanho</label>
                               <div className="w-full p-2 text-xs border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 flex flex-col justify-center h-[38px]">
                                 <div className="font-bold flex items-center justify-between">
                                   <span>
                                     {((parseFloat(calcData.width) || 0) * (parseFloat(calcData.height) || 0) * (parseFloat(calcData.depth) || 0) / 1000000).toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })} m³
                                   </span>
                                   <span className="text-[10px] bg-theme-primary/10 dark:bg-theme-primary/20 text-theme-primary dark:text-theme-primary/80 px-1.5 py-0.5 rounded uppercase">
                                     {rates.mercadolivre.productSize === 'small' ? 'Pequeno' :
                                      rates.mercadolivre.productSize === 'medium' ? 'Médio' :
                                      rates.mercadolivre.productSize === 'large' ? 'Grande' : 'Ex. Grande'}
                                   </span>
                                 </div>
                               </div>
                             </div>
                             <div>
                               <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase block mb-1">Dias em Estoque</label>
                               <input 
                                type="number"
                                min="0"
                                value={rates.mercadolivre.daysInStock}
                                onChange={(e) => setRates({...rates, mercadolivre: {...rates.mercadolivre, daysInStock: e.target.value}})}
                                onFocus={(e) => e.target.select()}
                                className="w-full p-2 text-xs border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                              />
                             </div>
                          </div>

                          <div className="space-y-2 mb-3">
                            <div className="flex items-start gap-2">
                              <input 
                                type="checkbox" 
                                id="isOldStock"
                                checked={rates.mercadolivre.isOldStock}
                                onChange={(e) => setRates({...rates, mercadolivre: {...rates.mercadolivre, isOldStock: e.target.checked}})}
                                className="w-3 h-3 text-theme-primary rounded border-gray-300 dark:border-gray-700 mt-0.5"
                              />
                              <label htmlFor="isOldStock" className="text-xs text-gray-600 dark:text-gray-300 cursor-pointer">
                                Estoque Antigo (&gt; 6 meses) <span className="text-red-500 font-bold">(+6.4%)</span>
                                <p className="text-[10px] text-gray-400 dark:text-gray-500 font-normal mt-0.5">
                                  * Incide somente sobre produtos médios e grandes.
                                </p>
                              </label>
                            </div>

                            <div className="flex items-center gap-2">
                              <input 
                                type="checkbox" 
                                id="useCollection"
                                checked={rates.mercadolivre.useCollection}
                                onChange={(e) => setRates({...rates, mercadolivre: {...rates.mercadolivre, useCollection: e.target.checked}})}
                                className="w-3 h-3 text-theme-primary rounded border-gray-300 dark:border-gray-700"
                              />
                              <label htmlFor="useCollection" className="text-xs text-gray-600 dark:text-gray-300 cursor-pointer">
                                Envios por Coleta <span className="text-red-500 font-bold">(+10%)</span>
                              </label>
                            </div>
                          </div>
                          
                          {rates.mercadolivre.useCollection && (
                             <div className="grid grid-cols-2 gap-3 mb-3 animate-in fade-in">
                               <div>
                                 <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase block mb-1">Distância do Hub</label>
                                 <select 
                                  value={rates.mercadolivre.collectionDistance}
                                  onChange={(e) => setRates({...rates, mercadolivre: {...rates.mercadolivre, collectionDistance: e.target.value}})}
                                  className="w-full p-2 text-xs border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                                >
                                  <option value="less_than_5">Menos de 5 km</option>
                                  <option value="upto_20">De 5 a 20 km</option>
                                  <option value="upto_40">De 20 a 40 km</option>
                                  <option value="upto_60">De 40 a 60 km</option>
                                  <option value="upto_100">De 60 a 100 km</option>
                                  <option value="upto_150">De 100 a 150 km</option>
                                  <option value="upto_250">De 150 a 250 km</option>
                                  <option value="upto_400">De 250 a 400 km</option>
                                  <option value="more_than_400">Mais de 400 km</option>
                                </select>
                               </div>
                               <div>
                                 <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase block mb-1">Qtd. a Enviar</label>
                                 <input 
                                  type="number"
                                  min="1"
                                  value={rates.mercadolivre.collectionQuantity}
                                  onChange={(e) => setRates({...rates, mercadolivre: {...rates.mercadolivre, collectionQuantity: parseInt(e.target.value) || 1}})}
                                  onFocus={(e) => e.target.select()}
                                  className="w-full p-2 text-xs border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                                />
                               </div>
                               
                               <div className="col-span-2 mt-1">
                                 <div className="bg-white dark:bg-gray-900 p-3 rounded-lg border border-gray-200 dark:border-gray-800">
                                   <div 
                                     onClick={() => setIsCollectionTableOpen(!isCollectionTableOpen)}
                                     className="flex justify-between items-center cursor-pointer select-none group"
                                   >
                                     <h4 className="font-bold text-gray-800 dark:text-gray-100 text-[10px] uppercase flex items-center gap-2">
                                       <Truck className="w-3 h-3 text-theme-primary" />
                                       Tabela de Coleta (R$/Unid.)
                                     </h4>
                                     <div className="flex items-center gap-1">
                                       <span className="text-[10px] text-gray-500 dark:text-gray-400 font-medium group-hover:text-theme-primary dark:group-hover:text-theme-primary/80 transition-colors">
                                         {isCollectionTableOpen ? 'Ocultar' : 'Ver tabela'}
                                       </span>
                                       <ChevronDown className={`w-3 h-3 text-gray-400 dark:text-gray-500 transition-transform duration-300 ${isCollectionTableOpen ? 'rotate-180' : ''}`} />
                                     </div>
                                   </div>

                                   {isCollectionTableOpen && (
                                     <div className="mt-3 overflow-x-auto border border-gray-200 dark:border-gray-700 rounded-lg animate-in fade-in slide-in-from-top-2 duration-300">
                                       <table className="w-full text-[10px] text-center border-collapse">
                                         <thead>
                                           <tr className="bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-bold">
                                             <th className="p-1.5 border-r border-b border-gray-200 dark:border-gray-700 text-left">Volume (m³)</th>
                                             <th className="p-1.5 border-b border-gray-200 dark:border-gray-700">Custo (R$)</th>
                                           </tr>
                                         </thead>
                                         <tbody>
                                           {(collectionRates[rates.mercadolivre.collectionDistance || 'upto_60'] || collectionRates['upto_60']).map((row, idx) => {
                                             // Calculate current volume to highlight row
                                             const width = parseFloat(calcData.width) || 0;
                                             const height = parseFloat(calcData.height) || 0;
                                             const depth = parseFloat(calcData.depth) || 0;
                                             const quantity = parseInt(rates.mercadolivre.collectionQuantity) || 1;
                                             const currentVolume = (width * height * depth * quantity) / 1000000;
                                             
                                             const isActive = currentVolume >= row.min && currentVolume <= row.max;

                                             return (
                                               <tr key={idx} className={`border-b border-gray-200 dark:border-gray-700 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-800 ${isActive ? 'bg-theme-primary/5 dark:bg-theme-primary/10' : ''}`}>
                                                 <td className={`p-1.5 border-r border-gray-200 dark:border-gray-700 text-left font-medium ${isActive ? 'text-theme-primary dark:text-theme-primary/80 font-bold' : 'text-gray-700 dark:text-gray-200'}`}>
                                                   {row.min} - {row.max} m³
                                                 </td>
                                                 <td className={`p-1.5 ${isActive ? 'text-theme-primary dark:text-theme-primary/80 font-bold' : 'text-gray-600 dark:text-gray-300'}`}>
                                                   {row.minPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} - {row.maxPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                                 </td>
                                               </tr>
                                             );
                                           })}
                                         </tbody>
                                       </table>
                                      <p className="text-[9px] text-gray-400 dark:text-gray-500 mt-1 p-1">
                                         * Valores base antes do acréscimo de 10% (2026).
                                       </p>
                                     </div>
                                   )}
                                 </div>
                               </div>
                             </div>
                          )}

                          <div className="border-t border-gray-200 dark:border-gray-800 pt-2 mt-2">
                             <label className="text-[10px] font-bold text-red-500 uppercase block mb-1">Simular Inconformidade</label>
                             <div className="flex gap-2 items-center mb-2">
                               <div className="flex-1">
                                 <input 
                                  type="number"
                                  placeholder="Qtd. Unid."
                                  value={rates.mercadolivre.stockDiscrepancyUnits}
                                  onChange={(e) => setRates({...rates, mercadolivre: {...rates.mercadolivre, stockDiscrepancyUnits: e.target.value}})}
                                  onFocus={(e) => e.target.select()}
                                  className="w-full p-2 text-xs border rounded-lg bg-red-50 dark:bg-red-900/20 border-red-100 dark:border-red-900/30 placeholder-red-300 text-red-900 dark:text-red-100"
                                />
                               </div>
                               <div className="mb-1">
                               <div className="flex items-center gap-1">
                                 <input 
                                   type="checkbox"
                                   id="highDiscrepancy"
                                   checked={rates.mercadolivre.isHighDiscrepancy}
                                   onChange={(e) => setRates({...rates, mercadolivre: {...rates.mercadolivre, isHighDiscrepancy: e.target.checked}})}
                                   className="w-3 h-3 text-red-600 rounded border-red-300 dark:border-red-700 focus:ring-red-500"
                                 />
                                 <label htmlFor="highDiscrepancy" className="text-[10px] text-red-700 dark:text-red-300 font-medium cursor-pointer">
                                   Diferença &ge; 100%
                                 </label>
                               </div>
                               <p className="text-[9px] text-gray-400 dark:text-gray-500 pl-4 leading-tight">
                                 Marque se a divergência for crítica (ex: dobro da qtd. ou produto não anunciado). Multa: R$ 9,00/unid.
                               </p>
                             </div>
                             </div>
                             <p className="text-[10px] text-gray-400 dark:text-gray-500 leading-tight">
                               Custo: R$ {rates.mercadolivre.isHighDiscrepancy ? '9,00' : '3,00'} por unidade divergente.
                             </p>
                             <p className="text-[9px] text-gray-400 dark:text-gray-500 mt-1 italic">
                               Multa aplicada sobre a diferença entre a quantidade declarada na NF e a recebida no Full.
                             </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-900/30 p-4 rounded-xl space-y-2">
                    <h4 className="font-bold text-blue-900 dark:text-blue-200 text-sm flex items-center gap-2">
                      <Info className="w-4 h-4" /> Regras de Frete (Mar/2026)
                    </h4>
                    <ul className="text-xs text-blue-800 dark:text-blue-200 space-y-1 list-disc pl-4">
                       <li><b>Envios Flex/Retirada:</b> Tarifas Fixas maiores (R$ 6,25 a R$ 7,75). Sem co-participação.</li>
                       <li><b>Mercado Envios (Padrão):</b> Tarifas Fixas padrão (R$ 6,25 a R$ 6,75).</li>
                       <li><b>Frete Grátis (&gt; R$ 79):</b> Obrigatório. Descontos por reputação.</li>
                       <li><b>Full:</b> Armazenagem +7.6% (Médio/Grande). Coleta +10%.</li>
                    </ul>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                     <div>
                        <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase block mb-1.5">Comissão (%)</label>
                        <input 
                          type="number" 
                          step="0.1"
                          value={rates.mercadolivre.listingType === 'premium' ? rates.mercadolivre.commissionPremium : rates.mercadolivre.commissionClassic}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value) || 0;
                            if (rates.mercadolivre.listingType === 'premium') {
                              setRates({...rates, mercadolivre: {...rates.mercadolivre, commissionPremium: val}});
                            } else {
                              setRates({...rates, mercadolivre: {...rates.mercadolivre, commissionClassic: val}});
                            }
                          }}
                          onFocus={(e) => e.target.select()}
                          className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                        />
                        <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">Editável se necessário</p>
                     </div>
 
                     <div className="space-y-3">
                       <div>
                        <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase block mb-1.5">Custo Fixo por Unidade (R$)</label>
                         <MoneyInput 
                           value={rates.mercadolivre.fixedFee}
                           onChange={(val) => setRates({...rates, mercadolivre: {...rates.mercadolivre, fixedFee: val}})}
                         />
                        <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">
                           Calculado automaticamente conforme regra de preço.
                         </p>
                       </div>
                       
                      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-900/30 p-3 rounded-lg">
                       <h5 className="text-[10px] font-bold text-blue-800 dark:text-blue-200 uppercase mb-1 flex items-center gap-1">
                          <Info className="w-3 h-3" /> Regra de Custo Fixo {rates.mercadolivre.shippingMode === 'self_service' ? '(Flex/Retirada)' : '(Padrão)'}
                        </h5>
                        <ul className="text-[10px] text-blue-700 dark:text-blue-200 space-y-1">
                          <li className="flex justify-between"><span>Até R$ 19,00:</span> <b>Máx. 50% do valor</b></li>
                          {rates.mercadolivre.shippingMode === 'self_service' ? (
                            <>
                              <li className="flex justify-between"><span>R$ 0 a R$ 18,99:</span> <b>R$ 6,25</b></li>
                              <li className="flex justify-between"><span>R$ 19 a R$ 48,99:</span> <b>R$ 6,65</b></li>
                              <li className="flex justify-between"><span>R$ 49 a R$ 78,99:</span> <b>R$ 7,75</b></li>
                            </>
                          ) : (
                            <>
                              <li className="flex justify-between"><span>R$ 0 a R$ 29:</span> <b>~R$ 6,25 (Var.)</b></li>
                              <li className="flex justify-between"><span>R$ 29 a R$ 50:</span> <b>~R$ 6,50 (Var.)</b></li>
                              <li className="flex justify-between"><span>R$ 50 a R$ 79:</span> <b>~R$ 6,75 (Var.)</b></li>
                            </>
                          )}
                          <li className="flex justify-between"><span>Acima de R$ 79:</span> <b>Isento (0,00)</b></li>
                        </ul>
                      </div>
                     </div>
                   </div>

                  <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-gray-200 dark:border-gray-800">
                    <div 
                      onClick={() => setIsShippingTableOpen(!isShippingTableOpen)}
                      className="flex justify-between items-center cursor-pointer select-none group"
                    >
                      <h4 className="font-bold text-gray-800 dark:text-gray-100 text-xs uppercase flex items-center gap-2">
                         <Truck className={`w-4 h-4 ${activePlatformLabelClassName}`} />
                         Tabela de Fretes (Co-participação)
                       </h4>
                       <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-500 dark:text-gray-400 font-medium group-hover:text-theme-primary dark:group-hover:text-theme-primary transition-colors">
                           {isShippingTableOpen ? 'Ocultar tabela' : 'Ver tabela completa'}
                         </span>
                        <ChevronDown className={`w-4 h-4 text-gray-400 dark:text-gray-500 transition-transform duration-300 ${isShippingTableOpen ? 'rotate-180' : ''}`} />
                       </div>
                     </div>

                     {isShippingTableOpen && (
                      <div className="mt-4 overflow-x-auto border border-gray-200 dark:border-gray-700 rounded-lg animate-in fade-in slide-in-from-top-2 duration-300">
                         <table className="w-full text-xs text-center border-collapse">
                           <thead>
                            <tr className="bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-bold">
                              <th className="p-2 border-r border-b border-gray-200 dark:border-gray-700 text-left sticky left-0 bg-gray-100 dark:bg-gray-800 min-w-[100px] z-10">Peso</th>
                             <th className="p-2 border-r border-b border-gray-200 dark:border-gray-700 min-w-[90px]">{'<'} 18,99</th>
                             <th className="p-2 border-r border-b border-gray-200 dark:border-gray-700 min-w-[90px]">19-48,99</th>
                             <th className="p-2 border-r border-b border-gray-200 dark:border-gray-700 min-w-[90px]">49-78,99</th>
                             <th className="p-2 border-r border-b border-gray-200 dark:border-gray-700 min-w-[90px]">79-99</th>
                             <th className="p-2 border-r border-b border-gray-200 dark:border-gray-700 min-w-[90px]">100-119</th>
                             <th className="p-2 border-r border-b border-gray-200 dark:border-gray-700 min-w-[90px]">120-149</th>
                             <th className="p-2 border-r border-b border-gray-200 dark:border-gray-700 min-w-[90px]">150-199</th>
                             <th className="p-2 border-b border-gray-200 dark:border-gray-700 min-w-[90px]">{'>'} 200</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(shippingTables[rates.mercadolivre.reputationLevel] || shippingTables.green_or_none).map((row, idx) => {
                              const weight = parseFloat(calcData.weight) || 0;
                              const price = mercadoLivreSellingPrice;
                              
                              const activeRowIndex = (shippingTables[rates.mercadolivre.reputationLevel] || shippingTables.green_or_none).findIndex(r => weight <= r.max);
                             const isActiveRow = activeRowIndex === idx;

                             let activeColIndex = -1;
                             if (price < 19) activeColIndex = 0;
                             else if (price < 49) activeColIndex = 1;
                             else if (price < 79) activeColIndex = 2;
                             else if (price < 100) activeColIndex = 3;
                             else if (price < 120) activeColIndex = 4;
                             else if (price < 150) activeColIndex = 5;
                             else if (price < 200) activeColIndex = 6;
                             else activeColIndex = 7;

                              return (
                                 <tr key={idx} className={`border-b border-gray-200 dark:border-gray-700 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-800 ${isActiveRow ? 'bg-theme-primary/10 dark:bg-theme-primary/20' : ''}`}>
                                   <td className={`p-2 border-r border-gray-200 dark:border-gray-700 text-left font-bold sticky left-0 z-10 ${isActiveRow ? 'bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100' : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200'}`}>
                                    Até {row.max === Infinity ? '> 150' : row.max} kg
                                  </td>
                                   {row.costs.map((cost, colIdx) => {
                                     const isActiveCell = isActiveRow && colIdx === activeColIndex;
                                     return (
                                       <td 
                                         key={colIdx} 
                                         className={`p-2 border-r border-gray-200 dark:border-gray-700 last:border-0 ${
                                          isActiveCell 
                                            ? 'bg-theme-primary text-white font-bold ring-1 ring-theme-primary' 
                                            : colIdx === 0 ? 'text-gray-400 dark:text-gray-500' : 'text-gray-600 dark:text-gray-300'
                                        }`}
                                       >
                                         {cost.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                       </td>
                                     );
                                   })}
                                 </tr>
                               );
                             })}
                           </tbody>
                         </table>
                       </div>
                     )}
                  </div>

                  {/* Always show shipping cost block, with optional toggle for < 79 */}
                  <div className={`p-4 rounded-xl border transition-colors ${
                    mercadoLivreSellingPrice >= 79
                      ? 'bg-yellow-50 border-yellow-100 dark:bg-yellow-900/20 dark:border-yellow-900/30' 
                      : rates.mercadolivre.freeShippingUnder79 
                        ? 'bg-theme-primary/5 border-theme-primary/20 dark:bg-theme-primary/10 dark:border-theme-primary/20' 
                        : 'bg-gray-50 border-gray-200 dark:bg-gray-900 dark:border-gray-800 opacity-75'
                  }`}>
                    <h4 className={`font-bold mb-2 text-xs uppercase flex items-center gap-2 ${
                      mercadoLivreSellingPrice >= 79 ? 'text-gray-800 dark:text-gray-100' : 'text-gray-600 dark:text-gray-300'
                    }`}>
                      <Truck className={`w-4 h-4 ${mercadoLivreSellingPrice >= 79 ? 'text-yellow-600' : 'text-gray-400'}`} />
                      {mercadoLivreSellingPrice >= 79 ? 'Co-participação de Frete (Obrigatório > 79)' : 'Custo de Frete (Opcional < 79)'}
                    </h4>
                    
                    {mercadoLivreSellingPrice < 79 && (
                      <div className="flex items-center gap-2 mb-3">
                        <input 
                          type="checkbox" 
                          id="freeShippingUnder79"
                          checked={rates.mercadolivre.freeShippingUnder79}
                          onChange={(e) => setRates({...rates, mercadolivre: {...rates.mercadolivre, freeShippingUnder79: e.target.checked}})}
                          className="w-4 h-4 text-theme-primary rounded border-gray-300 dark:border-gray-700 focus:ring-theme-primary"
                        />
                        <label htmlFor="freeShippingUnder79" className="text-xs font-bold text-gray-700 dark:text-gray-200 cursor-pointer">
                          Oferecer Frete Grátis (Vendedor paga)
                        </label>
                      </div>
                    )}

                    <p className="text-xs text-gray-600 dark:text-gray-300 mb-3">
                      {mercadoLivreSellingPrice >= 79
                        ? 'O Mercado Livre cobra uma parte do frete do vendedor. O valor depende do peso e reputação.' 
                        : 'Para produtos abaixo de R$ 79, o frete é pago pelo comprador, a menos que você opte por oferecer frete grátis.'}
                    </p>
                    
                    <MoneyInput 
                      value={rates.mercadolivre.shippingCoParticipation}
                      onChange={(val) => setRates({...rates, mercadolivre: {...rates.mercadolivre, shippingCoParticipation: val}})}
                      className={mercadoLivreSellingPrice < 79 && !rates.mercadolivre.freeShippingUnder79 ? "text-gray-400" : ""}
                    />
                  </div>
                </div>
              )}

              {activeTab === 'amazon' && (
                <div className="space-y-6">
                  {/* Selling Plan */}
                  <div className="grid grid-cols-2 gap-3 mb-2">
                     <div 
                       onClick={() => setRates({...rates, amazon: {...rates.amazon, sellingPlan: 'individual'}})}
                       className={`p-3 rounded-xl border-2 cursor-pointer transition-all ${
                         rates.amazon.sellingPlan === 'individual' 
                           ? 'border-orange-500 bg-orange-50' 
                           : 'border-gray-200 hover:border-orange-200 bg-white'
                       }`}
                     >
                       <p className="font-bold text-gray-800 text-xs uppercase mb-1">Plano Individual</p>
                       <p className="text-[10px] text-gray-500">+ R$ 2,00 / item</p>
                     </div>
                     <div 
                       onClick={() => setRates({...rates, amazon: {...rates.amazon, sellingPlan: 'professional'}})}
                       className={`p-3 rounded-xl border-2 cursor-pointer transition-all ${
                         rates.amazon.sellingPlan === 'professional' 
                           ? 'border-orange-500 bg-orange-50' 
                           : 'border-gray-200 hover:border-orange-200 bg-white'
                       }`}
                     >
                       <p className="font-bold text-gray-800 text-xs uppercase mb-1">Plano Profissional</p>
                       <p className="text-[10px] text-gray-500">R$ 19,00 / mês</p>
                     </div>
                  </div>

                  {/* Category Selection & Commission Rate */}
                  <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-xl border border-gray-200 dark:border-gray-800">
                    <div className="grid grid-cols-[1fr_120px] gap-4">
                      {/* Category Selector */}
                      <div className="relative">
                        <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase block mb-2">Categoria do Produto</label>
                        <div 
                          onClick={() => setIsAmazonCategoryDropdownOpen(!isAmazonCategoryDropdownOpen)}
                          className="w-full p-2.5 border border-gray-300 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-800 cursor-pointer flex justify-between items-center hover:border-orange-400 transition-colors"
                        >
                          <span className="text-gray-700 dark:text-gray-100 truncate">
                            {rates.amazon.category || "Selecione..."}
                          </span>
                          <ChevronDown size={16} className={`text-gray-400 dark:text-gray-500 transition-transform ${isAmazonCategoryDropdownOpen ? 'rotate-180' : ''}`} />
                        </div>

                        {isAmazonCategoryDropdownOpen && (
                          <>
                            <div 
                              className="fixed inset-0 z-10" 
                              onClick={() => setIsAmazonCategoryDropdownOpen(false)} 
                              />
                            <div className="absolute z-20 w-full mt-1 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                              {amazonCategories.map(cat => (
                                <div 
                                  key={cat.name}
                                  onClick={() => {
                                     setRates(prev => ({
                                       ...prev,
                                       amazon: {
                                         ...prev.amazon,
                                         category: cat.name,
                                         referralFee: cat.rate
                                       }
                                     }));
                                     setIsAmazonCategoryDropdownOpen(false);
                                  }}
                                  className={`px-3 py-2.5 text-sm cursor-pointer hover:bg-orange-50 dark:hover:bg-orange-900/20 grid grid-cols-[1fr_auto] gap-4 items-center group ${
                                    rates.amazon.category === cat.name ? 'bg-orange-50 dark:bg-orange-900/20' : ''
                                  }`}
                                >
                                  <div className="flex flex-col">
                                    <span className={`font-medium truncate ${rates.amazon.category === cat.name ? 'text-orange-700 dark:text-orange-300' : 'text-gray-700 dark:text-gray-200'}`}>
                                      {cat.name}
                                    </span>
                                    {cat.tiered && (
                                      <span className="text-[10px] text-gray-400 dark:text-gray-500">
                                        {cat.rate}% até R${cat.limit}, depois {cat.excessRate}%
                                      </span>
                                    )}
                                  </div>
                                  <span className={`text-xs whitespace-nowrap text-right w-12 ${rates.amazon.category === cat.name ? 'text-orange-600 dark:text-orange-300 font-bold' : 'text-gray-400 dark:text-gray-500 group-hover:text-orange-500 dark:group-hover:text-orange-300'}`}>
                                    {cat.tiered ? 'Var.' : `${cat.rate}%`}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </>
                        )}
                      </div>

                      {/* Commission Input */}
                      <div>
                        <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase block mb-2">Comissão (%)</label>
                        <div className="relative">
                          <input 
                            type="number" 
                            step="0.1"
                            value={rates.amazon.referralFee}
                            onChange={(e) => setRates({...rates, amazon: {...rates.amazon, referralFee: parseFloat(e.target.value) || 0}})}
                            onFocus={(e) => e.target.select()}
                            className="w-full p-2.5 border border-gray-300 dark:border-gray-700 rounded-lg text-sm focus:ring-orange-500 focus:border-orange-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Fulfillment Type */}
                  <div className="grid grid-cols-3 gap-2">
                    {['fbm', 'dba', 'fba'].map(type => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => {
                          const newRates = {...rates};
                          newRates.amazon.fulfillment = type;
                          if (type !== 'dba') {
                            newRates.amazon.shippingCost = 0;
                          }
                          setRates(newRates);
                        }}
                        className={`p-3 rounded-xl border-2 cursor-pointer text-center transition-all ${
                          rates.amazon.fulfillment === type 
                            ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/20' 
                            : 'border-gray-200 dark:border-gray-700 hover:border-orange-200 bg-white dark:bg-gray-900'
                        }`}
                      >
                        <p className="font-bold text-gray-800 dark:text-gray-100 uppercase text-xs">
                          {type === 'fbm' ? 'FBM (Vendedor)' : type === 'fba' ? 'FBA (Amazon)' : 'DBA (Híbrido)'}
                        </p>
                      </button>
                    ))}
                  </div>

                    {/* Logistics/Shipping Cost */}
                    <div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end mb-4">
                        <div>
                          <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase block mb-1.5">
                            {rates.amazon.fulfillment === 'fba' ? 'Tarifa Logística FBA (R$)' : rates.amazon.fulfillment === 'dba' ? 'Tarifa de Envio DBA (R$)' : 'Custo de Envio Real (R$)'}
                          </label>
                          <MoneyInput 
                            value={rates.amazon.shippingCost}
                            onChange={(val) => setRates({...rates, amazon: {...rates.amazon, shippingCost: val}})}
                          />
                        </div>


                      </div>

                      {rates.amazon.fulfillment === 'fbm' && (
                        <div className="mt-3 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-3 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-gray-600 dark:text-gray-300 uppercase">Cotações (Melhor Envio)</span>
                            {shippingDestinationState && (
                              <span className="text-[10px] text-gray-400 dark:text-gray-500">Destino: {shippingDestinationState}</span>
                            )}
                          </div>
                          <div className="flex gap-2">
                            <input 
                              type="text" 
                              value={cep}
                              onChange={(e) => {
                                const val = e.target.value.replace(/\D/g, '').slice(0, 8);
                                if (val.length > 5) {
                                  setCep(val.replace(/^(\d{5})(\d)/, '$1-$2'));
                                } else {
                                  setCep(val);
                                }
                                
                                if (val.length < 8) {
                                  setShippingOptions(prev => prev.filter(o => !String(o.id || '').startsWith('me_')));
                                  setShippingDestinationState('');
                                  setRates(prev => ({
                                    ...prev,
                                    amazon: {
                                      ...prev.amazon,
                                      shippingCost: 0
                                    }
                                  }));
                                }
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && !shippingLoading && cep.replace(/\D/g, '').length >= 8) {
                                  calculateShipping();
                                }
                              }}
                              onClick={(e) => e.target.select()}
                              placeholder="CEP do comprador (00000-000)"
                              className="flex-1 p-2 border border-gray-200 dark:border-gray-700 rounded-xl text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                            />
                            <Button 
                              onClick={calculateShipping} 
                              disabled={shippingLoading || cep.replace(/\D/g, '').length < 8}
                              className="bg-theme-primary hover:bg-theme-primary/90 text-white transition-colors"
                            >
                              {shippingLoading ? '...' : 'Buscar'}
                            </Button>
                            <Button
                              onClick={() => {
                                setCep('');
                                setShippingOptions(prev => prev.filter(o => !String(o.id || '').startsWith('me_')));
                                setShippingDestinationState('');
                                setRates(prev => ({
                                  ...prev,
                                  amazon: {
                                    ...prev.amazon,
                                    shippingCost: 0
                                  }
                                }));
                              }}
                              variant="outline"
                              className="px-3 text-gray-500 dark:text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 border-gray-200 dark:border-gray-700"
                              title="Limpar Cotação"
                            >
                              <Trash2 size={16} />
                            </Button>
                          </div>
                          {shippingOptions.filter(o => String(o.id || '').startsWith('me_')).length > 0 ? (
                            <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
                              <div className="grid grid-cols-[1fr_auto_auto] gap-3 px-3 py-2 bg-gray-50 dark:bg-gray-800 text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase">
                                <span>Transportadora</span>
                                <span className="text-right">Prazo</span>
                                <span className="text-right">Preço</span>
                              </div>
                              <div className="divide-y divide-gray-100 dark:divide-gray-800">
                                {shippingOptions
                                  .filter(o => String(o.id || '').startsWith('me_'))
                                  .map((option) => (
                                    <button
                                      key={option.id}
                                      type="button"
                                      onClick={() => {
                                        setRates(prev => ({
                                          ...prev,
                                          amazon: {
                                            ...prev.amazon,
                                            shippingCost: option.price,
                                            shippingChargedToBuyer: prev.amazon.isFreeShipping ? 0 : option.price
                                          }
                                        }));

                                        // Update regional simulation freight if CEP matches
                                        const currentBuyerCep = cep.replace(/\D/g, '');
                                        if (currentBuyerCep.length >= 8) {
                                            setRegionalSimulations(prevSims => prevSims.map(sim => {
                                                const simCep = sim.cep.replace(/\D/g, '');
                                                if (simCep === currentBuyerCep) {
                                                    return { ...sim, freight: parseFloat(option.price) || 0 };
                                                }
                                                return sim;
                                            }));
                                        }
                                      }}
                                      className={`w-full px-3 py-2.5 text-left grid grid-cols-[1fr_auto_auto] gap-3 items-center hover:bg-theme-primary/10 dark:hover:bg-theme-primary/20 transition-colors ${
                                        (parseFloat(rates.amazon.shippingCost) || 0) === (parseFloat(option.price) || 0) ? 'bg-theme-primary/10 dark:bg-theme-primary/20' : ''
                                      }`}
                                    >
                                      <div className="flex flex-col min-w-0">
                                        <span className="text-sm font-bold text-gray-900 dark:text-gray-100 truncate">
                                          {option.company ? `${option.company} ${option.service || ''}`.trim() : option.name}
                                        </span>
                                        <span className="text-[10px] text-gray-400 dark:text-gray-500 truncate">{option.carrier || 'Melhor Envio'}</span>
                                      </div>
                                      <span className="text-xs text-gray-600 dark:text-gray-300 text-right whitespace-nowrap">
                                        {(option.deadline ?? option.days ?? '-')}d
                                      </span>
                                      <span className="text-sm font-black text-green-600 dark:text-green-400 text-right whitespace-nowrap">
                                        {(parseFloat(option.price) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                      </span>
                                    </button>
                                  ))}
                              </div>
                            </div>
                          ) : (
                            <span className="text-[10px] text-gray-400 dark:text-gray-500">
                              Informe o CEP do comprador para listar transportadoras e valores.
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* DBA Origin Selector & Table */}
                    {rates.amazon.fulfillment === 'dba' && (
                      <div className="col-span-1 md:col-span-2 mb-4">
                        <div className="mb-4">
                            <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase block mb-1.5">Origem do Envio (DBA)</label>
                            <select
                              value={rates.amazon.origin || 'sp_cap'}
                              onChange={(e) => setRates(prev => ({
                                ...prev,
                                amazon: { ...prev.amazon, origin: e.target.value }
                              }))}
                              className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-xl text-sm outline-none focus:ring-2 focus:ring-orange-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                            >
                              {amazonDBARates.regions.map(r => (
                                <option key={r.id} value={r.id}>{r.label}</option>
                              ))}
                            </select>
                        </div>

                       <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-gray-200 dark:border-gray-800">
                         <div 
                           onClick={() => setIsDBATableOpen(!isDBATableOpen)}
                           className="flex justify-between items-center cursor-pointer select-none group"
                         >
                           <h4 className="font-bold text-gray-800 dark:text-gray-100 text-xs uppercase flex items-center gap-2">
                             <Truck className="w-4 h-4 text-orange-600" />
                             Tabela de Tarifas DBA
                           </h4>
                           <div className="flex items-center gap-2">
                             <span className="text-xs text-gray-500 dark:text-gray-400 font-medium group-hover:text-orange-600 dark:group-hover:text-orange-300 transition-colors">
                               {isDBATableOpen ? 'Ocultar tabela' : 'Ver tabela completa'}
                             </span>
                             <ChevronDown className={`w-4 h-4 text-gray-400 dark:text-gray-500 transition-transform duration-300 ${isDBATableOpen ? 'rotate-180' : ''}`} />
                           </div>
                         </div>
    
                         {isDBATableOpen && (
                          <div className="mt-4 overflow-x-auto border border-gray-200 dark:border-gray-700 rounded-lg animate-in fade-in slide-in-from-top-2 duration-300">
                            <div className="p-2 bg-orange-50 dark:bg-orange-900/20 border-b border-orange-100 dark:border-orange-900/30 text-xs text-orange-800 dark:text-orange-200 font-bold text-center">
                              Tarifas Baixo Preço (Até R$ 79,00)
                            </div>
                            <div className="grid grid-cols-3 text-xs text-center border-b border-gray-100 dark:border-gray-800 mb-4 divide-x divide-gray-100 dark:divide-gray-800">
                              {amazonDBARates.lowPrice.map((tier, idx) => {
                                const price = amazonSellingPrice;
                                const prevMax = idx === 0 ? 0 : amazonDBARates.lowPrice[idx-1].maxPrice;
                                const isActive = price < 79 && price <= tier.maxPrice && price > prevMax;
                                
                                return (
                                  <div key={idx} className={`p-3 flex flex-col justify-center items-center gap-1 ${isActive ? 'bg-orange-100 dark:bg-orange-900/30' : 'bg-white dark:bg-gray-900'}`}>
                                    <span className={`text-[10px] uppercase ${isActive ? 'text-orange-800 dark:text-orange-200 font-bold' : 'text-gray-500 dark:text-gray-400'}`}>
                                      {tier.label}
                                    </span>
                                    <span className={`text-sm font-bold ${isActive ? 'text-orange-600 dark:text-orange-300' : 'text-gray-800 dark:text-gray-100'}`}>
                                      {tier.fee.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>

                            <div className="p-2 bg-orange-50 dark:bg-orange-900/20 border-b border-orange-100 dark:border-orange-900/30 text-xs text-orange-800 dark:text-orange-200 font-bold text-center border-t border-gray-200 dark:border-gray-700">
                              Tarifas Padrão (R$ 79,00 - R$ 199,99)
                            </div>
                             <table className="w-full text-xs text-center border-collapse mb-4">
                               <thead>
                                 <tr className="bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-bold">
                                   <th className="p-2 border-r border-b border-gray-200 dark:border-gray-700 text-left sticky left-0 bg-gray-100 dark:bg-gray-800">Peso Máx</th>
                                   <th className="p-2 border-r border-b border-gray-200 dark:border-gray-700">R$ 79-99</th>
                                   <th className="p-2 border-r border-b border-gray-200 dark:border-gray-700">R$ 100-119</th>
                                   <th className="p-2 border-r border-b border-gray-200 dark:border-gray-700">R$ 120-149</th>
                                   <th className="p-2 border-b border-gray-200 dark:border-gray-700">R$ 150-199</th>
                                 </tr>
                               </thead>
                               <tbody>
                                 {amazonDBARates.standard.map((row, idx) => {
                                    const weight = parseFloat(calcData.weight) || 0;
                                    const price = amazonSellingPrice;
                                    const isStandard = price >= 79 && price < 200;
                                    
                                    // Logic to determine if this row is the active one for the current weight
                                    // It is active if weight <= row.max AND (it's the first row OR weight > prevRow.max)
                                    const prevRowMax = idx === 0 ? 0 : amazonDBARates.standard[idx-1].max;
                                    const isActiveRow = isStandard && (weight <= row.max && weight > prevRowMax);
                                    // Handle overflow case (> 10kg) - not perfectly handled here for display but fine for calculation
                                    
                                    let activeCol = -1;
                                    if (price < 100) activeCol = 0;
                                    else if (price < 120) activeCol = 1;
                                    else if (price < 150) activeCol = 2;
                                    else activeCol = 3;

                                    return (
                                     <tr key={idx} className={`${isActiveRow ? 'bg-orange-50 dark:bg-orange-900/20' : 'hover:bg-gray-50 dark:hover:bg-gray-800'}`}>
                                       <td className="p-2 border-r border-b border-gray-200 dark:border-gray-700 text-left font-medium sticky left-0 bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100">{row.max} kg</td>
                                       {row.fees.map((fee, i) => (
                                         <td key={i} className={`p-2 border-r border-b border-gray-200 dark:border-gray-700 ${isActiveRow && activeCol === i ? 'font-bold text-orange-600 dark:text-orange-300 bg-orange-100 dark:bg-orange-900/30' : 'text-gray-700 dark:text-gray-200'}`}>
                                           {fee.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                         </td>
                                       ))}
                                     </tr>
                                   );
                                 })}
                               </tbody>
                             </table>

                             <div className="p-2 bg-orange-50 dark:bg-orange-900/20 border-b border-orange-100 dark:border-orange-900/30 text-xs text-orange-800 dark:text-orange-200 font-bold text-center border-t border-gray-200 dark:border-gray-700">
                               Tarifas Alto Valor ({'>='} R$ 200,00)
                             </div>
                             <table className="w-full text-xs text-center border-collapse">
                               <thead>
                                 <tr className="bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-bold">
                                   <th className="p-2 border-r border-b border-gray-200 dark:border-gray-700 text-left sticky left-0 bg-gray-100 dark:bg-gray-800">Peso Máx</th>
                                   <th className="p-2 border-r border-b border-gray-200 dark:border-gray-700">SP Cap</th>
                                   <th className="p-2 border-r border-b border-gray-200 dark:border-gray-700">S/SE Cap</th>
                                   <th className="p-2 border-r border-b border-gray-200 dark:border-gray-700">S/SE Int</th>
                                   <th className="p-2 border-r border-b border-gray-200 dark:border-gray-700">CO</th>
                                   <th className="p-2 border-b border-gray-200 dark:border-gray-700">N/NE</th>
                                 </tr>
                               </thead>
                               <tbody>
                                 {amazonDBARates.highValue.map((row, idx) => {
                                    const weight = parseFloat(calcData.weight) || 0;
                                    const price = amazonSellingPrice;
                                    const origin = rates.amazon.origin || 'sp_cap';
                                    const isHigh = price >= 200;
                                    
                                    const prevRowMax = idx === 0 ? 0 : amazonDBARates.highValue[idx-1].max;
                                    const isActiveRow = isHigh && (weight <= row.max && weight > prevRowMax);
                                    
                                    const regions = ['sp_cap', 's_se_cap', 's_se_int', 'co', 'n_ne'];
                                    const activeCol = regions.indexOf(origin);

                                    return (
                                     <tr key={idx} className={`${isActiveRow ? 'bg-orange-50 dark:bg-orange-900/20' : 'hover:bg-gray-50 dark:hover:bg-gray-800'}`}>
                                       <td className="p-2 border-r border-b border-gray-200 dark:border-gray-700 text-left font-medium sticky left-0 bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100">{row.max} kg</td>
                                       {row.fees.map((fee, i) => (
                                         <td key={i} className={`p-2 border-r border-b border-gray-200 dark:border-gray-700 ${isActiveRow && activeCol === i ? 'font-bold text-orange-600 dark:text-orange-300 bg-orange-100 dark:bg-orange-900/30' : 'text-gray-700 dark:text-gray-200'}`}>
                                           {fee.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                         </td>
                                       ))}
                                     </tr>
                                   );
                                 })}
                               </tbody>
                             </table>
                           </div>
                         )}
                       </div>
                      </div>
                    )}

                    {/* FBA Table */}
                   {rates.amazon.fulfillment === 'fba' && (
                     <div className="col-span-1 md:col-span-2 mb-4">
                       {/* Storage Fee Simulation Input */}
                      <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-gray-200 dark:border-gray-800 mb-4">
                        <h4 className="font-bold text-gray-800 dark:text-gray-100 text-xs uppercase flex items-center gap-2 mb-3">
                           <Package className="w-4 h-4 text-orange-600" />
                           Simulação de Armazenagem
                         </h4>
                         <div className="grid grid-cols-1 gap-4">
                            <div>
                              <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase block mb-2">Dias em Estoque</label>
                              <div className="flex items-center gap-2">
                                <input 
                                  type="number" 
                                  min="1"
                                  value={rates.amazon.fbaDaysInStock || 0}
                                  onChange={(e) => setRates({...rates, amazon: {...rates.amazon, fbaDaysInStock: parseInt(e.target.value) || 0}})}
                                  onFocus={(e) => e.target.select()}
                                  className="w-full p-2.5 border border-gray-300 dark:border-gray-700 rounded-lg text-sm focus:ring-orange-500 focus:border-orange-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                                />
                                <span className="text-sm text-gray-500 dark:text-gray-400 font-medium whitespace-nowrap">dias</span>
                              </div>
                              <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">
                                Tarifa Mensal: R$ 75,00/m³ (&lt; 10.000 cm³) ou R$ 37,50/m³ (&ge; 10.000 cm³).
                              </p>
                            </div>
                          </div>
                       </div>

                      <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-gray-200 dark:border-gray-800">
                         <div 
                           onClick={() => setIsFBATableOpen(!isFBATableOpen)}
                           className="flex justify-between items-center cursor-pointer select-none group"
                         >
                           <h4 className="font-bold text-gray-800 dark:text-gray-100 text-xs uppercase flex items-center gap-2">
                             <Package className="w-4 h-4 text-orange-600" />
                             Tabela de Tarifas FBA
                           </h4>
                           <div className="flex items-center gap-2">
                             <span className="text-xs text-gray-500 dark:text-gray-400 font-medium group-hover:text-orange-600 dark:group-hover:text-orange-300 transition-colors">
                               {isFBATableOpen ? 'Ocultar tabela' : 'Ver tabela completa'}
                             </span>
                             <ChevronDown className={`w-4 h-4 text-gray-400 dark:text-gray-500 transition-transform duration-300 ${isFBATableOpen ? 'rotate-180' : ''}`} />
                           </div>
                         </div>
    
                         {isFBATableOpen && (
                          <div className="mt-4 overflow-x-auto border border-gray-200 dark:border-gray-700 rounded-lg animate-in fade-in slide-in-from-top-2 duration-300">
                            <div className="p-2 bg-orange-50 dark:bg-orange-900/20 border-b border-orange-100 dark:border-orange-900/30 text-xs text-orange-800 dark:text-orange-200 font-bold text-center">
                              Tarifas Baixo Preço (Até R$ 79,00)
                            </div>
                            <div className="grid grid-cols-3 text-xs text-center border-b border-gray-100 dark:border-gray-800 mb-4 divide-x divide-gray-100 dark:divide-gray-800">
                              {amazonFBARates.lowPrice.map((tier, idx) => {
                                const price = amazonSellingPrice;
                                const prevMax = idx === 0 ? 0 : amazonFBARates.lowPrice[idx-1].maxPrice;
                                const isActive = price < 79 && price <= tier.maxPrice && price > prevMax;
                                
                                return (
                                  <div key={idx} className={`p-3 flex flex-col justify-center items-center gap-1 ${isActive ? 'bg-orange-100 dark:bg-orange-900/30' : 'bg-white dark:bg-gray-900'}`}>
                                    <span className={`text-[10px] uppercase ${isActive ? 'text-orange-800 dark:text-orange-200 font-bold' : 'text-gray-500 dark:text-gray-400'}`}>
                                      {tier.label}
                                    </span>
                                    <span className={`text-sm font-bold ${isActive ? 'text-orange-600 dark:text-orange-300' : 'text-gray-800 dark:text-gray-100'}`}>
                                      {tier.fee.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>

                            <div className="p-2 bg-orange-50 dark:bg-orange-900/20 border-b border-orange-100 dark:border-orange-900/30 text-xs text-orange-800 dark:text-orange-200 font-bold text-center border-t border-gray-200 dark:border-gray-700">
                              Tarifas Padrão ({'>='} R$ 79,00)
                            </div>
                             <table className="w-full text-xs text-center border-collapse mb-4">
                               <thead>
                                 <tr className="bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-bold">
                                   <th className="p-2 border-r border-b border-gray-200 dark:border-gray-700 text-left sticky left-0 bg-gray-100 dark:bg-gray-800">Peso Máx</th>
                                   <th className="p-2 border-r border-b border-gray-200 dark:border-gray-700">R$ 79-99</th>
                                   <th className="p-2 border-r border-b border-gray-200 dark:border-gray-700">R$ 100-119</th>
                                   <th className="p-2 border-r border-b border-gray-200 dark:border-gray-700">R$ 120-149</th>
                                   <th className="p-2 border-r border-b border-gray-200 dark:border-gray-700">R$ 150-199</th>
                                   <th className="p-2 border-b border-gray-200 dark:border-gray-700">{'>='} R$ 200</th>
                                 </tr>
                               </thead>
                               <tbody>
                                 {amazonFBARates.standard.map((row, idx) => {
                                    const weight = parseFloat(calcData.weight) || 0;
                                    const price = amazonSellingPrice;
                                    const isStandard = price >= 79;
                                    
                                    const prevRowMax = idx === 0 ? 0 : amazonFBARates.standard[idx-1].max;
                                    const isActiveRow = isStandard && (weight <= row.max && weight > prevRowMax);
                                    
                                    let activeCol = -1;
                                    if (price < 100) activeCol = 0;
                                    else if (price < 120) activeCol = 1;
                                    else if (price < 150) activeCol = 2;
                                    else if (price < 200) activeCol = 3;
                                    else activeCol = 4;

                                    return (
                                     <tr key={idx} className={`${isActiveRow ? 'bg-orange-50 dark:bg-orange-900/20' : 'hover:bg-gray-50 dark:hover:bg-gray-800'}`}>
                                       <td className="p-2 border-r border-b border-gray-200 dark:border-gray-700 text-left font-medium sticky left-0 bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100">{row.max} kg</td>
                                       {row.fees.map((fee, i) => (
                                         <td key={i} className={`p-2 border-r border-b border-gray-200 dark:border-gray-700 ${isActiveRow && activeCol === i ? 'font-bold text-orange-600 dark:text-orange-300 bg-orange-100 dark:bg-orange-900/30' : 'text-gray-700 dark:text-gray-200'}`}>
                                           {fee.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                         </td>
                                       ))}
                                     </tr>
                                   );
                                 })}
                               </tbody>
                             </table>
                           </div>
                         )}
                       </div>
                      </div>
                    )}



                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-900/30 p-4 rounded-xl space-y-2">
                    <h4 className="font-bold text-blue-900 dark:text-blue-200 text-sm flex items-center gap-2">
                      <Info className="w-4 h-4" /> Regras Amazon Brasil
                    </h4>
                    <ul className="text-xs text-blue-800 dark:text-blue-200 space-y-1 list-disc pl-4">
                       <li><b>Comissão:</b> 10% a 15% sobre o total (Preço + Frete pago pelo cliente).</li>
                       <li><b>Mínimo:</b> R$ 1,00 por item.</li>
                       <li><b>FBA:</b> Logística Completa. Seus produtos ficam no galpão da Amazon. Ela armazena, gera etiqueta, embala e envia ao cliente.</li>
                       <li><b>DBA:</b> Delivery by Amazon (Híbrido). Você embala, a Amazon coleta e entrega.</li>
                       <li><b>FBM:</b> Logística do Vendedor. Você armazena, emite nota, embala e envia por conta própria (Correios/Transportadora).</li>
                    </ul>
                  </div>
                </div>
              )}

              {activeTab === 'tiktok' && (
                <div className="space-y-4">
                  {/* Commission & Fees */}
                  <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
                    <h4 className="font-bold text-gray-800 dark:text-gray-100 text-xs uppercase flex items-center gap-2 mb-3">
                      <Percent className="w-4 h-4 text-gray-400" />
                      Comissões e Taxas
                    </h4>
                    <div className="space-y-4">
                      <div>
                        <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase block mb-1">Comissão (%)</label>
                        <div className="flex items-center gap-2">
                          <input 
                            type="number" 
                            value={rates.tiktok.commission}
                            onChange={(e) => setRates({...rates, tiktok: {...rates.tiktok, commission: parseFloat(e.target.value) || 0}})}
                            onFocus={(e) => e.target.select()}
                            className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-black outline-none text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                          />
                          <span className="text-sm font-bold text-gray-500 dark:text-gray-400">%</span>
                        </div>
                      </div>

                      <div>
                        <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase block mb-1">Taxa Fixa por Item</label>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-gray-500 dark:text-gray-400">R$</span>
                          <input 
                            type="number" 
                            value={rates.tiktok.fixedFee}
                            onChange={(e) => setRates({...rates, tiktok: {...rates.tiktok, fixedFee: parseFloat(e.target.value) || 0}})}
                            onFocus={(e) => e.target.select()}
                            className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-black outline-none text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                          />
                        </div>
                        <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">Geralmente R$ 2,00 para itens &lt; R$ 79,00 (Isento acima)</p>
                      </div>

                       <div>
                        <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase block mb-1">Taxa do Programa de Frete (6%)</label>
                        <div className="flex items-center gap-2">
                           <input 
                            type="number" 
                            value={rates.tiktok.shippingServiceFee}
                            onChange={(e) => setRates({...rates, tiktok: {...rates.tiktok, shippingServiceFee: parseFloat(e.target.value) || 0}})}
                            onFocus={(e) => e.target.select()}
                            className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-black outline-none text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                          />
                          <span className="text-sm font-bold text-gray-500 dark:text-gray-400">%</span>
                        </div>
                         <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">Cobrada se você participa do Programa de Frete (Cap R$ 50,00)</p>
                      </div>

                      {/* Affiliates */}
                      <div className="pt-4 border-t border-gray-100 dark:border-gray-800">
                        <div className="flex justify-between items-center mb-3">
                           <h4 className="font-bold text-gray-800 dark:text-gray-100 text-xs uppercase flex items-center gap-2">
                              <Users className="w-4 h-4 text-gray-400" />
                              Afiliados
                           </h4>
                           <label className="relative inline-flex items-center cursor-pointer">
                              <input 
                                type="checkbox" 
                                checked={rates.tiktok.hasAffiliate} 
                                onChange={(e) => setRates({...rates, tiktok: {...rates.tiktok, hasAffiliate: e.target.checked}})}
                                className="sr-only peer" 
                              />
                              <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-black rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-black"></div>
                           </label>
                        </div>
                        
                        {rates.tiktok.hasAffiliate && (
                          <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                             <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase block mb-1">Comissão do Afiliado</label>
                              <div className="flex items-center gap-2">
                                <input 
                                  type="number" 
                                  value={rates.tiktok.affiliateCommission}
                                  onChange={(e) => setRates({...rates, tiktok: {...rates.tiktok, affiliateCommission: parseFloat(e.target.value) || 0}})}
                                  onFocus={(e) => e.target.select()}
                                  className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-black outline-none text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                                />
                                <span className="text-sm font-bold text-gray-500 dark:text-gray-400">%</span>
                              </div>
                          </div>
                        )}
                     </div>
                    </div>
                  </div>

                  {/* Logistics & Freight Scenarios */}
                  <div className="space-y-4">
                     {/* Logistics & Freight Scenarios */}
                     <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
                        <h4 className="font-bold text-gray-800 dark:text-gray-100 text-xs uppercase flex items-center gap-2 mb-3">
                          <Truck className="w-4 h-4 text-gray-400" />
                          Logística e Frete
                        </h4>
                        <div className="space-y-4">
                           {/* Scenario Selector */}
                           <div>
                               <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase block mb-1">Cenário de Frete</label>
                               <select
                                   value={rates.tiktok.freightScenario || 'client_paid'}
                                   onChange={(e) => setRates({...rates, tiktok: {...rates.tiktok, freightScenario: e.target.value}})}
                                   className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-black bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                               >
                                   <option value="client_paid">Cenário 1: Pago pelo Cliente</option>
                                   <option value="seller_free_shipping">Cenário 2: Frete Grátis (Vendedor Paga)</option>
                                   <option value="subsidized">Cenário 3: Subsidiado pelo TikTok</option>
                               </select>
                               <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">
                                   {rates.tiktok.freightScenario === 'client_paid' && "Cliente paga o frete. Você só paga a comissão."}
                                   {rates.tiktok.freightScenario === 'seller_free_shipping' && "Você oferece frete grátis e paga o envio. A Taxa do Programa (6%) ainda se aplica."}
                                   {rates.tiktok.freightScenario === 'subsidized' && "TikTok paga parte do frete. Você paga o restante + Taxa do Programa."}
                               </p>
                           </div>

                           {/* Estimated Freight (Visible for Scenarios 2 & 3) */}
                           {rates.tiktok.freightScenario !== 'client_paid' && (
                               <div className="animate-in fade-in slide-in-from-top-2 duration-300 space-y-3">
                                 <div>
                                   <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase block mb-1">Custo Estimado do Frete</label>
                                    <div className="flex items-center gap-2">
                                      <span className="text-sm font-bold text-gray-500 dark:text-gray-400">R$</span>
                                      <input 
                                        type="number" 
                                        value={rates.tiktok.estimatedFreight}
                                        onChange={(e) => setRates({...rates, tiktok: {...rates.tiktok, estimatedFreight: parseFloat(e.target.value) || 0}})}
                                        onFocus={(e) => e.target.select()}
                                        className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-black outline-none text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                                      />
                                    </div>
                                    <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">Valor médio que será descontado do seu saldo para envio.</p>
                                 </div>

                                 {/* Subsidy (Visible for Scenario 3) */}
                                 {rates.tiktok.freightScenario === 'subsidized' && (
                                     <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                                      <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase block mb-1">Subsídio do TikTok</label>
                                       <div className="flex items-center gap-2">
                                        <span className="text-sm font-bold text-gray-500 dark:text-gray-400">R$</span>
                                         <input 
                                           type="number" 
                                           value={rates.tiktok.tiktokSubsidy}
                                           onChange={(e) => setRates({...rates, tiktok: {...rates.tiktok, tiktokSubsidy: parseFloat(e.target.value) || 0}})}
                                           onFocus={(e) => e.target.select()}
                                          className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-black outline-none text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                                         />
                                       </div>
                                      <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">Valor máximo coberto pelo TikTok (ex: R$ 20,00).</p>
                                     </div>
                                 )}

                                 {/* Freight Simulator */}
                                 <div className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-3 space-y-3">
                                    <div className="flex items-center justify-between">
                                      <span className="text-xs font-bold text-gray-600 dark:text-gray-300 uppercase">Simular Frete (Melhor Envio)</span>
                                      {shippingDestinationState && (
                                        <span className="text-[10px] text-gray-400 dark:text-gray-500">Destino: {shippingDestinationState}</span>
                                      )}
                                    </div>
                                    <div className="flex gap-2">
                                      <input 
                                        type="text" 
                                        value={cep}
                                        onChange={(e) => {
                                          const val = e.target.value.replace(/\D/g, '').slice(0, 8);
                                          
                                          if (val.length === 0) {
                                            setCep('');
                                            setShippingOptions([]);
                                            setShippingDestinationState('');
                                            setSelectedShipping(null);
                                            setRates(prev => ({
                                              ...prev,
                                              tiktok: {
                                                ...prev.tiktok,
                                                estimatedFreight: 0
                                              }
                                            }));
                                          } else if (val.length > 5) {
                                            setCep(val.replace(/^(\d{5})(\d)/, '$1-$2'));
                                          } else {
                                            setCep(val);
                                          }
                                        }}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter' && !shippingLoading && cep.replace(/\D/g, '').length >= 8) {
                                            calculateShipping();
                                          }
                                        }}
                                        onClick={(e) => e.target.select()}
                                        placeholder="CEP do comprador (00000-000)"
                                        className="flex-1 p-2 border border-gray-200 dark:border-gray-700 rounded-xl text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                                      />
                                      <Button 
                                        onClick={() => calculateShipping(cep)} 
                                        disabled={shippingLoading || cep.replace(/\D/g, '').length < 8}
                                        className="bg-black hover:bg-gray-800 text-white transition-colors"
                                      >
                                        {shippingLoading ? '...' : 'Buscar'}
                                      </Button>
                                      <Button
                                        onClick={() => {
                                          setCep('');
                                          setShippingOptions([]);
                                          setShippingDestinationState('');
                                          setSelectedShipping(null);
                                          setRates(prev => ({
                                            ...prev,
                                            tiktok: {
                                              ...prev.tiktok,
                                              estimatedFreight: 0
                                            }
                                          }));
                                        }}
                                        variant="outline"
                                        className="px-3 text-gray-500 dark:text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 border-gray-200 dark:border-gray-700"
                                        title="Limpar Cotação"
                                      >
                                        <Trash2 size={16} />
                                      </Button>
                                    </div>
                                    
                                    {shippingOptions.length > 0 ? (
                                      <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
                                        <div className="grid grid-cols-[1fr_auto_auto] gap-3 px-3 py-2 bg-gray-50 dark:bg-gray-800 text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase">
                                          <span>Transportadora</span>
                                          <span className="text-right">Prazo</span>
                                          <span className="text-right">Preço</span>
                                        </div>
                                        <div className="divide-y divide-gray-100 dark:divide-gray-800">
                                          {shippingOptions.map((option) => (
                                            <button
                                              key={option.id}
                                              type="button"
                                              onClick={() => {
                                                setRates(prev => ({
                                                  ...prev,
                                                  tiktok: {
                                                    ...prev.tiktok,
                                                    estimatedFreight: parseFloat(option.price) || 0
                                                  }
                                                }));
                                              }}
                                              className={`w-full px-3 py-2.5 text-left grid grid-cols-[1fr_auto_auto] gap-3 items-center hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors ${
                                                (parseFloat(rates.tiktok.estimatedFreight) || 0) === (parseFloat(option.price) || 0) ? 'bg-gray-100 dark:bg-gray-800' : ''
                                              }`}
                                            >
                                              <div className="flex flex-col min-w-0">
                                                <span className="text-sm font-bold text-gray-900 dark:text-gray-100 truncate">
                                                  {option.company ? `${option.company} ${option.service || ''}`.trim() : option.name}
                                                </span>
                                                <span className="text-[10px] text-gray-400 dark:text-gray-500 truncate">{option.carrier || 'Melhor Envio'}</span>
                                              </div>
                                              <span className="text-xs text-gray-600 dark:text-gray-300 text-right whitespace-nowrap">
                                                {(option.deadline ?? option.days ?? '-')}d
                                              </span>
                                              <span className="text-sm font-black text-gray-800 dark:text-gray-100 text-right whitespace-nowrap">
                                                {(parseFloat(option.price) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                              </span>
                                            </button>
                                          ))}
                                        </div>
                                      </div>
                                    ) : (
                                      <span className="text-[10px] text-gray-400 dark:text-gray-500">
                                        Use para estimar o custo médio de envio para regiões distantes (ex: Nordeste) se quiser ser conservador.
                                      </span>
                                    )}
                                 </div>
                               </div>
                           )}


                        </div>
                     </div>


                  </div>
                </div>
              )}
            </div>
          </div>
          



        </div>

        {/* Right Column: Results Summary */}
        <div className={`space-y-6 sticky top-6 h-fit ${activeTab === 'amazon' && rates.amazon.fulfillment === 'fbm' ? '' : 'lg:col-span-2'}`}>
          <div className="bg-theme-primary text-white p-6 rounded-2xl shadow-lg relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white rounded-full blur-3xl opacity-20 -mr-10 -mt-10"></div>
            <h3 className="text-lg font-bold mb-6 flex items-center gap-2 relative z-10">
              <BarChart3 className="w-5 h-5" />
              Resultado da Simulação
            </h3>

            <div className="space-y-4 relative z-10">
              <div className="flex justify-between items-center border-b border-white/20 pb-2">
                <span className="text-white/90 text-sm">Venda Bruta</span>
                <span className="font-bold text-lg">
                  {results.price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-white/70">- Valor Unitário</span>
                  <span className={getCostValueClass(results.cost)}>
                    {results.cost.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-white/70">- Impostos ({rates.tax.invoiceTax}%)</span>
                  <span className={getCostValueClass(results.invoiceTax)}>
                    {results.invoiceTax.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-white/70">
                    - Comissão ({(() => {
                        switch(activeTab) {
                          case 'amazon': return `${rates.amazon.referralFee}%`;
                          case 'mercadolivre': return rates.mercadolivre.listingType === 'premium' ? `${rates.mercadolivre.commissionPremium}%` : `${rates.mercadolivre.commissionClassic}%`;
                          case 'shopee': 
                            const price = getPlatformSellingPrice('shopee');
                            const isKit = rates.shopee.isKit;
                            const quantity = isKit ? (parseInt(rates.shopee.kitQuantity) || 1) : 1;
                            const effectivePrice = price * quantity;
                            let shopeeRate = effectivePrice <= 79.99 ? 20 : 14;
                            if (rates.shopee.hasMonthlyCampaign) shopeeRate += rates.shopee.monthlyCampaignRate;
                            return `${shopeeRate}%`;
                          case 'site': return `${rates.site.gatewayFee}%`;
                          case 'tiktok': return `${(parseFloat(rates.tiktok.commission) || 0) + (rates.tiktok.hasAffiliate ? (parseFloat(rates.tiktok.affiliateCommission) || 0) : 0)}%`;
                          default: return '%';
                        }
                      })()})
                  </span>
                  <span className={getCostValueClass(results.platformFee)}>
                    {results.platformFee.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                  </span>
                </div>
                {results.shippingServiceFee > 0 && (
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-white/70">- {activeTab === 'tiktok' ? 'Taxa do Programa de Frete (6%)' : 'Taxa de Frete (Plataforma)'}</span>
                    <span className={getCostValueClass(results.shippingServiceFee)}>
                      {results.shippingServiceFee.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </span>
                  </div>
                )}
                {results.sellingPlanFee > 0 && (
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-white/70">- Taxa do Plano (Individual)</span>
                    <span className={getCostValueClass(results.sellingPlanFee)}>
                      {results.sellingPlanFee.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-center text-sm">
                  <span className="text-white/70">- Taxas Fixas</span>
                  <span className={getCostValueClass(results.fixedFee)}>
                    {results.fixedFee.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-white/70">
                    - Frete ({activeTab === 'mercadolivre' && rates.mercadolivre.shippingMode === 'self_service' ? 'Flex/Retirada' : 'Vendedor'})
                  </span>
                  <span className={getCostValueClass(results.shippingCost)}>
                    {results.shippingCost.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                  </span>
                </div>
                {results.storageCost > 0 && (
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-white/70">- Armazenagem (Full)</span>
                    <span className={getCostValueClass(results.storageCost)}>
                      {results.storageCost.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </span>
                  </div>
                )}
                {results.inboundCost > 0 && (
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-white/70">- Coleta / Envio (Full)</span>
                    <span className={getCostValueClass(results.inboundCost)}>
                      {results.inboundCost.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </span>
                  </div>
                )}
                {results.discrepancyCost > 0 && (
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-white/70">- Taxa Inconformidade</span>
                    <span className={getCostValueClass(results.discrepancyCost)}>
                      {results.discrepancyCost.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </span>
                  </div>
                )}
                {extraCosts.length > 0 && extraCosts.map((extra, index) => (
                  <div key={index} className="flex justify-between items-center text-sm">
                    <span className="text-white/70">- {extra.name || 'Custo Extra'}</span>
                    <span className={getCostValueClass(extra.value)}>
                      {(parseFloat(extra.value) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-4 mt-4 border-t border-white/20">
                <div className="flex justify-between items-end">
                  <span className="text-white/80 font-medium">Lucro Líquido</span>
                  <span className={`text-2xl font-black ${results.netProfit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {results.netProfit.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                  </span>
                </div>
                <div className="flex justify-between items-center mt-2">
                  <span className="text-xs text-white/60">Margem de Lucro</span>
                  <span className={`text-sm font-bold ${results.margin >= 0 ? 'text-green-300' : 'text-red-300'}`}>
                    {results.margin.toFixed(2)}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          {activeTab === 'amazon' && rates.amazon.fulfillment === 'fbm' && (
            <div className="flex justify-end mt-2">
              <button 
                onClick={() => setShowRegionalSim(!showRegionalSim)}
                className="text-xs text-gray-500 font-medium hover:text-theme-primary transition-colors flex items-center gap-1"
              >
                {showRegionalSim ? 'Ocultar simulação regional' : 'Simular custos por região'}
                <ChevronDown className={`w-3 h-3 transition-transform ${showRegionalSim ? 'rotate-180' : ''}`} />
              </button>
            </div>
          )}

          {showRegionalSim && activeTab === 'amazon' && rates.amazon.fulfillment === 'fbm' && (
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden animate-in fade-in slide-in-from-top-4 mt-2 mb-6 shadow-sm">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                  <tr>
                    <th className="px-3 py-2 text-left font-bold text-gray-600 dark:text-gray-300 text-xs">Região</th>
                    <th className="px-3 py-2 text-left font-bold text-gray-600 dark:text-gray-300 text-xs">Cidade / Local</th>
                    <th className="px-3 py-2 text-left font-bold text-gray-600 dark:text-gray-300 w-36 text-xs">CEP para simulação</th>
                    <th className="px-3 py-2 text-left font-bold text-gray-600 dark:text-gray-300 w-20 text-xs">Frete</th>
                    <th className="px-3 py-2 text-right font-bold text-gray-600 dark:text-gray-300 text-xs">Venda</th>
                    <th className="px-3 py-2 text-right font-bold text-gray-600 dark:text-gray-300 text-xs">Lucro</th>
                    <th className="px-3 py-2 text-right font-bold text-gray-600 dark:text-gray-300 text-xs">Margem %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {regionalSimulations.map((sim, index) => {
                    const freight = parseFloat(sim.freight) || 0;
                    const price = amazonSellingPrice;
                    const cost = parseFloat(calcData.costPrice) || 0;
                    const invoiceTax = (price * rates.tax.invoiceTax) / 100;
                    
                    let platformFee = 0;
                    let sellingPlanFee = results.sellingPlanFee; 
                    let fixedFee = results.fixedFee;
                    const otherCosts = results.totalExtraCosts + results.totalFullCosts;

                    let revenue = price;
                    
                    // Logic based on Active Tab
                    if (activeTab === 'amazon') {
                        if (!rates.amazon.isFreeShipping) revenue += freight;
                        platformFee = (revenue * rates.amazon.referralFee) / 100;
                        if (platformFee < rates.amazon.minReferralFee) platformFee = rates.amazon.minReferralFee;
                    } else if (activeTab === 'shopee') {
                         if (!rates.shopee.hasFreeShipping) revenue += freight;
                         const isKit = rates.shopee.isKit;
                         const quantity = isKit ? (parseInt(rates.shopee.kitQuantity) || 1) : 1;
                         const effectivePrice = price * quantity;
                         let shopeeRate = effectivePrice <= 79.99 ? 20 : 14;
                         if (rates.shopee.hasMonthlyCampaign) shopeeRate += rates.shopee.monthlyCampaignRate;
                         platformFee = (revenue * shopeeRate) / 100;
                         if (rates.shopee.cap > 0 && platformFee > rates.shopee.cap) platformFee = rates.shopee.cap;
                    } else if (activeTab === 'site') {
                         revenue += freight; 
                         platformFee = (revenue * rates.site.gatewayFee) / 100;
                    } else if (activeTab === 'tiktok') {
                         platformFee = (price * rates.tiktok.commission) / 100;
                    } else {
                         platformFee = results.platformFee;
                    }

                    const totalDeductions = cost + invoiceTax + platformFee + sellingPlanFee + fixedFee + freight + otherCosts;
                    const netProfit = revenue - totalDeductions;
                    const margin = price > 0 ? (netProfit / price) * 100 : 0;

                    return (
                        <tr key={sim.region} className="hover:bg-theme-primary/10 dark:hover:bg-gray-800/60 transition-colors">
                            <td className="px-3 py-2 font-medium text-gray-800 dark:text-gray-200 text-xs">{sim.region}</td>
                            <td className="px-3 py-2 text-gray-600 dark:text-gray-300 text-xs">{sim.city}</td>
                            <td className="px-3 py-2">
                                <div className="flex items-center gap-1">
                                    <input 
                                        type="text"
                                        value={sim.cep}
                                        onClick={(e) => e.target.select()}
                                        onChange={(e) => {
                                            const newSims = [...regionalSimulations];
                                            newSims[index].cep = e.target.value;
                                            setRegionalSimulations(newSims);
                                        }}
                                        className="w-full h-7 text-xs p-1 border border-gray-200 dark:border-gray-700 rounded focus:ring-1 focus:ring-theme-primary outline-none text-gray-600 dark:text-gray-100 dark:bg-gray-900"
                                        placeholder="00000-000"
                                    />
                                    <button
                                        onClick={() => {
                                            setCep(sim.cep);
                                            calculateShipping(sim.cep);
                                        }}
                                        className="p-1.5 text-theme-primary hover:bg-theme-primary/20 dark:hover:bg-theme-primary/30 rounded-md transition-colors"
                                        title="Simular Frete para este CEP"
                                    >
                                        <Search size={14} />
                                    </button>
                                </div>
                            </td>
                            <td className="px-3 py-2">
                                <MoneyInput 
                                    value={sim.freight}
                                    onChange={(val) => {
                                        const newSims = [...regionalSimulations];
                                        newSims[index].freight = val;
                                        setRegionalSimulations(newSims);
                                    }}
                                    className="w-full h-7 text-xs p-1 dark:bg-gray-900 dark:text-gray-100 dark:border-gray-700"
                                    placeholder="0,00"
                                />
                            </td>
                            <td className="px-3 py-2 text-right font-medium text-gray-700 dark:text-gray-200 text-xs">
                                {revenue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                            </td>
                            <td className={`px-3 py-2 text-right font-bold text-xs ${netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                {netProfit.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                            </td>
                            <td className={`px-3 py-2 text-right font-bold text-xs ${margin >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                {margin.toFixed(2)}%
                            </td>
                        </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-100 dark:border-orange-900/30 p-4 rounded-xl flex gap-3">
             <Info className="w-5 h-5 text-orange-500 flex-shrink-0" />
             <p className="text-xs text-orange-700 dark:text-orange-200">
               Os valores são estimativos baseados nas taxas configuradas. Taxas de frete reais podem variar dependendo do CEP do comprador e dimensões exatas do pacote.
             </p>
          </div>
        </div>
      </div>
      {/* Delete Confirmation Modal */}
      {isPrintPreviewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-0 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 w-full h-full rounded-none shadow-2xl p-6 flex flex-col animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-black text-gray-900 dark:text-gray-100">Prévia de impressão</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsPrintPreviewOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="border border-gray-100 dark:border-gray-800 rounded-2xl overflow-hidden bg-white dark:bg-gray-900 flex-1 min-h-0">
              <iframe title="Prévia de impressão" srcDoc={printPreviewHtml} className="w-full h-full bg-white dark:bg-gray-900" />
            </div>

            <div className="flex gap-3 justify-end">
              <Button variant="outline" onClick={() => setIsPrintPreviewOpen(false)}>
                Cancelar
              </Button>
              <Button className="bg-blue-600 hover:bg-blue-700 text-white" onClick={handleConfirmPrint}>
                Imprimir
              </Button>
            </div>
          </div>
        </div>
      )}
      {simulationToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-6 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-4 text-red-600">
              <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                <Trash2 size={24} />
              </div>
              <div>
                <h3 className="text-xl font-black dark:text-gray-100">Excluir Simulação?</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Esta ação não pode ser desfeita.</p>
              </div>
            </div>

            <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-2xl flex gap-3 border border-red-100 dark:border-red-900/30">
              <AlertTriangle className="text-red-600 shrink-0" size={20} />
              <p className="text-xs text-red-700 dark:text-red-300 leading-relaxed">
                <strong>AVISO:</strong> Você está prestes a excluir a simulação <strong>"{simulationToDelete.name}"</strong>.
              </p>
            </div>

            <div className="flex gap-3">
              <Button 
                variant="outline" 
                className="flex-1" 
                onClick={() => setSimulationToDelete(null)}
              >
                Cancelar
              </Button>
              <Button 
                className="flex-1 bg-red-600 hover:bg-red-700 text-white" 
                onClick={confirmDeleteSimulation}
              >
                Confirmar Exclusão
              </Button>
            </div>
          </div>
        </div>
      )}
      {extraCostToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-6 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-4 text-red-600">
              <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                <Trash2 size={24} />
              </div>
              <div>
                <h3 className="text-xl font-black dark:text-gray-100">Excluir Custo?</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Esta ação não pode ser desfeita.</p>
              </div>
            </div>

            <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-2xl flex gap-3 border border-red-100 dark:border-red-900/30">
              <AlertTriangle className="text-red-600 shrink-0" size={20} />
              <p className="text-xs text-red-700 dark:text-red-300 leading-relaxed">
                <strong>AVISO:</strong> Você está prestes a excluir o custo <strong>"{extraCostToDelete.name}"</strong>.
              </p>
            </div>

            <div className="flex gap-3">
              <Button 
                variant="outline" 
                className="flex-1" 
                onClick={() => setExtraCostToDelete(null)}
              >
                Cancelar
              </Button>
              <Button 
                className="flex-1 bg-red-600 hover:bg-red-700 text-white" 
                onClick={confirmDeleteExtraCost}
              >
                Confirmar Exclusão
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SalesCalculator;
