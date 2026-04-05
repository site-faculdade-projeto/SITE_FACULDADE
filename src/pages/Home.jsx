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

function Home() {
  const { user, logoutUser } = useAuth();
  const { products, categories: dbCategories, settings } = useData();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const searchQuery = searchParams.get('q');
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

  // Handle navigation from other pages with category selection or cart open
  useEffect(() => {
    if (location.state?.selectCategory) {
      handleCategorySelect(location.state.selectCategory);
      // Clear state to prevent re-triggering on reload
      navigate(location.pathname, { replace: true, state: {} });
    }
    
    if (location.state?.openCart) {
      setIsCartOpen(true);
      // Clear state to prevent re-triggering on reload
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, navigate, setIsCartOpen]);

  // Filter States
  const [filters, setFilters] = useState({
    categories: [],
    brands: [],
    priceRange: null
  });

  // Derived filter data
  const filterOptions = useMemo(() => {
    if (!products) return { categories: [], brands: [], priceRange: [0, 1000] };
    
    let categories = [];
    if (dbCategories && dbCategories.length > 0) {
      categories = dbCategories.map(cat => ({ id: String(cat.slug ?? cat.id), label: cat.name }));
    } else {
      categories = Array.from(new Set(products.map(p => p.category)))
        .filter(Boolean)
        .map(cat => ({ id: String(cat), label: String(cat).charAt(0).toUpperCase() + String(cat).slice(1) }));
    }
    
    const brands = Array.from(new Set(products.map(p => p.brand)))
      .filter(Boolean)
      .map(brand => ({ id: brand, label: brand }));

    const prices = products.map(p => p.promotionalPrice || p.price);
    const minPrice = Math.floor(Math.min(...prices, 0));
    const maxPrice = Math.ceil(Math.max(...prices, 1000));

    return { categories, brands, priceRange: [minPrice, maxPrice] };
  }, [products, dbCategories]);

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

  const handleCategorySelect = (categoryId, scrollToProducts = true) => {
    const normalizedId = categoryId === 'all' ? 'all' : String(categoryId);
    setSelectedCategory(normalizedId);
    setFilters(prev => ({
      ...prev,
      categories: normalizedId === 'all' ? [] : [normalizedId],
      brands: [],
      priceRange: null
    }));
    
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
    if (!products) return [];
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
    
    let result = products.filter(product => {
      // Search Filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesSearch = 
          product.name.toLowerCase().includes(query) || 
          (product.description && product.description.toLowerCase().includes(query)) ||
          (product.brand && product.brand.toLowerCase().includes(query)) ||
          (product.category && product.category.toLowerCase().includes(query));
        
        if (!matchesSearch) return false;
      }

      const productCategory = String(product.category ?? '');
      const hasAnyNonCategoryFilter = filters.brands.length > 0 || !!filters.priceRange;
      const categoryMatch = filters.categories.length === 0 
        ? (hasAnyNonCategoryFilter ? true : (selectedCategory === 'all' || productCategory === selectedCategory))
        : filters.categories.includes(productCategory);
      const brandMatch = filters.brands.length === 0 || filters.brands.includes(product.brand);
      
      const currentPrice = product.promotionalPrice || product.price;
      const priceMatch = !selectedRange
        ? true
        : currentPrice >= selectedRange.min && (selectedRange.max === null || currentPrice <= selectedRange.max);

      return categoryMatch && brandMatch && priceMatch;
    });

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
  }, [products, selectedCategory, filters, sortBy]);

  const gridTitle = useMemo(() => {
    if (searchQuery) {
      return `Resultados da busca por: "${searchQuery}"`;
    }
    if (filters.categories.length === 1) {
      const cat = filterOptions.categories.find(c => c.id === filters.categories[0]);
      return cat ? cat.label : "Ofertas";
    }
    if (selectedCategory !== 'all') {
      const cat = filterOptions.categories.find(c => c.id === selectedCategory);
      return cat ? cat.label : "Ofertas";
    }
    return settings?.titlesStyle?.text || "Ofertas em Destaque";
  }, [selectedCategory, filters.categories, filterOptions.categories, searchQuery, settings]);

  return (
    <>
      <Helmet>
        <title>{settings?.siteName || 'BibiMix'} - Produtos Divertidos e Educativos para Crianças | Brinquedos, Roupas e Mais</title>
        <meta name="description" content={`Descubra a coleção vibrante de brinquedos, roupas, acessórios e produtos educativos da ${settings?.siteName || 'BibiMix'}. Seguro, divertido e projetado para mentes jovens e curiosas.`} />
      </Helmet>
      
      <div className="min-h-screen">
        <Header 
          cartItemsCount={cartItemsCount}
          onCartClick={() => setIsCartOpen(true)}
          onAuthClick={() => navigate('/login')}
          user={user}
          onLogout={logoutUser}
          onSelectCategory={handleCategorySelect}
        />
        
        <div>
            <>
              {selectedCategory === 'all' && <HeroCarousel onSelectCategory={handleCategorySelect} />}
              <div id="products" className="max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12">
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
                              brands={filterOptions.brands}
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
                      products={sortedAndFilteredProducts}
                      onAddToCart={addToCart}
                      title={gridTitle}
                      sortBy={sortBy}
                      onSortChange={setSortBy}
                      showCount={selectedCategory !== 'all'}
                      onOpenFilters={selectedCategory !== 'all' ? () => setIsMobileFilterOpen(true) : undefined}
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
