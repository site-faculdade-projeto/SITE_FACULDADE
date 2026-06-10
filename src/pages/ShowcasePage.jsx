﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿import React, { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import { ChevronRight } from 'lucide-react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Header from '@/components/Header';
import ProductGrid from '@/components/ProductGrid';
import Footer from '@/components/Footer';
import Cart from '@/components/Cart';
import BackToTop from '@/components/BackToTop';
import ShowcaseDepthImageEffect from '@/components/ShowcaseDepthImageEffect';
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
    return roundItems.find((entry) => entry?.depthEffect?.enabled || entry?.headerImage || entry?.image) || null;
  }, [selectedRoundItem, showcase]);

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
  const headerDepthEffect = headerSourceRoundItem?.depthEffect || null;
  const shouldUseFullWidthHeaderImage = headerSourceRoundItem?.headerImageFullWidth === true || headerDepthEffect?.fillScreenWidth === true;
  const headerVisualSourceUrl = resolveImageUrl(
    headerDepthEffect?.frontImage || activeHeaderImageUrl || headerDepthEffect?.backImage || ''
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
  const shouldRenderHeaderDepthEffect = headerDepthEffect?.enabled === true
    && Boolean(headerDepthEffect?.frontImage || headerDepthEffect?.backImage || activeHeaderImageUrl);
  const hasHeaderVisual = shouldRenderHeaderDepthEffect || Boolean(activeHeaderImageUrl);
  const shouldUseIntrinsicHeaderAspect = headerDepthEffect?.fillScreenWidth === true
    && shouldUseFullWidthHeaderImage
    && Number.isFinite(headerVisualAspectRatio)
    && headerVisualAspectRatio > 0;

  useEffect(() => {
    if (!headerDepthEffect?.fillScreenWidth || !headerVisualSourceUrl) {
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
  }, [headerDepthEffect?.fillScreenWidth, headerVisualSourceUrl]);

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
              {shouldRenderHeaderDepthEffect ? (
                <ShowcaseDepthImageEffect
                  key={`showcase-header-depth-${showcase?.id || 'showcase'}-${headerSourceRoundItem?.id || 'default'}`}
                  frontImage={headerDepthEffect?.frontImage ? resolveImageUrl(headerDepthEffect.frontImage) : ''}
                  backImage={headerDepthEffect?.backImage ? resolveImageUrl(headerDepthEffect.backImage) : ''}
                  fallbackImage={resolveImageUrl(activeHeaderImageUrl)}
                  alt={activeHeaderImageAlt}
                  imageClassName={shouldUseIntrinsicHeaderAspect ? 'w-full h-full object-contain object-bottom' : depthEffectImageFitClass}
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
