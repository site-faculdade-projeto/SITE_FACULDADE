import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Helmet } from 'react-helmet';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { X } from 'lucide-react';
import Header from '@/components/Header';
import HeroCarousel from '@/components/HeroCarousel';
import ProductGrid from '@/components/ProductGrid';
import Footer from '@/components/Footer';
import ProductDetail from '@/components/ProductDetail';
import Cart from '@/components/Cart';
import BackToTop from '@/components/BackToTop';
import ProductFilters from '@/components/ProductFilters';
import { Toaster } from '@/components/ui/toaster';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { useCart } from '@/context/CartContext';
import { isActiveFlag, isCategoryPublic } from '@/lib/categoryVisibility';
import { matchesSearchText, normalizeSearchMatchingOptions, normalizeSearchText } from '@/lib/searchText';
import {
  normalizeArtisanProductForShowcase,
  normalizeShowcaseProductRefs,
  parseShowcaseProductRef,
  SHOWCASE_PRODUCT_SOURCE_ARTISAN
} from '@/lib/showcaseProducts';

const toBooleanSetting = (value, fallback = true) => {
  if (value === undefined || value === null) return fallback;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (['0', 'false', 'off', 'no'].includes(normalized)) return false;
    if (['1', 'true', 'on', 'yes'].includes(normalized)) return true;
  }
  if (typeof value === 'number') return value !== 0;
  return Boolean(value);
};

const normalizeNavigationCategoryId = (value) => String(value || '').trim().toLowerCase();

const normalizeNavigationCategoryKey = (value) => normalizeNavigationCategoryId(value)
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '');

const includesNormalizedSearch = (source, query, options) => {
  const normalizedQuery = normalizeSearchText(query, options);
  if (!normalizedQuery) return true;
  const normalizedSource = normalizeSearchText(source, options);
  return Boolean(normalizedSource) && normalizedSource.includes(normalizedQuery);
};


