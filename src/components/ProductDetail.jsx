﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, Plus, Minus, ShoppingCart, Heart, Star, Check, 
  Truck, Shield, RotateCcw, ChevronLeft, ChevronRight, ChevronUp, ChevronDown, Box, Ruler, Info, PlayCircle,
  Home, Search, MessageCircle, MessageSquare, ThumbsUp, ThumbsDown, ArrowUp, Sparkles, Clock3, CreditCard as CreditCardIcon,
  Share2, Facebook, Instagram, Twitter, MessageCircle as WhatsAppIcon, Pin as PinterestIcon,
  Volume2, VolumeX
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import { formatCurrency } from '@/lib/utils';
import { resolveMediaUrl } from '@/lib/mediaUrl';
import { useWishlist } from '@/context/WishlistContext';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { matchesSearchText } from '@/lib/searchText';
import ProductCard from './ProductCard';
import VirtualTryOnModal from './VirtualTryOnModal';

const STOCK_LIMIT_CURSOR = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="9" fill="none" stroke="#FF1212" stroke-width="3"/><path d="M10.2 10.2L21.8 21.8" stroke="#FF1212" stroke-width="3" stroke-linecap="round"/></svg>'
)}") 16 16, not-allowed`;

const normalizeStockAlertPhoneDigits = (value) => {
  const digits = String(value || '').replace(/\D/g, '');
  if (digits.startsWith('55') && digits.length > 11) {
    return digits.slice(2, 13);
  }
  return digits.slice(0, 11);
};

const formatStockAlertPhoneInput = (value) => {
  const digits = normalizeStockAlertPhoneDigits(value);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 2)} ${digits.slice(2)}`;
  if (digits.length <= 10) return `${digits.slice(0, 2)} ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `${digits.slice(0, 2)} ${digits.slice(2, 7)}-${digits.slice(7)}`;
};

const parsePositivePhysicalMeasure = (value) => {
  const numeric = Number(String(value ?? '').replace(',', '.'));
  return Number.isFinite(numeric) && numeric > 0 ? numeric : null;
};

const formatPhysicalMeasure = (value, suffix = '') => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return '';
  const formatted = new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(numeric);
  return suffix ? `${formatted} ${suffix}` : formatted;
};

const buildProductSpecsWithPhysicalData = (specs, {
  productWeight,
  productHeight,
  productWidth,
  productDepth
} = {}) => {
  const specsList = Array.isArray(specs)
    ? specs
      .filter((spec) => String(spec?.label || spec?.name || '').trim() && String(spec?.value || '').trim())
      .map((spec) => ({ ...spec }))
    : [];
  const labels = specsList.map((spec) => String(spec?.label || spec?.name || '').trim().toLowerCase());
  const hasWeight = labels.some((label) => label === 'peso' || label.includes('peso do produto'));
  const hasDimensions = labels.some((label) => label.includes('dimens'));
  const hasVolume = labels.some((label) => label.includes('volume'));
  const weight = parsePositivePhysicalMeasure(productWeight);
  const height = parsePositivePhysicalMeasure(productHeight);
  const width = parsePositivePhysicalMeasure(productWidth);
  const depth = parsePositivePhysicalMeasure(productDepth);
  const hasAllDimensions = [height, width, depth].every((value) => value !== null);

  if (weight !== null && !hasWeight) {
    specsList.push({
      label: 'Peso do Produto',
      value: `${formatPhysicalMeasure(weight)} kg`
    });
  }

  if (hasAllDimensions && !hasDimensions) {
    specsList.push({
      label: 'Dimensões do Produto (AxLxP)',
      value: `${formatPhysicalMeasure(height)} x ${formatPhysicalMeasure(width)} x ${formatPhysicalMeasure(depth)} cm`
    });
  }

  if (hasAllDimensions && !hasVolume) {
    specsList.push({
      label: 'Volume do Produto',
      value: `${formatPhysicalMeasure(height * width * depth)} cm³`
    });
  }

  return specsList;
};

const createProductDetailContentSectionId = () => `section-${Math.random().toString(36).slice(2, 10)}`;

const getDefaultProductDetailContentSections = ({ showDescription = true, showDetails = true, showCopyImage = true } = {}) => ([
  {
    id: 'builtin-specs',
    type: 'specs',
    title: 'Especificações Técnicas',
    enabled: showDetails !== false,
    locked: false,
    sortOrder: 1,
    content: ''
  },
  {
    id: 'builtin-description',
    type: 'description',
    title: 'Descrição',
    enabled: showDescription !== false,
    locked: false,
    sortOrder: 2,
    content: ''
  },
  {
    id: 'builtin-copy-image',
    type: 'copy_image',
    title: 'Imagem Copy',
    enabled: showCopyImage !== false,
    locked: false,
    sortOrder: 3,
    content: ''
  }
]);

const normalizeProductDetailContentSections = (sections, { showDescription = true, showDetails = true, showCopyImage = true } = {}) => {
  const defaults = getDefaultProductDetailContentSections({ showDescription, showDetails, showCopyImage });
  const rawSections = Array.isArray(sections) ? sections.filter((section) => section && typeof section === 'object') : [];
  const parseSortOrder = (value, fallback) => {
    const numeric = Number(value);
    return Number.isFinite(numeric) && numeric > 0 ? Math.round(numeric) : fallback;
  };
  const normalizeSection = (section, fallback, index) => ({
    id: String(section?.id || fallback.id || createProductDetailContentSectionId()),
    type: fallback.type,
    title: String(section?.title || fallback.title || '').trim() || fallback.title,
    enabled: section?.enabled !== undefined ? !!section.enabled : fallback.enabled,
    locked: section?.locked !== undefined ? !!section.locked : Boolean(fallback.locked),
    sortOrder: parseSortOrder(section?.sortOrder, fallback.sortOrder ?? index + 1),
    content: fallback.type === 'custom_text' ? String(section?.content || '') : ''
  });

  const specsSection = normalizeSection(
    rawSections.find((section) => section.type === 'specs'),
    defaults[0],
    0
  );
  const descriptionSection = normalizeSection(
    rawSections.find((section) => section.type === 'description'),
    defaults[1],
    1
  );
  const copyImageSection = normalizeSection(
    rawSections.find((section) => section.type === 'copy_image'),
    defaults[2],
    2
  );
  const customSections = rawSections
    .filter((section) => section.type === 'custom_text')
    .map((section, index) => normalizeSection(section, {
      id: createProductDetailContentSectionId(),
      type: 'custom_text',
      title: `Nova sessão ${index + 1}`,
      enabled: true,
      sortOrder: index + 4,
      content: ''
    }, index + 3));

  return [specsSection, descriptionSection, copyImageSection, ...customSections]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((section, index) => ({
      ...section,
      sortOrder: index + 1
    }));
};

const getRenderableProductDetailContentSections = ({
  sections,
  description,
  specs,
  copyImageUrl,
  showDescription = true,
  showDetails = true,
  showCopyImage = true
}) => {
  const normalizedSections = normalizeProductDetailContentSections(sections, {
    showDescription,
    showDetails,
    showCopyImage
  });
  const safeDescription = String(description || '').trim();
  const safeCopyImageUrl = String(copyImageUrl || '').trim();
  const meaningfulSpecs = Array.isArray(specs)
    ? specs.filter((spec) => String(spec?.label || spec?.name || '').trim() && String(spec?.value || '').trim())
    : [];

  return normalizedSections
    .map((section) => {
      if (section.type === 'specs') {
        return {
          ...section,
          renderType: 'specs',
          renderContent: meaningfulSpecs,
          hasRenderableContent: meaningfulSpecs.length > 0
        };
      }

      if (section.type === 'copy_image') {
        return {
          ...section,
          enabled: section.enabled && showCopyImage !== false,
          renderType: 'copy_image',
          renderContent: safeCopyImageUrl,
          hasRenderableContent: Boolean(safeCopyImageUrl)
        };
      }

      const textContent = section.type === 'description'
        ? safeDescription
        : String(section.content || '').trim();

      return {
        ...section,
        renderType: 'text',
        renderContent: textContent,
        hasRenderableContent: Boolean(textContent)
      };
    })
    .filter((section) => section.enabled && String(section.title || '').trim() && section.hasRenderableContent);
};

const normalizeProductDetailVideos = (videos) => (
  Array.isArray(videos)
    ? videos.map((video, index) => {
      if (typeof video === 'string') {
        return {
          id: `video-${index}-${video}`,
          videoUrl: String(video || '').trim(),
          floatingPreviewEnabled: false,
          previewDurationSeconds: 5
        };
      }

      if (!video || typeof video !== 'object') {
        return {
          id: `video-${index}`,
          videoUrl: '',
          floatingPreviewEnabled: false,
          previewDurationSeconds: 5
        };
      }

      return {
        id: String(video.id || `video-${index}`),
        videoUrl: String(video.videoUrl || video.video_url || video.url || '').trim(),
        floatingPreviewEnabled: Boolean(
          video.floatingPreviewEnabled
          ?? video.floating_preview_enabled
          ?? video.previewDetached
          ?? video.preview_detached
        ),
        previewDurationSeconds: Math.max(
          1,
          Math.min(
            30,
            Number(
              video.previewDurationSeconds
              ?? video.preview_duration_seconds
              ?? video.floatingPreviewDurationSeconds
              ?? video.floating_preview_duration_seconds
              ?? 5
            ) || 5
          )
        )
      };
    }).filter((video) => video.videoUrl)
    : []
);

