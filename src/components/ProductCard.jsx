import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ShoppingCart, Package, Gift, Heart, Eye, Star, ImageOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { formatCurrency } from '@/lib/utils';
import { useWishlist } from '@/context/WishlistContext';
import { useData } from '@/context/DataContext';

const ProductCard = ({ product, index, onClick, onAddToCart, viewMode = 'grid' }) => {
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
  const envApiBase = import.meta.env.VITE_API_URL;
  const browserFallbackApiBase = typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:5000`
    : 'http://localhost:5000';
  const apiBase = (envApiBase || browserFallbackApiBase).replace(/\/$/, '');

  useEffect(() => {
    setImageError(false);
    setUsingFallback(false);
  }, [product.id, product.image, product.imageThumb]);

  const handleImageError = () => {
    if (!usingFallback && product.imageThumb && product.image && product.imageThumb !== product.image) {
        setUsingFallback(true);
    } else {
        setImageError(true);
    }
  };

  const displayImage = usingFallback ? product.image : (product.imageThumb || product.image);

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

  const handleAddToCart = (e) => {
    e.stopPropagation();
    onAddToCart(product);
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

  const currentPrice = product.promotionalPrice || product.price;
  const discount = product.discount || 0;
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
          src={resolveImageUrl(addButtonIconUrl)}
          alt=""
          className={`${className} object-contain`}
          style={iconStyle}
          loading="lazy"
        />
      );
    }
    const shouldFillIcon = addButtonIconType === 'shopping_cart';
    return <AddButtonIcon className={`${className} ${shouldFillIcon ? 'fill-white text-white' : 'text-white'}`} style={iconStyle} />;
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
              src={resolveImageUrl(displayImage)}
              alt={product.name}
              onError={handleImageError}
              loading="lazy"
              className="w-full h-full object-contain p-4 transform group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-gray-400 gap-2">
              <ImageOff size={32} />
              <span className="text-[10px] uppercase font-bold">Sem imagem</span>
            </div>
          )}
        </div>

        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <div className="flex text-yellow-400">
               {[...Array(5)].map((_, i) => (
                 <Star key={i} size={12} className={(product.rating_avg && i < Math.round(product.rating_avg)) ? 'fill-current' : 'text-gray-200'} />
               ))}
             </div>
            <span className="text-[10px] text-gray-400 font-medium">({product.rating_count || 0})</span>
          </div>
          <h3 className="font-bold text-xl text-gray-900 mb-2 line-clamp-1">
            {product.name}
          </h3>
          <p className="text-gray-500 text-sm mb-4 line-clamp-2">{product.description}</p>
          
          <div className="flex items-center gap-4">
            <div className="flex flex-col">
              {discount > 0 && (
                <span className="text-sm text-gray-400 line-through">
                  {formatCurrency(product.price)}
                </span>
              )}
              <span className="text-2xl font-black text-gray-900">
                {formatCurrency(currentPrice)}
              </span>
            </div>
            {discount > 0 && (
              <div className="bg-[#ff4433] text-white text-xs font-black px-2 py-1 rounded-md">
                {discount}% OFF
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

      <div className="relative overflow-hidden aspect-[4/3] p-2 pt-8 sm:p-4 sm:pt-12 bg-gray-50/30 flex items-center justify-center">
        {!imageError && (displayImage) ? (
          <img
            src={resolveImageUrl(displayImage)}
            alt={product.name}
            onError={handleImageError}
            loading="lazy"
            className="w-full h-full object-contain transform group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-gray-400 gap-2">
            <ImageOff size={48} />
            <span className="text-xs uppercase font-bold">Sem imagem</span>
          </div>
        )}
      </div>

      <div className="p-3 sm:p-4 pt-0 flex-1 flex flex-col">
        <div className="flex items-center gap-1.5 mb-1">
           <div className="flex text-yellow-400">
             {[...Array(5)].map((_, i) => (
               <Star key={i} size={10} className={(product.rating_avg && i < Math.round(product.rating_avg)) ? 'fill-current' : 'text-gray-200'} />
             ))}
           </div>
          <span className="text-[10px] text-gray-400 font-medium">({product.rating_count || 0})</span>
        </div>
        <h3 className="font-bold text-sm sm:text-base text-gray-900 mb-1.5 line-clamp-2 leading-tight">
          {product.name}
        </h3>

        <div className="flex flex-col gap-0 flex-1">
          {discount > 0 ? (
            <>
              <span className="text-[11px] sm:text-[13px] text-gray-400 line-through">
                {formatCurrency(product.price)}
              </span>
              <div className="flex items-center justify-between gap-2">
                <span className="text-base sm:text-lg font-black text-gray-900">
                  {formatCurrency(currentPrice)}
                </span>
                {isIconOnlyAddButton ? addToCartIconButton : (
                  <div className="bg-[#ff4433] text-white text-[10px] font-black px-1.5 py-0.5 rounded-md">
                    {discount}% OFF
                  </div>
                )}
              </div>
              {isIconOnlyAddButton ? (
                <div className="mt-1 self-end bg-[#ff4433] text-white text-[10px] font-black px-1.5 py-0.5 rounded-md">
                  {discount}% OFF
                </div>
              ) : null}
            </>
          ) : (
            isIconOnlyAddButton ? (
              <div className="flex items-center justify-between gap-2">
                <span className="text-base sm:text-lg font-black text-gray-900">
                  {formatCurrency(product.price)}
                </span>
                {addToCartIconButton}
              </div>
            ) : (
              <span className="text-base sm:text-lg font-black text-gray-900">
                {formatCurrency(product.price)}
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
