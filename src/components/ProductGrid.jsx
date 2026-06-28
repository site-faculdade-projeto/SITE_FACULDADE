import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { LayoutGrid, List, ChevronDown, Filter } from 'lucide-react';
import ProductCard from '@/components/ProductCard';
import CategoryShowcaseBlock from '@/components/CategoryShowcaseBlock';
import { useData } from '@/context/DataContext';

const ProductGrid = ({ 
  products, 
  onAddToCart, 
  title = "Produtos",
  sortBy,
  onSortChange,
  showCount = false,
  onOpenFilters,
  inlineShowcases = [],
  onOpenShowcase,
  showCatalogControls = true,
  suppressEmptyState = false
}) => {
  const navigate = useNavigate();
  const { settings } = useData();
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'

  const titlesStyle = settings.titlesStyle || {
    type: 'gradient',
    solid: '#6b21a8',
    gradientFrom: '#9333ea',
    gradientTo: '#4f46e5',
    baseColor: '#1f2937',
    align: 'left'
  };
  const titleAlign = ['left', 'center', 'right'].includes(titlesStyle.align) ? titlesStyle.align : 'left';

  const sortOptions = [
    { value: 'newest', label: 'Mais Recentes' },
    { value: 'price_asc', label: 'Menor Preço' },
    { value: 'price_desc', label: 'Maior Preço' },
    { value: 'rating', label: 'Melhor Avaliados' },
  ];

  const sortedShowcases = [...(inlineShowcases || [])].sort((a, b) => {
    const byOrder = (a.order ?? 0) - (b.order ?? 0);
    if (byOrder !== 0) return byOrder;
    return (a.insertAfter ?? 8) - (b.insertAfter ?? 8);
  });
  const gridAlignedContentClass = viewMode === 'grid' ? 'sm:max-w-[1352px] sm:mx-auto' : '';

  const buildGridContent = () => {
    if (!sortedShowcases.length || viewMode !== 'grid') {
      return products.map((product, index) => (
        <ProductCard
          key={product.id}
          product={product}
          index={index}
          viewMode={viewMode}
          onClick={() => navigate(`/produto/${product.id}`)}
          onAddToCart={onAddToCart}
        />
      ));
    }

    const entries = [];
    let cursor = 0;

    sortedShowcases.forEach((showcase) => {
      const target = Math.min(
        products.length,
        Math.max(cursor, Number.isFinite(Number(showcase.insertAfter)) ? Number(showcase.insertAfter) : 8)
      );

      for (let index = cursor; index < target; index += 1) {
        const product = products[index];
        entries.push(
          <ProductCard
            key={product.id}
            product={product}
            index={index}
            viewMode={viewMode}
            onClick={() => navigate(`/produto/${product.id}`)}
            onAddToCart={onAddToCart}
          />
        );
      }

      entries.push(
        <div
          key={`showcase-${showcase.id}`}
          className="relative w-auto max-w-none -mx-1.5 sm:-mx-4 lg:-mx-6 overflow-x-clip px-1 sm:px-2 lg:px-2"
          style={{
            gridColumn: '1 / -1'
          }}
        >
          <CategoryShowcaseBlock
            showcase={showcase}
            onAddToCart={onAddToCart}
            onOpenShowcase={onOpenShowcase}
          />
        </div>
      );

      cursor = target;
    });

    for (let index = cursor; index < products.length; index += 1) {
      const product = products[index];
      entries.push(
        <ProductCard
          key={product.id}
          product={product}
          index={index}
          viewMode={viewMode}
          onClick={() => navigate(`/produto/${product.id}`)}
          onAddToCart={onAddToCart}
        />
      );
    }

    return entries;
  };

  const gridEntries = viewMode === 'grid' ? buildGridContent() : [];
  const hasGridEntries = viewMode === 'grid' && gridEntries.length > 0;
  const hasListEntries = viewMode === 'list' && products.length > 0;
  const hasAnyEntries = hasGridEntries || hasListEntries;
  const hasVisibleTitle = titlesStyle.enabled !== false && Boolean(String(title || '').trim());
  const hasVisibleCount = showCount;
  const hasVisibleFilterButton = Boolean(onOpenFilters);
  const hasVisibleCatalogControls = Boolean(showCatalogControls);
  const shouldRenderHeaderRow = hasVisibleTitle || hasVisibleCount || hasVisibleFilterButton || hasVisibleCatalogControls;

  return (
    <section id="products" className="py-8 px-0 bg-transparent">
      <div className="w-full">
        {shouldRenderHeaderRow ? (
          <div className={`flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4 ${gridAlignedContentClass}`}>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="w-full md:flex-1"
              style={{ textAlign: titleAlign }}
            >
            {hasVisibleTitle ? (
              <h2 
                className="text-3xl md:text-4xl font-black mb-2"
                style={{ color: titlesStyle.baseColor || '#1f2937' }}
              >
                  {title.split(' ').map((word, i) => {
                    if (i === title.split(' ').length - 1) {
                      const isGradient = titlesStyle.type === 'gradient';
                      return (
                        <span 
                          key={i} 
                          className={isGradient ? "bg-clip-text text-transparent" : ""}
                          style={{
                            backgroundImage: isGradient ? `linear-gradient(to right, ${titlesStyle.gradientFrom}, ${titlesStyle.gradientTo})` : 'none',
                            color: isGradient ? 'transparent' : titlesStyle.solid
                          }}
                        >
                          {word}
                        </span>
                      );
                    }
                    return <span key={i}>{word} </span>;
                  })}
                </h2>
            ) : null}
              {hasVisibleCount && (
                <p className="text-left text-base text-gray-500 font-medium mt-4">
                  {`${products.length} ${products.length === 1 ? 'Produto Encontrado' : 'Produtos Encontrados'}`}
                </p>
              )}
            </motion.div>

            <div className="flex flex-wrap items-center gap-4 md:justify-end">
              {/* Mobile Filters Toggle */}
              {hasVisibleFilterButton && (
                <button
                  onClick={onOpenFilters}
                  className="lg:hidden flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-100 rounded-xl shadow-sm text-sm font-bold text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <Filter className="w-4 h-4" />
                  Filtros
                </button>
              )}

              {hasVisibleCatalogControls ? (
                <>
                  {/* View Mode Toggle */}
                  <div className="hidden sm:flex items-center bg-white rounded-xl p-1 shadow-sm border border-gray-100">
                    <button
                      onClick={() => setViewMode('grid')}
                      className={`p-2 rounded-lg transition-all ${viewMode === 'grid' ? 'bg-theme-primary/10 text-theme-primary shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
                    >
                      <LayoutGrid className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => setViewMode('list')}
                      className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'bg-theme-primary/10 text-theme-primary shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
                    >
                      <List className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Sort Dropdown */}
                  <div className="relative group min-w-[180px]">
                    <div className="absolute inset-0 bg-theme-primary/10 rounded-xl blur opacity-50 group-hover:opacity-100 transition-opacity"></div>
                    <div className="relative flex items-center bg-white border border-gray-100 rounded-xl px-4 py-2.5 cursor-pointer">
                      <select
                        value={sortBy}
                        onChange={(e) => onSortChange(e.target.value)}
                        className="w-full bg-transparent appearance-none outline-none text-sm font-bold text-gray-700 pr-8 cursor-pointer"
                      >
                        {sortOptions.map(option => (
                          <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                      </select>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none group-hover:text-primary transition-colors" />
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        ) : null}

        {hasAnyEntries ? (
          <div className={`${gridAlignedContentClass} ${
            viewMode === 'grid' 
              ? "grid [grid-template-columns:repeat(auto-fit,minmax(160px,1fr))] sm:[grid-template-columns:repeat(auto-fit,minmax(220px,320px))] justify-stretch sm:justify-center gap-2 sm:gap-6"
              : "flex flex-col gap-4"
          }`}>
            {viewMode === 'grid'
              ? gridEntries
              : products.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  index={index}
                  viewMode={viewMode}
                  onClick={() => navigate(`/produto/${product.id}`)}
                  onAddToCart={onAddToCart}
                />
              ))}
          </div>
        ) : suppressEmptyState ? null : (
          <div className="bg-white rounded-3xl p-12 text-center border-2 border-dashed border-gray-100">
            <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-4xl">🔍</span>
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Nenhum produto encontrado</h3>
            <p className="text-gray-500">Tente ajustar seus filtros para encontrar o que procura.</p>
          </div>
        )}
      </div>
    </section>
  );
};

export default ProductGrid;
