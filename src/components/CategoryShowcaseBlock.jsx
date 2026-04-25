import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ProductCard from '@/components/ProductCard';

const clamp = (value, min, max, fallback) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(min, Math.min(max, number));
};

const BRAND_LOGO_MIN = 28;
const BRAND_LOGO_MAX = 260;
const BRAND_LOGO_FALLBACK = 56;
const BRAND_GAP_MIN = 0;
const BRAND_GAP_MAX = 80;
const BRAND_GAP_FALLBACK = 12;
const BANNER_HEIGHT_MIN = 120;
const BANNER_HEIGHT_MAX = 700;
const BANNER_HEIGHT_FALLBACK = 320;

const normalizeTitleStyle = (value) => {
  const source = value || {};
  const weight = Math.round(clamp(source.fontWeight, 400, 900, 700) / 100) * 100;
  return {
    fontFamily: String(source.fontFamily || '"DM Sans", sans-serif'),
    fontSize: clamp(source.fontSize, 16, 72, 36),
    color: String(source.color || '#6b21a8'),
    fontWeight: weight,
    italic: Boolean(source.italic),
    letterSpacing: clamp(source.letterSpacing, -1, 8, 0),
    uppercase: source.uppercase !== false,
    align: ['left', 'center', 'right'].includes(source.align) ? source.align : 'center',
    spacingAboveTitle: clamp(source.spacingAboveTitle, 0, 80, 0),
    spacingToBanner: clamp(source.spacingToBanner, 0, 80, 8),
    spacingToCards: clamp(source.spacingToCards, 0, 80, 16)
  };
};