const BagPlusIcon = ({ className, style }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
    aria-hidden="true"
  >
    <path d="M8 9V7a4 4 0 1 1 8 0v2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M6.5 9h11l-.7 8.4a2 2 0 0 1-1.99 1.83H9.19A2 2 0 0 1 7.2 17.4L6.5 9Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M12 12v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M10 14h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const ProductDetail = ({ product, onClose, onAddToCart, onSelectCategory, isCartOpen = false }) => {
  const navigate = useNavigate();
  const [productData, setProductData] = useState(product);
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [zipCode, setZipCode] = useState('');
  const [shippingOptions, setShippingOptions] = useState(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
  const [questionText, setQuestionText] = useState('');
  const [isSubmittingQuestion, setIsSubmittingQuestion] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);

  const handleShare = (platform) => {
    const url = window.location.href;
    const text = `Confira este produto na ${settings?.siteName || 'Artesão Conectado'}: ${product.name}`;
    
    let shareUrl = '';
    switch (platform) {
      case 'whatsapp':
        shareUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text + ' ' + url)}`;
        break;
      case 'facebook':
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
        break;
      case 'x':
        shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
        break;
      case 'pinterest':
        shareUrl = `https://pinterest.com/pin/create/button/?url=${encodeURIComponent(url)}&media=${encodeURIComponent(resolveImageUrl(images[0]))}&description=${encodeURIComponent(text)}`;
        break;
      case 'copy':
        navigator.clipboard.writeText(url);
        setIsSharing(true);
        toast({
          title: "Link copiado!",
          variant: "default",
        });
        setTimeout(() => setIsSharing(false), 2000);
        setShowShareMenu(false);
        return;
    }
    
    if (shareUrl) {
      window.open(shareUrl, '_blank', 'width=600,height=400');
      setShowShareMenu(false);
    }
  };
  const [searchTerm, setSearchTerm] = useState('');
  const [visibleQuestionsCount, setVisibleQuestionsCount] = useState(10);
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomPos, setZoomPos] = useState({ x: 0, y: 0 });
  const [imageError, setImageError] = useState(false);
  const [selectedColor, setSelectedColor] = useState(null);
  const [isColorDropdownOpen, setIsColorDropdownOpen] = useState(false);
  const [isVirtualTryOnOpen, setIsVirtualTryOnOpen] = useState(false);
  const [isStockAlertModalOpen, setIsStockAlertModalOpen] = useState(false);
  const [stockAlertSubmitting, setStockAlertSubmitting] = useState(false);
  const [expandedContentSectionId, setExpandedContentSectionId] = useState(null);
  const [isFloatingVideoDismissed, setIsFloatingVideoDismissed] = useState(false);
  const [isFloatingVideoExpanded, setIsFloatingVideoExpanded] = useState(false);
  const [isFloatingVideoExpandedMuted, setIsFloatingVideoExpandedMuted] = useState(true);
  const [floatingVideoPosition, setFloatingVideoPosition] = useState({ x: 18, y: 180 });
  const [floatingVideoTransition, setFloatingVideoTransition] = useState(null);
  const [floatingVideoPreviewCycle, setFloatingVideoPreviewCycle] = useState(0);
  const [showFloatingVideoLabel, setShowFloatingVideoLabel] = useState(false);
  const [stockAlertForm, setStockAlertForm] = useState({
    email: '',
    phone: ''
  });
  const { toast } = useToast();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { user } = useAuth();
  const { cashbackRules, settings, products } = useData();
  const scrollContainerRef = React.useRef(null);
  const colorDropdownWrapperRef = React.useRef(null);
  const colorsRailRef = React.useRef(null);
  const mediaRailRef = React.useRef(null);
  const mainMediaContainerRef = React.useRef(null);
  const mainImageElementRef = React.useRef(null);
  const floatingVideoCardRef = React.useRef(null);
  const floatingVideoReopenButtonRef = React.useRef(null);
  const floatingVideoPreviewRef = React.useRef(null);
  const floatingVideoDragStartPositionRef = React.useRef({ x: 18, y: 180 });
  const floatingVideoLabelTimeoutRef = React.useRef(null);
  const floatingVideoInitialScrollHintShownRef = React.useRef(false);
  const floatingVideoLastScrollYRef = React.useRef(0);
  const dragScrollStateRef = React.useRef({ container: null, startX: 0, scrollLeft: 0, moved: false });
  const suppressColorClickAfterDragRef = React.useRef(false);
  const floatingVideoSuppressOpenUntilRef = React.useRef(0);
  const [colorsRailUi, setColorsRailUi] = useState({
    canScroll: false,
    canScrollLeft: false,
    canScrollRight: false
  });
  const [mediaRailUi, setMediaRailUi] = useState({
    canScroll: false,
    canScrollUp: false,
    canScrollDown: false
  });
  const [mainMediaHeight, setMainMediaHeight] = useState(0);
  const [mainMediaNavInset, setMainMediaNavInset] = useState({ left: 0, right: 0 });
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [isBackToTopScrolling, setIsBackToTopScrolling] = useState(false);
  const backToTopScrollStopTimeoutRef = React.useRef(null);
  const backToTopHasMountedRef = React.useRef(false);
  const resolveImageUrl = resolveMediaUrl;
  const addButtonIconType = String(settings?.homeButtonsEffects?.addIcon || 'shopping_cart');
  const addButtonIconUrl = String(settings?.homeButtonsEffects?.addIconUrl || '').trim();
  const addButtonIconSize = Math.max(14, Math.min(28, Number(settings?.homeButtonsEffects?.addIconSize) || 20));
  const addButtonIconMap = {
    shopping_cart: ShoppingCart,
    shopping_bag: BagPlusIcon,
    package: Box,
    gift: Sparkles
  };
  const isCustomAddButtonIcon = addButtonIconType === 'custom' && Boolean(addButtonIconUrl);
  const AddButtonIcon = addButtonIconMap[addButtonIconType] || ShoppingCart;
  const renderBuyButtonIcon = (className) => {
    const iconStyle = { width: `${addButtonIconSize}px`, height: `${addButtonIconSize}px` };
    if (isCustomAddButtonIcon) {
      return (
        <img
          src={resolveImageUrl(addButtonIconUrl)}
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

  // Scroll to section handler
  const scrollToSection = (id) => {
    const element = document.getElementById(id);
    if (element) {
      const y = element.getBoundingClientRect().top + window.scrollY - 100; // Offset for header
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      setShowBackToTop(window.scrollY > 300);

      if (!backToTopHasMountedRef.current) {
        backToTopHasMountedRef.current = true;
        return;
      }

      setIsBackToTopScrolling(true);
      if (backToTopScrollStopTimeoutRef.current) {
        window.clearTimeout(backToTopScrollStopTimeoutRef.current);
      }
      backToTopScrollStopTimeoutRef.current = window.setTimeout(() => {
        setIsBackToTopScrolling(false);
      }, 180);
    };

    window.addEventListener('scroll', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (backToTopScrollStopTimeoutRef.current) {
        window.clearTimeout(backToTopScrollStopTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isColorDropdownOpen) return undefined;

    const handlePointerDownOutside = (event) => {
      if (colorDropdownWrapperRef.current?.contains(event.target)) return;
      setIsColorDropdownOpen(false);
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setIsColorDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDownOutside);
    document.addEventListener('touchstart', handlePointerDownOutside, { passive: true });
    window.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handlePointerDownOutside);
      document.removeEventListener('touchstart', handlePointerDownOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isColorDropdownOpen]);

  useEffect(() => {
    const handleMouseMove = (event) => {
      const state = dragScrollStateRef.current;
      if (!state.container) return;

      const deltaX = event.clientX - state.startX;
      if (Math.abs(deltaX) > 4) state.moved = true;
      state.container.scrollLeft = state.scrollLeft - deltaX;
    };

    const stopHorizontalDrag = () => {
      const state = dragScrollStateRef.current;
      if (!state.container) return;

      if (state.moved) suppressColorClickAfterDragRef.current = true;
      state.container.style.cursor = 'grab';
      document.body.style.userSelect = '';
      dragScrollStateRef.current = { container: null, startX: 0, scrollLeft: 0, moved: false };
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', stopHorizontalDrag);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', stopHorizontalDrag);
      document.body.style.userSelect = '';
    };
  }, []);

  const startColorsRailDrag = (event) => {
    if (event.button !== 0) return;

    const container = colorsRailRef.current;
    if (!container) return;

    dragScrollStateRef.current = {
      container,
      startX: event.clientX,
      scrollLeft: container.scrollLeft,
      moved: false
    };

    container.style.cursor = 'grabbing';
    document.body.style.userSelect = 'none';
    event.preventDefault();
  };

  const handleColorsRailClickCapture = (event) => {
    if (!suppressColorClickAfterDragRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    suppressColorClickAfterDragRef.current = false;
  };

  const updateColorsRailUi = React.useCallback(() => {
    const container = colorsRailRef.current;
    if (!container) return;

    const maxScrollLeft = Math.max(0, container.scrollWidth - container.clientWidth);
    const nextState = {
      canScroll: maxScrollLeft > 2,
      canScrollLeft: container.scrollLeft > 2,
      canScrollRight: container.scrollLeft < (maxScrollLeft - 2)
    };

    setColorsRailUi((prev) => (
      prev.canScroll === nextState.canScroll
      && prev.canScrollLeft === nextState.canScrollLeft
      && prev.canScrollRight === nextState.canScrollRight
        ? prev
        : nextState
    ));
  }, []);

  const scrollColorsRail = React.useCallback((direction) => {
    const container = colorsRailRef.current;
    if (!container) return;
    const amount = Math.max(120, Math.round(container.clientWidth * 0.72)) * direction;
    container.scrollBy({ left: amount, behavior: 'smooth' });
  }, []);

  const updateMediaRailUi = React.useCallback(() => {
    const container = mediaRailRef.current;
    if (!container) return;

    const maxScrollTop = Math.max(0, container.scrollHeight - container.clientHeight);
    const nextState = {
      canScroll: maxScrollTop > 2,
      canScrollUp: container.scrollTop > 2,
      canScrollDown: container.scrollTop < (maxScrollTop - 2)
    };

    setMediaRailUi((prev) => (
      prev.canScroll === nextState.canScroll
      && prev.canScrollUp === nextState.canScrollUp
      && prev.canScrollDown === nextState.canScrollDown
        ? prev
        : nextState
    ));
  }, []);

  const scrollMediaRail = React.useCallback((direction) => {
    const container = mediaRailRef.current;
    if (!container) return;
    const amount = Math.max(140, Math.round(container.clientHeight * 0.72)) * direction;
    container.scrollBy({ top: amount, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const container = colorsRailRef.current;
    if (!container) return undefined;

    const syncRailUi = () => updateColorsRailUi();
    syncRailUi();

    container.addEventListener('scroll', syncRailUi, { passive: true });
    const resizeObserver = typeof window.ResizeObserver !== 'undefined'
      ? new window.ResizeObserver(syncRailUi)
      : null;
    resizeObserver?.observe(container);
    window.addEventListener('resize', syncRailUi);

    return () => {
      container.removeEventListener('scroll', syncRailUi);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', syncRailUi);
    };
  }, [productData.colors, updateColorsRailUi]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  function normalizeMediaPath(value) {
    return String(value || '')
      .trim()
      .replace(/^https?:\/\/[^/]+/i, '');
  }

  function normalizeStringArray(value) {
    if (Array.isArray(value)) {
      return value
        .map((entry) => String(entry || '').trim())
        .filter(Boolean);
    }

    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (!trimmed) return [];
      try {
        const parsed = JSON.parse(trimmed);
        if (!Array.isArray(parsed)) return [];
        return parsed
          .map((entry) => String(entry || '').trim())
          .filter(Boolean);
      } catch {
        return [];
      }
    }

    return [];
  }

  function extractImagePath(value) {
    if (!value) return '';
    if (typeof value === 'string') return value;
    if (typeof value === 'object') {
      return value.url || value.image_path || value.imagePath || '';
    }
    return '';
  }

  function getColorLinkedImagePath(colorOption) {
    if (!colorOption || typeof colorOption !== 'object') return '';
    return (
      colorOption.linkedImagePath ||
      colorOption.linked_image_path ||
      colorOption.imagePath ||
      colorOption.image_path ||
      ''
    );
  }

  function getColorAssignedImagePaths(colorOption) {
    const explicitAssignments = normalizeStringArray(
      colorOption?.mediaImagePaths || colorOption?.media_image_paths
    );
    if (explicitAssignments.length > 0) return explicitAssignments;
    const legacyLinkedPath = getColorLinkedImagePath(colorOption);
    return legacyLinkedPath ? [legacyLinkedPath] : [];
  }

  function getColorAssignedVideoUrls(colorOption) {
    return normalizeStringArray(
      colorOption?.mediaVideoUrls || colorOption?.media_video_urls
    );
  }

  const getYouTubeId = (url) => {
    if (!url) return null;
    const trimmedUrl = url.trim();
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=|shorts\/)([^#&?]*)/;
    const match = trimmedUrl.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
  };

  const renderVideoPreviewSurface = React.useCallback((videoUrl) => {
    const youtubeId = getYouTubeId(videoUrl);
    if (youtubeId) {
      return (
        <img
          src={`https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`}
          alt="Vídeo do produto"
          className="h-full w-full object-cover"
          draggable="false"
          loading="lazy"
        />
      );
    }

    return (
      <video
        src={resolveImageUrl(videoUrl)}
        className="h-full w-full object-cover bg-black"
        preload="metadata"
        muted
        playsInline
      />
    );
  }, []);

  const renderFloatingVideoCardSurface = React.useCallback((videoUrl, previewDurationSeconds = 5, cycle = 0) => {
    const youtubeId = getYouTubeId(videoUrl);
    const safePreviewDuration = Math.max(1, Math.min(30, Number(previewDurationSeconds) || 5));
    if (youtubeId) {
      return (
        <iframe
          key={`floating-youtube-preview-${youtubeId}-${cycle}`}
          src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&mute=1&controls=0&start=0&end=${safePreviewDuration}&modestbranding=1&rel=0&playsinline=1&enablejsapi=0&fs=0&disablekb=1&iv_load_policy=3&cc_load_policy=0`}
          title="Prévia do vídeo do produto"
          className="pointer-events-none h-full w-full border-0"
          allow="autoplay; encrypted-media; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      );
    }

    return (
      <video
        ref={floatingVideoPreviewRef}
        src={resolveImageUrl(videoUrl)}
        className="h-full w-full object-cover bg-black"
        preload="auto"
        autoPlay
        muted
        playsInline
      />
    );
  }, []);

  const getFloatingVideoButtonRect = React.useCallback(() => {
    const width = 32;
    const height = 136;
    const left = 8;
    const top = Math.max(88, Math.round((window.innerHeight - height) / 2));
    return { left, top, width, height };
  }, []);

  const getFloatingVideoTopBoundary = React.useCallback(() => {
    const navHeight = Math.max(40, Math.min(180, Number(settings?.navBackground?.heightPx) || 96));
    const mainMenuHeight = Math.max(72, Math.min(260, Number(settings?.headerBackground?.menuHeightPx) || 132));
    return Math.max(88, mainMenuHeight + navHeight + 8);
  }, [settings?.headerBackground?.menuHeightPx, settings?.navBackground?.heightPx]);

  const clampFloatingVideoPosition = React.useCallback((nextPosition) => {
    if (typeof window === 'undefined') return nextPosition;
    const estimatedWidth = floatingVideoCardRef.current?.offsetWidth || 104;
    const estimatedHeight = floatingVideoCardRef.current?.offsetHeight || 185;
    const topBoundary = getFloatingVideoTopBoundary();
    return {
      x: Math.min(Math.max(nextPosition.x, 8), Math.max(8, window.innerWidth - estimatedWidth - 8)),
      y: Math.min(Math.max(nextPosition.y, topBoundary), Math.max(topBoundary, window.innerHeight - estimatedHeight - 8))
    };
  }, [getFloatingVideoTopBoundary]);

  useEffect(() => {
    // Fetch full details to get all images
    const fetchDetails = async () => {
      try {
        const res = await axios.get(`/api/products/${product.id}`);
        setProductData(prev => ({ ...prev, ...res.data }));
        
        // Auto-select first active in-stock color when available
        if (res.data.colors && res.data.colors.length > 0) {
          const activeColors = res.data.colors.filter(c => c.isActive !== false);
          if (activeColors.length > 0) {
            const firstAvailableColor = activeColors.find((color) => Number(color.stock) > 0) || activeColors[0];
            setSelectedColor(firstAvailableColor);
            setSelectedImage(0);
            setImageError(false);
          }
        }
      } catch (err) {
        console.error("Erro ao carregar detalhes completos", err);
      }
    };
    if (product.id) fetchDetails();

    const fetchReviews = async () => {
      try {
        const res = await axios.get(`/api/reviews/product/${product.id}`);
        if (res.data.success) {
          setReviews(res.data.reviews);
        }
      } catch (err) {
        console.error("Erro ao carregar avaliações", err);
      }
    };
    if (product.id) fetchReviews();

    const fetchQuestions = async () => {
      try {
        setIsLoadingQuestions(true);
        const token = localStorage.getItem('Artesão ConectadoToken');
        const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
        const res = await axios.get(`/api/qa/product/${product.id}`, config);
        if (res.data.success) {
          setQuestions(res.data.questions || []);
        }
      } catch (err) {
        console.error("Erro ao carregar perguntas", err);
      } finally {
        setIsLoadingQuestions(false);
      }
    };
    if (product.id) fetchQuestions();
  }, [product.id]);

  // Auto-calculate freight if user has zipCode
  useEffect(() => {
    if (user?.address?.zipCode) {
      const userCep = user.address.zipCode;
      // Format CEP if needed (e.g. 12345678 to 12345-678)
      const formattedCep = userCep.replace(/\D/g, '').replace(/(\d{5})(\d)/, '$1-$2');
      setZipCode(formattedCep);
      
      // We need to wait for productData to be loaded or at least use the initial product
      // to calculate freight correctly
      const calculateInitialFreight = async () => {
        setIsCalculating(true);
        try {
          const response = await axios.post('/api/shipping/calculate', {
            cep: userCep,
            items: [{
              ...(productData || product),
              selectedColor: selectedColor,
              quantity: quantity
            }]
          });
          if (response.data.success) {
            setShippingOptions(response.data.data.options);
          }
        } catch (error) {
          console.error('Erro ao auto-calcular frete:', error);
        } finally {
          setIsCalculating(false);
        }
      };
      
      calculateInitialFreight();
    }
  }, [user, product.id]); // Only run when user or product changes

  const openStockAlertModal = React.useCallback(() => {
    setStockAlertForm({
      email: String(user?.email || '').trim(),
      phone: formatStockAlertPhoneInput(user?.phone || '')
    });
    setIsStockAlertModalOpen(true);
  }, [user]);

  const closeStockAlertModal = React.useCallback(() => {
    if (stockAlertSubmitting) return;
    setIsStockAlertModalOpen(false);
  }, [stockAlertSubmitting]);

  const allImageEntries = React.useMemo(() => {
    if (Array.isArray(productData.imagesDetailed) && productData.imagesDetailed.length > 0) {
      return productData.imagesDetailed.map((entry) => ({
        url: extractImagePath(entry),
        thumb: entry?.thumb || entry?.thumb_path || '',
        alt: entry?.alt || entry?.alt_text || ''
      })).filter((entry) => entry.url);
    }

    const baseImages = (productData.images && productData.images.length > 0)
      ? productData.images
      : (productData.image ? [productData.image] : []);
    const baseThumbs = (productData.imageThumbs && productData.imageThumbs.length > 0)
      ? productData.imageThumbs
      : (productData.imagesThumbs && productData.imagesThumbs.length > 0 ? productData.imagesThumbs : []);
    const baseAlts = (productData.imageAlts && productData.imageAlts.length > 0)
      ? productData.imageAlts
      : (productData.imagesAlt && productData.imagesAlt.length > 0 ? productData.imagesAlt : []);

    return baseImages
      .map((url, index) => ({
        url: extractImagePath(url),
        thumb: baseThumbs[index] || '',
        alt: baseAlts[index] || ''
      }))
      .filter((entry) => entry.url);
  }, [productData.imagesDetailed, productData.images, productData.image, productData.imageThumbs, productData.imagesThumbs, productData.imageAlts, productData.imagesAlt]);

  const productVideos = React.useMemo(() => normalizeProductDetailVideos(
    (productData.videos && productData.videos.length > 0)
      ? productData.videos
      : (productData.videoUrl ? [productData.videoUrl] : [])
  ), [productData.videos, productData.videoUrl]);
  const floatingPreviewVideo = React.useMemo(
    () => productVideos.find((video) => video.floatingPreviewEnabled) || null,
    [productVideos]
  );
  const allGalleryVideos = React.useMemo(
    () => productVideos.filter((video) => !video.floatingPreviewEnabled),
    [productVideos]
  );
  const variationScopedMedia = React.useMemo(() => {
    if (!selectedColor) {
      return {
        imageEntries: allImageEntries,
        galleryVideos: allGalleryVideos
      };
    }

    const assignedImagePaths = getColorAssignedImagePaths(selectedColor).map(normalizeMediaPath);
    const assignedVideoUrls = getColorAssignedVideoUrls(selectedColor).map(normalizeMediaPath);
    const hasExplicitAssignments = assignedImagePaths.length > 0 || assignedVideoUrls.length > 0;

    if (!hasExplicitAssignments) {
      const legacyLinkedPath = normalizeMediaPath(getColorLinkedImagePath(selectedColor));
      if (!legacyLinkedPath) {
        return {
          imageEntries: allImageEntries,
          galleryVideos: allGalleryVideos
        };
      }

      const linkedImageEntries = allImageEntries.filter((entry) => normalizeMediaPath(entry.url) === legacyLinkedPath);
      return linkedImageEntries.length > 0
        ? { imageEntries: linkedImageEntries, galleryVideos: [] }
        : { imageEntries: allImageEntries, galleryVideos: allGalleryVideos };
    }

    const filteredImageEntries = allImageEntries.filter((entry) => assignedImagePaths.includes(normalizeMediaPath(entry.url)));
    const filteredVideos = allGalleryVideos.filter((video) => {
      const videoUrl = video?.videoUrl || video?.video_url || '';
      return assignedVideoUrls.includes(normalizeMediaPath(videoUrl));
    });

    if (filteredImageEntries.length === 0 && filteredVideos.length === 0) {
      return {
        imageEntries: allImageEntries,
        galleryVideos: allGalleryVideos
      };
    }

    return {
      imageEntries: filteredImageEntries,
      galleryVideos: filteredVideos
    };
  }, [allImageEntries, allGalleryVideos, selectedColor]);
  const images = React.useMemo(
    () => variationScopedMedia.imageEntries.map((entry) => entry.url),
    [variationScopedMedia]
  );
  const imageThumbs = React.useMemo(
    () => variationScopedMedia.imageEntries.map((entry) => entry.thumb || ''),
    [variationScopedMedia]
  );
  const imageAlts = React.useMemo(
    () => variationScopedMedia.imageEntries.map((entry) => entry.alt || ''),
    [variationScopedMedia]
  );
  const galleryVideos = variationScopedMedia.galleryVideos;
  const rawDescription = typeof productData.description === 'string' ? productData.description.trim() : '';
  const cleanedDescription = rawDescription
    ? (rawDescription.toLowerCase().startsWith((productData.name || '').toLowerCase())
        ? rawDescription.substring((productData.name || '').length).trim()
        : rawDescription)
    : '';
  const getDefaultDetailBrandTextStyle = (overrides = {}) => ({
    fontFamily: '"DM Sans", sans-serif',
    fontSize: 14,
    color: '#9ca3af',
    fontWeight: 700,
    italic: false,
    uppercase: true,
    ...overrides
  });
  const getDefaultDetailDescriptionTextStyle = (overrides = {}) => ({
    fontFamily: '"DM Sans", sans-serif',
    fontSize: 18,
    color: '#4b5563',
    fontWeight: 400,
    italic: false,
    uppercase: false,
    ...overrides
  });
  const normalizeDetailBrandTextStyle = (value, fallback) => {
    const base = fallback || getDefaultDetailBrandTextStyle();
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
  const normalizeDetailDescriptionTextStyle = (value, fallback) => {
    const base = fallback || getDefaultDetailDescriptionTextStyle();
    if (!value || typeof value !== 'object') return base;
    return {
      ...base,
      fontFamily: value.fontFamily || base.fontFamily,
      fontSize: Math.max(10, Math.min(48, Number(value.fontSize) || base.fontSize)),
      color: value.color || base.color,
      fontWeight: Number(value.fontWeight) >= 700 ? 700 : 400,
      italic: Boolean(value.italic),
      uppercase: Boolean(value.uppercase)
    };
  };
  const getDefaultDetailMediaSettings = () => ({
    desktopSpan: 8,
    heightPercent: 90
  });
  const normalizeDetailMediaSettings = (value, fallback) => {
    const base = fallback || getDefaultDetailMediaSettings();
    if (!value || typeof value !== 'object') return base;
    return {
      desktopSpan: Math.max(4, Math.min(9, Number(value.desktopSpan) || base.desktopSpan)),
      heightPercent: Math.max(60, Math.min(120, Number(value.heightPercent) || base.heightPercent))
    };
  };
  const productBrandName =
    productData.brandName ||
    productData.brand_name ||
    product.brandName ||
    product.brand_name ||
    productData.brand ||
    product.brand ||
    '';
  const detailBrandSettings = settings?.productCardStyle && typeof settings.productCardStyle === 'object'
    ? settings.productCardStyle
    : {};
  const detailBrandTextStyle = normalizeDetailBrandTextStyle(detailBrandSettings.detailBrandText, getDefaultDetailBrandTextStyle());
  const detailMediaSettings = normalizeDetailMediaSettings(detailBrandSettings.detailMedia, getDefaultDetailMediaSettings());
  const detailMediaDesktopSpan = detailMediaSettings.desktopSpan;
  const detailInfoDesktopSpan = Math.max(3, 12 - detailMediaDesktopSpan);
  const detailMediaContainerStyle = {
    aspectRatio: `1 / ${detailMediaSettings.heightPercent / 100}`
  };
  const detailMediaColSpanClassMap = {
    4: 'lg:col-span-4',
    5: 'lg:col-span-5',
    6: 'lg:col-span-6',
    7: 'lg:col-span-7',
    8: 'lg:col-span-8',
    9: 'lg:col-span-9'
  };
  const detailInfoColSpanClassMap = {
    3: 'lg:col-span-3',
    4: 'lg:col-span-4',
    5: 'lg:col-span-5',
    6: 'lg:col-span-6',
    7: 'lg:col-span-7',
    8: 'lg:col-span-8'
  };
  useEffect(() => {
    const container = mediaRailRef.current;
    if (!container) return undefined;

    const syncRailUi = () => updateMediaRailUi();
    syncRailUi();

    container.addEventListener('scroll', syncRailUi, { passive: true });
    const resizeObserver = typeof window.ResizeObserver !== 'undefined'
      ? new window.ResizeObserver(syncRailUi)
      : null;
    resizeObserver?.observe(container);
    window.addEventListener('resize', syncRailUi);

    return () => {
      container.removeEventListener('scroll', syncRailUi);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', syncRailUi);
    };
  }, [images.length, galleryVideos.length, selectedImage, updateMediaRailUi]);

  useEffect(() => {
    const target = mainMediaContainerRef.current;
    if (!target) return undefined;

    const syncHeight = () => {
      setMainMediaHeight(target.getBoundingClientRect().height || 0);
    };

    syncHeight();
    const resizeObserver = typeof window.ResizeObserver !== 'undefined'
      ? new window.ResizeObserver(syncHeight)
      : null;
    resizeObserver?.observe(target);
    window.addEventListener('resize', syncHeight);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener('resize', syncHeight);
    };
  }, [detailMediaSettings.heightPercent, detailMediaDesktopSpan, selectedImage, images.length, galleryVideos.length]);

  useEffect(() => {
    const container = mainMediaContainerRef.current;
    const imageNode = mainImageElementRef.current;

    const syncNavInset = () => {
      const fallbackInset = 2;
      if (!container || !imageNode || selectedImage >= images.length) {
        setMainMediaNavInset((prev) => (
          prev.left === fallbackInset && prev.right === fallbackInset
            ? prev
            : { left: fallbackInset, right: fallbackInset }
        ));
        return;
      }

      const containerRect = container.getBoundingClientRect();
      const naturalWidth = Number(imageNode.naturalWidth) || 0;
      const naturalHeight = Number(imageNode.naturalHeight) || 0;
      if (containerRect.width <= 0 || containerRect.height <= 0 || naturalWidth <= 0 || naturalHeight <= 0) {
        setMainMediaNavInset((prev) => (
          prev.left === fallbackInset && prev.right === fallbackInset
            ? prev
            : { left: fallbackInset, right: fallbackInset }
        ));
        return;
      }

      const scale = Math.min(containerRect.width / naturalWidth, containerRect.height / naturalHeight);
      const renderedWidth = naturalWidth * scale;
      const horizontalInset = Math.max(fallbackInset, Math.round((containerRect.width - renderedWidth) / 2));
      setMainMediaNavInset((prev) => (
        prev.left === horizontalInset && prev.right === horizontalInset
          ? prev
          : { left: horizontalInset, right: horizontalInset }
      ));
    };

    syncNavInset();
    if (!container) return undefined;

    const resizeObserver = typeof window.ResizeObserver !== 'undefined'
      ? new window.ResizeObserver(syncNavInset)
      : null;
    resizeObserver?.observe(container);
    window.addEventListener('resize', syncNavInset);
    imageNode?.addEventListener('load', syncNavInset);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener('resize', syncNavInset);
      imageNode?.removeEventListener('load', syncNavInset);
    };
  }, [selectedImage, images]);
  const productDetailDescriptionStyle =
    productData.descriptionStyle ||
    productData.description_style ||
    product.descriptionStyle ||
    product.description_style ||
    null;
  const detailDescriptionTextStyle = normalizeDetailDescriptionTextStyle(
    productDetailDescriptionStyle || detailBrandSettings.detailDescriptionText,
    getDefaultDetailDescriptionTextStyle()
  );
  const detailBrandInlineStyle = {
    fontFamily: detailBrandTextStyle.fontFamily,
    fontSize: `${detailBrandTextStyle.fontSize}px`,
    color: detailBrandTextStyle.color,
    fontWeight: detailBrandTextStyle.fontWeight,
    fontStyle: detailBrandTextStyle.italic ? 'italic' : 'normal'
  };
  const detailBrandTextClass = detailBrandTextStyle.uppercase ? 'uppercase' : '';
  const detailDescriptionInlineStyle = {
    fontFamily: detailDescriptionTextStyle.fontFamily,
    fontSize: `${detailDescriptionTextStyle.fontSize}px`,
    color: detailDescriptionTextStyle.color,
    fontWeight: detailDescriptionTextStyle.fontWeight,
    fontStyle: detailDescriptionTextStyle.italic ? 'italic' : 'normal',
    whiteSpace: 'pre-wrap',
    lineHeight: 1.8
  };
  const detailDescriptionTextClass = detailDescriptionTextStyle.uppercase ? 'uppercase' : '';
  const detailBrandLinkUrl = String(detailBrandSettings.detailBrandLink?.url || '').trim();
  const detailBrandOpensNewTab = Boolean(detailBrandSettings.detailBrandLink?.openInNewTab);
  const showDetailsSection = productData.showDetails !== false && productData.show_details !== false;
  const showDescriptionSection = productData.showDescription !== false && productData.show_description !== false;
  const copyImageUrl = resolveImageUrl(productData.copyImage || productData.copy_image_path || '');
  const showCopyImageSection = Boolean(copyImageUrl) && productData.showCopyImage !== false && productData.show_copy_image !== false;
  const selectedGalleryVideo = selectedImage >= images.length ? galleryVideos[selectedImage - images.length] : null;
  const totalGalleryItems = images.length + galleryVideos.length;
  const getSafeColor = (color) => (
    color && typeof color === 'object' ? color : {}
  );

  const getColorDisplayMode = (color) => {
    const safeColor = getSafeColor(color);
    const shape = safeColor.displayShape || safeColor.display_shape || productData.color_display_shape || productData.colorDisplayShape || 'round';
    const svgPath = safeColor.displaySvgPath || safeColor.display_svg_path || productData.color_display_svg_path || productData.colorDisplaySvgPath || '';
    if (shape === 'svg' && svgPath) return 'svg';
    return shape === 'square' ? 'square' : 'round';
  };

  const getColorSvgPath = (color) => {
    const safeColor = getSafeColor(color);
    return safeColor.displaySvgPath || safeColor.display_svg_path || productData.color_display_svg_path || productData.colorDisplaySvgPath || '';
  };

  const getColorImageFitClass = (color) => {
    const safeColor = getSafeColor(color);
    const fit = safeColor.imageFit || safeColor.image_fit || productData.color_image_fit || productData.colorImageFit || 'cover';
    return fit === 'contain' ? 'object-contain' : 'object-cover';
  };

  const renderColorSwatch = (color, options = {}) => {
    const safeColor = getSafeColor(color);
    const colorDisplayMode = getColorDisplayMode(safeColor);
    const colorSvgPath = getColorSvgPath(safeColor);
    const colorImageFitClass = getColorImageFitClass(safeColor);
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
    const isTextOnly = Boolean(safeColor.isTextOnly || safeColor.is_text_only);
    const imagePath = safeColor.imagePath || safeColor.image_path || '';
    const colorHex = safeColor.colorHex || safeColor.color_hex || '#e5e7eb';
    const sizeClass = options.sizeClass || 'w-10 h-10';
    const roundedClass = colorDisplayMode === 'square' ? 'rounded-xl' : 'rounded-full';

    if (isTextOnly) {
      return (
        <div className={`${sizeClass} ${roundedClass} border border-gray-200 shadow-inner flex items-center justify-center overflow-hidden bg-gray-50 px-1 text-center text-gray-700`}>
          <span className={`${options.textClass || 'text-[8px]'} font-bold leading-tight break-words`}>
            {safeColor.name}
          </span>
        </div>
      );
    }

    if (colorDisplayMode === 'svg' && colorSvgMaskStyle) {
      return (
        <div className={`${sizeClass} flex items-center justify-center overflow-hidden`}>
          {imagePath ? (
            <img
              src={resolveImageUrl(imagePath)}
              alt={safeColor.name || 'Cor'}
              className={`w-full h-full ${colorImageFitClass}`}
              style={colorSvgMaskStyle}
              draggable={false}
              onDragStart={(e) => e.preventDefault()}
            />
          ) : (
            <span className="block w-full h-full" style={{ ...colorSvgMaskStyle, backgroundColor: colorHex }} />
          )}
        </div>
      );
    }

    return (
      <div className={`${sizeClass} ${roundedClass} border border-gray-200 shadow-inner flex items-center justify-center overflow-hidden ${imagePath ? 'bg-transparent' : 'bg-white'}`}>
        {imagePath ? (
          <img
            src={resolveImageUrl(imagePath)}
            alt={safeColor.name || 'Cor'}
            className={`w-full h-full ${colorImageFitClass}`}
            draggable={false}
            onDragStart={(e) => e.preventDefault()}
          />
        ) : (
          <span className="block w-full h-full" style={{ backgroundColor: colorHex }} />
        )}
      </div>
    );
  };

  const handlePrevImage = (e) => {
    if (e?.stopPropagation) {
      e.stopPropagation();
    }
    setIsZoomed(false);
    const totalItems = images.length + galleryVideos.length;
    if (totalItems <= 0) return;
    setSelectedImage((prev) => (prev - 1 + totalItems) % totalItems);
  };

  const handleNextImage = (e) => {
    if (e?.stopPropagation) {
      e.stopPropagation();
    }
    setIsZoomed(false); // Reset zoom when changing image
    const totalItems = images.length + galleryVideos.length;
    if (totalItems <= 0) return;
    setSelectedImage((prev) => (prev + 1) % totalItems);
  };

  const getGallerySwipeThreshold = () => {
    if (typeof window === 'undefined') return 120;
    return window.innerWidth < 768 ? 48 : 120;
  };

  const isGallerySwipeGesture = (offsetX, velocityX = 0) => {
    const distanceThreshold = getGallerySwipeThreshold();
    const velocityThreshold = 550;
    return Math.abs(offsetX) >= distanceThreshold || Math.abs(velocityX) >= velocityThreshold;
  };

  const handleMouseMove = (e) => {
    // Zoom position should track mouse even if not zoomed yet, 
    // so it's ready when clicked, or track only when zoomed. 
    // Tracking always allows instant zoom to correct spot on click.
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setZoomPos({ x, y });
  };

  const buildCartProduct = (baseProduct, colorOption = null) => {
    if (!colorOption) return baseProduct;
    return {
      ...baseProduct,
      selectedColor: {
        ...colorOption,
        id: colorOption.id,
        name: colorOption.name,
        colorHex: colorOption.colorHex || colorOption.color_hex
      },
      price: colorOption.price || baseProduct.price,
      promotionalPrice: colorOption.promotionalPrice || colorOption.promotional_price || baseProduct.promotionalPrice
    };
  };

  const activeColors = React.useMemo(
    () => (productData.colors || []).filter((color) => color.isActive !== false),
    [productData.colors]
  );

  const getAvailableStock = React.useCallback((colorOption = null) => {
    if (colorOption && colorOption.id) {
      const colorStock = Number(colorOption.stock);
      return Number.isFinite(colorStock) && colorStock >= 0 ? colorStock : 0;
    }
    const productStock = Number(productData.stock);
    return Number.isFinite(productStock) && productStock >= 0 ? productStock : 0;
  }, [productData.stock]);

  const getLowStockAlertThreshold = React.useCallback((colorOption = null) => {
    const normalizeThreshold = (value) => {
      if (value === '' || value === null || value === undefined) return null;
      const parsed = Number(value);
      return Number.isInteger(parsed) && parsed >= 0 ? parsed : null;
    };

    const colorThreshold = normalizeThreshold(
      colorOption?.lowStockAlertThreshold ?? colorOption?.low_stock_alert_threshold
    );
    if (colorThreshold !== null) {
      return colorThreshold;
    }

    return normalizeThreshold(
      productData.lowStockAlertThreshold ?? productData.low_stock_alert_threshold
    );
  }, [productData.lowStockAlertThreshold, productData.low_stock_alert_threshold]);

  const selectedAvailableStock = getAvailableStock(selectedColor);
  const selectedLowStockAlertThreshold = getLowStockAlertThreshold(selectedColor);
  const usesColorInventory = activeColors.length > 0;
  const canPurchaseCurrentSelection = usesColorInventory
    ? Boolean(selectedColor) && selectedAvailableStock > 0
    : selectedAvailableStock > 0;
  const shouldShowLowStockAlert = (
    selectedLowStockAlertThreshold !== null
    && selectedLowStockAlertThreshold > 0
    && selectedAvailableStock > 0
    && selectedAvailableStock <= selectedLowStockAlertThreshold
  );
  const isQuantityIncreaseBlockedByStock = canPurchaseCurrentSelection && quantity >= selectedAvailableStock;

  useEffect(() => {
    if (activeColors.length === 0) {
      setSelectedColor(null);
      return;
    }

    setSelectedColor((previous) => {
      const matched = activeColors.find((color) => color.id === previous?.id);
      if (matched) return matched;

      const firstInStockColor = activeColors.find((color) => getAvailableStock(color) > 0);
      return firstInStockColor || activeColors[0];
    });
  }, [activeColors, getAvailableStock]);

  useEffect(() => {
    setSelectedImage(0);
    setImageError(false);
  }, [selectedColor?.id]);

  useEffect(() => {
    if (quantity < 1) {
      setQuantity(1);
      return;
    }

    if (canPurchaseCurrentSelection && quantity > selectedAvailableStock) {
      setQuantity(selectedAvailableStock);
    }
  }, [canPurchaseCurrentSelection, quantity, selectedAvailableStock]);

  const addConfiguredProductToCart = (baseProduct, colorOption = null, itemQuantity = 1) => {
    const availableStock = getAvailableStock(colorOption);
    if (availableStock <= 0) {
      toast({
        variant: "destructive",
        title: "Produto indisponível",
        description: "A opção selecionada não está disponível no momento."
      });
      return;
    }

    const productToAdd = buildCartProduct(baseProduct, colorOption);
    onAddToCart(productToAdd, Math.min(itemQuantity, availableStock));
    toast({
      variant: "primary",
      title: "Adicionado à sacola",
    });
  };

  const handleAddToCart = () => {
    if (usesColorInventory && !selectedColor) {
      toast({
        variant: "destructive",
        title: "Selecione uma cor",
        description: "Escolha uma opcao antes de comprar."
      });
      return;
    }

    if (!canPurchaseCurrentSelection) {
      toast({
        variant: "destructive",
        title: "Sem estoque",
        description: "A opcao selecionada esta indisponivel no momento."
      });
      return;
    }

    addConfiguredProductToCart(productData, selectedColor, quantity);
  };

  const calculateFreight = async () => {
    const cleanCep = zipCode.replace(/\D/g, '');
    if (cleanCep.length !== 8) {
      toast({
        title: "CEP Inválido",
        description: "Por favor, digite um CEP válido.",
        variant: "destructive"
      });
      return;
    }

    setIsCalculating(true);
    setShippingOptions(null);

    try {
        const response = await axios.post('/api/shipping/calculate', {
            cep: zipCode,
            items: [{
                ...product,
                selectedColor: selectedColor,
                quantity: quantity
            }]
        });

        if (response.data.success) {
            setShippingOptions(response.data.data.options);
        }
    } catch (error) {
        console.error(error);
        toast({
            variant: "destructive",
            title: "Erro no cálculo",
            description: "Não foi possível calcular o frete.",
        });
    } finally {
        setIsCalculating(false);
    }
  };


  const handleSubmitQuestion = async (e) => {
    e.preventDefault();
    if (!user) {
      toast({
        title: "Faça login",
        description: "Você precisa estar logado para enviar uma pergunta.",
        variant: "destructive"
      });
      return;
    }
    const text = questionText.trim();
    if (text.length < 10) {
      toast({
        title: "Pergunta muito curta",
        description: "A pergunta deve ter pelo menos 10 caracteres.",
        variant: "destructive"
      });
      return;
    }
    try {
      setIsSubmittingQuestion(true);
      const token = localStorage.getItem('Artesão ConectadoToken');
      const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
      const res = await axios.post('/api/qa', {
        product_id: product.id,
        question: text
      }, config);
      if (res.data.success) {
        toast({
          title: "Pergunta enviada.",
          variant: "success"
        });
        setQuestionText('');
        const refresh = await axios.get(`/api/qa/product/${product.id}`);
        if (refresh.data.success) {
          setQuestions(refresh.data.questions || []);
        }
      }
    } catch (err) {
      console.error("Erro ao enviar pergunta", err);
      toast({
        title: "Erro",
        description: err.response?.data?.message || "Erro ao enviar pergunta.",
        variant: "destructive"
      });
    } finally {
      setIsSubmittingQuestion(false);
    }
  };

  const handleQuestionFeedback = async (answerId, vote) => {
    if (!user) {
      toast({
        title: "Faça login",
        description: "Você precisa estar logado para avaliar uma resposta.",
        variant: "destructive"
      });
      return;
    }

    try {
      const token = localStorage.getItem('Artesão ConectadoToken');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      
      // Find the current vote for this answer
      const question = questions.find(q => q.answer_id === answerId);
      const currentVote = question?.user_vote;

      let response;
      if (currentVote === vote) {
        // Remove vote if clicking same button
        response = await axios.delete(`/api/qa/answers/${answerId}/feedback`, config);
      } else {
        // Add or change vote
        response = await axios.post(`/api/qa/answers/${answerId}/feedback`, { vote }, config);
      }

      if (response.data.success) {
        // Update local state to show change immediately
        setQuestions(prev => prev.map(q => {
          if (q.answer_id === answerId) {
            return {
              ...q,
              helpful_up_count: response.data.up,
              helpful_down_count: response.data.down,
              user_vote: response.data.user_vote
            };
          }
          return q;
        }));
      }
    } catch (err) {
      console.error("Erro ao processar feedback:", err);
      console.error("Detalhes do erro:", err.response?.data || err.message);
      toast({
        title: "Erro",
        description: "Não foi possível processar sua avaliação.",
        variant: "destructive"
      });
    }
  };

  const currentPrice = selectedColor && (selectedColor.promotionalPrice || selectedColor.promotional_price || selectedColor.price) 
    ? (selectedColor.promotionalPrice || selectedColor.promotional_price || selectedColor.price)
    : (productData.promotionalPrice || productData.price);
  const stockAlertMainImage = extractImagePath(images[0])
    || selectedColor?.linkedImagePath
    || selectedColor?.linked_image_path
    || selectedColor?.imagePath
    || selectedColor?.image_path
    || '';
  const shouldShowStockAlertButton = !canPurchaseCurrentSelection && (!usesColorInventory || Boolean(selectedColor));
    
  const basePrice = selectedColor && selectedColor.price ? selectedColor.price : productData.price;
  
  // Calculate discount percentage dynamically if promotional price exists
  const discount = React.useMemo(() => {
    const promo = selectedColor && (selectedColor.promotionalPrice || selectedColor.promotional_price) 
      ? (selectedColor.promotionalPrice || selectedColor.promotional_price) 
      : productData.promotionalPrice;
      
    if (promo && basePrice && basePrice > promo) {
      return Math.round(((basePrice - promo) / basePrice) * 100);
    }
    return productData.discount || 0;
  }, [basePrice, productData.promotionalPrice, productData.discount, selectedColor]);

  const activeCashbackRule = React.useMemo(() => {
    if (!cashbackRules || cashbackRules.length === 0) return null;
    
    // Sort rules by min_order_value descending to get the highest applicable tier
    // Filter for active rules that match the current price threshold
    const applicableRules = cashbackRules
      .filter(rule => (rule.active === 1 || rule.active === true) && currentPrice >= parseFloat(rule.min_order_value))
      .sort((a, b) => parseFloat(b.min_order_value) - parseFloat(a.min_order_value));

    return applicableRules.length > 0 ? applicableRules[0] : null;
  }, [cashbackRules, currentPrice]);

  const handleSubmitStockAlert = async (event) => {
    event.preventDefault();

    const normalizedEmail = String(stockAlertForm.email || '').trim();
    const phoneDigits = normalizeStockAlertPhoneDigits(stockAlertForm.phone);

    if (!normalizedEmail) {
      toast({
        title: 'Informe seu e-mail',
        description: 'Preencha o e-mail para receber o aviso de reposição.',
        variant: 'destructive'
      });
      return;
    }

    if (phoneDigits.length < 10) {
      toast({
        title: 'Informe seu telefone',
        description: 'Digite um telefone com DDD para concluir o cadastro.',
        variant: 'destructive'
      });
      return;
    }

    try {
      setStockAlertSubmitting(true);
      const response = await axios.post('/api/stock-alerts/subscribe', {
        productId: productData.id,
        colorOptionId: selectedColor?.id || null,
        colorName: selectedColor?.name || null,
        colorSku: selectedColor?.sku || selectedColor?.sku_code || null,
        email: normalizedEmail,
        phone: `55${phoneDigits}`
      });

      if (response.data.success) {
        toast({
          title: 'Cadastro realizado',
          description: response.data.message || 'Você será avisado quando o produto voltar ao estoque.',
          variant: 'default'
        });
        setIsStockAlertModalOpen(false);
      }
    } catch (error) {
      toast({
        title: 'Não foi possível concluir',
        description: error.response?.data?.message || 'Ocorreu um erro ao salvar o aviso de reposição.',
        variant: 'destructive'
      });
    } finally {
      setStockAlertSubmitting(false);
    }
  };

  // Parse specs from productData.specs and add automatic product dimensions/volume
  const productSpecs = React.useMemo(() => {
    let manualSpecs = [];
    if (productData.specs) {
        try {
            if (typeof productData.specs === 'string') {
                manualSpecs = JSON.parse(productData.specs);
            } else if (Array.isArray(productData.specs)) {
                manualSpecs = [...productData.specs];
            }
        } catch (e) {
            console.error("Erro ao processar especificações do produto:", e);
        }
    }
    return buildProductSpecsWithPhysicalData(manualSpecs, {
      productWeight: productData.productWeight ?? productData.product_weight,
      productHeight: productData.productHeight ?? productData.product_height,
      productWidth: productData.productWidth ?? productData.product_width,
      productDepth: productData.productDepth ?? productData.product_depth
    });
  }, [productData.specs, productData.productWeight, productData.productHeight, productData.productWidth, productData.productDepth, productData.product_weight, productData.product_height, productData.product_width, productData.product_depth]);
  const productContentSections = React.useMemo(() => getRenderableProductDetailContentSections({
    sections: productData.contentSections || productData.content_sections,
    description: productData.description,
    specs: productSpecs,
    copyImageUrl,
    showDescription: showDescriptionSection,
    showDetails: showDetailsSection,
    showCopyImage: showCopyImageSection
  }), [
    productData.contentSections,
    productData.content_sections,
    productData.description,
    productSpecs,
    copyImageUrl,
    showDescriptionSection,
    showDetailsSection,
    showCopyImageSection
  ]);
  const infoSectionId = productContentSections[0]
    ? `product-content-section-${productContentSections[0].id}`
    : null;

  useEffect(() => {
    if (productContentSections.length === 0) {
      setExpandedContentSectionId(null);
      return;
    }

    setExpandedContentSectionId((current) => (
      productContentSections.some((section) => section.id === current)
        ? current
        : null
    ));
  }, [productContentSections]);

  useEffect(() => {
    const totalItems = images.length + galleryVideos.length;
    if (totalItems <= 0) {
      setSelectedImage(0);
      return;
    }

    setSelectedImage((current) => (current >= totalItems ? 0 : current));
  }, [images.length, galleryVideos.length]);

  useEffect(() => {
    if (!floatingPreviewVideo || typeof window === 'undefined') {
      setIsFloatingVideoDismissed(false);
      setIsFloatingVideoExpanded(false);
      setFloatingVideoTransition(null);
      setShowFloatingVideoLabel(false);
      floatingVideoInitialScrollHintShownRef.current = false;
      floatingVideoLastScrollYRef.current = 0;
      if (floatingVideoLabelTimeoutRef.current) {
        window.clearTimeout(floatingVideoLabelTimeoutRef.current);
        floatingVideoLabelTimeoutRef.current = null;
      }
      return;
    }

    setIsFloatingVideoDismissed(false);
    setIsFloatingVideoExpanded(false);
    setFloatingVideoTransition(null);
    setFloatingVideoPreviewCycle(0);
    setShowFloatingVideoLabel(false);
    floatingVideoInitialScrollHintShownRef.current = false;
    floatingVideoLastScrollYRef.current = window.scrollY || 0;
    if (floatingVideoLabelTimeoutRef.current) {
      window.clearTimeout(floatingVideoLabelTimeoutRef.current);
      floatingVideoLabelTimeoutRef.current = null;
    }
    setFloatingVideoPosition(clampFloatingVideoPosition({
      x: 18,
      y: Math.max(getFloatingVideoTopBoundary() + 8, Math.round(window.innerHeight * 0.28))
    }));
  }, [floatingPreviewVideo?.id, clampFloatingVideoPosition, getFloatingVideoTopBoundary]);

  useEffect(() => {
    if (!floatingPreviewVideo || !getYouTubeId(floatingPreviewVideo.videoUrl) || isFloatingVideoDismissed || isFloatingVideoExpanded) {
      return undefined;
    }

    const previewDurationSeconds = Math.max(1, Math.min(30, Number(floatingPreviewVideo.previewDurationSeconds) || 5));
    
    setFloatingVideoPreviewCycle((current) => current + 1);

    const intervalId = window.setInterval(() => {
      setFloatingVideoPreviewCycle((current) => current + 1);
    }, previewDurationSeconds * 1000);

    return () => window.clearInterval(intervalId);
  }, [
    floatingPreviewVideo?.id,
    floatingPreviewVideo?.videoUrl,
    floatingPreviewVideo?.previewDurationSeconds,
    isFloatingVideoDismissed,
    isFloatingVideoExpanded
  ]);

  useEffect(() => {
    const previewElement = floatingVideoPreviewRef.current;
    if (!previewElement || !floatingPreviewVideo || isFloatingVideoDismissed || isFloatingVideoExpanded) return undefined;

    const restartPreview = async () => {
      try {
        previewElement.currentTime = 0;
        await previewElement.play();
      } catch {
        // Autoplay can be blocked in some browsers; ignore silently.
      }
    };

    const previewDurationSeconds = Math.max(1, Math.min(30, Number(floatingPreviewVideo.previewDurationSeconds) || 5));

    const handleTimeUpdate = () => {
      if (previewElement.currentTime >= previewDurationSeconds) {
        previewElement.currentTime = 0;
        const playResult = previewElement.play();
        if (playResult && typeof playResult.catch === 'function') {
          playResult.catch(() => {});
        }
      }
    };

    previewElement.muted = true;
    previewElement.loop = false;
    restartPreview();
    previewElement.addEventListener('timeupdate', handleTimeUpdate);

    return () => {
      previewElement.removeEventListener('timeupdate', handleTimeUpdate);
      previewElement.pause();
    };
  }, [floatingPreviewVideo?.id, floatingPreviewVideo?.previewDurationSeconds, isFloatingVideoDismissed, isFloatingVideoExpanded]);

  const showFloatingVideoLabelTemporarily = React.useCallback(() => {
    if (typeof window === 'undefined') return;

    if (floatingVideoLabelTimeoutRef.current) {
      window.clearTimeout(floatingVideoLabelTimeoutRef.current);
    }

    setShowFloatingVideoLabel(true);
    floatingVideoLabelTimeoutRef.current = window.setTimeout(() => {
      setShowFloatingVideoLabel(false);
      floatingVideoLabelTimeoutRef.current = null;
    }, 4000);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !floatingPreviewVideo || isFloatingVideoDismissed || isFloatingVideoExpanded || floatingVideoInitialScrollHintShownRef.current) {
      return undefined;
    }

    const handleScroll = () => {
      const currentScrollY = window.scrollY || 0;
      const hasScrolledDown = currentScrollY > floatingVideoLastScrollYRef.current && currentScrollY > 24;
      floatingVideoLastScrollYRef.current = currentScrollY;

      if (!hasScrolledDown || floatingVideoInitialScrollHintShownRef.current) return;

      floatingVideoInitialScrollHintShownRef.current = true;
      showFloatingVideoLabelTemporarily();
    };

    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, [floatingPreviewVideo?.id, isFloatingVideoDismissed, isFloatingVideoExpanded, showFloatingVideoLabelTemporarily]);

  useEffect(() => () => {
    if (floatingVideoLabelTimeoutRef.current && typeof window !== 'undefined') {
      window.clearTimeout(floatingVideoLabelTimeoutRef.current);
    }
  }, []);

  useEffect(() => {
    if (!isCartOpen) return;
    setIsFloatingVideoExpanded(false);
    setFloatingVideoTransition(null);
    setShowFloatingVideoLabel(false);
  }, [isCartOpen]);

  const handleCloseFloatingVideoExpanded = React.useCallback(() => {
    setIsFloatingVideoExpanded(false);
    showFloatingVideoLabelTemporarily();
  }, [showFloatingVideoLabelTemporarily]);

  const handleCloseFloatingVideo = React.useCallback((event) => {
    if (!floatingPreviewVideo) return;

    const cardRect = floatingVideoCardRef.current?.getBoundingClientRect();
    if (!cardRect || typeof window === 'undefined') {
      setIsFloatingVideoDismissed(true);
      return;
    }

    setIsFloatingVideoDismissed(true);
    setIsFloatingVideoExpanded(false);
    window.requestAnimationFrame(() => {
      const buttonRect = floatingVideoReopenButtonRef.current?.getBoundingClientRect();
      setFloatingVideoTransition({
        from: {
          left: cardRect.left,
          top: cardRect.top,
          width: cardRect.width,
          height: cardRect.height
        },
        to: buttonRect
          ? {
              left: buttonRect.left,
              top: buttonRect.top,
              width: buttonRect.width,
              height: buttonRect.height
            }
          : getFloatingVideoButtonRect(),
        videoUrl: floatingPreviewVideo.videoUrl
      });
    });
  }, [floatingPreviewVideo, getFloatingVideoButtonRect]);

  const handleReopenFloatingVideo = React.useCallback(() => {
    setIsFloatingVideoDismissed(false);
  }, []);

  const getDisplayCode = (sku, id) => {
    if (!sku) {
        // Fallback generator if SKU is missing
        return id ? id.toString().padStart(5, '0') : '00000';
    }
    // Extract numeric part (matches "00123" in "BBM-CAM-00123-P-M" or "TOY001")
    const match = sku.match(/(\d+)/);
    return match ? match[1] : sku;
  };

  const displayCode = getDisplayCode(productData.sku, productData.id);

  const filteredQuestions = questions.filter(q => 
    matchesSearchText(q.question, searchTerm) ||
    (q.answer && matchesSearchText(q.answer, searchTerm))
  );

  const relatedProducts = React.useMemo(() => {
    if (!products || (!productData.category && !productData.categoryName)) return [];
    const categoryToMatch = productData.category || productData.categoryName;
    return products
      .filter(p => (p.category === categoryToMatch || p.categoryName === categoryToMatch) && p.id !== productData.id)
      .slice(0, 4);
  }, [products, productData.category, productData.categoryName, productData.id]);

  // Schema.org Structured Data for SEO
  const schemaData = {
    "@context": "https://schema.org/",
    "@type": "Product",
    "name": productData.name,
    "image": images,
    "description": productData.description,
    "sku": productData.sku,
    "brand": {
      "@type": "Brand",
      "name": settings?.siteName || "Artesão Conectado"
    },
    ...(reviews.length > 0 && {
      "aggregateRating": {
        "@type": "AggregateRating",
        "ratingValue": productData.rating_avg || 0,
        "reviewCount": productData.rating_count || 0
      },
      "review": reviews.map(r => ({
        "@type": "Review",
        "reviewRating": {
          "@type": "Rating",
          "ratingValue": r.rating
        },
        "author": {
          "@type": "Person",
          "name": r.first_name
        },
        "reviewBody": r.comment
      }))
    })
  };

  return (
    <div className="bg-white rounded-3xl max-w-[1600px] mx-auto w-full mt-4 mb-0 flex flex-col relative">
      <script type="application/ld+json">
        {JSON.stringify(schemaData)}
      </script>
      <div className="flex-1">
        {/* Breadcrumbs */}
        <nav className="flex min-h-[28px] items-center gap-2 px-6 py-1 lg:min-h-[32px] lg:px-10 lg:py-1.5 text-[10px] lg:text-xs font-bold uppercase tracking-wider text-gray-400">
          <button onClick={onClose} className="hover:text-theme-link transition-colors flex items-center gap-1">
            <Home className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">HOME</span>
          </button>
          <ChevronRight className="w-3 h-3" />
          <span 
            className="hover:text-theme-link cursor-pointer transition-colors"
            onClick={() => onSelectCategory && onSelectCategory(productData.category)}
          >
            {productData.categoryName || productData.category || 'DEPARTAMENTO'}
          </span>
          {productData.subcategoryName && (
            <>
              <ChevronRight className="w-3 h-3" />
              <span className="hover:text-theme-link cursor-pointer transition-colors">
                {productData.subcategoryName}
              </span>
            </>
          )}
          <ChevronRight className="w-3 h-3" />
          <span className="text-gray-900 line-clamp-1">{productData.name}</span>
        </nav>

        <div className="grid grid-cols-1 gap-4 px-6 pt-4 pb-6 lg:grid-cols-12 lg:gap-6 lg:px-10 lg:pt-7 lg:pb-10">
              
              {/* Left Column: Images (Gallery + Main) - Spans 6 cols */}
              <div className={`${detailMediaColSpanClassMap[detailMediaDesktopSpan] || 'lg:col-span-8'} flex flex-col gap-4 self-start`}>
                {/* Actions: Favoritar & Compartilhar */}
                <div className="flex flex-col gap-3 mb-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-4">
                    <button 
                      onClick={() => toggleWishlist(product)}
                      className={`flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider transition-colors ${isInWishlist(product.id) ? 'text-red-500 hover:text-red-600' : 'text-gray-400 hover:text-red-500'}`}
                    >
                      <Heart className={`w-4 h-4 ${isInWishlist(product.id) ? 'fill-current' : ''}`} />
                      <span className="underline">favoritar</span>
                    </button>

                    <div className="relative">
                      <button 
                        onClick={() => setShowShareMenu(!showShareMenu)}
                        className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gray-400 hover:text-theme-primary transition-colors"
                      >
                        <Share2 className="w-4 h-4" />
                        <span className="underline">{isSharing ? 'copiado!' : 'compartilhar'}</span>
                      </button>

                      <AnimatePresence>
                        {showShareMenu && (
                          <>
                            {/* Dark Overlay */}
                            <motion.div 
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              className="fixed inset-0 bg-black/60 backdrop-blur-[1px] z-[9998]" 
                              onClick={() => setShowShareMenu(false)}
                            />
                          
                            {/* Floating Share Buttons in Arc - Positioned relative to the share button */}
                            <div className="absolute left-4 top-1/2 -translate-y-1/2 z-[9999] pointer-events-none">
                              <div className="relative pointer-events-auto">
                              {/* Facebook - Top */}
                              <motion.button
                                initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                                animate={{ opacity: 1, scale: 1, x: 10, y: -65 }}
                                exit={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                                whileHover={{ scale: 1.1 }}
                                onClick={() => handleShare('facebook')}
                                className="absolute w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center text-gray-800 hover:bg-gray-50 transition-all"
                                title="Facebook"
                              >
                                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                                </svg>
                              </motion.button>
 
                               {/* WhatsApp - Left Top */}
                               <motion.button
                                 initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                                 animate={{ opacity: 1, scale: 1, x: -35, y: -45 }}
                                 exit={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                                 whileHover={{ scale: 1.1 }}
                                 onClick={() => handleShare('whatsapp')}
                                 className="absolute w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center text-gray-800 hover:bg-gray-50 transition-all"
                                 title="WhatsApp"
                               >
                                 <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                                   <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.414 0 .018 5.396.015 12.03c0 2.12.554 4.189 1.605 6.01L0 24l6.135-1.61a11.814 11.814 0 005.912 1.586h.005c6.636 0 12.032-5.396 12.035-12.03a11.82 11.82 0 00-3.535-8.484"/>
                                 </svg>
                               </motion.button>

                              {/* X (Twitter) - Left Bottom */}
                              <motion.button
                                initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                                animate={{ opacity: 1, scale: 1, x: -35, y: 5 }}
                                exit={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                                whileHover={{ scale: 1.1 }}
                                onClick={() => handleShare('x')}
                                className="absolute w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center text-gray-800 hover:bg-gray-50 transition-all"
                                title="X"
                              >
                                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                                </svg>
                              </motion.button>
 
                               {/* Copy Link - Bottom */}
                              <motion.button
                                initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                                animate={{ opacity: 1, scale: 1, x: 10, y: 25 }}
                                exit={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                                whileHover={{ scale: 1.1 }}
                                onClick={() => handleShare('copy')}
                                className="absolute w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center text-gray-800 hover:bg-gray-50 transition-all"
                                title="Copiar Link"
                              >
                                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                                  <path d="M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z"/>
                                </svg>
                              </motion.button>
                              </div>
                            </div>
                          </>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                </div>

                <div className="flex flex-col gap-4 lg:flex-row lg:items-stretch">
                  {/* Thumbnails */}
                  <div
                    className="order-2 hidden lg:order-1 lg:block lg:h-[var(--media-rail-height)] lg:w-32 lg:flex-shrink-0"
                    style={mainMediaHeight > 0 ? { '--media-rail-height': `${mainMediaHeight}px` } : undefined}
                  >
                    <div className="relative h-full">
                      {mediaRailUi.canScrollUp ? (
                        <button
                          type="button"
                          onClick={() => scrollMediaRail(-1)}
                          className="absolute left-1/2 top-1 z-20 hidden h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full border border-[#d9a1be] bg-white/90 text-[#a51b64] shadow-sm backdrop-blur-sm transition-all duration-300 hover:scale-110 hover:border-theme-primary/40 hover:bg-white hover:text-theme-primary hover:shadow-lg hover:shadow-theme-primary/25 active:scale-95 lg:flex"
                          aria-label="Subir miniaturas"
                        >
                          <ChevronUp className="h-5 w-5" />
                        </button>
                      ) : null}

                      <div
                        ref={mediaRailRef}
                        className={`flex gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden lg:h-full lg:flex-col lg:overflow-y-auto lg:overflow-x-hidden ${
                          mediaRailUi.canScrollUp ? 'lg:pt-12' : 'lg:pt-0'
                        } ${
                          mediaRailUi.canScrollDown ? 'lg:pb-12' : 'lg:pb-0'
                        }`}
                      >
                        {images.map((img, index) => (
                          <button
                            key={`img-${index}`}
                            onClick={() => setSelectedImage(index)}
                            className={`relative h-28 w-28 flex-shrink-0 overflow-hidden rounded-none border-2 transition-all lg:h-32 lg:w-32 ${
                              selectedImage === index
                                ? 'border-theme-primary ring-2 ring-theme-primary/30'
                                : 'border-transparent hover:border-gray-200'
                            }`}
                          >
                            <img src={resolveImageUrl(imageThumbs[index] || img)} alt="" className="h-full w-full object-cover" loading="lazy" draggable={false} onDragStart={(e) => e.preventDefault()} />
                          </button>
                        ))}

                        {galleryVideos.map((video, index) => (
                          <button
                            key={video.id || `vid-${index}`}
                            onClick={() => setSelectedImage(images.length + index)}
                            className={`relative flex h-28 w-28 flex-shrink-0 items-center justify-center overflow-hidden rounded-none border-2 bg-gray-100 transition-all lg:h-32 lg:w-32 ${
                              selectedImage === (images.length + index)
                                ? 'border-theme-primary ring-2 ring-theme-primary'
                                : 'border-transparent hover:border-gray-200'
                            }`}
                          >
                            <div className="absolute inset-0">
                              {renderVideoPreviewSurface(video.videoUrl)}
                            </div>
                            <div className="absolute inset-0 bg-black/25" />
                            <PlayCircle className="relative z-10 h-6 w-6 text-white drop-shadow" />
                          </button>
                        ))}
                      </div>

                      {mediaRailUi.canScrollDown ? (
                        <button
                          type="button"
                          onClick={() => scrollMediaRail(1)}
                          className="absolute left-1/2 bottom-1 z-20 hidden h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full border border-[#d9a1be] bg-white/90 text-[#a51b64] shadow-sm backdrop-blur-sm transition-all duration-300 hover:scale-110 hover:border-theme-primary/40 hover:bg-white hover:text-theme-primary hover:shadow-lg hover:shadow-theme-primary/25 active:scale-95 lg:flex"
                          aria-label="Descer miniaturas"
                        >
                          <ChevronDown className="h-5 w-5" />
                        </button>
                      ) : null}
                    </div>
                  </div>

                  <div className="order-1 w-full lg:order-2 lg:flex-1">
                    {/* Main Image or Video */}
                    <div
                      ref={mainMediaContainerRef}
                      className="relative flex min-h-[420px] w-full items-center justify-center overflow-hidden bg-white group sm:min-h-[500px] lg:min-h-0 dark:bg-gray-900"
                      style={detailMediaContainerStyle}
                    >
                      {selectedImage >= images.length && selectedGalleryVideo ? (
                        <div className="w-full h-full">
                          {getYouTubeId(selectedGalleryVideo.videoUrl) ? (
                            <iframe
                              className="w-full h-full bg-black dark:bg-gray-900"
                              src={`https://www.youtube.com/embed/${getYouTubeId(selectedGalleryVideo.videoUrl)}?autoplay=1&mute=0`}
                              title="YouTube video player"
                              frameBorder="0"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                            ></iframe>
                          ) : (
                            <video
                              className="w-full h-full bg-black dark:bg-gray-900 object-contain"
                              src={resolveImageUrl(selectedGalleryVideo.videoUrl)}
                              controls
                              autoPlay
                              muted
                              playsInline
                            >
                              <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 gap-4">
                                <PlayCircle size={64} />
                                <p className="font-bold">Vídeo não disponível</p>
                              </div>
                            </video>
                          )}
                        </div>
                      ) : (
                        images.length > 0 && !imageError ? (
                          <motion.div
                            className={`relative w-full h-full flex items-center justify-center ${isZoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'}`}
                            onMouseMove={handleMouseMove}
                            onClick={() => setIsZoomed(!isZoomed)}
                            onMouseLeave={() => setIsZoomed(false)}
                            drag={isZoomed ? false : "x"}
                            dragConstraints={{ left: 0, right: 0 }}
                            onDragEnd={(e, { offset, velocity }) => {
                              if (isZoomed) return;
                              if (!isGallerySwipeGesture(offset.x, velocity.x)) return;
                              if (offset.x < 0 || velocity.x < 0) {
                                handleNextImage();
                              } else if (offset.x > 0 || velocity.x > 0) {
                                handlePrevImage();
                              }
                            }}
                          >
                            <img
                              ref={mainImageElementRef}
                              src={resolveImageUrl(images[selectedImage])}
                              alt={imageAlts[selectedImage] || product.name}
                              onError={() => setImageError(true)}
                              loading="eager"
                              className={`h-full w-full object-contain p-0 transition-transform duration-200 ${isZoomed ? 'scale-150' : 'scale-100'}`}
                              draggable="false"
                              style={isZoomed ? {
                                transformOrigin: `${zoomPos.x}% ${zoomPos.y}%`
                              } : {}}
                            />
                          </motion.div>
                        ) : (
                          <div className="flex flex-col items-center justify-center text-gray-400 gap-4">
                            <Box size={80} />
                            <p className="text-xl font-bold uppercase">Imagem não disponível</p>
                          </div>
                        )
                      )}

                      {selectedImage < images.length && (
                        <div className="absolute top-6 left-6 flex flex-col gap-2">
                          {product.isNew && (
                            <span className="bg-sky-400 text-white text-xs font-bold px-3 py-1 rounded-full shadow-sm">
                              +3 ANOS
                            </span>
                          )}
                        </div>
                      )}

                      {totalGalleryItems > 1 && (
                        <div
                          className="absolute inset-y-0 z-20 flex items-center justify-between pointer-events-none"
                          style={{
                            left: `${mainMediaNavInset.left}px`,
                            right: `${mainMediaNavInset.right}px`
                          }}
                        >
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={handlePrevImage}
                            className="pointer-events-auto h-12 w-12 rounded-none border-0 bg-transparent p-0 text-[#a51b64] shadow-none transition-all duration-300 hover:scale-110 hover:bg-transparent hover:text-theme-primary active:scale-95"
                          >
                            <ChevronLeft className="h-10 w-10 stroke-[1.5]" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={handleNextImage}
                            className="pointer-events-auto h-12 w-12 rounded-none border-0 bg-transparent p-0 text-[#a51b64] shadow-none transition-all duration-300 hover:scale-110 hover:bg-transparent hover:text-theme-primary active:scale-95"
                          >
                            <ChevronRight className="h-10 w-10 stroke-[1.5]" />
                          </Button>
                        </div>
                      )}
                    </div>

                    {totalGalleryItems > 1 && (
                      <div className="mt-2 flex items-center justify-center gap-2">
                        {Array.from({ length: totalGalleryItems }).map((_, index) => {
                          const isActive = selectedImage === index;
                          return (
                            <button
                              key={`gallery-dot-${index}`}
                              type="button"
                              onClick={() => setSelectedImage(index)}
                              aria-label={`Ir para mídia ${index + 1}`}
                              className={`rounded-full transition-all duration-300 shadow-sm backdrop-blur-sm ${
                                isActive
                                  ? 'h-2.5 w-9 bg-theme-primary/75'
                                  : 'h-2.5 w-2.5 bg-gray-400/45 hover:bg-gray-400/65'
                              }`}
                            />
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                <AnimatePresence>
                  {floatingPreviewVideo && !isCartOpen && !isFloatingVideoDismissed && !isFloatingVideoExpanded && (
                    <motion.div
                      ref={floatingVideoCardRef}
                      drag
                      dragMomentum={false}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1, x: floatingVideoPosition.x, y: floatingVideoPosition.y }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                      onDragStart={() => {
                        floatingVideoSuppressOpenUntilRef.current = Date.now() + 1000;
                        floatingVideoDragStartPositionRef.current = {
                          x: floatingVideoPosition.x,
                          y: floatingVideoPosition.y
                        };
                      }}
                      onDragEnd={(_, info) => {
                        const distance = Math.hypot(info.offset.x, info.offset.y);
                        // If it was a real drag (moved more than 5px), suppress click for longer
                        if (distance > 5) {
                          floatingVideoSuppressOpenUntilRef.current = Date.now() + 800;
                        }
                        
                        setFloatingVideoPosition((current) => clampFloatingVideoPosition({
                          x: current.x + info.offset.x,
                          y: current.y + info.offset.y
                        }));
                      }}
                      className="fixed left-0 top-0 z-[75] w-[96px] cursor-grab touch-none active:cursor-grabbing sm:w-[104px]"
                      style={{ x: floatingVideoPosition.x, y: floatingVideoPosition.y }}
                    >
                      <div className="relative overflow-visible">
                        <button
                          type="button"
                          onClick={handleCloseFloatingVideo}
                          className="absolute -left-3 -top-3 z-20 flex h-7 w-7 items-center justify-center rounded-full bg-white text-gray-500 shadow-md transition-colors hover:text-theme-primary"
                          aria-label="Fechar vídeo do produto"
                        >
                          <X className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onPointerDown={(e) => {
                            floatingVideoDragStartPositionRef.current = { x: e.clientX, y: e.clientY };
                          }}
                          onClick={(event) => {
                            const startPos = floatingVideoDragStartPositionRef.current || { x: 0, y: 0 };
                            const distance = Math.hypot(event.clientX - startPos.x, event.clientY - startPos.y);
                            
                            // Suppress click if we actually dragged or if the time-based lock is active
                            if (distance > 5 || Date.now() < floatingVideoSuppressOpenUntilRef.current) {
                              event.preventDefault();
                              event.stopPropagation();
                              return;
                            }
                            setIsFloatingVideoExpanded(true);
                          }}
                          className="group relative block aspect-[9/16] w-full overflow-hidden rounded-[8px] border-2 border-[#a51b64] bg-white shadow-lg shadow-theme-primary/10"
                        >
                          <div className="absolute inset-0">
                            {renderFloatingVideoCardSurface(
                              floatingPreviewVideo.videoUrl,
                              floatingPreviewVideo.previewDurationSeconds,
                              floatingVideoPreviewCycle
                            )}
                          </div>
                          <div className="absolute inset-0 bg-black/10 transition-colors group-hover:bg-black/0" />
                        </button>
                        
                        <AnimatePresence>
                          {showFloatingVideoLabel && (
                            <motion.div
                              initial={{ opacity: 0, scaleX: 0 }}
                              animate={{ opacity: 1, scaleX: 1 }}
                              exit={{ opacity: 0, scaleX: 0 }}
                              transition={{
                                scaleX: { duration: 0.55, ease: 'linear' },
                                opacity: { duration: 0.35, ease: 'linear' }
                              }}
                              style={{ willChange: 'transform, opacity', transformOrigin: 'left center' }}
                              className="absolute left-full top-1/2 -translate-y-1/2 z-10 flex items-center"
                            >
                              <div className="bg-[#a51b64] text-white text-xs font-bold px-4 py-2 rounded-r-full shadow-md whitespace-nowrap">
                                VÍDEO DO PRODUTO
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <AnimatePresence>
                  {floatingPreviewVideo && !isCartOpen && isFloatingVideoDismissed && (
                    <motion.button
                      ref={floatingVideoReopenButtonRef}
                      type="button"
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -12 }}
                      onClick={handleReopenFloatingVideo}
                      className="fixed left-0 top-1/2 z-[74] flex h-[136px] w-[32px] -translate-y-1/2 items-center justify-center rounded-r-xl border border-l-0 border-gray-200 bg-white/95 px-0.5 py-2 text-gray-700 shadow-lg backdrop-blur-sm transition-colors hover:border-theme-primary hover:text-theme-primary"
                    >
                      <span className="text-sm font-medium" style={{ writingMode: 'vertical-rl', textOrientation: 'mixed' }}>
                        Vídeo do produto
                      </span>
                    </motion.button>
                  )}
                </AnimatePresence>

                <AnimatePresence>
                  {!isCartOpen && floatingVideoTransition && (
                    <motion.div
                      initial={{ opacity: 0.95, ...floatingVideoTransition.from }}
                      animate={{ opacity: 0.8, ...floatingVideoTransition.to }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                      onAnimationComplete={() => setFloatingVideoTransition(null)}
                      className="pointer-events-none fixed z-[76] overflow-hidden rounded-[8px] border-2 border-[#a51b64] bg-white shadow-lg"
                    >
                      <div className="h-full w-full">
                        {renderVideoPreviewSurface(floatingVideoTransition.videoUrl)}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <AnimatePresence>
                  {floatingPreviewVideo && !isCartOpen && isFloatingVideoExpanded && (
                    <>
                      <motion.button
                        type="button"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={handleCloseFloatingVideoExpanded}
                        className="fixed inset-0 z-[88] bg-black/90 backdrop-blur-sm"
                        aria-label="Fechar visualização ampliada do vídeo"
                      />
                      <motion.div
                        initial={{ opacity: 0, scale: 0.92, y: 24 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 16 }}
                        transition={{ duration: 0.24, ease: 'easeOut' }}
                        className="fixed inset-0 z-[89] flex items-center justify-center p-3 sm:p-6"
                        onClick={handleCloseFloatingVideoExpanded}
                      >
                        <div className="mx-auto flex max-h-[92vh] w-full max-w-[360px] flex-col overflow-hidden rounded-2xl bg-[#111] shadow-2xl sm:max-w-[390px]" onClick={(e) => e.stopPropagation()}>
                          <div className="relative w-full aspect-[5/8] sm:aspect-[9/16] overflow-hidden bg-black">
                            {getYouTubeId(floatingPreviewVideo.videoUrl) ? (
                              <iframe
                                className="pointer-events-none h-full w-full border-0 origin-center scale-x-[1.12] sm:scale-x-[1.04]"
                                src={`https://www.youtube-nocookie.com/embed/${getYouTubeId(floatingPreviewVideo.videoUrl)}?rel=0&controls=0&modestbranding=1&playsinline=1&enablejsapi=0&fs=0&disablekb=1&iv_load_policy=3&cc_load_policy=0&autoplay=1&loop=1&playlist=${getYouTubeId(floatingPreviewVideo.videoUrl)}&mute=${isFloatingVideoExpandedMuted ? '1' : '0'}`}
                                title="Player de vídeo"
                                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                                referrerPolicy="strict-origin-when-cross-origin"
                              />
                            ) : (
                              <video
                                className="h-full w-full object-contain"
                                src={resolveMediaUrl(floatingPreviewVideo.videoUrl)}
                                autoPlay
                                controls={false}
                                muted={isFloatingVideoExpandedMuted}
                                playsInline
                                loop
                              />
                            )}
                            <button
                              type="button"
                              onClick={handleCloseFloatingVideoExpanded}
                              className="absolute right-3 top-3 z-10 inline-flex h-11 w-11 items-center justify-center rounded-lg bg-white/95 text-slate-800 shadow hover:bg-white"
                              aria-label="Fechar vídeo ampliado"
                            >
                              <X className="h-5 w-5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setIsFloatingVideoExpandedMuted((prev) => !prev)}
                              className="absolute right-3 bottom-3 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-slate-800 shadow hover:bg-white"
                              aria-label={isFloatingVideoExpandedMuted ? 'Ativar som' : 'Silenciar'}
                            >
                              {isFloatingVideoExpandedMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>

                {(productData.virtualTryOnEnabled !== false && productData.virtual_try_on_enabled !== false) && (
                  <div className="flex justify-center pt-2 lg:pl-32">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsVirtualTryOnOpen(true)}
                      className="rounded-none border-gray-300 px-7 py-6 text-base font-medium text-gray-700 hover:text-theme-primary hover:border-theme-primary hover:bg-theme-primary/5"
                    >
                      <Sparkles className="w-4 h-4 mr-2 text-theme-primary" />
                      Provador Virtual
                    </Button>
                  </div>
                )}
              </div>

              {/* Center Column: Product Info - Spans 6 cols */}
              <div className={`${detailInfoColSpanClassMap[detailInfoDesktopSpan] || 'lg:col-span-4'} flex flex-col gap-4`}>
                <div>
                  <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 leading-tight mb-2">
                    {product.name}
                  </h1>

                  {productBrandName && (
                    detailBrandLinkUrl ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (detailBrandOpensNewTab) {
                            window.open(detailBrandLinkUrl, '_blank', 'noopener,noreferrer');
                            return;
                          }
                          if (/^https?:\/\//i.test(detailBrandLinkUrl)) {
                            window.location.href = detailBrandLinkUrl;
                            return;
                          }
                          navigate(detailBrandLinkUrl);
                        }}
                        className={`mb-4 transition-opacity hover:opacity-80 ${detailBrandTextClass}`}
                        style={detailBrandInlineStyle}
                      >
                        {productBrandName}
                      </button>
                    ) : (
                      <p className={`mb-4 ${detailBrandTextClass}`} style={detailBrandInlineStyle}>
                        {productBrandName}
                      </p>
                    )
                  )}
                  
                  <div className="prose prose-sm prose-neutral prose-a:text-theme-primary prose-strong:text-gray-900 text-gray-600 mb-6">
                    <p className="line-clamp-4">
                      {cleanedDescription || ''}
                    </p>
                  </div>

                  {infoSectionId && (
                  <div className="flex flex-col gap-2 text-sm font-medium">
                    <button onClick={() => scrollToSection(infoSectionId)} className="text-left underline text-gray-500 hover:text-theme-primary transition-colors">
                      Mais informações
                    </button>
                  </div>
                  )}
                </div>
                
                {/* Color Selection */}
                {productData.colors && productData.colors.filter(c => c.isActive !== false).length > 0 && (
                  <div ref={colorDropdownWrapperRef} className="flex flex-col gap-3 my-2">
                    <div className="relative">
                      {/* Selected Color Dropdown-like display */}
                      <button 
                        type="button"
                        onClick={() => setIsColorDropdownOpen(!isColorDropdownOpen)}
                        className="w-full border border-gray-200 rounded-xl p-3 flex justify-between items-center bg-white cursor-pointer hover:border-theme-primary transition-colors focus:outline-none focus:ring-2 focus:ring-theme-primary"
                      >
                        <div className="flex items-center gap-3">
                          {!(selectedColor?.isTextOnly || selectedColor?.is_text_only) && (
                            renderColorSwatch(selectedColor, { sizeClass: 'w-14 h-14', textClass: 'text-[10px]' })
                          )}
                          <span className="text-sm font-medium text-gray-700">
                            {selectedColor?.name || 'Selecione...'}
                          </span>
                        </div>
                        <ChevronRight className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${isColorDropdownOpen ? '-rotate-90' : 'rotate-90'}`} />
                      </button>

                      {/* Dropdown Options (absolute positioned to overlap) */}
                      <AnimatePresence>
                        {isColorDropdownOpen && (
                          <motion.div 
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-lg z-50 overflow-hidden flex flex-col max-h-60 overflow-y-auto"
                          >
                            {productData.colors.filter(c => c.isActive !== false).map((color, idx) => {
                              const isSelected = selectedColor?.id === color.id;
                              return (
                                <div
                                  key={`drop-${color.id ?? 'no-id'}-${idx}`}
                                  onClick={() => {
                                    setSelectedColor(color);
                                    setIsColorDropdownOpen(false);
                                  }}
                                  className={`flex items-center gap-3 p-3 cursor-pointer transition-colors ${
                                    isSelected ? 'bg-gray-50' : 'hover:bg-gray-50'
                                  }`}
                                >
                                  {renderColorSwatch(color, { sizeClass: 'w-8 h-8', textClass: 'text-[8px]' })}
                                  <span className={`text-sm ${isSelected ? 'font-bold text-gray-900' : 'font-medium text-gray-700'}`}>
                                    {color.name}
                                  </span>
                                  {getAvailableStock(color) <= 0 ? (
                                    <span className="ml-auto text-[11px] font-bold text-red-500">
                                      Sem estoque
                                    </span>
                                  ) : null}
                                </div>
                              );
                            })}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Fixed Color Options Carousel (Always visible) */}
                    <div className="relative mt-4">
                      {colorsRailUi.canScrollLeft ? (
                        <button
                          type="button"
                          onClick={() => scrollColorsRail(-1)}
                          className="absolute left-1 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-[#d9a1be] bg-white/95 text-[#a51b64] shadow-sm backdrop-blur-sm transition-all duration-300 hover:scale-110 hover:border-theme-primary/40 hover:bg-white hover:text-theme-primary hover:shadow-lg hover:shadow-theme-primary/25 active:scale-95"
                          aria-label="Rolar cores para a esquerda"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                      ) : null}
                      <div
                        ref={colorsRailRef}
                        className={`flex w-full gap-4 overflow-x-auto hide-scrollbar cursor-grab select-none py-4 ${
                          colorsRailUi.canScrollLeft ? 'pl-12' : 'pl-3'
                        } ${
                          colorsRailUi.canScrollRight ? 'pr-12' : 'pr-3'
                        }`}
                        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                        onMouseDown={startColorsRailDrag}
                        onClickCapture={handleColorsRailClickCapture}
                        onDragStart={(event) => event.preventDefault()}
                      >
                        {productData.colors.filter(c => c.isActive !== false).map((color, idx) => {
                          const isSelected = selectedColor?.id === color.id;
                          return (
                            <button
                              key={`color-${color.id ?? 'no-id'}-${idx}`}
                              onClick={() => {
                                setSelectedColor(color);
                              }}
                              className="flex flex-col items-center gap-2 flex-shrink-0 group relative z-0"
                            >
                              <div className={`transition-all duration-300 relative ${
                                isSelected 
                                  ? 'ring-2 ring-offset-2 ring-theme-primary scale-110' 
                                  : 'hover:scale-105'
                              }`}>
                                {renderColorSwatch(color, { sizeClass: 'w-20 h-20', textClass: 'text-[10px]' })}
                                {/* Cross line if out of stock */}
                                {color.stock === 0 && (
                                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                    <div className="w-full h-0.5 bg-red-500 -rotate-45 z-10" />
                                  </div>
                                )}
                              </div>
                              {!(color.isTextOnly || color.is_text_only) && (
                                <span className={`mt-1.5 text-[10px] uppercase font-bold tracking-wider text-center w-20 whitespace-normal break-words leading-tight ${isSelected ? 'text-theme-primary' : 'text-gray-400 group-hover:text-gray-600'}`}>
                                  {color.name}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                      {colorsRailUi.canScrollRight ? (
                        <button
                          type="button"
                          onClick={() => scrollColorsRail(1)}
                          className="absolute right-1 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-[#d9a1be] bg-white/95 text-[#a51b64] shadow-sm backdrop-blur-sm transition-all duration-300 hover:scale-110 hover:border-theme-primary/40 hover:bg-white hover:text-theme-primary hover:shadow-lg hover:shadow-theme-primary/25 active:scale-95"
                          aria-label="Rolar cores para a direita"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      ) : null}
                    </div>
                  </div>
                )}
                
                <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xl sticky top-24">
                  <div className="flex flex-col mb-6">
                    <div className="flex flex-col">
                        {shouldShowLowStockAlert && (
                          <div className="mb-3 inline-flex w-fit max-w-full items-center gap-2 rounded-md bg-[#f8dede] px-4 py-2.5 text-base font-semibold leading-none text-[#ef4444]">
                            <Clock3 className="h-4 w-4 shrink-0 stroke-[2.2]" />
                            <span>Corra, últimas unidades disponíveis!</span>
                          </div>
                        )}
                        {discount > 0 && (
                          <span className="text-sm text-gray-400 line-through">
                            {formatCurrency(basePrice)}
                          </span>
                        )}
                        <span className="text-4xl font-black text-gray-900 leading-tight">
                          {formatCurrency(currentPrice)}
                        </span>
                    </div>
                    
                    <div className="mt-4 flex flex-col gap-2">
                       <div className="flex items-start gap-2 text-sm text-gray-600">
                         <div>
                           {discount > 0 && (
                             <p className="text-base text-green-600 font-bold">
                               {discount}% OFF à vista
                             </p>
                           )}
                         </div>
                       </div>

                       {activeCashbackRule && (
                        <span className="inline-flex items-center gap-1.5 bg-sky-100 text-sky-700 text-[10px] font-bold px-3 py-1.5 rounded-full uppercase tracking-wider w-full justify-center">
                          <Check className="w-3 h-3" />
                          Receba {activeCashbackRule.type === 'PERCENTUAL' ? `${parseFloat(activeCashbackRule.value)}%` : formatCurrency(parseFloat(activeCashbackRule.value))} Cashback!
                        </span>
                       )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 pt-4 border-t border-gray-100">
                     <div className="flex flex-col gap-2">
                        <span className="text-xs font-bold text-gray-500 uppercase tracking-wider w-40 text-center">Quantidade:</span>
                        <div className="flex items-center gap-3">
                          <div className="flex items-center bg-gray-50 border border-gray-200 rounded-xl h-12 w-40">
                            <button 
                              onClick={() => setQuantity(Math.max(1, quantity - 1))}
                              className="w-12 h-full flex items-center justify-center text-gray-400 hover:text-theme-primary transition-colors"
                              disabled={quantity <= 1}
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                            <div className="flex-1 text-center font-bold text-gray-700">{quantity}</div>
                            <button 
                              onClick={() => setQuantity(Math.min(selectedAvailableStock || 1, quantity + 1))}
                              className={`w-12 h-full flex items-center justify-center text-gray-400 transition-colors disabled:opacity-40 ${
                                isQuantityIncreaseBlockedByStock ? 'hover:text-red-500' : 'hover:text-theme-primary'
                              }`}
                              disabled={!canPurchaseCurrentSelection || quantity >= selectedAvailableStock}
                              style={isQuantityIncreaseBlockedByStock ? { cursor: STOCK_LIMIT_CURSOR } : undefined}
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>

                          <Button
                            onClick={() => {
                              handleAddToCart();
                            }}
                            disabled={!canPurchaseCurrentSelection}
                            className="h-12 flex-1 btn-primary font-bold text-base rounded-xl shadow-lg shadow-primary/30 transition-all uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-60"
                          >
                            {renderBuyButtonIcon('w-5 h-5 shrink-0')}
                            {canPurchaseCurrentSelection ? 'Comprar' : 'Indisponivel'}
                          </Button>
                        </div>
                        {shouldShowStockAlertButton && (
                          <Button
                            type="button"
                            onClick={openStockAlertModal}
                            className="h-12 w-full rounded-xl border border-[#d8a7be] bg-white font-bold text-[#9d174d] shadow-sm transition-all hover:border-[#c7789b] hover:bg-[#fff5fa]"
                          >
                            Avise-me quando chegar
                          </Button>
                        )}
                     </div>

                  </div>

                  <div className="mt-6 pt-6 border-t border-gray-100">
                     <div className="flex items-center gap-2 mb-3">
                       <Truck className="w-4 h-4 text-gray-400" />
                       <span className="text-sm font-bold text-gray-700">Calcular frete</span>
                     </div>
                     <div className="relative flex items-center group/freight">
                       <input
                          type="text"
                          placeholder="00000-000"
                          value={zipCode}
                          onChange={(e) => {
                            const value = e.target.value
                              .replace(/\D/g, '')
                              .replace(/(\d{5})(\d)/, '$1-$2')
                              .replace(/(-\d{3})(\d+?)$/, '$1');
                            setZipCode(value);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              calculateFreight();
                            }
                          }}
                          maxLength={9}
                          className="w-full h-11 pl-4 pr-14 rounded-xl border border-gray-200 focus:border-theme-primary focus:outline-none text-sm bg-gray-50 transition-all"
                       />
                      <button 
                        onClick={calculateFreight}
                        className="absolute right-1.5 h-8 px-4 btn-primary font-bold rounded-full text-[10px] shadow-lg shadow-primary/30 hover:bg-primary/90 transition-all active:scale-95 tracking-widest text-primary-foreground"
                      >
                         OK
                       </button>
                     </div>
                     <a 
                       href="https://buscacepinter.correios.com.br/app/endereco/index.php" 
                       target="_blank" 
                       rel="noopener noreferrer"
                       className="text-[10px] text-gray-400 underline mt-2 inline-block hover:text-theme-link"
                     >
                       Não sei meu CEP
                     </a>

                     <AnimatePresence mode="wait">
                       {isCalculating && (
                         <div key="calculating" className="mt-4 flex items-center justify-center text-theme-primary gap-2">
                           <div className="w-3 h-3 border-2 border-theme-primary border-t-transparent rounded-full animate-spin" />
                           <span className="text-xs font-bold">Calculando...</span>
                         </div>
                       )}

                       {shippingOptions && (
                         <motion.div 
                           key="shipping-results"
                           initial={{ opacity: 0, height: 0 }} 
                           animate={{ opacity: 1, height: 'auto' }}
                           className="mt-4 space-y-2"
                         >
                           {shippingOptions.slice(0, 3).map((opt, index) => (
                             <div key={`${opt.id}-${index}`} className="flex justify-between items-center py-2 border-b border-gray-100 text-xs">
                               <div className="flex items-center gap-2">
                                 <span className="font-bold text-gray-700">{opt.name}</span>
                                 <span className="text-gray-400">
                                   {opt.days === 0 ? 'Hoje' : `${opt.days}d`}
                                 </span>
                               </div>
                               <div className="font-bold text-theme-primary">
                                 {opt.price === 0 ? 'Grátis' : formatCurrency(opt.price)}
                                </div>
                             </div>
                           ))}
                           {shippingOptions.length > 3 && (
                             <p className="text-[10px] text-center text-gray-400 italic mt-2">
                               + {shippingOptions.length - 3} opções disponíveis
                             </p>
                           )}
                         </motion.div>
                       )}
                     </AnimatePresence>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Sections (Vertical Layout) */}
            <div className="border-t border-gray-100 bg-gray-50/50">
               {productContentSections.length > 0 && productContentSections.map((section) => {
                 const isExpanded = !!section.locked || expandedContentSectionId === section.id;

                 return (
                   <div
                     key={section.id}
                     id={`product-content-section-${section.id}`}
                     className="border-b border-gray-200 bg-white"
                   >
                     <button
                       type="button"
                       onClick={() => {
                         if (section.locked) return;
                         setExpandedContentSectionId((current) => (current === section.id ? null : section.id));
                       }}
                       className={`flex w-full items-center justify-between gap-4 px-6 py-5 text-left lg:px-10 ${section.locked ? 'cursor-default' : ''}`}
                     >
                       <div className="min-w-0">
                         <h3 className="text-lg font-bold text-gray-900 lg:text-xl">{section.title}</h3>
                       </div>
                       {!section.locked ? (
                         <ChevronDown className={`h-5 w-5 shrink-0 text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                       ) : null}
                     </button>

                     {isExpanded ? (
                       <div className="px-6 pb-6 lg:px-10 lg:pb-10">
                        {section.renderType === 'specs' ? (
                           <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                             <table className="w-full text-left text-sm">
                               <thead className="bg-gray-50 text-gray-500 font-medium">
                                 <tr>
                                   <th className="p-4 w-1/3">Propriedade</th>
                                   <th className="p-4">Especificação</th>
                                 </tr>
                               </thead>
                               <tbody className="divide-y divide-gray-100">
                                 {section.renderContent.map((spec, index) => (
                                   <tr key={`${section.id}-spec-${index}`} className="hover:bg-gray-50/50">
                                     <td className="p-4 font-bold text-gray-900">{spec.label || spec.name}</td>
                                     <td className="p-4 text-gray-700">{spec.value}</td>
                                   </tr>
                                 ))}
                               </tbody>
                             </table>
                           </div>
                          ) : section.renderType === 'copy_image' ? (
                           <div className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm">
                             <img
                               src={section.renderContent}
                               alt={`${productData.name} - imagem copy`}
                               className="w-full max-h-[960px] object-contain bg-white"
                               loading="lazy"
                             />
                           </div>
                          ) : (
                           <div className="max-w-none">
                             <p className={detailDescriptionTextClass} style={detailDescriptionInlineStyle}>
                               {section.renderContent}
                             </p>
                           </div>
                         )}
                       </div>
                     ) : null}
                   </div>
                 );
               })}

               {/* 3. Sugestões para você */}
               {relatedProducts.length > 0 && (
                 <div className="p-6 lg:p-10 border-b border-gray-200">
                   <div className="flex items-center gap-3 mb-6">
                     <h3 className="font-bold text-xl text-gray-900">Sugestões para você</h3>
                   </div>
                   <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                     {relatedProducts.map((relatedProduct, idx) => (
                       <ProductCard 
                        key={`related-${relatedProduct.id ?? 'no-id'}-${idx}`} 
                         product={relatedProduct} 
                         index={idx}
                         onAddToCart={onAddToCart}
                         onClick={() => {
                           navigate(`/produto/${relatedProduct.id}`);
                           window.scrollTo(0, 0);
                         }} 
                       />
                     ))}
                   </div>
                 </div>
               )}

               {/* 4. Avaliações */}
               <div className="p-6 lg:p-10 border-b border-gray-200">
                 <div className="flex items-center gap-3 mb-6">
                   <Star className="text-icon" size={24} />
                   <h3 className="font-bold text-xl text-gray-900">Avaliações</h3>
                 </div>
                 
                 <div className="space-y-8">
                      {/* Summary Header */}
                      <div className="flex flex-col md:flex-row gap-8 items-start md:items-center bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
                        <div className="text-center md:text-left">
                          <h4 className="text-5xl font-black text-gray-900 mb-1">
                            {productData.rating_avg ? parseFloat(productData.rating_avg).toFixed(1) : '0.0'}
                          </h4>
                          <div className="flex text-yellow-400 justify-center md:justify-start mb-2">
                            {[...Array(5)].map((_, i) => (
                              <Star key={i} size={20} className={(productData.rating_avg && i < Math.round(productData.rating_avg)) ? 'fill-current' : 'text-gray-200'} />
                            ))}
                          </div>
                          <p className="text-sm text-gray-500 font-bold uppercase tracking-widest">
                            {productData.rating_count || 0} AVALIAÇÕES
                          </p>
                        </div>

                        <div className="flex-1 w-full space-y-2">
                          {[5, 4, 3, 2, 1].map((rating) => {
                            const count = reviews.filter(r => r.rating === rating).length;
                            const percentage = reviews.length > 0 ? (count / reviews.length) * 100 : 0;
                            return (
                              <div key={rating} className="flex items-center gap-4 text-sm">
                                <span className="w-3 font-bold text-gray-600">{rating}</span>
                                <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                                  <div 
                                    className="h-full bg-yellow-400 rounded-full" 
                                    style={{ width: `${percentage}%` }}
                                  />
                                </div>
                                <span className="w-10 text-right text-gray-400 font-medium">{Math.round(percentage)}%</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Reviews List */}
                      <div className="space-y-6">
                        {reviews.length > 0 ? (
                          reviews.map((review, index) => (
                            <div key={`review-${review.id ?? 'no-id'}-${index}`} className="p-6 bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                              <div className="flex justify-between items-start mb-4">
                                <div>
                                  <div className="flex items-center gap-2 mb-1">
                                    <div className="flex text-yellow-400">
                                      {[...Array(5)].map((_, i) => (
                                        <Star key={i} size={14} className={i < review.rating ? 'fill-current' : 'text-gray-200'} />
                                      ))}
                                    </div>
                                    <span className="text-sm font-black text-gray-900">{review.title}</span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm font-bold text-gray-800">{review.first_name}</span>
                                    {review.is_verified && (
                                      <span className="flex items-center gap-1 text-[10px] font-black text-green-600 bg-green-50 px-2 py-0.5 rounded-full uppercase tracking-tighter border border-green-100">
                                        <Check size={10} />
                                        Compra Verificada
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <span className="text-xs text-gray-400 font-medium">
                                  {new Date(review.created_at).toLocaleDateString('pt-BR')}
                                </span>
                              </div>
                              <p className="text-gray-600 text-sm leading-relaxed">{review.comment}</p>
                              
                              {review.media && review.media.length > 0 && (
                                <div className="flex gap-2 mt-4">
                                  {review.media.map((item, idx) => (
                                    <div key={`review-media-${item.url || 'no-url'}-${idx}`} className="w-20 h-20 rounded-xl overflow-hidden border border-gray-100">
                                      <img src={item.url} alt="" className="w-full h-full object-cover" />
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))
                        ) : (
                          <div className="text-center py-10 bg-white rounded-3xl border border-dashed border-gray-200">
                            <p className="text-gray-500 font-medium italic">Esse produto ainda não tem avaliações</p>
                          </div>
                        )}
                      </div>
                 </div>
               </div>

               {/* 4. Perguntas */}
               <div className="p-6 lg:p-10">
                 <div className="flex items-center gap-3 mb-6">
                   <MessageCircle className="text-icon" size={24} />
                   <h3 className="font-bold text-xl text-gray-900">Perguntas & Respostas</h3>
                 </div>

                 <div className="space-y-6">
                      {/* Search Section */}
                      <div className="bg-white rounded-2xl border border-gray-200 p-6">
                        <h4 className="font-bold text-gray-700 mb-4 text-base">Confira se já existe uma resposta pra sua dúvida</h4>
                        <div className="relative">
                          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                          <input 
                            type="text"
                            placeholder="Pesquise nas perguntas anteriores: o que você procura saber?"
                            className="w-full h-12 pl-12 pr-4 bg-gray-50 border border-gray-300 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-theme-primary transition-all"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                          />
                        </div>
                      </div>

                      {/* Ask Question Section */}
                      <div className="bg-white rounded-2xl border border-gray-200 p-6">
                        <h4 className="font-bold text-gray-800 mb-2">Ainda tem dúvidas?</h4>
                        <p className="text-sm text-gray-500 mb-4">
                          Tire suas dúvidas sobre este produto. Nossa equipe responde em pouco tempo.
                        </p>
                        <form onSubmit={handleSubmitQuestion} className="space-y-3">
                          <textarea
                            spellCheck="false"
                            value={questionText}
                            onChange={(e) => setQuestionText(e.target.value)}
                            rows={3}
                            className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-theme-primary resize-none"
                            placeholder={user ? "Escreva aqui sua pergunta sobre o produto..." : "Faça login para enviar uma pergunta."}
                            disabled={isSubmittingQuestion || !user}
                          />
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                            <span className="text-xs text-gray-400">
                              {user ? `Perguntando como ${user.name || 'cliente'}` : 'Você precisa estar logado para enviar uma pergunta.'}
                            </span>
                            <Button
                              type="submit"
                              disabled={isSubmittingQuestion || !user}
                              className="h-10 px-6 btn-primary font-bold rounded-lg transition-all"
                            >
                              {isSubmittingQuestion ? 'Enviando...' : 'Enviar pergunta'}
                            </Button>
                          </div>
                        </form>
                      </div>

                      {/* Questions Count Header */}
                      {!isLoadingQuestions && questions.length > 0 && (
                        <div className="bg-gray-50 border-y border-gray-200 px-6 py-3 -mx-2 rounded-lg">
                           <h4 className="font-bold text-gray-700">{questions.length} {questions.length === 1 ? 'pergunta' : 'perguntas'}</h4>
                        </div>
                      )}

                      {/* Questions List */}
                      <div className="space-y-4 mt-4">
                        {isLoadingQuestions && (
                          <div className="flex items-center justify-center py-10 gap-2 text-theme-primary">
                            <div className="w-5 h-5 border-2 border-theme-primary border-t-transparent rounded-full animate-spin" />
                            <span className="text-sm font-bold">Carregando perguntas...</span>
                          </div>
                        )}

                        {!isLoadingQuestions && filteredQuestions.length === 0 && (
                          <div className="text-center py-12 bg-white rounded-3xl border border-dashed border-gray-200">
                            <p className="text-gray-500 font-medium italic">
                              {searchTerm ? 'Nenhuma pergunta encontrada para sua busca.' : 'Esse produto ainda não tem perguntas.'}
                            </p>
                          </div>
                        )}

                        {!isLoadingQuestions && filteredQuestions.length > 0 && (
                          <div className="space-y-6">
                            {filteredQuestions.slice(0, visibleQuestionsCount).map((q, index) => (
                              <div key={`question-${q.id ?? 'no-id'}-${index}`} className="bg-white rounded-2xl overflow-hidden border border-gray-100">
                                {/* Question Part */}
                                <div className="p-4 flex gap-4 items-start">
                                  <div className="mt-1 bg-gray-100 p-2 rounded-full text-gray-600">
                                    <MessageCircle size={18} />
                                  </div>
                                  <div>
                                    <p className="text-base font-bold text-gray-800 leading-tight mb-1">{q.question}</p>
                                    <div className="flex items-center gap-2">
                                      <p className="text-xs text-gray-400 font-medium">
                                        {q.first_name || 'Cliente'} em {q.created_at ? new Date(q.created_at).toLocaleDateString('pt-BR') : ''}
                                      </p>
                                    </div>
                                  </div>
                                </div>

                                {/* Answer Part */}
                                {q.answer && (
                                  <div className="bg-gray-50 p-4 ml-12 rounded-2xl border border-gray-200 -mt-2 mb-4 mr-4">
                                    <div className="flex gap-4 items-start mb-2">
                                      <div className="mt-1 text-gray-400">
                                        <MessageSquare size={18} />
                                      </div>
                                      <div className="flex-1">
                                        <p className="text-base text-gray-700 leading-relaxed whitespace-pre-line">{q.answer}</p>
                                      </div>
                                    </div>
                                    
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-3 pt-3 border-t border-gray-200">
                                      <span className="text-xs font-bold text-theme-primary">
                                        respondida por {settings?.siteName || 'Artesão Conectado'} em {q.answer_created_at ? new Date(q.answer_created_at).toLocaleDateString('pt-BR') : ''}
                                      </span>
                                      
                                      <div className="flex items-center gap-4">
                                        <span className="text-[11px] text-gray-400 font-medium">esta resposta foi útil?</span>
                                        <div className="flex items-center gap-3">
                                          <button 
                                            onClick={() => handleQuestionFeedback(q.answer_id, 'UP')}
                                            className={`flex items-center gap-1.5 text-xs font-bold transition-colors ${
                                              q.user_vote === 'UP' ? 'text-blue-600' : 'text-gray-500 hover:text-theme-primary'
                                            }`}
                                          >
                                            <ThumbsUp size={14} fill={q.user_vote === 'UP' ? 'currentColor' : 'none'} /> ({q.helpful_up_count || 0})
                                          </button>
                                          <button 
                                            onClick={() => handleQuestionFeedback(q.answer_id, 'DOWN')}
                                            className={`flex items-center gap-1.5 text-xs font-bold transition-colors ${
                                              q.user_vote === 'DOWN' ? 'text-blue-600' : 'text-gray-500 hover:text-theme-primary'
                                            }`}
                                          >
                                            <ThumbsDown size={14} fill={q.user_vote === 'DOWN' ? 'currentColor' : 'none'} /> ({q.helpful_down_count || 0})
                                          </button>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            ))}
                            {filteredQuestions.length > visibleQuestionsCount && (
                              <div className="flex justify-center pt-4">
                                <button 
                                  onClick={() => setVisibleQuestionsCount(prev => prev + 10)}
                                  className="px-8 py-2.5 border border-theme-primary text-theme-primary font-bold text-sm rounded transition-colors hover:bg-theme-primary/10 uppercase tracking-wide"
                                >
                                  Mostrar mais
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                 </div>
               </div>
            </div>
            
          </div>
            
            <AnimatePresence>
              {isStockAlertModalOpen && (
                <React.Fragment key="stock-alert-modal">
                  <motion.div
                    key="stock-alert-overlay"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[10000] bg-black/50 backdrop-blur-[1px]"
                    onClick={closeStockAlertModal}
                  />
                  <motion.div
                    key="stock-alert-dialog"
                    initial={{ opacity: 0, y: 24, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 20, scale: 0.96 }}
                    transition={{ duration: 0.18 }}
                    className="fixed inset-0 z-[10001] flex items-center justify-center p-4"
                  >
                    <div className="w-full max-w-[540px] rounded-[28px] bg-white p-5 shadow-2xl sm:p-6" onClick={(event) => event.stopPropagation()}>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 text-center">
                          <h3 className="text-2xl font-medium text-gray-800">Avise-me quando chegar</h3>
                          <p className="mt-3 text-base leading-7 text-gray-500">
                            Cadastre o seu e-mail abaixo para receber um contato assim que o produto estiver novamente disponível
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={closeStockAlertModal}
                          className="rounded-full p-1.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700"
                          aria-label="Fechar aviso de reposição"
                        >
                          <X className="h-5 w-5" />
                        </button>
                      </div>

                      <div className="mt-6 flex items-stretch gap-4 rounded-2xl border border-gray-100 bg-gray-50/70 p-4">
                        <div className="flex w-24 shrink-0 flex-col gap-3 self-stretch">
                          <div className="flex min-h-[96px] flex-1 items-center justify-center overflow-hidden rounded-xl bg-white">
                            {stockAlertMainImage ? (
                              <img
                                src={resolveImageUrl(stockAlertMainImage)}
                                alt=""
                                className="h-full w-full object-contain"
                                loading="lazy"
                              />
                            ) : (
                              <Box className="h-7 w-7 text-gray-300" />
                            )}
                          </div>
                          {selectedColor ? (
                            <div className="flex items-center justify-center rounded-xl bg-white/80 px-2 py-2">
                              {renderColorSwatch(selectedColor, { sizeClass: 'w-14 h-14' })}
                            </div>
                          ) : null}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xl font-semibold leading-snug text-gray-800 break-words sm:text-2xl">
                            {productData.name}
                          </p>
                          {selectedColor?.name ? (
                            <p className="mt-1 text-sm font-medium text-gray-500">{selectedColor.name}</p>
                          ) : null}
                          <p className="mt-2 text-2xl font-bold leading-tight text-[#d08a15] sm:text-[28px]">
                            {formatCurrency(currentPrice)}
                          </p>
                        </div>
                      </div>

                      <form onSubmit={handleSubmitStockAlert} className="mt-6 space-y-5">
                        <Input
                          type="email"
                          value={stockAlertForm.email}
                          onChange={(event) => setStockAlertForm((prev) => ({ ...prev, email: event.target.value }))}
                          placeholder="Cadastre seu e-mail"
                          autoComplete="email"
                          className="h-12 rounded-lg border-gray-200 px-4 text-base"
                        />

                        <div className="flex h-12 overflow-hidden rounded-lg border border-gray-200 bg-white">
                          <div className="flex min-w-[94px] items-center gap-2 border-r border-gray-200 bg-gray-50 px-3 text-base text-gray-600">
                            <span className="text-xs font-bold uppercase tracking-wide text-gray-500">BR</span>
                            <span>+55</span>
                          </div>
                          <input
                            type="tel"
                            value={stockAlertForm.phone}
                            onChange={(event) => setStockAlertForm((prev) => ({ ...prev, phone: formatStockAlertPhoneInput(event.target.value) }))}
                            placeholder="11 96123-4567"
                            autoComplete="tel"
                            inputMode="numeric"
                            maxLength={13}
                            className="h-full w-full bg-transparent px-4 text-base text-gray-700 outline-none placeholder:text-gray-400"
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={stockAlertSubmitting}
                          className="flex h-12 w-full items-center justify-center rounded-none bg-[#9d174d] px-4 text-xl font-medium text-white transition hover:bg-[#861244] disabled:cursor-not-allowed disabled:opacity-70"
                        >
                          {stockAlertSubmitting ? 'Cadastrando...' : 'Cadastre-se'}
                        </button>

                        <p className="text-center text-[15px] leading-7 text-gray-500">
                          Será enviado um e-mail assim que o produto estiver disponível. O seu endereço de correio eletrônico não será compartilhado com mais ninguém
                        </p>
                      </form>
                    </div>
                  </motion.div>
                </React.Fragment>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {showBackToTop && (
                <motion.button
                  key="product-detail-back-to-top"
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: isBackToTopScrolling ? 0.88 : 1, scale: 1, x: isBackToTopScrolling ? 44 : 0 }}
                  exit={{ opacity: 0, scale: 0.5 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  onClick={scrollToTop}
                  className="fixed z-50 bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(0.35rem,env(safe-area-inset-right))] sm:bottom-6 sm:right-3 lg:bottom-8 lg:right-4 inline-flex items-center justify-center text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 rounded-full h-8 w-8 bg-black/25 text-white/80 shadow-none backdrop-blur-sm hover:bg-black/40 hover:text-white"
                  title="Voltar ao topo"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </motion.button>
              )}
            </AnimatePresence>

            <VirtualTryOnModal
              isOpen={isVirtualTryOnOpen}
              onClose={() => setIsVirtualTryOnOpen(false)}
              product={productData}
              selectedColor={selectedColor}
              resolveImageUrl={resolveImageUrl}
              catalogProducts={products}
              onBuyProduct={(tryOnProduct, tryOnShade) => addConfiguredProductToCart(tryOnProduct, tryOnShade, 1)}
            />
    </div>
  );
};

export default ProductDetail;
