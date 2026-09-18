import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, ShoppingBag, ShoppingCart, Package, Gift, Star, Volume2, VolumeX, X } from 'lucide-react';
import ProductCard from '@/components/ProductCard';
import ArtisanProductCard from '@/components/ArtisanProductCard';
import ShowcaseDepthImageEffect from '@/components/ShowcaseDepthImageEffect';
import { formatCurrency } from '@/lib/utils';
import { useData } from '@/context/DataContext';
import { resolveMediaUrl } from '@/lib/mediaUrl';

const clamp = (value, min, max, fallback) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(min, Math.min(max, number));
};

const shallowEqualMap = (a, b) => {
  const aKeys = Object.keys(a || {});
  const bKeys = Object.keys(b || {});
  if (aKeys.length !== bKeys.length) return false;
  for (const key of aKeys) {
    if (a[key] !== b[key]) return false;
  }
  return true;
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
const BANNER_GAP_MIN = 0;
const BANNER_GAP_MAX = 64;
const BANNER_GAP_FALLBACK = 16;
const BANNER_SIDE_WIDTH_PERCENT_MIN = 60;
const BANNER_SIDE_WIDTH_PERCENT_MAX = 120;
const BANNER_SIDE_WIDTH_PERCENT_FALLBACK = 88;
const ROUND_IMAGE_SIZE_MIN = 56;
const ROUND_IMAGE_SIZE_MAX = 240;
const ROUND_IMAGE_SIZE_FALLBACK = 100;
const ROUND_LABEL_SIZE_MIN = 9;
const ROUND_LABEL_SIZE_MAX = 36;
const ROUND_LABEL_SIZE_FALLBACK = 11;
const ROUND_RECT_WIDTH_MIN = 120;
const ROUND_RECT_WIDTH_MAX = 480;
const ROUND_RECT_WIDTH_FALLBACK = 180;
const ROUND_RECT_HEIGHT_MIN = 140;
const ROUND_RECT_HEIGHT_MAX = 560;
const ROUND_RECT_HEIGHT_FALLBACK = 260;
const ROUND_VIDEO_PREVIEW_START_MIN = 0;
const ROUND_VIDEO_PREVIEW_START_MAX = 120;
const ROUND_VIDEO_PREVIEW_START_FALLBACK = 0;
const ROUND_VIDEO_PREVIEW_DURATION_MIN = 1;
const ROUND_VIDEO_PREVIEW_DURATION_MAX = 15;
const ROUND_VIDEO_PREVIEW_DURATION_FALLBACK = 3;
const ROUND_AUTO_ADVANCE_SECONDS_MIN = 2;
const ROUND_AUTO_ADVANCE_SECONDS_MAX = 30;
const ROUND_AUTO_ADVANCE_SECONDS_FALLBACK = 5;
const ROUND_CARDS_TOP_SPACING_MIN = 0;
const ROUND_CARDS_TOP_SPACING_MAX = 140;
const ROUND_CARDS_TOP_SPACING_FALLBACK = 56;
const ROUND_CARDS_BOTTOM_SPACING_MIN = 0;
const ROUND_CARDS_BOTTOM_SPACING_MAX = 140;
const ROUND_CARDS_BOTTOM_SPACING_FALLBACK = 20;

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
  const { products: allProducts = [], settings } = useData();
  const railRef = useRef(null);
  const railContainerRef = useRef(null);
  const brandMarqueeViewportRef = useRef(null);
  const brandMarqueeTrackRef = useRef(null);
  const brandNaturalTrackRef = useRef(null);
  const brandMeasureTrackRef = useRef(null);
  const brandMarqueeRafRef = useRef(null);
  const brandMarqueeLastFrameRef = useRef(null);
  const brandMarqueeCycleWidthRef = useRef(0);
  const brandNaturalTrackWidthRef = useRef(0);
  const brandMarqueeOffsetRef = useRef(0);
  const brandMarqueePointerIdRef = useRef(null);
  const isDraggingRef = useRef(false);
  const hasDraggedRef = useRef(false);
  const suppressClickRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartScrollLeftRef = useRef(0);
  const brandResizeRafRef = useRef(null);
  const brandResizePauseTimeoutRef = useRef(null);
  const brandMarqueeStartTimeoutRef = useRef(null);
  const railMetaRafRef = useRef(null);
  const roundCardObserverRef = useRef(null);
  const roundVideoRefs = useRef({});
  const roundCardRefs = useRef({});
  const roundPreviewViewportRef = useRef(null);
  const roundPreviewPointerIdRef = useRef(null);
  const roundPreviewDragRef = useRef({
    isDragging: false,
    startX: 0,
    startY: 0,
    deltaX: 0,
    suppressClick: false,
    pointerType: 'mouse',
    lockedAxis: null
  });
  const roundWindowTransitionTimeoutRef = useRef(null);
  const roundPlayerProductsRailRef = useRef(null);
  const roundPlayerProductsDragRef = useRef({
    isDragging: false,
    startX: 0,
    startY: 0,
    startScrollLeft: 0,
    suppressClick: false,
    lockedAxis: null
  });
  const lastBrandSlideActivationRef = useRef({ slideId: '', ts: 0 });
  const brandMarqueeDragRef = useRef({
    isDragging: false,
    startX: 0,
    startY: 0,
    startOffset: 0,
    pointerType: 'mouse',
    lockedAxis: null,
    suppressClick: false,
    hasPointerCapture: false
  });
  const [carouselMeta, setCarouselMeta] = useState({ currentPage: 0, totalPages: 1 });
  const [brandTrackRepeatCount, setBrandTrackRepeatCount] = useState(1);
  const [isBrandMarqueePaused, setIsBrandMarqueePaused] = useState(false);
  const [isBrandMarqueeDragging, setIsBrandMarqueeDragging] = useState(false);
  const [isBrandMarqueeReady, setIsBrandMarqueeReady] = useState(false);
  const [matchedBannerHeightPx, setMatchedBannerHeightPx] = useState(null);
  const [viewportWidth, setViewportWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1440);
  const [activeRoundFullVideoId, setActiveRoundFullVideoId] = useState('');
  const [activeRoundPreviewIndex, setActiveRoundPreviewIndex] = useState(0);
  const [roundPreviewViewportWidth, setRoundPreviewViewportWidth] = useState(0);
  const [isRoundPreviewDragging, setIsRoundPreviewDragging] = useState(false);
  const [roundWindowDragOffsetX, setRoundWindowDragOffsetX] = useState(0);
  const [isRoundWindowTransitioning, setIsRoundWindowTransitioning] = useState(false);
  const [roundWindowTransitionDirection, setRoundWindowTransitionDirection] = useState(1);
  const [isRoundPlayerMuted, setIsRoundPlayerMuted] = useState(true);
  const [visibleRoundVideoIds, setVisibleRoundVideoIds] = useState({});
  const [stableRoundYouTubePreviewEntryId, setStableRoundYouTubePreviewEntryId] = useState('');

  useEffect(() => {
    const handleResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const extractYouTubeVideoId = (value) => {
    const raw = String(value || '').trim();
    if (!raw) return '';
    try {
      const parsed = new URL(raw.includes('://') ? raw : `https://${raw}`);
      const host = parsed.hostname.replace(/^www\./, '');
      if (host === 'youtu.be') {
        const shortId = parsed.pathname.split('/').filter(Boolean)[0];
        return shortId || '';
      }
      if (host.endsWith('youtube.com') || host === 'youtube-nocookie.com') {
        if (parsed.pathname === '/watch') {
          return String(parsed.searchParams.get('v') || '').trim();
        }
        const segments = parsed.pathname.split('/').filter(Boolean);
        const markerIndex = segments.findIndex((segment) => ['embed', 'shorts', 'live'].includes(segment));
        if (markerIndex >= 0 && segments[markerIndex + 1]) {
          return segments[markerIndex + 1];
        }
      }
    } catch (error) {
      // Ignore parse errors and fallback to plain id handling below.
    }
    const plain = raw.replace(/[^a-zA-Z0-9_-]/g, '');
    return plain.length >= 10 ? plain : '';
  };

  const toYouTubeEmbedUrl = ({ videoId, autoplay, muted, startAt, endAt }) => {
    if (!videoId) return '';
    const query = new URLSearchParams({
      rel: '0',
      controls: autoplay ? '0' : '1',
      modestbranding: '1',
      playsinline: '1',
      enablejsapi: '0',
      fs: '0',
      disablekb: '1',
      iv_load_policy: '3',
      cc_load_policy: '0'
    });
    if (autoplay) {
      query.set('autoplay', '1');
      query.set('loop', '1');
      query.set('playlist', videoId);
      query.set('mute', muted ? '1' : '0');
      if (Number.isFinite(startAt) && startAt > 0) query.set('start', String(Math.floor(startAt)));
      if (Number.isFinite(endAt) && endAt > 0) query.set('end', String(Math.floor(endAt)));
    } else {
      query.set('autoplay', '0');
      query.set('mute', '1');
      query.set('loop', '0');
      query.set('start', '0');
    }
    return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?${query.toString()}`;
  };

  const toYouTubeThumbnailUrl = (videoId) => {
    if (!videoId) return '';
    return `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;
  };

  const setRoundVideoRef = (id, node) => {
    if (!id) return;
    if (node) roundVideoRefs.current[id] = node;
    else delete roundVideoRefs.current[id];
  };

  const setRoundCardRef = (id, node) => {
    if (!id) return;
    if (node) roundCardRefs.current[id] = node;
    else delete roundCardRefs.current[id];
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
    const viewportWidth = railRef.current.clientWidth;
    const maxScrollable = Math.max(0, railRef.current.scrollWidth - viewportWidth);
    const totalPages = Math.max(1, Math.ceil(railRef.current.scrollWidth / Math.max(1, viewportWidth)));
    const boundedIndex = Math.min(totalPages - 1, Math.max(0, pageIndex));
    const targetLeft = totalPages <= 1
      ? 0
      : Math.round((boundedIndex / (totalPages - 1)) * maxScrollable);
    railRef.current.scrollTo({
      left: targetLeft,
      behavior: 'smooth'
    });
  };

  const updateCarouselMeta = () => {
    if (!railRef.current) return;
    const viewportWidth = railRef.current.clientWidth;
    const totalPages = Math.max(1, Math.ceil(railRef.current.scrollWidth / Math.max(1, viewportWidth)));
    const maxScrollable = Math.max(0, railRef.current.scrollWidth - viewportWidth);
    const scrollProgress = maxScrollable > 0 ? railRef.current.scrollLeft / maxScrollable : 0;
    const currentPage = totalPages <= 1
      ? 0
      : Math.min(totalPages - 1, Math.max(0, Math.round(scrollProgress * (totalPages - 1))));
    setCarouselMeta({ currentPage, totalPages });
  };

  const brandCarousel = showcase?.brandCarousel || { enabled: false, scrollDuration: 24, logoHeight: 56, slides: [] };
  const brandSlides = Array.isArray(brandCarousel.slides) ? brandCarousel.slides.filter((slide) => slide?.image) : [];
  const roundImageLinks = showcase?.roundImageLinks || {
    enabled: false,
    imageSize: ROUND_IMAGE_SIZE_FALLBACK,
    labelSize: ROUND_LABEL_SIZE_FALLBACK,
    displayShape: 'circle',
    fitImageToCircle: true,
    rectangleWidth: ROUND_RECT_WIDTH_FALLBACK,
    rectangleHeight: ROUND_RECT_HEIGHT_FALLBACK,
    cardsTopSpacing: ROUND_CARDS_TOP_SPACING_FALLBACK,
    cardsBottomSpacing: ROUND_CARDS_BOTTOM_SPACING_FALLBACK,
    showLabel: true,
    labelColor: '#6a4d45',
    labelItalic: false,
    labelWeight: 600,
    labelUppercase: true,
    labelInsideImage: false,
    arrowButtonsEnabled: true,
    roundedCorners: true,
    transitionEnabled: true,
    lockDesktopCardReorder: false,
    productPreviewEnabled: true,
    previewOnScrollEnabled: true,
    previewMuted: true,
    previewStartSeconds: ROUND_VIDEO_PREVIEW_START_FALLBACK,
    previewDurationSeconds: ROUND_VIDEO_PREVIEW_DURATION_FALLBACK,
    autoAdvanceSeconds: ROUND_AUTO_ADVANCE_SECONDS_FALLBACK,
    items: []
  };
  const isRectangleCardLayout = roundImageLinks?.displayShape === 'rectangle';
  const roundItems = useMemo(() => {
    if (!roundImageLinks.enabled) return [];
    const sourceItems = Array.isArray(roundImageLinks.items) ? roundImageLinks.items : [];
    return sourceItems.filter((entry) => (
      isRectangleCardLayout ? (entry?.image || entry?.video || entry?.youtubeUrl) : entry?.image
    ));
  }, [roundImageLinks.enabled, roundImageLinks.items, isRectangleCardLayout]);
  useEffect(() => {
    const node = roundPreviewViewportRef.current;
    if (!isRectangleCardLayout || !node || typeof ResizeObserver === 'undefined') return undefined;
    const updateWidth = () => {
      const nextWidth = Math.max(0, Math.round(node.clientWidth || 0));
      setRoundPreviewViewportWidth((prev) => (prev === nextWidth ? prev : nextWidth));
    };
    updateWidth();
    const observer = new ResizeObserver(() => updateWidth());
    observer.observe(node);
    return () => observer.disconnect();
  }, [isRectangleCardLayout, roundItems.length]);
  const displayedProducts = Array.isArray(showcase?.products) ? showcase.products : [];
  const centeredRoundEntryId = String(roundItems[activeRoundPreviewIndex]?.id || '');
  const isBrandCarouselMode = brandCarousel.enabled && brandSlides.length > 0;
  const isBrandMarqueeMode = isBrandCarouselMode;
  const bannerHeight = Math.round(clamp(showcase?.bannerHeight, BANNER_HEIGHT_MIN, BANNER_HEIGHT_MAX, BANNER_HEIGHT_FALLBACK));
  const bannerGapToCards = Math.round(clamp(showcase?.bannerGapToCards, BANNER_GAP_MIN, BANNER_GAP_MAX, BANNER_GAP_FALLBACK));
  const logoHeight = Math.round(clamp(brandCarousel.logoHeight, BRAND_LOGO_MIN, BRAND_LOGO_MAX, BRAND_LOGO_FALLBACK));
  const logoGap = Math.round(clamp(brandCarousel.logoGap, BRAND_GAP_MIN, BRAND_GAP_MAX, BRAND_GAP_FALLBACK));
  const logoMaxWidth = Math.round(Math.max(90, Math.min(560, logoHeight * 2.2)));
  const syncBrandTrackRepeatCount = () => {
    const viewportWidth = brandMarqueeViewportRef.current?.clientWidth || 0;
    const naturalTrackWidth = brandNaturalTrackRef.current?.scrollWidth || 0;

    let nextRepeatCount = 1;
    if (viewportWidth > 0 && naturalTrackWidth > 0) {
      const minTrackWidth = viewportWidth * 1.1;
      nextRepeatCount = Math.max(1, Math.ceil(minTrackWidth / naturalTrackWidth));
    }
    setBrandTrackRepeatCount((prev) => (prev === nextRepeatCount ? prev : nextRepeatCount));
  };
  const syncBrandTrackMetrics = () => {
    const cycleWidth = brandMeasureTrackRef.current?.scrollWidth || 0;
    const naturalTrackWidth = brandNaturalTrackRef.current?.scrollWidth || 0;
    brandMarqueeCycleWidthRef.current = cycleWidth;
    brandNaturalTrackWidthRef.current = naturalTrackWidth;
    applyBrandMarqueeOffset(brandMarqueeOffsetRef.current, cycleWidth);
  };

  useEffect(() => {
    if (!isBrandMarqueeMode) {
      setBrandTrackRepeatCount(1);
      brandMarqueeCycleWidthRef.current = 0;
      brandNaturalTrackWidthRef.current = 0;
      applyBrandMarqueeOffset(0, 0);
      setIsBrandMarqueeReady(false);
      return undefined;
    }

    const scheduleDurationUpdate = () => {
      setIsBrandMarqueePaused(true);
      if (brandResizePauseTimeoutRef.current) {
        clearTimeout(brandResizePauseTimeoutRef.current);
      }
      if (brandMarqueeStartTimeoutRef.current) {
        clearTimeout(brandMarqueeStartTimeoutRef.current);
        brandMarqueeStartTimeoutRef.current = null;
      }
      setIsBrandMarqueeReady(false);
      if (brandResizeRafRef.current) {
        cancelAnimationFrame(brandResizeRafRef.current);
      }
      brandResizeRafRef.current = requestAnimationFrame(() => {
        brandResizeRafRef.current = null;
        syncBrandTrackRepeatCount();
        syncBrandTrackMetrics();
      });
      brandResizePauseTimeoutRef.current = window.setTimeout(() => {
        setIsBrandMarqueePaused(false);
        setIsBrandMarqueeReady(true);
        brandResizePauseTimeoutRef.current = null;
      }, 180);
    };

    syncBrandTrackRepeatCount();
    syncBrandTrackMetrics();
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
      if (brandMarqueeStartTimeoutRef.current) {
        clearTimeout(brandMarqueeStartTimeoutRef.current);
        brandMarqueeStartTimeoutRef.current = null;
      }
    };
  }, [isBrandMarqueeMode, brandSlides.length, logoHeight, logoMaxWidth]);

  useEffect(() => {
    syncBrandTrackMetrics();
  }, [brandTrackRepeatCount, brandSlides.length, logoGap, logoHeight, logoMaxWidth]);

  useEffect(() => {
    setIsBrandMarqueeReady(false);
    if (!isBrandMarqueeMode) return undefined;

    let rafId = null;
    const scheduleRefresh = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = null;
        syncBrandTrackRepeatCount();
        syncBrandTrackMetrics();
        const hasStableMetrics = brandMarqueeCycleWidthRef.current > 0 && brandNaturalTrackWidthRef.current > 0;
        if (!hasStableMetrics) return;
        if (brandMarqueeStartTimeoutRef.current) {
          clearTimeout(brandMarqueeStartTimeoutRef.current);
        }
        brandMarqueeStartTimeoutRef.current = window.setTimeout(() => {
          setIsBrandMarqueeReady(true);
          brandMarqueeStartTimeoutRef.current = null;
        }, 180);
      });
    };

    const imageNodes = [
      ...Array.from(brandMarqueeTrackRef.current?.querySelectorAll('img') || []),
      ...Array.from(brandNaturalTrackRef.current?.querySelectorAll('img') || [])
    ];

    scheduleRefresh();

    imageNodes.forEach((img) => {
      if (img.complete) return;
      img.addEventListener('load', scheduleRefresh);
      img.addEventListener('error', scheduleRefresh);
    });

    return () => {
      imageNodes.forEach((img) => {
        img.removeEventListener('load', scheduleRefresh);
        img.removeEventListener('error', scheduleRefresh);
      });
      if (rafId) cancelAnimationFrame(rafId);
      if (brandMarqueeStartTimeoutRef.current) {
        clearTimeout(brandMarqueeStartTimeoutRef.current);
        brandMarqueeStartTimeoutRef.current = null;
      }
    };
  }, [isBrandMarqueeMode, brandSlides.length, brandTrackRepeatCount, logoGap, logoHeight, logoMaxWidth]);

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
  const hasBannerImage = shouldShowBannerOnHome && Boolean(showcase?.bannerImage);
  const shouldShowProductsOnHome = showcase?.showProductsOnHome !== false;
  const shouldHideProductsRailForRoundVideos = isRectangleCardLayout && roundItems.length > 0;
  const shouldRenderProductsRail = !shouldHideProductsRailForRoundVideos && shouldShowProductsOnHome && (hasProducts || !hasBannerImage);
  const configuredProductsPerView = Math.min(6, Math.max(1, Number(showcase?.productsPerView) || 4));
  const titleStyle = normalizeTitleStyle(showcase?.titleStyle);
  const titleText = typeof showcase?.name === 'string' ? showcase.name.trim() : '';
  const subtitleText = typeof showcase?.subtitle === 'string' ? showcase.subtitle.trim() : '';
  const bannerCaption = typeof showcase?.bannerAlt === 'string' && showcase.bannerAlt.trim()
    ? showcase.bannerAlt.trim()
    : (typeof showcase?.titleImageAlt === 'string' ? showcase.titleImageAlt.trim() : '');
  const hasRoundItemsOnHome = roundItems.length > 0;
  const hasVisibleShowcaseContent = hasBannerImage || hasRoundItemsOnHome || isBrandCarouselMode || shouldRenderProductsRail;
  const shouldShowTitle = Boolean(titleText)
    && hasVisibleShowcaseContent
    && Boolean(showcase?.showTitleWithBanner);
  const shouldShowSubtitle = Boolean(subtitleText) && hasVisibleShowcaseContent;
  const isSideBannerLayout = showcase?.bannerLayout === 'side' && hasBannerImage;
  const shouldUseUnifiedCarouselLayout = Boolean(showcase?.matchBannerHeightToCards) && isSideBannerLayout;
  const isDesktop = viewportWidth >= 1024;
  const shouldSyncBannerHeightToCards = Boolean(showcase?.matchBannerHeightToCards) && isSideBannerLayout && hasProducts;
  const shouldMatchBannerHeightToCards = !shouldUseUnifiedCarouselLayout
    && Boolean(showcase?.matchBannerHeightToCards)
    && isSideBannerLayout
    && isDesktop;
  const shouldFillBannerFrame = Boolean(showcase?.matchBannerHeightToCards) && isSideBannerLayout;
  const bannerSideWidthPercent = Math.round(clamp(
    showcase?.bannerSideWidthPercent,
    BANNER_SIDE_WIDTH_PERCENT_MIN,
    BANNER_SIDE_WIDTH_PERCENT_MAX,
    BANNER_SIDE_WIDTH_PERCENT_FALLBACK
  ));
  const bannerSideWidthFactor = bannerSideWidthPercent / 100;
  const productCardGapPx = 16;
  const productsPerView = isSideBannerLayout ? configuredProductsPerView : 5;
  const responsiveSlidesPerView = (() => {
    if (!shouldUseUnifiedCarouselLayout) {
      if (!isSideBannerLayout) {
        if (viewportWidth >= 1024) return 5;
        if (viewportWidth >= 768) return 3;
        if (viewportWidth >= 560) return 2;
        return 1.2;
      }
      return configuredProductsPerView;
    }
    if (viewportWidth >= 1220) return Math.min(5, productsPerView);
    if (viewportWidth >= 1024) return Math.min(4, productsPerView);
    if (viewportWidth >= 768) return Math.min(3, productsPerView);
    if (viewportWidth >= 560) return Math.min(2, productsPerView);
    return 1.5;
  })();
  const carouselSlidesPerView = Math.max(1, responsiveSlidesPerView);
  const matchedBannerColumnWidth = `calc((100% - ${bannerGapToCards}px - ${(productsPerView - 1) * productCardGapPx}px) / ${productsPerView + 1})`;
  const matchedBannerColumnWidthReduced = `calc((100% - ${bannerGapToCards}px - ${(productsPerView - 1) * productCardGapPx}px) / ${productsPerView + 1} * ${bannerSideWidthFactor})`;
  const unifiedRailSlides = shouldUseUnifiedCarouselLayout
    ? [
        ...(hasBannerImage ? [{ type: 'banner' }] : []),
        ...displayedProducts.map((product) => ({ type: 'product', product }))
      ]
    : [];
  const railItemsCount = shouldUseUnifiedCarouselLayout ? unifiedRailSlides.length : displayedProducts.length;
  const shouldCenterRail = isSideBannerLayout && railItemsCount > 0 && railItemsCount <= Math.floor(carouselSlidesPerView);
  const canScrollRail = railItemsCount > Math.ceil(carouselSlidesPerView);
  const shouldRenderRail = shouldUseUnifiedCarouselLayout
    ? unifiedRailSlides.length > 0
    : shouldRenderProductsRail;
  const hasContentAfterTopBanner = hasRoundItemsOnHome || isBrandCarouselMode || shouldRenderProductsRail;
  const titleAlignClassMap = {
    left: 'justify-start text-left',
    center: 'justify-center text-center',
    right: 'justify-end text-right'
  };
  const titleAlignmentClass = titleAlignClassMap[titleStyle.align] || titleAlignClassMap.center;
  const titleNode = shouldShowTitle ? (
    <div
      className={`w-full px-2 sm:px-3 lg:px-4 py-1 ${titleAlignmentClass}`}
      style={{
        marginTop: `${titleStyle.spacingAboveTitle}px`,
        marginBottom: isSideBannerLayout ? `${titleStyle.spacingToBanner}px` : 0
      }}
    >
      <button
        type="button"
        onClick={() => onOpenShowcase?.(showcase.id)}
        className="bg-transparent"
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
      {shouldShowSubtitle ? (
        <p className="mt-2 text-sm font-medium text-gray-500 dark:text-gray-400">
          {subtitleText}
        </p>
      ) : null}
    </div>
  ) : null;

  const openBrandSlide = (slideId) => {
    if (!slideId) return;
    const selectedSlide = brandSlides.find((slide) => String(slide?.id) === String(slideId)) || null;
    const explicitSlideProducts = Array.isArray(selectedSlide?.productIds)
      ? selectedSlide.productIds
        .map((productId) => allProductsById.get(String(productId)))
        .filter(Boolean)
      : [];
    const linkedRoundItemId = String(selectedSlide?.linkedRoundItemId || '').trim();
    const linkedRoundItem = linkedRoundItemId
      ? roundItems.find((entry) => String(entry?.id) === linkedRoundItemId) || null
      : null;
    const linkedRoundProducts = Array.isArray(linkedRoundItem?.productIds)
      ? linkedRoundItem.productIds
        .map((productId) => allProductsById.get(String(productId)))
        .filter(Boolean)
      : [];
    const uniqueSelectedProducts = Array.from(
      new Map(
        [...explicitSlideProducts, ...linkedRoundProducts]
          .filter((product) => product?.id != null)
          .map((product) => [String(product.id), product])
      ).values()
    );
    if (uniqueSelectedProducts.length === 0) {
      return;
    }
    if (uniqueSelectedProducts.length === 1) {
      navigate(`/produto/${encodeURIComponent(String(uniqueSelectedProducts[0].id))}`);
      return;
    }
    if (typeof onOpenShowcase === 'function') {
      onOpenShowcase(showcase.id, { brandSlideId: String(slideId) });
      return;
    }
    navigate(`/vitrine/${encodeURIComponent(showcase.id)}?brandSlide=${encodeURIComponent(String(slideId))}`);
  };
  const openRoundItem = (roundItemId) => {
    if (!roundItemId) return;
    if (typeof onOpenShowcase === 'function') {
      onOpenShowcase(showcase.id, { roundItemId: String(roundItemId) });
      return;
    }
    navigate(`/vitrine/${encodeURIComponent(showcase.id)}?roundItem=${encodeURIComponent(String(roundItemId))}`);
  };

  const roundVideoPreviewStart = Math.round(clamp(
    roundImageLinks?.previewStartSeconds,
    ROUND_VIDEO_PREVIEW_START_MIN,
    ROUND_VIDEO_PREVIEW_START_MAX,
    ROUND_VIDEO_PREVIEW_START_FALLBACK
  ));
  const roundVideoPreviewDuration = Math.round(clamp(
    roundImageLinks?.previewDurationSeconds,
    ROUND_VIDEO_PREVIEW_DURATION_MIN,
    ROUND_VIDEO_PREVIEW_DURATION_MAX,
    ROUND_VIDEO_PREVIEW_DURATION_FALLBACK
  ));
  const roundAutoAdvanceSeconds = Math.round(clamp(
    roundImageLinks?.autoAdvanceSeconds,
    ROUND_AUTO_ADVANCE_SECONDS_MIN,
    ROUND_AUTO_ADVANCE_SECONDS_MAX,
    ROUND_AUTO_ADVANCE_SECONDS_FALLBACK
  ));

  const openRoundCard = (entryId, hasPlayableMedia) => {
    if (hasPlayableMedia && isRectangleCardLayout) {
      setActiveRoundFullVideoId((current) => (current === entryId ? '' : entryId));
      setIsRoundPlayerMuted(true);
      return;
    }
    openRoundItem(entryId);
  };

  const scrollRoundPreviewToIndex = (nextIndex, { animate = true } = {}) => {
    if (!roundItems.length) return;
    const boundedIndex = Math.max(roundPreviewMinIndex, Math.min(roundPreviewMaxIndex, nextIndex));
    if (animate && boundedIndex !== activeRoundPreviewIndex) {
      setRoundWindowTransitionDirection(boundedIndex > activeRoundPreviewIndex ? 1 : -1);
      setIsRoundWindowTransitioning(true);
      if (roundWindowTransitionTimeoutRef.current) {
        clearTimeout(roundWindowTransitionTimeoutRef.current);
      }
      roundWindowTransitionTimeoutRef.current = window.setTimeout(() => {
        setIsRoundWindowTransitioning(false);
        roundWindowTransitionTimeoutRef.current = null;
      }, 320);
    }
    setActiveRoundPreviewIndex(boundedIndex);
  };

  const shiftRoundPreview = (delta) => {
    if (!isRoundCardSwipeEnabled) return;
    scrollRoundPreviewToIndex(activeRoundPreviewIndex + delta);
  };

  const beginRoundPreviewDrag = (clientX, clientY = 0, pointerType = 'mouse') => {
    if (!isRoundCardSwipeEnabled) return;
    roundPreviewDragRef.current.isDragging = true;
    roundPreviewDragRef.current.startX = clientX;
    roundPreviewDragRef.current.startY = clientY;
    roundPreviewDragRef.current.deltaX = 0;
    roundPreviewDragRef.current.suppressClick = false;
    roundPreviewDragRef.current.pointerType = pointerType;
    roundPreviewDragRef.current.lockedAxis = null;
    setIsRoundPreviewDragging(true);
    setRoundWindowDragOffsetX(0);
  };

  const moveRoundPreviewDrag = (clientX, clientY = 0) => {
    if (!isRoundCardSwipeEnabled) return;
    if (!roundPreviewDragRef.current.isDragging) return;
    const state = roundPreviewDragRef.current;
    const rawDeltaX = clientX - state.startX;
    const rawDeltaY = clientY - state.startY;
    const clickSuppressionThreshold = state.pointerType === 'mouse' ? 14 : 6;
    if (state.pointerType !== 'mouse' && !state.lockedAxis) {
      if (Math.abs(rawDeltaX) < clickSuppressionThreshold && Math.abs(rawDeltaY) < clickSuppressionThreshold) return;
      state.lockedAxis = Math.abs(rawDeltaX) > Math.abs(rawDeltaY) ? 'x' : 'y';
    }
    if (state.pointerType !== 'mouse' && state.lockedAxis === 'y') {
      state.deltaX = 0;
      setRoundWindowDragOffsetX(0);
      return;
    }
    let deltaX = rawDeltaX;
    if (shouldLockEdgeDragAtBounds) {
      const isAtFirstCard = activeRoundPreviewIndex <= roundPreviewMinIndex;
      const isAtLastCard = activeRoundPreviewIndex >= roundPreviewMaxIndex;
      if ((isAtFirstCard && rawDeltaX > 0) || (isAtLastCard && rawDeltaX < 0)) {
        deltaX = 0;
      }
    }
    state.deltaX = deltaX;
    if (Math.abs(deltaX) > clickSuppressionThreshold) {
      state.suppressClick = true;
    }
    setRoundWindowDragOffsetX(deltaX);
  };

  const endRoundPreviewDrag = () => {
    if (!isRoundCardSwipeEnabled) return;
    if (!roundPreviewDragRef.current.isDragging) return;
    const deltaX = roundPreviewDragRef.current.deltaX;
    const lockedAxis = roundPreviewDragRef.current.lockedAxis;
    const swipeThreshold = viewportWidth < 768 ? 22 : 48;
    const shouldShift = lockedAxis !== 'y' && Math.abs(deltaX) >= swipeThreshold;
    roundPreviewDragRef.current.isDragging = false;
    roundPreviewDragRef.current.lockedAxis = null;
    roundPreviewDragRef.current.pointerType = 'mouse';
    setIsRoundPreviewDragging(false);
    setRoundWindowDragOffsetX(0);
    if (shouldShift) {
      shiftRoundPreview(deltaX < 0 ? 1 : -1);
    }
    if (roundPreviewDragRef.current.suppressClick) {
      window.setTimeout(() => {
        roundPreviewDragRef.current.suppressClick = false;
      }, 120);
    }
    roundPreviewPointerIdRef.current = null;
  };

  const closeRoundPlayer = () => {
    setActiveRoundFullVideoId('');
  };

  const beginRoundProductsDrag = (clientX, clientY = 0) => {
    const rail = roundPlayerProductsRailRef.current;
    if (!rail) return;
    roundPlayerProductsDragRef.current.isDragging = true;
    roundPlayerProductsDragRef.current.startX = clientX;
    roundPlayerProductsDragRef.current.startY = clientY;
    roundPlayerProductsDragRef.current.startScrollLeft = rail.scrollLeft;
    roundPlayerProductsDragRef.current.suppressClick = false;
    roundPlayerProductsDragRef.current.lockedAxis = null;
  };

  const moveRoundProductsDrag = (clientX, clientY = 0) => {
    const rail = roundPlayerProductsRailRef.current;
    if (!rail || !roundPlayerProductsDragRef.current.isDragging) return;
    const delta = clientX - roundPlayerProductsDragRef.current.startX;
    const deltaY = clientY - roundPlayerProductsDragRef.current.startY;
    if (!roundPlayerProductsDragRef.current.lockedAxis) {
      if (Math.abs(delta) < 6 && Math.abs(deltaY) < 6) return;
      roundPlayerProductsDragRef.current.lockedAxis = Math.abs(delta) > Math.abs(deltaY) ? 'x' : 'y';
    }
    if (roundPlayerProductsDragRef.current.lockedAxis === 'y') return;
    if (Math.abs(delta) > 6) {
      roundPlayerProductsDragRef.current.suppressClick = true;
    }
    rail.scrollLeft = roundPlayerProductsDragRef.current.startScrollLeft - delta;
  };

  const endRoundProductsDrag = () => {
    if (!roundPlayerProductsDragRef.current.isDragging) return;
    roundPlayerProductsDragRef.current.isDragging = false;
    roundPlayerProductsDragRef.current.lockedAxis = null;
    if (roundPlayerProductsDragRef.current.suppressClick) {
      window.setTimeout(() => {
        roundPlayerProductsDragRef.current.suppressClick = false;
      }, 120);
    }
  };

  const repeatedBrandSlides = Array.from({ length: brandTrackRepeatCount }).flatMap((_, repeatIndex) => (
    brandSlides.map((slide, slideIndex) => ({
      slide,
      repeatIndex,
      slideIndex
    }))
  ));
  const normalizeBrandMarqueeOffset = (offset, cycleWidth = brandMarqueeCycleWidthRef.current) => {
    if (!cycleWidth || !Number.isFinite(cycleWidth)) return 0;
    let nextOffset = offset;
    while (nextOffset <= -cycleWidth) nextOffset += cycleWidth;
    while (nextOffset > 0) nextOffset -= cycleWidth;
    return nextOffset;
  };
  const applyBrandMarqueeOffset = (offset, cycleWidth = brandMarqueeCycleWidthRef.current) => {
    const normalizedOffset = normalizeBrandMarqueeOffset(offset, cycleWidth);
    brandMarqueeOffsetRef.current = normalizedOffset;
    if (brandMarqueeTrackRef.current) {
      brandMarqueeTrackRef.current.style.transform = `translate3d(${normalizedOffset}px, 0, 0)`;
    }
  };
  const roundImageDiameter = Math.round(clamp(
    roundImageLinks?.imageSize,
    ROUND_IMAGE_SIZE_MIN,
    ROUND_IMAGE_SIZE_MAX,
    ROUND_IMAGE_SIZE_FALLBACK
  ));
  const roundLabelFontSize = clamp(
    roundImageLinks?.labelSize,
    ROUND_LABEL_SIZE_MIN,
    ROUND_LABEL_SIZE_MAX,
    ROUND_LABEL_SIZE_FALLBACK
  );
  const roundCardWidth = isRectangleCardLayout
    ? Math.round(clamp(roundImageLinks?.rectangleWidth, ROUND_RECT_WIDTH_MIN, ROUND_RECT_WIDTH_MAX, ROUND_RECT_WIDTH_FALLBACK))
    : roundImageDiameter;
  const roundCardHeight = isRectangleCardLayout
    ? Math.round(clamp(roundImageLinks?.rectangleHeight, ROUND_RECT_HEIGHT_MIN, ROUND_RECT_HEIGHT_MAX, ROUND_RECT_HEIGHT_FALLBACK))
    : roundImageDiameter;
  const roundCardsTopSpacing = Math.round(clamp(
    roundImageLinks?.cardsTopSpacing,
    ROUND_CARDS_TOP_SPACING_MIN,
    ROUND_CARDS_TOP_SPACING_MAX,
    ROUND_CARDS_TOP_SPACING_FALLBACK
  ));
  const roundCardsBottomSpacing = Math.round(clamp(
    roundImageLinks?.cardsBottomSpacing,
    ROUND_CARDS_BOTTOM_SPACING_MIN,
    ROUND_CARDS_BOTTOM_SPACING_MAX,
    ROUND_CARDS_BOTTOM_SPACING_FALLBACK
  ));
  const shouldShowRoundLabel = roundImageLinks?.showLabel !== false;
  const roundLabelColor = (typeof roundImageLinks?.labelColor === 'string' && roundImageLinks.labelColor.trim())
    ? roundImageLinks.labelColor
    : '#6a4d45';
  const roundLabelWeight = [400, 500, 600, 700, 800].includes(Number(roundImageLinks?.labelWeight))
    ? Number(roundImageLinks.labelWeight)
    : 600;
  const roundLabelItalic = roundImageLinks?.labelItalic === true;
  const roundLabelUppercase = roundImageLinks?.labelUppercase !== false;
  const shouldPlaceRoundLabelInsideImage = roundImageLinks?.labelInsideImage === true;
  const shouldShowRoundArrowButtons = isRectangleCardLayout && roundImageLinks?.arrowButtonsEnabled !== false;
  const isMobileRoundWindow = viewportWidth < 768;
  const isMediumRoundWindow = viewportWidth >= 768 && viewportWidth < 1280;
  const desiredRectangleWindowSize = isMobileRoundWindow ? 3 : (isMediumRoundWindow ? 3 : 5);
  const rectangleWindowSizeRaw = Math.min(desiredRectangleWindowSize, roundItems.length);
  const rectangleWindowSize = isMobileRoundWindow && rectangleWindowSizeRaw > 1 && rectangleWindowSizeRaw % 2 === 0
    ? rectangleWindowSizeRaw - 1
    : rectangleWindowSizeRaw;
  const rectangleCenterSlot = Math.floor(rectangleWindowSize / 2);
  const shouldLockDesktopCardReorder = isRectangleCardLayout
    && roundImageLinks?.lockDesktopCardReorder === true
    && viewportWidth >= 1024
    && roundItems.length > 0
    && roundItems.length <= rectangleWindowSize;
  const shouldDisableRoundEdgeWrap = isRectangleCardLayout
    && roundImageLinks?.lockDesktopCardReorder === true
    && viewportWidth >= 640;
  const shouldLockEdgeDragAtBounds = shouldDisableRoundEdgeWrap && rectangleWindowSize === 3;
  const roundPreviewMinIndex = (shouldDisableRoundEdgeWrap && rectangleWindowSize === 3 && roundItems.length > rectangleWindowSize)
    ? rectangleCenterSlot
    : 0;
  const roundPreviewMaxIndex = (shouldDisableRoundEdgeWrap && rectangleWindowSize === 3 && roundItems.length > rectangleWindowSize)
    ? (roundItems.length - 1 - rectangleCenterSlot)
    : Math.max(0, roundItems.length - 1);
  const isRoundCardRounded = roundImageLinks?.roundedCorners !== false;
  const roundCardCornerRadiusPx = isRectangleCardLayout ? (isRoundCardRounded ? 18 : 0) : 9999;
  const roundCardCornerRadiusClass = isRectangleCardLayout ? (isRoundCardRounded ? 'rounded-[18px]' : 'rounded-none') : 'rounded-full';
  const roundCardClipPath = isRectangleCardLayout ? `inset(0 round ${roundCardCornerRadiusPx}px)` : undefined;
  const isRoundCardTransitionEnabled = isRectangleCardLayout && roundImageLinks?.transitionEnabled !== false;
  const isRoundCardSwipeEnabled = isRectangleCardLayout && roundItems.length > 1 && !shouldLockDesktopCardReorder;
  const shouldShowRoundProductPreview = roundImageLinks?.productPreviewEnabled !== false;
  const roundImageObjectClass = roundImageLinks?.fitImageToCircle === false ? 'object-contain' : 'object-cover';
  const roundPreviewEnabled = isRectangleCardLayout && roundImageLinks?.previewOnScrollEnabled !== false;
  const roundPreviewMuted = true;
  useEffect(() => {
    if (!isRectangleCardLayout || !roundPreviewEnabled || activeRoundFullVideoId) {
      setStableRoundYouTubePreviewEntryId('');
      return undefined;
    }
    if (
      isRoundPreviewDragging
      || isRoundWindowTransitioning
      || !centeredRoundEntryId
      || visibleRoundVideoIds[centeredRoundEntryId] !== true
    ) {
      setStableRoundYouTubePreviewEntryId('');
      return undefined;
    }
    const timeoutId = window.setTimeout(() => {
      setStableRoundYouTubePreviewEntryId((current) => (
        current === centeredRoundEntryId ? current : centeredRoundEntryId
      ));
    }, 420);
    return () => window.clearTimeout(timeoutId);
  }, [
    isRectangleCardLayout,
    roundPreviewEnabled,
    activeRoundFullVideoId,
    isRoundPreviewDragging,
    isRoundWindowTransitioning,
    centeredRoundEntryId,
    visibleRoundVideoIds
  ]);
  const activeRoundEntry = useMemo(
    () => roundItems.find((entry) => String(entry.id) === String(activeRoundFullVideoId)) || null,
    [roundItems, activeRoundFullVideoId]
  );
  const activeRoundYouTubeId = useMemo(
    () => extractYouTubeVideoId(activeRoundEntry?.youtubeUrl),
    [activeRoundEntry?.youtubeUrl]
  );
  const activeRoundProducts = useMemo(() => {
    if (!activeRoundEntry || !Array.isArray(activeRoundEntry.productIds)) return [];
    const byId = new Map((allProducts || []).map((product) => [String(product.id), product]));
    return activeRoundEntry.productIds
      .map((id) => byId.get(String(id)))
      .filter(Boolean);
  }, [activeRoundEntry, allProducts]);
  const addButtonIconType = String(settings?.homeButtonsEffects?.addIcon || 'shopping_cart');
  const addButtonIconUrl = String(settings?.homeButtonsEffects?.addIconUrl || '').trim();
  const addButtonIconSize = Math.max(12, Math.min(30, Number(settings?.homeButtonsEffects?.addIconSize) || 20));
  const addButtonIconMap = {
    shopping_cart: ShoppingCart,
    shopping_bag: ShoppingBag,
    package: Package,
    gift: Gift
  };
  const isCustomAddButtonIcon = addButtonIconType === 'custom' && Boolean(addButtonIconUrl);
  const AddButtonIcon = addButtonIconMap[addButtonIconType] || ShoppingCart;
  const renderModalAddButtonIcon = () => {
    const iconStyle = { width: `${addButtonIconSize}px`, height: `${addButtonIconSize}px` };
    if (isCustomAddButtonIcon) {
      return (
        <img
          src={resolveMediaUrl(addButtonIconUrl)}
          alt=""
          className="object-contain"
          style={iconStyle}
          loading="lazy"
          draggable={false}
          onDragStart={(e) => e.preventDefault()}
        />
      );
    }
    const shouldFillIcon = addButtonIconType === 'shopping_cart';
    return <AddButtonIcon className={`${shouldFillIcon ? 'fill-white text-white' : 'text-white'}`} style={iconStyle} />;
  };
  const allProductsById = useMemo(
    () => new Map((allProducts || []).map((product) => [String(product.id), product])),
    [allProducts]
  );
  const roundPreviewProductById = useMemo(() => {
    const map = {};
    roundItems.forEach((entry) => {
      const firstProduct = (entry?.productIds || [])
        .map((productId) => allProductsById.get(String(productId)))
        .find(Boolean);
      if (firstProduct) {
        map[String(entry.id)] = firstProduct;
      }
    });
    return map;
  }, [roundItems, allProductsById]);

  useEffect(() => {
    const rectanglePlayableItems = isRectangleCardLayout
      ? roundItems.filter((entry) => Boolean(entry?.video || extractYouTubeVideoId(entry?.youtubeUrl)))
      : [];
    if (!rectanglePlayableItems.length) {
      setVisibleRoundVideoIds((prev) => (Object.keys(prev).length ? {} : prev));
      setActiveRoundFullVideoId((prev) => (prev ? '' : prev));
      if (roundCardObserverRef.current) {
        roundCardObserverRef.current.disconnect();
        roundCardObserverRef.current = null;
      }
      return undefined;
    }
    if (roundCardObserverRef.current) {
      roundCardObserverRef.current.disconnect();
      roundCardObserverRef.current = null;
    }
    const observer = new IntersectionObserver((entries) => {
      setVisibleRoundVideoIds((prev) => {
        const next = { ...prev };
        let changed = false;
        entries.forEach((entry) => {
          const id = entry.target?.getAttribute('data-round-media-id');
          if (!id) return;
          const nextValue = entry.isIntersecting && entry.intersectionRatio >= 0.6;
          if (next[id] !== nextValue) {
            next[id] = nextValue;
            changed = true;
          }
        });
        return changed && !shallowEqualMap(prev, next) ? next : prev;
      });
    }, { threshold: [0.6] });
    roundCardObserverRef.current = observer;
    rectanglePlayableItems.forEach((entry) => {
      const node = roundCardRefs.current[entry.id];
      if (node) observer.observe(node);
    });
    return () => {
      observer.disconnect();
      if (roundCardObserverRef.current === observer) {
        roundCardObserverRef.current = null;
      }
    };
  }, [isRectangleCardLayout, roundItems, activeRoundPreviewIndex]);

  useEffect(() => {
    const rectangleVideos = isRectangleCardLayout
      ? roundItems.filter((entry) => Boolean(entry?.video))
      : [];
    rectangleVideos.forEach((entry) => {
      const video = roundVideoRefs.current[entry.id];
      if (!video) return;
      video.controls = false;
      video.loop = true;
      video.muted = roundPreviewMuted;
      const shouldPreviewPlay = roundPreviewEnabled
        && activeRoundFullVideoId !== entry.id
        && String(entry.id) === centeredRoundEntryId;
      if (shouldPreviewPlay) {
        try {
          if (Math.abs(video.currentTime - roundVideoPreviewStart) > roundVideoPreviewDuration) {
            video.currentTime = roundVideoPreviewStart;
          }
        } catch (error) {
          // ignore seek errors before metadata is loaded
        }
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
  }, [
    isRectangleCardLayout,
    roundItems,
    activeRoundFullVideoId,
    visibleRoundVideoIds,
    roundPreviewEnabled,
    roundPreviewMuted,
    roundVideoPreviewStart,
    roundVideoPreviewDuration,
    activeRoundFullVideoId,
    centeredRoundEntryId
  ]);

  useEffect(() => {
    if (!isRectangleCardLayout || !roundItems.length) return;
    const initialIndex = Math.max(roundPreviewMinIndex, Math.min(roundPreviewMaxIndex, rectangleCenterSlot));
    scrollRoundPreviewToIndex(initialIndex, { animate: false });
    return undefined;
  }, [isRectangleCardLayout, roundItems.length, rectangleCenterSlot, roundPreviewMinIndex, roundPreviewMaxIndex]);

  useEffect(() => () => {
    if (roundWindowTransitionTimeoutRef.current) {
      clearTimeout(roundWindowTransitionTimeoutRef.current);
      roundWindowTransitionTimeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!isRectangleCardLayout || !isRoundCardTransitionEnabled) return undefined;
    if (roundItems.length <= 1) return undefined;
    if (activeRoundFullVideoId) return undefined;
    const delayMs = Math.max(2000, roundAutoAdvanceSeconds * 1000);
    const timer = window.setTimeout(() => {
      const nextIndex = activeRoundPreviewIndex >= roundItems.length - 1
        ? 0
        : activeRoundPreviewIndex + 1;
      scrollRoundPreviewToIndex(nextIndex);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [
    isRectangleCardLayout,
    roundItems.length,
    activeRoundPreviewIndex,
    roundAutoAdvanceSeconds,
    isRoundCardTransitionEnabled,
    activeRoundFullVideoId
  ]);

  useEffect(() => {
    if (!activeRoundFullVideoId) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') closeRoundPlayer();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeRoundFullVideoId]);

  const handleRoundVideoTimeUpdate = (entryId) => {
    if (activeRoundFullVideoId === entryId) return;
    if (!roundPreviewEnabled) return;
    const video = roundVideoRefs.current[entryId];
    if (!video) return;
    const previewEnd = roundVideoPreviewStart + roundVideoPreviewDuration;
    if (video.currentTime >= previewEnd) {
      try {
        video.currentTime = roundVideoPreviewStart;
      } catch (error) {
        // ignore seek errors before metadata is loaded
      }
    }
  };

  const baseScrollDuration = clamp(brandCarousel.scrollDuration, 10, 1200, 40);
  const handleBrandMarqueePointerDown = (event) => {
    if (!isBrandMarqueeMode || !event.isPrimary) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    brandMarqueePointerIdRef.current = event.pointerId;
    brandMarqueeDragRef.current.isDragging = true;
    brandMarqueeDragRef.current.startX = event.clientX;
    brandMarqueeDragRef.current.startY = event.clientY;
    brandMarqueeDragRef.current.startOffset = brandMarqueeOffsetRef.current;
    brandMarqueeDragRef.current.pointerType = event.pointerType;
    brandMarqueeDragRef.current.lockedAxis = event.pointerType === 'mouse' ? 'x' : null;
    brandMarqueeDragRef.current.suppressClick = false;
    brandMarqueeDragRef.current.hasPointerCapture = false;
    brandMarqueeLastFrameRef.current = null;
    setIsBrandMarqueeDragging(true);
    setIsBrandMarqueePaused(true);
    if (event.pointerType !== 'mouse') {
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
        brandMarqueeDragRef.current.hasPointerCapture = true;
      } catch {
        // Ignore capture errors and keep drag available.
      }
    }
  };
  const handleBrandMarqueePointerMove = (event) => {
    if (brandMarqueePointerIdRef.current !== event.pointerId) return;
    if (!brandMarqueeDragRef.current.isDragging) return;
    const deltaX = event.clientX - brandMarqueeDragRef.current.startX;
    const deltaY = event.clientY - brandMarqueeDragRef.current.startY;
    if (brandMarqueeDragRef.current.pointerType !== 'mouse' && !brandMarqueeDragRef.current.lockedAxis) {
      brandMarqueeDragRef.current.lockedAxis = Math.abs(deltaX) >= Math.abs(deltaY) ? 'x' : 'y';
    }
    if (brandMarqueeDragRef.current.lockedAxis === 'y') return;
    if (Math.abs(deltaX) > 6) {
      brandMarqueeDragRef.current.suppressClick = true;
      if (!brandMarqueeDragRef.current.hasPointerCapture) {
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
          brandMarqueeDragRef.current.hasPointerCapture = true;
        } catch {
          // Ignore capture errors and keep drag available.
        }
      }
    }
    if (event.pointerType === 'mouse' || brandMarqueeDragRef.current.lockedAxis === 'x') {
      event.preventDefault();
    }
    applyBrandMarqueeOffset(brandMarqueeDragRef.current.startOffset + deltaX);
  };
  const endBrandMarqueeDrag = () => {
    if (!brandMarqueeDragRef.current.isDragging) return;
    const capturedPointerId = brandMarqueePointerIdRef.current;
    brandMarqueeDragRef.current.isDragging = false;
    brandMarqueeDragRef.current.lockedAxis = null;
    brandMarqueeDragRef.current.pointerType = 'mouse';
    brandMarqueePointerIdRef.current = null;
    brandMarqueeLastFrameRef.current = null;
    if (brandMarqueeDragRef.current.hasPointerCapture && brandMarqueeViewportRef.current?.hasPointerCapture?.(capturedPointerId)) {
      try {
        brandMarqueeViewportRef.current.releasePointerCapture(capturedPointerId);
      } catch {
        // Ignore release errors.
      }
    }
    brandMarqueeDragRef.current.hasPointerCapture = false;
    setIsBrandMarqueeDragging(false);
    setIsBrandMarqueePaused(false);
    if (brandMarqueeDragRef.current.suppressClick) {
      window.setTimeout(() => {
        brandMarqueeDragRef.current.suppressClick = false;
      }, 120);
    }
  };
  const handleBrandSlideClick = (slideId) => {
    if (!slideId || brandMarqueeDragRef.current.suppressClick) return;
    const now = Date.now();
    if (
      lastBrandSlideActivationRef.current.slideId === String(slideId)
      && now - lastBrandSlideActivationRef.current.ts < 300
    ) {
      return;
    }
    lastBrandSlideActivationRef.current = { slideId: String(slideId), ts: now };
    openBrandSlide(slideId);
  };
  const brandMarqueeContainerClass = isSideBannerLayout
    ? 'relative mb-3 overflow-hidden rounded-lg border border-gray-200 bg-white/70 dark:bg-gray-900/70 dark:border-gray-800'
    : 'relative mb-3 mt-2 overflow-hidden rounded-lg border border-gray-200 bg-white/70 dark:bg-gray-900/70 dark:border-gray-800';
  const roundImageContainerClass = isSideBannerLayout ? 'relative mb-3 w-full' : 'relative mb-3 mt-2 w-full';
  const rectangleVisibleSlots = isMobileRoundWindow ? 1.35 : rectangleWindowSize;
  const rectangleGapPx = viewportWidth >= 640 ? 12 : 8;
  const rectangleVisibleGapCount = isMobileRoundWindow ? 2 : Math.max(0, rectangleWindowSize - 1);
  const shouldShowRoundNavigationButtons = isRectangleCardLayout
    && shouldShowRoundArrowButtons
    && roundItems.length > Math.max(1, Math.floor(rectangleVisibleSlots));
  const rectangleFallbackWidth = Math.max(220, viewportWidth - (viewportWidth >= 640 ? 96 : 80));
  const rectangleAvailableWidth = Math.max(220, (roundPreviewViewportWidth || rectangleFallbackWidth) - (rectangleVisibleGapCount * rectangleGapPx));
  const rectangleCardRenderWidth = isRectangleCardLayout
    ? Math.max(42, Math.floor(rectangleAvailableWidth / Math.max(1, rectangleVisibleSlots)))
    : roundCardWidth;
  const rectangleCardAspectRatio = roundCardWidth > 0 ? (roundCardHeight / roundCardWidth) : (16 / 9);
  const rectangleCardRenderHeight = isRectangleCardLayout
    ? Math.max(72, Math.round(rectangleCardRenderWidth * rectangleCardAspectRatio))
    : roundCardHeight;
  const rectangleWindowEntries = isRectangleCardLayout
    ? Array.from({ length: rectangleWindowSize }).map((_, slotIndex) => {
      const normalizedIndex = isRoundCardSwipeEnabled
        ? (() => {
          const offset = slotIndex - rectangleCenterSlot;
          if (shouldDisableRoundEdgeWrap) {
            const candidateIndex = activeRoundPreviewIndex + offset;
            if (candidateIndex < 0 || candidateIndex >= roundItems.length) return -1;
            return candidateIndex;
          }
          return roundItems.length
            ? ((activeRoundPreviewIndex + offset) % roundItems.length + roundItems.length) % roundItems.length
            : 0;
        })()
        : Math.min(roundItems.length - 1, slotIndex);
      return {
        entry: (shouldDisableRoundEdgeWrap && normalizedIndex < 0) ? null : roundItems[normalizedIndex],
        realIndex: normalizedIndex,
        slotIndex
      };
    })
    : [];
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
          onClick={() => handleBrandSlideClick(slide.id)}
          onPointerUp={() => handleBrandSlideClick(slide.id)}
          className="py-1 hover:bg-white/70 transition-colors cursor-pointer"
          title={slide.alt || 'Abrir vitrine filtrada pela marca'}
        >
          <img
            src={resolveMediaUrl(slide.image)}
            alt={slide.alt || 'Marca da vitrine'}
            className="object-contain"
            style={{ height: `${logoHeight}px`, width: 'auto', maxWidth: `${logoMaxWidth}px` }}
            loading={natural || measure ? 'eager' : 'lazy'}
            draggable={false}
            onClick={(event) => {
              event.stopPropagation();
              handleBrandSlideClick(slide.id);
            }}
            onPointerUp={(event) => {
              event.stopPropagation();
              handleBrandSlideClick(slide.id);
            }}
          />
        </button>
      ))}
    </div>
      );
    })()
  );
  const brandMarqueeTrackStyle = {
    willChange: 'transform',
    transform: 'translate3d(0, 0, 0)'
  };
  useEffect(() => {
    if (!isBrandMarqueeMode) {
      if (brandMarqueeRafRef.current) {
        cancelAnimationFrame(brandMarqueeRafRef.current);
        brandMarqueeRafRef.current = null;
      }
      brandMarqueeLastFrameRef.current = null;
      return undefined;
    }

    if (brandMarqueeRafRef.current) {
      cancelAnimationFrame(brandMarqueeRafRef.current);
      brandMarqueeRafRef.current = null;
    }

    if (!isBrandMarqueeReady || isBrandMarqueePaused || isBrandMarqueeDragging) {
      brandMarqueeLastFrameRef.current = null;
      return undefined;
    }

    const step = (timestamp) => {
      const cycleWidth = brandMarqueeCycleWidthRef.current;
      const naturalTrackWidth = brandNaturalTrackWidthRef.current;
      if (!cycleWidth || !naturalTrackWidth || baseScrollDuration <= 0) {
        brandMarqueeLastFrameRef.current = timestamp;
        brandMarqueeRafRef.current = requestAnimationFrame(step);
        return;
      }
      const previousTimestamp = brandMarqueeLastFrameRef.current ?? timestamp;
      const elapsed = Math.max(0, timestamp - previousTimestamp);
      brandMarqueeLastFrameRef.current = timestamp;
      
      // Calculate speed and new offset regardless of visibility
      const speedPxPerMs = naturalTrackWidth / (baseScrollDuration * 1000);
      const newOffset = brandMarqueeOffsetRef.current - (elapsed * speedPxPerMs);
      
      // Always keep the offset updated logically so it doesn't freeze when off-screen
      applyBrandMarqueeOffset(newOffset, cycleWidth);
      brandMarqueeRafRef.current = requestAnimationFrame(step);
    };

    brandMarqueeRafRef.current = requestAnimationFrame(step);
    return () => {
      if (brandMarqueeRafRef.current) {
        cancelAnimationFrame(brandMarqueeRafRef.current);
        brandMarqueeRafRef.current = null;
      }
      brandMarqueeLastFrameRef.current = null;
    };
  }, [baseScrollDuration, isBrandMarqueeDragging, isBrandMarqueeMode, isBrandMarqueePaused, isBrandMarqueeReady]);
  const brandMarqueeNode = isBrandMarqueeMode ? (
    <div
      ref={brandMarqueeViewportRef}
      className={`${brandMarqueeContainerClass} ${isBrandMarqueeDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
      onPointerDown={handleBrandMarqueePointerDown}
      onPointerMove={handleBrandMarqueePointerMove}
      onPointerUp={(event) => {
        if (brandMarqueePointerIdRef.current !== event.pointerId) return;
        endBrandMarqueeDrag();
      }}
      onPointerCancel={(event) => {
        if (brandMarqueePointerIdRef.current !== event.pointerId) return;
        endBrandMarqueeDrag();
      }}
      onLostPointerCapture={() => {
        if (!brandMarqueeDragRef.current.isDragging) return;
        endBrandMarqueeDrag();
      }}
      style={{ touchAction: 'pan-y' }}
    >
      <div
        ref={brandMarqueeTrackRef}
        className="inline-flex w-max items-center whitespace-nowrap select-none"
        style={{
          ...brandMarqueeTrackStyle
        }}
        onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') setIsBrandMarqueePaused(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') setIsBrandMarqueePaused(false);
      }}
      >
        {renderBrandTrack('brand-track-a', { measure: true })}
        {renderBrandTrack('brand-track-b', { hidden: true })}
      </div>
      <div className="pointer-events-none absolute left-0 top-0 -z-10 h-0 overflow-hidden opacity-0">
        {renderBrandTrack('brand-track-natural', { hidden: true, natural: true })}
      </div>
    </div>
  ) : null;
  const brandMediaNode = brandMarqueeNode;
  const showcaseSectionClass = isRectangleCardLayout ? 'p-0' : 'p-0 lg:-translate-x-4';
  const showcaseSectionStyle = undefined;
  const roundImageOptionsNode = roundItems.length > 0 ? (
    <div
      className={isRectangleCardLayout
        ? `${roundImageContainerClass} w-full px-0`
        : roundImageContainerClass}
    >
      <div className={isRectangleCardLayout ? 'relative w-full min-w-0 max-w-full overflow-visible' : 'flex flex-wrap items-start justify-center gap-3 sm:gap-4 md:gap-6'}>
        {shouldShowRoundNavigationButtons ? (
          <button
            type="button"
            onClick={() => shiftRoundPreview(-1)}
            disabled={roundItems.length <= 1}
            className="absolute left-1 sm:left-2 top-1/2 z-20 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white/95 text-gray-700 shadow-sm transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Rolar cards para esquerda"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        ) : null}
        <div
          ref={isRectangleCardLayout ? roundPreviewViewportRef : undefined}
          onDragStart={isRoundCardSwipeEnabled ? (event) => event.preventDefault() : undefined}
          onPointerDown={isRoundCardSwipeEnabled ? (event) => {
            if (!event.isPrimary) return;
            if (event.pointerType === 'mouse' && event.button !== 0) return;
            roundPreviewPointerIdRef.current = event.pointerId;
            beginRoundPreviewDrag(event.clientX, event.clientY, event.pointerType);
          } : undefined}
          onPointerMove={isRoundCardSwipeEnabled ? (event) => {
            if (roundPreviewPointerIdRef.current !== event.pointerId) return;
            if (!roundPreviewDragRef.current.isDragging) return;
            const isHorizontalTouchDrag = roundPreviewDragRef.current.pointerType !== 'mouse'
              && roundPreviewDragRef.current.lockedAxis === 'x';
            if (event.pointerType === 'mouse' || isHorizontalTouchDrag) {
              event.preventDefault();
            }
            moveRoundPreviewDrag(event.clientX, event.clientY);
          } : undefined}
          onPointerUp={isRoundCardSwipeEnabled ? (event) => {
            if (roundPreviewPointerIdRef.current !== event.pointerId) return;
            endRoundPreviewDrag();
          } : undefined}
          onPointerCancel={isRoundCardSwipeEnabled ? (event) => {
            if (roundPreviewPointerIdRef.current !== event.pointerId) return;
            endRoundPreviewDrag();
          } : undefined}
          onLostPointerCapture={isRoundCardSwipeEnabled ? () => {
            if (!roundPreviewDragRef.current.isDragging) return;
            endRoundPreviewDrag();
          } : undefined}
          className={isRectangleCardLayout
            ? `flex w-full min-w-0 max-w-full flex-nowrap items-end justify-center gap-2 sm:gap-3 overflow-x-hidden overflow-y-visible select-none ${isRoundCardSwipeEnabled ? (isRoundPreviewDragging ? 'cursor-grabbing' : 'cursor-grab') : ''}`
            : 'contents'}
          style={isRectangleCardLayout ? { paddingTop: `${roundCardsTopSpacing}px`, paddingBottom: `${roundCardsBottomSpacing}px`, touchAction: 'pan-y' } : undefined}
        >
        {(isRectangleCardLayout
          ? rectangleWindowEntries
          : roundItems.map((entry, index) => ({ entry, realIndex: index, slotIndex: index }))
        ).map(({ entry, realIndex, slotIndex }) => {
          if (!entry && shouldDisableRoundEdgeWrap) {
            return (
              <span
                key={`round-item-empty-${slotIndex}-${activeRoundPreviewIndex}`}
                className="pointer-events-none shrink-0"
                aria-hidden="true"
                style={{
                  width: `${rectangleCardRenderWidth}px`,
                  height: `${rectangleCardRenderHeight}px`
                }}
              />
            );
          }
          const labelText = String(entry.label || entry.alt || `Item ${realIndex + 1}`).trim();
          const youtubeVideoId = isRectangleCardLayout ? extractYouTubeVideoId(entry.youtubeUrl) : '';
          const hasRectangleVideo = isRectangleCardLayout && Boolean(entry.video);
          const hasRectangleYouTube = isRectangleCardLayout && Boolean(youtubeVideoId);
          const hasRectanglePlayableMedia = hasRectangleVideo || hasRectangleYouTube;
          const isFullVideoPlaying = hasRectanglePlayableMedia && activeRoundFullVideoId === entry.id;
          const shouldPlayYouTubePreview = hasRectangleYouTube
            && roundPreviewEnabled
            && !isFullVideoPlaying
            && visibleRoundVideoIds[String(entry.id)] === true
            && String(entry.id) === stableRoundYouTubePreviewEntryId;
          const previewProduct = roundPreviewProductById[String(entry.id)];
          const youtubeEmbedUrl = shouldPlayYouTubePreview
            ? toYouTubeEmbedUrl({
              videoId: youtubeVideoId,
              autoplay: true,
              muted: roundPreviewMuted,
              startAt: roundVideoPreviewStart,
              endAt: roundVideoPreviewStart + roundVideoPreviewDuration
            })
            : '';
          const youtubeThumbnailUrl = hasRectangleYouTube ? toYouTubeThumbnailUrl(youtubeVideoId) : '';
          const isCenteredRoundCard = isRectangleCardLayout && slotIndex === rectangleCenterSlot;
          const slotOffsetFromCenter = slotIndex - rectangleCenterSlot;
          const slotDistanceFromCenter = Math.abs(slotOffsetFromCenter);
          const staggerDelayMs = isRectangleCardLayout ? slotDistanceFromCenter * 30 : 0;
          const premiumScale = isRectangleCardLayout ? (isRoundCardTransitionEnabled ? (isCenteredRoundCard ? 1.08 : 0.95) : 1) : 1;
          const dragParallaxFactor = Math.max(0.55, 1 - (slotDistanceFromCenter * 0.18));
          const premiumDragPx = (isRectangleCardLayout && isRoundCardSwipeEnabled) ? (roundWindowDragOffsetX * dragParallaxFactor) : 0;
          const premiumShiftPx = isRectangleCardLayout && isRoundCardSwipeEnabled && isRoundWindowTransitioning
            ? ((roundWindowTransitionDirection > 0 ? -1 : 1) * (4 + (slotDistanceFromCenter * 2)))
            : 0;
          const depthEffect = entry?.depthEffect || {};
          const resolvedEntryImage = entry?.image ? resolveMediaUrl(entry.image) : '';
          const depthEffectEnabled = depthEffect?.enabled === true && Boolean(depthEffect.frontImage || depthEffect.backImage || resolvedEntryImage);
          return (
            <button
              key={`round-item-${entry.id}`}
              type="button"
              onClick={() => {
                if (isRectangleCardLayout) {
                  if (roundPreviewDragRef.current.suppressClick) return;
                  if (isRoundCardSwipeEnabled) {
                    scrollRoundPreviewToIndex(realIndex);
                  }
                }
                openRoundCard(entry.id, hasRectanglePlayableMedia);
              }}
              className={`group flex flex-col items-center text-center ${isRectangleCardLayout ? 'shrink-0 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform' : ''} ${isCenteredRoundCard ? 'z-10' : ''}`}
              data-round-preview-index={isRectangleCardLayout ? realIndex : undefined}
              title={hasRectanglePlayableMedia ? (isFullVideoPlaying ? 'Parar vídeo completo' : 'Reproduzir vídeo completo') : (labelText || 'Abrir vitrine filtrada')}
              ref={(node) => setRoundCardRef(entry.id, node)}
              data-round-media-id={hasRectanglePlayableMedia ? entry.id : undefined}
              style={isRectangleCardLayout
                ? {
                  transformOrigin: 'bottom center',
                  width: `${rectangleCardRenderWidth}px`,
                  transitionDelay: `${staggerDelayMs}ms`,
                  transform: `translate3d(${premiumShiftPx + premiumDragPx}px, 0, 0) scale(${premiumScale})`
                }
                : undefined}
            >
              <span
                className={isRectangleCardLayout
                  ? `relative flex items-center justify-center overflow-hidden ${roundCardCornerRadiusClass} bg-transparent transition-transform duration-200 group-hover:scale-[1.02]`
                  : 'flex items-center justify-center rounded-full border border-[#d7b18a] bg-white p-1 shadow-sm transition-transform duration-200 group-hover:scale-[1.02]'}
                style={isRectangleCardLayout
                  ? {
                    width: `${rectangleCardRenderWidth}px`,
                    height: `${rectangleCardRenderHeight}px`,
                    borderRadius: `${roundCardCornerRadiusPx}px`,
                    clipPath: roundCardClipPath
                  }
                  : { width: `${roundCardWidth}px`, height: `${roundCardHeight}px` }}
              >
                <span
                  className={`block h-full w-full overflow-hidden ${isRectangleCardLayout ? `${roundCardCornerRadiusClass} bg-transparent` : 'rounded-full bg-white'}`}
                  style={isRectangleCardLayout ? { borderRadius: `${roundCardCornerRadiusPx}px`, clipPath: roundCardClipPath } : undefined}
                >
                  {hasRectangleVideo ? (
                    <video
                      ref={(node) => setRoundVideoRef(entry.id, node)}
                      src={resolveMediaUrl(entry.video)}
                      poster={entry.image ? resolveMediaUrl(entry.image) : undefined}
                      className={`h-full w-full ${roundCardCornerRadiusClass} pointer-events-none select-none ${roundImageObjectClass}`}
                      preload="metadata"
                      muted
                      playsInline
                      onTimeUpdate={() => handleRoundVideoTimeUpdate(entry.id)}
                      onEnded={() => {
                        if (activeRoundFullVideoId === entry.id) {
                          setActiveRoundFullVideoId('');
                        }
                      }}
                    />
                  ) : (hasRectangleYouTube && shouldPlayYouTubePreview) ? (
                    <iframe
                      src={youtubeEmbedUrl}
                      title={entry.alt || labelText || 'Vídeo do YouTube'}
                      className={`h-full w-full ${roundCardCornerRadiusClass} pointer-events-none select-none scale-y-[1.04] origin-center`}
                      loading="eager"
                      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                      referrerPolicy="strict-origin-when-cross-origin"
                    />
                  ) : hasRectangleYouTube ? (
                    <img
                      src={resolvedEntryImage || youtubeThumbnailUrl}
                      alt={entry.alt || labelText || 'Prévia do vídeo'}
                      className={`h-full w-full ${roundCardCornerRadiusClass} ${roundImageObjectClass}`}
                      draggable={false}
                      loading="lazy"
                    />
                  ) : (
                    depthEffectEnabled ? (
                      <ShowcaseDepthImageEffect
                        frontImage={depthEffect.frontImage ? resolveMediaUrl(depthEffect.frontImage) : ''}
                        backImage={depthEffect.backImage ? resolveMediaUrl(depthEffect.backImage) : ''}
                        fallbackImage={resolvedEntryImage}
                        alt={entry.alt || labelText || (isRectangleCardLayout ? 'Imagem retangular' : 'Imagem redonda')}
                        imageClassName={`${isRectangleCardLayout ? roundCardCornerRadiusClass : ''} ${roundImageObjectClass}`}
                        durationMs={depthEffect.durationMs}
                        delayMs={depthEffect.delayMs}
                        distancePx={depthEffect.distancePx}
                        backOffsetXPx={depthEffect.backOffsetXPx}
                        backOffsetYPx={depthEffect.backOffsetYPx}
                        backTravelXPx={depthEffect.backTravelXPx}
                        backTravelYPx={depthEffect.backTravelYPx}
                        backScalePercent={depthEffect.backScalePercent}
                        backRotationDeg={depthEffect.backRotationDeg}
                        backBlurPx={depthEffect.backBlurPx}
                        backOpacity={(Number(depthEffect.backOpacityPercent) || 38) / 100}
                      />
                    ) : (
                      <img
                        src={resolvedEntryImage}
                        alt={entry.alt || labelText || (isRectangleCardLayout ? 'Imagem retangular' : 'Imagem redonda')}
                        className={`h-full w-full ${isRectangleCardLayout ? roundCardCornerRadiusClass : ''} ${roundImageObjectClass}`}
                        draggable={false}
                        loading="lazy"
                      />
                    )
                  )}
                </span>
                {shouldShowRoundLabel && shouldPlaceRoundLabelInsideImage ? (
                  <span
                    className={`pointer-events-none absolute inset-x-2 bottom-2 z-10 text-center ${roundLabelUppercase ? 'uppercase tracking-[0.22em]' : 'tracking-[0.08em]'} drop-shadow-[0_2px_6px_rgba(0,0,0,0.75)]`}
                    style={{
                      fontSize: `${roundLabelFontSize}px`,
                      color: roundLabelColor,
                      fontWeight: roundLabelWeight,
                      fontStyle: roundLabelItalic ? 'italic' : 'normal'
                    }}
                  >
                    {labelText}
                  </span>
                ) : null}
              </span>
              {shouldShowRoundLabel && !shouldPlaceRoundLabelInsideImage ? (
                <span
                  className={`mt-2 ${roundLabelUppercase ? 'uppercase tracking-[0.22em]' : 'tracking-[0.08em]'}`}
                  style={{
                    fontSize: `${roundLabelFontSize}px`,
                    color: roundLabelColor,
                    fontWeight: roundLabelWeight,
                    fontStyle: roundLabelItalic ? 'italic' : 'normal'
                  }}
                >
                  {labelText}
                </span>
              ) : null}
              {shouldShowRoundProductPreview && previewProduct ? (
                <span
                  className={`mt-2 block w-full rounded-xl border border-gray-200 bg-white p-2 shadow-sm cursor-pointer ${isRectangleCardLayout ? '' : 'max-w-[260px]'}`}
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    navigate(`/produto/${previewProduct.id}`);
                  }}
                >
                  <span className="flex items-center gap-2 text-left">
                    <img
                      src={resolveMediaUrl(previewProduct.imageThumb || previewProduct.image)}
                      alt={previewProduct.name || 'Produto'}
                      className="h-14 w-14 shrink-0 rounded-lg object-contain bg-gray-50"
                      draggable={false}
                      loading="lazy"
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-gray-900">
                        {previewProduct.name || 'Produto'}
                      </span>
                      <span className="block text-base font-black text-gray-900">
                        {formatCurrency(previewProduct.promotionalPrice || previewProduct.price || 0)}
                      </span>
                    </span>
                  </span>
                </span>
              ) : null}
            </button>
          );
        })}
        </div>
        {shouldShowRoundNavigationButtons ? (
          <button
            type="button"
            onClick={() => shiftRoundPreview(1)}
            disabled={roundItems.length <= 1}
            className="absolute right-1 sm:right-2 top-1/2 z-20 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white/95 text-gray-700 shadow-sm transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Rolar cards para direita"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        ) : null}
      </div>
    </div>
  ) : null;
  const activeRoundPlayerYouTubeUrl = activeRoundYouTubeId
    ? toYouTubeEmbedUrl({
      videoId: activeRoundYouTubeId,
      autoplay: true,
      muted: isRoundPlayerMuted ? true : false,
      startAt: 0
    })
    : '';
  const roundPlayerModalNode = activeRoundEntry ? (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/85 backdrop-blur-sm p-3 sm:p-6" onClick={closeRoundPlayer}>
      <div className="mx-auto flex max-h-[92vh] w-full max-w-[360px] flex-col overflow-hidden rounded-2xl bg-[#111] shadow-2xl sm:max-w-[390px]" onClick={(e) => e.stopPropagation()}>
        <div className="relative w-full aspect-[5/8] sm:aspect-[9/16] overflow-hidden bg-black">
          {activeRoundEntry.video ? (
            <video
              key={`active-player-video-${activeRoundEntry.id}-${isRoundPlayerMuted ? 'muted' : 'sound'}`}
              src={resolveMediaUrl(activeRoundEntry.video)}
              poster={activeRoundEntry.image ? resolveMediaUrl(activeRoundEntry.image) : undefined}
              className="h-full w-full object-contain"
              autoPlay
              controls={false}
              muted={isRoundPlayerMuted}
              playsInline
              loop
            />
          ) : activeRoundYouTubeId ? (
            <iframe
              key={`active-player-yt-${activeRoundEntry.id}-${isRoundPlayerMuted ? 'muted' : 'sound'}`}
              src={activeRoundPlayerYouTubeUrl}
              title={activeRoundEntry.alt || activeRoundEntry.label || 'Player de vídeo'}
              className="h-full w-full border-0 origin-center scale-x-[1.12] sm:scale-x-[1.04]"
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              referrerPolicy="strict-origin-when-cross-origin"
            />
          ) : (
            <img
              src={resolveMediaUrl(activeRoundEntry.image)}
              alt={activeRoundEntry.alt || activeRoundEntry.label || 'Imagem do banner'}
              className="h-full w-full object-cover"
            />
          )}
          <button
            type="button"
            onClick={closeRoundPlayer}
            className="absolute right-3 top-3 inline-flex h-11 w-11 items-center justify-center rounded-lg bg-white/95 text-slate-800 shadow hover:bg-white"
            aria-label="Fechar reprodutor"
          >
            <X className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => setIsRoundPlayerMuted((prev) => !prev)}
            className="absolute right-3 bottom-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-slate-800 shadow hover:bg-white"
            aria-label={isRoundPlayerMuted ? 'Ativar som' : 'Silenciar'}
          >
            {isRoundPlayerMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
        </div>
        {activeRoundProducts.length > 0 ? (
          <div className="border-t border-white/10 bg-white p-2 sm:p-3">
            <div
              ref={roundPlayerProductsRailRef}
              className={`flex cursor-grab gap-2 overflow-x-auto pb-1 select-none active:cursor-grabbing [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-gray-300 ${activeRoundProducts.length === 1 ? 'justify-center' : ''}`}
              style={{ touchAction: 'pan-y' }}
              onMouseDown={(event) => {
                if (event.button !== 0) return;
                beginRoundProductsDrag(event.clientX, event.clientY);
              }}
              onMouseMove={(event) => {
                if (!roundPlayerProductsDragRef.current.isDragging) return;
                event.preventDefault();
                moveRoundProductsDrag(event.clientX, event.clientY);
              }}
              onMouseUp={endRoundProductsDrag}
              onMouseLeave={endRoundProductsDrag}
              onTouchStart={(event) => {
                const touch = event.touches?.[0];
                if (!touch) return;
                beginRoundProductsDrag(touch.clientX, touch.clientY);
              }}
              onTouchMove={(event) => {
                const touch = event.touches?.[0];
                if (!touch) return;
                moveRoundProductsDrag(touch.clientX, touch.clientY);
                if (roundPlayerProductsDragRef.current.lockedAxis === 'x') {
                  event.preventDefault();
                }
              }}
              onTouchEnd={endRoundProductsDrag}
            >
              {activeRoundProducts.map((product) => (
                <div
                  key={`round-player-product-${product.id}`}
                  className="flex w-full min-w-[calc(100vw-72px)] max-w-[360px] sm:min-w-[360px] items-stretch gap-2 rounded-xl border border-gray-200 bg-white p-2 text-left shadow-sm transition hover:shadow-md"
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (roundPlayerProductsDragRef.current.suppressClick) return;
                      closeRoundPlayer();
                      navigate(`/produto/${product.id}`);
                    }}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <img
                      src={resolveMediaUrl(product.imageThumb || product.image)}
                      alt={product.name}
                      className="h-16 w-16 sm:h-16 sm:w-16 rounded-lg object-contain bg-gray-50"
                      loading="lazy"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex items-center gap-1 text-amber-500">
                        <span className="text-sm font-black">{Math.max(1, Math.min(5, Math.round(Number(product.rating_avg) || 5)))}</span>
                        <Star className="h-4 w-4 fill-current" />
                      </div>
                      <p className="truncate text-sm sm:text-[15px] font-bold text-gray-900">{product.name}</p>
                      <p className="text-2xl sm:text-2xl font-black leading-none text-gray-900">{formatCurrency(product.promotionalPrice || product.price)}</p>
                      <p className="text-xs sm:text-sm text-gray-700">1x de {formatCurrency(product.promotionalPrice || product.price)}</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      if (roundPlayerProductsDragRef.current.suppressClick) return;
                      onAddToCart?.(product);
                    }}
                    className="self-center inline-flex h-12 w-12 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl bg-[#2a1767] text-white shadow-sm transition hover:bg-[#221257]"
                    aria-label="Adicionar ao carrinho"
                  >
                    {renderModalAddButtonIcon()}
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  ) : null;
  const roundPlayerPortalNode = (roundPlayerModalNode && typeof document !== 'undefined')
    ? createPortal(roundPlayerModalNode, document.body)
    : null;

  const railTopSpacing = isSideBannerLayout ? 0 : (shouldShowTitle ? titleStyle.spacingToCards : 16);
  const railNode = (
      <div ref={railContainerRef} className="relative" style={{ marginTop: `${railTopSpacing}px` }}>
        <div
          ref={railRef}
          className={`flex items-stretch gap-2 sm:gap-4 overflow-x-auto overflow-y-hidden pb-0 cursor-grab select-none [&::-webkit-scrollbar]:hidden ${shouldCenterRail ? 'justify-center' : 'justify-start'}`}
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          onMouseDown={onRailMouseDown}
          onMouseMove={onRailMouseMove}
          onMouseUp={onRailMouseUpOrLeave}
          onMouseLeave={onRailMouseUpOrLeave}
        >
          {(shouldUseUnifiedCarouselLayout ? unifiedRailSlides.length > 0 : hasProducts) ? (
            (shouldUseUnifiedCarouselLayout ? unifiedRailSlides : displayedProducts).map((entry, index) => {
              const slideBasis = `calc((100% - ${(carouselSlidesPerView - 1) * productCardGapPx}px) / ${carouselSlidesPerView})`;
              const bannerSlideBasis = `calc((100% - ${(carouselSlidesPerView - 1) * productCardGapPx}px) / ${carouselSlidesPerView} * ${bannerSideWidthFactor})`;
              const cardBasis = shouldUseUnifiedCarouselLayout && entry.type === 'banner'
                ? bannerSlideBasis
                : slideBasis;
              return (
              <div
                key={shouldUseUnifiedCarouselLayout ? (entry.type === 'banner' ? 'showcase-banner-slide' : `${entry.type}-${entry.product.id}`) : entry.id}
                data-showcase-product-card="true"
                className="min-w-0 flex-shrink-0 flex"
                style={{
                  flex: `0 0 ${cardBasis}`,
                  width: cardBasis,
                  minWidth: cardBasis,
                  maxWidth: cardBasis
                }}
                onClickCapture={(event) => {
                  if (suppressClickRef.current) {
                    event.preventDefault();
                    event.stopPropagation();
                  }
                }}
              >
                {shouldUseUnifiedCarouselLayout && entry.type === 'banner' ? (
                  <button
                    type="button"
                    onClick={() => onOpenShowcase?.(showcase.id)}
                    className="group relative inline-flex h-full w-full overflow-hidden rounded-xl bg-white shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1"
                    style={matchedBannerHeightPx
                      ? { height: `${matchedBannerHeightPx}px` }
                      : { height: `${bannerHeight}px` }}
                    aria-label="Abrir vitrine"
                  >
                    <img
                      src={resolveMediaUrl(showcase.bannerImage)}
                      alt={showcase.bannerAlt || 'Banner da vitrine'}
                      className={`h-full transition-transform duration-300 ${shouldFillBannerFrame ? 'w-full object-fill' : 'w-auto max-w-full mx-auto object-contain'}`}
                      loading="lazy"
                      draggable={false}
                      onDragStart={(e) => e.preventDefault()}
                    />
                  </button>
                ) : (
                  (() => {
                    const currentProduct = shouldUseUnifiedCarouselLayout ? entry.product : entry;
                    if (currentProduct?.isArtisanProduct) {
                      return <ArtisanProductCard product={currentProduct} compact />;
                    }
                    return (
                      <ProductCard
                        product={currentProduct}
                        index={index}
                        onClick={() => navigate(`/produto/${currentProduct.id}`)}
                        onAddToCart={onAddToCart}
                        viewMode="grid"
                      />
                    );
                  })()
                )}
              </div>
              );
            })
          ) : null}
        </div>
      </div>
  );
  const carouselControlsNode = shouldRenderRail && carouselMeta.totalPages > 1 ? (
    <div className="mt-4 flex items-center justify-center gap-4">
      <button
        type="button"
        onClick={() => goToPage(Math.max(0, carouselMeta.currentPage - 1))}
        disabled={carouselMeta.currentPage <= 0}
        className="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-[#5B6EFF] bg-white text-[#5B6EFF] transition-all duration-200 hover:bg-[#F5F7FF] hover:-translate-y-0.5 active:translate-y-0 disabled:border-gray-300 disabled:text-gray-300 disabled:bg-white disabled:hover:translate-y-0 disabled:hover:bg-white"
        aria-label="Rolar produtos para esquerda"
      >
        <ChevronLeft className="w-4 h-4" strokeWidth={2.25} />
      </button>
      <div className="flex items-center justify-center gap-2">
        {Array.from({ length: carouselMeta.totalPages }).map((_, index) => (
          <button
            key={`dot-${index}`}
            type="button"
            onClick={() => goToPage(index)}
            className={`transition-all ${carouselMeta.currentPage === index ? 'h-2.5 w-6 rounded-full bg-theme-primary' : 'h-2.5 w-2.5 rounded-full bg-gray-300 hover:bg-gray-400'}`}
            aria-label={`Ir para página ${index + 1} da vitrine`}
          />
        ))}
      </div>
      <button
        type="button"
        onClick={() => goToPage(Math.min(carouselMeta.totalPages - 1, carouselMeta.currentPage + 1))}
        disabled={carouselMeta.currentPage >= carouselMeta.totalPages - 1}
        className="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-[#5B6EFF] bg-white text-[#5B6EFF] transition-all duration-200 hover:bg-[#F5F7FF] hover:-translate-y-0.5 active:translate-y-0 disabled:border-gray-300 disabled:text-gray-300 disabled:bg-white disabled:hover:translate-y-0 disabled:hover:bg-white"
        aria-label="Rolar produtos para direita"
      >
        <ChevronRight className="w-4 h-4" strokeWidth={2.25} />
      </button>
    </div>
  ) : null;

  useEffect(() => {
    if (!shouldSyncBannerHeightToCards) {
      setMatchedBannerHeightPx(null);
      return undefined;
    }

    let rafId;
    const measure = () => {
      const cardWrappers = railRef.current?.querySelectorAll?.('[data-showcase-product-card="true"]');
      if (!cardWrappers || cardWrappers.length === 0) return;
      
      let maxHeight = 0;
      cardWrappers.forEach((wrapper) => {
        // Use the card element height itself to avoid inheriting stretched container height
        const cardElement = wrapper.firstElementChild;
        const height = cardElement?.getBoundingClientRect?.().height || 0;
        if (height > maxHeight) maxHeight = height;
      });

      if (maxHeight > 0) {
        setMatchedBannerHeightPx((prev) => {
          const newHeight = Math.round(maxHeight);
          if (prev !== newHeight) return newHeight;
          return prev;
        });
      }
    };

    measure();
    const timeout1 = setTimeout(measure, 150);
    const timeout2 = setTimeout(measure, 500);
    const timeout3 = setTimeout(measure, 1000);

    const observer = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
          if (rafId) cancelAnimationFrame(rafId);
          rafId = requestAnimationFrame(measure);
        })
      : null;

    if (observer) {
      if (railContainerRef.current) observer.observe(railContainerRef.current);
      if (railRef.current) observer.observe(railRef.current);
      const cardWrappers = railRef.current?.querySelectorAll?.('[data-showcase-product-card="true"]') || [];
      cardWrappers.forEach(wrapper => observer.observe(wrapper));
      const cardElements = railRef.current?.querySelectorAll?.('[data-showcase-product-card="true"] > *') || [];
      cardElements.forEach(card => observer.observe(card));
    } else if (typeof window !== 'undefined') {
      window.addEventListener('resize', measure);
    }

    return () => {
      clearTimeout(timeout1);
      clearTimeout(timeout2);
      clearTimeout(timeout3);
      if (rafId) cancelAnimationFrame(rafId);
      if (observer) observer.disconnect();
      else if (typeof window !== 'undefined') window.removeEventListener('resize', measure);
    };
  }, [shouldSyncBannerHeightToCards, displayedProducts, productsPerView, isBrandCarouselMode, shouldUseUnifiedCarouselLayout]);

  if (isSideBannerLayout) {
    if (shouldUseUnifiedCarouselLayout) {
      return (
        <section className={showcaseSectionClass} style={showcaseSectionStyle}>
          {titleNode}
          <div style={{ marginTop: shouldShowTitle ? `${titleStyle.spacingToCards}px` : 0 }}>
            {roundImageOptionsNode}
            {brandMediaNode}
            {shouldRenderRail ? railNode : null}
          </div>
          {carouselControlsNode}
          {roundPlayerPortalNode}
        </section>
      );
    }

    return (
      <section className={showcaseSectionClass} style={showcaseSectionStyle}>
        <div
          className={`relative flex flex-col lg:flex-row items-start ${shouldMatchBannerHeightToCards ? 'lg:items-start' : 'lg:items-stretch'}`}
          style={{ gap: `${bannerGapToCards}px` }}
        >
          <div
            className={`relative z-0 order-2 lg:order-1 w-full shrink-0 flex flex-col ${shouldMatchBannerHeightToCards ? '' : 'lg:w-[240px] xl:w-[280px]'}`}
            style={shouldMatchBannerHeightToCards
              ? { width: matchedBannerColumnWidthReduced, flexBasis: matchedBannerColumnWidthReduced, maxWidth: matchedBannerColumnWidthReduced }
              : undefined}
          >
            {titleNode}
            <button
              type="button"
              onClick={() => onOpenShowcase?.(showcase.id)}
                className={`group w-full overflow-hidden text-left bg-transparent transition-all ${shouldMatchBannerHeightToCards ? 'flex-1 min-h-0 rounded-xl border border-gray-100 bg-white shadow-md' : ''}`}
              style={shouldMatchBannerHeightToCards 
                ? { height: matchedBannerHeightPx ? `${matchedBannerHeightPx}px` : `${bannerHeight}px` }
                : undefined}
              aria-label="Abrir vitrine"
            >
              <img
                src={resolveMediaUrl(showcase.bannerImage)}
                alt={showcase.bannerAlt || 'Banner da vitrine'}
                className={`transition-transform mx-auto ${shouldFillBannerFrame ? 'h-full w-full object-fill rounded-xl' : (shouldMatchBannerHeightToCards ? 'h-full w-auto max-w-full object-contain rounded-xl' : 'w-full object-contain')}`}
                style={shouldMatchBannerHeightToCards
                  ? { height: '100%', maxHeight: 'none' }
                  : { height: `${bannerHeight}px`, maxHeight: `${bannerHeight}px` }}
                loading="lazy"
                draggable={false}
                onDragStart={(e) => e.preventDefault()}
              />
            </button>
            {hasBannerImage && bannerCaption ? (
              <p className="mt-1 text-xs text-gray-500 text-center">{bannerCaption}</p>
            ) : null}
          </div>
          <div className="relative z-10 order-1 lg:order-2 flex-1 min-w-0">
            {roundImageOptionsNode}
            {brandMediaNode}
            {shouldRenderRail ? railNode : null}
          </div>
        </div>
        {carouselControlsNode}
        {roundPlayerPortalNode}
      </section>
    );
  }

  return (
    <section className={showcaseSectionClass} style={showcaseSectionStyle}>
      {titleNode}
      {hasBannerImage ? (
        <button
          type="button"
          onClick={() => onOpenShowcase?.(showcase.id)}
          className="group w-full overflow-hidden text-left bg-transparent transition-all"
          aria-label="Abrir vitrine"
        >
          <img
            src={resolveMediaUrl(showcase.bannerImage)}
            alt={showcase.bannerAlt || 'Banner da vitrine'}
            className="block w-full h-auto object-contain transition-transform"
            style={{ maxWidth: '100%' }}
            loading="lazy"
            draggable={false}
            onDragStart={(e) => e.preventDefault()}
          />
        </button>
      ) : null}
      {hasBannerImage && bannerCaption ? (
        <p className="mt-1 text-xs text-gray-500 text-center">{bannerCaption}</p>
      ) : null}

      <div
        style={{
          marginTop: hasBannerImage
            ? (hasContentAfterTopBanner ? `${bannerGapToCards}px` : 0)
            : (shouldShowTitle ? `${titleStyle.spacingToCards}px` : 0)
        }}
      >
        {roundImageOptionsNode}
        {brandMediaNode}

        {shouldRenderRail ? railNode : null}
      </div>
      {carouselControlsNode}
      {roundPlayerPortalNode}
    </section>
  );
};

export default CategoryShowcaseBlock;