const CategoryShowcaseBlock = ({ showcase, onAddToCart, onOpenShowcase }) => {
  const navigate = useNavigate();
  const railRef = useRef(null);
  const brandMarqueeViewportRef = useRef(null);
  const brandNaturalTrackRef = useRef(null);
  const brandMeasureTrackRef = useRef(null);
  const isDraggingRef = useRef(false);
  const hasDraggedRef = useRef(false);
  const suppressClickRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartScrollLeftRef = useRef(0);
  const brandResizeRafRef = useRef(null);
  const brandResizePauseTimeoutRef = useRef(null);
  const railMetaRafRef = useRef(null);
  const [carouselMeta, setCarouselMeta] = useState({ currentPage: 0, totalPages: 1 });
  const [brandDurationScale, setBrandDurationScale] = useState(1);
  const [brandTrackRepeatCount, setBrandTrackRepeatCount] = useState(1);
  const [isBrandMarqueePaused, setIsBrandMarqueePaused] = useState(false);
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

  const scrollRail = (direction) => {
    if (!railRef.current) return;
    const pageWidth = railRef.current.clientWidth;
    railRef.current.scrollBy({
      left: direction === 'left' ? -pageWidth : pageWidth,
      behavior: 'smooth'
    });
  };

  const goToPage = (pageIndex) => {
    if (!railRef.current) return;
    const pageWidth = railRef.current.clientWidth;
    railRef.current.scrollTo({
      left: pageIndex * pageWidth,
      behavior: 'smooth'
    });
  };

  const updateCarouselMeta = () => {
    if (!railRef.current) return;
    const viewportWidth = railRef.current.clientWidth;
    const totalPages = Math.max(1, Math.ceil(railRef.current.scrollWidth / Math.max(1, viewportWidth)));
    const currentPage = Math.min(totalPages - 1, Math.max(0, Math.round(railRef.current.scrollLeft / Math.max(1, viewportWidth))));
    setCarouselMeta({ currentPage, totalPages });
  };

  const brandCarousel = showcase?.brandCarousel || { enabled: false, scrollDuration: 24, logoHeight: 56, slides: [] };
  const brandSlides = Array.isArray(brandCarousel.slides) ? brandCarousel.slides.filter((slide) => slide?.image) : [];
  const displayedProducts = Array.isArray(showcase?.products) ? showcase.products : [];
  const isBrandCarouselMode = brandCarousel.enabled && brandSlides.length > 0;
  const bannerHeight = Math.round(clamp(showcase?.bannerHeight, BANNER_HEIGHT_MIN, BANNER_HEIGHT_MAX, BANNER_HEIGHT_FALLBACK));
  const logoHeight = Math.round(clamp(brandCarousel.logoHeight, BRAND_LOGO_MIN, BRAND_LOGO_MAX, BRAND_LOGO_FALLBACK));
  const logoGap = Math.round(clamp(brandCarousel.logoGap, BRAND_GAP_MIN, BRAND_GAP_MAX, BRAND_GAP_FALLBACK));
  const logoMaxWidth = Math.round(Math.max(90, Math.min(560, logoHeight * 2.2)));

  useEffect(() => {
    if (!isBrandCarouselMode) {
      setBrandDurationScale(1);
      return undefined;
    }

    const updateDurationScale = () => {
      const viewportWidth = brandMarqueeViewportRef.current?.clientWidth || 0;
      const naturalTrackWidth = brandNaturalTrackRef.current?.scrollWidth || 0;
      const trackWidth = brandMeasureTrackRef.current?.scrollWidth || 0;

      let nextRepeatCount = 1;
      if (viewportWidth > 0 && naturalTrackWidth > 0) {
        const minTrackWidth = viewportWidth * 1.1;
        nextRepeatCount = Math.max(1, Math.ceil(minTrackWidth / naturalTrackWidth));
      }
      setBrandTrackRepeatCount((prev) => (prev === nextRepeatCount ? prev : nextRepeatCount));

      if (viewportWidth <= 0 || trackWidth <= 0) {
        setBrandDurationScale((prev) => (prev === 1 ? prev : 1));
        return;
      }
      const nextScale = Math.max(1, trackWidth / viewportWidth);
      setBrandDurationScale((prev) => (Math.abs(prev - nextScale) < 0.02 ? prev : nextScale));
    };

    const scheduleDurationUpdate = () => {
      setIsBrandMarqueePaused(true);
      if (brandResizePauseTimeoutRef.current) {
        clearTimeout(brandResizePauseTimeoutRef.current);
      }
      if (brandResizeRafRef.current) {
        cancelAnimationFrame(brandResizeRafRef.current);
      }
      brandResizeRafRef.current = requestAnimationFrame(() => {
        brandResizeRafRef.current = null;
        updateDurationScale();
      });
      brandResizePauseTimeoutRef.current = window.setTimeout(() => {
        setIsBrandMarqueePaused(false);
        brandResizePauseTimeoutRef.current = null;
      }, 180);
    };

    updateDurationScale();
    window.addEventListener('resize', scheduleDurationUpdate);

    return () => {
      window.removeEventListener('resize', scheduleDurationUpdate);
      if (brandResizeRafRef.current) {
        cancelAnimationFrame(brandResizeRafRef.current);
        brandResizeRafRef.current = null;
      }
      if (brandResizePauseTimeoutRef.current) {
        clearTimeout(brandResizePauseTimeoutRef.current);
        brandResizePauseTimeoutRef.current = null;
      }
    };
  }, [isBrandCarouselMode, brandSlides.length, logoHeight, logoMaxWidth]);

  useEffect(() => {
    updateCarouselMeta();
    const rail = railRef.current;
    if (!rail) return undefined;
    const scheduleCarouselMetaUpdate = () => {
      if (railMetaRafRef.current) {
        cancelAnimationFrame(railMetaRafRef.current);
      }
      railMetaRafRef.current = requestAnimationFrame(() => {
        railMetaRafRef.current = null;
        updateCarouselMeta();
      });
    };
    const onScroll = () => scheduleCarouselMetaUpdate();
    const onResize = () => scheduleCarouselMetaUpdate();
    rail.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      rail.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      if (railMetaRafRef.current) {
        cancelAnimationFrame(railMetaRafRef.current);
        railMetaRafRef.current = null;
      }
    };
  }, [displayedProducts, showcase?.productsPerView]);

  const onRailMouseDown = (event) => {
    if (event.button !== 0 || !railRef.current) return;
    if (!railRef.current) return;
    isDraggingRef.current = true;
    hasDraggedRef.current = false;
    dragStartXRef.current = event.pageX;
    dragStartScrollLeftRef.current = railRef.current.scrollLeft;
    railRef.current.classList.add('cursor-grabbing');
  };

  const onRailMouseMove = (event) => {
    if (!isDraggingRef.current || !railRef.current) return;
    const delta = event.pageX - dragStartXRef.current;
    if (Math.abs(delta) > 6) {
      hasDraggedRef.current = true;
      suppressClickRef.current = true;
      event.preventDefault();
    }
    railRef.current.scrollLeft = dragStartScrollLeftRef.current - delta;
  };

  const onRailMouseUpOrLeave = () => {
    if (!railRef.current) return;
    if (hasDraggedRef.current) {
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 120);
    } else {
      suppressClickRef.current = false;
    }
    isDraggingRef.current = false;
    hasDraggedRef.current = false;
    railRef.current.classList.remove('cursor-grabbing');
  };

  const hasProducts = displayedProducts.length > 0;
  const shouldShowBannerOnHome = showcase?.showBannerOnHome !== false;
  const hasConfiguredBannerImage = Boolean(showcase?.bannerImage);
  const hasBannerImage = shouldShowBannerOnHome && Boolean(showcase?.bannerImage);
  const shouldShowProductsOnHome = showcase?.showProductsOnHome !== false;
  const shouldRenderProductsRail = shouldShowProductsOnHome && (hasProducts || !hasBannerImage);
  const productsPerView = Math.min(6, Math.max(1, Number(showcase?.productsPerView) || 4));
  const shouldCenterRail = hasProducts && displayedProducts.length <= productsPerView;
  const titleStyle = normalizeTitleStyle(showcase?.titleStyle);
  const titleText = typeof showcase?.name === 'string' ? showcase.name.trim() : '';
  const bannerCaption = typeof showcase?.bannerAlt === 'string' && showcase.bannerAlt.trim()
    ? showcase.bannerAlt.trim()
    : (typeof showcase?.titleImageAlt === 'string' ? showcase.titleImageAlt.trim() : '');
  const shouldShowTitle = Boolean(titleText) && (!hasConfiguredBannerImage || Boolean(showcase?.showTitleWithBanner));
  const isSideBannerLayout = showcase?.bannerLayout === 'side' && hasBannerImage;
  const titleAlignClassMap = {
    left: 'justify-start text-left',
    center: 'justify-center text-center',
    right: 'justify-end text-right'
  };
  const titleAlignmentClass = titleAlignClassMap[titleStyle.align] || titleAlignClassMap.center;
  const titleNode = shouldShowTitle ? (
    <button
      type="button"
      onClick={() => onOpenShowcase?.(showcase.id)}
      className={`w-full bg-transparent flex px-4 py-1 ${titleAlignmentClass}`}
      style={{
        marginTop: `${titleStyle.spacingAboveTitle}px`,
        marginBottom: isSideBannerLayout ? `${titleStyle.spacingToBanner}px` : 0
      }}
      aria-label="Abrir vitrine"
    >
      <span
        className="leading-tight"
        style={{
          fontFamily: titleStyle.fontFamily,
          fontSize: `${titleStyle.fontSize}px`,
          fontWeight: titleStyle.fontWeight,
          fontStyle: titleStyle.italic ? 'italic' : 'normal',
          letterSpacing: `${titleStyle.letterSpacing}px`,
          color: titleStyle.color,
          textTransform: titleStyle.uppercase ? 'uppercase' : 'none'
        }}
      >
        {titleText}
      </span>
    </button>
  ) : null;

  const openBrandSlide = (slideId) => {
    if (!slideId) return;
    if (typeof onOpenShowcase === 'function') {
      onOpenShowcase(showcase.id, { brandSlideId: String(slideId) });
      return;
    }
    navigate(`/vitrine/${encodeURIComponent(showcase.id)}?brandSlide=${encodeURIComponent(String(slideId))}`);
  };

  const repeatedBrandSlides = Array.from({ length: brandTrackRepeatCount }).flatMap((_, repeatIndex) => (
    brandSlides.map((slide, slideIndex) => ({
      slide,
      repeatIndex,
      slideIndex
    }))
  ));

  const baseScrollDuration = clamp(brandCarousel.scrollDuration, 10, 1200, 40);
  const effectiveScrollDuration = Math.max(10, Math.round(baseScrollDuration * brandDurationScale));
  const brandMarqueeContainerClass = isSideBannerLayout
    ? 'relative mb-3 overflow-hidden rounded-lg border border-gray-200 bg-white/70 dark:bg-gray-900/70 dark:border-gray-800'
    : 'relative mb-3 mt-2 overflow-hidden rounded-lg border border-gray-200 bg-white/70 dark:bg-gray-900/70 dark:border-gray-800';
  const renderBrandTrack = (trackKey, { hidden = false, measure = false, natural = false } = {}) => (
    (() => {
      const sourceSlides = natural
        ? brandSlides.map((slide, slideIndex) => ({ slide, repeatIndex: 0, slideIndex }))
        : repeatedBrandSlides;
      return (
    <div ref={natural ? brandNaturalTrackRef : (measure ? brandMeasureTrackRef : undefined)} className="flex shrink-0 items-center" style={{ columnGap: `${logoGap}px` }} aria-hidden={hidden}>
      {sourceSlides.map(({ slide, repeatIndex, slideIndex }) => (
        <button
          key={`${trackKey}-${slide.id}-${repeatIndex}-${slideIndex}`}
          type="button"
          onClick={() => openBrandSlide(slide.id)}
          className="py-1 hover:bg-white/70 transition-colors"
          title={slide.alt || 'Abrir vitrine filtrada pela marca'}
        >
          <img
            src={resolveImageUrl(slide.image)}
            alt={slide.alt || 'Marca da vitrine'}
            className="object-contain"
            style={{ height: `${logoHeight}px`, width: 'auto', maxWidth: `${logoMaxWidth}px` }}
            loading="lazy"
          />
        </button>
      ))}
    </div>
      );
    })()
  );
  const brandMarqueeAnimationStyle = {
    animationName: 'brand-marquee-loop',
    animationDuration: `${effectiveScrollDuration}s`,
    animationTimingFunction: 'linear',
    animationIterationCount: 'infinite'
  };
  const brandMarqueeNode = isBrandCarouselMode ? (
    <div ref={brandMarqueeViewportRef} className={brandMarqueeContainerClass}>
      <div
        className="inline-flex w-max items-center whitespace-nowrap"
        style={{
          ...brandMarqueeAnimationStyle,
          animationPlayState: isBrandMarqueePaused ? 'paused' : 'running'
        }}
        onMouseEnter={() => setIsBrandMarqueePaused(true)}
        onMouseLeave={() => setIsBrandMarqueePaused(false)}
      >
        {renderBrandTrack('brand-track-a', { measure: true })}
        {renderBrandTrack('brand-track-b', { hidden: true })}
      </div>
      <div className="pointer-events-none absolute left-0 top-0 -z-10 h-0 overflow-hidden opacity-0">
        {renderBrandTrack('brand-track-natural', { hidden: true, natural: true })}
      </div>
    </div>
  ) : null;

  const railTopSpacing = isSideBannerLayout ? 0 : (shouldShowTitle ? titleStyle.spacingToCards : 16);
  const railNode = (
      <div className="relative" style={{ marginTop: `${railTopSpacing}px` }}>
        <button
          type="button"
          onClick={() => scrollRail('left')}
          disabled={!hasProducts}
          className="hidden lg:inline-flex items-center justify-center text-sm font-medium w-8 h-8 md:w-12 md:h-12 rounded-full bg-white/50 backdrop-blur-sm hover:bg-white/80 shadow-lg text-gray-800 transition-all hover:scale-110 absolute left-0 top-1/2 -translate-y-1/2 z-10 disabled:opacity-40 disabled:hover:scale-100"
          aria-label="Rolar produtos para esquerda"
        >
          <ChevronLeft className="w-4 h-4 md:w-6 md:h-6" />
        </button>
        <div
          ref={railRef}
          className={`flex gap-3 sm:gap-4 overflow-x-auto pb-1 cursor-grab select-none [&::-webkit-scrollbar]:hidden ${shouldCenterRail ? 'justify-center' : ''}`}
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          onMouseDown={onRailMouseDown}
          onMouseMove={onRailMouseMove}
          onMouseUp={onRailMouseUpOrLeave}
          onMouseLeave={onRailMouseUpOrLeave}
        >
          {hasProducts ? (
            displayedProducts.map((product, index) => (
              <div
                key={product.id}
                className="min-w-[220px] sm:min-w-0 flex-shrink-0"
                style={{ flexBasis: `calc((100% - ${(productsPerView - 1) * 16}px) / ${productsPerView})` }}
                onClickCapture={(event) => {
                  if (suppressClickRef.current) {
                    event.preventDefault();
                    event.stopPropagation();
                  }
                }}
              >
                <ProductCard
                  product={product}
                  index={index}
                  onClick={() => navigate(`/produto/${product.id}`)}
                  onAddToCart={onAddToCart}
                  viewMode="grid"
                />
              </div>
            ))
          ) : (
            <div className="w-full rounded-xl border border-dashed border-gray-200 bg-gray-50 p-4 text-sm text-gray-500">
              Nenhum produto encontrado nesta vitrine no momento.
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => scrollRail('right')}
          disabled={!hasProducts}
          className="hidden lg:inline-flex items-center justify-center text-sm font-medium w-8 h-8 md:w-12 md:h-12 rounded-full bg-white/50 backdrop-blur-sm hover:bg-white/80 shadow-lg text-gray-800 transition-all hover:scale-110 absolute right-0 top-1/2 -translate-y-1/2 z-10 disabled:opacity-40 disabled:hover:scale-100"
          aria-label="Rolar produtos para direita"
        >
          <ChevronRight className="w-4 h-4 md:w-6 md:h-6" />
        </button>
      </div>
  );

  if (isSideBannerLayout) {
    return (
      <section className="p-0">
        <div className="flex flex-col lg:flex-row gap-4 lg:gap-6 items-start">
          <div className="w-full lg:w-[240px] xl:w-[280px] shrink-0">
            {titleNode}
            <button
              type="button"
              onClick={() => onOpenShowcase?.(showcase.id)}
              className="group w-full overflow-hidden text-left bg-transparent transition-all"
              aria-label="Abrir vitrine"
            >
              <img
                src={resolveImageUrl(showcase.bannerImage)}
                alt={showcase.bannerAlt || 'Banner da vitrine'}
                className="w-full object-contain group-hover:scale-[1.005] transition-transform"
                style={{ height: `${bannerHeight}px`, maxHeight: `${bannerHeight}px` }}
                loading="lazy"
              />
            </button>
            {hasBannerImage && bannerCaption ? (
              <p className="mt-1 text-xs text-gray-500 text-center">{bannerCaption}</p>
            ) : null}
          </div>
          <div className="flex-1 min-w-0">
            {brandMarqueeNode}
            {shouldRenderProductsRail ? railNode : null}
          </div>
        </div>
        {shouldRenderProductsRail && carouselMeta.totalPages > 1 ? (
          <div className="mt-3 flex items-center justify-center gap-2">
            {Array.from({ length: carouselMeta.totalPages }).map((_, index) => (
              <button
                key={`dot-${index}`}
                type="button"
                onClick={() => goToPage(index)}
                className={`h-2.5 w-2.5 rounded-full transition-all ${carouselMeta.currentPage === index ? 'bg-theme-primary scale-110' : 'bg-gray-300 hover:bg-gray-400'}`}
                aria-label={`Ir para página ${index + 1} da vitrine`}
              />
            ))}
          </div>
        ) : null}
      </section>
    );
  }

  return (
    <section className="p-0">
      {titleNode}
      {hasBannerImage ? (
        <button
          type="button"
          onClick={() => onOpenShowcase?.(showcase.id)}
          className="group w-full overflow-hidden text-left bg-transparent transition-all"
          aria-label="Abrir vitrine"
        >
          <img
            src={resolveImageUrl(showcase.bannerImage)}
            alt={showcase.bannerAlt || 'Banner da vitrine'}
            className="w-full object-contain group-hover:scale-[1.005] transition-transform"
            style={{ height: `${bannerHeight}px`, maxHeight: `${bannerHeight}px` }}
            loading="lazy"
          />
        </button>
      ) : null}
      {hasBannerImage && bannerCaption ? (
        <p className="mt-1 text-xs text-gray-500 text-center">{bannerCaption}</p>
      ) : null}

      {brandMarqueeNode}

      {shouldRenderProductsRail ? railNode : null}
      {shouldRenderProductsRail && carouselMeta.totalPages > 1 ? (
        <div className="mt-3 flex items-center justify-center gap-2">
          {Array.from({ length: carouselMeta.totalPages }).map((_, index) => (
            <button
              key={`dot-${index}`}
              type="button"
              onClick={() => goToPage(index)}
              className={`h-2.5 w-2.5 rounded-full transition-all ${carouselMeta.currentPage === index ? 'bg-theme-primary scale-110' : 'bg-gray-300 hover:bg-gray-400'}`}
              aria-label={`Ir para página ${index + 1} da vitrine`}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
};

export default CategoryShowcaseBlock;
