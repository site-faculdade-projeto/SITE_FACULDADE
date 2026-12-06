import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Search } from 'lucide-react';
import { Checkbox } from './ui/checkbox';
import { Input } from './ui/input';
import { matchesSearchText } from '@/lib/searchText';

const ProductFilters = ({ 
  categories = [], 
  currentFilters,
  onFilterChange,
  className = ""
}) => {
  const [openSections, setOpenSections] = useState({
    category: true
  });

  const [searchTerms, setSearchTerms] = useState({
    category: ''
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
    </div>
  );
};

export default ProductFilters;
