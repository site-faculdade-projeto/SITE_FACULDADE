import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { ShoppingCart, Package, Gift, Heart, Eye, Star, ImageOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { formatCurrency } from '@/lib/utils';
import { useWishlist } from '@/context/WishlistContext';
import { useData } from '@/context/DataContext';
import { resolveMediaUrl } from '@/lib/mediaUrl';

const ProductCard = ({ product, index, onClick, onAddToCart, viewMode = 'grid' }) => {
  const getDefaultCardTextStyle = (overrides = {}) => ({
    fontFamily: '"DM Sans", sans-serif',
    fontSize: 12,
    color: '#111827',
    fontWeight: 700,
    italic: false,
    uppercase: false,
    ...overrides
  });
  const normalizeCardTextStyle = (value, fallback) => {
    const base = fallback || getDefaultCardTextStyle();
    if (!value || typeof value !== 'object') return base;
    return {
      ...base,
      fontFamily: value.fontFamily || base.fontFamily,
      fontSize: Math.max(8, Math.min(40, Number(value.fontSize) || base.fontSize)),
      color: value.color || base.color,
      fontWeight: Number(value.fontWeight) >= 700 ? 700 : 400,
      italic: Boolean(value.italic),
      uppercase: Boolean(value.uppercase)
    };
  };
  const BagPlusIcon = ({ className, style }) => (
    <svg viewBox="0 0 24 24" className={className} style={style} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 9h10l-.8 9.5a1.5 1.5 0 0 1-1.5 1.3h-5.4a1.5 1.5 0 0 1-1.5-1.3L7 9z" />
      <path d="M9.2 9a2.8 2.8 0 0 1 5.6 0" />
      <path d="M17.8 6.6v3.2" />
      <path d="M16.2 8.2H19.4" />
    </svg>
  );
  const { toast } = useToast();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { settings } = useData();
  const [imageError, setImageError] = useState(false);
  const [usingFallback, setUsingFallback] = useState(false);
  const [selectedColor, setSelectedColor] = useState(null);
  const colorScrollerRef = useRef(null);
  const colorDragStateRef = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });
  const lastColorDragEndedAtRef = useRef(0);
  const [isDraggingColors, setIsDraggingColors] = useState(false);
  const brandLabel = String(product?.brand || '').trim();
  const productCardStyle = settings?.productCardStyle && typeof settings.productCardStyle === 'object'
    ? settings.productCardStyle
    : {};
  const supplierTextStyle = normalizeCardTextStyle(productCardStyle.supplierText, getDefaultCardTextStyle({ fontSize: 12, uppercase: true }));
  const titleTextStyle = normalizeCardTextStyle(productCardStyle.titleText, getDefaultCardTextStyle({ fontSize: 16, fontWeight: 700, uppercase: false }));
  const colorSwatchSize = Math.max(18, Math.min(60, Number(product?.cardColorSwatchSize ?? product?.card_color_swatch_size) || 40));
  const colorSelectorMinHeight = colorSwatchSize + 28;
  const brandTextClass = supplierTextStyle.uppercase ? 'uppercase' : '';
  const titleTextClass = titleTextStyle.uppercase ? 'uppercase' : '';
  const brandInlineStyle = {
    fontFamily: supplierTextStyle.fontFamily,
    fontSize: `${supplierTextStyle.fontSize}px`,
    color: supplierTextStyle.color,
    fontWeight: supplierTextStyle.fontWeight,
    fontStyle: supplierTextStyle.italic ? 'italic' : 'normal'
  };
  const titleInlineStyle = {
    fontFamily: titleTextStyle.fontFamily,
    fontSize: `${titleTextStyle.fontSize}px`,
    color: titleTextStyle.color,
    fontWeight: titleTextStyle.fontWeight,
    fontStyle: titleTextStyle.italic ? 'italic' : 'normal'
  };

  const activeColors = Array.isArray(product?.colors)
    ? product.colors.filter((color) => color && color.isActive !== false)
    : [];

  useEffect(() => {
    if (!activeColors.length) {
      setSelectedColor(null);
      return;
    }

    setSelectedColor((prev) => {
      if (prev?.id) {
        const stillAvailable = activeColors.find((color) => String(color.id) === String(prev.id));
        if (stillAvailable) return stillAvailable;
      }
      return activeColors[0];
    });
  }, [product?.id, product?.colors]);

  useEffect(() => {
    setImageError(false);
    setUsingFallback(false);
  }, [product.id, product.image, product.imageThumb, selectedColor?.id, selectedColor?.linkedImagePath, selectedColor?.imagePath, selectedColor?.thumbPath]);

  const handleImageError = () => {
    if (!usingFallback && product.imageThumb && product.image && product.imageThumb !== product.image) {
        setUsingFallback(true);
    } else {
        setImageError(true);
    }
  };

  const selectedColorImage = selectedColor?.linkedImagePath || selectedColor?.imagePath || selectedColor?.thumbPath || '';
  const defaultImage = selectedColorImage || product.imageThumb || product.image;
  const fallbackImage = selectedColorImage || product.image || product.imageThumb;
  const displayImage = usingFallback ? fallbackImage : defaultImage;


  const handleAddToCart = (e) => {
    e.stopPropagation();
    const productToAdd = selectedColor
      ? {
          ...product,
          price: selectedBasePrice,
          promotionalPrice: selectedPromotionalPrice,
          discount: selectedDiscount,
          selectedColor: {
            ...selectedColor
          }
        }
      : product;
    onAddToCart(productToAdd);
    toast({
      variant: "primary",
      title: "Item adicionado ao carrinho",
    });
  };

  const isWishlisted = isInWishlist(product.id);

  const handleWishlist = (e) => {
    e.stopPropagation();
    toggleWishlist(product);
  };

  const selectedBasePrice = selectedColor?.price ?? product.price;
  const selectedPromotionalPrice = selectedColor?.promotionalPrice ?? selectedColor?.promotional_price ?? product.promotionalPrice ?? null;
  const currentPrice = selectedPromotionalPrice || selectedColor?.price || product.promotionalPrice || product.price;
  const discount = selectedPromotionalPrice && selectedBasePrice > 0
    ? Math.round(((selectedBasePrice - selectedPromotionalPrice) / selectedBasePrice) * 100)
    : (product.discount || 0);
  const selectedDiscount = discount;
  const isIconOnlyAddButton = settings?.productAddButtonMode === 'icon_only';
  const addButtonIconType = String(settings?.homeButtonsEffects?.addIcon || 'shopping_cart');
  const addButtonIconUrl = String(settings?.homeButtonsEffects?.addIconUrl || '').trim();
  const addButtonIconSize = Math.max(12, Math.min(30, Number(settings?.homeButtonsEffects?.addIconSize) || 20));
  const addButtonIconMap = {
    shopping_cart: ShoppingCart,
    shopping_bag: BagPlusIcon,
    package: Package,
    gift: Gift
  };
  const isCustomAddButtonIcon = addButtonIconType === 'custom' && Boolean(addButtonIconUrl);
  const AddButtonIcon = addButtonIconMap[addButtonIconType] || ShoppingCart;
  const renderAddButtonIcon = (className) => {
    const iconStyle = { width: `${addButtonIconSize}px`, height: `${addButtonIconSize}px` };
    if (isCustomAddButtonIcon) {
      return (
        <img
          src={resolveMediaUrl(addButtonIconUrl)}
          alt=""
          className={`${className} object-contain`}
          style={iconStyle}
          loading="lazy"
          draggable={false}
          onDragStart={(e) => e.preventDefault()}
        />
      );
    }
    const shouldFillIcon = addButtonIconType === 'shopping_cart';
    return <AddButtonIcon className={`${className} ${shouldFillIcon ? 'fill-white text-white' : 'text-white'}`} style={iconStyle} />;
  };
  const getSafeColor = (color) => (
    color && typeof color === 'object' ? color : {}
  );
  const getColorDisplayMode = (color) => {
    const safeColor = getSafeColor(color);
    const shape = safeColor.displayShape || safeColor.display_shape || 'round';
    const svgPath = safeColor.displaySvgPath || safeColor.display_svg_path || '';
    if (shape === 'svg' && svgPath) return 'svg';
    return shape === 'square' ? 'square' : 'round';
  };
  const getColorImageFitClass = (color) => (
    ((getSafeColor(color).imageFit || getSafeColor(color).image_fit || 'cover') === 'contain') ? 'object-contain' : 'object-cover'
  );
  const getColorSvgMaskStyle = (color) => {
    const safeColor = getSafeColor(color);
    const svgPath = safeColor.displaySvgPath || safeColor.display_svg_path || '';
    if (!svgPath) return null;
    const resolved = resolveMediaUrl(svgPath);
    return {
      WebkitMaskImage: `url("${resolved}")`,
      maskImage: `url("${resolved}")`,
      WebkitMaskRepeat: 'no-repeat',
      maskRepeat: 'no-repeat',
      WebkitMaskPosition: 'center',
      maskPosition: 'center',
      WebkitMaskSize: 'contain',
      maskSize: 'contain'
    };
  };
  const renderColorSwatch = (color, sizePx = colorSwatchSize) => {
    const safeColor = getSafeColor(color);
    if (!safeColor || Object.keys(safeColor).length === 0) return null;
    const shapeMode = getColorDisplayMode(safeColor);
    const fitClass = getColorImageFitClass(safeColor);
    const svgMaskStyle = getColorSvgMaskStyle(safeColor);
    const imagePath = safeColor.imagePath || safeColor.image_path || safeColor.thumbPath || safeColor.thumb_path || '';
    const colorHex = safeColor.colorHex || safeColor.color_hex || '#e5e7eb';
    const roundedClass = shapeMode === 'square' ? 'rounded-xl' : 'rounded-full';
    const swatchStyle = { width: `${sizePx}px`, height: `${sizePx}px` };

    if (safeColor.isTextOnly || safeColor.is_text_only) {
      return (
        <span className={`${roundedClass} flex items-center justify-center overflow-hidden border border-gray-200 bg-gray-50 px-1 text-[8px] font-bold text-gray-700`} style={swatchStyle}>
          {safeColor.name || 'TXT'}
        </span>
      );
    }

    if (shapeMode === 'svg' && svgMaskStyle) {
      return (
        <span className="block shrink-0 overflow-hidden" style={swatchStyle}>
          {imagePath ? (
            <img src={resolveMediaUrl(imagePath)} alt={safeColor.name || 'Cor'} className={`w-full h-full ${fitClass}`} style={svgMaskStyle} draggable={false} onDragStart={(e) => e.preventDefault()} />
          ) : (
            <span className="block w-full h-full" style={{ ...svgMaskStyle, backgroundColor: colorHex }} />
          )}
        </span>
      );
    }

    return (
      <span className={`${roundedClass} flex items-center justify-center overflow-hidden border border-gray-200 shadow-inner ${imagePath ? 'bg-transparent' : 'bg-white'}`} style={swatchStyle}>
        {imagePath ? (
          <img src={resolveMediaUrl(imagePath)} alt={safeColor.name || 'Cor'} className={`w-full h-full ${fitClass}`} draggable={false} onDragStart={(e) => e.preventDefault()} />
        ) : (
          <span className="block w-full h-full" style={{ backgroundColor: colorHex }} />
        )}
      </span>
    );
  };
  const startColorDrag = (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const container = colorScrollerRef.current;
    if (!container) return;
    colorDragStateRef.current = {
      active: true,
      startX: event.clientX,
      scrollLeft: container.scrollLeft,
      moved: false
    };
    setIsDraggingColors(false);
  };
  const moveColorDrag = (event) => {
    const container = colorScrollerRef.current;
    const dragState = colorDragStateRef.current;
    if (!container || !dragState.active) return;
    const deltaX = event.clientX - dragState.startX;
    if (!dragState.moved && Math.abs(deltaX) > 6) {
      dragState.moved = true;
      setIsDraggingColors(true);
    }
    if (!dragState.moved) return;
    event.preventDefault();
    event.stopPropagation();
    container.scrollLeft = dragState.scrollLeft - deltaX;
  };
  const endColorDrag = () => {
    if (!colorDragStateRef.current.active) return;
    if (colorDragStateRef.current.moved) {
      lastColorDragEndedAtRef.current = Date.now();
    }
    colorDragStateRef.current.active = false;
    setIsDraggingColors(false);
  };
  const renderColorSelector = (wrapperClassName = 'mb-2') => {
    if (activeColors.length === 0) {
      return (
        <div
          className={`${wrapperClassName} min-w-0`}
          aria-hidden="true"
          style={{ minHeight: `${colorSelectorMinHeight}px` }}
        />
      );
    }
    return (
      <div className={`${wrapperClassName} min-w-0`} style={{ minHeight: `${colorSelectorMinHeight}px` }}>
        <div className="min-w-0 flex-1">
          <div
            ref={colorScrollerRef}
            onPointerDown={startColorDrag}
            onPointerMove={moveColorDrag}
            onPointerUp={endColorDrag}
            onPointerLeave={endColorDrag}
            onPointerCancel={endColorDrag}
            className={`flex items-center gap-2 overflow-x-auto overflow-y-hidden whitespace-nowrap px-1 py-2 pb-3 select-none ${isDraggingColors ? 'cursor-grabbing' : 'cursor-grab'}`}
            style={{ scrollbarWidth: 'thin', msOverflowStyle: 'auto', touchAction: 'pan-x' }}
          >
            {activeColors.map((color) => {
              const isSelected = String(selectedColor?.id) === String(color.id);
              const isOutOfStock = Number(color?.stock || 0) <= 0;
              return (
                <button
                  key={color.id || color.name}
                  type="button"
                  onClick={(e) => {
                    if ((Date.now() - lastColorDragEndedAtRef.current) < 150) {
                      e.preventDefault();
                      e.stopPropagation();
                      return;
                    }
                    e.stopPropagation();
                    setSelectedColor(color);
                  }}
                  className={`relative shrink-0 flex items-center justify-center rounded-full p-[2px] transition-all ${isSelected ? 'ring-1 ring-theme-primary/85 ring-offset-0' : 'hover:scale-105'}`}
                  aria-label={color.name || 'Selecionar cor'}
                  title={color.name || ''}
                >
                  {isOutOfStock && (
                    <span className="pointer-events-none absolute inset-[3px] z-10 flex items-center justify-center overflow-hidden rounded-full">
                      <span className="h-[1.5px] w-[88%] -rotate-45 bg-red-600" />
                    </span>
                  )}
                  {renderColorSwatch(color)}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  };
  const addToCartIconButton = (
    <Button
      onClick={handleAddToCart}
      size="icon"
      className="w-10 h-10 sm:w-11 sm:h-11 btn-primary rounded-xl shadow-sm transition-all shrink-0"
      aria-label="Adicionar ao carrinho"
    >
      <div>
        {renderAddButtonIcon('w-4 h-4 sm:w-5 sm:h-5')}
      </div>
    </Button>
  );

  if (viewMode === 'list') {
    return (
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true }}
        transition={{ delay: index * 0.05 }}
        onClick={onClick}
        className="group relative bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer border border-gray-100 flex p-4 gap-6 items-center"
      >
        <div className="relative w-40 h-40 bg-gray-50/30 rounded-xl overflow-hidden flex-shrink-0 flex items-center justify-center">
          {!imageError && (displayImage) ? (
            <img
              src={resolveMediaUrl(displayImage)}
              alt={product.name}
              onError={handleImageError}
              loading="lazy"
              draggable="false"
              className="w-full h-full object-contain transform group-hover:scale-105 transition-transform duration-500 select-none"
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-gray-400 gap-2">
              <ImageOff size={32} />
              <span className="text-[10px] uppercase font-bold">Sem imagem</span>
            </div>
          )}
        </div>

        <div className="flex-1">
          {brandLabel ? (
            <p className={`mb-1 tracking-wide ${brandTextClass}`} style={brandInlineStyle}>
              {brandLabel}
            </p>
          ) : null}
          <h3 className={`mb-2 line-clamp-1 leading-tight ${titleTextClass}`} style={titleInlineStyle}>
            {product.name}
          </h3>
          <div className="mb-3 min-h-[16px]">
            {selectedColor?.name ? (
              <span className="block text-[11px] font-medium text-gray-500">
                {selectedColor.name}
              </span>
            ) : null}
          </div>
          {renderColorSelector('mb-3')}
          <p className="text-gray-500 text-sm mb-4 line-clamp-2">{product.description}</p>
          
          <div className="flex items-center gap-4">
            <div className="flex flex-col">
              {selectedDiscount > 0 && (
                <span className="text-sm text-gray-400 line-through">
                  {formatCurrency(selectedBasePrice)}
                </span>
              )}
              <span className="text-2xl font-black text-gray-900">
                {formatCurrency(currentPrice)}
              </span>
            </div>
            {selectedDiscount > 0 && (
              <div className="bg-[#ff4433] text-white text-xs font-black px-2 py-1 rounded-md">
                {selectedDiscount}% OFF
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-3 min-w-[150px]">
          <Button
            onClick={handleAddToCart}
            className="w-full h-11 btn-primary font-black rounded-xl shadow-sm transition-all lowercase text-lg flex items-center justify-center gap-3"
          >
            comprar
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={handleWishlist}
            className={`w-full h-11 bg-gray-50 hover:bg-gray-100 rounded-xl border border-gray-100 flex items-center justify-center gap-2 text-sm font-bold ${isWishlisted ? 'text-red-500 hover:text-red-600' : 'text-gray-400 hover:text-red-500'}`}
          >
            <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} /> favoritar
          </Button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.1 }}
      whileHover={{ y: -5 }}
      onClick={onClick}
      className="group relative w-full min-w-0 bg-white rounded-xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 cursor-pointer border border-gray-100 h-full flex flex-col"
    >
      <div className="absolute top-2 right-2 sm:top-3 sm:right-3 z-10">
        <Button
          size="icon"
          variant="ghost"
          onClick={handleWishlist}
          className={`w-8 h-8 sm:w-10 sm:h-10 bg-white/90 hover:bg-white rounded-full shadow-sm backdrop-blur-sm border border-gray-100 ${isWishlisted ? 'text-red-500 hover:text-red-600' : 'text-gray-400 hover:text-red-500'}`}
        >
          <Heart className={`w-4 h-4 sm:w-5 sm:h-5 ${isWishlisted ? 'fill-current' : ''}`} />
        </Button>
      </div>

        <div className="relative overflow-hidden aspect-square bg-gray-50/30">
        {!imageError && (displayImage) ? (
          <img
            src={resolveMediaUrl(displayImage)}
            alt={product.name}
            onError={handleImageError}
            loading="lazy"
            draggable="false"
            className="w-full h-full object-cover object-center transform group-hover:scale-105 transition-transform duration-500 select-none"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center text-gray-400 gap-2">
            <ImageOff size={48} />
            <span className="text-xs uppercase font-bold">Sem imagem</span>
          </div>
        )}
      </div>

      <div className="p-3 sm:p-4 pt-0 flex-1 flex flex-col">
        {brandLabel ? (
          <p className={`mb-1 tracking-wide ${brandTextClass}`} style={brandInlineStyle}>
            {brandLabel}
          </p>
        ) : null}
        <h3 className={`mb-1.5 line-clamp-2 leading-tight ${titleTextClass}`} style={titleInlineStyle}>
          {product.name}
        </h3>
        <div className="mb-2 min-h-[16px]">
          {selectedColor?.name ? (
            <span className="block text-[11px] font-medium text-gray-500">
              {selectedColor.name}
            </span>
          ) : null}
        </div>
        {renderColorSelector('mb-2')}

        <div className="flex flex-col gap-0 flex-1">
          {selectedDiscount > 0 ? (
            <>
              <span className="text-[11px] sm:text-[13px] text-gray-400 line-through">
                {formatCurrency(selectedBasePrice)}
              </span>
              <div className="flex items-center justify-between gap-2">
                <span className="text-base sm:text-lg font-black text-gray-900">
                  {formatCurrency(currentPrice)}
                </span>
                {isIconOnlyAddButton ? addToCartIconButton : (
                  <div className="bg-[#ff4433] text-white text-[10px] font-black px-1.5 py-0.5 rounded-md">
                    {selectedDiscount}% OFF
                  </div>
                )}
              </div>
              {isIconOnlyAddButton ? (
                <div className="mt-1 self-end bg-[#ff4433] text-white text-[10px] font-black px-1.5 py-0.5 rounded-md">
                  {selectedDiscount}% OFF
                </div>
              ) : null}
            </>
          ) : (
            isIconOnlyAddButton ? (
              <div className="flex items-center justify-between gap-2">
                <span className="text-base sm:text-lg font-black text-gray-900">
                  {formatCurrency(currentPrice)}
                </span>
                {addToCartIconButton}
              </div>
            ) : (
              <span className="text-base sm:text-lg font-black text-gray-900">
                {formatCurrency(currentPrice)}
              </span>
            )
          )}
          
          <p className="text-[11px] sm:text-[13px] text-gray-600">
            ou 2x de {formatCurrency(currentPrice / 2)} s/ juros
          </p>
          {!isIconOnlyAddButton ? (
            <div className="mt-auto pt-2 sm:pt-3">
              <Button
                onClick={handleAddToCart}
                className="w-full h-9 sm:h-11 btn-primary font-black rounded-xl shadow-sm transition-all lowercase text-sm sm:text-lg flex items-center justify-center gap-1.5 sm:gap-3"
              >
                <div className="hidden sm:block">
                  {renderAddButtonIcon('w-5 h-5')}
                </div>
                <span className="sm:hidden">
                  {renderAddButtonIcon('w-4 h-4')}
                </span>
                adicionar
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </motion.div>
  );
};

export default ProductCard;