function Home() {
  const { user, logoutUser } = useAuth();
  const { products, artisanProducts, categories: dbCategories, settings } = useData();
  const publicDbCategories = useMemo(
    () => (dbCategories || []).filter(isCategoryPublic),
    [dbCategories]
  );
  const activeProducts = useMemo(
    () => (products || []).filter((product) => isActiveFlag(product?.is_active ?? product?.isActive)),
    [products]
  );
  const approvedArtisanProducts = useMemo(
    () => (artisanProducts || []).map(normalizeArtisanProductForShowcase),
    [artisanProducts]
  );
  const publicCategoryIds = useMemo(
    () => new Set(publicDbCategories.map((cat) => String(cat.slug ?? cat.id))),
    [publicDbCategories]
  );
  const categoryDisplayOrder = useMemo(() => {
    const publicCategoryById = new Map();
    const publicCategoryBySlug = new Map();

    publicDbCategories.forEach((category) => {
      const idKey = normalizeNavigationCategoryId(category?.id);
      const slugKey = normalizeNavigationCategoryId(category?.slug);
      if (idKey) publicCategoryById.set(idKey, category);
      if (slugKey) publicCategoryBySlug.set(slugKey, category);
    });

    const configuredItems = (Array.isArray(settings?.navItems) ? settings.navItems : [])
      .slice()
      .sort((a, b) => (a?.order || 0) - (b?.order || 0));

    const orderMap = new Map();
    const registeredCategoryKeys = new Set();
    let nextOrder = 0;

    const registerCategoryOrder = (value) => {
      const normalizedId = normalizeNavigationCategoryId(value);
      const normalizedLoose = normalizeNavigationCategoryKey(value);

      if (normalizedId && !orderMap.has(normalizedId)) {
        orderMap.set(normalizedId, nextOrder);
      }
      if (normalizedLoose && !orderMap.has(normalizedLoose)) {
        orderMap.set(normalizedLoose, nextOrder);
      }
      if (normalizedId || normalizedLoose) {
        nextOrder += 1;
      }
    };

    configuredItems.forEach((item) => {
      const rawId = normalizeNavigationCategoryId(item?.id);
      const matchedCategory = (rawId && (publicCategoryBySlug.get(rawId) || publicCategoryById.get(rawId))) || null;
      const candidateValues = matchedCategory
        ? [matchedCategory.slug, matchedCategory.id, matchedCategory.name]
        : [item?.id, item?.label];
      const dedupeKey = candidateValues
        .map((value) => normalizeNavigationCategoryKey(value))
        .find(Boolean);

      if (!dedupeKey || registeredCategoryKeys.has(dedupeKey)) return;

      registeredCategoryKeys.add(dedupeKey);
      candidateValues.forEach(registerCategoryOrder);
    });

    publicDbCategories.forEach((category) => {
      const dedupeKey = normalizeNavigationCategoryKey(category?.slug || category?.id || category?.name);
      if (!dedupeKey || registeredCategoryKeys.has(dedupeKey)) return;

      registeredCategoryKeys.add(dedupeKey);
      [category?.slug, category?.id, category?.name].forEach(registerCategoryOrder);
    });

    return orderMap;
  }, [publicDbCategories, settings?.navItems]);
  const searchMatchingOptions = useMemo(
    () => normalizeSearchMatchingOptions(settings?.searchBarStyle),
    [settings?.searchBarStyle]
  );
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = searchParams.get('q');
  const categoryQuery = searchParams.get('categoria') || searchParams.get('category') || '';
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const pendingScrollRef = useRef(false);
  const { 
    cartItems, 
    cartItemsCount, 
    isCartOpen, 
    setIsCartOpen, 
    addToCart, 
    updateCartQuantity, 
    removeFromCart, 
    clearCart 
  } = useCart();

  const normalizeCategorySelection = (categoryId) => {
    const requestedId = categoryId === 'all' ? 'all' : String(categoryId);
    return requestedId === 'all'
      ? 'all'
      : (publicCategoryIds.has(requestedId) ? requestedId : 'all');
  };

  const updateCategoryQueryParam = (categoryId, replaceHistory = false) => {
    const nextParams = new URLSearchParams(searchParams);
    if (categoryId === 'all') {
      nextParams.delete('categoria');
      nextParams.delete('category');
    } else {
      nextParams.set('categoria', categoryId);
      nextParams.delete('category');
    }
    setSearchParams(nextParams, { replace: replaceHistory });
  };

  // Handle navigation from other pages with category selection or cart open
  useEffect(() => {
    if (location.state?.scrollToTopHome) {
      const clearedParams = new URLSearchParams(location.search);
      clearedParams.delete('q');
      clearedParams.delete('categoria');
      clearedParams.delete('category');

      setSelectedCategory('all');
      setFilters({
        categories: [],
        brands: [],
        priceRange: null
      });
      setSearchParams(clearedParams, { replace: true });
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      navigate(
        {
          pathname: location.pathname,
          search: clearedParams.toString() ? `?${clearedParams.toString()}` : ''
        },
        { replace: true, state: {} }
      );
      return;
    }

    if (location.state?.selectCategory) {
      handleCategorySelect(location.state.selectCategory, false, true);
      // Clear state to prevent re-triggering on reload
      navigate(
        { pathname: location.pathname, search: location.search },
        { replace: true, state: {} }
      );
    }
    
    if (location.state?.openCart) {
      setIsCartOpen(true);
      // Clear state to prevent re-triggering on reload
      navigate(
        { pathname: location.pathname, search: location.search },
        { replace: true, state: {} }
      );
    }
  }, [location.pathname, location.search, location.state, navigate, setIsCartOpen, setSearchParams]);

  // Filter States
  const [filters, setFilters] = useState({
    categories: [],
    brands: [],
    priceRange: null
  });

  // Derived filter data
  const filterOptions = useMemo(() => {
    if (!activeProducts) return { categories: [], brands: [], priceRange: [0, 1000] };

    let categories = [];
    if (publicDbCategories && publicDbCategories.length > 0) {
      categories = publicDbCategories.map(cat => ({ id: String(cat.slug ?? cat.id), label: cat.name }));
    } else {
      categories = Array.from(new Set(activeProducts.map(p => p.category)))
        .filter(Boolean)
        .map(cat => ({ id: String(cat), label: String(cat).charAt(0).toUpperCase() + String(cat).slice(1) }));
    }

    const priceRanges = [
      { id: '0-25', min: 0, max: 25 },
      { id: '25-50', min: 25, max: 50 },
      { id: '50-100', min: 50, max: 100 },
      { id: '100-250', min: 100, max: 250 },
      { id: '250-500', min: 250, max: 500 },
      { id: '500-1000', min: 500, max: 1000 },
      { id: '1000-2500', min: 1000, max: 2500 },
      { id: '2500-5000', min: 2500, max: 5000 },
      { id: '5000+', min: 5000, max: null }
    ];
    const selectedRange = priceRanges.find(range => range.id === filters.priceRange);
    const activeCategoryIds = filters.categories.length > 0
      ? filters.categories
      : (selectedCategory === 'all' ? [] : [selectedCategory]);
    const brandSourceProducts = activeProducts.filter(product => {
      if (searchQuery) {
        const query = normalizeSearchText(searchQuery, searchMatchingOptions);
        const matchesSearch =
          includesNormalizedSearch(product.name, query, searchMatchingOptions) ||
          includesNormalizedSearch(product.description, query, searchMatchingOptions) ||
          includesNormalizedSearch(product.brand, query, searchMatchingOptions) ||
          includesNormalizedSearch(product.category, query, searchMatchingOptions);

        if (!matchesSearch) return false;
      }

      const productCategory = String(product.category ?? '');
      const categoryMatch = activeCategoryIds.length === 0 || activeCategoryIds.includes(productCategory);
      const currentPrice = product.promotionalPrice || product.price;
      const priceMatch = !selectedRange
        ? true
        : currentPrice >= selectedRange.min && (selectedRange.max === null || currentPrice <= selectedRange.max);

      return categoryMatch && priceMatch;
    });

    const prices = activeProducts.map(p => p.promotionalPrice || p.price);
    const minPrice = Math.floor(Math.min(...prices, 0));
    const maxPrice = Math.ceil(Math.max(...prices, 1000));

    return { categories, brands: [], priceRange: [minPrice, maxPrice] };
  }, [activeProducts, publicDbCategories, filters.categories, filters.priceRange, searchQuery, searchMatchingOptions, selectedCategory]);

  // Reset filters when search query changes
  useEffect(() => {
    if (searchQuery) {
      setSelectedCategory('all');
      setFilters({
        categories: [],
        brands: [],
        priceRange: null
      });
    }
  }, [searchQuery, filterOptions.priceRange]);

  useEffect(() => {
    if (searchQuery) return;
    const normalizedCategory = normalizeCategorySelection(categoryQuery);
    setSelectedCategory((prev) => (prev === normalizedCategory ? prev : normalizedCategory));
    setFilters((prev) => {
      const nextCategories = normalizedCategory === 'all' ? [] : [normalizedCategory];
      const sameCategories = prev.categories.length === nextCategories.length
        && prev.categories.every((item, index) => item === nextCategories[index]);
      return sameCategories ? prev : { ...prev, categories: nextCategories };
    });
  }, [categoryQuery, publicCategoryIds, searchQuery]);

  const [sortBy, setSortBy] = useState('newest');

  // Update price filter when products load
  const handleFilterChange = (type, id, value) => {
    if (type === 'clear') {
      setSelectedCategory('all');
      setFilters({
        categories: [],
        brands: [],
        priceRange: null
      });
      updateCategoryQueryParam('all');
      return;
    }

    if (type === 'priceRange') {
      setFilters(prev => ({ ...prev, priceRange: value ? id : null }));
      return;
    }

    const key = type === 'category' ? 'categories' : 'brands';
    const normalizedId = type === 'category' ? String(id) : id;
    
    setFilters(prev => {
      const currentList = prev[key];
      if (value) {
        // If selecting a category from sidebar, update selectedCategory if it was 'all'
        if (type === 'category' && selectedCategory === 'all') {
            // Optional: setSelectedCategory(id); 
        }
        return { ...prev, [key]: [...currentList, normalizedId] };
      } else {
        return { ...prev, [key]: currentList.filter(item => item !== normalizedId) };
      }
    });
  };

  const handleCategorySelect = (categoryId, scrollToProducts = true, replaceHistory = false) => {
    const normalizedId = normalizeCategorySelection(categoryId);
    setSelectedCategory(normalizedId);
    setFilters(prev => ({
      ...prev,
      categories: normalizedId === 'all' ? [] : [normalizedId],
      brands: [],
      priceRange: null
    }));
    updateCategoryQueryParam(normalizedId, replaceHistory);
    
    if (scrollToProducts) {
      pendingScrollRef.current = true;
    }
  };
  
  useEffect(() => {
    if (!pendingScrollRef.current) return;
    pendingScrollRef.current = false;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const productsSection = document.getElementById('products');
        if (productsSection) {
          productsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }, [selectedCategory]);

  const sortedAndFilteredProducts = useMemo(() => {
    if (!activeProducts) return [];
    const priceRanges = [
      { id: '0-25', min: 0, max: 25 },
      { id: '25-50', min: 25, max: 50 },
      { id: '50-100', min: 50, max: 100 },
      { id: '100-250', min: 100, max: 250 },
      { id: '250-500', min: 250, max: 500 },
      { id: '500-1000', min: 500, max: 1000 },
      { id: '1000-2500', min: 1000, max: 2500 },
      { id: '2500-5000', min: 2500, max: 5000 },
      { id: '5000+', min: 5000, max: null }
    ];
    const selectedRange = priceRanges.find(range => range.id === filters.priceRange);
    
    const hasAnySidebarFilter = filters.categories.length > 0 || filters.brands.length > 0 || !!filters.priceRange;
    const shouldIncludeArtisanProducts = Boolean(searchQuery) || selectedCategory !== 'all' || filters.categories.length > 0;

    const ecommerceMatches = activeProducts.filter(product => {
      // Search Filter
      if (searchQuery) {
        const query = normalizeSearchText(searchQuery, searchMatchingOptions);
        const matchesSearch =
          includesNormalizedSearch(product.name, query, searchMatchingOptions) ||
          includesNormalizedSearch(product.description, query, searchMatchingOptions) ||
          includesNormalizedSearch(product.brand, query, searchMatchingOptions) ||
          includesNormalizedSearch(product.category, query, searchMatchingOptions);
        
        if (!matchesSearch) return false;
      }

      const productCategory = String(product.category ?? '');
      const categoryMatch = !hasAnySidebarFilter || filters.categories.length === 0
        ? true
        : filters.categories.includes(productCategory);
      const brandMatch = filters.brands.length === 0 || filters.brands.includes(product.brand);
      
      const currentPrice = product.promotionalPrice || product.price;
      const priceMatch = !selectedRange
        ? true
        : currentPrice >= selectedRange.min && (selectedRange.max === null || currentPrice <= selectedRange.max);

      return categoryMatch && brandMatch && priceMatch;
    });

    const artisanMatches = shouldIncludeArtisanProducts ? approvedArtisanProducts.filter((product) => {
      if (searchQuery) {
        const query = normalizeSearchText(searchQuery, searchMatchingOptions);
        const matchesSearch =
          includesNormalizedSearch(product.name, query, searchMatchingOptions) ||
          includesNormalizedSearch(product.description, query, searchMatchingOptions) ||
          includesNormalizedSearch(product.category_name, query, searchMatchingOptions) ||
          includesNormalizedSearch(product.artisan_name, query, searchMatchingOptions);

        if (!matchesSearch) return false;
      }

      const productCategory = String(product.category ?? product.categorySlug ?? product.categoryId ?? '');
      const categoryMatch = !hasAnySidebarFilter || filters.categories.length === 0
        ? true
        : filters.categories.includes(productCategory);

      const priceMatch = !selectedRange;

      return categoryMatch && priceMatch;
    }) : [];

    let result = [...ecommerceMatches, ...artisanMatches];

    if (searchQuery && artisanMatches.length === 0) {
      const query = normalizeSearchText(searchQuery, searchMatchingOptions);
      result = [
        ...ecommerceMatches,
        ...approvedArtisanProducts.filter((product) => (
          includesNormalizedSearch(product.name, query, searchMatchingOptions) ||
          includesNormalizedSearch(product.description, query, searchMatchingOptions) ||
          includesNormalizedSearch(product.category_name, query, searchMatchingOptions) ||
          includesNormalizedSearch(product.artisan_name, query, searchMatchingOptions)
        ))
      ];
    }

    const showAllProductsInNavigationOrder = selectedCategory === 'all'
      && !searchQuery
      && filters.categories.length === 0
      && filters.brands.length === 0
      && !filters.priceRange;

    if (showAllProductsInNavigationOrder) {
      const originalIndexMap = new Map(activeProducts.map((product, index) => [String(product?.id ?? `idx-${index}`), index]));
      result.sort((a, b) => {
        const aCategory = String(a?.category ?? '');
        const bCategory = String(b?.category ?? '');
        const aOrder = categoryDisplayOrder.get(normalizeNavigationCategoryId(aCategory))
          ?? categoryDisplayOrder.get(normalizeNavigationCategoryKey(aCategory))
          ?? Number.MAX_SAFE_INTEGER;
        const bOrder = categoryDisplayOrder.get(normalizeNavigationCategoryId(bCategory))
          ?? categoryDisplayOrder.get(normalizeNavigationCategoryKey(bCategory))
          ?? Number.MAX_SAFE_INTEGER;

        if (aOrder !== bOrder) return aOrder - bOrder;

        const aIndex = originalIndexMap.get(String(a?.id)) ?? Number.MAX_SAFE_INTEGER;
        const bIndex = originalIndexMap.get(String(b?.id)) ?? Number.MAX_SAFE_INTEGER;
        return aIndex - bIndex;
      });

      return result;
    }

    // Apply Sorting
    switch (sortBy) {
      case 'newest':
        result.sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0)); // Simple proxy for newest
        break;
      case 'price_asc':
        result.sort((a, b) => (a.promotionalPrice || a.price) - (b.promotionalPrice || b.price));
        break;
      case 'price_desc':
        result.sort((a, b) => (b.promotionalPrice || b.price) - (a.promotionalPrice || a.price));
        break;
      case 'rating':
        result.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        break;
      default:
        break;
    }

    return result;
  }, [activeProducts, approvedArtisanProducts, categoryDisplayOrder, filters, searchQuery, searchMatchingOptions, selectedCategory, sortBy]);

  const dynamicBrandOptions = useMemo(
    () => Array.from(new Set(sortedAndFilteredProducts.map((product) => product.brand).filter(Boolean)))
      .sort((a, b) => a.localeCompare(b, 'pt-BR'))
      .map((brand) => ({ id: brand, label: brand })),
    [sortedAndFilteredProducts]
  );

  useEffect(() => {
    const availableBrandIds = new Set(dynamicBrandOptions.map((brand) => brand.id));
    setFilters((prev) => {
      if (prev.brands.length === 0) return prev;
      const nextBrands = prev.brands.filter((brandId) => availableBrandIds.has(brandId));
      return nextBrands.length === prev.brands.length ? prev : { ...prev, brands: nextBrands };
    });
  }, [dynamicBrandOptions]);

  const gridTitle = useMemo(() => {
    const hasAnySidebarFilter = filters.categories.length > 0 || filters.brands.length > 0 || !!filters.priceRange;
    if (searchQuery) {
      return `Resultados da busca por: "${searchQuery}"`;
    }
    if (filters.categories.length === 1) {
      const cat = filterOptions.categories.find(c => c.id === filters.categories[0]);
      return cat ? cat.label : "Ofertas";
    }
    if (hasAnySidebarFilter && selectedCategory !== 'all') {
      const cat = filterOptions.categories.find(c => c.id === selectedCategory);
      return cat ? cat.label : "Ofertas";
    }
    return settings?.titlesStyle?.text || "Produtos";
  }, [selectedCategory, filters.categories, filters.brands, filters.priceRange, filterOptions.categories, searchQuery, settings]);

  const inlineCategoryShowcases = useMemo(() => {
    const canRenderShowcases = selectedCategory === 'all'
      && !searchQuery
      && filters.categories.length === 0
      && filters.brands.length === 0
      && !filters.priceRange;

    if (!canRenderShowcases) return [];

    const rawShowcases = Array.isArray(settings?.categoryShowcases) ? settings.categoryShowcases : [];
    const normalized = rawShowcases
      .map((item, index) => ({
        id: String(item?.id || `showcase-${index}`),
        active: item?.active !== false,
        productIds: Array.isArray(item?.productIds) ? item.productIds.map((id) => String(id)) : [],
        productRefs: normalizeShowcaseProductRefs(item?.productRefs, item?.productIds),
        name: String(item?.name || ''),
        subtitle: String(item?.subtitle || ''),
        bannerImage: String(item?.bannerImage || ''),
        bannerAlt: String(item?.bannerAlt || ''),
        bannerHeight: Number.isFinite(Number(item?.bannerHeight)) ? Number(item.bannerHeight) : 320,
        bannerGapToCards: Number.isFinite(Number(item?.bannerGapToCards)) ? Number(item.bannerGapToCards) : 16,
        matchBannerHeightToCards: Boolean(item?.matchBannerHeightToCards),
        showBannerOnHome: item?.showBannerOnHome !== false,
        showProductsOnHome: item?.showProductsOnHome !== false,
        bannerLayout: item?.bannerLayout === 'side' ? 'side' : 'top',
        showTitleWithBanner: Boolean(item?.showTitleWithBanner),
        brandCarousel: {
          enabled: Boolean(item?.brandCarousel?.enabled),
          displayMode: 'marquee',
          scrollDuration: Number.isFinite(Number(item?.brandCarousel?.scrollDuration))
            ? Number(item.brandCarousel.scrollDuration)
            : (Number.isFinite(Number(item?.brandCarousel?.autoplaySeconds)) ? Number(item.brandCarousel.autoplaySeconds) : 40),
          logoHeight: Number.isFinite(Number(item?.brandCarousel?.logoHeight)) ? Number(item.brandCarousel.logoHeight) : 56,
          logoGap: Number.isFinite(Number(item?.brandCarousel?.logoGap)) ? Number(item.brandCarousel.logoGap) : 12,
          slides: Array.isArray(item?.brandCarousel?.slides)
            ? item.brandCarousel.slides.map((slide, slideIndex) => ({
              id: String(slide?.id || `brand-slide-${index}-${slideIndex}`),
              image: String(slide?.image || ''),
              alt: String(slide?.alt || ''),
              label: String(slide?.label || ''),
              productIds: Array.isArray(slide?.productIds) ? slide.productIds.map((id) => String(id)) : [],
              linkedRoundItemId: String(slide?.linkedRoundItemId || '')
            }))
            : []
        },
        roundImageLinks: {
          enabled: Boolean(item?.roundImageLinks?.enabled),
          imageSize: Number.isFinite(Number(item?.roundImageLinks?.imageSize)) ? Number(item.roundImageLinks.imageSize) : 100,
          labelSize: Number.isFinite(Number(item?.roundImageLinks?.labelSize)) ? Number(item.roundImageLinks.labelSize) : 11,
          displayShape: item?.roundImageLinks?.displayShape === 'rectangle' ? 'rectangle' : 'circle',
          fitImageToCircle: item?.roundImageLinks?.fitImageToCircle !== false,
          rectangleWidth: Number.isFinite(Number(item?.roundImageLinks?.rectangleWidth)) ? Number(item.roundImageLinks.rectangleWidth) : 180,
          rectangleHeight: Number.isFinite(Number(item?.roundImageLinks?.rectangleHeight)) ? Number(item.roundImageLinks.rectangleHeight) : 260,
          cardsTopSpacing: Number.isFinite(Number(item?.roundImageLinks?.cardsTopSpacing)) ? Number(item.roundImageLinks.cardsTopSpacing) : 56,
          cardsBottomSpacing: Number.isFinite(Number(item?.roundImageLinks?.cardsBottomSpacing)) ? Number(item.roundImageLinks.cardsBottomSpacing) : 20,
          showLabel: item?.roundImageLinks?.showLabel !== false,
          labelColor: typeof item?.roundImageLinks?.labelColor === 'string' && item.roundImageLinks.labelColor.trim()
            ? String(item.roundImageLinks.labelColor).trim()
            : '#6a4d45',
          labelItalic: item?.roundImageLinks?.labelItalic === true,
          labelWeight: [400, 500, 600, 700, 800].includes(Number(item?.roundImageLinks?.labelWeight))
            ? Number(item.roundImageLinks.labelWeight)
            : 600,
          labelUppercase: item?.roundImageLinks?.labelUppercase !== false,
          labelInsideImage: item?.roundImageLinks?.labelInsideImage === true,
          arrowButtonsEnabled: item?.roundImageLinks?.arrowButtonsEnabled !== false,
          roundedCorners: item?.roundImageLinks?.roundedCorners !== false,
          transitionEnabled: item?.roundImageLinks?.transitionEnabled !== false,
          lockDesktopCardReorder: item?.roundImageLinks?.lockDesktopCardReorder === true,
          productPreviewEnabled: item?.roundImageLinks?.productPreviewEnabled !== false,
          previewOnScrollEnabled: item?.roundImageLinks?.previewOnScrollEnabled !== false,
          previewMuted: item?.roundImageLinks?.previewMuted !== false,
          previewStartSeconds: Number.isFinite(Number(item?.roundImageLinks?.previewStartSeconds)) ? Number(item.roundImageLinks.previewStartSeconds) : 0,
          previewDurationSeconds: Number.isFinite(Number(item?.roundImageLinks?.previewDurationSeconds)) ? Number(item.roundImageLinks.previewDurationSeconds) : 3,
          autoAdvanceSeconds: Number.isFinite(Number(item?.roundImageLinks?.autoAdvanceSeconds)) ? Number(item.roundImageLinks.autoAdvanceSeconds) : 5,
          items: Array.isArray(item?.roundImageLinks?.items)
            ? item.roundImageLinks.items.map((entry, entryIndex) => ({
              id: String(entry?.id || `round-option-${index}-${entryIndex}`),
              image: String(entry?.image || ''),
              video: String(entry?.video || ''),
              headerImage: String(entry?.headerImage || ''),
              headerImageAlt: String(entry?.headerImageAlt || ''),
              headerImageShowAltText: entry?.headerImageShowAltText === true,
              headerImageFullWidth: entry?.headerImageFullWidth === true,
              headerImageFit: entry?.headerImageFit === 'cover' ? 'cover' : 'contain',
              headerImageHeightPx: Number.isFinite(Number(entry?.headerImageHeightPx)) ? Number(entry.headerImageHeightPx) : 260,
              youtubeUrl: String(entry?.youtubeUrl || ''),
              alt: String(entry?.alt || ''),
              label: String(entry?.label || ''),
              productIds: Array.isArray(entry?.productIds) ? entry.productIds.map((id) => String(id)) : [],
              depthEffect: {
                enabled: entry?.depthEffect?.enabled === true,
                frontImage: String(entry?.depthEffect?.frontImage || ''),
                backImage: String(entry?.depthEffect?.backImage || ''),
                durationMs: Number.isFinite(Number(entry?.depthEffect?.durationMs)) ? Number(entry.depthEffect.durationMs) : 2000,
                delayMs: Number.isFinite(Number(entry?.depthEffect?.delayMs)) ? Number(entry.depthEffect.delayMs) : 300,
                distancePx: Number.isFinite(Number(entry?.depthEffect?.distancePx)) ? Number(entry.depthEffect.distancePx) : 50,
                backOffsetXPx: Number.isFinite(Number(entry?.depthEffect?.backOffsetXPx ?? entry?.depthEffect?.overlapPx)) ? Number(entry.depthEffect.backOffsetXPx ?? entry.depthEffect.overlapPx) : 12,
                backOffsetYPx: Number.isFinite(Number(entry?.depthEffect?.backOffsetYPx)) ? Number(entry.depthEffect.backOffsetYPx) : 0,
                backTravelXPx: Number.isFinite(Number(entry?.depthEffect?.backTravelXPx ?? entry?.depthEffect?.distancePx)) ? Number(entry.depthEffect.backTravelXPx ?? entry.depthEffect.distancePx) : 50,
                backTravelYPx: Number.isFinite(Number(entry?.depthEffect?.backTravelYPx)) ? Number(entry.depthEffect.backTravelYPx) : 0,
                backScalePercent: Number.isFinite(Number(entry?.depthEffect?.backScalePercent)) ? Number(entry.depthEffect.backScalePercent) : 99,
                backRotationDeg: Number.isFinite(Number(entry?.depthEffect?.backRotationDeg)) ? Number(entry.depthEffect.backRotationDeg) : 0,
                backBlurPx: Number.isFinite(Number(entry?.depthEffect?.backBlurPx)) ? Number(entry.depthEffect.backBlurPx) : 12,
                backOpacityPercent: Number.isFinite(Number(entry?.depthEffect?.backOpacityPercent)) ? Number(entry.depthEffect.backOpacityPercent) : 38
              }
            }))
            : []
        },
        titleStyle: item?.titleStyle || null,
        titleImage: String(item?.titleImage || ''),
        titleImageAlt: String(item?.titleImageAlt || ''),
        insertAfter: Number.isFinite(Number(item?.insertAfter)) ? Number(item.insertAfter) : 8,
        productsPerView: Number.isFinite(Number(item?.productsPerView)) ? Number(item.productsPerView) : 4,
        order: Number.isFinite(Number(item?.order)) ? Number(item.order) : index
      }))
      .filter((item) => item.active);

    const productsById = new Map((products || []).map((product) => [String(product.id), product]));
    const artisanProductsById = new Map((approvedArtisanProducts || []).map((product) => [String(product.artisanId), product]));

    const showcasesWithProducts = normalized
      .map((item) => {
        const showcaseProducts = item.productRefs
          .map((ref) => parseShowcaseProductRef(ref))
          .map((entry) => {
            if (!entry) return null;
            return entry.source === SHOWCASE_PRODUCT_SOURCE_ARTISAN
              ? artisanProductsById.get(String(entry.id))
              : productsById.get(String(entry.id));
          })
          .filter(Boolean);
        return {
          ...item,
          products: item.showProductsOnHome === false ? [] : showcaseProducts,
          brandCarousel: {
            ...item.brandCarousel,
            slides: (item.brandCarousel?.slides || [])
              .map((slide) => ({
                ...slide,
                products: (slide.productIds || [])
                  .map((productId) => productsById.get(String(productId)))
                  .filter(Boolean)
              }))
              .filter((slide) => slide.image)
          }
        };
      })
      .sort((a, b) => a.order - b.order);

    return showcasesWithProducts;
  }, [
    selectedCategory,
    searchQuery,
    filters.categories,
    filters.brands,
    filters.priceRange,
    settings,
    products,
    approvedArtisanProducts
  ]);
  const showLooseCardsOnHome = toBooleanSetting(settings?.homeLooseCardsEnabled, true);
  const canUseHomeShowcasesOnly = selectedCategory === 'all'
    && !searchQuery
    && filters.categories.length === 0
    && filters.brands.length === 0
    && !filters.priceRange;
  const productsForGrid = canUseHomeShowcasesOnly && !showLooseCardsOnHome
    ? []
    : sortedAndFilteredProducts;
  const defaultHomeTabTitle = `${settings?.siteName || 'Artesão Conectado'} - Produtos Divertidos e Educativos para Crianças | Brinquedos, Roupas e Mais`;
  const homeTabTitle = String(settings?.browserTabText || '').trim() || defaultHomeTabTitle;

  return (
    <>
      <Helmet>
        <title>{homeTabTitle}</title>
        <meta name="description" content={`Descubra a coleção vibrante de brinquedos, roupas, acessórios e produtos educativos da ${settings?.siteName || 'Artesão Conectado'}. Seguro, divertido e projetado para mentes jovens e curiosas.`} />
      </Helmet>
      
      <div className="min-h-screen overflow-x-hidden">
        <Header 
          cartItemsCount={cartItemsCount}
          onCartClick={() => setIsCartOpen(true)}
          onAuthClick={() => navigate('/login')}
          user={user}
          onLogout={logoutUser}
          onSelectCategory={handleCategorySelect}
          overlayOnHeroEnabled={selectedCategory === 'all'}
        />
        
        <div>
            <>
              {selectedCategory === 'all' && <HeroCarousel onSelectCategory={handleCategorySelect} />}
              <div id="products" className="max-w-[1800px] mx-auto px-1.5 sm:px-4 lg:px-6 pt-2 pb-12">
                <div className="flex flex-col lg:flex-row gap-8">
                  {/* Sidebar Filters - Visible only when a category is selected */}
                  {selectedCategory !== 'all' && (
                    <>
                      {/* Mobile Filter Overlay */}
                      <div 
                        className={`fixed inset-0 bg-black/50 z-40 lg:hidden transition-opacity duration-300 ${
                          isMobileFilterOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
                        }`}
                        onClick={() => setIsMobileFilterOpen(false)}
                      />

                      {/* Filter Container (Drawer on Mobile / Static on Desktop) */}
                      <div className={`
                        fixed inset-y-0 left-0 z-50 w-4/5 max-w-[300px] bg-white lg:static lg:z-auto lg:w-64 lg:bg-transparent lg:block
                        transform transition-transform duration-300 ease-in-out
                        ${isMobileFilterOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
                      `}>
                        <div className="h-full flex flex-col lg:block">
                          {/* Mobile Drawer Header */}
                          <div className="flex items-center justify-between p-4 border-b border-gray-100 lg:hidden">
                            <h2 className="text-xl font-black text-gray-800 uppercase tracking-tight">Filtros</h2>
                            <button 
                              onClick={() => setIsMobileFilterOpen(false)}
                              className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100"
                            >
                              <X className="w-5 h-5" />
                            </button>
                          </div>

                          {/* Filter Content */}
                          <div className="flex-1 overflow-y-auto lg:overflow-visible p-4 lg:p-0">
                            <ProductFilters 
                              categories={filterOptions.categories}
                              brands={dynamicBrandOptions}
                              currentFilters={filters}
                              onFilterChange={handleFilterChange}
                              className="!border-0 !shadow-none !p-0 !rounded-none lg:!border lg:!border-gray-100 lg:!shadow-sm lg:!p-6 lg:!rounded-2xl lg:sticky lg:top-24"
                            />
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  <div className="flex-1 min-w-0">
                    <ProductGrid 
                      products={productsForGrid}
                      onAddToCart={addToCart}
                      title={gridTitle}
                      sortBy={sortBy}
                      onSortChange={setSortBy}
                      showCount={selectedCategory !== 'all'}
                      showCatalogControls={selectedCategory !== 'all'}
                      suppressEmptyState={(canUseHomeShowcasesOnly && !showLooseCardsOnHome) || (!searchQuery && selectedCategory === 'all' && activeProducts.length === 0)}
                      onOpenFilters={selectedCategory !== 'all' ? () => setIsMobileFilterOpen(true) : undefined}
                      inlineShowcases={inlineCategoryShowcases}
                      onOpenShowcase={(showcaseId, options) => {
                        const brandSlideId = options?.brandSlideId ? String(options.brandSlideId) : '';
                        const roundItemId = options?.roundItemId ? String(options.roundItemId) : '';
                        const queryParams = new URLSearchParams();
                        if (roundItemId) queryParams.set('roundItem', roundItemId);
                        else if (brandSlideId) queryParams.set('brandSlide', brandSlideId);
                        const query = queryParams.toString() ? `?${queryParams.toString()}` : '';
                        navigate(`/vitrine/${encodeURIComponent(showcaseId)}${query}`);
                      }}
                    />
                  </div>
                </div>
              </div>
            </>
        </div>
        
        <BackToTop />
        <Footer onSelectCategory={handleCategorySelect} />
        
        <Cart 
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          items={cartItems}
          onUpdateQuantity={updateCartQuantity}
          onRemoveItem={removeFromCart}
          onClearCart={clearCart}
        />
        
        <Toaster />
      </div>
    </>
  );
}

export default Home;
