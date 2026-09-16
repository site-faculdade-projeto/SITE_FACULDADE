import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Minus, Trash2, ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { useData } from '@/context/DataContext';
import { formatCurrency } from '@/lib/utils';
import { trackEvent } from '@/lib/analytics';
import { getCartItemProductImage } from '@/lib/cartItem';
const Cart = ({ isOpen, onClose, items, onUpdateQuantity, onRemoveItem, onClearCart }) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { settings, shippingRules } = useData();
  const cartPanelTitle = String(settings?.homeButtonsEffects?.cartPanelTitle || settings?.homeButtonsEffects?.cartLabel || 'Minha sacola').trim() || 'Minha sacola';
  const cartClearButtonLabel = String(settings?.homeButtonsEffects?.cartClearButtonLabel || 'Limpar carrinho').trim() || 'Limpar carrinho';
  const cartEmptyIconUrl = String(settings?.homeButtonsEffects?.cartEmptyIconUrl || '').trim();
  const cartEmptyTitle = String(settings?.homeButtonsEffects?.cartEmptyTitle || 'Sua sacola está vazia').trim() || 'Sua sacola está vazia';
  const cartEmptyMessage = String(settings?.homeButtonsEffects?.cartEmptyMessage || 'Você ainda não adicionou nenhum produto à sacola :(').trim() || 'Você ainda não adicionou nenhum produto à sacola :(';
  const cartEmptyCtaLabel = String(settings?.homeButtonsEffects?.cartEmptyCtaLabel || 'Continuar Comprando').trim() || 'Continuar Comprando';
  const runtimeApiBase = typeof window !== 'undefined'
    ? (['localhost', '127.0.0.1'].includes(window.location.hostname)
      ? `${window.location.protocol}//${window.location.hostname}:5000`
      : window.location.origin)
    : '';
  const resolveImageUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('data:')) return url;
    const normalizedUrl = url.replace(/^https?:\/\/(localhost|127\.0\.0\.1):5000/, runtimeApiBase);
    if (normalizedUrl !== url) return normalizedUrl;
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    if (!runtimeApiBase) return url;
    return `${runtimeApiBase}${url}`;
  };
  const getSelectedColorTexturePath = (selectedColor) => (
    selectedColor?.imagePath
    || selectedColor?.image_path
    || selectedColor?.thumbPath
    || selectedColor?.thumb_path
    || ''
  );
  const cartColorSwatchSizePx = Math.max(10, Math.min(40, Number(settings?.homeButtonsEffects?.cartColorSwatchSize) || 16));
  const getSelectedColorDisplayMode = (item) => {
    const selectedColor = item?.selectedColor || {};
    const shape = selectedColor.displayShape
      || selectedColor.display_shape
      || item?.color_display_shape
      || item?.colorDisplayShape
      || 'round';
    const svgPath = selectedColor.displaySvgPath
      || selectedColor.display_svg_path
      || item?.color_display_svg_path
      || item?.colorDisplaySvgPath
      || '';
    if (shape === 'svg' && svgPath) return 'svg';
    return shape === 'square' ? 'square' : 'round';
  };
  const getSelectedColorSvgPath = (item) => (
    item?.selectedColor?.displaySvgPath
    || item?.selectedColor?.display_svg_path
    || item?.color_display_svg_path
    || item?.colorDisplaySvgPath
    || ''
  );
  const getSelectedColorImageFitClass = (item) => {
    const fit = item?.selectedColor?.imageFit
      || item?.selectedColor?.image_fit
      || item?.color_image_fit
      || item?.colorImageFit
      || 'cover';
    return fit === 'contain' ? 'object-contain' : 'object-cover';
  };
  const renderSelectedColorSwatch = (item) => {
    const selectedColor = item?.selectedColor;
    if (!selectedColor) return null;

    const imagePath = getSelectedColorTexturePath(selectedColor);
    const colorHex = selectedColor.colorHex || selectedColor.color_hex || '#e5e7eb';
    const colorDisplayMode = getSelectedColorDisplayMode(item);
    const colorImageFitClass = getSelectedColorImageFitClass(item);
    const colorSvgPath = getSelectedColorSvgPath(item);
    const colorSvgMaskStyle = colorDisplayMode === 'svg' && colorSvgPath
      ? {
          WebkitMaskImage: `url("${resolveImageUrl(colorSvgPath)}")`,
          maskImage: `url("${resolveImageUrl(colorSvgPath)}")`,
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          WebkitMaskPosition: 'center',
          maskPosition: 'center',
          WebkitMaskSize: 'contain',
          maskSize: 'contain'
        }
      : null;
    const roundedClass = colorDisplayMode === 'square' ? 'rounded-[4px]' : 'rounded-full';

    if (colorDisplayMode === 'svg' && colorSvgMaskStyle) {
      return (
        <span className="inline-flex items-center justify-center overflow-hidden" style={{ width: `${cartColorSwatchSizePx}px`, height: `${cartColorSwatchSizePx}px` }}>
          {imagePath ? (
            <img
              src={resolveImageUrl(imagePath)}
              alt={selectedColor.name || 'Cor'}
              className={`block h-full w-full ${colorImageFitClass}`}
              style={colorSvgMaskStyle}
              loading="lazy"
            />
          ) : (
            <span className="block h-full w-full" style={{ ...colorSvgMaskStyle, backgroundColor: colorHex }} />
          )}
        </span>
      );
    }

    return (
      <span
        className={`inline-block border border-gray-200 overflow-hidden bg-white ${roundedClass}`}
        style={{ width: `${cartColorSwatchSizePx}px`, height: `${cartColorSwatchSizePx}px` }}
      >
        {imagePath ? (
          <img
            src={resolveImageUrl(imagePath)}
            alt={selectedColor.name || 'Cor'}
            className={`block h-full w-full ${colorImageFitClass}`}
            loading="lazy"
          />
        ) : (
          <span className="block h-full w-full" style={{ backgroundColor: colorHex }} />
        )}
      </span>
    );
  };

  const getItemAvailableStock = (item) => {
    const colorStock = Number(item?.selectedColor?.stock);
    if (item?.selectedColor && Number.isFinite(colorStock) && colorStock >= 0) {
      return colorStock;
    }

    const productStock = Number(item?.stock);
    if (Number.isFinite(productStock) && productStock >= 0) {
      return productStock;
    }

    return Number.POSITIVE_INFINITY;
  };

  const subtotal = items.reduce((sum, item) => {
    const currentPrice = item.promotionalPrice || item.price;
    return sum + currentPrice * item.quantity;
  }, 0);
  const totalItemsCount = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  const cartHeaderCounterText = `(${totalItemsCount} ${totalItemsCount === 1 ? 'item' : 'itens'})`;

  // Bloquear scroll do body quando o carrinho estiver aberto
  React.useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    // Cleanup ao desmontar o componente
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  const handleCheckout = () => {
    trackEvent('begin_checkout', {
      items_count: items.reduce((acc, item) => acc + Number(item.quantity || 0), 0),
      subtotal
    });
    onClose();
    navigate('/checkout');
  };
  return <AnimatePresence>
      {isOpen && <>
          <motion.div initial={{
        opacity: 0
      }} animate={{
        opacity: 1
      }} exit={{
        opacity: 0
      }} onClick={onClose} className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50" />
          <motion.div initial={{
        x: '100%'
      }} animate={{
        x: 0
      }} exit={{
        x: '100%'
      }} transition={{
        type: 'spring',
        damping: 25,
        stiffness: 200
      }} className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-2xl z-50 flex flex-col">
            <div className="border-b border-gray-200 px-5 py-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[24px] font-black leading-none text-gray-800">
                  {cartPanelTitle} <span className="font-medium text-gray-600">{cartHeaderCounterText}</span>
                </h2>
                <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full hover:bg-gray-100">
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
              {items.length === 0 ? <div className="flex flex-col items-center justify-center h-full text-center">
                  <div className="w-28 h-28 bg-gradient-to-br from-gray-100 to-primary-50 rounded-full flex items-center justify-center mb-4">
                    {cartEmptyIconUrl ? (
                      <img
                        src={resolveImageUrl(cartEmptyIconUrl)}
                        alt=""
                        className="w-16 h-16 object-contain"
                      />
                    ) : (
                      <ShoppingBag className="w-16 h-16 text-primary" />
                    )}
                  </div>
                  <h3 className="text-xl font-bold text-gray-800 mb-2">{cartEmptyTitle}</h3>
                  <p className="text-gray-600 mb-6">{cartEmptyMessage}</p>
                  <Button onClick={onClose} className="btn-primary font-bold rounded-full px-8">
                    {cartEmptyCtaLabel}
                  </Button>
                </div> : <div className="space-y-4">
                  {items.map(item => {
              const currentPrice = item.promotionalPrice || item.price;
              const availableStock = getItemAvailableStock(item);
              return <motion.div key={item.cartItemId || item.id} initial={{
                opacity: 0.88,
                y: 20
              }} animate={{
                opacity: 1,
                y: 0
              }} className="flex gap-4 bg-white border-b border-gray-100 p-4 relative group">
                        <img 
                          src={getCartItemProductImage(item)} 
                          alt={item.name} 
                          className="h-24 w-24 rounded-lg object-contain" 
                          draggable={false}
                          onDragStart={(e) => e.preventDefault()}
                        />
                        
                        <div className="flex-1 flex flex-col min-w-0">
                          <div className="mb-2 pr-10">
                            <div className="min-w-0 pr-2">
                              <h3 className="font-bold text-gray-800 text-sm leading-tight break-words line-clamp-3">{item.name}</h3>
                              {item.selectedColor && (
                                <p className="mt-2 flex items-center gap-1.5 text-xs text-gray-500">
                                  {renderSelectedColorSwatch(item)}
                                  {item.selectedColor.name}
                                </p>
                              )}
                              <p className={`mt-1 text-[11px] font-medium ${availableStock > 0 ? 'text-gray-400' : 'text-red-500'}`}>
                                {availableStock > 0 && Number.isFinite(availableStock) ? `Estoque: ${availableStock}` : 'Sem estoque'}
                              </p>
                            </div>
                            <Button 
                              size="icon" 
                              variant="ghost" 
                              onClick={() => onRemoveItem(item.cartItemId || item.id)} 
                              className="absolute top-2 right-2 w-8 h-8 rounded-full text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>

                          <div className="mt-auto flex items-end justify-between gap-3">
                            <div className="flex items-center w-32 border border-gray-200 rounded-md overflow-hidden h-9">
                              <button 
                                onClick={() => onUpdateQuantity(item.cartItemId || item.id, item.quantity - 1)}
                                className="w-10 h-full flex items-center justify-center bg-gray-50 hover:bg-gray-100 text-gray-500 transition-colors border-r border-gray-200"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="flex-1 text-center font-bold text-sm text-gray-700">{item.quantity}</span>
                              <button 
                                onClick={() => onUpdateQuantity(item.cartItemId || item.id, item.quantity + 1)}
                                className="w-10 h-full flex items-center justify-center bg-white hover:bg-gray-50 text-gray-500 transition-colors border-l border-gray-200 disabled:opacity-40"
                                disabled={item.quantity >= availableStock}
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <div className="flex flex-col items-end text-right">
                              {item.promotionalPrice && (
                                <span className="mb-1 block text-sm font-semibold leading-none text-gray-400 line-through">
                                  {formatCurrency(item.price)}
                                </span>
                              )}
                              <p className="text-[22px] font-extrabold leading-none text-gray-900">
                                {formatCurrency(currentPrice)}
                              </p>
                            </div>
                          </div>
                        </div>
                      </motion.div>;
            })}
                </div>}
            </div>

            {items.length > 0 && <div className="border-t border-gray-200 bg-gray-50 px-5 py-4">
                {shippingRules?.freeShipping?.enabled && shippingRules.freeShipping.threshold > 0 && (
                  <div className="mb-4 bg-white p-3 rounded-xl border border-gray-200 shadow-sm">
                    {subtotal >= shippingRules.freeShipping.threshold ? (
                      <div className="flex items-center gap-2 text-green-600 font-bold">
                        <span className="text-xl">🎉</span>
                        <span>Você ganhou frete grátis!</span>
                      </div>
                    ) : (
                      <div>
                        <div className="flex items-center gap-2 text-gray-800 font-bold mb-2">
                          <span className="text-lg">🔥</span>
                          <span>Faltam {formatCurrency(shippingRules.freeShipping.threshold - subtotal)} para FRETE GRÁTIS!</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-green-500 h-2 rounded-full transition-all duration-500"
                            style={{ width: `${Math.min(100, (subtotal / shippingRules.freeShipping.threshold) * 100)}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}
                
                <div className="space-y-3 mb-4">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-800 font-bold text-lg">Subtotal</span>
                    <span className="text-2xl font-black text-primary">{formatCurrency(subtotal)}</span>
                  </div>
                </div>

                <Button onClick={handleCheckout} className="w-full btn-secondary font-bold py-5 rounded-full shadow-xl hover:shadow-2xl hover:shadow-secondary/20 transition-all duration-300 mb-3">
                  Finalizar Compra
                </Button>

                <Button variant="outline" onClick={onClearCart} className="w-full border-2 border-gray-300 text-gray-600 hover:bg-gray-100 font-bold rounded-full">{cartClearButtonLabel}</Button>
                
                {(!shippingRules?.freeShipping?.enabled || shippingRules.freeShipping.threshold <= 0 || subtotal < shippingRules.freeShipping.threshold) && (
                  <div className="mt-4 bg-primary-50 p-3 rounded-xl border border-primary/20">
                    <p className="text-[11px] text-primary text-center font-medium leading-tight">
                      O valor do frete e possíveis descontos serão aplicados na próxima etapa.
                    </p>
                  </div>
                )}
              </div>}
          </motion.div>
        </>}
    </AnimatePresence>;
};
export default Cart;
