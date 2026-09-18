﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿import React, { useEffect, useMemo, useState } from 'react';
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
import { resolveMediaUrl } from '@/lib/mediaUrl';
import { Toaster } from '@/components/ui/toaster';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { useCart } from '@/context/CartContext';
import useResponsiveViewport from '@/hooks/useResponsiveViewport';
import {
  normalizeArtisanProductForShowcase,
  normalizeShowcaseProductRefs,
  parseShowcaseProductRef,
  SHOWCASE_PRODUCT_SOURCE_ARTISAN
} from '@/lib/showcaseProducts';

const ShowcasePage = () => {
  const HEADER_HEIGHT_MIN = 120;
  const HEADER_HEIGHT_MAX = 1600;
  const HEADER_HEIGHT_FALLBACK = 340;
  const navigate = useNavigate();
  const { showcaseId } = useParams();
  const [searchParams] = useSearchParams();
  const { user, logoutUser } = useAuth();
  const { settings, products, artisanProducts } = useData();
  const { cartItems, cartItemsCount, isCartOpen, setIsCartOpen, addToCart, updateCartQuantity, removeFromCart, clearCart } = useCart();
  const [sortBy, setSortBy] = useState('newest');
  const [headerVisualAspectRatio, setHeaderVisualAspectRatio] = useState(null);
  const isMobileViewport = useResponsiveViewport(767);

  const showcase = useMemo(() => {
    const allShowcases = Array.isArray(settings?.categoryShowcases) ? settings.categoryShowcases : [];
    return allShowcases.find((item) => String(item?.id) === String(showcaseId)) || null;
  }, [settings, showcaseId]);

  const showcaseProducts = useMemo(() => {
    if (!showcase) return [];
    const productsMap = new Map((products || []).map((product) => [String(product.id), product]));
    const artisanProductsMap = new Map(
      (artisanProducts || []).map((product) => [String(product.id), normalizeArtisanProductForShowcase(product)])
    );
    const refs = normalizeShowcaseProductRefs(showcase?.productRefs, showcase?.productIds);
    return refs
      .map((ref) => parseShowcaseProductRef(ref))
      .map((entry) => {
        if (!entry) return null;
        return entry.source === SHOWCASE_PRODUCT_SOURCE_ARTISAN
          ? artisanProductsMap.get(String(entry.id))
          : productsMap.get(String(entry.id));
      })
      .filter(Boolean);
  }, [showcase, products, artisanProducts]);
  const productsMap = useMemo(
    () => new Map((products || []).map((product) => [String(product.id), product])),
    [products]
  );

  const selectedRoundItem = useMemo(() => {
    const roundItemId = String(searchParams.get('roundItem') || '').trim();
    if (!roundItemId || !showcase) return null;
    const roundItems = Array.isArray(showcase?.roundImageLinks?.items) ? showcase.roundImageLinks.items : [];
    return roundItems.find((entry) => String(entry?.id) === roundItemId) || null;
  }, [searchParams, showcase]);
  const selectedBrandSlide = useMemo(() => {
    const brandSlideId = String(searchParams.get('brandSlide') || '').trim();
    if (!brandSlideId || !showcase) return null;
    const slides = Array.isArray(showcase?.brandCarousel?.slides) ? showcase.brandCarousel.slides : [];
    return slides.find((slide) => String(slide?.id) === brandSlideId) || null;
  }, [searchParams, showcase]);
  const linkedBrandRoundItem = useMemo(() => {
    const linkedRoundItemId = String(selectedBrandSlide?.linkedRoundItemId || '').trim();
    if (!linkedRoundItemId || !showcase) return null;
    const roundItems = Array.isArray(showcase?.roundImageLinks?.items) ? showcase.roundImageLinks.items : [];
    return roundItems.find((entry) => String(entry?.id) === linkedRoundItemId) || null;
  }, [selectedBrandSlide, showcase]);
  const shouldDisableBrandEffectFallback = Boolean(selectedBrandSlide) && !linkedBrandRoundItem;
  const preferredHeaderRoundItem = selectedRoundItem || linkedBrandRoundItem || null;

  const headerSourceRoundItem = useMemo(() => {
    if (preferredHeaderRoundItem) return preferredHeaderRoundItem;
    if (shouldDisableBrandEffectFallback) return null;
    const roundItems = Array.isArray(showcase?.roundImageLinks?.items) ? showcase.roundImageLinks.items : [];
    return roundItems.find((entry) => (
      entry?.floatingEffect?.enabled
      || entry?.depthEffect?.enabled
      || entry?.headerImage
      || entry?.image
    )) || null;
  }, [preferredHeaderRoundItem, shouldDisableBrandEffectFallback, showcase]);
  const headerEffectSourceItems = useMemo(() => {
    if (preferredHeaderRoundItem) return [preferredHeaderRoundItem];
    if (shouldDisableBrandEffectFallback) return [];
    return Array.isArray(showcase?.roundImageLinks?.items) ? showcase.roundImageLinks.items : [];
  }, [preferredHeaderRoundItem, shouldDisableBrandEffectFallback, showcase]);
  const headerEffectEntries = useMemo(() => {
    return headerEffectSourceItems
      .flatMap((entry, index) => {
        const floatingEffect = entry?.floatingEffect || null;
        const depthEffect = entry?.depthEffect || null;
        const fallbackImage = entry?.headerImage || entry?.image || '';
        const entries = [];
        if (depthEffect?.enabled === true && (
          depthEffect?.frontImage
          || depthEffect?.frontMobileImage
          || depthEffect?.frontVideoUrl
          || depthEffect?.frontMobileVideoUrl
          || depthEffect?.frontPosterUrl
          || depthEffect?.frontMobilePosterUrl
          || depthEffect?.backImage
          || depthEffect?.backMobileImage
          || depthEffect?.backVideoUrl
          || depthEffect?.backMobileVideoUrl
          || depthEffect?.backPosterUrl
          || depthEffect?.backMobilePosterUrl
          || fallbackImage
        )) {
          entries.push({
            key: `depth-${entry?.id || index}`,
            type: 'depth',
            entry,
            image: fallbackImage,
            effect: depthEffect
          });
        }
        if (floatingEffect?.enabled === true && (
          floatingEffect?.image
          || floatingEffect?.mobileImage
          || floatingEffect?.videoUrl
          || floatingEffect?.mobileVideoUrl
          || floatingEffect?.posterUrl
          || floatingEffect?.mobilePosterUrl
          || fallbackImage
        )) {
          entries.push({
            key: `floating-${entry?.id || index}`,
            type: 'floating',
            entry,
            image: fallbackImage,
            effect: floatingEffect
          });
        }
        return entries;
      })
      .filter(Boolean);
  }, [headerEffectSourceItems]);

  const filteredShowcaseProducts = useMemo(() => {
    if (selectedRoundItem && Array.isArray(selectedRoundItem.productIds)) {
      return selectedRoundItem.productIds
        .map((id) => productsMap.get(String(id)))
        .filter(Boolean);
    }
    if (!selectedBrandSlide) return showcaseProducts;

    const explicitBrandProducts = Array.isArray(selectedBrandSlide.productIds)
      ? selectedBrandSlide.productIds
        .map((id) => productsMap.get(String(id)))
        .filter(Boolean)
      : [];
    if (explicitBrandProducts.length > 0) return explicitBrandProducts;

    const linkedRoundProducts = Array.isArray(linkedBrandRoundItem?.productIds)
      ? linkedBrandRoundItem.productIds
        .map((id) => productsMap.get(String(id)))
        .filter(Boolean)
      : [];
    if (linkedRoundProducts.length > 0) return linkedRoundProducts;

    // When a brand slide is selected, respect only the products explicitly
    // configured on the slide or on its linked round item. Never fallback to
    // brand-name matches or to the showcase product pool.
    return [];
  }, [showcaseProducts, productsMap, selectedRoundItem, selectedBrandSlide, linkedBrandRoundItem]);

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
      <div className="min-h-screen overflow-x-hidden">
        <Header
          cartItemsCount={cartItemsCount}
          onCartClick={() => setIsCartOpen(true)}
          onAuthClick={() => navigate('/login')}
          user={user}
          onLogout={logoutUser}
          onSelectCategory={() => navigate('/')}
          activateLogoEffectWhenOpaque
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
  const selectedBrandLabel = String(selectedBrandSlide?.label || selectedBrandSlide?.alt || '').trim();
  const breadcrumbTitle = selectedRoundLabel || selectedBrandLabel || showcaseName;
  const pageTitle = showcaseName
    ? `${showcaseName} | ${settings?.siteName || 'Artesão Conectado'}`
    : `Produtos | ${settings?.siteName || 'Artesão Conectado'}`;
  const resolveImageUrl = (url) => {
    if (!url) return '';
    return resolveMediaUrl(url);
  };
  const buildEffectMedia = ({
    mediaType,
    image,
    mobileImage,
    videoUrl,
    mobileVideoUrl,
    posterUrl,
    mobilePosterUrl,
    fallbackImage = ''
  }) => {
    const normalizedMediaType = mediaType === 'video' ? 'video' : 'image';
    const resolvedImage = resolveImageUrl(image || fallbackImage || '');
    const resolvedMobileImage = resolveImageUrl(mobileImage || '');
    const resolvedVideoUrl = resolveImageUrl(videoUrl || '');
    const resolvedMobileVideoUrl = resolveImageUrl(mobileVideoUrl || '');
    const resolvedPosterUrl = resolveImageUrl(posterUrl || image || fallbackImage || '');
    const resolvedMobilePosterUrl = resolveImageUrl(mobilePosterUrl || mobileImage || '');
    const activeImage = isMobileViewport && resolvedMobileImage ? resolvedMobileImage : resolvedImage;
    const activeVideoUrl = isMobileViewport && resolvedMobileVideoUrl ? resolvedMobileVideoUrl : resolvedVideoUrl;
    const activePosterUrl = isMobileViewport && resolvedMobilePosterUrl ? resolvedMobilePosterUrl : resolvedPosterUrl;
    return {
      mediaType: normalizedMediaType,
      image: resolvedImage,
      mobileImage: resolvedMobileImage,
      videoUrl: resolvedVideoUrl,
      mobileVideoUrl: resolvedMobileVideoUrl,
      posterUrl: resolvedPosterUrl,
      mobilePosterUrl: resolvedMobilePosterUrl,
      activeImage,
      activeVideoUrl,
      activePosterUrl,
      hasRenderableMedia: normalizedMediaType === 'video'
        ? Boolean(activeVideoUrl || activePosterUrl)
        : Boolean(activeImage),
      visualSourceUrl: normalizedMediaType === 'video'
        ? (activePosterUrl || activeImage || resolvedPosterUrl || resolvedImage)
        : (activeImage || resolvedImage)
    };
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
  const headerFloatingMedia = buildEffectMedia({
    mediaType: headerFloatingEffect?.mediaType,
    image: headerFloatingEffect?.image,
    mobileImage: headerFloatingEffect?.mobileImage,
    videoUrl: headerFloatingEffect?.videoUrl,
    mobileVideoUrl: headerFloatingEffect?.mobileVideoUrl,
    posterUrl: headerFloatingEffect?.posterUrl,
    mobilePosterUrl: headerFloatingEffect?.mobilePosterUrl,
    fallbackImage: activeHeaderImageUrl
  });
  const headerDepthFrontMedia = buildEffectMedia({
    mediaType: headerDepthEffect?.frontMediaType,
    image: headerDepthEffect?.frontImage,
    mobileImage: headerDepthEffect?.frontMobileImage,
    videoUrl: headerDepthEffect?.frontVideoUrl,
    mobileVideoUrl: headerDepthEffect?.frontMobileVideoUrl,
    posterUrl: headerDepthEffect?.frontPosterUrl,
    mobilePosterUrl: headerDepthEffect?.frontMobilePosterUrl,
    fallbackImage: activeHeaderImageUrl
  });
  const headerDepthBackMedia = buildEffectMedia({
    mediaType: headerDepthEffect?.backMediaType,
    image: headerDepthEffect?.backImage,
    mobileImage: headerDepthEffect?.backMobileImage,
    videoUrl: headerDepthEffect?.backVideoUrl,
    mobileVideoUrl: headerDepthEffect?.backMobileVideoUrl,
    posterUrl: headerDepthEffect?.backPosterUrl,
    mobilePosterUrl: headerDepthEffect?.backMobilePosterUrl,
    fallbackImage: headerDepthEffect?.frontImage || activeHeaderImageUrl
  });
  const shouldUseFullWidthHeaderImage = headerEffectEntries.some((entry) => entry?.entry?.headerImageFullWidth === true || entry?.effect?.fillScreenWidth === true)
    || headerSourceRoundItem?.headerImageFullWidth === true
    || headerDepthEffect?.fillScreenWidth === true;
  const headerVisualSourceUrl = resolveImageUrl(
    primaryHeaderStageEntry?.type === 'depth'
      ? (
        buildEffectMedia({
          mediaType: primaryHeaderStageEntry?.effect?.frontMediaType,
          image: primaryHeaderStageEntry?.effect?.frontImage,
          mobileImage: primaryHeaderStageEntry?.effect?.frontMobileImage,
          videoUrl: primaryHeaderStageEntry?.effect?.frontVideoUrl,
          mobileVideoUrl: primaryHeaderStageEntry?.effect?.frontMobileVideoUrl,
          posterUrl: primaryHeaderStageEntry?.effect?.frontPosterUrl,
          mobilePosterUrl: primaryHeaderStageEntry?.effect?.frontMobilePosterUrl,
          fallbackImage: primaryHeaderStageEntry?.image || activeHeaderImageUrl || primaryHeaderStageEntry?.effect?.backImage || ''
        }).visualSourceUrl
        || buildEffectMedia({
          mediaType: primaryHeaderStageEntry?.effect?.backMediaType,
          image: primaryHeaderStageEntry?.effect?.backImage,
          mobileImage: primaryHeaderStageEntry?.effect?.backMobileImage,
          videoUrl: primaryHeaderStageEntry?.effect?.backVideoUrl,
          mobileVideoUrl: primaryHeaderStageEntry?.effect?.backMobileVideoUrl,
          posterUrl: primaryHeaderStageEntry?.effect?.backPosterUrl,
          mobilePosterUrl: primaryHeaderStageEntry?.effect?.backMobilePosterUrl,
          fallbackImage: primaryHeaderStageEntry?.effect?.frontImage || primaryHeaderStageEntry?.image || activeHeaderImageUrl || ''
        }).visualSourceUrl
      )
      : headerFloatingMedia.visualSourceUrl
  );
  const containedHeaderObjectPositionClass = isMobileViewport ? 'object-bottom' : 'object-top';
  const containedHeaderImageClass = `h-full w-auto max-w-full object-contain ${containedHeaderObjectPositionClass} mx-auto`;
  const containedHeaderEffectImageClass = `w-full h-full object-contain ${containedHeaderObjectPositionClass}`;
  const headerDefaultAlignY = isMobileViewport ? 'bottom' : 'top';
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
    && headerFloatingMedia.hasRenderableMedia;
  const shouldRenderHeaderDepthEffect = !shouldRenderHeaderFloatingEffect
    && headerDepthEffect?.enabled === true
    && Boolean(headerDepthFrontMedia.hasRenderableMedia || headerDepthBackMedia.hasRenderableMedia || activeHeaderImageUrl);
  const hasFloatingHeaderVisual = headerEffectEntries.some((entry) => entry.type === 'floating')
    || shouldRenderHeaderFloatingEffect;
  const hasHeaderVisual = hasHeaderEffects || shouldRenderHeaderFloatingEffect || shouldRenderHeaderDepthEffect || Boolean(activeHeaderImageUrl);
  const shouldUseIntrinsicHeaderAspect = shouldUseFullWidthHeaderImage
    && Number.isFinite(headerVisualAspectRatio)
    && headerVisualAspectRatio > 0;
  const shouldUseContainedEffectFrame = !shouldUseIntrinsicHeaderAspect
    && Number.isFinite(headerVisualAspectRatio)
    && headerVisualAspectRatio > 0
    && (
      hasHeaderEffects
      || shouldRenderHeaderFloatingEffect
      || shouldRenderHeaderDepthEffect
    );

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
    <div className="min-h-screen overflow-x-hidden">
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
        activateLogoEffectWhenOpaque
      />

      <main className="max-w-[1800px] mx-auto overflow-x-hidden px-4 sm:px-6 lg:px-8 pt-6 pb-12">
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
              className={`w-full bg-transparent relative ${hasFloatingHeaderVisual ? 'overflow-visible' : 'overflow-hidden'}`}
              style={shouldUseIntrinsicHeaderAspect
                ? { aspectRatio: String(headerVisualAspectRatio), maxHeight: `${Math.max(HEADER_HEIGHT_MIN, Math.min(HEADER_HEIGHT_MAX, activeHeaderImageHeight))}px` }
                : { height: `${Math.max(HEADER_HEIGHT_MIN, Math.min(HEADER_HEIGHT_MAX, activeHeaderImageHeight))}px` }}
            >
              <div className="relative h-full w-full max-w-full flex justify-center items-start">
                <div
                  className={shouldUseContainedEffectFrame
                    ? `relative w-full max-w-full flex items-start justify-center isolate ${hasFloatingHeaderVisual ? 'overflow-visible' : 'overflow-hidden'}`
                    : `absolute inset-0 isolate flex items-start justify-center ${hasFloatingHeaderVisual ? 'overflow-visible' : 'overflow-hidden'}`}
                  style={shouldUseContainedEffectFrame ? { aspectRatio: String(headerVisualAspectRatio), maxHeight: '100%' } : undefined}
                >
                  <div
                    className={shouldUseContainedEffectFrame
                      ? `relative h-full max-w-full isolate ${hasFloatingHeaderVisual ? 'overflow-visible' : 'overflow-hidden'}`
                      : `relative h-full w-full isolate ${hasFloatingHeaderVisual ? 'overflow-visible' : 'overflow-hidden'}`}
                    style={shouldUseContainedEffectFrame ? { aspectRatio: String(headerVisualAspectRatio) } : undefined}
                  >
                    {hasHeaderEffects ? (
                      <>
                        {headerEffectEntries.map((effectEntry, index) => {
                          const effectEntryImageFitClass = effectEntry?.entry?.headerImageFit === 'cover'
                            ? 'w-full h-full object-cover'
                            : containedHeaderEffectImageClass;
                          if (effectEntry.type === 'floating') {
                            const floatingMedia = buildEffectMedia({
                              mediaType: effectEntry.effect?.mediaType,
                              image: effectEntry.effect?.image,
                              mobileImage: effectEntry.effect?.mobileImage,
                              videoUrl: effectEntry.effect?.videoUrl,
                              mobileVideoUrl: effectEntry.effect?.mobileVideoUrl,
                              posterUrl: effectEntry.effect?.posterUrl,
                              mobilePosterUrl: effectEntry.effect?.mobilePosterUrl,
                              fallbackImage: effectEntry.image
                            });
                            return (
                              <div key={effectEntry.key} className="absolute inset-0 flex items-start justify-center pointer-events-none" style={{ zIndex: effectEntry.effect?.zIndex ?? (index + 1) }}>
                                <div
                                  className="relative h-full max-w-full pointer-events-auto overflow-visible isolate"
                                  style={headerVisualAspectRatio ? { aspectRatio: String(headerVisualAspectRatio) } : { width: '100%' }}
                                >
                                  <ShowcaseFloatingImageEffect
                                    mediaType={floatingMedia.mediaType}
                                    image={floatingMedia.image}
                                    mobileImage={floatingMedia.mobileImage}
                                    videoUrl={floatingMedia.videoUrl}
                                    mobileVideoUrl={floatingMedia.mobileVideoUrl}
                                    posterUrl={floatingMedia.posterUrl}
                                    mobilePosterUrl={floatingMedia.mobilePosterUrl}
                                    useMobileMedia={isMobileViewport}
                                    alt={effectEntry.entry?.headerImageAlt || effectEntry.entry?.alt || activeHeaderImageAlt}
                                    imageClassName={shouldUseIntrinsicHeaderAspect ? containedHeaderEffectImageClass : effectEntryImageFitClass}
                                    lockScaleEnabled={effectEntry.effect?.lockScaleEnabled === true}
                                    alignX={effectEntry.effect?.alignX}
                                    alignY={effectEntry.effect?.alignY ?? headerDefaultAlignY}
                                    offsetXPx={effectEntry.effect?.offsetXPx}
                                    offsetYPx={effectEntry.effect?.offsetYPx}
                                    durationMs={effectEntry.effect?.durationMs}
                                    displayDelayMs={effectEntry.effect?.displayDelayMs}
                                    translateXPx={effectEntry.effect?.translateXPx}
                                    translateYPx={effectEntry.effect?.translateYPx}
                                    rotationDeg={effectEntry.effect?.rotationDeg}
                                    scalePercent={effectEntry.effect?.scalePercent}
                                    blurPx={effectEntry.effect?.blurPx}
                                    complexMovementEnabled={effectEntry.effect?.complexMovementEnabled === true}
                                  />
                                </div>
                              </div>
                            );
                          }
                          const frontMedia = buildEffectMedia({
                            mediaType: effectEntry.effect?.frontMediaType,
                            image: effectEntry.effect?.frontImage,
                            mobileImage: effectEntry.effect?.frontMobileImage,
                            videoUrl: effectEntry.effect?.frontVideoUrl,
                            mobileVideoUrl: effectEntry.effect?.frontMobileVideoUrl,
                            posterUrl: effectEntry.effect?.frontPosterUrl,
                            mobilePosterUrl: effectEntry.effect?.frontMobilePosterUrl,
                            fallbackImage: effectEntry.image
                          });
                          const backMedia = buildEffectMedia({
                            mediaType: effectEntry.effect?.backMediaType,
                            image: effectEntry.effect?.backImage,
                            mobileImage: effectEntry.effect?.backMobileImage,
                            videoUrl: effectEntry.effect?.backVideoUrl,
                            mobileVideoUrl: effectEntry.effect?.backMobileVideoUrl,
                            posterUrl: effectEntry.effect?.backPosterUrl,
                            mobilePosterUrl: effectEntry.effect?.backMobilePosterUrl,
                            fallbackImage: effectEntry.effect?.frontImage || effectEntry.image
                          });
                          return (
                              <div key={effectEntry.key} className="absolute inset-0" style={{ zIndex: effectEntry.effect?.zIndex ?? (index + 1) }}>
                                <ShowcaseDepthImageEffect
                                frontMediaType={frontMedia.mediaType}
                                frontImage={frontMedia.image}
                                frontMobileImage={frontMedia.mobileImage}
                                frontVideoUrl={frontMedia.videoUrl}
                                frontMobileVideoUrl={frontMedia.mobileVideoUrl}
                                frontPosterUrl={frontMedia.posterUrl}
                                frontMobilePosterUrl={frontMedia.mobilePosterUrl}
                                backMediaType={backMedia.mediaType}
                                backImage={backMedia.image}
                                backMobileImage={backMedia.mobileImage}
                                backVideoUrl={backMedia.videoUrl}
                                backMobileVideoUrl={backMedia.mobileVideoUrl}
                                backPosterUrl={backMedia.posterUrl}
                                backMobilePosterUrl={backMedia.mobilePosterUrl}
                                fallbackImage={resolveImageUrl(effectEntry.image)}
                                useMobileMedia={isMobileViewport}
                                alt={effectEntry.entry?.headerImageAlt || effectEntry.entry?.alt || activeHeaderImageAlt}
                                imageClassName={shouldUseIntrinsicHeaderAspect ? containedHeaderEffectImageClass : (effectEntry.effect?.fillScreenWidth === true ? containedHeaderImageClass : effectEntryImageFitClass)}
                                lockScaleEnabled={effectEntry.effect?.lockScaleEnabled !== false}
                                alignX={effectEntry.effect?.alignX}
                                alignY={effectEntry.effect?.alignY ?? headerDefaultAlignY}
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
                      <div className="absolute inset-0 flex items-start justify-center pointer-events-none">
                        <div
                          className="relative h-full max-w-full pointer-events-auto overflow-visible isolate"
                          style={headerVisualAspectRatio ? { aspectRatio: String(headerVisualAspectRatio) } : { width: '100%' }}
                        >
                          <ShowcaseFloatingImageEffect
                            key={`showcase-header-floating-${showcase?.id || 'showcase'}-${headerSourceRoundItem?.id || 'default'}`}
                            mediaType={headerFloatingMedia.mediaType}
                            image={headerFloatingMedia.image}
                            mobileImage={headerFloatingMedia.mobileImage}
                            videoUrl={headerFloatingMedia.videoUrl}
                            mobileVideoUrl={headerFloatingMedia.mobileVideoUrl}
                            posterUrl={headerFloatingMedia.posterUrl}
                            mobilePosterUrl={headerFloatingMedia.mobilePosterUrl}
                            useMobileMedia={isMobileViewport}
                            alt={activeHeaderImageAlt}
                            imageClassName={containedHeaderEffectImageClass}
                            lockScaleEnabled={headerFloatingEffect?.lockScaleEnabled === true}
                            alignX={headerFloatingEffect?.alignX}
                            alignY={headerFloatingEffect?.alignY ?? headerDefaultAlignY}
                            offsetXPx={headerFloatingEffect?.offsetXPx}
                            offsetYPx={headerFloatingEffect?.offsetYPx}
                            durationMs={headerFloatingEffect?.durationMs}
                            displayDelayMs={headerFloatingEffect?.displayDelayMs}
                            translateXPx={headerFloatingEffect?.translateXPx}
                            translateYPx={headerFloatingEffect?.translateYPx}
                            rotationDeg={headerFloatingEffect?.rotationDeg}
                            scalePercent={headerFloatingEffect?.scalePercent}
                            blurPx={headerFloatingEffect?.blurPx}
                            complexMovementEnabled={headerFloatingEffect?.complexMovementEnabled === true}
                          />
                        </div>
                      </div>
                    ) : shouldRenderHeaderDepthEffect ? (
                      <ShowcaseDepthImageEffect
                        key={`showcase-header-depth-${showcase?.id || 'showcase'}-${headerSourceRoundItem?.id || 'default'}`}
                        frontMediaType={headerDepthFrontMedia.mediaType}
                        frontImage={headerDepthFrontMedia.image}
                        frontMobileImage={headerDepthFrontMedia.mobileImage}
                        frontVideoUrl={headerDepthFrontMedia.videoUrl}
                        frontMobileVideoUrl={headerDepthFrontMedia.mobileVideoUrl}
                        frontPosterUrl={headerDepthFrontMedia.posterUrl}
                        frontMobilePosterUrl={headerDepthFrontMedia.mobilePosterUrl}
                        backMediaType={headerDepthBackMedia.mediaType}
                        backImage={headerDepthBackMedia.image}
                        backMobileImage={headerDepthBackMedia.mobileImage}
                        backVideoUrl={headerDepthBackMedia.videoUrl}
                        backMobileVideoUrl={headerDepthBackMedia.mobileVideoUrl}
                        backPosterUrl={headerDepthBackMedia.posterUrl}
                        backMobilePosterUrl={headerDepthBackMedia.mobilePosterUrl}
                        fallbackImage={resolveImageUrl(activeHeaderImageUrl)}
                        useMobileMedia={isMobileViewport}
                        alt={activeHeaderImageAlt}
                        imageClassName={containedHeaderEffectImageClass}
                        lockScaleEnabled={headerDepthEffect?.lockScaleEnabled !== false}
                        alignX={headerDepthEffect?.alignX}
                        alignY={headerDepthEffect?.alignY ?? headerDefaultAlignY}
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
                        className={shouldUseIntrinsicHeaderAspect ? containedHeaderEffectImageClass : activeHeaderImageFitClass}
                        loading="lazy"
                        draggable={false}
                        onDragStart={(e) => e.preventDefault()}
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
