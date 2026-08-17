import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Search } from 'lucide-react';
import { Checkbox } from './ui/checkbox';
import { Input } from './ui/input';
import { matchesSearchText } from '@/lib/searchText';
import { formatCurrency } from '@/lib/utils';

const ProductFilters = ({ 
  categories = [], 
  brands = [], 
  currentFilters,
  onFilterChange,
  className = ""
}) => {
  const [openSections, setOpenSections] = useState({
    category: true,
    brand: true,
    price: true
  });
  const [showAllPriceRanges, setShowAllPriceRanges] = useState(false);

  const [searchTerms, setSearchTerms] = useState({
    category: '',
    brand: ''
  });

  const toggleSection = (section) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const handleSearchChange = (section, value) => {
    setSearchTerms(prev => ({ ...prev, [section]: value }));
  };

  const filteredCategories = categories.filter(c => 
    matchesSearchText(c.label, searchTerms.category)
  );

  const filteredBrands = brands.filter(b => 
    matchesSearchText(b.label, searchTerms.brand)
  );

  const priceRanges = [
    { id: '0-25', min: 0, max: 25, label: `${formatCurrency(0)} - ${formatCurrency(25)}` },
    { id: '25-50', min: 25, max: 50, label: `${formatCurrency(25)} - ${formatCurrency(50)}` },
    { id: '50-100', min: 50, max: 100, label: `${formatCurrency(50)} - ${formatCurrency(100)}` },
    { id: '100-250', min: 100, max: 250, label: `${formatCurrency(100)} - ${formatCurrency(250)}` },
    { id: '250-500', min: 250, max: 500, label: `${formatCurrency(250)} - ${formatCurrency(500)}` },
    { id: '500-1000', min: 500, max: 1000, label: `${formatCurrency(500)} - ${formatCurrency(1000)}` },
    { id: '1000-2500', min: 1000, max: 2500, label: `${formatCurrency(1000)} - ${formatCurrency(2500)}` },
    { id: '2500-5000', min: 2500, max: 5000, label: `${formatCurrency(2500)} - ${formatCurrency(5000)}` },
    { id: '5000+', min: 5000, max: null, label: `Acima de ${formatCurrency(5000)}` },
  ];

  const visiblePriceRanges = showAllPriceRanges ? priceRanges : priceRanges.slice(0, 5);

  return (
    <div className={`w-full lg:w-64 flex-shrink-0 flex flex-col gap-6 bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-fit ${className}`}>
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-xl font-black text-gray-800 uppercase tracking-tight">Filtros</h2>
        {(currentFilters.categories.length > 0 || currentFilters.brands.length > 0 || currentFilters.priceRange) && (
          <button 
            onClick={() => onFilterChange('clear')}
            className="text-xs font-bold text-primary hover:text-primary underline"
          >
            Limpar
          </button>
        )}
      </div>

      {/* Categoria */}
      <div className="border-b border-gray-100 pb-4">
        <button 
          onClick={() => toggleSection('category')}
          className="flex items-center justify-between w-full mb-4 group"
        >
          <span className="font-bold text-gray-700 group-hover:text-theme-primary transition-colors">Categoria</span>
          {openSections.category ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
        </button>
        
        {openSections.category && (
          <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="relative mb-3">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input 
                placeholder="Buscar por Categoria" 
                className="pl-9 h-9 text-sm bg-gray-50 border-none focus-visible:ring-1 focus-visible:ring-primary"
                value={searchTerms.category}
                onChange={(e) => handleSearchChange('category', e.target.value)}
              />
            </div>
            <div className="max-h-48 overflow-y-auto pr-2 space-y-2 scrollbar-thin scrollbar-thumb-gray-200">
              {filteredCategories.map((cat) => (
                <label key={cat.id} className="flex items-center gap-3 cursor-pointer group">
                  <Checkbox 
                    checked={currentFilters.categories.includes(cat.id)}
                    onCheckedChange={(checked) => onFilterChange('category', cat.id, checked)}
                    className="border-gray-300 data-[state=checked]:bg-theme-primary data-[state=checked]:border-theme-primary"
                  />
                  <span className="text-sm text-gray-600 group-hover:text-gray-900 transition-colors">{cat.label}</span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Marca */}
      <div className="border-b border-gray-100 pb-4">
        <button 
          onClick={() => toggleSection('brand')}
          className="flex items-center justify-between w-full mb-4 group"
        >
          <span className="font-bold text-gray-700 group-hover:text-theme-primary transition-colors">Marca</span>
          {openSections.brand ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
        </button>
        
        {openSections.brand && (
          <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="relative mb-3">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input 
                placeholder="Buscar por Marca" 
                className="pl-9 h-9 text-sm bg-gray-50 border-none focus-visible:ring-1 focus-visible:ring-primary"
                value={searchTerms.brand}
                onChange={(e) => handleSearchChange('brand', e.target.value)}
              />
            </div>
            <div className="max-h-48 overflow-y-auto pr-2 space-y-2 scrollbar-thin scrollbar-thumb-gray-200">
              {filteredBrands.map((brand) => (
                <label key={brand.id} className="flex items-center gap-3 cursor-pointer group">
                  <Checkbox 
                    checked={currentFilters.brands.includes(brand.id)}
                    onCheckedChange={(checked) => onFilterChange('brand', brand.id, checked)}
                    className="border-gray-300 data-[state=checked]:bg-theme-primary data-[state=checked]:border-theme-primary"
                  />
                  <span className="text-sm text-gray-600 group-hover:text-gray-900 transition-colors">{brand.label}</span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Preço */}
      <div>
        <button 
          onClick={() => toggleSection('price')}
          className="flex items-center justify-between w-full mb-6 group"
        >
          <span className="font-bold text-gray-700 group-hover:text-primary transition-colors">Preço</span>
          {openSections.price ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
        </button>
        
        {openSections.price && (
          <div className="px-2 animate-in fade-in slide-in-from-top-2 duration-300 space-y-2">
            {visiblePriceRanges.map((range) => (
              <label key={range.id} className="flex items-center gap-3 cursor-pointer group">
                <Checkbox
                  checked={currentFilters.priceRange === range.id}
                  onCheckedChange={(checked) => onFilterChange('priceRange', range.id, checked)}
                  className="border-gray-300 data-[state=checked]:bg-theme-primary data-[state=checked]:border-theme-primary"
                />
                <span className="text-sm text-gray-600 group-hover:text-gray-900 transition-colors">{range.label}</span>
              </label>
            ))}
            {priceRanges.length > 5 && (
              <button
                onClick={() => setShowAllPriceRanges(prev => !prev)}
                className="text-xs text-gray-500 underline hover:text-gray-700 mt-2"
              >
                {showAllPriceRanges ? 'ver menos' : 'ver tudo'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductFilters;
