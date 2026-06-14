﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿import React, { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import { ChevronRight } from 'lucide-react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Header from '@/components/Header';
import ProductGrid from '@/components/ProductGrid';
import Footer from '@/components/Footer';
import Cart from '@/components/Cart';
import BackToTop from '@/components/BackToTop';
import ShowcaseDepthImageEffect from '@/components/ShowcaseDepthImageEffect';
import ShowcaseFloatingImageEffect from '@/components/ShowcaseFloatingImageEffect';
import { Toaster } from '@/components/ui/toaster';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { useCart } from '@/context/CartContext';

const ShowcasePage = () => {
  const HEADER_HEIGHT_MIN = 120;
  const HEADER_HEIGHT_MAX = 1600;
  const HEADER_HEIGHT_FALLBACK = 340;
  const navigate = useNavigate();
  const { showcaseId } = useParams();
  const [searchParams] = useSearchParams();
  const { user, logoutUser } = useAuth();
  const { settings, products } = useData();
  const { cartItems, cartItemsCount, isCartOpen, setIsCartOpen, addToCart, updateCartQuantity, removeFromCart, clearCart } = useCart();
  const [sortBy, setSortBy] = useState('newest');
  const [headerVisualAspectRatio, setHeaderVisualAspectRatio] = useState(null);

  const showcase = useMemo(() => {
    const allShowcases = Array.isArray(settings?.categoryShowcases) ? settings.categoryShowcases : [];
    return allShowcases.find((item) => String(item?.id) === String(showcaseId)) || null;
  }, [settings, showcaseId]);

  const showcaseProducts = useMemo(() => {
    if (!showcase || !Array.isArray(showcase.productIds)) return [];
    const productsMap = new Map((products || []).map((product) => [String(product.id), product]));
    return showcase.productIds
      .map((productId) => productsMap.get(String(productId)))
      .filter(Boolean);
  }, [showcase, products]);

  const selectedRoundItem = useMemo(() => {
    const roundItemId = String(searchParams.get('roundItem') || '').trim();
    if (!roundItemId || !showcase) return null;
    const roundItems = Array.isArray(showcase?.roundImageLinks?.items) ? showcase.roundImageLinks.items : [];
    return roundItems.find((entry) => String(entry?.id) === roundItemId) || null;
  }, [searchParams, showcase]);

  const headerSourceRoundItem = useMemo(() => {
    if (selectedRoundItem) return selectedRoundItem;
    const roundItems = Array.isArray(showcase?.roundImageLinks?.items) ? showcase.roundImageLinks.items : [];
    return roundItems.find((entry) => (
      entry?.floatingEffect?.enabled
      || entry?.depthEffect?.enabled
      || entry?.headerImage
      || entry?.image
    )) || null;
  }, [selectedRoundItem, showcase]);
  const headerEffectEntries = useMemo(() => {
    const roundItems = Array.isArray(showcase?.roundImageLinks?.items) ? showcase.roundImageLinks.items : [];
    return roundItems
      .map((entry, index) => {
        const floatingEffect = entry?.floatingEffect || null;
        const depthEffect = entry?.depthEffect || null;
        const fallbackImage = entry?.headerImage || entry?.image || '';
        if (floatingEffect?.enabled === true && fallbackImage) {
          return {
            key: `floating-${entry?.id || index}`,
            type: 'floating',
            entry,
            image: fallbackImage,
            effect: floatingEffect
          };
        }
        if (depthEffect?.enabled === true && (depthEffect?.frontImage || depthEffect?.backImage || fallbackImage)) {
          return {
            key: `depth-${entry?.id || index}`,
            type: 'depth',
            entry,
            image: fallbackImage,
            effect: depthEffect
          };
        }
        return null;
      })
      .filter(Boolean);
  }, [showcase]);

  const filteredShowcaseProducts = useMemo(() => {
    if (selectedRoundItem && Array.isArray(selectedRoundItem.productIds)) {
        const productsMap = new Map((products || []).map((product) => [String(product.id), product]));
        return selectedRoundItem.productIds
          .map((id) => productsMap.get(String(id)))
          .filter(Boolean);
    }
    const brandSlideId = String(searchParams.get('brandSlide') || '').trim();
    if (!brandSlideId || !showcase) return showcaseProducts;
    const slides = Array.isArray(showcase?.brandCarousel?.slides) ? showcase.brandCarousel.slides : [];
    const matchedSlide = slides.find((slide) => String(slide?.id) === brandSlideId);
    if (!matchedSlide || !Array.isArray(matchedSlide.productIds)) return showcaseProducts;
    const productsMap = new Map((products || []).map((product) => [String(product.id), product]));
    return matchedSlide.productIds
      .map((id) => productsMap.get(String(id)))
      .filter(Boolean);
  }, [searchParams, showcase, showcaseProducts, products, selectedRoundItem]);

  const sortedShowcaseProducts = useMemo(() => {
    const list = [...filteredShowcaseProducts];
    switch (sortBy) {
      case 'newest':
        list.sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0));
        break;
      case 'price_asc':
        list.sort((a, b) => (a.promotionalPrice || a.price) - (b.promotionalPrice || b.price));
        break;
      case 'price_desc':
        list.sort((a, b) => (b.promotionalPrice || b.price) - (a.promotionalPrice || a.price));
        break;
      case 'rating':
        list.sort((a, b) => (b.rating || b.rating_avg || 0) - (a.rating || a.rating_avg || 0));
        break;
      default:
        break;
    }
    return list;
  }, [filteredShowcaseProducts, sortBy]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [showcaseId]);

  if (!showcase) {
    return (
      <div className="min-h-screen">
        <Header
          cartItemsCount={cartItemsCount}
          onCartClick={() => setIsCartOpen(true)}
          onAuthClick={() => navigate('/login')}
          user={user}
          onLogout={logoutUser}
          onSelectCategory={() => navigate('/')}
        />
        <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <h1 className="text-2xl font-black text-gray-900">Vitrine não encontrada</h1>
          <p className="text-gray-600 mt-2">A vitrine que você tentou acessar não existe ou foi removida.</p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="mt-6 px-5 py-2 rounded-lg bg-theme-primary text-theme-primary-foreground font-bold"
          >
            Voltar para Home
          </button>
        </main>
        <Footer />
        <Cart
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          items={cartItems}
          onUpdateQuantity={updateCartQuantity}
          onRemoveItem={removeFromCart}
          onClearCart={clearCart}
        />
        <Toaster />
        <BackToTop />
      </div>
    );
  }


  const showcaseName = String(showcase.name || '').trim();
  const selectedRoundLabel = String(selectedRoundItem?.label || selectedRoundItem?.alt || '').trim();
  const breadcrumbTitle = selectedRoundLabel || showcaseName;
  const pageTitle = showcaseName
    ? `${showcaseName} | ${settings?.siteName || 'Bela Amori'}`
    : `Produtos | ${settings?.siteName || 'Bela Amori'}`;
  const envApiBase = import.meta.env.VITE_API_URL;
  const browserFallbackApiBase = typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:5000`
    : 'http://localhost:5000';
  const apiBase = (envApiBase || browserFallbackApiBase).replace(/\/$/, '');
  const resolveImageUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('data:')) return url;
    const normalizedUrl = url.replace(/^https?:\/\/(localhost|127\.0\.0\.1):5000/, apiBase);
    if (normalizedUrl !== url) return normalizedUrl;
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    return `${apiBase}${url}`;
  };
  const activeHeaderImageUrl = headerSourceRoundItem?.headerImage || showcase.titleImage || headerSourceRoundItem?.image || '';
  const activeHeaderImageAlt = headerSourceRoundItem?.headerImageAlt || headerSourceRoundItem?.alt || showcase.titleImageAlt || showcaseName || 'Cabeçalho da vitrine';
  const activeHeaderImageHeight = Number.isFinite(Number(headerSourceRoundItem?.headerImageHeightPx))
    ? Number(headerSourceRoundItem.headerImageHeightPx)
    : HEADER_HEIGHT_FALLBACK;
  const primaryHeaderEffectEntry = headerEffectEntries[0] || null;
  const primaryHeaderStageEntry = headerEffectEntries.find((entry) => entry?.type === 'depth')
    || headerEffectEntries.find((entry) => Boolean(entry?.image || entry?.effect?.frontImage || entry?.effect?.backImage))
    || null;
  const headerFloatingEffect = headerSourceRoundItem?.floatingEffect || null;
  const headerDepthEffect = headerSourceRoundItem?.depthEffect || null;
  const shouldUseFullWidthHeaderImage = headerEffectEntries.some((entry) => entry?.entry?.headerImageFullWidth === true || entry?.effect?.fillScreenWidth === true)
    || headerSourceRoundItem?.headerImageFullWidth === true
    || headerDepthEffect?.fillScreenWidth === true;
  const headerVisualSourceUrl = resolveImageUrl(
    primaryHeaderStageEntry?.type === 'depth'
      ? (primaryHeaderStageEntry?.effect?.frontImage || primaryHeaderStageEntry?.image || primaryHeaderStageEntry?.effect?.backImage || activeHeaderImageUrl || '')
      : (headerDepthEffect?.frontImage || activeHeaderImageUrl || primaryHeaderStageEntry?.image || headerDepthEffect?.backImage || '')
  );
  const containedHeaderImageClass = 'h-full w-auto max-w-full object-contain object-bottom mx-auto';
  const activeHeaderImageFitClass = headerSourceRoundItem?.headerImageFit === 'cover'
    ? 'w-full h-full object-cover'
    : containedHeaderImageClass;
  const depthEffectImageFitClass = headerDepthEffect?.fillScreenWidth === true
    ? containedHeaderImageClass
    : activeHeaderImageFitClass;
  const shouldShowActiveHeaderAltText = headerSourceRoundItem?.headerImageShowAltText === true
    && Boolean(String(headerSourceRoundItem?.headerImageAlt || headerSourceRoundItem?.alt || '').trim());
  const activeHeaderAltText = String(headerSourceRoundItem?.headerImageAlt || headerSourceRoundItem?.alt || '').trim();
  const hasHeaderEffects = headerEffectEntries.length > 0;
  const shouldRenderHeaderFloatingEffect = headerFloatingEffect?.enabled === true
    && Boolean(activeHeaderImageUrl);
  const shouldRenderHeaderDepthEffect = !shouldRenderHeaderFloatingEffect
    && headerDepthEffect?.enabled === true
    && Boolean(headerDepthEffect?.frontImage || headerDepthEffect?.backImage || activeHeaderImageUrl);
  const hasHeaderVisual = hasHeaderEffects || shouldRenderHeaderFloatingEffect || shouldRenderHeaderDepthEffect || Boolean(activeHeaderImageUrl);
  const shouldUseIntrinsicHeaderAspect = !hasHeaderEffects
    && !shouldRenderHeaderFloatingEffect
    && !shouldRenderHeaderDepthEffect
    && headerEffectEntries.some((entry) => entry?.effect?.fillScreenWidth === true)
    && shouldUseFullWidthHeaderImage
    && Number.isFinite(headerVisualAspectRatio)
    && headerVisualAspectRatio > 0;
  const shouldUseContainedEffectFrame = !shouldUseIntrinsicHeaderAspect
    && Number.isFinite(headerVisualAspectRatio)
    && headerVisualAspectRatio > 0
    && (
      hasHeaderEffects
      || shouldRenderHeaderFloatingEffect
      || shouldRenderHeaderDepthEffect
    )
    && shouldUseFullWidthHeaderImage !== true;

  useEffect(() => {
    if (!headerVisualSourceUrl) {
      setHeaderVisualAspectRatio(null);
      return undefined;
    }

    let isCancelled = false;
    const image = new window.Image();

    image.onload = () => {
      if (isCancelled) return;
      if (image.naturalWidth > 0 && image.naturalHeight > 0) {
        setHeaderVisualAspectRatio(image.naturalWidth / image.naturalHeight);
      } else {
        setHeaderVisualAspectRatio(null);
      }
    };

    image.onerror = () => {
      if (!isCancelled) {
        setHeaderVisualAspectRatio(null);
      }
    };

    image.src = headerVisualSourceUrl;

    return () => {
      isCancelled = true;
    };
  }, [headerVisualSourceUrl]);

  return (
    <div className="min-h-screen">
      <Helmet>
        <title>{pageTitle}</title>
      </Helmet>

      <Header
        cartItemsCount={cartItemsCount}
        onCartClick={() => setIsCartOpen(true)}
        onAuthClick={() => navigate('/login')}
        user={user}
        onLogout={logoutUser}
        onSelectCategory={(category) => navigate('/', { state: { selectCategory: category } })}
      />

      <main className="max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12">
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
          <button type="button" onClick={() => navigate('/')} className="hover:text-gray-700 transition-colors">Home</button>
          {showcaseName ? (
            <>
              <ChevronRight className="w-4 h-4" />
              <span className="font-semibold text-gray-700">{breadcrumbTitle}</span>
            </>
          ) : null}
        </div>

        {hasHeaderVisual ? (
          <div className={`mb-6 ${shouldUseFullWidthHeaderImage ? (headerDepthEffect?.fillScreenWidth === true ? 'w-screen relative left-1/2 right-1/2 -mx-[50vw]' : 'w-screen relative left-1/2 right-1/2 -mx-[50vw] px-4 sm:px-6 lg:px-8') : ''}`}>
            <div
              className="w-full bg-transparent overflow-hidden"
              style={shouldUseIntrinsicHeaderAspect
                ? { aspectRatio: String(headerVisualAspectRatio) }
                : { height: `${Math.max(HEADER_HEIGHT_MIN, Math.min(HEADER_HEIGHT_MAX, activeHeaderImageHeight))}px` }}
            >
              <div className="relative h-full w-full">
                <div
                  className={shouldUseContainedEffectFrame ? 'absolute inset-0 flex items-stretch justify-center overflow-hidden isolate' : 'absolute inset-0 overflow-hidden isolate'}
                  style={{
                    clipPath: 'inset(0 0 0 0)',
                    WebkitClipPath: 'inset(0 0 0 0)',
                    maskImage: 'linear-gradient(#fff, #fff)',
                    WebkitMaskImage: 'linear-gradient(#fff, #fff)'
                  }}
                >
                  <div
                    className={shouldUseContainedEffectFrame ? 'relative h-full max-w-full overflow-hidden isolate' : 'relative h-full w-full overflow-hidden isolate'}
                    style={{
                      ...(shouldUseContainedEffectFrame ? { aspectRatio: String(headerVisualAspectRatio) } : {}),
                      clipPath: 'inset(0 0 0 0)',
                      WebkitClipPath: 'inset(0 0 0 0)',
                      maskImage: 'linear-gradient(#fff, #fff)',
                      WebkitMaskImage: 'linear-gradient(#fff, #fff)'
                    }}
                  >
                    {hasHeaderEffects ? (
                      <>
                        {headerEffectEntries.map((effectEntry, index) => {
                          const effectEntryImageFitClass = effectEntry?.entry?.headerImageFit === 'cover'
                            ? 'w-full h-full object-cover'
                            : 'w-full h-full object-contain object-bottom';
                          if (effectEntry.type === 'floating') {
                            return (
                              <div key={effectEntry.key} className="absolute inset-0 flex items-stretch justify-center pointer-events-none" style={{ zIndex: index + 1 }}>
                                <div
                                  className="relative h-full max-w-full pointer-events-auto overflow-hidden isolate"
                                  style={{
                                    ...(headerVisualAspectRatio ? { aspectRatio: String(headerVisualAspectRatio) } : { width: '100%' }),
                                    clipPath: 'inset(0 0 0 0)',
                                    WebkitClipPath: 'inset(0 0 0 0)',
                                    maskImage: 'linear-gradient(#fff, #fff)',
                                    WebkitMaskImage: 'linear-gradient(#fff, #fff)'
                                  }}
                                >
                                  <ShowcaseFloatingImageEffect
                                    image={resolveImageUrl(effectEntry.image)}
                                    alt={effectEntry.entry?.headerImageAlt || effectEntry.entry?.alt || activeHeaderImageAlt}
                                    imageClassName={shouldUseIntrinsicHeaderAspect ? 'w-full h-full object-contain object-bottom' : effectEntryImageFitClass}
                                    lockScaleEnabled={effectEntry.effect?.lockScaleEnabled === true}
                                    alignX={effectEntry.effect?.alignX}
                                    alignY={effectEntry.effect?.alignY}
                                    offsetXPx={effectEntry.effect?.offsetXPx}
                                    offsetYPx={effectEntry.effect?.offsetYPx}
                                    durationMs={effectEntry.effect?.durationMs}
                                    displayDelayMs={effectEntry.effect?.displayDelayMs}
                                    translateXPx={effectEntry.effect?.translateXPx}
                                    translateYPx={effectEntry.effect?.translateYPx}
                                    rotationDeg={effectEntry.effect?.rotationDeg}
                                    scalePercent={effectEntry.effect?.scalePercent}
                                    complexMovementEnabled={effectEntry.effect?.complexMovementEnabled === true}
                                  />
                                </div>
                              </div>
                            );
                          }
                          return (
                            <div key={effectEntry.key} className="absolute inset-0" style={{ zIndex: index + 1 }}>
                              <ShowcaseDepthImageEffect
                                frontImage={effectEntry.effect?.frontImage ? resolveImageUrl(effectEntry.effect.frontImage) : ''}
                                backImage={effectEntry.effect?.backImage ? resolveImageUrl(effectEntry.effect.backImage) : ''}
                                fallbackImage={resolveImageUrl(effectEntry.image)}
                                alt={effectEntry.entry?.headerImageAlt || effectEntry.entry?.alt || activeHeaderImageAlt}
                                imageClassName={shouldUseIntrinsicHeaderAspect ? 'w-full h-full object-contain object-bottom' : (effectEntry.effect?.fillScreenWidth === true ? containedHeaderImageClass : effectEntryImageFitClass)}
                                lockScaleEnabled={effectEntry.effect?.lockScaleEnabled !== false}
                                alignX={effectEntry.effect?.alignX}
                                alignY={effectEntry.effect?.alignY}
                                offsetXPx={effectEntry.effect?.offsetXPx}
                                offsetYPx={effectEntry.effect?.offsetYPx}
                                durationMs={effectEntry.effect?.durationMs}
                                delayMs={effectEntry.effect?.delayMs}
                                distancePx={effectEntry.effect?.distancePx}
                                backOffsetXPx={effectEntry.effect?.backOffsetXPx}
                                backOffsetYPx={effectEntry.effect?.backOffsetYPx}
                                backTravelXPx={effectEntry.effect?.backTravelXPx}
                                backTravelYPx={effectEntry.effect?.backTravelYPx}
                                backScalePercent={effectEntry.effect?.backScalePercent}
                                backRotationDeg={effectEntry.effect?.backRotationDeg}
                                backBlurPx={effectEntry.effect?.backBlurPx}
                                backOpacity={(Number(effectEntry.effect?.backOpacityPercent) || 38) / 100}
                              />
                            </div>
                          );
                        })}
                      </>
                    ) : shouldRenderHeaderFloatingEffect ? (
                      <div className="absolute inset-0 flex items-stretch justify-center pointer-events-none">
                        <div
                          className="relative h-full max-w-full pointer-events-auto overflow-hidden isolate"
                          style={{
                            ...(headerVisualAspectRatio ? { aspectRatio: String(headerVisualAspectRatio) } : { width: '100%' }),
                            clipPath: 'inset(0 0 0 0)',
                            WebkitClipPath: 'inset(0 0 0 0)',
                            maskImage: 'linear-gradient(#fff, #fff)',
                            WebkitMaskImage: 'linear-gradient(#fff, #fff)'
                          }}
                        >
                          <ShowcaseFloatingImageEffect
                            key={`showcase-header-floating-${showcase?.id || 'showcase'}-${headerSourceRoundItem?.id || 'default'}`}
                            image={resolveImageUrl(activeHeaderImageUrl)}
                            alt={activeHeaderImageAlt}
                            imageClassName={shouldUseIntrinsicHeaderAspect ? 'w-full h-full object-contain object-bottom' : 'w-full h-full object-contain object-bottom'}
                            lockScaleEnabled={headerFloatingEffect?.lockScaleEnabled === true}
                            alignX={headerFloatingEffect?.alignX}
                            alignY={headerFloatingEffect?.alignY}
                            offsetXPx={headerFloatingEffect?.offsetXPx}
                            offsetYPx={headerFloatingEffect?.offsetYPx}
                            durationMs={headerFloatingEffect?.durationMs}
                            displayDelayMs={headerFloatingEffect?.displayDelayMs}
                            translateXPx={headerFloatingEffect?.translateXPx}
                            translateYPx={headerFloatingEffect?.translateYPx}
                            rotationDeg={headerFloatingEffect?.rotationDeg}
                            scalePercent={headerFloatingEffect?.scalePercent}
                            complexMovementEnabled={headerFloatingEffect?.complexMovementEnabled === true}
                          />
                        </div>
                      </div>
                    ) : shouldRenderHeaderDepthEffect ? (
                      <ShowcaseDepthImageEffect
                        key={`showcase-header-depth-${showcase?.id || 'showcase'}-${headerSourceRoundItem?.id || 'default'}`}
                        frontImage={headerDepthEffect?.frontImage ? resolveImageUrl(headerDepthEffect.frontImage) : ''}
                        backImage={headerDepthEffect?.backImage ? resolveImageUrl(headerDepthEffect.backImage) : ''}
                        fallbackImage={resolveImageUrl(activeHeaderImageUrl)}
                        alt={activeHeaderImageAlt}
                        imageClassName={shouldUseIntrinsicHeaderAspect ? 'w-full h-full object-contain object-bottom' : 'w-full h-full object-contain object-bottom'}
                        lockScaleEnabled={headerDepthEffect?.lockScaleEnabled !== false}
                        alignX={headerDepthEffect?.alignX}
                        alignY={headerDepthEffect?.alignY}
                        offsetXPx={headerDepthEffect?.offsetXPx}
                        offsetYPx={headerDepthEffect?.offsetYPx}
                        durationMs={headerDepthEffect?.durationMs}
                        delayMs={headerDepthEffect?.delayMs}
                        distancePx={headerDepthEffect?.distancePx}
                        backOffsetXPx={headerDepthEffect?.backOffsetXPx}
                        backOffsetYPx={headerDepthEffect?.backOffsetYPx}
                        backTravelXPx={headerDepthEffect?.backTravelXPx}
                        backTravelYPx={headerDepthEffect?.backTravelYPx}
                        backScalePercent={headerDepthEffect?.backScalePercent}
                        backRotationDeg={headerDepthEffect?.backRotationDeg}
                        backBlurPx={headerDepthEffect?.backBlurPx}
                        backOpacity={(Number(headerDepthEffect?.backOpacityPercent) || 38) / 100}
                      />
                    ) : (
                      <img
                        src={resolveImageUrl(activeHeaderImageUrl)}
                        alt={activeHeaderImageAlt}
                        className={shouldUseIntrinsicHeaderAspect ? 'w-full h-full object-contain object-bottom' : activeHeaderImageFitClass}
                        loading="lazy"
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
            {shouldShowActiveHeaderAltText ? (
              <p className="mt-1 text-center text-sm text-gray-500">{activeHeaderAltText}</p>
            ) : null}
          </div>
        ) : null}

        <ProductGrid
          products={sortedShowcaseProducts}
          onAddToCart={addToCart}
          title=""
          sortBy={sortBy}
          onSortChange={setSortBy}
          showCount
        />
      </main>

      <Footer />
      <BackToTop />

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
  );
};

export default ShowcasePage;
