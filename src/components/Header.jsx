﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShoppingCart, 
  ShoppingBag,
  Package,
  Heart,
  User, 
  Menu, 
  X, 
  Search, 
  Gift, 
  Percent,
  Sparkles,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Blocks,
  Puzzle,
  Music,
  Dices,
  Sofa,
  Car,
  Baby,
  Clock,
  TrendingUp,
  FileText
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import SidebarMenu from '@/components/SidebarMenu';
import TopBar from '@/components/TopBar';
import { useData } from '@/context/DataContext';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { formatCurrency } from '@/lib/utils';
import { resolveMediaUrl } from '@/lib/mediaUrl';
import { isCategoryPublic } from '@/lib/categoryVisibility';
import { getCustomPagePath, getVisibleCustomNavPages } from '@/lib/customPages';
import { getDefaultSearchMatchingOptions, matchesSearchText, normalizeSearchMatchingOptions, normalizeSearchText } from '@/lib/searchText';
import useResponsiveViewport from '@/hooks/useResponsiveViewport';

const BagPlusIcon = ({ className, style }) => (
  <svg viewBox="0 0 24 24" className={className} style={style} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 9h10l-.8 9.5a1.5 1.5 0 0 1-1.5 1.3h-5.4a1.5 1.5 0 0 1-1.5-1.3L7 9z" />
    <path d="M9.2 9a2.8 2.8 0 0 1 5.6 0" />
    <path d="M17.8 6.6v3.2" />
    <path d="M16.2 8.2H19.4" />
  </svg>
);

const Header = ({
  cartItemsCount,
  onCartClick,
  onAuthClick,
  user,
  onLogout,
  onSelectCategory,
  overlayOnHeroEnabled = false,
  activateLogoEffectWhenOpaque = false
}) => {
  const { settings, categories, products, customPages } = useData();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState(searchParams.get('q') || '');
  const suppressQuerySyncRef = useRef(false);
  const titleFontStyle = {
    fontFamily: '"Calibri", "Calibri (Corpo)", "Segoe UI", system-ui, -apple-system, "DM Sans", sans-serif',
  };
  
  // Search Autocomplete State
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isSearchHovered, setIsSearchHovered] = useState(false);
  const [isSearchButtonHovered, setIsSearchButtonHovered] = useState(false);
  const [isSearchButtonActive, setIsSearchButtonActive] = useState(false);
  const [recentSearches, setRecentSearches] = useState([]);
  const [trendingSearches, setTrendingSearches] = useState([]);
  const [isHeaderPinned, setIsHeaderPinned] = useState(false);
  const [isHeaderCompact, setIsHeaderCompact] = useState(false);
  const [actualLogoWidth, setActualLogoWidth] = useState(0);
  const [isHeaderOverlayHovered, setIsHeaderOverlayHovered] = useState(false);
  const [isMobileTransparencyDismissed, setIsMobileTransparencyDismissed] = useState(false);
  const [isLogoHovered, setIsLogoHovered] = useState(false);
  const [pinnedHeaderHeight, setPinnedHeaderHeight] = useState(0);
  const [pinnedNavHeight, setPinnedNavHeight] = useState(0);
  const [isCompactHeaderLayout, setIsCompactHeaderLayout] = useState(() => (
    typeof window !== 'undefined'
      ? window.matchMedia('(max-width: 767px), ((max-width: 1023px) and (orientation: landscape))').matches
      : false
  ));
  const [isNarrowViewport, setIsNarrowViewport] = useState(() => (
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false
  ));
  const isNarrowHeaderViewport = useResponsiveViewport(1023);
  const searchContainerRef = useRef(null);
  const mobileSearchRef = useRef(null);
  const pinnedHeaderRef = useRef(null);
  const pinnedNavRef = useRef(null);
  const mobileNavRailRef = useRef(null);
  const mobileNavDragRef = useRef({
    isDragging: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    startScrollLeft: 0,
    moved: false,
    suppressClick: false,
    lockedAxis: null
  });
  const lastOpaqueActivationAtRef = useRef(0);
  const [mobileNavUi, setMobileNavUi] = useState({
    canScrollLeft: false,
    canScrollRight: false
  });
  const logoSparklesBase = [
    { id: 'spark-1', top: '9%', left: '10%', size: 16, duration: 1.95, delay: 0.03, driftX: -3, driftY: 2, rotate: 7 },
    { id: 'spark-2', top: '18%', left: '80%', size: 18, duration: 2.2, delay: 0.28, driftX: 2, driftY: -3, rotate: -6 },
    { id: 'spark-3', top: '48%', left: '4%', size: 13, duration: 1.8, delay: 0.46, driftX: -2, driftY: 2, rotate: 8 },
    { id: 'spark-4', top: '60%', left: '90%', size: 15, duration: 2.15, delay: 0.21, driftX: 2, driftY: 2, rotate: -8 },
    { id: 'spark-5', top: '84%', left: '20%', size: 14, duration: 1.75, delay: 0.35, driftX: -2, driftY: -2, rotate: 6 },
    { id: 'spark-6', top: '86%', left: '74%', size: 12, duration: 1.7, delay: 0.54, driftX: 1, driftY: -2, rotate: -7 },
    { id: 'spark-7', top: '31%', left: '30%', size: 11, duration: 1.65, delay: 0.16, driftX: -1, driftY: 2, rotate: 5 },
    { id: 'spark-8', top: '33%', left: '64%', size: 10, duration: 1.72, delay: 0.62, driftX: 1, driftY: -1, rotate: -5 },
    { id: 'spark-9', top: '73%', left: '46%', size: 13, duration: 1.9, delay: 0.26, driftX: 1, driftY: 2, rotate: 6 },
    { id: 'spark-10', top: '15%', left: '48%', size: 12, duration: 1.82, delay: 0.4, driftX: -1, driftY: 1, rotate: -4 },
    { id: 'spark-11', top: '66%', left: '14%', size: 10, duration: 1.58, delay: 0.58, driftX: -1, driftY: 1, rotate: 4 },
    { id: 'spark-12', top: '66%', left: '82%', size: 10, duration: 1.58, delay: 0.12, driftX: 1, driftY: -1, rotate: -4 }
  ];
  const handleAccountClick = () => {
    if (user) {
      setIsUserMenuOpen(!isUserMenuOpen);
      return;
    }
    navigateToLoginTop();
  };
  const activateOpaqueHeader = () => {
    lastOpaqueActivationAtRef.current = Date.now();
    setIsHeaderOverlayHovered(true);
    if (isNarrowViewport) {
      setIsMobileTransparencyDismissed(true);
    }
  };
  const closeSearchInteractions = () => {
    setIsSearchFocused(false);

    if (typeof document === 'undefined') return;

    const activeElement = document.activeElement;
    if (!(activeElement instanceof HTMLElement)) return;

    const isDesktopSearchActive = searchContainerRef.current?.contains(activeElement);
    const isMobileSearchActive = mobileSearchRef.current?.contains(activeElement);

    if (isDesktopSearchActive || isMobileSearchActive) {
      activeElement.blur();
    }
  };
  const scrollToTop = () => {
    if (typeof window === 'undefined') return;
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  };
  const navigateToLoginTop = () => {
    setIsUserMenuOpen(false);
    setIsMobileMenuOpen(false);
    scrollToTop();
    navigate('/login');
    window.setTimeout(scrollToTop, 0);
  };
  const userDisplayName = (user?.name || 'Cliente').trim();
  const userInitials = userDisplayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase() || '')
    .join('') || 'C';
  const defaultHomeButtonsEffects = {
    variant: 'classic',
    shimmerColor: '#ffffff',
    borderColor: settings?.themeColors?.accent?.background || '#facc15',
    glowColor: settings?.themeColors?.accent?.background || '#f59e0b',
    disableBorder: false,
    intensity: 70,
    cartIcon: 'shopping_cart',
    cartIconUrl: '',
    cartIconSize: 36,
    cartColorSwatchSize: 16,
    cartIconOnly: false,
    cartLabel: 'Meu Carrinho',
    cartEmptyTitle: 'Sua sacola está vazia',
    cartEmptyMessage: 'Você ainda não adicionou nenhum produto à sacola :(',
    cartEmptyCtaLabel: 'Continuar Comprando',
    cartEmptyIconUrl: '',
    heroCarouselDesktopBelowTopBar: false,
    transparentHeaderOverCarousel: false,
    transparentHeaderOpacity: 24,
    transparentSearchOpacity: 45,
    transparentHeaderBlur: 3
  };
  const navBackgroundConfig = settings?.navBackground;
  const navIconSize = Math.max(20, Math.min(64, Number(
    typeof navBackgroundConfig === 'object' && navBackgroundConfig !== null
      ? navBackgroundConfig.iconSize
      : 40
  ) || 40));
  const navTextSize = Math.max(9, Math.min(24, Number(
    typeof navBackgroundConfig === 'object' && navBackgroundConfig !== null
      ? navBackgroundConfig.textSize
      : 11
  ) || 11));
  const navHeightPx = Math.max(40, Math.min(180, Number(
    typeof navBackgroundConfig === 'object' && navBackgroundConfig !== null
      ? navBackgroundConfig.heightPx
      : 96
  ) || 96));
  const mainMenuHeightPx = Math.max(72, Math.min(260, Number(
    typeof settings?.headerBackground === 'object' && settings?.headerBackground !== null
      ? settings.headerBackground.menuHeightPx
      : 132
  ) || 132));
  const logoHeightPx = Math.max(72, mainMenuHeightPx + navHeightPx);
  const logoStandaloneHeightPx = Math.max(40, mainMenuHeightPx - 8);
  const isNavBarVisible = (
    typeof navBackgroundConfig === 'object' && navBackgroundConfig !== null
      ? navBackgroundConfig.showNavBar !== false
      : true
  );
  const logoRenderHeightPx = isCompactHeaderLayout
    ? logoStandaloneHeightPx
    : (isNavBarVisible ? logoHeightPx : logoStandaloneHeightPx);
  const shouldUseOverlayHoverInteractions = !isNarrowViewport;
  // Reserve horizontal room in the nav for wide logos, so category buttons never overlap the logo.
  const logoReservedWidthPx = actualLogoWidth > 0 ? actualLogoWidth + 24 : Math.max(140, Math.min(520, Math.round(logoRenderHeightPx * 1.9)));
  const shouldPinMainHeader = isHeaderPinned;
  const shouldPinNavBar = isHeaderPinned && !isNarrowViewport;
  const navContentMode = (
    typeof navBackgroundConfig === 'object'
    && navBackgroundConfig !== null
    && ['both', 'text_only', 'icon_only'].includes(navBackgroundConfig.contentMode)
  ) ? navBackgroundConfig.contentMode : 'both';
  const showNavBar = isNavBarVisible;
  const showDepartmentsButton = (
    typeof navBackgroundConfig === 'object' && navBackgroundConfig !== null
      ? navBackgroundConfig.showDepartmentsButton !== false
      : true
  );
  const showNavIcons = navContentMode !== 'text_only';
  const showNavText = navContentMode !== 'icon_only';
  const navIconStyle = { width: `${navIconSize}px`, height: `${navIconSize}px` };
  const navTextColor = (
    typeof navBackgroundConfig === 'object' && navBackgroundConfig !== null
      ? navBackgroundConfig.textColor
      : '#ffffff'
  ) || '#ffffff';
  const navTextHoverColor = (
    typeof navBackgroundConfig === 'object' && navBackgroundConfig !== null
      ? navBackgroundConfig.textHoverColor
      : '#fde68a'
  ) || '#fde68a';
  const navTextStyle = {
    fontSize: `${navTextSize}px`,
    '--nav-text-color': navTextColor,
    '--nav-text-hover-color': navTextHoverColor
  };
  const defaultSearchBarStyle = {
    variant: 'classic',
    backgroundColor: '#ffffff',
    borderColor: '#e5e7eb',
    borderWidth: 1,
    radius: 999,
    textColor: '#4b5563',
    placeholderColor: '#9ca3af',
    placeholderText: 'Buscar produtos...',
    shadowStrength: 20,
    glowColor: settings?.themeColors?.accent?.background || '#f59e0b',
    glowStrength: 50,
    hoverScale: 1.01,
    focusScale: 1,
    focusRingColor: settings?.themeColors?.primary?.background || '#a855f7',
    focusRingWidth: 2,
    buttonFrom: settings?.themeColors?.primary?.background || '#facc15',
    buttonTo: settings?.themeColors?.secondary?.background || '#f97316',
    buttonIconColor: settings?.themeColors?.primary?.text || '#ffffff',
    buttonBorderColor: '#ffffff',
    buttonBorderAlpha: 0.5,
    buttonHoverScale: 1.05,
    buttonActiveScale: 0.98,
    buttonShimmer: true,
    ...getDefaultSearchMatchingOptions()
  };
  const normalizeHexColor = (value) => {
    if (!value || typeof value !== 'string') return null;
    let hex = value.replace('#', '').trim();
    if (hex.length === 3) {
      hex = hex.split('').map((char) => `${char}${char}`).join('');
    }
    if (hex.length !== 6) return null;
    const intValue = Number.parseInt(hex, 16);
    if (Number.isNaN(intValue)) return null;
    return {
      r: (intValue >> 16) & 255,
      g: (intValue >> 8) & 255,
      b: intValue & 255
    };
  };
  const hexToRgba = (value, alpha) => {
    const rgb = normalizeHexColor(value);
    const clampedAlpha = Math.max(0, Math.min(1, alpha));
    if (!rgb) return `rgba(255, 255, 255, ${clampedAlpha})`;
    return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${clampedAlpha})`;
  };
  const clampNumber = (value, min, max, fallback) => {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return fallback;
    return Math.max(min, Math.min(max, numeric));
  };
  const normalizeHomeButtonsEffects = (value) => {
    const next = { ...defaultHomeButtonsEffects, ...(value || {}) };
    const intensity = Number.isFinite(Number(next.intensity))
      ? Number(next.intensity)
      : defaultHomeButtonsEffects.intensity;
    const transparentHeaderOpacity = clampNumber(next.transparentHeaderOpacity, 0, 100, defaultHomeButtonsEffects.transparentHeaderOpacity);
    const transparentSearchOpacity = clampNumber(next.transparentSearchOpacity, 0, 100, defaultHomeButtonsEffects.transparentSearchOpacity);
    const transparentHeaderBlur = clampNumber(next.transparentHeaderBlur, 0, 20, defaultHomeButtonsEffects.transparentHeaderBlur);
    const cartColorSwatchSize = clampNumber(next.cartColorSwatchSize, 10, 40, defaultHomeButtonsEffects.cartColorSwatchSize);
    return {
      ...next,
      intensity: Math.max(0, Math.min(100, intensity)),
      cartColorSwatchSize,
      transparentHeaderOpacity,
      transparentSearchOpacity,
      transparentHeaderBlur
    };
  };
  const normalizeSearchBarStyle = (value) => {
    const next = { ...defaultSearchBarStyle, ...(value || {}) };
    const variant = next.variant || 'classic';
    let shadowStrength = clampNumber(next.shadowStrength, 0, 100, defaultSearchBarStyle.shadowStrength);
    let glowStrength = clampNumber(next.glowStrength, 0, 100, defaultSearchBarStyle.glowStrength);
    if (variant === 'soft') {
      shadowStrength *= 0.7;
      glowStrength *= 0.7;
    }
    if (variant === 'flat') {
      shadowStrength = 0;
      glowStrength = 0;
    }
    const placeholderText = typeof next.placeholderText === 'string' && next.placeholderText.trim().length > 0
      ? next.placeholderText
      : defaultSearchBarStyle.placeholderText;
    return {
      ...next,
      variant,
      placeholderText,
      borderWidth: clampNumber(next.borderWidth, 0, 6, defaultSearchBarStyle.borderWidth),
      radius: clampNumber(next.radius, 0, 1000, defaultSearchBarStyle.radius),
      shadowStrength,
      glowStrength,
      hoverScale: clampNumber(next.hoverScale, 1, 1.2, defaultSearchBarStyle.hoverScale),
      focusScale: clampNumber(next.focusScale, 1, 1.2, defaultSearchBarStyle.focusScale),
      focusRingWidth: clampNumber(next.focusRingWidth, 0, 12, defaultSearchBarStyle.focusRingWidth),
      buttonBorderAlpha: clampNumber(next.buttonBorderAlpha, 0, 1, defaultSearchBarStyle.buttonBorderAlpha),
      buttonHoverScale: clampNumber(next.buttonHoverScale, 1, 1.2, defaultSearchBarStyle.buttonHoverScale),
      buttonActiveScale: clampNumber(next.buttonActiveScale, 0.9, 1, defaultSearchBarStyle.buttonActiveScale)
    };
  };

  const getDefaultHeaderStarsEffect = () => ({
    enabled: true,
    opacity: 20,
    animationSpeed: 'normal',
    image: 'https://www.transparenttextures.com/patterns/stardust.png',
    logoSparklesEnabled: true,
    logoSparklesCount: 6,
    logoSparklesIntensity: 70,
    logoSparklesSpeed: 'normal',
    logoSparklesDuration: 4
  });

  const normalizeHeaderStarsEffect = (value) => {
    const next = { ...getDefaultHeaderStarsEffect(), ...(value || {}) };
    return {
      ...next,
      opacity: Math.max(0, Math.min(100, Number(next.opacity) || 20)),
      logoSparklesEnabled: next.logoSparklesEnabled !== false,
      logoSparklesCount: Math.max(2, Math.min(12, Number(next.logoSparklesCount) || 6)),
      logoSparklesIntensity: Math.max(0, Math.min(100, Number(next.logoSparklesIntensity) || 70)),
      logoSparklesSpeed: ['slow', 'normal', 'fast'].includes(next.logoSparklesSpeed) ? next.logoSparklesSpeed : 'normal',
      logoSparklesDuration: Math.max(1, Math.min(20, Number(next.logoSparklesDuration) || 4))
    };
  };

  const homeButtonsEffects = normalizeHomeButtonsEffects(settings?.homeButtonsEffects);
  const transparentHeaderOverCarouselEnabled = Boolean(homeButtonsEffects.transparentHeaderOverCarousel);
  const mobileBelowTopBarEnabled = Boolean(homeButtonsEffects.heroCarouselMobileBelowTopBar);
  // On mobile the hero should start below the header/top bar instead of sliding underneath it.
  const shouldUseTransparentHeroHeader = transparentHeaderOverCarouselEnabled
    && overlayOnHeroEnabled
    && !isNarrowViewport
    && !(isNarrowHeaderViewport && mobileBelowTopBarEnabled);
  const shouldUseTransparentHeaderOnScroll = transparentHeaderOverCarouselEnabled && isHeaderPinned;
  const isHeroHeaderTransparentState = (shouldUseTransparentHeroHeader || shouldUseTransparentHeaderOnScroll) && !isHeaderOverlayHovered && !isMobileTransparencyDismissed;
  const shouldOverlayHeaderPosition = shouldUseTransparentHeroHeader;
  const shouldAutoGlowLogo = transparentHeaderOverCarouselEnabled && !isHeroHeaderTransparentState && (overlayOnHeroEnabled || activateLogoEffectWhenOpaque);
  const searchBarStyle = normalizeSearchBarStyle(settings?.searchBarStyle);
  const searchMatchingOptions = normalizeSearchMatchingOptions(searchBarStyle);
  const headerStarsEffect = normalizeHeaderStarsEffect(settings?.headerStarsEffect);
  const logoSparklesDurationMs = Math.round(headerStarsEffect.logoSparklesDuration * 1000);
  const logoEffectTriggerActive = isLogoHovered || shouldAutoGlowLogo;
  const logoSparklesIntensityFactor = Math.max(0, Math.min(1.4, headerStarsEffect.logoSparklesIntensity / 70));
  const logoSparklesSpeedMultiplier = headerStarsEffect.logoSparklesSpeed === 'slow'
    ? 1.22
    : headerStarsEffect.logoSparklesSpeed === 'fast'
      ? 0.82
      : 1;
  const logoSparkles = logoSparklesBase.slice(0, headerStarsEffect.logoSparklesCount).map((sparkle) => ({
    ...sparkle,
    size: Math.round(sparkle.size * (0.82 + (logoSparklesIntensityFactor * 0.28))),
    duration: sparkle.duration * logoSparklesSpeedMultiplier
  }));
  const [isLogoEffectPlaying, setIsLogoEffectPlaying] = useState(false);
  const logoEffectTimeoutRef = useRef(null);
  const prevLogoEffectTriggerRef = useRef(false);

  useEffect(() => {
    if (!headerStarsEffect.logoSparklesEnabled) {
      if (logoEffectTimeoutRef.current) {
        window.clearTimeout(logoEffectTimeoutRef.current);
        logoEffectTimeoutRef.current = null;
      }
      prevLogoEffectTriggerRef.current = false;
      setIsLogoEffectPlaying(false);
      return;
    }

    if (logoEffectTriggerActive && !prevLogoEffectTriggerRef.current) {
      setIsLogoEffectPlaying(true);
      if (logoEffectTimeoutRef.current) {
        window.clearTimeout(logoEffectTimeoutRef.current);
      }
      logoEffectTimeoutRef.current = window.setTimeout(() => {
        setIsLogoEffectPlaying(false);
        logoEffectTimeoutRef.current = null;
      }, logoSparklesDurationMs);
    }

    prevLogoEffectTriggerRef.current = logoEffectTriggerActive;
  }, [headerStarsEffect.logoSparklesEnabled, logoEffectTriggerActive, logoSparklesDurationMs]);

  useEffect(() => () => {
    if (logoEffectTimeoutRef.current) {
      window.clearTimeout(logoEffectTimeoutRef.current);
    }
  }, []);

  const homeEffectsVariant = homeButtonsEffects.variant || 'classic';
  const intensityFactor = Math.max(
    0,
    Math.min(
      1,
      (homeEffectsVariant === 'soft' ? 0.6 : 1) * (homeButtonsEffects.intensity / 100)
    )
  );
  const homeEffectsEnabled = homeEffectsVariant !== 'none' && intensityFactor > 0;
  const homeShimmerStyle = {
    backgroundImage: `linear-gradient(to right, rgba(255,255,255,0), ${hexToRgba(homeButtonsEffects.shimmerColor, 0.45 * intensityFactor)}, rgba(255,255,255,0))`
  };
  const homeBorderStyle = {
    backgroundColor: homeButtonsEffects.borderColor,
    boxShadow: `0 0 ${6 + 10 * intensityFactor}px ${hexToRgba(homeButtonsEffects.borderColor, 0.7 * intensityFactor)}`
  };
  const homeGlowStyle = {
    backgroundImage: `linear-gradient(to top, ${hexToRgba(homeButtonsEffects.glowColor, 0.25 * intensityFactor)}, rgba(0,0,0,0))`
  };
  const showHomeBorder = !homeButtonsEffects.disableBorder;
  const searchBarGlowIntensity = Math.max(0, Math.min(1, searchBarStyle.glowStrength / 100));
  const searchBarGlowOpacity = (isSearchHovered || isSearchFocused) && searchBarStyle.glowStrength > 0
    ? Math.min(1, 0.25 + searchBarGlowIntensity)
    : 0;
  const searchBarGlowStyle = {
    backgroundImage: `linear-gradient(90deg, ${hexToRgba(searchBarStyle.glowColor, 0.35 * searchBarGlowIntensity)}, ${hexToRgba(searchBarStyle.glowColor, 0.7 * searchBarGlowIntensity)}, ${hexToRgba(searchBarStyle.glowColor, 0.35 * searchBarGlowIntensity)})`
  };
  const searchBarBaseShadow = searchBarStyle.shadowStrength > 0
    ? `inset 0 1px ${4 + searchBarStyle.shadowStrength * 0.1}px rgba(0,0,0,${0.08 + searchBarStyle.shadowStrength / 500})`
    : '';
  const searchBarFocusRing = isSearchFocused && searchBarStyle.focusRingWidth > 0
    ? `0 0 0 ${searchBarStyle.focusRingWidth}px ${hexToRgba(searchBarStyle.focusRingColor, 0.4)}`
    : '';
  const searchBarBoxShadow = [searchBarBaseShadow, searchBarFocusRing].filter(Boolean).join(', ');
  const searchBarWrapperScale = isSearchFocused
    ? searchBarStyle.focusScale
    : isSearchHovered
      ? searchBarStyle.hoverScale
      : 1;
  const searchButtonScale = isSearchButtonActive
    ? searchBarStyle.buttonActiveScale
    : isSearchButtonHovered
      ? searchBarStyle.buttonHoverScale
      : 1;
  const searchButtonBorderColor = hexToRgba(searchBarStyle.buttonBorderColor, searchBarStyle.buttonBorderAlpha);
  const searchButtonShadow = searchBarStyle.glowStrength > 0
    ? `0 0 ${8 + searchBarStyle.glowStrength * 0.25}px ${hexToRgba(searchBarStyle.buttonTo, 0.3 * searchBarGlowIntensity)}`
    : '';
  const isTransparentSearchMode = isHeroHeaderTransparentState;
  const transparentHeaderAlpha = Math.max(0, Math.min(1, Number(homeButtonsEffects.transparentHeaderOpacity) / 100));
  const transparentSearchAlpha = Math.max(0, Math.min(1, Number(homeButtonsEffects.transparentSearchOpacity) / 100));
  const transparentHeaderBlurPx = clampNumber(
    homeButtonsEffects.transparentHeaderBlur,
    0,
    20,
    defaultHomeButtonsEffects.transparentHeaderBlur
  );
  const effectiveSearchTextColor = isTransparentSearchMode ? '#ffffff' : searchBarStyle.textColor;
  const effectiveSearchPlaceholderColor = isTransparentSearchMode ? 'rgba(255,255,255,0.85)' : searchBarStyle.placeholderColor;
  const effectiveSearchContainerStyle = isTransparentSearchMode ? {
    backgroundColor: `rgba(31, 41, 55, ${transparentSearchAlpha})`,
    borderColor: `rgba(255, 255, 255, ${Math.min(0.35, 0.12 + transparentSearchAlpha * 0.25)})`,
    borderWidth: 1,
    borderStyle: 'solid',
    borderRadius: `${searchBarStyle.radius}px`,
    boxShadow: `inset 0 1px 4px rgba(255,255,255,${Math.min(0.2, 0.05 + transparentSearchAlpha * 0.15)})`
  } : {
    backgroundColor: searchBarStyle.backgroundColor,
    borderColor: searchBarStyle.borderColor,
    borderWidth: searchBarStyle.borderWidth,
    borderStyle: 'solid',
    borderRadius: `${searchBarStyle.radius}px`,
    boxShadow: searchBarBoxShadow || undefined
  };
  const effectiveSearchButtonStyle = isTransparentSearchMode ? {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
    boxShadow: 'none',
    transform: `scale(${searchButtonScale})`
  } : {
    backgroundImage: `linear-gradient(135deg, ${searchBarStyle.buttonFrom}, ${searchBarStyle.buttonTo})`,
    borderColor: searchButtonBorderColor,
    boxShadow: searchButtonShadow || undefined,
    transform: `scale(${searchButtonScale})`
  };
  const mobileSearchButtonStyle = {
    ...effectiveSearchButtonStyle,
    transform: `translateY(-50%) scale(${searchButtonScale})`
  };
  const mobileSearchContainerStyle = {
    ...effectiveSearchContainerStyle,
    borderRadius: '0px'
  };
  const effectiveSearchIconColor = isTransparentSearchMode ? '#ffffff' : searchBarStyle.buttonIconColor;
  const homeButtonEffectsNodes = homeEffectsEnabled ? (
    <>
      {showHomeBorder && (
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-0 h-[2px] group-hover:w-full group-active:w-full transition-all duration-300 z-10" style={homeBorderStyle}></div>
      )}
      {showHomeBorder && (
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-0 h-[2px] group-hover:w-full group-active:w-full transition-all duration-300 z-10" style={homeBorderStyle}></div>
      )}
      <div className="absolute bottom-0 left-0 right-0 h-1/2 opacity-0 group-hover:opacity-100 group-active:opacity-100 transition-opacity duration-300 z-0" style={homeGlowStyle}></div>
    </>
  ) : null;
  const shouldShowCartLabel = !Boolean(homeButtonsEffects.cartIconOnly);
  const cartButtonLabel = shouldShowCartLabel
    ? (String(homeButtonsEffects.cartLabel ?? '').trim() || 'Meu Carrinho')
    : '';
  const [cartLabelTop, ...cartLabelRest] = cartButtonLabel.split(/\s+/);
  const cartLabelBottom = cartLabelRest.join(' ').trim();
  const cartTopText = cartLabelTop || 'Meu';
  const cartBottomText = cartLabelBottom || '';
  const cartIconType = String(homeButtonsEffects.cartIcon || 'shopping_cart');
  const cartIconUrl = String(homeButtonsEffects.cartIconUrl || '').trim();
  const rawCartIconSize = Number(homeButtonsEffects.cartIconSize);
  const baseCartIconSize = Number.isFinite(rawCartIconSize) ? rawCartIconSize : 36;
  const cartIconSize = Math.max(16, Math.min(56, baseCartIconSize - 4));
  const cartEmptyIconUrl = String(homeButtonsEffects.cartEmptyIconUrl || '').trim();
  const cartEmptyTitle = String(homeButtonsEffects.cartEmptyTitle || 'Sua sacola está vazia').trim() || 'Sua sacola está vazia';
  const cartEmptyMessage = String(homeButtonsEffects.cartEmptyMessage || 'Você ainda não adicionou nenhum produto à sacola :(').trim() || 'Você ainda não adicionou nenhum produto à sacola :(';
  const cartEmptyCtaLabel = String(homeButtonsEffects.cartEmptyCtaLabel || 'Continuar Comprando').trim() || 'Continuar Comprando';
  const hasCustomCartEmptyIcon = Boolean(cartEmptyIconUrl);
  const isCustomCartIcon = cartIconType === 'custom' && Boolean(cartIconUrl);
  const headerButtonsColor = homeButtonsEffects.headerButtonsColor || '';
  const headerButtonsStyle = headerButtonsColor ? { color: headerButtonsColor } : {};
  const showCartButton = homeButtonsEffects.showCartButton !== false;
  const showUserMenuOptions = homeButtonsEffects.showUserMenuOptions !== false;

  const cartIconMap = {
    shopping_cart: ShoppingCart,
    shopping_bag: BagPlusIcon,
    package: Package,
    gift: Gift
  };
  const CartIconComponent = cartIconMap[cartIconType] || ShoppingCart;
  const renderCartButtonIcon = (className) => {
    const iconStyle = { width: `${cartIconSize}px`, height: `${cartIconSize}px`, ...(headerButtonsColor ? { color: headerButtonsColor, fill: cartIconType === 'shopping_cart' ? headerButtonsColor : 'none' } : {}) };
    if (isCustomCartIcon) {
      return (
        <img
          src={resolveMediaUrl(cartIconUrl)}
          alt=""
          className={`${className} object-contain`}
          style={iconStyle}
          loading="lazy"
        />
      );
    }
    const shouldFill = cartIconType === 'shopping_cart';
    const colorClasses = headerButtonsColor ? '' : (shouldFill ? 'fill-white text-white' : 'text-white');
    return <CartIconComponent className={`${className} ${colorClasses} drop-shadow-sm`} style={iconStyle} />;
  };

  const updateMobileNavUi = () => {
    const rail = mobileNavRailRef.current;
    if (!rail || typeof window === 'undefined' || window.innerWidth >= 768) {
      setMobileNavUi((prev) => (
        prev.canScrollLeft || prev.canScrollRight
          ? { canScrollLeft: false, canScrollRight: false }
          : prev
      ));
      return;
    }

    const maxScrollLeft = Math.max(0, rail.scrollWidth - rail.clientWidth);
    const nextState = {
      canScrollLeft: rail.scrollLeft > 4,
      canScrollRight: rail.scrollLeft < (maxScrollLeft - 4)
    };
    setMobileNavUi((prev) => (
      prev.canScrollLeft === nextState.canScrollLeft && prev.canScrollRight === nextState.canScrollRight
        ? prev
        : nextState
    ));
  };

  const scrollMobileNav = (direction) => {
    const rail = mobileNavRailRef.current;
    if (!rail) return;
    rail.scrollBy({
      left: direction === 'left' ? -Math.max(120, rail.clientWidth * 0.72) : Math.max(120, rail.clientWidth * 0.72),
      behavior: 'smooth'
    });
  };

  const handleMobileNavPointerDown = (event) => {
    if (typeof window !== 'undefined' && window.innerWidth >= 768) return;
    if (!event.isPrimary) return;
    const rail = mobileNavRailRef.current;
    if (!rail) return;

    mobileNavDragRef.current = {
      isDragging: true,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startScrollLeft: rail.scrollLeft,
      moved: false,
      suppressClick: false,
      lockedAxis: null
    };

    if (event.pointerType === 'mouse' && event.button !== 0) {
      mobileNavDragRef.current.isDragging = false;
      mobileNavDragRef.current.pointerId = null;
      return;
    }

    rail.setPointerCapture?.(event.pointerId);
  };

  const handleMobileNavPointerMove = (event) => {
    const rail = mobileNavRailRef.current;
    const dragState = mobileNavDragRef.current;
    if (!rail || !dragState.isDragging || dragState.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - dragState.startX;
    const deltaY = event.clientY - dragState.startY;

    if (!dragState.lockedAxis) {
      if (Math.abs(deltaX) < 4 && Math.abs(deltaY) < 4) return;
      dragState.lockedAxis = Math.abs(deltaX) >= Math.abs(deltaY) ? 'x' : 'y';
    }

    if (dragState.lockedAxis !== 'x') return;

    if (Math.abs(deltaX) > 6) {
      dragState.moved = true;
      dragState.suppressClick = true;
    }

    rail.scrollLeft = dragState.startScrollLeft - deltaX;
    event.preventDefault();
  };

  const endMobileNavPointerDrag = (pointerId) => {
    const rail = mobileNavRailRef.current;
    const dragState = mobileNavDragRef.current;
    if (!dragState.isDragging || dragState.pointerId !== pointerId) return;

    rail?.releasePointerCapture?.(pointerId);
    mobileNavDragRef.current = {
      ...dragState,
      isDragging: false,
      pointerId: null,
      lockedAxis: null
    };

    if (dragState.suppressClick) {
      window.setTimeout(() => {
        mobileNavDragRef.current.suppressClick = false;
        mobileNavDragRef.current.moved = false;
      }, 120);
    } else {
      mobileNavDragRef.current.moved = false;
    }
  };

  React.useEffect(() => {
    if (suppressQuerySyncRef.current) {
      suppressQuerySyncRef.current = false;
      return;
    }
    setSearchTerm(searchParams.get('q') || '');
  }, [searchParams]);

  // Load Search History and Trends
  React.useEffect(() => {
    const history = JSON.parse(localStorage.getItem('searchHistory') || '[]');
    setRecentSearches(history);

    const fetchTrends = async () => {
      try {
        const response = await axios.get('/api/search/trends');
        if (response.data.success) {
          setTrendingSearches(response.data.trends);
        }
      } catch (error) {
        console.error('Error fetching trends:', error);
      }
    };
    fetchTrends();
  }, []);

  // Close menus when clicking outside
  React.useEffect(() => {
    const handleClickOutside = (event) => {
      if (isUserMenuOpen && !event.target.closest('.user-menu-container')) {
        setIsUserMenuOpen(false);
      }
      
      const isDesktopClick = searchContainerRef.current && searchContainerRef.current.contains(event.target);
      const isMobileClick = mobileSearchRef.current && mobileSearchRef.current.contains(event.target);
      
      if (isSearchFocused && !isDesktopClick && !isMobileClick) {
        closeSearchInteractions();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isUserMenuOpen, isSearchFocused]);

  React.useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY || 0;
      setIsHeaderCompact(scrollY > 40);
      setIsHeaderPinned(scrollY > 0);
      if (!isNarrowViewport) {
        setIsSearchFocused(false);
        const activeElement = document.activeElement;
        if (activeElement instanceof HTMLElement) {
          const isDesktopSearchActive = searchContainerRef.current?.contains(activeElement);
          const isMobileSearchActive = mobileSearchRef.current?.contains(activeElement);
          if (isDesktopSearchActive || isMobileSearchActive) {
            activeElement.blur();
          }
        }
      }
      if (isNarrowViewport) {
        setIsHeaderOverlayHovered(false);
        const elapsedSinceOpaqueActivation = Date.now() - lastOpaqueActivationAtRef.current;
        if (isMobileTransparencyDismissed && elapsedSinceOpaqueActivation > 350) {
          setIsMobileTransparencyDismissed(false);
        }
      }
    };
    const handleResize = () => {
      if (pinnedHeaderRef.current) {
        setPinnedHeaderHeight(pinnedHeaderRef.current.offsetHeight);
      }
      if (pinnedNavRef.current) {
        setPinnedNavHeight(pinnedNavRef.current.offsetHeight);
      }
    };
    handleScroll();
    handleResize();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  }, [isNarrowViewport, isMobileTransparencyDismissed]);

  React.useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mediaQuery = window.matchMedia('(max-width: 767px)');
    const syncViewport = () => setIsNarrowViewport(mediaQuery.matches);
    syncViewport();
    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', syncViewport);
      return () => mediaQuery.removeEventListener('change', syncViewport);
    }
    mediaQuery.addListener(syncViewport);
    return () => mediaQuery.removeListener(syncViewport);
  }, []);
  React.useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const compactQuery = window.matchMedia('(max-width: 767px), ((max-width: 1023px) and (orientation: landscape))');
    const syncCompact = () => setIsCompactHeaderLayout(compactQuery.matches);
    syncCompact();
    if (typeof compactQuery.addEventListener === 'function') {
      compactQuery.addEventListener('change', syncCompact);
      return () => compactQuery.removeEventListener('change', syncCompact);
    }
    compactQuery.addListener(syncCompact);
    return () => compactQuery.removeListener(syncCompact);
  }, []);

  React.useEffect(() => {
    if (pinnedHeaderRef.current) {
      setPinnedHeaderHeight(pinnedHeaderRef.current.offsetHeight);
    }
    if (pinnedNavRef.current) {
      setPinnedNavHeight(pinnedNavRef.current.offsetHeight);
    }
  }, [isHeaderCompact, settings?.headerLogo, searchBarStyle.radius, searchBarStyle.borderWidth, settings?.navBackground, categories]);

  const sortedNavItems = React.useMemo(() => {
    const items = Array.isArray(settings?.navItems) ? settings.navItems : [];
    return [...items].sort((a, b) => (a.order || 0) - (b.order || 0));
  }, [settings?.navItems]);

  const productSuggestions = React.useMemo(() => {
    const normalizedTerm = normalizeSearchText(searchTerm, searchMatchingOptions);
    if (!normalizedTerm) return [];
    return (products || [])
      .filter((product) => {
        const name = String(product.name || '');
        const sku = String(product.sku || '');
        return matchesSearchText(name, normalizedTerm, searchMatchingOptions) || matchesSearchText(sku, normalizedTerm, searchMatchingOptions);
      })
      .slice(0, 6)
      .map((product) => {
        const promoPrice = product.promotionalPrice ?? product.promotional_price;
        const basePrice = product.price ?? 0;
        const images = Array.isArray(product.images) ? product.images : [];
        const detailedImages = Array.isArray(product.imagesDetailed) ? product.imagesDetailed : [];
        const detailedImage = detailedImages[0];
        const imageSource = product.imageThumb || product.image || detailedImage?.thumb_path || detailedImage?.url || detailedImage || images[0] || '';
        return {
          id: product.id,
          name: product.name || 'Produto',
          price: promoPrice ?? basePrice,
          originalPrice: promoPrice ? basePrice : null,
          image: imageSource
        };
      });
  }, [products, searchMatchingOptions, searchTerm]);

  const textSuggestions = React.useMemo(() => {
    const normalizedTerm = normalizeSearchText(searchTerm, searchMatchingOptions);
    if (!normalizedTerm) return [];
    const uniqueNames = [];
    const seen = new Set();
    (products || []).forEach((product) => {
      const name = String(product.name || '').trim();
      if (!name) return;
      if (!matchesSearchText(name, normalizedTerm, searchMatchingOptions)) return;
      const key = normalizeSearchText(name, searchMatchingOptions);
      if (seen.has(key)) return;
      seen.add(key);
      uniqueNames.push(name);
    });
    return uniqueNames.slice(0, 6);
  }, [products, searchMatchingOptions, searchTerm]);

  const handleProductSelect = (productId) => {
    navigate(`/produto/${productId}`);
    setSearchTerm('');
    suppressQuerySyncRef.current = true;
    closeSearchInteractions();
    setIsMobileMenuOpen(false);
  };

  const normalizeId = (value) => String(value || '').toLowerCase().trim();
  const normalizeCategoryKey = (value) => normalizeId(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '');
  const dedupeNavigationItems = (items) => {
    const seen = new Set();
    return (items || []).filter((item) => {
      const dedupeKey = [normalizeId(item?.id), normalizeCategoryKey(item?.label)].filter(Boolean).join('::');
      if (!dedupeKey) return true;
      if (seen.has(dedupeKey)) return false;
      seen.add(dedupeKey);
      return true;
    });
  };
  const getNavigationItemRenderKey = (item, index) => {
    const idPart = normalizeId(item?.id) || 'sem-id';
    const labelPart = normalizeCategoryKey(item?.label) || 'sem-label';
    return `nav-item-${idPart}-${labelPart}-${index}`;
  };
  const navHiddenIds = Array.isArray(settings?.navHiddenIds) ? settings.navHiddenIds : [];
  const navItems = Array.isArray(settings?.navItems) ? settings.navItems : [];
  const hiddenIds = new Set(navHiddenIds.map(normalizeId));
  const allCategories = categories || [];
  const publicCategories = allCategories.filter(isCategoryPublic);
  const restrictedCategoryIds = new Set(
    allCategories
      .filter((category) => !isCategoryPublic(category))
      .flatMap((category) => [
        normalizeId(category?.id),
        normalizeId(category?.slug),
        normalizeCategoryKey(category?.id),
        normalizeCategoryKey(category?.slug),
        normalizeCategoryKey(category?.name)
      ])
      .filter(Boolean)
  );
  const categoryByKey = allCategories.reduce((acc, category) => {
    const idKey = normalizeId(category?.id);
    const slugKey = normalizeId(category?.slug);
    if (idKey) acc.set(idKey, category);
    if (slugKey) acc.set(slugKey, category);
    return acc;
  }, new Map());

  // 1. Process configured items from settings
  const allConfiguredItems = sortedNavItems.map(item => {
    const iconValue = item.icon ? item.icon.trim() : '';
    const isUrl = iconValue && (iconValue.startsWith('http') || iconValue.startsWith('/'));
    const rawId = String(item.id || '').trim();
    const normalizedIdValue = normalizeId(rawId);
    const matchedCategory = normalizedIdValue ? categoryByKey.get(normalizedIdValue) || null : null;
    const normalizedId = matchedCategory ? matchedCategory.slug : rawId;
    const labelValue = item.label && item.label.trim()
      ? item.label.trim()
      : (matchedCategory ? matchedCategory.name.toUpperCase() : item.label);
      
    let safeLabel = labelValue;
    if (safeLabel) {
      try {
        safeLabel = decodeURIComponent(escape(safeLabel));
      } catch (e) {
        // use original
      }
    }
    
    let IconComponent = null;
    if (!isUrl) {
         const iconMap = {
            toys: Blocks, educational: Puzzle, music: Music, games: Dices, 
            furniture: Sofa, promotions: Percent, cars: Car, age: Baby,
            clothing: Gift, electronics: Headphones, accessories: Sparkles,
            default: Gift
        };
        IconComponent = iconMap[normalizedId] || iconMap[iconValue] || Blocks;
    }

    const resolvedIcon = isUrl ? resolveMediaUrl(iconValue) : iconValue;
    return {
      ...item,
      id: normalizedId,
      label: safeLabel,
      icon: resolvedIcon,
      enabled: item.enabled !== false,
      isUrl,
      IconComponent,
      _matchedCategory: matchedCategory || null
    };
  });

  const configuredItems = allConfiguredItems.filter((item) => {
    const itemIdKey = normalizeId(item.id);
    const itemIdLooseKey = normalizeCategoryKey(item.id);
    const itemLabelLooseKey = normalizeCategoryKey(item.label);
    if (restrictedCategoryIds.has(itemIdKey) || restrictedCategoryIds.has(itemIdLooseKey) || restrictedCategoryIds.has(itemLabelLooseKey)) return false;
    if (hiddenIds.has(normalizeId(item.id))) return false;
    if (item.enabled === false) return false;
    if (item._matchedCategory && !isCategoryPublic(item._matchedCategory)) return false;
    return true;
  }).map(({ _matchedCategory, ...item }) => item);

  // 2. Identify DB categories NOT in configured items
  const iconMapReference = {
      toys: Blocks, educational: Puzzle, music: Music, games: Dices, 
      furniture: Sofa, promotions: Percent, cars: Car, age: Baby,
      clothing: Gift, electronics: Headphones, accessories: Sparkles,
      default: Gift
  };

  const missingCategories = publicCategories.filter(cat => {
      // Check if category slug or id exists in configured items
      const catSlug = normalizeId(cat.slug);
      const catId = normalizeId(cat.id);
      
      return !allConfiguredItems.some(item => {
        const itemId = normalizeId(item.id);
        return itemId === catSlug || itemId === catId;
      }) && !hiddenIds.has(catSlug) && !hiddenIds.has(catId);
  }).map(cat => {
      let label = cat.name.toUpperCase();
      try {
        label = decodeURIComponent(escape(cat.name)).toUpperCase();
      } catch(e) {
        // If it's already correctly encoded or decode fails, just use original
      }
      return {
        label: label,
        id: cat.slug,
        icon: cat.slug,
        isUrl: false,
        IconComponent: iconMapReference[cat.slug] || iconMapReference.default
      };
  });

  const customNavPages = getVisibleCustomNavPages(customPages).map((page) => ({
    id: `custom-page-${page.slug}`,
    label: page.navLabel || page.title,
    icon: page.navIcon ? resolveMediaUrl(page.navIcon) : '',
    isUrl: Boolean(page.navIcon),
    IconComponent: page.navIcon ? null : FileText,
    kind: 'custom_page',
    path: getCustomPagePath(page.slug)
  }));

  // 3. Merge: Configured items first, then discovered public categories and custom pages.
  let navigationItems = dedupeNavigationItems([...configuredItems, ...missingCategories, ...customNavPages]);

  React.useEffect(() => {
    updateMobileNavUi();
    const rail = mobileNavRailRef.current;
    if (!rail) return undefined;

    const handleScroll = () => updateMobileNavUi();
    const handleResize = () => updateMobileNavUi();
    rail.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);

    const resizeObserver = typeof window.ResizeObserver !== 'undefined'
      ? new window.ResizeObserver(handleResize)
      : null;
    resizeObserver?.observe(rail);

    return () => {
      rail.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      resizeObserver?.disconnect();
    };
  }, [navigationItems.length, showNavIcons, showNavText, isCompactHeaderLayout]);

  const handleNavClick = (id, scrollToProducts = false) => {
    activateOpaqueHeader();
    if (location.pathname !== '/') {
      const normalizedId = String(id || '').trim();
      const targetSearch = normalizedId && normalizedId !== 'all'
        ? `?categoria=${encodeURIComponent(normalizedId)}`
        : '';
      navigate(
        {
          pathname: '/',
          search: targetSearch
        },
        normalizedId && normalizedId !== 'all'
          ? { state: { selectCategory: normalizedId } }
          : undefined
      );
    } else {
      if (onSelectCategory) {
        onSelectCategory(id, scrollToProducts);
      }
    }
    setIsMobileMenuOpen(false);
  };

  const handleNavItemClick = (item, scrollToProducts = false) => {
    if (item?.kind === 'custom_page' && item?.path) {
      activateOpaqueHeader();
      navigate(item.path);
      setIsMobileMenuOpen(false);
      return;
    }

    handleNavClick(item?.id, scrollToProducts);
  };

  const resetSearch = () => {
    closeSearchInteractions();
    setSearchTerm('');
    if (location.pathname !== '/' || location.search) {
      suppressQuerySyncRef.current = true;
      navigate(
        { pathname: '/', search: '' },
        { state: { scrollToTopHome: true } }
      );
    } else {
      const header = document.getElementById('main-header');
      if (header) {
        header.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      handleNavClick('all', false);
    }
  };

  const handleSearch = (termOrEvent) => {
    const termToSearch = typeof termOrEvent === 'string' ? termOrEvent : searchTerm;

    if (termToSearch.trim()) {
      // Save to history
      const newHistory = [termToSearch.trim(), ...recentSearches.filter(t => t !== termToSearch.trim())].slice(0, 5);
      setRecentSearches(newHistory);
      localStorage.setItem('searchHistory', JSON.stringify(newHistory));

      navigate(`/?q=${encodeURIComponent(termToSearch.trim())}`);
      setSearchTerm(termToSearch.trim());
      setIsMobileMenuOpen(false);
      closeSearchInteractions();
      
      // Scroll to products section if on home page
      setTimeout(() => {
          const productsSection = document.getElementById('products');
          if (productsSection) {
            productsSection.scrollIntoView({ behavior: 'smooth' });
          }
      }, 100);
    } else {
      resetSearch();
      setIsMobileMenuOpen(false);
    }
  };

  const clearSearchHistory = () => {
    setRecentSearches([]);
    localStorage.removeItem('searchHistory');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const hasSearchTerm = searchTerm.trim().length > 0;

  const getFriezeStyle = () => {
    const frieze = settings?.headerFrieze;
    const height = frieze?.height ? `${frieze.height}px` : '4px';

    if (!frieze) {
      return { backgroundImage: 'linear-gradient(90deg, #d97706, #fcd34d, #d97706)', height };
    }
    if (frieze.enabled === false) {
      return { display: 'none' };
    }
    
    let style = { height };

    if (frieze.type === 'solid') {
      style.backgroundColor = frieze.solid || '#d97706';
    } else {
      style.backgroundImage = `linear-gradient(90deg, ${frieze.gradientFrom || '#d97706'}, ${frieze.gradientTo || '#fcd34d'})`;
    }
    return style;
  };
  const friezeStyle = getFriezeStyle();
  const transparentHeaderLayerStyle = {
    backgroundColor: `rgba(17, 24, 39, ${transparentHeaderAlpha})`,
    backdropFilter: `blur(${transparentHeaderBlurPx}px)`,
    WebkitBackdropFilter: `blur(${transparentHeaderBlurPx}px)`
  };

  const getMainHeaderBackgroundStyle = () => {
    if (isHeroHeaderTransparentState) return transparentHeaderLayerStyle;
    const bg = settings?.headerBackground;
    if (!bg) {
      return { backgroundImage: 'linear-gradient(90deg, #ec4899, #f97316, #eab308)' };
    }
    if (typeof bg === 'string') {
      return { backgroundImage: `url(${resolveMediaUrl(bg)})`, backgroundSize: 'cover', backgroundPosition: 'center' };
    }
    if (bg.type === 'solid') {
      return { backgroundColor: bg.solid || '#f97316' };
    }
    if (bg.type === 'gradient') {
      return { backgroundImage: `linear-gradient(90deg, ${bg.gradientFrom || '#ec4899'}, ${bg.gradientTo || '#eab308'})` };
    }
    if (bg.type === 'image' && bg.image) {
      return { backgroundImage: `url(${resolveMediaUrl(bg.image)})`, backgroundSize: 'cover', backgroundPosition: 'center' };
    }
    return { backgroundImage: 'linear-gradient(90deg, #ec4899, #f97316, #eab308)' };
  };

  const getNavHeaderBackgroundStyle = () => {
    if (isHeroHeaderTransparentState) return transparentHeaderLayerStyle;
    const bg = settings?.navBackground;
    if (!bg) {
      return { backgroundImage: 'linear-gradient(90deg, #dc2626, #ea580c)' };
    }
    if (typeof bg === 'string') {
      return { backgroundImage: `url(${resolveMediaUrl(bg)})`, backgroundSize: 'cover', backgroundPosition: 'center' };
    }
    if (bg.type === 'solid') {
      return { backgroundColor: bg.solid || '#dc2626' };
    }
    if (bg.type === 'gradient') {
      return { backgroundImage: `linear-gradient(90deg, ${bg.gradientFrom || '#dc2626'}, ${bg.gradientTo || '#f97316'})` };
    }
    if (bg.type === 'image' && bg.image) {
      return { backgroundImage: `url(${resolveMediaUrl(bg.image)})`, backgroundSize: 'cover', backgroundPosition: 'center' };
    }
    return { backgroundImage: 'linear-gradient(90deg, #dc2626, #ea580c)' };
  };

  return (
    <>
      <SidebarMenu 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)} 
        onSelectCategory={handleNavItemClick}
      />
      
      <header
        id="main-header"
        className={`${shouldOverlayHeaderPosition ? 'absolute top-0 left-0 right-0' : 'relative'} z-50 flex flex-col transition-shadow duration-300 ${isHeroHeaderTransparentState ? 'shadow-none' : 'shadow-xl'}`}
        onMouseEnter={() => shouldUseOverlayHoverInteractions && setIsHeaderOverlayHovered(true)}
        onMouseLeave={() => shouldUseOverlayHoverInteractions && setIsHeaderOverlayHovered(false)}
        onFocusCapture={() => {
          if (shouldUseOverlayHoverInteractions) setIsHeaderOverlayHovered(true);
        }}
        onBlurCapture={(event) => {
          if (shouldUseOverlayHoverInteractions && !event.currentTarget.contains(event.relatedTarget)) {
            setIsHeaderOverlayHovered(false);
          }
        }}
      >
        <TopBar />

        {shouldPinMainHeader ? (
          <div aria-hidden="true" style={{ height: `${pinnedHeaderHeight}px` }} />
        ) : null}
        {shouldPinNavBar ? (
          <div aria-hidden="true" style={{ height: `${pinnedNavHeight}px` }} />
        ) : null}

        <div
          ref={pinnedHeaderRef}
          className={`${shouldPinMainHeader ? 'fixed top-0 left-0 right-0 z-[95]' : 'relative z-[90]'} transition-all duration-300`}
        >
          {/* 2. Main Header (Gradient Background) */}
          <div 
            className="relative pt-0 z-[70] overflow-visible transition-all duration-300"
            style={getMainHeaderBackgroundStyle()}
          >
          {/* Sparkles Effect Overlay */}
          {headerStarsEffect.enabled && !isHeroHeaderTransparentState && (
             <div 
               className="absolute inset-0 pointer-events-none z-0"
               style={{
                 backgroundImage: `url('${resolveMediaUrl(headerStarsEffect.image)}')`,
                 opacity: headerStarsEffect.opacity / 100,
                 animation: `pulse ${headerStarsEffect.animationSpeed === 'slow' ? '4s' : headerStarsEffect.animationSpeed === 'fast' ? '1s' : '2s'} cubic-bezier(0.4, 0, 0.6, 1) infinite`
               }}
             ></div>
          )}
          
          <div className="w-full max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="flex items-center justify-between gap-2 md:gap-6" style={{ height: `${mainMenuHeightPx}px` }}>
              
              {/* Logo */}
              <motion.div 
                className="flex-shrink-0 z-30 relative h-full flex items-start"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onHoverStart={() => setIsLogoHovered(true)}
                onHoverEnd={() => setIsLogoHovered(false)}
                onFocusCapture={() => setIsLogoHovered(true)}
                onBlurCapture={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) {
                    setIsLogoHovered(false);
                  }
                }}
              >
                <button
                  className="relative inline-flex overflow-visible"
                  onClick={() => {
                  resetSearch();
                  }}
                >
                  {settings?.headerLogo && (
                    <>
                      <img 
                        src={resolveMediaUrl(settings.headerLogo)}
                        alt={settings?.siteName || 'Artesão Conectado'}
                        className="w-auto object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.3)] filter brightness-110 transition-all duration-300"
                        style={{ height: `${logoRenderHeightPx}px` }}
                        draggable={false}
                        onDragStart={(e) => e.preventDefault()}
                        onLoad={(e) => {
                          if (e.target.offsetWidth > 0) {
                            setActualLogoWidth(e.target.offsetWidth);
                          }
                        }}
                      />
                      <AnimatePresence>
                        {isLogoEffectPlaying && headerStarsEffect.logoSparklesEnabled && (
                          <div className="pointer-events-none absolute inset-0 z-10">
                            {logoSparkles.map((sparkle) => (
                              <motion.span
                                key={sparkle.id}
                                className="absolute"
                                style={{ top: sparkle.top, left: sparkle.left }}
                                initial={{ opacity: 0, scale: 0.55, rotate: -4 }}
                                animate={{
                                  opacity: [0, 0.95, 0.3, 1, 0],
                                  scale: [0.55, 1.08, 0.78, 1.12, 0.62],
                                  x: [0, sparkle.driftX, -sparkle.driftX * 0.35, 0],
                                  y: [0, sparkle.driftY, -sparkle.driftY * 0.4, 0],
                                  rotate: [0, sparkle.rotate, -sparkle.rotate * 0.55, 0]
                                }}
                                whileHover={{ scale: 1.16 }}
                                exit={{ opacity: 0, scale: 0.45 }}
                                transition={{
                                  duration: sparkle.duration,
                                  delay: sparkle.delay,
                                  repeat: Infinity,
                                  repeatType: 'loop',
                                  ease: [0.2, 0.8, 0.2, 1]
                                }}
                              >
                                <span
                                  className="relative block"
                                  style={{
                                    width: `${sparkle.size}px`,
                                    height: `${sparkle.size}px`,
                                    filter: `drop-shadow(0 0 ${Math.max(4, Math.round(6 * logoSparklesIntensityFactor))}px rgba(255, 159, 67, ${Math.min(0.9, 0.56 + (logoSparklesIntensityFactor * 0.2))})) drop-shadow(0 0 ${Math.max(8, Math.round(12 * logoSparklesIntensityFactor))}px rgba(255, 204, 102, ${Math.min(0.75, 0.33 + (logoSparklesIntensityFactor * 0.2))}))`,
                                    transform: 'translate(-50%, -50%)'
                                  }}
                                >
                                  <span
                                    className="absolute left-1/2 top-1/2 rounded-full"
                                    style={{
                                      width: `${Math.max(2, Math.round(sparkle.size * 0.2))}px`,
                                      height: `${Math.max(2, Math.round(sparkle.size * 0.2))}px`,
                                      transform: 'translate(-50%, -50%)',
                                      background: 'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(255,236,196,0.95) 45%, rgba(255,177,92,0.65) 75%, rgba(255,142,44,0) 100%)'
                                    }}
                                  />
                                  <span
                                    className="absolute left-1/2 top-1/2 rounded-full"
                                    style={{
                                      width: `${Math.max(8, Math.round(sparkle.size * 1.8))}px`,
                                      height: '1px',
                                      transform: 'translate(-50%, -50%)',
                                      background: 'linear-gradient(90deg, rgba(255,128,24,0) 0%, rgba(255,170,92,0.95) 42%, rgba(255,255,255,1) 50%, rgba(255,170,92,0.95) 58%, rgba(255,128,24,0) 100%)'
                                    }}
                                  />
                                  <span
                                    className="absolute left-1/2 top-1/2 rounded-full"
                                    style={{
                                      width: '1px',
                                      height: `${Math.max(8, Math.round(sparkle.size * 1.8))}px`,
                                      transform: 'translate(-50%, -50%)',
                                      background: 'linear-gradient(180deg, rgba(255,128,24,0) 0%, rgba(255,170,92,0.95) 42%, rgba(255,255,255,1) 50%, rgba(255,170,92,0.95) 58%, rgba(255,128,24,0) 100%)'
                                    }}
                                  />
                                </span>
                              </motion.span>
                            ))}
                          </div>
                        )}
                      </AnimatePresence>
                    </>
                  )}
                </button>
              </motion.div>

              {/* Search Bar (Desktop) */}
              <div className="hidden md:flex [@media(max-width:1023px)_and_(orientation:landscape)]:hidden flex-1 items-center z-50">
                <div
                  ref={searchContainerRef}
                  className="relative flex-1 group transition-transform duration-200"
                  style={{ transform: `scale(${searchBarWrapperScale})` }}
                  onMouseEnter={() => setIsSearchHovered(true)}
                  onMouseLeave={() => setIsSearchHovered(false)}
                >
                  <div
                    className="absolute -inset-0.5 rounded-full blur transition-opacity duration-300"
                    style={{ ...searchBarGlowStyle, opacity: searchBarGlowOpacity }}
                  ></div>
                  <div
                    className="relative flex items-center p-1 h-14 z-20 transition-shadow duration-300"
                    style={effectiveSearchContainerStyle}
                  >
                    {searchTerm && (
                      <button
                        onClick={() => {
                          resetSearch();
                          const input = document.querySelector('input[name="desktop-search"]');
                          if (input) input.focus();
                        }}
                        className="absolute left-4 z-10 p-1 text-gray-400 hover:text-theme-primary transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                    <input
                      name="desktop-search"
                      type="text"
                      placeholder={searchBarStyle.placeholderText}
                      className={`flex-1 w-full min-w-0 h-full ${searchTerm ? 'pl-12' : 'pl-6'} pr-16 bg-transparent focus:outline-none placeholder:text-[color:var(--search-placeholder)] font-medium text-lg transition-all duration-200`}
                      style={{
                        color: effectiveSearchTextColor,
                        '--search-placeholder': effectiveSearchPlaceholderColor
                      }}
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      onFocus={() => {
                        activateOpaqueHeader();
                        setIsSearchFocused(true);
                      }}
                      onKeyDown={handleKeyDown}
                      autoComplete="off"
                    />
                    <div className="absolute right-2 top-0 bottom-0 flex items-center justify-center z-30">
                      <button 
                        onClick={handleSearch}
                        onMouseEnter={() => setIsSearchButtonHovered(true)}
                        onMouseLeave={() => {
                          setIsSearchButtonHovered(false);
                          setIsSearchButtonActive(false);
                        }}
                        onMouseDown={() => setIsSearchButtonActive(true)}
                        onMouseUp={() => setIsSearchButtonActive(false)}
                        className="relative p-2 rounded-full text-white transition-all duration-300 border-2 group/search overflow-hidden shrink-0"
                        style={effectiveSearchButtonStyle}
                      >
                        {/* Modern Futuristic Hover Effect for Search */}
                        {searchBarStyle.buttonShimmer && (
                          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full group-hover/search:animate-[shimmer_1.5s_infinite] z-0"></div>
                        )}
                        <div className="absolute inset-0 opacity-0 group-hover/search:opacity-100 transition-opacity duration-300 z-0" style={{ backgroundColor: hexToRgba(searchBarStyle.buttonFrom, 0.25) }}></div>
                        
                        <div className="relative z-10 flex items-center justify-center">
                          <div className="absolute inset-0 blur-lg rounded-full scale-0 group-hover/search:scale-150 transition-transform duration-300" style={{ backgroundColor: hexToRgba(searchBarStyle.buttonTo, 0.2) }}></div>
                          <Search className="w-6 h-6 drop-shadow-sm group-hover/search:scale-110 transition-transform duration-300" style={{ color: effectiveSearchIconColor }} />
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Search Autocomplete Dropdown */}
                  <AnimatePresence>
                    {isSearchFocused && ((hasSearchTerm && (productSuggestions.length > 0 || textSuggestions.length > 0)) || (!hasSearchTerm && (recentSearches.length > 0 || trendingSearches.length > 0))) && (
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                        className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-[200]"
                      >
                        <div className={`p-4 ${productSuggestions.length > 0 ? 'grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-4' : 'grid grid-cols-1 gap-4'}`}>
                          <div className="space-y-4">
                            {hasSearchTerm && textSuggestions.length > 0 && (
                              <div>
                                <h3 className="text-lg font-semibold text-gray-700 tracking-wide mb-2 flex items-center gap-2 px-2" style={titleFontStyle}>
                                  Sugestões
                                </h3>
                                <div className="space-y-1">
                                  {textSuggestions.map((term, index) => (
                                    <button
                                      key={`sugg-${index}`}
                                      onClick={() => handleSearch(term)}
                                      className="w-full text-left px-3 py-2 text-sm text-gray-600 hover:bg-primary-50 hover:text-primary rounded-lg transition-colors flex items-center justify-between group/item"
                                    >
                                      <span className="font-medium">{term}</span>
                                      <div className="opacity-0 group-hover/item:opacity-100 transition-opacity text-icon">
                                        <Search className="w-3 h-3" />
                                      </div>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}

                            {!hasSearchTerm && recentSearches.length > 0 && (
                              <div>
                                <div className="flex items-center justify-between px-2 mb-2">
                                  <h3 className="text-lg font-semibold text-gray-700 tracking-wide flex items-center gap-2" style={titleFontStyle}>
                                    <Clock className="w-3 h-3" /> histórico
                                  </h3>
                                  <button
                                    onClick={clearSearchHistory}
                                    className="text-xs font-semibold text-theme-primary hover:text-theme-primary-dark transition-colors"
                                  >
                                    limpar histórico
                                  </button>
                                </div>
                                <div className="space-y-1">
                                  {recentSearches.map((term, index) => (
                                    <button
                                      key={`hist-${index}`}
                                      onClick={() => handleSearch(term)}
                                      className="w-full text-left px-3 py-2 text-sm text-gray-600 hover:bg-theme-primary/10 hover:text-theme-primary rounded-lg transition-colors flex items-center justify-between group/item"
                                    >
                                      <span className="font-medium">{term}</span>
                                      <div className="opacity-0 group-hover/item:opacity-100 transition-opacity text-theme-primary/60">
                                        <Search className="w-3 h-3" />
                                      </div>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}

                            {!hasSearchTerm && trendingSearches.length > 0 && (
                              <div>
                                <h3 className="text-lg font-semibold text-gray-700 tracking-wide mb-2 flex items-center gap-2 px-2" style={titleFontStyle}>
                                  <TrendingUp className="w-3 h-3" /> Em Alta
                                </h3>
                                <div className="space-y-1">
                                  {trendingSearches.map((trend, index) => (
                                    <button
                                      key={`trend-${index}`}
                                      onClick={() => handleSearch(trend.term)}
                                      className="w-full text-left px-3 py-2 text-sm text-gray-600 hover:bg-primary-50 hover:text-primary rounded-lg transition-colors flex items-center justify-between group/item"
                                    >
                                      <div className="flex items-center gap-3">
                                        <span className="w-5 h-5 flex items-center justify-center text-[10px] font-bold rounded-full bg-primary text-white">
                                          {index + 1}
                                        </span>
                                        <span className="font-medium">{trend.term}</span>
                                      </div>
                                      <div className="opacity-0 group-hover/item:opacity-100 transition-opacity text-yellow-500">
                                        <TrendingUp className="w-3 h-3" />
                                      </div>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>

                          {productSuggestions.length > 0 && (
                            <div>
                              <h3 className="text-lg font-semibold text-gray-700 tracking-wide mb-2 flex items-center gap-2 px-2" style={titleFontStyle}>
                                Produtos sugeridos
                              </h3>
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                {productSuggestions.map((product) => (
                                  <button
                                    key={`prod-${product.id}`}
                                    onClick={() => handleProductSelect(product.id)}
                                    className="w-full text-left p-3 bg-gray-50 hover:bg-theme-primary/10 rounded-xl transition-colors border border-gray-100 hover:border-theme-primary/30"
                                  >
                                    <div className="flex flex-col gap-3">
                                      <div className="w-full h-36 bg-white rounded-lg border border-gray-100 flex items-center justify-center overflow-hidden">
                                        {product.image ? (
                                          <img
                                            src={resolveMediaUrl(product.image)}
                                            alt={product.name}
                                            className="w-full h-full object-contain"
                                            loading="lazy"
                                          />
                                        ) : (
                                          <div className="w-full h-full bg-gray-100" />
                                        )}
                                      </div>
                                      <div className="min-w-0">
                                        <p className="text-sm font-semibold text-gray-800 line-clamp-2 min-h-[2.5rem]">
                                          {product.name}
                                        </p>
                                        <div className="mt-2 flex items-center gap-2">
                                          {product.originalPrice ? (
                                            <span className="text-xs text-gray-400 line-through">
                                              {formatCurrency(product.originalPrice)}
                                            </span>
                                          ) : null}
                                          <span className="text-sm font-bold text-theme-primary">
                                            {formatCurrency(product.price)}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Mobile Actions */}
              <div className="flex md:hidden min-w-0 items-center gap-1 z-50">
                {/* User Account (Mobile) */}
                <div className="relative min-w-0 flex-1 max-w-[190px]">
                  <button
                    type="button"
                    className={`relative group flex w-full min-w-0 items-center cursor-pointer rounded-md bg-transparent hover:bg-white/10 hover:rounded-xl px-3 py-1.5 transition-all duration-200 ${
                      user ? 'justify-between' : 'min-w-[108px]'
                    }`}
                    onClick={handleAccountClick}
                  >
                    <div className={`relative z-10 flex min-w-0 items-center gap-2 font-semibold text-base ${headerButtonsColor ? '' : 'text-white'}`} style={headerButtonsStyle}>
                      <User className="w-6 h-6 shrink-0" />
                      {user ? (
                        <span className="min-w-0 flex-1 leading-tight">
                          <span className={`block text-[11px] font-semibold uppercase tracking-[0.08em] ${headerButtonsColor ? 'opacity-80' : 'text-white/80'}`}>Olá</span>
                          <span className={`block truncate text-[15px] font-semibold ${headerButtonsColor ? '' : 'text-white'}`}>{userDisplayName}</span>
                        </span>
                      ) : (
                        <span className="min-w-0 flex-1 truncate">Entrar</span>
                      )}
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform duration-200 ${isUserMenuOpen ? 'rotate-180' : 'rotate-0'}`}
                      />
                    </div>
                  </button>
                  <AnimatePresence>
                    {isUserMenuOpen && user && (
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                        className="absolute top-full right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border border-gray-100 z-50"
                      >
                        <div className="absolute -top-2 right-3 w-4 h-4 bg-white rotate-45 border-t border-l border-gray-100 z-50"></div>
                        <div className="relative z-10 flex flex-col p-2 gap-1">
                           <button
                             onClick={() => {
                               navigate('/minha-conta');
                               setIsUserMenuOpen(false);
                             }}
                             className="w-full text-left px-4 py-2.5 text-sm font-bold text-white bg-theme-primary hover:bg-theme-primary-dark rounded-lg transition-colors flex items-center justify-center shadow-sm"
                           >
                             Minha Conta
                           </button>
                           <div className="h-px bg-gray-100 my-1"></div>
                           <button
                             onClick={() => {
                               onLogout();
                               setIsUserMenuOpen(false);
                             }}
                             className="w-full text-left px-4 py-2.5 text-sm font-medium text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors flex items-center justify-center border border-gray-200"
                           >
                             Sair
                           </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {showCartButton ? (
                  <>
                    {/* Vertical Separator */}
                    <div className="h-6 w-px shrink-0 bg-white/30 mx-1"></div>

                    <Button
                      variant="ghost"
                      onClick={onCartClick}
                      className="relative group shrink-0 flex items-center gap-2 text-white hover:bg-white/10 rounded-xl px-1 py-1 h-auto overflow-visible transition-all duration-300 max-[380px]:gap-0 max-[380px]:px-0.5"
                    >
                      {homeButtonEffectsNodes}
                      <div className="relative shrink-0">
                        {renderCartButtonIcon('group-hover:text-yellow-100 group-active:text-yellow-100 transition-colors duration-300')}
                        {cartItemsCount > 0 && (
                          <span className="absolute -top-1 -right-1 w-4 h-4 bg-theme-accent text-theme-accent-foreground text-[9px] font-bold rounded-full flex items-center justify-center border border-white z-20">
                            {cartItemsCount}
                          </span>
                        )}
                      </div>
                    </Button>
                  </>
                ) : null}
              </div>

              {/* Desktop Actions Section (Support, Account, Cart) */}
              <div className="hidden md:flex items-center gap-2 xl:gap-4">
                


                {/* Account */}
                <div
                  className="user-menu-container relative"
                  onMouseEnter={() => setIsUserMenuOpen(true)}
                  onMouseLeave={() => setIsUserMenuOpen(false)}
                >
                  <button
                    type="button"
                    className={`relative group flex items-center cursor-pointer rounded-md bg-transparent hover:bg-white/10 hover:rounded-xl px-3 py-1.5 h-10 transition-all duration-200 ${
                      user ? 'min-w-[190px] justify-between' : 'min-w-[108px]'
                    }`}
                    onClick={() => {
                      if (!user) {
                        navigateToLoginTop();
                      }
                    }}
                  >
                    <div className={`relative z-10 flex items-center gap-2 font-semibold text-base ${headerButtonsColor ? '' : 'text-white'}`} style={headerButtonsStyle}>
                      <User className="w-6 h-6" />
                      <span className="truncate max-w-[150px]">{user ? `Olá, ${userDisplayName}` : 'Entrar'}</span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-200 ${isUserMenuOpen ? 'rotate-180' : 'rotate-0'}`}
                      />
                    </div>
                  </button>

                  {/* User Dropdown Menu */}
                  <AnimatePresence>
                    {isUserMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                        className="absolute top-full right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-gray-100 z-50 overflow-hidden"
                      >
                        {/* Little triangle arrow pointing up */}
                        <div className="absolute -top-2 right-6 w-4 h-4 bg-white rotate-45 border-t border-l border-gray-100 z-50"></div>
                        
                        <div className="relative z-10">
                          {user ? (
                            <>
                              <div className="px-4 py-4 border-b border-gray-100 flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full border-2 border-theme-primary text-theme-primary font-bold flex items-center justify-center">
                                  {userInitials}
                                </div>
                                <p className="text-gray-900 font-semibold truncate">{userDisplayName}</p>
                              </div>

                              <div className="p-2 space-y-1">
                                <button
                                  onClick={() => {
                                    navigate('/minha-conta?tab=artisan');
                                    setIsUserMenuOpen(false);
                                  }}
                                  className="w-full text-left px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-lg transition-colors flex items-center gap-2"
                                >
                                  <User className="w-4 h-4 text-theme-primary" />
                                  Meus Dados
                                </button>
                                {showUserMenuOptions && (
                                  <>
                                    <button
                                      onClick={() => {
                                        navigate('/minha-conta?tab=orders');
                                        setIsUserMenuOpen(false);
                                      }}
                                      className="w-full text-left px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-lg transition-colors flex items-center gap-2"
                                    >
                                      <Package className="w-4 h-4 text-theme-primary" />
                                      Meus Pedidos
                                    </button>
                                    <button
                                      onClick={() => {
                                        navigate('/minha-conta?tab=wishlist');
                                        setIsUserMenuOpen(false);
                                      }}
                                      className="w-full text-left px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-lg transition-colors flex items-center gap-2"
                                    >
                                      <Heart className="w-4 h-4 text-theme-primary" />
                                      Favoritos
                                    </button>
                                  </>
                                )}
                              </div>

                              <div className="border-t border-gray-100 px-4 py-3 text-sm text-gray-700">
                                Não é {userDisplayName.split(' ')[0] || 'você'}?{' '}
                                <button
                                  onClick={() => {
                                    onLogout();
                                    setIsUserMenuOpen(false);
                                  }}
                                  className="font-semibold text-theme-primary hover:underline"
                                >
                                  Sair
                                </button>
                              </div>
                            </>
                          ) : (
                            <div>
                              <div className="p-3 border-b border-gray-100">
                                <button
                                  onClick={() => {
                                    navigateToLoginTop();
                                  }}
                                  className="w-full text-center px-4 py-3 text-base font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-md transition-colors"
                                >
                                  Acessar minha conta
                                </button>
                                <p className="mt-3 text-base text-gray-800">
                                  Não tem conta?{' '}
                                  <button
                                    onClick={() => {
                                      navigate('/cadastro');
                                      setIsUserMenuOpen(false);
                                    }}
                                    className="font-semibold text-indigo-700 hover:underline"
                                  >
                                    Cadastrar.
                                  </button>
                                </p>
                              </div>

                              <div className="p-2 space-y-1">
                                <button
                                  onClick={() => {
                                    navigateToLoginTop();
                                  }}
                                  className="w-full text-left px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-lg transition-colors flex items-center gap-2"
                                >
                                  <User className="w-4 h-4 text-theme-primary" />
                                  Meus Dados
                                </button>
                                {showUserMenuOptions && (
                                  <>
                                    <button
                                      onClick={() => {
                                        navigateToLoginTop();
                                      }}
                                      className="w-full text-left px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-lg transition-colors flex items-center gap-2"
                                    >
                                      <Package className="w-4 h-4 text-theme-primary" />
                                      Meus Pedidos
                                    </button>
                                    <button
                                      onClick={() => {
                                        navigateToLoginTop();
                                      }}
                                      className="w-full text-left px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-lg transition-colors flex items-center gap-2"
                                    >
                                      <Heart className="w-4 h-4 text-theme-primary" />
                                      Favoritos
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Vertical Separator */}
                <div className="h-8 w-px bg-white/30 mx-1"></div>

                {/* Cart */}
                {showCartButton && (
                  <Button
                    variant="ghost"
                    className="relative group flex items-center gap-3 hover:bg-white/10 rounded-xl px-4 py-2 h-auto overflow-visible transition-all duration-300" 
                    onClick={onCartClick}
                  >
                  {homeButtonEffectsNodes}

                  <div className="relative z-10 group-hover:-translate-y-1 transition-transform duration-300">
                    <div className="relative">
                      <div className="absolute inset-0 bg-yellow-400/30 blur-xl rounded-full scale-0 group-hover:scale-150 transition-transform duration-300"></div>
                      {renderCartButtonIcon('group-hover:text-yellow-100 transition-colors duration-300')}
                      {cartItemsCount > 0 && (
                        <motion.span
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="absolute -top-2 -right-2 w-6 h-6 bg-theme-accent text-theme-accent-foreground text-xs font-bold rounded-full flex items-center justify-center shadow border-2 border-theme-primary z-20"
                        >
                          {cartItemsCount}
                        </motion.span>
                      )}
                    </div>
                  </div>
                  {shouldShowCartLabel ? (
                    <div 
                      className={`flex flex-col items-start leading-tight relative z-10 group-hover:text-yellow-200 transition-colors duration-300 ${headerButtonsColor ? '' : 'text-white'}`}
                      style={headerButtonsStyle}
                    >
                      <span className="text-xs font-normal">{cartTopText}</span>
                      {cartBottomText ? <span className="text-base font-bold">{cartBottomText}</span> : null}
                    </div>
                  ) : null}

                  {cartItemsCount === 0 && (
                    <div className="hidden md:block absolute top-full right-0 mt-2 w-[280px] max-w-[82vw] p-4 rounded-xl bg-white border border-gray-200 shadow-2xl opacity-0 translate-y-1 pointer-events-none group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 z-[120]">
                      <div className="flex flex-col items-center text-center">
                        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-gray-100 to-primary-50 flex items-center justify-center mb-3">
                          {hasCustomCartEmptyIcon ? (
                            <img
                              src={resolveMediaUrl(cartEmptyIconUrl)}
                              alt=""
                              className="w-11 h-11 object-contain"
                              loading="lazy"
                            />
                          ) : (
                            <ShoppingBag className="w-10 h-10 text-primary" />
                          )}
                        </div>
                        <h4 className="text-xl font-black text-gray-900 leading-tight">{cartEmptyTitle}</h4>
                        <p className="text-base text-gray-700 mt-2 leading-snug">{cartEmptyMessage}</p>
                        <span className="mt-4 inline-flex items-center justify-center rounded-md border border-primary px-4 py-2 text-sm font-semibold text-primary">
                          {cartEmptyCtaLabel}
                        </span>
                      </div>
                    </div>
                  )}
                </Button>
                )}
              </div>
            </div>

          </div>
        </div>
        </div>

        <div
          ref={pinnedNavRef}
          className={`flex flex-col -mt-px ${shouldPinNavBar ? 'fixed left-0 right-0 z-[94]' : 'relative'}`}
          style={shouldPinNavBar ? { top: `${pinnedHeaderHeight}px` } : undefined}
        >
            <div className="md:hidden [@media(max-width:1023px)_and_(orientation:landscape)]:!block pt-0 pb-0 order-1 [@media(max-width:767px)_and_(orientation:landscape)]:order-2">
              <div className="w-full">
                  <div ref={mobileSearchRef} className="relative z-50">
                    <input
                      type="text"
                      placeholder={searchBarStyle.placeholderText}
                      className="w-full h-10 pl-4 pr-10 bg-transparent focus:outline-none placeholder:text-[color:var(--search-placeholder)]"
                      style={{
                        color: effectiveSearchTextColor,
                        '--search-placeholder': effectiveSearchPlaceholderColor,
                        ...mobileSearchContainerStyle
                      }}
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      onFocus={() => {
                        activateOpaqueHeader();
                        setIsSearchFocused(true);
                      }}
                      onKeyDown={handleKeyDown}
                      autoComplete="off"
                    />
                    <button 
                      onClick={handleSearch}
                      className="absolute right-1 top-1/2 p-2 rounded-md text-white border-2 group/search overflow-hidden transition-transform duration-200"
                      style={mobileSearchButtonStyle}
                    >
                      {searchBarStyle.buttonShimmer && (
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full group-hover/search:animate-[shimmer_1.5s_infinite] z-0"></div>
                      )}
                      <div className="relative z-10 flex items-center justify-center">
                        <Search className="w-5 h-5" style={{ color: effectiveSearchIconColor }} />
                      </div>
                    </button>

                    {/* Mobile Dropdown */}
                    <AnimatePresence>
                      {isSearchFocused && ((hasSearchTerm && (productSuggestions.length > 0 || textSuggestions.length > 0)) || (!hasSearchTerm && (recentSearches.length > 0 || trendingSearches.length > 0))) && (
                        <motion.div
                          initial={{ opacity: 0, y: 5 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 5 }}
                          className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50"
                        >
                           <div className="p-4 grid grid-cols-1 gap-4 max-h-[60vh] overflow-y-auto">
                              {productSuggestions.length > 0 && (
                                <div>
                                  <h3 className="text-lg font-semibold text-gray-700 tracking-wide mb-2 flex items-center gap-2 px-2" style={titleFontStyle}>
                                    Produtos sugeridos
                                  </h3>
                                  <div className="space-y-2">
                                    {productSuggestions.map((product) => (
                                      <button
                                        key={`m-prod-${product.id}`}
                                        onClick={() => handleProductSelect(product.id)}
                                        className="w-full text-left p-3 bg-gray-50 hover:bg-theme-primary/10 rounded-xl transition-colors border border-gray-100 hover:border-theme-primary/30"
                                      >
                                        <div className="flex flex-col gap-3">
                                          <div className="w-full h-32 bg-white rounded-lg border border-gray-100 flex items-center justify-center overflow-hidden">
                                            {product.image ? (
                                              <img
                                                src={resolveMediaUrl(product.image)}
                                                alt={product.name}
                                                className="w-full h-full object-contain"
                                                loading="lazy"
                                              />
                                            ) : (
                                              <div className="w-full h-full bg-gray-100" />
                                            )}
                                          </div>
                                          <div className="min-w-0">
                                            <p className="text-sm font-semibold text-gray-800 line-clamp-2 min-h-[2.5rem]">
                                              {product.name}
                                            </p>
                                            <div className="mt-2 flex items-center gap-2">
                                              {product.originalPrice ? (
                                                <span className="text-xs text-gray-400 line-through">
                                                  {formatCurrency(product.originalPrice)}
                                                </span>
                                              ) : null}
                                              <span className="text-sm font-bold text-theme-primary">
                                                {formatCurrency(product.price)}
                                              </span>
                                            </div>
                                          </div>
                                        </div>
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {hasSearchTerm && textSuggestions.length > 0 && (
                                <div>
                                  <h3 className="text-lg font-semibold text-gray-700 tracking-wide mb-2 flex items-center gap-2 px-2" style={titleFontStyle}>
                                    Sugestões
                                  </h3>
                                  <div className="space-y-1">
                                    {textSuggestions.map((term, index) => (
                                      <button
                                        key={`m-sugg-${index}`}
                                        onClick={() => handleSearch(term)}
                                        className="w-full text-left px-3 py-2 text-sm text-gray-600 hover:bg-primary-50 hover:text-primary rounded-lg transition-colors flex items-center justify-between group/item"
                                      >
                                        <span className="font-medium">{term}</span>
                                        <div className="text-icon">
                                          <Search className="w-3 h-3" />
                                        </div>
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {!hasSearchTerm && recentSearches.length > 0 && (
                                <div>
                                  <div className="flex items-center justify-between px-2 mb-2">
                                    <h3 className="text-lg font-semibold text-gray-700 tracking-wide flex items-center gap-2" style={titleFontStyle}>
                                      <Clock className="w-3 h-3" /> histórico
                                    </h3>
                                    <button
                                      onClick={clearSearchHistory}
                                      className="text-xs font-semibold text-theme-primary hover:text-theme-primary-dark transition-colors"
                                    >
                                      limpar histórico
                                    </button>
                                  </div>
                                  <div className="space-y-1">
                                    {recentSearches.map((term, index) => (
                                      <button
                                        key={`m-hist-${index}`}
                                        onClick={() => handleSearch(term)}
                                        className="w-full text-left px-3 py-2 text-sm text-gray-600 hover:bg-primary-50 hover:text-primary rounded-lg transition-colors flex items-center justify-between group/item"
                                      >
                                        <span className="font-medium">{term}</span>
                                        <div className="text-icon">
                                          <Search className="w-3 h-3" />
                                        </div>
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {!hasSearchTerm && trendingSearches.length > 0 && (
                                <div>
                                  <h3 className="text-lg font-semibold text-gray-700 tracking-wide mb-2 flex items-center gap-2 px-2" style={titleFontStyle}>
                                    <TrendingUp className="w-3 h-3" /> Em Alta
                                  </h3>
                                  <div className="space-y-1">
                                    {trendingSearches.map((trend, index) => (
                                      <button
                                        key={`m-trend-${index}`}
                                        onClick={() => handleSearch(trend.term)}
                                        className="w-full text-left px-3 py-2 text-sm text-gray-600 hover:bg-yellow-50 hover:text-yellow-700 rounded-lg transition-colors flex items-center justify-between group/item"
                                      >
                                        <div className="flex items-center gap-3">
                                          <span className={`w-5 h-5 flex items-center justify-center text-[10px] font-bold rounded-full ${index < 3 ? 'bg-yellow-100 text-yellow-600' : 'bg-gray-100 text-gray-400'}`}>
                                            {index + 1}
                                          </span>
                                          <span className="font-medium">{trend.term}</span>
                                        </div>
                                        <div className="text-yellow-500">
                                          <TrendingUp className="w-3 h-3" />
                                        </div>
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}
                           </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            <div className="order-2 [@media(max-width:767px)_and_(orientation:landscape)]:order-1">
            {!isHeroHeaderTransparentState && (
              <div className="h-1 w-full relative z-0 pointer-events-none" style={friezeStyle}></div>
            )}
        {showNavBar && (
          <div
            className="text-white block z-0 relative overflow-hidden"
            style={getNavHeaderBackgroundStyle()}
          >
            {!settings?.navBackground && !isHeroHeaderTransparentState && (
              <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-10 pointer-events-none"></div>
            )}

            <div className="max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="flex items-center justify-between" style={{ height: `${navHeightPx}px` }}>
              <div className="hidden md:block flex-shrink-0" style={{ width: `${logoReservedWidthPx}px` }} />
              
              {showDepartmentsButton ? (
                <div
                  className={`hidden md:flex flex-col items-center justify-center ${showNavIcons && showNavText ? 'gap-1' : 'gap-0'} cursor-pointer hover:bg-white/10 px-4 h-full transition-colors border-r border-white/10 min-w-[120px] group relative overflow-hidden`}
                  onClick={() => {
                    activateOpaqueHeader();
                    setIsSidebarOpen(true);
                  }}
                >
                  {homeButtonEffectsNodes}

                  {showNavIcons ? (
                    <div className="relative z-10 p-2 bg-white/10 rounded-full group-hover:bg-white/20 transition-all duration-300 group-hover:scale-110 group-hover:shadow-[0_0_15px_rgba(255,255,255,0.3)]">
                      <Menu className="text-white drop-shadow-sm group-hover:text-yellow-100" style={navIconStyle} />
                    </div>
                  ) : null}
                  {showNavText ? (
                    <span className={`relative z-10 font-bold text-center leading-tight text-[var(--nav-text-color)] drop-shadow-sm uppercase tracking-wide ${showNavIcons ? 'mt-1' : ''} group-hover:text-[var(--nav-text-hover-color)] group-hover:drop-shadow-[0_0_5px_rgba(250,204,21,0.5)] transition-all duration-300`} style={navTextStyle}>Todos os<br/>Departamentos</span>
                  ) : null}
                </div>
              ) : null}

              <div className="relative flex min-w-0 flex-1 items-center overflow-hidden md:justify-end h-full">
                {mobileNavUi.canScrollLeft ? (
                  <button
                    type="button"
                    onClick={() => scrollMobileNav('left')}
                    className="absolute left-1 top-1/2 z-20 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-black/20 text-white/85 backdrop-blur-sm transition-all duration-200 hover:bg-black/30 hover:text-white md:hidden"
                    aria-label="Rolar menu para a esquerda"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                ) : null}

              <nav
                ref={mobileNavRailRef}
                className="flex min-w-0 max-w-full items-center flex-1 justify-start md:justify-end px-9 md:px-4 h-full overflow-x-auto md:overflow-visible scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                style={{ touchAction: 'pan-x pan-y' }}
                onPointerDown={handleMobileNavPointerDown}
                onPointerMove={handleMobileNavPointerMove}
                onPointerUp={(event) => endMobileNavPointerDrag(event.pointerId)}
                onPointerCancel={(event) => endMobileNavPointerDrag(event.pointerId)}
                onLostPointerCapture={(event) => endMobileNavPointerDrag(event.pointerId)}
                onClickCapture={(event) => {
                  if (!mobileNavDragRef.current.suppressClick) return;
                  event.preventDefault();
                  event.stopPropagation();
                  mobileNavDragRef.current.suppressClick = false;
                  mobileNavDragRef.current.moved = false;
                }}
              >
                <ul className="flex h-full min-w-max w-max items-center gap-2 md:gap-4 pr-2 md:w-full md:min-w-0 md:justify-end md:pr-4">
                  {showDepartmentsButton ? (
                    <li className="h-full flex shrink-0 items-center min-w-[72px] md:min-w-0 md:flex-1 md:hidden">
                      <button
                        type="button"
                        onClick={() => {
                          activateOpaqueHeader();
                          setIsSidebarOpen(true);
                        }}
                        className={`flex flex-col items-center justify-center ${showNavIcons && showNavText ? 'gap-2' : 'gap-0'} w-full h-full hover:bg-white/10 transition-all relative group overflow-hidden`}
                      >
                        {homeButtonEffectsNodes}

                        {showNavIcons ? (
                          <div className="relative z-10 p-2 bg-white/10 rounded-full group-hover:bg-white/20 group-active:bg-white/20 transition-all duration-300 group-hover:scale-110 group-active:scale-110 group-hover:shadow-[0_0_15px_rgba(255,255,255,0.3)]">
                            <Menu className="text-white drop-shadow-sm group-hover:text-yellow-100 group-active:text-yellow-100 transition-colors duration-300" style={navIconStyle} />
                          </div>
                        ) : null}
                        {showNavText ? (
                          <span className="relative z-10 leading-tight text-center font-bold text-[var(--nav-text-color)] whitespace-pre-line drop-shadow-md tracking-wide group-hover:text-[var(--nav-text-hover-color)] group-active:text-[var(--nav-text-hover-color)] group-hover:drop-shadow-[0_0_5px_rgba(250,204,21,0.5)] transition-all duration-300" style={navTextStyle}>
                            Todos os<br />Departamentos
                          </span>
                        ) : null}
                      </button>
                    </li>
                  ) : null}
                  {navigationItems.map((item, index) => (
                    <li key={getNavigationItemRenderKey(item, index)} className="h-full flex shrink-0 items-center min-w-[72px] md:min-w-0 md:flex-1">
                      <button
                        onClick={() => handleNavItemClick(item)}
                        className={`flex flex-col items-center justify-center ${showNavIcons && showNavText ? 'gap-2' : 'gap-0'} w-full h-full hover:bg-white/10 transition-all relative group overflow-hidden`}
                      >
                        {homeButtonEffectsNodes}

                        {showNavIcons ? (
                          <div className={`relative z-10 transition-transform duration-300 ${showNavText ? 'group-hover:-translate-y-2' : ''}`}>
                            {/* Icon Circle Background with Pulse */}
                            <div className="relative">
                              <div className="absolute inset-0 bg-yellow-400/30 blur-xl rounded-full scale-0 group-hover:scale-150 transition-transform duration-300"></div>
                              {item.isUrl ? (
                                <img src={item.icon} alt={item.label} className="object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.3)] filter brightness-110 group-hover:scale-110 transition-transform duration-300" style={navIconStyle} draggable={false} onDragStart={(e) => e.preventDefault()} />
                              ) : (
                                item.IconComponent && <item.IconComponent className="text-yellow-300 drop-shadow-[0_2px_2px_rgba(0,0,0,0.5)] group-hover:text-yellow-100 group-hover:drop-shadow-[0_0_8px_rgba(253,224,71,0.8)] transition-all duration-300" style={navIconStyle} />
                              )}
                            </div>
                          </div>
                        ) : null}
                        
                        {showNavText ? (
                          <span className="relative z-10 leading-tight text-center font-bold text-[var(--nav-text-color)] whitespace-pre-line drop-shadow-md tracking-wide group-hover:text-[var(--nav-text-hover-color)] group-hover:drop-shadow-[0_0_5px_rgba(250,204,21,0.5)] transition-all duration-300" style={navTextStyle}>
                            {item.label}
                          </span>
                        ) : null}
                      </button>
                    </li>
                  ))}
                </ul>
              </nav>

                {mobileNavUi.canScrollRight ? (
                  <button
                    type="button"
                    onClick={() => scrollMobileNav('right')}
                    className="absolute right-1 top-1/2 z-20 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-black/20 text-white/85 backdrop-blur-sm transition-all duration-200 hover:bg-black/30 hover:text-white md:hidden"
                    aria-label="Rolar menu para a direita"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                ) : null}
              </div>

            </div>
          </div>
          </div>
        )}
        </div>
        </div>

          {/* Mobile Menu Overlay */}
          <AnimatePresence>
            {isMobileMenuOpen && (
              <motion.div
                initial={{ opacity: 0, x: '-100%' }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: '-100%' }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                className="fixed inset-0 z-[60] bg-white md:hidden overflow-y-auto"
              >
                <div className="p-4 flex flex-col h-full">
                  <div className="flex items-center justify-between mb-6">
                    <span className="text-xl font-black text-theme-primary">Menu</span>
                    <Button variant="ghost" size="icon" onClick={() => setIsMobileMenuOpen(false)}>
                      <X className="w-6 h-6 text-gray-500" />
                    </Button>
                  </div>

                  {/* Mobile Search */}
                  <div ref={mobileSearchRef} className="relative mb-6">
                    <input
                      type="text"
                      placeholder="O que você procura?"
                      className="w-full bg-gray-100 border-none rounded-xl py-3 pl-10 pr-4 text-gray-800 font-medium focus:ring-2 focus:ring-theme-primary"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      onKeyDown={handleKeyDown}
                    />
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-6">
                    {navigationItems.map((item, index) => {
                       const Icon = item.IconComponent;
                       return (
                        <button
                          key={getNavigationItemRenderKey(item, index)}
                          onClick={() => handleNavItemClick(item)}
                          className="flex flex-col items-center p-4 bg-gray-50 rounded-2xl hover:bg-theme-primary/10 active:scale-95 transition-all"
                        >
                          <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm mb-2 text-theme-primary">
                             {item.isUrl ? (
                                <img src={item.icon} alt={item.label} className="w-6 h-6 object-contain" />
                              ) : (
                                Icon && <Icon className="w-6 h-6" />
                              )}
                          </div>
                          <span className="text-xs font-bold text-center" style={{ color: navTextColor }}>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
      </header>
    </>
  );
};

export default Header;
