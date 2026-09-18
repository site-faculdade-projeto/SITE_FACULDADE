import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { AlertTriangle, Check, ChevronDown, Image as ImageIcon, Monitor, Package, Pause, Play, Plus, Save, Search, Smartphone, Trash2, Upload, Video, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { useData } from '@/context/DataContext';
import ShowcaseDepthImageEffect from '@/components/ShowcaseDepthImageEffect';
import ShowcaseFloatingImageEffect from '@/components/ShowcaseFloatingImageEffect';
import { matchesSearchText } from '@/lib/searchText';
import {
  buildShowcaseProductRef,
  extractProductIdsBySource,
  normalizeShowcaseProductRefs,
  SHOWCASE_PRODUCT_SOURCE_ARTISAN,
  SHOWCASE_PRODUCT_SOURCE_ECOMMERCE
} from '@/lib/showcaseProducts';

const BRAND_SCROLL_MIN = 10;
const BRAND_SCROLL_MAX = 1200;
const BRAND_SCROLL_FALLBACK = 40;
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
const ROUND_DEPTH_DURATION_MIN = 200;
const ROUND_DEPTH_DURATION_MAX = 6000;
const ROUND_DEPTH_DURATION_FALLBACK = 2000;
const ROUND_DEPTH_DELAY_MIN = 0;
const ROUND_DEPTH_DELAY_MAX = 3000;
const ROUND_DEPTH_DELAY_FALLBACK = 300;
const ROUND_DEPTH_DISTANCE_MIN = 0;
const ROUND_DEPTH_DISTANCE_MAX = 240;
const ROUND_DEPTH_DISTANCE_FALLBACK = 50;
const ROUND_DEPTH_BACK_OFFSET_MIN = -240;
const ROUND_DEPTH_BACK_OFFSET_MAX = 240;
const ROUND_DEPTH_BACK_OFFSET_X_FALLBACK = 12;
const ROUND_DEPTH_BACK_OFFSET_Y_FALLBACK = 0;
const ROUND_DEPTH_BACK_TRAVEL_MIN = -320;
const ROUND_DEPTH_BACK_TRAVEL_MAX = 320;
const ROUND_DEPTH_BACK_TRAVEL_X_FALLBACK = 50;
const ROUND_DEPTH_BACK_TRAVEL_Y_FALLBACK = 0;
const ROUND_DEPTH_BACK_SCALE_MIN = 40;
const ROUND_DEPTH_BACK_SCALE_MAX = 220;
const ROUND_DEPTH_BACK_SCALE_FALLBACK = 99;
const ROUND_DEPTH_BACK_ROTATION_MIN = -180;
const ROUND_DEPTH_BACK_ROTATION_MAX = 180;
const ROUND_DEPTH_BACK_ROTATION_FALLBACK = 0;
const ROUND_DEPTH_BLUR_MIN = 0;
const ROUND_DEPTH_BLUR_MAX = 40;
const ROUND_DEPTH_BLUR_FALLBACK = 12;
const ROUND_DEPTH_BACK_OPACITY_MIN = 5;
const ROUND_DEPTH_BACK_OPACITY_MAX = 100;
const ROUND_DEPTH_BACK_OPACITY_FALLBACK = 38;
const ROUND_HEADER_HEIGHT_MIN = 120;
const ROUND_HEADER_HEIGHT_MAX = 1600;
const ROUND_HEADER_HEIGHT_FALLBACK = 260;
const ROUND_FLOAT_DURATION_MIN = 1000;
const ROUND_FLOAT_DURATION_MAX = 30000;
const ROUND_FLOAT_DURATION_FALLBACK = 10000;
const ROUND_FLOAT_DISPLAY_DELAY_MIN = 0;
const ROUND_FLOAT_DISPLAY_DELAY_MAX = 10000;
const ROUND_FLOAT_DISPLAY_DELAY_FALLBACK = 0;
const ROUND_FLOAT_TRANSLATE_MIN = -240;
const ROUND_FLOAT_TRANSLATE_MAX = 240;
const ROUND_FLOAT_TRANSLATE_X_FALLBACK = 5;
const ROUND_FLOAT_TRANSLATE_Y_FALLBACK = 8;
const ROUND_FLOAT_ROTATION_MIN = -180;
const ROUND_FLOAT_ROTATION_MAX = 180;
const ROUND_FLOAT_ROTATION_FALLBACK = 0;
const ROUND_FLOAT_SCALE_MIN = 40;
const ROUND_FLOAT_SCALE_MAX = 220;
const ROUND_FLOAT_SCALE_FALLBACK = 100;
const ROUND_FLOAT_BLUR_MIN = 0;
const ROUND_FLOAT_BLUR_MAX = 40;
const ROUND_FLOAT_BLUR_FALLBACK = 0;
const ROUND_EFFECT_OFFSET_MIN = -600;
const ROUND_EFFECT_OFFSET_MAX = 600;
const ROUND_EFFECT_OFFSET_FALLBACK = 0;
const DEFAULT_SHOWCASE_PANEL_COLORS = [
  '#111827',
  '#1f2937',
  '#172554',
  '#3f1d2e',
  '#0f3d2e',
  '#312e81',
  '#3f3f46',
  '#3b0764'
];

const createDefaultBrandSlide = () => ({
  id: `brand-slide-${Date.now()}-${Math.round(Math.random() * 1e6)}`,
  sourceBrandId: '',
  image: '',
  alt: '',
  label: '',
  productIds: [],
  linkedRoundItemId: ''
});

const createDefaultRoundDepthEffect = () => ({
  enabled: false,
  fillScreenWidth: false,
  frontMediaType: 'image',
  frontImage: '',
  frontMobileImage: '',
  frontVideoUrl: '',
  frontMobileVideoUrl: '',
  frontPosterUrl: '',
  frontMobilePosterUrl: '',
  backMediaType: 'image',
  backImage: '',
  backMobileImage: '',
  backVideoUrl: '',
  backMobileVideoUrl: '',
  backPosterUrl: '',
  backMobilePosterUrl: '',
  lockScaleEnabled: true,
  alignX: 'center',
  alignY: 'bottom',
  offsetXPx: ROUND_EFFECT_OFFSET_FALLBACK,
  offsetYPx: ROUND_EFFECT_OFFSET_FALLBACK,
  durationMs: ROUND_DEPTH_DURATION_FALLBACK,
  delayMs: ROUND_DEPTH_DELAY_FALLBACK,
  distancePx: ROUND_DEPTH_DISTANCE_FALLBACK,
  backOffsetXPx: ROUND_DEPTH_BACK_OFFSET_X_FALLBACK,
  backOffsetYPx: ROUND_DEPTH_BACK_OFFSET_Y_FALLBACK,
  backTravelXPx: ROUND_DEPTH_BACK_TRAVEL_X_FALLBACK,
  backTravelYPx: ROUND_DEPTH_BACK_TRAVEL_Y_FALLBACK,
  backScalePercent: ROUND_DEPTH_BACK_SCALE_FALLBACK,
  backRotationDeg: ROUND_DEPTH_BACK_ROTATION_FALLBACK,
  backBlurPx: ROUND_DEPTH_BLUR_FALLBACK,
  backOpacityPercent: ROUND_DEPTH_BACK_OPACITY_FALLBACK
});

const createDefaultRoundFloatingEffect = () => ({
  enabled: false,
  mediaType: 'image',
  image: '',
  mobileImage: '',
  videoUrl: '',
  mobileVideoUrl: '',
  posterUrl: '',
  mobilePosterUrl: '',
  lockScaleEnabled: false,
  alignX: 'center',
  alignY: 'bottom',
  offsetXPx: ROUND_EFFECT_OFFSET_FALLBACK,
  offsetYPx: ROUND_EFFECT_OFFSET_FALLBACK,
  durationMs: ROUND_FLOAT_DURATION_FALLBACK,
  displayDelayMs: ROUND_FLOAT_DISPLAY_DELAY_FALLBACK,
  translateXPx: ROUND_FLOAT_TRANSLATE_X_FALLBACK,
  translateYPx: ROUND_FLOAT_TRANSLATE_Y_FALLBACK,
  rotationDeg: ROUND_FLOAT_ROTATION_FALLBACK,
  scalePercent: ROUND_FLOAT_SCALE_FALLBACK,
  blurPx: ROUND_FLOAT_BLUR_FALLBACK
});

const createDefaultRoundImageOption = () => ({
  id: `round-option-${Date.now()}-${Math.round(Math.random() * 1e6)}`,
  image: '',
  video: '',
  headerImage: '',
  headerImageAlt: '',
  headerImageShowAltText: false,
  headerImageFullWidth: false,
  headerImageFit: 'contain',
  headerImageHeightPx: ROUND_HEADER_HEIGHT_FALLBACK,
  youtubeUrl: '',
  alt: '',
  label: '',
  productIds: [],
  depthEffect: createDefaultRoundDepthEffect(),
  floatingEffect: createDefaultRoundFloatingEffect()
});

const normalizeHexColor = (value, fallback = '#111827') => {
  const text = String(value || '').trim();
  const match = text.match(/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (!match) return normalizeHexColor(fallback, '#111827');
  const rawHex = match[1].toLowerCase();
  const expandedHex = rawHex.length === 3
    ? rawHex.split('').map((char) => `${char}${char}`).join('')
    : rawHex;
  return `#${expandedHex}`;
};

const pickDefaultShowcasePanelColor = (index = 0) => {
  const paletteIndex = Math.abs(Number(index) || 0) % DEFAULT_SHOWCASE_PANEL_COLORS.length;
  return DEFAULT_SHOWCASE_PANEL_COLORS[paletteIndex];
};

const isHexColorDark = (value) => {
  const hex = normalizeHexColor(value).slice(1);
  const rgb = [0, 2, 4].map((start) => Number.parseInt(hex.slice(start, start + 2), 16) / 255);
  const [r, g, b] = rgb.map((channel) => (
    channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  ));
  const luminance = (0.2126 * r) + (0.7152 * g) + (0.0722 * b);
  return luminance < 0.45;
};

const normalizeBrandSlide = (value) => {
  const source = value || {};
  return {
    id: String(source.id || `brand-slide-${Date.now()}-${Math.round(Math.random() * 1e6)}`),
    sourceBrandId: String(source.sourceBrandId || ''),
    image: String(source.image || ''),
    alt: String(source.alt || '').slice(0, 120),
    label: String(source.label || '').slice(0, 60),
    productIds: Array.isArray(source.productIds) ? source.productIds.map((id) => String(id)) : [],
    linkedRoundItemId: String(source.linkedRoundItemId || '').trim()
  };
};

const normalizeBrandCarousel = (value) => {
  const source = value || {};
  const slides = Array.isArray(source.slides) ? source.slides.map(normalizeBrandSlide) : [];
  const scrollDurationFallback = clampInt(source.autoplaySeconds, BRAND_SCROLL_MIN, BRAND_SCROLL_MAX, BRAND_SCROLL_FALLBACK);
  return {
    enabled: Boolean(source.enabled),
    displayMode: 'marquee',
    scrollDuration: clampInt(source.scrollDuration, BRAND_SCROLL_MIN, BRAND_SCROLL_MAX, scrollDurationFallback),
    logoHeight: clampInt(source.logoHeight, BRAND_LOGO_MIN, BRAND_LOGO_MAX, BRAND_LOGO_FALLBACK),
    logoGap: clampInt(source.logoGap, BRAND_GAP_MIN, BRAND_GAP_MAX, BRAND_GAP_FALLBACK),
    slides
  };
};

const normalizeRoundImageOption = (value) => {
  const source = value || {};
  return {
    id: String(source.id || `round-option-${Date.now()}-${Math.round(Math.random() * 1e6)}`),
    image: String(source.image || ''),
    video: String(source.video || ''),
    headerImage: String(source.headerImage || ''),
    headerImageAlt: String(source.headerImageAlt || '').slice(0, 120),
    headerImageShowAltText: source.headerImageShowAltText === true,
    headerImageFullWidth: source.headerImageFullWidth === true,
    headerImageFit: source.headerImageFit === 'cover' ? 'cover' : 'contain',
    headerImageHeightPx: clampInt(source.headerImageHeightPx, ROUND_HEADER_HEIGHT_MIN, ROUND_HEADER_HEIGHT_MAX, ROUND_HEADER_HEIGHT_FALLBACK),
    youtubeUrl: String(source.youtubeUrl || '').trim(),
    alt: String(source.alt || '').slice(0, 120),
    label: String(source.label || '').slice(0, 80),
    productIds: Array.isArray(source.productIds) ? source.productIds.map((id) => String(id)) : [],
    depthEffect: {
      ...createDefaultRoundDepthEffect(),
      ...(source.depthEffect || {}),
      enabled: source?.depthEffect?.enabled === true,
      fillScreenWidth: source?.depthEffect?.fillScreenWidth === true,
      frontMediaType: source?.depthEffect?.frontMediaType === 'video' ? 'video' : 'image',
      frontImage: String(source?.depthEffect?.frontImage || ''),
      frontMobileImage: String(source?.depthEffect?.frontMobileImage || ''),
      frontVideoUrl: String(source?.depthEffect?.frontVideoUrl || ''),
      frontMobileVideoUrl: String(source?.depthEffect?.frontMobileVideoUrl || ''),
      frontPosterUrl: String(source?.depthEffect?.frontPosterUrl || ''),
      frontMobilePosterUrl: String(source?.depthEffect?.frontMobilePosterUrl || ''),
      backMediaType: source?.depthEffect?.backMediaType === 'video' ? 'video' : 'image',
      backImage: String(source?.depthEffect?.backImage || ''),
      backMobileImage: String(source?.depthEffect?.backMobileImage || ''),
      backVideoUrl: String(source?.depthEffect?.backVideoUrl || ''),
      backMobileVideoUrl: String(source?.depthEffect?.backMobileVideoUrl || ''),
      backPosterUrl: String(source?.depthEffect?.backPosterUrl || ''),
      backMobilePosterUrl: String(source?.depthEffect?.backMobilePosterUrl || ''),
      lockScaleEnabled: source?.depthEffect?.lockScaleEnabled !== false,
      alignX: ['left', 'center', 'right'].includes(source?.depthEffect?.alignX) ? source.depthEffect.alignX : 'center',
      alignY: ['top', 'center', 'bottom'].includes(source?.depthEffect?.alignY) ? source.depthEffect.alignY : 'bottom',
      offsetXPx: clampInt(source?.depthEffect?.offsetXPx, ROUND_EFFECT_OFFSET_MIN, ROUND_EFFECT_OFFSET_MAX, ROUND_EFFECT_OFFSET_FALLBACK),
      offsetYPx: clampInt(source?.depthEffect?.offsetYPx, ROUND_EFFECT_OFFSET_MIN, ROUND_EFFECT_OFFSET_MAX, ROUND_EFFECT_OFFSET_FALLBACK),
      durationMs: clampInt(source?.depthEffect?.durationMs, ROUND_DEPTH_DURATION_MIN, ROUND_DEPTH_DURATION_MAX, ROUND_DEPTH_DURATION_FALLBACK),
      delayMs: clampInt(source?.depthEffect?.delayMs, ROUND_DEPTH_DELAY_MIN, ROUND_DEPTH_DELAY_MAX, ROUND_DEPTH_DELAY_FALLBACK),
      distancePx: clampInt(source?.depthEffect?.distancePx, ROUND_DEPTH_DISTANCE_MIN, ROUND_DEPTH_DISTANCE_MAX, ROUND_DEPTH_DISTANCE_FALLBACK),
      backOffsetXPx: clampInt(source?.depthEffect?.backOffsetXPx ?? source?.depthEffect?.overlapPx, ROUND_DEPTH_BACK_OFFSET_MIN, ROUND_DEPTH_BACK_OFFSET_MAX, ROUND_DEPTH_BACK_OFFSET_X_FALLBACK),
      backOffsetYPx: clampInt(source?.depthEffect?.backOffsetYPx, ROUND_DEPTH_BACK_OFFSET_MIN, ROUND_DEPTH_BACK_OFFSET_MAX, ROUND_DEPTH_BACK_OFFSET_Y_FALLBACK),
      backTravelXPx: clampInt(source?.depthEffect?.backTravelXPx ?? source?.depthEffect?.distancePx, ROUND_DEPTH_BACK_TRAVEL_MIN, ROUND_DEPTH_BACK_TRAVEL_MAX, ROUND_DEPTH_BACK_TRAVEL_X_FALLBACK),
      backTravelYPx: clampInt(source?.depthEffect?.backTravelYPx, ROUND_DEPTH_BACK_TRAVEL_MIN, ROUND_DEPTH_BACK_TRAVEL_MAX, ROUND_DEPTH_BACK_TRAVEL_Y_FALLBACK),
      backScalePercent: clampInt(source?.depthEffect?.backScalePercent, ROUND_DEPTH_BACK_SCALE_MIN, ROUND_DEPTH_BACK_SCALE_MAX, ROUND_DEPTH_BACK_SCALE_FALLBACK),
      backRotationDeg: clampInt(source?.depthEffect?.backRotationDeg, ROUND_DEPTH_BACK_ROTATION_MIN, ROUND_DEPTH_BACK_ROTATION_MAX, ROUND_DEPTH_BACK_ROTATION_FALLBACK),
      backBlurPx: clampInt(source?.depthEffect?.backBlurPx, ROUND_DEPTH_BLUR_MIN, ROUND_DEPTH_BLUR_MAX, ROUND_DEPTH_BLUR_FALLBACK),
      backOpacityPercent: clampInt(source?.depthEffect?.backOpacityPercent, ROUND_DEPTH_BACK_OPACITY_MIN, ROUND_DEPTH_BACK_OPACITY_MAX, ROUND_DEPTH_BACK_OPACITY_FALLBACK)
    },
    floatingEffect: {
      ...createDefaultRoundFloatingEffect(),
      ...(source.floatingEffect || {}),
      enabled: source?.floatingEffect?.enabled === true,
      mediaType: source?.floatingEffect?.mediaType === 'video' ? 'video' : 'image',
      image: String(source?.floatingEffect?.image || ''),
      mobileImage: String(source?.floatingEffect?.mobileImage || ''),
      videoUrl: String(source?.floatingEffect?.videoUrl || ''),
      mobileVideoUrl: String(source?.floatingEffect?.mobileVideoUrl || ''),
      posterUrl: String(source?.floatingEffect?.posterUrl || ''),
      mobilePosterUrl: String(source?.floatingEffect?.mobilePosterUrl || ''),
      lockScaleEnabled: source?.floatingEffect?.lockScaleEnabled === true,
      complexMovementEnabled: source?.floatingEffect?.complexMovementEnabled === true,
      alignX: ['left', 'center', 'right'].includes(source?.floatingEffect?.alignX) ? source.floatingEffect.alignX : 'center',
      alignY: ['top', 'center', 'bottom'].includes(source?.floatingEffect?.alignY) ? source.floatingEffect.alignY : 'bottom',
      offsetXPx: clampInt(source?.floatingEffect?.offsetXPx, ROUND_EFFECT_OFFSET_MIN, ROUND_EFFECT_OFFSET_MAX, ROUND_EFFECT_OFFSET_FALLBACK),
      offsetYPx: clampInt(source?.floatingEffect?.offsetYPx, ROUND_EFFECT_OFFSET_MIN, ROUND_EFFECT_OFFSET_MAX, ROUND_EFFECT_OFFSET_FALLBACK),
      durationMs: clampInt(source?.floatingEffect?.durationMs, ROUND_FLOAT_DURATION_MIN, ROUND_FLOAT_DURATION_MAX, ROUND_FLOAT_DURATION_FALLBACK),
      displayDelayMs: clampInt(source?.floatingEffect?.displayDelayMs, ROUND_FLOAT_DISPLAY_DELAY_MIN, ROUND_FLOAT_DISPLAY_DELAY_MAX, ROUND_FLOAT_DISPLAY_DELAY_FALLBACK),
      translateXPx: clampInt(source?.floatingEffect?.translateXPx, ROUND_FLOAT_TRANSLATE_MIN, ROUND_FLOAT_TRANSLATE_MAX, ROUND_FLOAT_TRANSLATE_X_FALLBACK),
      translateYPx: clampInt(source?.floatingEffect?.translateYPx, ROUND_FLOAT_TRANSLATE_MIN, ROUND_FLOAT_TRANSLATE_MAX, ROUND_FLOAT_TRANSLATE_Y_FALLBACK),
      rotationDeg: clampInt(source?.floatingEffect?.rotationDeg, ROUND_FLOAT_ROTATION_MIN, ROUND_FLOAT_ROTATION_MAX, ROUND_FLOAT_ROTATION_FALLBACK),
      scalePercent: clampInt(source?.floatingEffect?.scalePercent, ROUND_FLOAT_SCALE_MIN, ROUND_FLOAT_SCALE_MAX, ROUND_FLOAT_SCALE_FALLBACK),
      blurPx: clampInt(source?.floatingEffect?.blurPx, ROUND_FLOAT_BLUR_MIN, ROUND_FLOAT_BLUR_MAX, ROUND_FLOAT_BLUR_FALLBACK)
    }
  };
};

const normalizeRoundImageLinks = (value) => {
  const source = value || {};
  const items = Array.isArray(source.items) ? source.items.map(normalizeRoundImageOption) : [];
  return {
    enabled: Boolean(source.enabled),
    imageSize: clampInt(source.imageSize, ROUND_IMAGE_SIZE_MIN, ROUND_IMAGE_SIZE_MAX, ROUND_IMAGE_SIZE_FALLBACK),
    labelSize: clampInt(source.labelSize, ROUND_LABEL_SIZE_MIN, ROUND_LABEL_SIZE_MAX, ROUND_LABEL_SIZE_FALLBACK),
    displayShape: source.displayShape === 'rectangle' ? 'rectangle' : 'circle',
    fitImageToCircle: source.fitImageToCircle !== false,
    rectangleWidth: clampInt(source.rectangleWidth, ROUND_RECT_WIDTH_MIN, ROUND_RECT_WIDTH_MAX, ROUND_RECT_WIDTH_FALLBACK),
    rectangleHeight: clampInt(source.rectangleHeight, ROUND_RECT_HEIGHT_MIN, ROUND_RECT_HEIGHT_MAX, ROUND_RECT_HEIGHT_FALLBACK),
    cardsTopSpacing: clampInt(source.cardsTopSpacing, ROUND_CARDS_TOP_SPACING_MIN, ROUND_CARDS_TOP_SPACING_MAX, ROUND_CARDS_TOP_SPACING_FALLBACK),
    cardsBottomSpacing: clampInt(source.cardsBottomSpacing, ROUND_CARDS_BOTTOM_SPACING_MIN, ROUND_CARDS_BOTTOM_SPACING_MAX, ROUND_CARDS_BOTTOM_SPACING_FALLBACK),
    showLabel: source.showLabel !== false,
    labelColor: typeof source.labelColor === 'string' && source.labelColor.trim()
      ? String(source.labelColor).trim().slice(0, 32)
      : '#6a4d45',
    labelItalic: source.labelItalic === true,
    labelWeight: [400, 500, 600, 700, 800].includes(Number(source.labelWeight))
      ? Number(source.labelWeight)
      : 600,
    labelUppercase: source.labelUppercase !== false,
    labelInsideImage: source.labelInsideImage === true,
    arrowButtonsEnabled: source.arrowButtonsEnabled !== false,
    roundedCorners: source.roundedCorners !== false,
    transitionEnabled: source.transitionEnabled !== false,
    lockDesktopCardReorder: source.lockDesktopCardReorder === true,
    productPreviewEnabled: source.productPreviewEnabled !== false,
    previewOnScrollEnabled: source.previewOnScrollEnabled !== false,
    previewMuted: source.previewMuted !== false,
    previewStartSeconds: clampInt(
      source.previewStartSeconds,
      ROUND_VIDEO_PREVIEW_START_MIN,
      ROUND_VIDEO_PREVIEW_START_MAX,
      ROUND_VIDEO_PREVIEW_START_FALLBACK
    ),
    previewDurationSeconds: clampInt(
      source.previewDurationSeconds,
      ROUND_VIDEO_PREVIEW_DURATION_MIN,
      ROUND_VIDEO_PREVIEW_DURATION_MAX,
      ROUND_VIDEO_PREVIEW_DURATION_FALLBACK
    ),
    autoAdvanceSeconds: clampInt(
      source.autoAdvanceSeconds,
      ROUND_AUTO_ADVANCE_SECONDS_MIN,
      ROUND_AUTO_ADVANCE_SECONDS_MAX,
      ROUND_AUTO_ADVANCE_SECONDS_FALLBACK
    ),
    items
  };
};

const createDefaultShowcase = (index = 0) => ({
  id: `showcase-${Date.now()}-${Math.round(Math.random() * 1e6)}`,
  active: true,
  name: '',
  subtitle: '',
  panelBackgroundColor: pickDefaultShowcasePanelColor(index),
  productIds: [],
  productRefs: [],
  bannerImage: '',
  bannerAlt: '',
  bannerHeight: BANNER_HEIGHT_FALLBACK,
  bannerGapToCards: BANNER_GAP_FALLBACK,
  bannerSideWidthPercent: BANNER_SIDE_WIDTH_PERCENT_FALLBACK,
  matchBannerHeightToCards: false,
  showBannerOnHome: true,
  showProductsOnHome: true,
  titleImage: '',
  titleImageAlt: '',
  bannerLayout: 'top',
  showTitleWithBanner: false,
  brandCarousel: normalizeBrandCarousel(),
  roundImageLinks: normalizeRoundImageLinks(),
  titleStyle: {
    fontFamily: '"DM Sans", sans-serif',
    fontSize: 36,
    color: '#6b21a8',
    fontWeight: 700,
    italic: false,
    letterSpacing: 0,
    uppercase: true,
    align: 'center',
    spacingAboveTitle: 0,
    spacingToBanner: 8,
    spacingToCards: 16
  },
  insertAfter: 8,
  productsPerView: 4,
  order: 0
});

const toVisualPath = (value) => {
  if (!value || typeof value !== 'string') return '';
  if (value.startsWith('/uploads/visual/')) return value;
  if (value.includes('/uploads/visual/')) {
    return value.substring(value.indexOf('/uploads/visual/'));
  }
  return '';
};

const extractUploadedFileUrl = (responseData) => {
  if (!responseData) return '';
  return String(responseData.imageUrl || responseData.videoUrl || responseData.fileUrl || responseData.url || '');
};

const clampInt = (value, min, max, fallback) => {
  const num = Number.parseInt(value, 10);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
};

const clampFloat = (value, min, max, fallback) => {
  const num = Number.parseFloat(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
};

const capitalize = (value) => {
  const text = String(value || '');
  if (!text) return '';
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
};

const normalizeTitleStyle = (value) => {
  const source = value || {};
  const fontWeight = clampInt(source.fontWeight, 400, 900, 700);
  return {
    fontFamily: String(source.fontFamily || '"DM Sans", sans-serif'),
    fontSize: clampInt(source.fontSize, 16, 72, 36),
    color: String(source.color || '#6b21a8'),
    fontWeight: Math.round(fontWeight / 100) * 100,
    italic: Boolean(source.italic),
    letterSpacing: clampFloat(source.letterSpacing, -1, 8, 0),
    uppercase: source.uppercase !== false,
    align: ['left', 'center', 'right'].includes(source.align) ? source.align : 'center',
    spacingAboveTitle: clampInt(source.spacingAboveTitle, 0, 80, 0),
    spacingToBanner: clampInt(source.spacingToBanner, 0, 80, 8),
    spacingToCards: clampInt(source.spacingToCards, 0, 80, 16)
  };
};

const normalizeShowcase = (item, fallbackOrder = 0) => {
  const source = item || {};
  const bannerLayout = source.bannerLayout === 'side' ? 'side' : 'top';
  return {
    id: String(source.id || `showcase-${Date.now()}-${Math.round(Math.random() * 1e6)}`),
    active: source.active !== false,
    name: String(source.name || '').slice(0, 120),
    subtitle: String(source.subtitle || '').slice(0, 220),
    panelBackgroundColor: normalizeHexColor(source.panelBackgroundColor, pickDefaultShowcasePanelColor(fallbackOrder)),
    productIds: Array.isArray(source.productIds) ? source.productIds.map((id) => String(id)) : [],
    productRefs: normalizeShowcaseProductRefs(source.productRefs, source.productIds),
    bannerImage: String(source.bannerImage || ''),
    bannerAlt: String(source.bannerAlt || '').slice(0, 120),
    bannerHeight: clampInt(source.bannerHeight, BANNER_HEIGHT_MIN, BANNER_HEIGHT_MAX, BANNER_HEIGHT_FALLBACK),
    bannerGapToCards: clampInt(source.bannerGapToCards, BANNER_GAP_MIN, BANNER_GAP_MAX, BANNER_GAP_FALLBACK),
    bannerSideWidthPercent: clampInt(
      source.bannerSideWidthPercent,
      BANNER_SIDE_WIDTH_PERCENT_MIN,
      BANNER_SIDE_WIDTH_PERCENT_MAX,
      BANNER_SIDE_WIDTH_PERCENT_FALLBACK
    ),
    matchBannerHeightToCards: Boolean(source.matchBannerHeightToCards),
    showBannerOnHome: source.showBannerOnHome !== false,
    showProductsOnHome: source.showProductsOnHome !== false,
    titleImage: String(source.titleImage || ''),
    titleImageAlt: String(source.titleImageAlt || '').slice(0, 120),
    bannerLayout,
    showTitleWithBanner: Boolean(source.showTitleWithBanner),
    brandCarousel: normalizeBrandCarousel(source.brandCarousel),
    roundImageLinks: normalizeRoundImageLinks(source.roundImageLinks),
    titleStyle: normalizeTitleStyle(source.titleStyle),
    insertAfter: clampInt(source.insertAfter, 0, 120, 8),
    productsPerView: clampInt(source.productsPerView, 1, 6, 4),
    order: clampInt(source.order, 0, 999, fallbackOrder)
  };
};

const normalizeOrders = (list) => {
  const sortedByOrder = [...list].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const orderMap = new Map(sortedByOrder.map((item, index) => [item.id, index]));
  return list.map((item) => ({
    ...item,
    order: orderMap.get(item.id) ?? 0
  }));
};

const applyDisplayPosition = (list, targetId, nextOrder) => {
  if (!Array.isArray(list) || list.length <= 1) return list;
  const clampedNextOrder = Math.max(0, Math.min(list.length - 1, nextOrder));
  const orderedIds = [...list]
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((item) => item.id);

  const targetIndex = orderedIds.indexOf(targetId);
  if (targetIndex === -1) return list;
  if (targetIndex === clampedNextOrder) return list;

  const withoutTarget = orderedIds.filter((id) => id !== targetId);
  const conflictId = withoutTarget[clampedNextOrder];
  if (conflictId) {
    const withoutConflict = withoutTarget.filter((id) => id !== conflictId);
    withoutConflict.splice(clampedNextOrder, 0, targetId);
    withoutConflict.push(conflictId);
    const orderMap = new Map(withoutConflict.map((id, index) => [id, index]));
    return list.map((item) => ({ ...item, order: orderMap.get(item.id) ?? item.order ?? 0 }));
  }

  withoutTarget.splice(clampedNextOrder, 0, targetId);
  const orderMap = new Map(withoutTarget.map((id, index) => [id, index]));
  return list.map((item) => ({ ...item, order: orderMap.get(item.id) ?? item.order ?? 0 }));
};

const CategoryShowcaseManager = () => {
  const { settings, updateSettings, products, artisanProducts } = useData();
  const { toast } = useToast();
  const envApiBase = import.meta.env.VITE_API_URL;
  const browserFallbackApiBase = typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:5000`
    : 'http://localhost:5000';
  const apiBase = (envApiBase || browserFallbackApiBase).replace(/\/$/, '');

  const [items, setItems] = useState([]);
  const [saving, setSaving] = useState(false);
  const [uploadingId, setUploadingId] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState('');
  const [searchByShowcase, setSearchByShowcase] = useState({});
  const [sourceFilterByShowcase, setSourceFilterByShowcase] = useState({});
  const [categoryFilterByShowcase, setCategoryFilterByShowcase] = useState({});
  const [brandFilterByShowcase, setBrandFilterByShowcase] = useState({});
  const [expandedProductsByShowcase, setExpandedProductsByShowcase] = useState({});
  const [searchByBrandSlide, setSearchByBrandSlide] = useState({});
  const [categoryFilterByBrandSlide, setCategoryFilterByBrandSlide] = useState({});
  const [brandFilterByBrandSlide, setBrandFilterByBrandSlide] = useState({});
  const [expandedBrandProducts, setExpandedBrandProducts] = useState({});
  const [searchByRoundOption, setSearchByRoundOption] = useState({});
  const [categoryFilterByRoundOption, setCategoryFilterByRoundOption] = useState({});
  const [brandFilterByRoundOption, setBrandFilterByRoundOption] = useState({});
  const [expandedRoundProducts, setExpandedRoundProducts] = useState({});
  const [expandedRoundOptionCards, setExpandedRoundOptionCards] = useState({});
  const [expandedRoundEffects, setExpandedRoundEffects] = useState({});
  const [expandedShowcases, setExpandedShowcases] = useState({});
  const [registeredBrands, setRegisteredBrands] = useState([]);
  const [searchRegisteredBrandsByShowcase, setSearchRegisteredBrandsByShowcase] = useState({});
  const [expandedRegisteredBrandsByShowcase, setExpandedRegisteredBrandsByShowcase] = useState({});
  const [expandedBrandSlides, setExpandedBrandSlides] = useState({});
  const [numericInputDrafts, setNumericInputDrafts] = useState({});
  const [depthPreviewPlayback, setDepthPreviewPlayback] = useState({});
  const [floatingPreviewPlayback, setFloatingPreviewPlayback] = useState({});
  const [depthPreviewMobileMode, setDepthPreviewMobileMode] = useState({});
  const [floatingPreviewMobileMode, setFloatingPreviewMobileMode] = useState({});

  useEffect(() => {
    const source = Array.isArray(settings?.categoryShowcases) ? settings.categoryShowcases : [];
    const normalized = normalizeOrders(
      source.map((item, index) => normalizeShowcase(item, index))
    );
    setItems(normalized);
    setExpandedShowcases((prev) => {
      const next = {};
      normalized.forEach((item) => {
        next[item.id] = Boolean(prev[item.id]);
      });
      return next;
    });
  }, [settings]);

  useEffect(() => {
    setExpandedRoundOptionCards((prev) => {
      const next = {};
      items.forEach((item) => {
        const links = normalizeRoundImageLinks(item.roundImageLinks);
        links.items.forEach((entry) => {
          next[entry.id] = Object.prototype.hasOwnProperty.call(prev, entry.id) ? prev[entry.id] : false;
        });
      });
      return next;
    });
  }, [items]);

  useEffect(() => {
    setExpandedRoundEffects((prev) => {
      const next = {};
      items.forEach((item) => {
        const links = normalizeRoundImageLinks(item.roundImageLinks);
        links.items.forEach((entry) => {
          const depthKey = `${entry.id}:depth`;
          const floatingKey = `${entry.id}:floating`;
          next[depthKey] = Object.prototype.hasOwnProperty.call(prev, depthKey) ? prev[depthKey] : false;
          next[floatingKey] = Object.prototype.hasOwnProperty.call(prev, floatingKey) ? prev[floatingKey] : false;
        });
      });
      return next;
    });
  }, [items]);

  const ecommerceProductOptions = useMemo(
    () => (products || []).map((product) => ({
      id: String(product.id),
      name: String(product.name || ''),
      sku: String(product.sku || ''),
      category: String(product.categoryName || product.category || ''),
      brand: String(product.brandName || product.brand || ''),
      imageThumb: String(product.imageThumb || product.image || ''),
      isActive: product.isActive !== false,
      source: SHOWCASE_PRODUCT_SOURCE_ECOMMERCE
    })),
    [products]
  );
  const artisanProductOptions = useMemo(
    () => (artisanProducts || []).map((product) => ({
      id: String(product.id),
      name: String(product.name || ''),
      sku: '',
      category: String(product.category_name || ''),
      brand: '',
      imageThumb: String(product.image || ''),
      isActive: true,
      source: SHOWCASE_PRODUCT_SOURCE_ARTISAN,
      artisanName: String(product.artisan_name || '')
    })),
    [artisanProducts]
  );
  const productOptions = ecommerceProductOptions;

  const categoryOptions = useMemo(
    () => ({
      [SHOWCASE_PRODUCT_SOURCE_ECOMMERCE]: Array.from(new Set(ecommerceProductOptions.map((p) => p.category).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'pt-BR')),
      [SHOWCASE_PRODUCT_SOURCE_ARTISAN]: Array.from(new Set(artisanProductOptions.map((p) => p.category).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'pt-BR'))
    }),
    [ecommerceProductOptions, artisanProductOptions]
  );
  const brandOptions = useMemo(
    () => Array.from(new Set(ecommerceProductOptions.map((p) => p.brand).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'pt-BR')),
    [ecommerceProductOptions]
  );
  const orderedShowcaseItems = useMemo(
    () => [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [items]
  );
  const registeredBrandOptions = useMemo(
    () => [...registeredBrands]
      .map((brand) => ({
        id: String(brand?.id || ''),
        name: String(brand?.name || '').trim(),
        image_path: String(brand?.image_path || '')
      }))
      .filter((brand) => brand.id && brand.name)
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    [registeredBrands]
  );
  const registeredBrandsById = useMemo(
    () => new Map(registeredBrandOptions.map((brand) => [String(brand.id), brand])),
    [registeredBrandOptions]
  );

  const resolveImageUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('data:')) return url;
    const normalizedUrl = url.replace(/^https?:\/\/(localhost|127\.0\.0\.1):5000/, apiBase);
    if (normalizedUrl !== url) return normalizedUrl;
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    return `${apiBase}${url}`;
  };
  const getCurrentShowcaseSource = (showcaseId) => {
    const explicit = sourceFilterByShowcase[showcaseId];
    if (explicit === SHOWCASE_PRODUCT_SOURCE_ARTISAN || explicit === SHOWCASE_PRODUCT_SOURCE_ECOMMERCE) {
      return explicit;
    }
    const currentItem = items.find((item) => item.id === showcaseId);
    const refs = normalizeShowcaseProductRefs(currentItem?.productRefs, currentItem?.productIds);
    const hasArtisanRefs = refs.some((ref) => String(ref).startsWith(`${SHOWCASE_PRODUCT_SOURCE_ARTISAN}:`));
    return hasArtisanRefs ? SHOWCASE_PRODUCT_SOURCE_ARTISAN : SHOWCASE_PRODUCT_SOURCE_ECOMMERCE;
  };
  const getSelectableProductsByShowcase = (showcaseId) => (
    getCurrentShowcaseSource(showcaseId) === SHOWCASE_PRODUCT_SOURCE_ARTISAN
      ? artisanProductOptions
      : ecommerceProductOptions
  );
  const titlePreviewSiteBackgroundStyle = (() => {
    const mainBackground = settings?.mainBackground;

    if (!mainBackground) {
      return {
        backgroundColor: '#f3f4f6',
        backgroundImage: 'none'
      };
    }

    if (mainBackground.type === 'solid') {
      return {
        backgroundColor: mainBackground.solid || '#f3f4f6',
        backgroundImage: 'none'
      };
    }

    if (mainBackground.type === 'image' && mainBackground.image) {
      return {
        backgroundColor: '#f3f4f6',
        backgroundImage: `url('${resolveImageUrl(mainBackground.image)}')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      };
    }

    const from = mainBackground.gradientFrom || '#f3f4f6';
    const to = mainBackground.gradientTo || '#e5e7eb';
    return {
      backgroundColor: from,
      backgroundImage: `linear-gradient(to bottom, ${from}, ${to})`
    };
  })();

  useEffect(() => {
    const fetchRegisteredBrands = async () => {
      try {
        const response = await axios.get('/api/products/brands/all');
        setRegisteredBrands(Array.isArray(response.data) ? response.data : []);
      } catch (error) {
        toast({
          title: 'Erro ao carregar marcas',
          description: 'Nao foi possivel carregar as marcas cadastradas.',
          variant: 'destructive'
        });
      }
    };

    fetchRegisteredBrands();
  }, [toast]);

  useEffect(() => {
    if (registeredBrandsById.size === 0) return;
    setItems((prev) => {
      let hasChanges = false;
      const next = prev.map((item) => {
        const currentCarousel = normalizeBrandCarousel(item.brandCarousel);
        let carouselChanged = false;
        const syncedSlides = currentCarousel.slides.map((slide) => {
          const linkedBrand = registeredBrandsById.get(String(slide.sourceBrandId || ''));
          if (!linkedBrand) return slide;
          const nextName = String(linkedBrand.name || '').trim();
          const nextImage = String(linkedBrand.image_path || '');
          if (slide.alt === nextName && slide.label === nextName && slide.image === nextImage) {
            return slide;
          }
          carouselChanged = true;
          hasChanges = true;
          return {
            ...slide,
            alt: nextName,
            label: nextName,
            image: nextImage
          };
        });
        if (!carouselChanged) return item;
        return {
          ...item,
          brandCarousel: {
            ...currentCarousel,
            slides: syncedSlides
          }
        };
      });
      return hasChanges ? next : prev;
    });
  }, [registeredBrandsById]);

  const updateItem = (id, patch) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const setNumericDraft = (key, value) => {
    setNumericInputDrafts((prev) => ({ ...prev, [key]: value }));
  };

  const clearNumericDraft = (key) => {
    setNumericInputDrafts((prev) => {
      if (!Object.prototype.hasOwnProperty.call(prev, key)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const commitNumericDraft = ({ key, rawValue, min, max, fallback, onCommit }) => {
    const normalized = clampInt(rawValue, min, max, fallback);
    onCommit(normalized);
    clearNumericDraft(key);
  };

  const commitFloatDraft = ({ key, rawValue, min, max, fallback, onCommit }) => {
    const normalized = clampFloat(rawValue, min, max, fallback);
    onCommit(normalized);
    clearNumericDraft(key);
  };

  const updateDisplayPosition = (id, uiPosition) => {
    const nextOrder = clampInt(uiPosition, 1, Math.max(1, items.length), 1) - 1;
    setItems((prev) => applyDisplayPosition(prev, id, nextOrder));
  };

  const getFilteredProducts = (showcaseId) => {
    const term = String(searchByShowcase[showcaseId] || '').toLowerCase().trim();
    const category = String(categoryFilterByShowcase[showcaseId] || '');
    const brand = String(brandFilterByShowcase[showcaseId] || '');
    const currentSource = getCurrentShowcaseSource(showcaseId);
    return getSelectableProductsByShowcase(showcaseId).filter((product) => {
      const matchesCategory = !category || product.category === category;
      const matchesBrand = currentSource === SHOWCASE_PRODUCT_SOURCE_ARTISAN || !brand || product.brand === brand;
      const matchesTerm = !term
        || matchesSearchText(product.name, term)
        || matchesSearchText(product.sku, term)
        || matchesSearchText(product.brand, term)
        || matchesSearchText(product.artisanName, term);
      return matchesCategory && matchesBrand && matchesTerm;
    });
  };

  const toggleProductSelection = (showcaseId, productId, checked) => {
    const currentSource = getCurrentShowcaseSource(showcaseId);
    const targetRef = buildShowcaseProductRef(currentSource, productId);
    setItems((prev) => prev.map((item) => {
      if (item.id !== showcaseId) return item;
      const set = new Set(normalizeShowcaseProductRefs(item.productRefs, item.productIds));
      if (checked) set.add(targetRef);
      else set.delete(targetRef);
      const nextRefs = Array.from(set);
      return {
        ...item,
        productRefs: nextRefs,
        productIds: extractProductIdsBySource(nextRefs, SHOWCASE_PRODUCT_SOURCE_ECOMMERCE)
      };
    }));
  };

  const toggleAllFilteredProducts = (showcaseId, checked) => {
    const currentSource = getCurrentShowcaseSource(showcaseId);
    const filtered = getFilteredProducts(showcaseId);
    const filteredRefs = filtered.map((product) => buildShowcaseProductRef(currentSource, product.id));
    setItems((prev) => prev.map((item) => {
      if (item.id !== showcaseId) return item;
      const set = new Set(normalizeShowcaseProductRefs(item.productRefs, item.productIds));
      if (checked) filteredRefs.forEach((ref) => set.add(ref));
      else filteredRefs.forEach((ref) => set.delete(ref));
      const nextRefs = Array.from(set);
      return {
        ...item,
        productRefs: nextRefs,
        productIds: extractProductIdsBySource(nextRefs, SHOWCASE_PRODUCT_SOURCE_ECOMMERCE)
      };
    }));
  };

  const toggleProductsPanel = (showcaseId) => {
    setExpandedProductsByShowcase((prev) => ({ ...prev, [showcaseId]: !prev[showcaseId] }));
  };

  const getFilteredProductsForBrandSlide = (slideId) => {
    const term = String(searchByBrandSlide[slideId] || '').toLowerCase().trim();
    const category = String(categoryFilterByBrandSlide[slideId] || '');
    const brand = String(brandFilterByBrandSlide[slideId] || '');
    return productOptions.filter((product) => {
      const matchesCategory = !category || product.category === category;
      const matchesBrand = !brand || product.brand === brand;
      const matchesTerm = !term
        || matchesSearchText(product.name, term)
        || matchesSearchText(product.sku, term)
        || matchesSearchText(product.brand, term);
      return matchesCategory && matchesBrand && matchesTerm;
    });
  };

  const toggleBrandProductsPanel = (slideId) => {
    setExpandedBrandProducts((prev) => ({ ...prev, [slideId]: !prev[slideId] }));
  };

  const getFilteredProductsForRoundOption = (optionId) => {
    const term = String(searchByRoundOption[optionId] || '').toLowerCase().trim();
    const category = String(categoryFilterByRoundOption[optionId] || '');
    const brand = String(brandFilterByRoundOption[optionId] || '');
    return productOptions.filter((product) => {
      const matchesCategory = !category || product.category === category;
      const matchesBrand = !brand || product.brand === brand;
      const matchesTerm = !term
        || matchesSearchText(product.name, term)
        || matchesSearchText(product.sku, term)
        || matchesSearchText(product.brand, term);
      return matchesCategory && matchesBrand && matchesTerm;
    });
  };

  const toggleRoundProductsPanel = (optionId) => {
    setExpandedRoundProducts((prev) => ({ ...prev, [optionId]: !prev[optionId] }));
  };

  const toggleRoundOptionCard = (optionId) => {
    setExpandedRoundOptionCards((prev) => ({ ...prev, [optionId]: !prev[optionId] }));
  };

  const toggleRoundEffectPanel = (optionId, effectType) => {
    const key = `${optionId}:${effectType}`;
    setExpandedRoundEffects((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleShowcasePanel = (showcaseId) => {
    setExpandedShowcases((prev) => ({ ...prev, [showcaseId]: !prev[showcaseId] }));
  };

  const toggleRegisteredBrandsPanel = (showcaseId) => {
    setExpandedRegisteredBrandsByShowcase((prev) => ({ ...prev, [showcaseId]: !prev[showcaseId] }));
  };

  const getFilteredRegisteredBrands = (showcaseId) => {
    const term = String(searchRegisteredBrandsByShowcase[showcaseId] || '').toLowerCase().trim();
    return registeredBrandOptions.filter((brand) => !term || brand.name.toLowerCase().includes(term));
  };

  const isBrandAlreadyInCarousel = (showcaseId, brandId) => {
    const showcase = items.find((item) => item.id === showcaseId);
    if (!showcase || !brandId) return false;
    const current = normalizeBrandCarousel(showcase.brandCarousel);
    return current.slides.some((slide) => String(slide.sourceBrandId || '') === String(brandId));
  };

  const addBrandSlideFromCatalog = (showcaseId, brand) => {
    const normalizedBrandId = String(brand?.id || '');
    const normalizedBrandName = String(brand?.name || '').trim();
    if (!normalizedBrandId || !normalizedBrandName) return;

    if (isBrandAlreadyInCarousel(showcaseId, normalizedBrandId)) {
      toast({
        title: 'Marca ja adicionada',
        description: `${normalizedBrandName} ja esta no carrossel desta vitrine.`
      });
      return;
    }

    const nextSlide = {
      ...createDefaultBrandSlide(),
      sourceBrandId: normalizedBrandId,
      image: String(brand?.image_path || ''),
      alt: normalizedBrandName,
      label: normalizedBrandName
    };

    setItems((prev) => prev.map((item) => {
      if (item.id !== showcaseId) return item;
      const current = normalizeBrandCarousel(item.brandCarousel);
      return {
        ...item,
        brandCarousel: {
          ...current,
          slides: [nextSlide, ...current.slides]
        }
      };
    }));

    toast({
      title: 'Marca adicionada',
      description: `${normalizedBrandName} foi adicionada ao carrossel.`
    });
  };

  const toggleDepthPreviewPlayback = (optionId) => {
    setDepthPreviewPlayback((prev) => {
      const current = prev[optionId] || { paused: false, version: 0 };
      if (current.paused) {
        return {
          ...prev,
          [optionId]: {
            paused: false,
            version: current.version + 1
          }
        };
      }
      return {
        ...prev,
        [optionId]: {
          paused: true,
          version: current.version
        }
      };
    });
  };

  const handleDepthPreviewAnimationComplete = (optionId) => {
    setDepthPreviewPlayback((prev) => {
      const current = prev[optionId] || { paused: false, version: 0 };
      if (current.paused) return prev;
      return {
        ...prev,
        [optionId]: {
          paused: true,
          version: current.version
        }
      };
    });
  };

  const toggleFloatingPreviewPlayback = (optionId) => {
    setFloatingPreviewPlayback((prev) => {
      const current = prev[optionId] || { paused: false, version: 0 };
      if (current.paused) {
        return {
          ...prev,
          [optionId]: {
            paused: false,
            version: current.version + 1
          }
        };
      }
      return {
        ...prev,
        [optionId]: {
          paused: true,
          version: current.version
        }
      };
    });
  };

  const toggleDepthPreviewMobileMode = (optionId) => {
    setDepthPreviewMobileMode((prev) => ({
      ...prev,
      [optionId]: !(prev[optionId] === true)
    }));
  };

  const toggleFloatingPreviewMobileMode = (optionId) => {
    setFloatingPreviewMobileMode((prev) => ({
      ...prev,
      [optionId]: !(prev[optionId] === true)
    }));
  };

  const addBrandSlide = (showcaseId) => {
    setItems((prev) => prev.map((item) => {
      if (item.id !== showcaseId) return item;
      const current = normalizeBrandCarousel(item.brandCarousel);
      return {
        ...item,
        brandCarousel: {
          ...current,
          slides: [createDefaultBrandSlide(), ...current.slides]
        }
      };
    }));
  };

  const updateBrandSlide = (showcaseId, slideId, patch) => {
    setItems((prev) => prev.map((item) => {
      if (item.id !== showcaseId) return item;
      const current = normalizeBrandCarousel(item.brandCarousel);
      return {
        ...item,
        brandCarousel: {
          ...current,
          slides: current.slides.map((slide) => (slide.id === slideId ? { ...slide, ...patch } : slide))
        }
      };
    }));
  };

  const toggleBrandSlideProductSelection = (showcaseId, slideId, productId, checked) => {
    setItems((prev) => prev.map((item) => {
      if (item.id !== showcaseId) return item;
      const current = normalizeBrandCarousel(item.brandCarousel);
      return {
        ...item,
        brandCarousel: {
          ...current,
          slides: current.slides.map((slide) => {
            if (slide.id !== slideId) return slide;
            const set = new Set((slide.productIds || []).map(String));
            if (checked) set.add(String(productId));
            else set.delete(String(productId));
            return { ...slide, productIds: Array.from(set) };
          })
        }
      };
    }));
  };

  const toggleAllFilteredBrandSlideProducts = (showcaseId, slideId, checked) => {
    const filtered = getFilteredProductsForBrandSlide(slideId);
    const filteredIds = filtered.map((product) => String(product.id));
    setItems((prev) => prev.map((item) => {
      if (item.id !== showcaseId) return item;
      const current = normalizeBrandCarousel(item.brandCarousel);
      return {
        ...item,
        brandCarousel: {
          ...current,
          slides: current.slides.map((slide) => {
            if (slide.id !== slideId) return slide;
            const set = new Set((slide.productIds || []).map(String));
            if (checked) filteredIds.forEach((id) => set.add(id));
            else filteredIds.forEach((id) => set.delete(id));
            return { ...slide, productIds: Array.from(set) };
          })
        }
      };
    }));
  };

  const addItem = () => {
    setItems((prev) => [{ ...createDefaultShowcase(prev.length), order: prev.length }, ...prev]);
  };

  const removeItem = async (id) => {
    const target = items.find((item) => item.id === id);
    if (!target) return;
    const previousBannerPath = toVisualPath(target.bannerImage);
    const previousTitlePath = toVisualPath(target.titleImage);
    const slidePaths = normalizeBrandCarousel(target.brandCarousel).slides
      .map((slide) => toVisualPath(slide.image))
      .filter(Boolean);
    const roundImagePaths = normalizeRoundImageLinks(target.roundImageLinks).items
      .map((entry) => toVisualPath(entry.image))
      .filter(Boolean);
    const roundDepthFrontPaths = normalizeRoundImageLinks(target.roundImageLinks).items
      .flatMap((entry) => [
        toVisualPath(entry.depthEffect?.frontImage),
        toVisualPath(entry.depthEffect?.frontMobileImage),
        toVisualPath(entry.depthEffect?.frontVideoUrl),
        toVisualPath(entry.depthEffect?.frontMobileVideoUrl),
        toVisualPath(entry.depthEffect?.frontPosterUrl),
        toVisualPath(entry.depthEffect?.frontMobilePosterUrl)
      ])
      .filter(Boolean);
    const roundDepthBackPaths = normalizeRoundImageLinks(target.roundImageLinks).items
      .flatMap((entry) => [
        toVisualPath(entry.depthEffect?.backImage),
        toVisualPath(entry.depthEffect?.backMobileImage),
        toVisualPath(entry.depthEffect?.backVideoUrl),
        toVisualPath(entry.depthEffect?.backMobileVideoUrl),
        toVisualPath(entry.depthEffect?.backPosterUrl),
        toVisualPath(entry.depthEffect?.backMobilePosterUrl)
      ])
      .filter(Boolean);
    const roundFloatingPaths = normalizeRoundImageLinks(target.roundImageLinks).items
      .flatMap((entry) => [
        toVisualPath(entry.floatingEffect?.image),
        toVisualPath(entry.floatingEffect?.mobileImage),
        toVisualPath(entry.floatingEffect?.videoUrl),
        toVisualPath(entry.floatingEffect?.mobileVideoUrl),
        toVisualPath(entry.floatingEffect?.posterUrl),
        toVisualPath(entry.floatingEffect?.mobilePosterUrl)
      ])
      .filter(Boolean);
    const roundHeaderImagePaths = normalizeRoundImageLinks(target.roundImageLinks).items
      .map((entry) => toVisualPath(entry.headerImage))
      .filter(Boolean);
    const roundVideoPaths = normalizeRoundImageLinks(target.roundImageLinks).items
      .map((entry) => toVisualPath(entry.video))
      .filter(Boolean);
    setItems((prev) => normalizeOrders(prev.filter((item) => item.id !== id)));
    setConfirmDeleteId('');
    const toDelete = [
      previousBannerPath,
      previousTitlePath,
      ...slidePaths,
      ...roundImagePaths,
      ...roundDepthFrontPaths,
      ...roundDepthBackPaths,
      ...roundFloatingPaths,
      ...roundHeaderImagePaths,
      ...roundVideoPaths
    ].filter(Boolean);
    for (const path of toDelete) {
      try {
        await axios.delete('/api/upload/visual', { data: { path } });
      } catch (error) {
        console.error('Erro ao remover imagem da vitrine:', error);
      }
    }
  };

  const addRoundImageOption = (showcaseId) => {
    setItems((prev) => prev.map((item) => {
      if (item.id !== showcaseId) return item;
      const current = normalizeRoundImageLinks(item.roundImageLinks);
      return {
        ...item,
        roundImageLinks: {
          ...current,
          items: [...current.items, createDefaultRoundImageOption()]
        }
      };
    }));
  };

  const updateRoundImageOption = (showcaseId, optionId, patch) => {
    setItems((prev) => prev.map((item) => {
      if (item.id !== showcaseId) return item;
      const current = normalizeRoundImageLinks(item.roundImageLinks);
      return {
        ...item,
        roundImageLinks: {
          ...current,
          items: current.items.map((entry) => (entry.id === optionId ? { ...entry, ...patch } : entry))
        }
      };
    }));
  };

  const getRoundOptionById = (showcaseId, optionId) => {
    const target = items.find((item) => item.id === showcaseId);
    return normalizeRoundImageLinks(target?.roundImageLinks).items.find((entry) => entry.id === optionId) || null;
  };

  const updateRoundFloatingEffect = (showcaseId, optionId, patch) => {
    const targetOption = getRoundOptionById(showcaseId, optionId);
    updateRoundImageOption(showcaseId, optionId, {
      floatingEffect: {
        ...createDefaultRoundFloatingEffect(),
        ...(targetOption?.floatingEffect || {}),
        ...patch
      }
    });
  };

  const updateRoundDepthEffect = (showcaseId, optionId, patch) => {
    const targetOption = getRoundOptionById(showcaseId, optionId);
    updateRoundImageOption(showcaseId, optionId, {
      depthEffect: {
        ...createDefaultRoundDepthEffect(),
        ...(targetOption?.depthEffect || {}),
        ...patch
      }
    });
  };

  const uploadRoundVisualAsset = async ({
    showcaseId,
    optionId,
    file,
    uploadKey,
    payloadType,
    previousPath,
    kind = 'image',
    onSuccess,
    errorDescription
  }) => {
    if (!file) return;
    const isVideo = kind === 'video';
    const maxSizeBytes = isVideo ? 120 * 1024 * 1024 : 20 * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      toast({
        title: 'Arquivo muito grande',
        description: isVideo ? 'Limite de 120MB por vídeo.' : 'Limite de 20MB por imagem.',
        variant: 'destructive'
      });
      return;
    }
    setUploadingId(uploadKey);
    try {
      const payload = new FormData();
      payload.append(isVideo ? 'video' : 'image', file);
      payload.append('type', payloadType);
      const response = await axios.post(isVideo ? '/api/upload/visual-video' : '/api/upload/visual', payload, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const uploadedUrl = extractUploadedFileUrl(response.data);
      if (!response.data?.success || !uploadedUrl) {
        throw new Error('Falha no upload');
      }
      onSuccess(uploadedUrl);
      if (previousPath && previousPath !== uploadedUrl) {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      }
    } catch (error) {
      toast({
        title: 'Erro no upload',
        description: error?.response?.data?.message || errorDescription,
        variant: 'destructive'
      });
    } finally {
      setUploadingId('');
    }
  };

  const removeRoundVisualAsset = async (assetPath, onSuccess, errorLabel) => {
    onSuccess();
    if (!assetPath) return;
    try {
      await axios.delete('/api/upload/visual', { data: { path: assetPath } });
    } catch (error) {
      console.error(errorLabel, error);
    }
  };

  const reorderRoundImageOption = (showcaseId, optionId, uiPosition) => {
    setItems((prev) => prev.map((item) => {
      if (item.id !== showcaseId) return item;
      const current = normalizeRoundImageLinks(item.roundImageLinks);
      const nextItems = [...current.items];
      const currentIndex = nextItems.findIndex((entry) => entry.id === optionId);
      if (currentIndex < 0) return item;
      const nextIndex = clampInt(uiPosition, 1, Math.max(1, nextItems.length), currentIndex + 1) - 1;
      if (nextIndex === currentIndex) return item;
      const [moved] = nextItems.splice(currentIndex, 1);
      nextItems.splice(nextIndex, 0, moved);
      return {
        ...item,
        roundImageLinks: {
          ...current,
          items: nextItems
        }
      };
    }));
  };

  const toggleRoundImageOptionProduct = (showcaseId, optionId, productId, checked) => {
    setItems((prev) => prev.map((item) => {
      if (item.id !== showcaseId) return item;
      const current = normalizeRoundImageLinks(item.roundImageLinks);
      return {
        ...item,
        roundImageLinks: {
          ...current,
          items: current.items.map((entry) => {
            if (entry.id !== optionId) return entry;
            const nextSet = new Set((entry.productIds || []).map(String));
            if (checked) nextSet.add(String(productId));
            else nextSet.delete(String(productId));
            return { ...entry, productIds: Array.from(nextSet) };
          })
        }
      };
    }));
  };

  const toggleAllFilteredRoundOptionProducts = (showcaseId, optionId, checked) => {
    const filtered = getFilteredProductsForRoundOption(optionId);
    const filteredIds = filtered.map((product) => String(product.id));
    setItems((prev) => prev.map((item) => {
      if (item.id !== showcaseId) return item;
      const current = normalizeRoundImageLinks(item.roundImageLinks);
      return {
        ...item,
        roundImageLinks: {
          ...current,
          items: current.items.map((entry) => {
            if (entry.id !== optionId) return entry;
            const nextSet = new Set((entry.productIds || []).map(String));
            if (checked) filteredIds.forEach((id) => nextSet.add(id));
            else filteredIds.forEach((id) => nextSet.delete(id));
            return { ...entry, productIds: Array.from(nextSet) };
          })
        }
      };
    }));
  };

  const uploadRoundImageOption = async (showcaseId, optionId, file) => {
    const targetOption = getRoundOptionById(showcaseId, optionId);
    await uploadRoundVisualAsset({
      showcaseId,
      optionId,
      file,
      uploadKey: `round:${showcaseId}:${optionId}`,
      payloadType: 'category-showcase-round',
      previousPath: toVisualPath(targetOption?.image),
      onSuccess: (uploadedUrl) => updateRoundImageOption(showcaseId, optionId, { image: uploadedUrl }),
      errorDescription: 'Erro ao enviar imagem redonda.'
    });
  };

  const uploadRoundVideoOption = async (showcaseId, optionId, file) => {
    const targetOption = getRoundOptionById(showcaseId, optionId);
    await uploadRoundVisualAsset({
      showcaseId,
      optionId,
      file,
      uploadKey: `round-video:${showcaseId}:${optionId}`,
      payloadType: 'category-showcase-round-video',
      previousPath: toVisualPath(targetOption?.video),
      kind: 'video',
      onSuccess: (uploadedUrl) => updateRoundImageOption(showcaseId, optionId, { video: uploadedUrl }),
      errorDescription: 'Erro ao enviar vídeo do card retangular.'
    });
  };

  const uploadRoundHeaderImageOption = async (showcaseId, optionId, file) => {
    const targetOption = getRoundOptionById(showcaseId, optionId);
    await uploadRoundVisualAsset({
      showcaseId,
      optionId,
      file,
      uploadKey: `round-header:${showcaseId}:${optionId}`,
      payloadType: 'category-showcase-round',
      previousPath: toVisualPath(targetOption?.headerImage),
      onSuccess: (uploadedUrl) => updateRoundImageOption(showcaseId, optionId, { headerImage: uploadedUrl }),
      errorDescription: 'Erro ao enviar imagem de cabeçalho da opção.'
    });
  };

  const uploadRoundDepthEffectImage = async (showcaseId, optionId, field, file) => {
    if (!['frontImage', 'backImage'].includes(field)) return;
    const targetOption = getRoundOptionById(showcaseId, optionId);
    const uploadKey = `round-depth-${field === 'frontImage' ? 'front' : 'back'}:${showcaseId}:${optionId}`;
    await uploadRoundVisualAsset({
      showcaseId,
      optionId,
      file,
      uploadKey,
      payloadType: 'category-showcase-round-depth-image',
      previousPath: toVisualPath(targetOption?.depthEffect?.[field]),
      onSuccess: (uploadedUrl) => updateRoundDepthEffect(showcaseId, optionId, { enabled: true, [field]: uploadedUrl }),
      errorDescription: 'Erro ao enviar imagem do efeito de profundidade.'
    });
  };

  const uploadRoundFloatingEffectAsset = async (showcaseId, optionId, field, kind, file) => {
    const targetOption = getRoundOptionById(showcaseId, optionId);
    const nextMediaType = field === 'image' || field === 'mobileImage' ? 'image' : 'video';
    await uploadRoundVisualAsset({
      showcaseId,
      optionId,
      file,
      uploadKey: `round-floating-${field}:${showcaseId}:${optionId}`,
      payloadType: `category-showcase-floating-${kind}`,
      previousPath: toVisualPath(targetOption?.floatingEffect?.[field]),
      kind,
      onSuccess: (uploadedUrl) => updateRoundFloatingEffect(showcaseId, optionId, {
        enabled: true,
        mediaType: nextMediaType,
        [field]: uploadedUrl
      }),
      errorDescription: 'Erro ao enviar arquivo do efeito flutuante.'
    });
  };

  const removeRoundFloatingEffectAsset = async (showcaseId, optionId, field) => {
    const targetOption = getRoundOptionById(showcaseId, optionId);
    const previousPath = toVisualPath(targetOption?.floatingEffect?.[field]);
    await removeRoundVisualAsset(
      previousPath,
      () => updateRoundFloatingEffect(showcaseId, optionId, { [field]: '' }),
      'Erro ao remover arquivo do efeito flutuante:'
    );
  };

  const uploadRoundDepthEffectAsset = async (showcaseId, optionId, layer, field, kind, file) => {
    if (!['front', 'back'].includes(layer)) return;
    const targetOption = getRoundOptionById(showcaseId, optionId);
    const fieldName = `${layer}${capitalize(field)}`;
    const mediaTypeField = `${layer}MediaType`;
    const nextMediaType = field === 'image' || field === 'mobileImage' ? 'image' : 'video';
    await uploadRoundVisualAsset({
      showcaseId,
      optionId,
      file,
      uploadKey: `round-depth-${layer}-${field}:${showcaseId}:${optionId}`,
      payloadType: `category-showcase-depth-${layer}-${kind}`,
      previousPath: toVisualPath(targetOption?.depthEffect?.[fieldName]),
      kind,
      onSuccess: (uploadedUrl) => updateRoundDepthEffect(showcaseId, optionId, {
        enabled: true,
        [mediaTypeField]: nextMediaType,
        [fieldName]: uploadedUrl
      }),
      errorDescription: 'Erro ao enviar arquivo do efeito de profundidade.'
    });
  };

  const removeRoundDepthEffectAsset = async (showcaseId, optionId, layer, field) => {
    if (!['front', 'back'].includes(layer)) return;
    const targetOption = getRoundOptionById(showcaseId, optionId);
    const fieldName = `${layer}${capitalize(field)}`;
    const previousPath = toVisualPath(targetOption?.depthEffect?.[fieldName]);
    await removeRoundVisualAsset(
      previousPath,
      () => updateRoundDepthEffect(showcaseId, optionId, { [fieldName]: '' }),
      'Erro ao remover arquivo do efeito de profundidade:'
    );
  };

  const removeRoundDepthEffectImage = async (showcaseId, optionId, field) => {
    if (!['frontImage', 'backImage'].includes(field)) return;
    const targetOption = getRoundOptionById(showcaseId, optionId);
    const previousPath = toVisualPath(targetOption?.depthEffect?.[field]);
    await removeRoundVisualAsset(
      previousPath,
      () => updateRoundDepthEffect(showcaseId, optionId, { [field]: '' }),
      'Erro ao remover imagem do efeito de profundidade:'
    );
  };

  const removeRoundVideoOption = async (showcaseId, optionId) => {
    const option = getRoundOptionById(showcaseId, optionId);
    const previousPath = toVisualPath(option?.video);
    await removeRoundVisualAsset(
      previousPath,
      () => updateRoundImageOption(showcaseId, optionId, { video: '' }),
      'Erro ao remover vídeo do card retangular:'
    );
  };

  const removeRoundImageOption = async (showcaseId, optionId) => {
    const target = items.find((item) => item.id === showcaseId);
    const current = normalizeRoundImageLinks(target?.roundImageLinks);
    const option = current.items.find((entry) => entry.id === optionId);
    const previousPath = toVisualPath(option?.image);
    const previousVideoPath = toVisualPath(option?.video);
    const previousHeaderPath = toVisualPath(option?.headerImage);
    const previousDepthPaths = [
      option?.depthEffect?.frontImage,
      option?.depthEffect?.frontMobileImage,
      option?.depthEffect?.frontVideoUrl,
      option?.depthEffect?.frontMobileVideoUrl,
      option?.depthEffect?.frontPosterUrl,
      option?.depthEffect?.frontMobilePosterUrl,
      option?.depthEffect?.backImage,
      option?.depthEffect?.backMobileImage,
      option?.depthEffect?.backVideoUrl,
      option?.depthEffect?.backMobileVideoUrl,
      option?.depthEffect?.backPosterUrl,
      option?.depthEffect?.backMobilePosterUrl
    ].map(toVisualPath).filter(Boolean);
    const previousFloatingPaths = [
      option?.floatingEffect?.image,
      option?.floatingEffect?.mobileImage,
      option?.floatingEffect?.videoUrl,
      option?.floatingEffect?.mobileVideoUrl,
      option?.floatingEffect?.posterUrl,
      option?.floatingEffect?.mobilePosterUrl
    ].map(toVisualPath).filter(Boolean);
    setItems((prev) => prev.map((item) => {
      if (item.id !== showcaseId) return item;
      const links = normalizeRoundImageLinks(item.roundImageLinks);
      return {
        ...item,
        roundImageLinks: {
          ...links,
          items: links.items.filter((entry) => entry.id !== optionId)
        }
      };
    }));
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover imagem redonda:', error);
      }
    }
    if (previousVideoPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousVideoPath } });
      } catch (error) {
        console.error('Erro ao remover vídeo do card retangular:', error);
      }
    }
    if (previousHeaderPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousHeaderPath } });
      } catch (error) {
        console.error('Erro ao remover imagem de cabeçalho da opção:', error);
      }
    }
    for (const previousDepthPath of previousDepthPaths) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousDepthPath } });
      } catch (error) {
        console.error('Erro ao remover arquivo do efeito de profundidade:', error);
      }
    }
    for (const previousFloatingPath of previousFloatingPaths) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousFloatingPath } });
      } catch (error) {
        console.error('Erro ao remover arquivo do efeito flutuante:', error);
      }
    }
  };

  const uploadImage = async (id, file, field) => {
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      toast({
        title: 'Arquivo muito grande',
        description: 'Limite de 20MB por imagem.',
        variant: 'destructive'
      });
      return;
    }
    const target = items.find((item) => item.id === id);
    const previousPath = toVisualPath(target?.[field]);
    setUploadingId(id);
    try {
      const payload = new FormData();
      payload.append('image', file);
      payload.append('type', 'category-showcase');
      const response = await axios.post('/api/upload/visual', payload, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (!response.data?.success || !response.data.imageUrl) {
        throw new Error('Falha no upload');
      }
      updateItem(id, { [field]: response.data.imageUrl });
      if (previousPath && previousPath !== response.data.imageUrl) {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      }
    } catch (error) {
      toast({
        title: 'Erro no upload',
        description: error?.response?.data?.message || 'Erro ao enviar banner da vitrine.',
        variant: 'destructive'
      });
    } finally {
      setUploadingId('');
    }
  };

  const removeImage = async (id, field) => {
    const target = items.find((item) => item.id === id);
    if (!target) return;
    const previousPath = toVisualPath(target[field]);
    updateItem(id, { [field]: '' });
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover banner da vitrine:', error);
      }
    }
  };

  const uploadBrandSlideImage = async (showcaseId, slideId, file) => {
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      toast({
        title: 'Arquivo muito grande',
        description: 'Limite de 20MB por imagem.',
        variant: 'destructive'
      });
      return;
    }
    const target = items.find((item) => item.id === showcaseId);
    const targetSlide = normalizeBrandCarousel(target?.brandCarousel).slides.find((slide) => slide.id === slideId);
    const previousPath = toVisualPath(targetSlide?.image);
    setUploadingId(`${showcaseId}:${slideId}`);
    try {
      const payload = new FormData();
      payload.append('image', file);
      payload.append('type', 'category-showcase-brand');
      const response = await axios.post('/api/upload/visual', payload, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (!response.data?.success || !response.data.imageUrl) {
        throw new Error('Falha no upload');
      }
      updateBrandSlide(showcaseId, slideId, { image: response.data.imageUrl });
      if (previousPath && previousPath !== response.data.imageUrl) {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      }
    } catch (error) {
      toast({
        title: 'Erro no upload',
        description: error?.response?.data?.message || 'Erro ao enviar imagem da marca.',
        variant: 'destructive'
      });
    } finally {
      setUploadingId('');
    }
  };

  const removeBrandSlide = async (showcaseId, slideId) => {
    const target = items.find((item) => item.id === showcaseId);
    const current = normalizeBrandCarousel(target?.brandCarousel);
    const slide = current.slides.find((entry) => entry.id === slideId);
    const previousPath = toVisualPath(slide?.image);
    setItems((prev) => prev.map((item) => {
      if (item.id !== showcaseId) return item;
      const carousel = normalizeBrandCarousel(item.brandCarousel);
      return {
        ...item,
        brandCarousel: {
          ...carousel,
          slides: carousel.slides.filter((entry) => entry.id !== slideId)
        }
      };
    }));
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover imagem da marca:', error);
      }
    }
  };

  const saveShowcases = async () => {
    setSaving(true);
    try {
      const sanitized = items.map((item, index) => normalizeShowcase(item, index));
      await updateSettings({
        categoryShowcases: sanitized
      });
      setItems(sanitized);
    } catch (error) {
      console.error('Erro ao salvar vitrines de categoria:', error);
      toast({
        title: 'Erro ao salvar vitrines',
        description: 'Tente novamente em instantes.',
        variant: 'destructive'
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 border-b pb-4 dark:border-gray-800">
          <div>
            <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100">Vitrine de Produtos</h3>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              onClick={addItem}
              size="lg"
              className="h-11 rounded-md px-8 bg-theme-primary hover:bg-theme-primary/90 text-theme-primary-foreground shadow-lg shadow-theme-primary/20"
            >
              <Plus className="w-4 h-4 mr-2" />
              Adicionar Vitrine
            </Button>
            <Button
              type="button"
              onClick={saveShowcases}
              size="lg"
              disabled={saving}
              className="h-11 rounded-md px-8 bg-theme-primary hover:bg-theme-primary/90 text-theme-primary-foreground shadow-lg shadow-theme-primary/20"
            >
              <Save className="w-5 h-5 mr-2" />
              {saving ? 'Salvando...' : 'Salvar Vitrines'}
            </Button>
          </div>
        </div>

        <div className="space-y-5">
          {orderedShowcaseItems.map((item) => {
            const brandCarousel = normalizeBrandCarousel(item.brandCarousel);
            const roundImageLinks = normalizeRoundImageLinks(item.roundImageLinks);
            const titleStyle = normalizeTitleStyle(item.titleStyle);
            const panelBackgroundColor = normalizeHexColor(item.panelBackgroundColor, pickDefaultShowcasePanelColor(item.order ?? 0));
            const panelIsDark = isHexColorDark(panelBackgroundColor);
            const isShowcaseExpanded = Boolean(expandedShowcases[item.id]);
            const bannerCaptionPreview = String(item.bannerAlt || '').trim() || String(item.titleImageAlt || '').trim();
            const scrollDurationInputKey = `${item.id}:brand-scroll-duration`;
            const logoHeightInputKey = `${item.id}:brand-logo-height`;
            const logoGapInputKey = `${item.id}:brand-logo-gap`;
            const bannerHeightInputKey = `${item.id}:banner-height`;
            const bannerGapInputKey = `${item.id}:banner-gap`;
            const bannerSideWidthInputKey = `${item.id}:banner-side-width`;
            const titleSpacingAboveInputKey = `${item.id}:title-spacing-above`;
            const titleSpacingToBannerInputKey = `${item.id}:title-spacing-banner`;
            const titleSpacingToCardsInputKey = `${item.id}:title-spacing-cards`;
            const titleFontSizeInputKey = `${item.id}:title-font-size`;
            const titleLetterSpacingInputKey = `${item.id}:title-letter-spacing`;
            const roundImageSizeInputKey = `${item.id}:round-image-size`;
            const roundLabelSizeInputKey = `${item.id}:round-label-size`;
            const roundRectWidthInputKey = `${item.id}:round-rectangle-width`;
            const roundRectHeightInputKey = `${item.id}:round-rectangle-height`;
            const roundCardsTopSpacingInputKey = `${item.id}:round-cards-top-spacing`;
            const roundCardsBottomSpacingInputKey = `${item.id}:round-cards-bottom-spacing`;
            const roundPreviewStartInputKey = `${item.id}:round-preview-start`;
            const roundPreviewDurationInputKey = `${item.id}:round-preview-duration`;
            const roundAutoAdvanceInputKey = `${item.id}:round-auto-advance-seconds`;
            const titlePreviewText = String(item.name || '').trim() || 'Titulo da vitrine';
            const titlePreviewAlignmentClass = titleStyle.align === 'left'
              ? 'justify-start text-left'
              : titleStyle.align === 'right'
                ? 'justify-end text-right'
                : 'justify-center text-center';
            const brandEffectEntries = (roundImageLinks.items || [])
              .filter((entry) => entry?.floatingEffect?.enabled === true || entry?.depthEffect?.enabled === true);
            const brandEffectLinkOptions = brandEffectEntries
              .map((entry, entryIndex) => {
                const entryLabel = String(entry?.label || entry?.alt || `Opcao ${entryIndex + 1}`).trim();
                const effectTypeLabel = entry?.floatingEffect?.enabled === true
                  ? (entry?.depthEffect?.enabled === true ? 'Flutuante + profundidade' : 'Animacao flutuante')
                  : 'Profundidade com duas imagens';
                return {
                  value: String(entry?.id || ''),
                  label: `${entryLabel} (${effectTypeLabel})`
                };
              });
            const showcaseHeaderButtonClass = panelIsDark
              ? (isShowcaseExpanded
                ? 'border-white/20 bg-white/12 hover:bg-white/18'
                : 'border-white/15 bg-black/10 hover:bg-black/20')
              : (isShowcaseExpanded
                ? 'border-theme-primary/40 bg-theme-primary/10 hover:bg-theme-primary/15'
                : 'border-indigo-200 bg-indigo-50 hover:bg-indigo-100');
            return (
            <div
              key={item.id}
              className="rounded-xl border p-4 shadow-sm transition-colors"
              style={{
                backgroundColor: panelBackgroundColor,
                borderColor: panelIsDark ? 'rgba(255,255,255,0.14)' : 'rgba(17,24,39,0.08)'
              }}
            >
              <div className="flex items-start gap-2 mb-4">
                <button
                  type="button"
                  onClick={() => toggleShowcasePanel(item.id)}
                  className={`flex-1 flex items-center justify-between rounded-lg border px-3 py-2 text-left transition ${showcaseHeaderButtonClass}`}
                >
                  <span className="min-w-0">
                    <span className={`block truncate text-sm font-bold ${panelIsDark ? 'text-white' : 'text-gray-800 dark:text-gray-100'}`}>
                      {String(item.name || '').trim() || 'Vitrine sem nome'}
                    </span>
                    <span className={`block text-[11px] ${panelIsDark ? 'text-white/70' : 'text-gray-500 dark:text-gray-400'}`}>
                      {item.active !== false ? 'Ativa' : 'Inativa'} • Clique para {isShowcaseExpanded ? 'ocultar' : 'expandir'}
                    </span>
                  </span>
                  <ChevronDown className={`h-4 w-4 transition-transform ${panelIsDark ? 'text-white/70' : 'text-gray-500'} ${isShowcaseExpanded ? 'rotate-180' : ''}`} />
                </button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setConfirmDeleteId(item.id)}
                  className={panelIsDark
                    ? 'text-red-200 hover:bg-white/10 hover:text-red-100'
                    : 'text-red-500 hover:bg-red-50 hover:text-red-600'}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
              {isShowcaseExpanded ? (
              <div className="space-y-4 rounded-xl border border-black/5 bg-white/90 p-4 backdrop-blur-sm dark:border-white/10 dark:bg-gray-950/80">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-base font-black text-gray-800 dark:text-gray-100">
                    <input
                      type="checkbox"
                      checked={item.active !== false}
                      onChange={(e) => updateItem(item.id, { active: e.target.checked })}
                      className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                    />
                    Vitrine ativa
                  </label>
                  <div className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 ${panelIsDark ? 'border-white/15 bg-white/5' : 'border-gray-300 bg-white/75'}`}>
                    <span className={`text-[11px] font-black uppercase tracking-[0.12em] ${panelIsDark ? 'text-white/70' : 'text-gray-600'}`}>
                      Fundo
                    </span>
                    <input
                      type="color"
                      value={panelBackgroundColor}
                      onChange={(e) => updateItem(item.id, { panelBackgroundColor: normalizeHexColor(e.target.value, panelBackgroundColor) })}
                      className="h-8 w-8 cursor-pointer rounded border border-white/10 bg-transparent p-0.5"
                      aria-label={`Cor de fundo da vitrine ${String(item.name || '').trim() || ''}`.trim()}
                      title="Alterar cor de fundo da vitrine"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Nome Interno da Vitrine</label>
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) => updateItem(item.id, { name: e.target.value })}
                    className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    placeholder="Ex.: Vitrine de Perfumes Premium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Subtítulo / Texto de apoio</label>
                  <input
                    type="text"
                    value={item.subtitle || ''}
                    onChange={(e) => updateItem(item.id, { subtitle: e.target.value })}
                    className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    placeholder="Ex.: Conheça os produtos selecionados para esta vitrine."
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Texto Alternativo da Imagem</label>
                  <input
                    type="text"
                    value={item.bannerAlt}
                    onChange={(e) => updateItem(item.id, { bannerAlt: e.target.value })}
                    className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    placeholder="Ex.: Banner Kérastase Paris"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Posição (após quantos produtos)</label>
                  <input
                    type="number"
                    min="0"
                    max="120"
                    value={item.insertAfter}
                    onChange={(e) => updateItem(item.id, { insertAfter: clampInt(e.target.value, 0, 120, 8) })}
                    className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Posição de exibição na Home</label>
                  <select
                    value={Math.min(items.length, Math.max(1, (item.order ?? 0) + 1))}
                    onChange={(e) => updateDisplayPosition(item.id, Number(e.target.value))}
                    className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                  >
                    {Array.from({ length: Math.max(1, items.length) }).map((_, index) => (
                      <option key={`pos-${item.id}-${index + 1}`} value={index + 1}>
                        {index + 1}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Produtos visíveis por vez</label>
                  <input
                    type="number"
                    min="1"
                    max="6"
                    value={item.productsPerView}
                    onChange={(e) => updateItem(item.id, { productsPerView: clampInt(e.target.value, 1, 6, 4) })}
                    className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Posição do Banner</label>
                  <select
                    value={item.bannerLayout || 'top'}
                    onChange={(e) => updateItem(item.id, { bannerLayout: e.target.value === 'side' ? 'side' : 'top' })}
                    className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                  >
                    <option value="top">Padrão (Acima dos Cards)</option>
                    <option value="side">Lateral (Ao Lado dos Cards)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Tamanho do banner (altura máxima em px)</label>
                  <input
                    type="number"
                    min={BANNER_HEIGHT_MIN}
                    max={BANNER_HEIGHT_MAX}
                    value={Object.prototype.hasOwnProperty.call(numericInputDrafts, bannerHeightInputKey) ? numericInputDrafts[bannerHeightInputKey] : (item.bannerHeight ?? BANNER_HEIGHT_FALLBACK)}
                    onChange={(e) => setNumericDraft(bannerHeightInputKey, e.target.value)}
                    onBlur={(e) => commitNumericDraft({
                      key: bannerHeightInputKey,
                      rawValue: e.target.value,
                      min: BANNER_HEIGHT_MIN,
                      max: BANNER_HEIGHT_MAX,
                      fallback: BANNER_HEIGHT_FALLBACK,
                      onCommit: (value) => updateItem(item.id, { bannerHeight: value })
                    })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') e.currentTarget.blur();
                    }}
                    className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Distância do banner para os cards (px)</label>
                  <input
                    type="number"
                    min={BANNER_GAP_MIN}
                    max={BANNER_GAP_MAX}
                    value={Object.prototype.hasOwnProperty.call(numericInputDrafts, bannerGapInputKey) ? numericInputDrafts[bannerGapInputKey] : (item.bannerGapToCards ?? BANNER_GAP_FALLBACK)}
                    onChange={(e) => setNumericDraft(bannerGapInputKey, e.target.value)}
                    onBlur={(e) => commitNumericDraft({
                      key: bannerGapInputKey,
                      rawValue: e.target.value,
                      min: BANNER_GAP_MIN,
                      max: BANNER_GAP_MAX,
                      fallback: BANNER_GAP_FALLBACK,
                      onCommit: (value) => updateItem(item.id, { bannerGapToCards: value })
                    })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') e.currentTarget.blur();
                    }}
                    className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Largura do banner lateral (%)</label>
                  <input
                    type="number"
                    min={BANNER_SIDE_WIDTH_PERCENT_MIN}
                    max={BANNER_SIDE_WIDTH_PERCENT_MAX}
                    value={Object.prototype.hasOwnProperty.call(numericInputDrafts, bannerSideWidthInputKey) ? numericInputDrafts[bannerSideWidthInputKey] : (item.bannerSideWidthPercent ?? BANNER_SIDE_WIDTH_PERCENT_FALLBACK)}
                    onChange={(e) => setNumericDraft(bannerSideWidthInputKey, e.target.value)}
                    onBlur={(e) => commitNumericDraft({
                      key: bannerSideWidthInputKey,
                      rawValue: e.target.value,
                      min: BANNER_SIDE_WIDTH_PERCENT_MIN,
                      max: BANNER_SIDE_WIDTH_PERCENT_MAX,
                      fallback: BANNER_SIDE_WIDTH_PERCENT_FALLBACK,
                      onCommit: (value) => updateItem(item.id, { bannerSideWidthPercent: value })
                    })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') e.currentTarget.blur();
                    }}
                    disabled={(item.bannerLayout || 'top') !== 'side'}
                    className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none disabled:opacity-50 disabled:cursor-not-allowed dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                  />
                  <p className="mt-1 text-[10px] text-gray-500 dark:text-gray-400">
                    Aplicado somente quando o banner estiver em Lateral.
                  </p>
                </div>
                <div className="lg:col-span-2">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                    <input
                      type="checkbox"
                      checked={item.showBannerOnHome !== false}
                      onChange={(e) => updateItem(item.id, { showBannerOnHome: e.target.checked })}
                      className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                    />
                    Exibir imagem do banner desta vitrine na home
                  </label>
                </div>
                <div className="lg:col-span-2">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                    <input
                      type="checkbox"
                      checked={item.showProductsOnHome !== false}
                      onChange={(e) => updateItem(item.id, { showProductsOnHome: e.target.checked })}
                      className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                    />
                    Exibir produtos desta vitrine na home
                  </label>
                </div>
                <div className="lg:col-span-2">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                    <input
                      type="checkbox"
                      checked={Boolean(item.matchBannerHeightToCards)}
                      onChange={(e) => updateItem(item.id, { matchBannerHeightToCards: e.target.checked })}
                      className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                    />
                    Igualar altura do banner com os cards de produtos (layout lateral)
                  </label>
                </div>
                <div className="lg:col-span-2 rounded-xl border border-dashed border-gray-200 p-3 bg-white/60 dark:bg-gray-900 dark:border-gray-800">
                  <p className="mb-3 text-sm font-black uppercase tracking-[0.14em] text-gray-800 dark:text-gray-100">Titulo da Vitrine</p>
                  <div className="mb-3 flex flex-wrap items-center gap-4">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                      <input
                        type="checkbox"
                        checked={Boolean(item.showTitleWithBanner)}
                        onChange={(e) => updateItem(item.id, { showTitleWithBanner: e.target.checked })}
                        className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                      />
                      Exibir título da vitrine na home
                    </label>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
                    <div>
                      <label className="mb-1 block text-xs font-black text-gray-700 dark:text-gray-200">Alinhamento</label>
                      <select
                        value={titleStyle.align}
                        onChange={(e) => updateItem(item.id, { titleStyle: normalizeTitleStyle({ ...titleStyle, align: e.target.value }) })}
                        className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                      >
                        <option value="left">Esquerda</option>
                        <option value="center">Centro</option>
                        <option value="right">Direita</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-black text-gray-700 dark:text-gray-200">Espaçamento acima do título (px)</label>
                      <input
                        type="number"
                        min="0"
                        max="80"
                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, titleSpacingAboveInputKey) ? numericInputDrafts[titleSpacingAboveInputKey] : titleStyle.spacingAboveTitle}
                        onChange={(e) => setNumericDraft(titleSpacingAboveInputKey, e.target.value)}
                        onBlur={(e) => commitNumericDraft({
                          key: titleSpacingAboveInputKey,
                          rawValue: e.target.value,
                          min: 0,
                          max: 80,
                          fallback: 0,
                          onCommit: (value) => updateItem(item.id, { titleStyle: normalizeTitleStyle({ ...titleStyle, spacingAboveTitle: value }) })
                        })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') e.currentTarget.blur();
                        }}
                        className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-black text-gray-700 dark:text-gray-200">Distância título ↔ imagem (lateral) (px)</label>
                      <input
                        type="number"
                        min="0"
                        max="80"
                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, titleSpacingToBannerInputKey) ? numericInputDrafts[titleSpacingToBannerInputKey] : titleStyle.spacingToBanner}
                        onChange={(e) => setNumericDraft(titleSpacingToBannerInputKey, e.target.value)}
                        onBlur={(e) => commitNumericDraft({
                          key: titleSpacingToBannerInputKey,
                          rawValue: e.target.value,
                          min: 0,
                          max: 80,
                          fallback: 8,
                          onCommit: (value) => updateItem(item.id, { titleStyle: normalizeTitleStyle({ ...titleStyle, spacingToBanner: value }) })
                        })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') e.currentTarget.blur();
                        }}
                        className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-black text-gray-700 dark:text-gray-200">Espaçamento até os cards (px)</label>
                      <input
                        type="number"
                        min="0"
                        max="80"
                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, titleSpacingToCardsInputKey) ? numericInputDrafts[titleSpacingToCardsInputKey] : titleStyle.spacingToCards}
                        onChange={(e) => setNumericDraft(titleSpacingToCardsInputKey, e.target.value)}
                        onBlur={(e) => commitNumericDraft({
                          key: titleSpacingToCardsInputKey,
                          rawValue: e.target.value,
                          min: 0,
                          max: 80,
                          fallback: 16,
                          onCommit: (value) => updateItem(item.id, { titleStyle: normalizeTitleStyle({ ...titleStyle, spacingToCards: value }) })
                        })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') e.currentTarget.blur();
                        }}
                        className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-black text-gray-700 dark:text-gray-200">Fonte</label>
                      <select
                        value={titleStyle.fontFamily}
                        onChange={(e) => updateItem(item.id, { titleStyle: normalizeTitleStyle({ ...titleStyle, fontFamily: e.target.value }) })}
                        className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                      >
                        <option value={'"DM Sans", sans-serif'}>DM Sans</option>
                        <option value={'"Arial", sans-serif'}>Arial</option>
                        <option value={'"Georgia", serif'}>Georgia</option>
                        <option value={'"Times New Roman", serif'}>Times New Roman</option>
                        <option value={'"Montserrat", sans-serif'}>Montserrat</option>
                        <option value={'"Poppins", sans-serif'}>Poppins</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-black text-gray-700 dark:text-gray-200">Tamanho (px)</label>
                      <input
                        type="number"
                        min="16"
                        max="72"
                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, titleFontSizeInputKey) ? numericInputDrafts[titleFontSizeInputKey] : titleStyle.fontSize}
                        onChange={(e) => setNumericDraft(titleFontSizeInputKey, e.target.value)}
                        onBlur={(e) => commitNumericDraft({
                          key: titleFontSizeInputKey,
                          rawValue: e.target.value,
                          min: 16,
                          max: 72,
                          fallback: 36,
                          onCommit: (value) => updateItem(item.id, { titleStyle: normalizeTitleStyle({ ...titleStyle, fontSize: value }) })
                        })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') e.currentTarget.blur();
                        }}
                        className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-black text-gray-700 dark:text-gray-200">Cor</label>
                      <input
                        type="color"
                        value={titleStyle.color}
                        onChange={(e) => updateItem(item.id, { titleStyle: normalizeTitleStyle({ ...titleStyle, color: e.target.value }) })}
                        className="w-full h-[36px] p-1 border rounded-lg bg-white cursor-pointer dark:bg-gray-900 dark:border-gray-800"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-black text-gray-700 dark:text-gray-200">Espaçamento entre letras</label>
                      <input
                        type="number"
                        step="0.2"
                        min="-1"
                        max="8"
                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, titleLetterSpacingInputKey) ? numericInputDrafts[titleLetterSpacingInputKey] : titleStyle.letterSpacing}
                        onChange={(e) => setNumericDraft(titleLetterSpacingInputKey, e.target.value)}
                        onBlur={(e) => commitFloatDraft({
                          key: titleLetterSpacingInputKey,
                          rawValue: e.target.value,
                          min: -1,
                          max: 8,
                          fallback: 0,
                          onCommit: (value) => updateItem(item.id, { titleStyle: normalizeTitleStyle({ ...titleStyle, letterSpacing: value }) })
                        })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') e.currentTarget.blur();
                        }}
                        className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                      />
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-4">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                      <input
                        type="checkbox"
                        checked={titleStyle.fontWeight >= 700}
                        onChange={(e) => updateItem(item.id, { titleStyle: normalizeTitleStyle({ ...titleStyle, fontWeight: e.target.checked ? 700 : 500 }) })}
                        className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                      />
                      Negrito
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                      <input
                        type="checkbox"
                        checked={Boolean(titleStyle.italic)}
                        onChange={(e) => updateItem(item.id, { titleStyle: normalizeTitleStyle({ ...titleStyle, italic: e.target.checked }) })}
                        className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                      />
                      Itálico
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                      <input
                        type="checkbox"
                        checked={titleStyle.uppercase !== false}
                        onChange={(e) => updateItem(item.id, { titleStyle: normalizeTitleStyle({ ...titleStyle, uppercase: e.target.checked }) })}
                        className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                      />
                      Maiúsculas
                    </label>
                  </div>
                  <div className="mt-4 rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-lime-50 p-4 shadow-sm dark:border-emerald-900/60 dark:from-emerald-950/30 dark:via-gray-900 dark:to-lime-950/20">
                    <p className="mb-3 text-xs font-black uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300">Prévia do título no site</p>
                    <div
                      className="rounded-2xl border border-dashed border-emerald-200 p-4 dark:border-emerald-900/60"
                      style={titlePreviewSiteBackgroundStyle}
                    >
                      <div
                        className={`flex w-full px-2 py-1 ${titlePreviewAlignmentClass}`}
                        style={{
                          marginTop: `${titleStyle.spacingAboveTitle}px`,
                          marginBottom: `${titleStyle.spacingToBanner}px`
                        }}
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
                          {titlePreviewText}
                        </span>
                      </div>
                      <div style={{ marginTop: `${titleStyle.spacingToCards}px` }}>
                        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                          {Array.from({ length: 4 }).map((_, previewIndex) => (
                            <div key={`title-preview-card-${item.id}-${previewIndex}`} className="rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-900">
                              <div className="mb-2 h-20 rounded-lg bg-gradient-to-br from-gray-200 to-gray-100 dark:from-gray-800 dark:to-gray-900" />
                              <div className="mb-1 h-3 w-4/5 rounded bg-gray-200 dark:bg-gray-800" />
                              <div className="h-3 w-2/5 rounded bg-gray-200 dark:bg-gray-800" />
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="lg:col-span-2 rounded-xl border border-dashed border-gray-200 p-3 bg-white/60 dark:bg-gray-900 dark:border-gray-800">
                  <label className="mb-3 block text-sm font-black uppercase tracking-[0.14em] text-gray-800 dark:text-gray-100">
                    Banner da Vitrine
                  </label>
                  <div className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50/90 px-3 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
                    Esta imagem aparece na pagina principal do site.
                  </div>
                  <div className="flex items-center gap-3">
                    <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/5 to-white text-theme-primary-dark dark:from-theme-primary-dark/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark/30 ${uploadingId === item.id ? 'opacity-60 pointer-events-none' : 'hover:from-theme-primary/10 hover:to-white hover:border-theme-primary/30'}`}>
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingId === item.id ? 'Enviando...' : 'Selecionar'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          uploadImage(item.id, file, 'bannerImage');
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {item.bannerImage ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeImage(item.id, 'bannerImage')}
                        className="text-red-500 hover:bg-red-50 hover:text-red-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </Button>
                    ) : null}
                  </div>
                  {item.bannerImage ? (
                    <div className="mt-2 p-3 rounded-lg bg-white border dark:bg-gray-900 dark:border-gray-800">
                      <img
                        src={resolveImageUrl(item.bannerImage)}
                        alt={item.bannerAlt || item.name || 'Banner da vitrine'}
                        className="w-full object-contain rounded-md"
                        style={{ maxHeight: `${clampInt(item.bannerHeight, BANNER_HEIGHT_MIN, BANNER_HEIGHT_MAX, BANNER_HEIGHT_FALLBACK)}px` }}
                      />
                      {bannerCaptionPreview ? (
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 text-center">{bannerCaptionPreview}</p>
                      ) : null}
                    </div>
                  ) : null}
                </div>
                <div className="lg:col-span-2 rounded-xl border border-dashed border-gray-200 p-3 bg-white/60 dark:bg-gray-900 dark:border-gray-800">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <p className="text-sm font-black uppercase tracking-[0.14em] text-gray-800 dark:text-gray-100">Imagens Redondas de Atalho (sem carrossel)</p>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => addRoundImageOption(item.id)}
                      className="bg-theme-primary hover:bg-theme-primary/90 text-theme-primary-foreground shadow-lg shadow-theme-primary/20"
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" />
                      Adicionar Opção Redonda
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-500 mb-1 dark:text-gray-400">Formato do card</label>
                      <select
                        value={roundImageLinks.displayShape === 'rectangle' ? 'rectangle' : 'circle'}
                        onChange={(e) => updateItem(item.id, {
                          roundImageLinks: {
                            ...roundImageLinks,
                            displayShape: e.target.value === 'rectangle' ? 'rectangle' : 'circle'
                          }
                        })}
                        className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                      >
                        <option value="circle">Redondo</option>
                        <option value="rectangle">Retangular</option>
                      </select>
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                      <input
                        type="checkbox"
                        checked={roundImageLinks.enabled}
                        onChange={(e) => updateItem(item.id, {
                          roundImageLinks: {
                            ...roundImageLinks,
                            enabled: e.target.checked
                          }
                        })}
                        className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                      />
                      Exibir imagens redondas na home
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                      <input
                        type="checkbox"
                        checked={roundImageLinks.showLabel !== false}
                        onChange={(e) => updateItem(item.id, {
                          roundImageLinks: {
                            ...roundImageLinks,
                            showLabel: e.target.checked
                          }
                        })}
                        className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                      />
                      Mostrar texto abaixo da imagem
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                      <input
                        type="checkbox"
                        checked={roundImageLinks.labelInsideImage === true}
                        onChange={(e) => updateItem(item.id, {
                          roundImageLinks: {
                            ...roundImageLinks,
                            labelInsideImage: e.target.checked
                          }
                        })}
                        className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                      />
                      Posicionar texto dentro da imagem
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                      <input
                        type="checkbox"
                        checked={roundImageLinks.labelItalic === true}
                        onChange={(e) => updateItem(item.id, {
                          roundImageLinks: {
                            ...roundImageLinks,
                            labelItalic: e.target.checked
                          }
                        })}
                        className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                      />
                      Texto em itálico
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                      <input
                        type="checkbox"
                        checked={roundImageLinks.labelUppercase !== false}
                        onChange={(e) => updateItem(item.id, {
                          roundImageLinks: {
                            ...roundImageLinks,
                            labelUppercase: e.target.checked
                          }
                        })}
                        className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                      />
                      Texto em maiúsculas
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                      <input
                        type="checkbox"
                        checked={roundImageLinks.arrowButtonsEnabled !== false}
                        onChange={(e) => updateItem(item.id, {
                          roundImageLinks: {
                            ...roundImageLinks,
                            arrowButtonsEnabled: e.target.checked
                          }
                        })}
                        className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                      />
                      Exibir botões de navegação
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                      <input
                        type="checkbox"
                        checked={roundImageLinks.roundedCorners !== false}
                        onChange={(e) => updateItem(item.id, {
                          roundImageLinks: {
                            ...roundImageLinks,
                            roundedCorners: e.target.checked
                          }
                        })}
                        className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                      />
                      Arredondar card retangular
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                      <input
                        type="checkbox"
                        checked={roundImageLinks.transitionEnabled !== false}
                        onChange={(e) => updateItem(item.id, {
                          roundImageLinks: {
                            ...roundImageLinks,
                            transitionEnabled: e.target.checked
                          }
                        })}
                        className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                      />
                      Ativar transição entre cards
                    </label>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                        <input
                          type="checkbox"
                          checked={roundImageLinks.lockDesktopCardReorder === true}
                          onChange={(e) => updateItem(item.id, {
                            roundImageLinks: {
                              ...roundImageLinks,
                              lockDesktopCardReorder: e.target.checked
                            }
                          })}
                          className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                        />
                        Travar troca por arrasto no desktop (quando todos os cards estiverem visíveis)
                      </label>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                      <input
                        type="checkbox"
                        checked={roundImageLinks.productPreviewEnabled !== false}
                        onChange={(e) => updateItem(item.id, {
                          roundImageLinks: {
                            ...roundImageLinks,
                            productPreviewEnabled: e.target.checked
                          }
                        })}
                        className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                      />
                      Exibir prévia de produto abaixo do card
                    </label>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
                    {roundImageLinks.displayShape === 'rectangle' ? (
                      <>
                        <div>
                          <label className="block text-[11px] font-semibold text-gray-500 mb-1 dark:text-gray-400">Largura do retângulo (px)</label>
                          <input
                            type="number"
                            min={ROUND_RECT_WIDTH_MIN}
                            max={ROUND_RECT_WIDTH_MAX}
                            value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundRectWidthInputKey)
                              ? numericInputDrafts[roundRectWidthInputKey]
                              : (roundImageLinks.rectangleWidth ?? ROUND_RECT_WIDTH_FALLBACK)}
                            onChange={(e) => setNumericDraft(roundRectWidthInputKey, e.target.value)}
                            onBlur={(e) => commitNumericDraft({
                              key: roundRectWidthInputKey,
                              rawValue: e.target.value,
                              min: ROUND_RECT_WIDTH_MIN,
                              max: ROUND_RECT_WIDTH_MAX,
                              fallback: ROUND_RECT_WIDTH_FALLBACK,
                              onCommit: (value) => updateItem(item.id, {
                                roundImageLinks: {
                                  ...roundImageLinks,
                                  rectangleWidth: value
                                }
                              })
                            })}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') e.currentTarget.blur();
                            }}
                            className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-gray-500 mb-1 dark:text-gray-400">Altura do retângulo (px)</label>
                          <input
                            type="number"
                            min={ROUND_RECT_HEIGHT_MIN}
                            max={ROUND_RECT_HEIGHT_MAX}
                            value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundRectHeightInputKey)
                              ? numericInputDrafts[roundRectHeightInputKey]
                              : (roundImageLinks.rectangleHeight ?? ROUND_RECT_HEIGHT_FALLBACK)}
                            onChange={(e) => setNumericDraft(roundRectHeightInputKey, e.target.value)}
                            onBlur={(e) => commitNumericDraft({
                              key: roundRectHeightInputKey,
                              rawValue: e.target.value,
                              min: ROUND_RECT_HEIGHT_MIN,
                              max: ROUND_RECT_HEIGHT_MAX,
                              fallback: ROUND_RECT_HEIGHT_FALLBACK,
                              onCommit: (value) => updateItem(item.id, {
                                roundImageLinks: {
                                  ...roundImageLinks,
                                  rectangleHeight: value
                                }
                              })
                            })}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') e.currentTarget.blur();
                            }}
                            className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-gray-500 mb-1 dark:text-gray-400">Distância título ↔ cards (retangular) (px)</label>
                          <input
                            type="number"
                            min={ROUND_CARDS_TOP_SPACING_MIN}
                            max={ROUND_CARDS_TOP_SPACING_MAX}
                            value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundCardsTopSpacingInputKey)
                              ? numericInputDrafts[roundCardsTopSpacingInputKey]
                              : (roundImageLinks.cardsTopSpacing ?? ROUND_CARDS_TOP_SPACING_FALLBACK)}
                            onChange={(e) => setNumericDraft(roundCardsTopSpacingInputKey, e.target.value)}
                            onBlur={(e) => commitNumericDraft({
                              key: roundCardsTopSpacingInputKey,
                              rawValue: e.target.value,
                              min: ROUND_CARDS_TOP_SPACING_MIN,
                              max: ROUND_CARDS_TOP_SPACING_MAX,
                              fallback: ROUND_CARDS_TOP_SPACING_FALLBACK,
                              onCommit: (value) => updateItem(item.id, {
                                roundImageLinks: {
                                  ...roundImageLinks,
                                  cardsTopSpacing: value
                                }
                              })
                            })}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') e.currentTarget.blur();
                            }}
                            className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-gray-500 mb-1 dark:text-gray-400">Distância abaixo dos cards (retangular) (px)</label>
                          <input
                            type="number"
                            min={ROUND_CARDS_BOTTOM_SPACING_MIN}
                            max={ROUND_CARDS_BOTTOM_SPACING_MAX}
                            value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundCardsBottomSpacingInputKey)
                              ? numericInputDrafts[roundCardsBottomSpacingInputKey]
                              : (roundImageLinks.cardsBottomSpacing ?? ROUND_CARDS_BOTTOM_SPACING_FALLBACK)}
                            onChange={(e) => setNumericDraft(roundCardsBottomSpacingInputKey, e.target.value)}
                            onBlur={(e) => commitNumericDraft({
                              key: roundCardsBottomSpacingInputKey,
                              rawValue: e.target.value,
                              min: ROUND_CARDS_BOTTOM_SPACING_MIN,
                              max: ROUND_CARDS_BOTTOM_SPACING_MAX,
                              fallback: ROUND_CARDS_BOTTOM_SPACING_FALLBACK,
                              onCommit: (value) => updateItem(item.id, {
                                roundImageLinks: {
                                  ...roundImageLinks,
                                  cardsBottomSpacing: value
                                }
                              })
                            })}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') e.currentTarget.blur();
                            }}
                            className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                          />
                        </div>
                      </>
                    ) : null}
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-500 mb-1 dark:text-gray-400">Cor do texto</label>
                      <input
                        type="color"
                        value={typeof roundImageLinks.labelColor === 'string' ? roundImageLinks.labelColor : '#6a4d45'}
                        onChange={(e) => updateItem(item.id, {
                          roundImageLinks: {
                            ...roundImageLinks,
                            labelColor: e.target.value
                          }
                        })}
                        className="h-10 w-full rounded-lg border border-gray-300 bg-white p-1 dark:bg-gray-900 dark:border-gray-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-500 mb-1 dark:text-gray-400">Peso da fonte</label>
                      <select
                        value={[400, 500, 600, 700, 800].includes(Number(roundImageLinks.labelWeight)) ? Number(roundImageLinks.labelWeight) : 600}
                        onChange={(e) => updateItem(item.id, {
                          roundImageLinks: {
                            ...roundImageLinks,
                            labelWeight: Number(e.target.value)
                          }
                        })}
                        className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                      >
                        <option value={400}>Normal</option>
                        <option value={500}>Médio</option>
                        <option value={600}>Seminegrito</option>
                        <option value={700}>Negrito</option>
                        <option value={800}>Extranegrito</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-500 mb-1 dark:text-gray-400">Tamanho das imagens redondas (px)</label>
                      <input
                        type="number"
                        min={ROUND_IMAGE_SIZE_MIN}
                        max={ROUND_IMAGE_SIZE_MAX}
                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundImageSizeInputKey)
                          ? numericInputDrafts[roundImageSizeInputKey]
                          : (roundImageLinks.imageSize ?? ROUND_IMAGE_SIZE_FALLBACK)}
                        onChange={(e) => setNumericDraft(roundImageSizeInputKey, e.target.value)}
                        onBlur={(e) => commitNumericDraft({
                          key: roundImageSizeInputKey,
                          rawValue: e.target.value,
                          min: ROUND_IMAGE_SIZE_MIN,
                          max: ROUND_IMAGE_SIZE_MAX,
                          fallback: ROUND_IMAGE_SIZE_FALLBACK,
                          onCommit: (value) => updateItem(item.id, {
                            roundImageLinks: {
                              ...roundImageLinks,
                              imageSize: value
                            }
                          })
                        })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') e.currentTarget.blur();
                        }}
                        className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-500 mb-1 dark:text-gray-400">Tamanho do texto abaixo (px)</label>
                      <input
                        type="number"
                        min={ROUND_LABEL_SIZE_MIN}
                        max={ROUND_LABEL_SIZE_MAX}
                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundLabelSizeInputKey)
                          ? numericInputDrafts[roundLabelSizeInputKey]
                          : (roundImageLinks.labelSize ?? ROUND_LABEL_SIZE_FALLBACK)}
                        onChange={(e) => setNumericDraft(roundLabelSizeInputKey, e.target.value)}
                        onBlur={(e) => commitNumericDraft({
                          key: roundLabelSizeInputKey,
                          rawValue: e.target.value,
                          min: ROUND_LABEL_SIZE_MIN,
                          max: ROUND_LABEL_SIZE_MAX,
                          fallback: ROUND_LABEL_SIZE_FALLBACK,
                          onCommit: (value) => updateItem(item.id, {
                            roundImageLinks: {
                              ...roundImageLinks,
                              labelSize: value
                            }
                          })
                        })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') e.currentTarget.blur();
                        }}
                        className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                      />
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                      <input
                        type="checkbox"
                        checked={roundImageLinks.fitImageToCircle !== false}
                        onChange={(e) => updateItem(item.id, {
                          roundImageLinks: {
                            ...roundImageLinks,
                            fitImageToCircle: e.target.checked
                          }
                        })}
                        className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                      />
                      Enquadrar imagem no card
                    </label>
                  </div>
                  {roundImageLinks.displayShape === 'rectangle' ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                        <input
                          type="checkbox"
                          checked={roundImageLinks.previewOnScrollEnabled !== false}
                          onChange={(e) => updateItem(item.id, {
                            roundImageLinks: {
                              ...roundImageLinks,
                              previewOnScrollEnabled: e.target.checked
                            }
                          })}
                          className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                        />
                        Prévia automática ao rolar
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                        <input
                          type="checkbox"
                          checked={roundImageLinks.previewMuted !== false}
                          onChange={(e) => updateItem(item.id, {
                            roundImageLinks: {
                              ...roundImageLinks,
                              previewMuted: e.target.checked
                            }
                          })}
                          className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                        />
                        Prévia sem áudio
                      </label>
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-500 mb-1 dark:text-gray-400">Início da prévia (s)</label>
                        <input
                          type="number"
                          min={ROUND_VIDEO_PREVIEW_START_MIN}
                          max={ROUND_VIDEO_PREVIEW_START_MAX}
                          value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundPreviewStartInputKey)
                            ? numericInputDrafts[roundPreviewStartInputKey]
                            : (roundImageLinks.previewStartSeconds ?? ROUND_VIDEO_PREVIEW_START_FALLBACK)}
                          onChange={(e) => setNumericDraft(roundPreviewStartInputKey, e.target.value)}
                          onBlur={(e) => commitNumericDraft({
                            key: roundPreviewStartInputKey,
                            rawValue: e.target.value,
                            min: ROUND_VIDEO_PREVIEW_START_MIN,
                            max: ROUND_VIDEO_PREVIEW_START_MAX,
                            fallback: ROUND_VIDEO_PREVIEW_START_FALLBACK,
                            onCommit: (value) => updateItem(item.id, {
                              roundImageLinks: {
                                ...roundImageLinks,
                                previewStartSeconds: value
                              }
                            })
                          })}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') e.currentTarget.blur();
                          }}
                          className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-500 mb-1 dark:text-gray-400">Duração da prévia (s)</label>
                        <input
                          type="number"
                          min={ROUND_VIDEO_PREVIEW_DURATION_MIN}
                          max={ROUND_VIDEO_PREVIEW_DURATION_MAX}
                          value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundPreviewDurationInputKey)
                            ? numericInputDrafts[roundPreviewDurationInputKey]
                            : (roundImageLinks.previewDurationSeconds ?? ROUND_VIDEO_PREVIEW_DURATION_FALLBACK)}
                          onChange={(e) => setNumericDraft(roundPreviewDurationInputKey, e.target.value)}
                          onBlur={(e) => commitNumericDraft({
                            key: roundPreviewDurationInputKey,
                            rawValue: e.target.value,
                            min: ROUND_VIDEO_PREVIEW_DURATION_MIN,
                            max: ROUND_VIDEO_PREVIEW_DURATION_MAX,
                            fallback: ROUND_VIDEO_PREVIEW_DURATION_FALLBACK,
                            onCommit: (value) => updateItem(item.id, {
                              roundImageLinks: {
                                ...roundImageLinks,
                                previewDurationSeconds: value
                              }
                            })
                          })}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') e.currentTarget.blur();
                          }}
                          className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-500 mb-1 dark:text-gray-400">Troca automática do card central (s)</label>
                        <input
                          type="number"
                          min={ROUND_AUTO_ADVANCE_SECONDS_MIN}
                          max={ROUND_AUTO_ADVANCE_SECONDS_MAX}
                          value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundAutoAdvanceInputKey)
                            ? numericInputDrafts[roundAutoAdvanceInputKey]
                            : (roundImageLinks.autoAdvanceSeconds ?? ROUND_AUTO_ADVANCE_SECONDS_FALLBACK)}
                          onChange={(e) => setNumericDraft(roundAutoAdvanceInputKey, e.target.value)}
                          onBlur={(e) => commitNumericDraft({
                            key: roundAutoAdvanceInputKey,
                            rawValue: e.target.value,
                            min: ROUND_AUTO_ADVANCE_SECONDS_MIN,
                            max: ROUND_AUTO_ADVANCE_SECONDS_MAX,
                            fallback: ROUND_AUTO_ADVANCE_SECONDS_FALLBACK,
                            onCommit: (value) => updateItem(item.id, {
                              roundImageLinks: {
                                ...roundImageLinks,
                                autoAdvanceSeconds: value
                              }
                            })
                          })}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') e.currentTarget.blur();
                          }}
                          className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        />
                      </div>
                    </div>
                  ) : null}
                  <div className="space-y-3">
                    {roundImageLinks.items.map((entry, roundIndex) => {
                      const roundHeaderImageHeightInputKey = `${item.id}:${entry.id}:round-header-image-height`;
                      const roundDepthDurationInputKey = `${item.id}:${entry.id}:round-depth-duration`;
                      const roundDepthDelayInputKey = `${item.id}:${entry.id}:round-depth-delay`;
                      const roundDepthDistanceInputKey = `${item.id}:${entry.id}:round-depth-distance`;
                      const roundDepthBackXInputKey = `${item.id}:${entry.id}:round-depth-back-x`;
                      const roundDepthBackYInputKey = `${item.id}:${entry.id}:round-depth-back-y`;
                      const roundDepthBackTravelXInputKey = `${item.id}:${entry.id}:round-depth-back-travel-x`;
                      const roundDepthBackTravelYInputKey = `${item.id}:${entry.id}:round-depth-back-travel-y`;
                      const roundDepthBackScaleInputKey = `${item.id}:${entry.id}:round-depth-back-scale`;
                      const roundDepthBackRotationInputKey = `${item.id}:${entry.id}:round-depth-back-rotation`;
                      const roundDepthBlurInputKey = `${item.id}:${entry.id}:round-depth-blur`;
                      const roundDepthOpacityInputKey = `${item.id}:${entry.id}:round-depth-opacity`;
                      const roundDepthOffsetXInputKey = `${item.id}:${entry.id}:round-depth-offset-x`;
                      const roundDepthOffsetYInputKey = `${item.id}:${entry.id}:round-depth-offset-y`;
                      const roundFloatDurationInputKey = `${item.id}:${entry.id}:round-floating-duration`;
                      const roundFloatDisplayDelayInputKey = `${item.id}:${entry.id}:round-floating-display-delay`;
                      const roundFloatTranslateXInputKey = `${item.id}:${entry.id}:round-floating-translate-x`;
                      const roundFloatTranslateYInputKey = `${item.id}:${entry.id}:round-floating-translate-y`;
                      const roundFloatRotationInputKey = `${item.id}:${entry.id}:round-floating-rotation`;
                      const roundFloatScaleInputKey = `${item.id}:${entry.id}:round-floating-scale`;
                      const roundFloatBlurInputKey = `${item.id}:${entry.id}:round-floating-blur`;
                      const roundFloatOffsetXInputKey = `${item.id}:${entry.id}:round-floating-offset-x`;
                      const roundFloatOffsetYInputKey = `${item.id}:${entry.id}:round-floating-offset-y`;
                      const depthEffect = {
                        ...createDefaultRoundDepthEffect(),
                        ...(entry.depthEffect || {})
                      };
                      const floatingEffect = {
                        ...createDefaultRoundFloatingEffect(),
                        ...(entry.floatingEffect || {})
                      };
                      const depthPreviewState = depthPreviewPlayback[entry.id] || { paused: false, version: 0 };
                      const floatingPreviewState = floatingPreviewPlayback[entry.id] || { paused: false, version: 0 };
                      const isDepthPreviewPaused = depthPreviewState.paused === true;
                      const isFloatingPreviewPaused = floatingPreviewState.paused === true;
                      const isDepthPreviewMobile = depthPreviewMobileMode[entry.id] === true;
                      const isFloatingPreviewMobile = floatingPreviewMobileMode[entry.id] === true;
                      const previewFloatingObjectPositionClass = isFloatingPreviewMobile ? 'object-bottom' : 'object-top';
                      const previewContainedHeaderImageClass = `w-full h-full object-contain ${previewFloatingObjectPositionClass}`;
                      const previewHeaderImageFitClass = entry.headerImageFit === 'cover'
                        ? 'w-full h-full object-cover'
                        : previewContainedHeaderImageClass;
                      const isRoundOptionExpanded = Boolean(expandedRoundOptionCards[entry.id]);
                      const isDepthEffectExpanded = expandedRoundEffects[`${entry.id}:depth`] === true;
                      const isFloatingEffectExpanded = expandedRoundEffects[`${entry.id}:floating`] === true;
                      const floatingPreviewMediaType = floatingEffect.mediaType === 'video' ? 'video' : 'image';
                      const floatingPreviewImageUrl = resolveImageUrl(floatingEffect.image || entry.headerImage || entry.image || '');
                      const floatingPreviewMobileImageUrl = resolveImageUrl(floatingEffect.mobileImage || '');
                      const floatingPreviewVideoUrl = resolveImageUrl(floatingEffect.videoUrl || '');
                      const floatingPreviewMobileVideoUrl = resolveImageUrl(floatingEffect.mobileVideoUrl || '');
                      const floatingPreviewPosterUrl = resolveImageUrl(floatingEffect.posterUrl || floatingEffect.image || entry.headerImage || entry.image || '');
                      const floatingPreviewMobilePosterUrl = resolveImageUrl(floatingEffect.mobilePosterUrl || floatingEffect.mobileImage || '');
                      const hasFloatingPreviewMedia = floatingPreviewMediaType === 'video'
                        ? Boolean(floatingPreviewVideoUrl || floatingPreviewPosterUrl)
                        : Boolean(floatingPreviewImageUrl);
                      const depthFrontMediaType = depthEffect.frontMediaType === 'video' ? 'video' : 'image';
                      const depthBackMediaType = depthEffect.backMediaType === 'video' ? 'video' : 'image';
                      const depthFrontImageUrl = resolveImageUrl(depthEffect.frontImage || entry.image || '');
                      const depthFrontMobileImageUrl = resolveImageUrl(depthEffect.frontMobileImage || '');
                      const depthFrontVideoUrl = resolveImageUrl(depthEffect.frontVideoUrl || '');
                      const depthFrontMobileVideoUrl = resolveImageUrl(depthEffect.frontMobileVideoUrl || '');
                      const depthFrontPosterUrl = resolveImageUrl(depthEffect.frontPosterUrl || depthEffect.frontImage || entry.image || '');
                      const depthFrontMobilePosterUrl = resolveImageUrl(depthEffect.frontMobilePosterUrl || depthEffect.frontMobileImage || '');
                      const depthBackImageUrl = resolveImageUrl(depthEffect.backImage || depthEffect.frontImage || entry.image || '');
                      const depthBackMobileImageUrl = resolveImageUrl(depthEffect.backMobileImage || '');
                      const depthBackVideoUrl = resolveImageUrl(depthEffect.backVideoUrl || '');
                      const depthBackMobileVideoUrl = resolveImageUrl(depthEffect.backMobileVideoUrl || '');
                      const depthBackPosterUrl = resolveImageUrl(depthEffect.backPosterUrl || depthEffect.backImage || depthEffect.frontImage || entry.image || '');
                      const depthBackMobilePosterUrl = resolveImageUrl(depthEffect.backMobilePosterUrl || depthEffect.backMobileImage || '');
                      const hasDepthPreviewMedia = (
                        (depthFrontMediaType === 'video' ? Boolean(depthFrontVideoUrl || depthFrontPosterUrl) : Boolean(depthFrontImageUrl))
                        || (depthBackMediaType === 'video' ? Boolean(depthBackVideoUrl || depthBackPosterUrl) : Boolean(depthBackImageUrl))
                      );
                      return (
                      <div key={entry.id} className="rounded-lg border border-gray-200 bg-white p-3 dark:bg-gray-950 dark:border-gray-800">
                        <button
                          type="button"
                          onClick={() => toggleRoundOptionCard(entry.id)}
                          className={`w-full flex items-center justify-between rounded-lg border px-3 py-2 text-left transition ${
                            isRoundOptionExpanded
                              ? 'border-theme-primary/40 bg-theme-primary/10 hover:bg-theme-primary/15 dark:border-theme-primary/50 dark:bg-theme-primary/20 dark:hover:bg-theme-primary/25'
                              : 'border-indigo-200 bg-indigo-50 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/40'
                          }`}
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-bold text-gray-800 dark:text-gray-100">
                              {String(entry.label || '').trim() || `Opção ${roundIndex + 1}`}
                            </span>
                            <span className="block text-[11px] text-gray-500 dark:text-gray-400">
                              {(entry.productIds || []).length} produtos • Clique para {isRoundOptionExpanded ? 'ocultar' : 'expandir'}
                            </span>
                          </span>
                          <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${isRoundOptionExpanded ? 'rotate-180' : ''}`} />
                        </button>
                        {isRoundOptionExpanded ? (
                        <>
                        <div className="mt-3 grid grid-cols-1 lg:grid-cols-2 gap-3">
                          <div className="lg:col-span-2">
                            <label className="block text-[11px] font-semibold text-gray-500 mb-1 dark:text-gray-400">Sequência de exibição desta opção</label>
                            <select
                              value={roundIndex + 1}
                              onChange={(e) => reorderRoundImageOption(item.id, entry.id, Number(e.target.value))}
                              className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                            >
                              {Array.from({ length: Math.max(1, roundImageLinks.items.length) }).map((_, index) => (
                                <option key={`${item.id}-${entry.id}-position-${index + 1}`} value={index + 1}>
                                  {index + 1}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-gray-500 mb-1 dark:text-gray-400">Título abaixo da imagem</label>
                            <input
                              type="text"
                              value={entry.label || ''}
                              onChange={(e) => updateRoundImageOption(item.id, entry.id, { label: e.target.value })}
                              className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                              placeholder={`Ex.: Opção ${roundIndex + 1}`}
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-gray-500 mb-1 dark:text-gray-400">Texto alternativo</label>
                            <input
                              type="text"
                              value={entry.alt || ''}
                              onChange={(e) => updateRoundImageOption(item.id, entry.id, { alt: e.target.value })}
                              className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                              placeholder={`Imagem ${roundIndex + 1}`}
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-gray-500 mb-1 dark:text-gray-400">Texto alternativo da imagem de cabeçalho</label>
                            <input
                              type="text"
                              value={entry.headerImageAlt || ''}
                              onChange={(e) => updateRoundImageOption(item.id, entry.id, { headerImageAlt: e.target.value })}
                              className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                              placeholder={`Cabeçalho ${roundIndex + 1}`}
                            />
                          </div>
                          <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-3">
                            <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                              <input
                                type="checkbox"
                                checked={entry.headerImageShowAltText === true}
                                onChange={(e) => updateRoundImageOption(item.id, entry.id, { headerImageShowAltText: e.target.checked })}
                                className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                              />
                              Exibir texto alternativo abaixo da imagem de cabeçalho
                            </label>
                            <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                              <input
                                type="checkbox"
                                checked={entry.headerImageFullWidth === true}
                                onChange={(e) => updateRoundImageOption(item.id, entry.id, { headerImageFullWidth: e.target.checked })}
                                className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                              />
                              Imagem de cabeçalho ocupa largura total
                            </label>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-gray-500 mb-1 dark:text-gray-400">Ajuste da imagem de cabeçalho</label>
                            <select
                              value={entry.headerImageFit === 'cover' ? 'cover' : 'contain'}
                              onChange={(e) => updateRoundImageOption(item.id, entry.id, { headerImageFit: e.target.value === 'cover' ? 'cover' : 'contain' })}
                              className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                            >
                              <option value="contain">Mostrar imagem inteira (contain)</option>
                              <option value="cover">Preencher área (cover)</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-gray-500 mb-1 dark:text-gray-400">Altura da imagem de cabeçalho (px)</label>
                            <input
                              type="number"
                              min={ROUND_HEADER_HEIGHT_MIN}
                              max={ROUND_HEADER_HEIGHT_MAX}
                              value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundHeaderImageHeightInputKey)
                                ? numericInputDrafts[roundHeaderImageHeightInputKey]
                                : (Number.isFinite(Number(entry.headerImageHeightPx)) ? Number(entry.headerImageHeightPx) : ROUND_HEADER_HEIGHT_FALLBACK)}
                              onChange={(e) => setNumericDraft(roundHeaderImageHeightInputKey, e.target.value)}
                              onBlur={(e) => commitNumericDraft({
                                key: roundHeaderImageHeightInputKey,
                                rawValue: e.target.value,
                                min: ROUND_HEADER_HEIGHT_MIN,
                                max: ROUND_HEADER_HEIGHT_MAX,
                                fallback: ROUND_HEADER_HEIGHT_FALLBACK,
                                onCommit: (value) => updateRoundImageOption(item.id, entry.id, { headerImageHeightPx: value })
                              })}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') e.currentTarget.blur();
                              }}
                              className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                            />
                          </div>
                          {roundImageLinks.displayShape === 'rectangle' ? (
                            <div className="lg:col-span-2">
                              <label className="block text-[11px] font-semibold text-gray-500 mb-1 dark:text-gray-400">Link do YouTube (opcional)</label>
                              <input
                                type="text"
                                value={entry.youtubeUrl || ''}
                                onChange={(e) => updateRoundImageOption(item.id, entry.id, { youtubeUrl: e.target.value })}
                                className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                placeholder="Ex.: https://www.youtube.com/watch?v=..."
                              />
                              {entry.youtubeUrl ? (() => {
                                const youtubeId = (entry.youtubeUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))((\w|-){11})/) || [])[1];
                                if (!youtubeId) return null;
                                return (
                                  <div className="mt-2 p-2 rounded-lg border bg-gray-50 dark:bg-gray-900 dark:border-gray-800 overflow-hidden max-w-sm">
                                    <iframe
                                      className="w-full aspect-video rounded border border-gray-200"
                                      src={`https://www.youtube.com/embed/${youtubeId}`}
                                      title="YouTube preview"
                                      frameBorder="0"
                                      allowFullScreen
                                    ></iframe>
                                  </div>
                                );
                              })() : null}
                            </div>
                          ) : null}
                          <div className="lg:col-span-2 flex flex-wrap items-end justify-between gap-2">
                            <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/5 to-white text-theme-primary-dark dark:from-theme-primary-dark/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark/30 ${uploadingId === `round:${item.id}:${entry.id}` ? 'opacity-60 pointer-events-none' : 'hover:from-theme-primary/10 hover:to-white hover:border-theme-primary/30'}`}>
                              <Upload className="w-3.5 h-3.5" />
                              {uploadingId === `round:${item.id}:${entry.id}` ? 'Enviando...' : 'Selecionar imagem'}
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  uploadRoundImageOption(item.id, entry.id, file);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                            <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/5 to-white text-theme-primary-dark dark:from-theme-primary-dark/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark/30 ${uploadingId === `round-header:${item.id}:${entry.id}` ? 'opacity-60 pointer-events-none' : 'hover:from-theme-primary/10 hover:to-white hover:border-theme-primary/30'}`}>
                              <Upload className="w-3.5 h-3.5" />
                              {uploadingId === `round-header:${item.id}:${entry.id}` ? 'Enviando...' : 'Selecionar imagem de cabeçalho'}
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  uploadRoundHeaderImageOption(item.id, entry.id, file);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                            {roundImageLinks.displayShape === 'rectangle' ? (
                              <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/5 to-white text-theme-primary-dark dark:from-theme-primary-dark/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark/30 ${uploadingId === `round-video:${item.id}:${entry.id}` ? 'opacity-60 pointer-events-none' : 'hover:from-theme-primary/10 hover:to-white hover:border-theme-primary/30'}`}>
                                <Upload className="w-3.5 h-3.5" />
                                {uploadingId === `round-video:${item.id}:${entry.id}` ? 'Enviando...' : 'Selecionar vídeo'}
                                <input
                                  type="file"
                                  accept="video/mp4,video/webm,video/ogg"
                                  className="hidden"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    uploadRoundVideoOption(item.id, entry.id, file);
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                            ) : null}
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => removeRoundImageOption(item.id, entry.id)}
                              className="text-red-500 hover:bg-red-50 hover:text-red-600 ml-auto"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            {entry.image ? (
                              <div className="p-2 rounded-lg border bg-gray-50 dark:bg-gray-900 dark:border-gray-800">
                                <p className="text-center text-[10px] text-gray-500 mb-1">Prévia Imagem</p>
                                <img
                                  src={resolveImageUrl(entry.image)}
                                  alt={entry.alt || entry.label || `Opção ${roundIndex + 1}`}
                                  className="mx-auto h-24 w-24 rounded-full object-cover border border-gray-200"
                                />
                              </div>
                            ) : null}
                            {entry.headerImage ? (
                              <div className="p-2 rounded-lg border bg-gray-50 dark:bg-gray-900 dark:border-gray-800">
                                <p className="text-center text-[10px] text-gray-500 mb-1">Prévia Cabeçalho</p>
                                <img
                                  src={resolveImageUrl(entry.headerImage)}
                                  alt={entry.headerImageAlt || entry.alt || entry.label || `Cabeçalho ${roundIndex + 1}`}
                                  className="mx-auto w-full rounded-lg border border-gray-200 object-contain"
                                  style={{ maxHeight: `${clampInt(entry.headerImageHeightPx, ROUND_HEADER_HEIGHT_MIN, ROUND_HEADER_HEIGHT_MAX, ROUND_HEADER_HEIGHT_FALLBACK)}px` }}
                                />
                                {entry.headerImageShowAltText && (entry.headerImageAlt || entry.alt) ? (
                                  <p className="mt-1 text-center text-[11px] text-gray-500 dark:text-gray-400">
                                    {entry.headerImageAlt || entry.alt}
                                  </p>
                                ) : null}
                              </div>
                            ) : null}
                            {roundImageLinks.displayShape === 'rectangle' && entry.video ? (
                              <div className="p-2 rounded-lg border bg-gray-50 dark:bg-gray-900 dark:border-gray-800">
                                <p className="text-center text-[10px] text-gray-500 mb-1">Prévia Vídeo Local</p>
                                <video
                                  src={resolveImageUrl(entry.video)}
                                  className="mx-auto h-24 w-24 rounded-lg object-cover border border-gray-200"
                                  muted
                                  playsInline
                                  preload="metadata"
                                />
                                <div className="mt-2 flex justify-center">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => removeRoundVideoOption(item.id, entry.id)}
                                    className="text-red-500 hover:bg-red-50 hover:text-red-600"
                                  >
                                    Remover vídeo
                                  </Button>
                                </div>
                              </div>
                            ) : null}
                          </div>
                          <div className="lg:col-span-2 rounded-xl border border-gray-200 bg-theme-primary/[0.04] p-3 dark:border-gray-800 dark:bg-theme-primary/10">
                            <button
                              type="button"
                              onClick={() => toggleRoundEffectPanel(entry.id, 'depth')}
                              className={`w-full flex items-center justify-between rounded-lg border px-3 py-2 text-left transition ${
                                isDepthEffectExpanded
                                  ? 'border-theme-primary/40 bg-theme-primary/10 hover:bg-theme-primary/15 dark:border-theme-primary/50 dark:bg-theme-primary/20 dark:hover:bg-theme-primary/25'
                                  : 'border-indigo-200 bg-indigo-50 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/40'
                              }`}
                            >
                              <span className="min-w-0">
                                <span className="block truncate text-sm font-bold text-gray-800 dark:text-gray-100">
                                  Efeito de profundidade com duas imagens
                                </span>
                                <span className="block text-[11px] text-gray-500 dark:text-gray-400">
                                  {depthEffect.enabled === true ? 'Ativo' : 'Inativo'} • Clique para {isDepthEffectExpanded ? 'ocultar' : 'expandir'}
                                </span>
                              </span>
                              <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${isDepthEffectExpanded ? 'rotate-180' : ''}`} />
                            </button>
                            {isDepthEffectExpanded ? (
                            <div className="mt-3 flex flex-col gap-3">
                              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                                  Usa duas camadas sobrepostas: a frente entra da esquerda e a de trás entra da direita com blur e atraso.
                                </p>
                                <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                                  <input
                                    type="checkbox"
                                    checked={depthEffect.enabled === true}
                                    onChange={(e) => updateRoundImageOption(item.id, entry.id, {
                                      depthEffect: {
                                        ...depthEffect,
                                        enabled: e.target.checked
                                      },
                                      floatingEffect: e.target.checked
                                        ? { ...floatingEffect, enabled: false }
                                        : floatingEffect
                                    })}
                                    className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                                  />
                                  Ativar efeito
                                </label>
                              </div>
                              <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_272px] gap-3 items-start">
                                <div className="space-y-3 min-w-0">
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    <div className="rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-950/60">
                                      <div className="flex items-center justify-between gap-2">
                                        <p className="text-[11px] font-semibold text-gray-600 dark:text-gray-300">Camada da frente</p>
                                        {(depthEffect.frontImage || depthEffect.frontMobileImage || depthEffect.frontVideoUrl || depthEffect.frontMobileVideoUrl || depthEffect.frontPosterUrl || depthEffect.frontMobilePosterUrl) ? (
                                          <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={async () => {
                                              await removeRoundDepthEffectAsset(item.id, entry.id, 'front', 'image');
                                              await removeRoundDepthEffectAsset(item.id, entry.id, 'front', 'mobileImage');
                                              await removeRoundDepthEffectAsset(item.id, entry.id, 'front', 'videoUrl');
                                              await removeRoundDepthEffectAsset(item.id, entry.id, 'front', 'mobileVideoUrl');
                                              await removeRoundDepthEffectAsset(item.id, entry.id, 'front', 'posterUrl');
                                              await removeRoundDepthEffectAsset(item.id, entry.id, 'front', 'mobilePosterUrl');
                                            }}
                                            className="h-7 px-2 text-red-500 hover:bg-red-50 hover:text-red-600"
                                          >
                                            Remover
                                          </Button>
                                        ) : null}
                                      </div>
                                      <div className="mt-2 space-y-3">
                                        <div className="flex gap-4">
                                          <label className="flex items-center gap-2 cursor-pointer">
                                            <input type="radio" name={`depth-front-media-type-${entry.id}`} value="image" checked={depthFrontMediaType === 'image'} onChange={() => updateRoundDepthEffect(item.id, entry.id, { frontMediaType: 'image' })} className="text-theme-primary focus:ring-theme-primary" />
                                            <span className="text-xs text-gray-700 dark:text-gray-300 flex items-center gap-1"><ImageIcon className="w-3.5 h-3.5" /> Imagem</span>
                                          </label>
                                          <label className="flex items-center gap-2 cursor-pointer">
                                            <input type="radio" name={`depth-front-media-type-${entry.id}`} value="video" checked={depthFrontMediaType === 'video'} onChange={() => updateRoundDepthEffect(item.id, entry.id, { frontMediaType: 'video' })} className="text-theme-primary focus:ring-theme-primary" />
                                            <span className="text-xs text-gray-700 dark:text-gray-300 flex items-center gap-1"><Video className="w-3.5 h-3.5" /> Vídeo</span>
                                          </label>
                                        </div>
                                        {depthFrontMediaType === 'video' ? (
                                          <>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                              <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border ${uploadingId === `round-depth-front-videoUrl:${item.id}:${entry.id}` ? 'opacity-60 pointer-events-none' : 'hover:border-theme-primary/30'}`}>
                                                <Upload className="w-3.5 h-3.5" />
                                                {uploadingId === `round-depth-front-videoUrl:${item.id}:${entry.id}` ? 'Enviando...' : 'Vídeo desktop'}
                                                <input type="file" accept="video/mp4,video/webm,video/ogg" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; uploadRoundDepthEffectAsset(item.id, entry.id, 'front', 'videoUrl', 'video', file); e.target.value = ''; }} />
                                              </label>
                                              <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border ${uploadingId === `round-depth-front-mobileVideoUrl:${item.id}:${entry.id}` ? 'opacity-60 pointer-events-none' : 'hover:border-theme-primary/30'}`}>
                                                <Upload className="w-3.5 h-3.5" />
                                                {uploadingId === `round-depth-front-mobileVideoUrl:${item.id}:${entry.id}` ? 'Enviando...' : 'Vídeo mobile'}
                                                <input type="file" accept="video/mp4,video/webm,video/ogg" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; uploadRoundDepthEffectAsset(item.id, entry.id, 'front', 'mobileVideoUrl', 'video', file); e.target.value = ''; }} />
                                              </label>
                                              <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border ${uploadingId === `round-depth-front-posterUrl:${item.id}:${entry.id}` ? 'opacity-60 pointer-events-none' : 'hover:border-theme-primary/30'}`}>
                                                <Upload className="w-3.5 h-3.5" />
                                                {uploadingId === `round-depth-front-posterUrl:${item.id}:${entry.id}` ? 'Enviando...' : 'Poster desktop'}
                                                <input type="file" accept="image/*" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; uploadRoundDepthEffectAsset(item.id, entry.id, 'front', 'posterUrl', 'image', file); e.target.value = ''; }} />
                                              </label>
                                              <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border ${uploadingId === `round-depth-front-mobilePosterUrl:${item.id}:${entry.id}` ? 'opacity-60 pointer-events-none' : 'hover:border-theme-primary/30'}`}>
                                                <Upload className="w-3.5 h-3.5" />
                                                {uploadingId === `round-depth-front-mobilePosterUrl:${item.id}:${entry.id}` ? 'Enviando...' : 'Poster mobile'}
                                                <input type="file" accept="image/*" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; uploadRoundDepthEffectAsset(item.id, entry.id, 'front', 'mobilePosterUrl', 'image', file); e.target.value = ''; }} />
                                              </label>
                                            </div>
                                            {depthFrontVideoUrl || depthFrontPosterUrl ? (
                                              <div className="mt-3 rounded-lg border border-gray-200 bg-white p-2 dark:border-gray-800 dark:bg-gray-900">
                                                <video src={depthFrontVideoUrl || undefined} poster={depthFrontPosterUrl || undefined} className="mx-auto h-28 w-full rounded-lg object-contain" muted playsInline loop preload="metadata" />
                                              </div>
                                            ) : (
                                              <p className="mt-2 text-[11px] text-gray-500 dark:text-gray-400">Envie o vídeo da frente e, se quiser, um poster desktop/mobile.</p>
                                            )}
                                          </>
                                        ) : (
                                          <>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                              <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border ${uploadingId === `round-depth-front-image:${item.id}:${entry.id}` ? 'opacity-60 pointer-events-none' : 'hover:border-theme-primary/30'}`}>
                                                <Upload className="w-3.5 h-3.5" />
                                                {uploadingId === `round-depth-front-image:${item.id}:${entry.id}` ? 'Enviando...' : 'Imagem desktop'}
                                                <input type="file" accept="image/*" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; uploadRoundDepthEffectAsset(item.id, entry.id, 'front', 'image', 'image', file); e.target.value = ''; }} />
                                              </label>
                                              <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border ${uploadingId === `round-depth-front-mobileImage:${item.id}:${entry.id}` ? 'opacity-60 pointer-events-none' : 'hover:border-theme-primary/30'}`}>
                                                <Upload className="w-3.5 h-3.5" />
                                                {uploadingId === `round-depth-front-mobileImage:${item.id}:${entry.id}` ? 'Enviando...' : 'Imagem mobile'}
                                                <input type="file" accept="image/*" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; uploadRoundDepthEffectAsset(item.id, entry.id, 'front', 'mobileImage', 'image', file); e.target.value = ''; }} />
                                              </label>
                                            </div>
                                            {depthFrontImageUrl ? (
                                              <div className="mt-3 rounded-lg border border-gray-200 bg-white p-2 dark:border-gray-800 dark:bg-gray-900">
                                                <img src={depthFrontImageUrl} alt={entry.alt || entry.label || `Frente ${roundIndex + 1}`} className="mx-auto h-28 w-full rounded-lg object-contain" />
                                              </div>
                                            ) : (
                                              <p className="mt-2 text-[11px] text-gray-500 dark:text-gray-400">Se deixar vazio, a imagem principal da opção pode ser usada como frente.</p>
                                            )}
                                          </>
                                        )}
                                        {(depthFrontMobileImageUrl || depthFrontMobilePosterUrl || depthFrontMobileVideoUrl) ? (
                                          <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50 p-2 dark:border-gray-800 dark:bg-gray-900/50">
                                            <p className="mb-1 text-[10px] text-gray-500">Prévia mobile</p>
                                            {depthFrontMediaType === 'video' ? (
                                              <video src={depthFrontMobileVideoUrl || depthFrontVideoUrl || undefined} poster={depthFrontMobilePosterUrl || depthFrontPosterUrl || undefined} className="mx-auto h-20 w-full rounded-lg object-contain" muted playsInline loop preload="metadata" />
                                            ) : (
                                              <img src={depthFrontMobileImageUrl} alt={`Frente mobile ${roundIndex + 1}`} className="mx-auto h-20 w-full rounded-lg object-contain" />
                                            )}
                                          </div>
                                        ) : null}
                                      </div>
                                    </div>
                                    <div className="rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-950/60">
                                      <div className="flex items-center justify-between gap-2">
                                        <p className="text-[11px] font-semibold text-gray-600 dark:text-gray-300">Camada de trás</p>
                                        {(depthEffect.backImage || depthEffect.backMobileImage || depthEffect.backVideoUrl || depthEffect.backMobileVideoUrl || depthEffect.backPosterUrl || depthEffect.backMobilePosterUrl) ? (
                                          <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={async () => {
                                              await removeRoundDepthEffectAsset(item.id, entry.id, 'back', 'image');
                                              await removeRoundDepthEffectAsset(item.id, entry.id, 'back', 'mobileImage');
                                              await removeRoundDepthEffectAsset(item.id, entry.id, 'back', 'videoUrl');
                                              await removeRoundDepthEffectAsset(item.id, entry.id, 'back', 'mobileVideoUrl');
                                              await removeRoundDepthEffectAsset(item.id, entry.id, 'back', 'posterUrl');
                                              await removeRoundDepthEffectAsset(item.id, entry.id, 'back', 'mobilePosterUrl');
                                            }}
                                            className="h-7 px-2 text-red-500 hover:bg-red-50 hover:text-red-600"
                                          >
                                            Remover
                                          </Button>
                                        ) : null}
                                      </div>
                                      <div className="mt-2 space-y-3">
                                        <div className="flex gap-4">
                                          <label className="flex items-center gap-2 cursor-pointer">
                                            <input type="radio" name={`depth-back-media-type-${entry.id}`} value="image" checked={depthBackMediaType === 'image'} onChange={() => updateRoundDepthEffect(item.id, entry.id, { backMediaType: 'image' })} className="text-theme-primary focus:ring-theme-primary" />
                                            <span className="text-xs text-gray-700 dark:text-gray-300 flex items-center gap-1"><ImageIcon className="w-3.5 h-3.5" /> Imagem</span>
                                          </label>
                                          <label className="flex items-center gap-2 cursor-pointer">
                                            <input type="radio" name={`depth-back-media-type-${entry.id}`} value="video" checked={depthBackMediaType === 'video'} onChange={() => updateRoundDepthEffect(item.id, entry.id, { backMediaType: 'video' })} className="text-theme-primary focus:ring-theme-primary" />
                                            <span className="text-xs text-gray-700 dark:text-gray-300 flex items-center gap-1"><Video className="w-3.5 h-3.5" /> Vídeo</span>
                                          </label>
                                        </div>
                                        {depthBackMediaType === 'video' ? (
                                          <>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                              <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border ${uploadingId === `round-depth-back-videoUrl:${item.id}:${entry.id}` ? 'opacity-60 pointer-events-none' : 'hover:border-theme-primary/30'}`}>
                                                <Upload className="w-3.5 h-3.5" />
                                                {uploadingId === `round-depth-back-videoUrl:${item.id}:${entry.id}` ? 'Enviando...' : 'Vídeo desktop'}
                                                <input type="file" accept="video/mp4,video/webm,video/ogg" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; uploadRoundDepthEffectAsset(item.id, entry.id, 'back', 'videoUrl', 'video', file); e.target.value = ''; }} />
                                              </label>
                                              <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border ${uploadingId === `round-depth-back-mobileVideoUrl:${item.id}:${entry.id}` ? 'opacity-60 pointer-events-none' : 'hover:border-theme-primary/30'}`}>
                                                <Upload className="w-3.5 h-3.5" />
                                                {uploadingId === `round-depth-back-mobileVideoUrl:${item.id}:${entry.id}` ? 'Enviando...' : 'Vídeo mobile'}
                                                <input type="file" accept="video/mp4,video/webm,video/ogg" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; uploadRoundDepthEffectAsset(item.id, entry.id, 'back', 'mobileVideoUrl', 'video', file); e.target.value = ''; }} />
                                              </label>
                                              <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border ${uploadingId === `round-depth-back-posterUrl:${item.id}:${entry.id}` ? 'opacity-60 pointer-events-none' : 'hover:border-theme-primary/30'}`}>
                                                <Upload className="w-3.5 h-3.5" />
                                                {uploadingId === `round-depth-back-posterUrl:${item.id}:${entry.id}` ? 'Enviando...' : 'Poster desktop'}
                                                <input type="file" accept="image/*" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; uploadRoundDepthEffectAsset(item.id, entry.id, 'back', 'posterUrl', 'image', file); e.target.value = ''; }} />
                                              </label>
                                              <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border ${uploadingId === `round-depth-back-mobilePosterUrl:${item.id}:${entry.id}` ? 'opacity-60 pointer-events-none' : 'hover:border-theme-primary/30'}`}>
                                                <Upload className="w-3.5 h-3.5" />
                                                {uploadingId === `round-depth-back-mobilePosterUrl:${item.id}:${entry.id}` ? 'Enviando...' : 'Poster mobile'}
                                                <input type="file" accept="image/*" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; uploadRoundDepthEffectAsset(item.id, entry.id, 'back', 'mobilePosterUrl', 'image', file); e.target.value = ''; }} />
                                              </label>
                                            </div>
                                            {depthBackVideoUrl || depthBackPosterUrl ? (
                                              <div className="mt-3 rounded-lg border border-gray-200 bg-white p-2 dark:border-gray-800 dark:bg-gray-900">
                                                <video src={depthBackVideoUrl || undefined} poster={depthBackPosterUrl || undefined} className="mx-auto h-28 w-full rounded-lg object-contain" muted playsInline loop preload="metadata" />
                                              </div>
                                            ) : (
                                              <p className="mt-2 text-[11px] text-gray-500 dark:text-gray-400">Envie o vídeo da camada de trás e, se quiser, um poster desktop/mobile.</p>
                                            )}
                                          </>
                                        ) : (
                                          <>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                              <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border ${uploadingId === `round-depth-back-image:${item.id}:${entry.id}` ? 'opacity-60 pointer-events-none' : 'hover:border-theme-primary/30'}`}>
                                                <Upload className="w-3.5 h-3.5" />
                                                {uploadingId === `round-depth-back-image:${item.id}:${entry.id}` ? 'Enviando...' : 'Imagem desktop'}
                                                <input type="file" accept="image/*" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; uploadRoundDepthEffectAsset(item.id, entry.id, 'back', 'image', 'image', file); e.target.value = ''; }} />
                                              </label>
                                              <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border ${uploadingId === `round-depth-back-mobileImage:${item.id}:${entry.id}` ? 'opacity-60 pointer-events-none' : 'hover:border-theme-primary/30'}`}>
                                                <Upload className="w-3.5 h-3.5" />
                                                {uploadingId === `round-depth-back-mobileImage:${item.id}:${entry.id}` ? 'Enviando...' : 'Imagem mobile'}
                                                <input type="file" accept="image/*" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; uploadRoundDepthEffectAsset(item.id, entry.id, 'back', 'mobileImage', 'image', file); e.target.value = ''; }} />
                                              </label>
                                            </div>
                                            {depthBackImageUrl ? (
                                              <div className="mt-3 rounded-lg border border-gray-200 bg-white p-2 dark:border-gray-800 dark:bg-gray-900">
                                                <img src={depthBackImageUrl} alt={entry.alt || entry.label || `Fundo ${roundIndex + 1}`} className="mx-auto h-28 w-full rounded-lg object-contain" />
                                              </div>
                                            ) : (
                                              <p className="mt-2 text-[11px] text-gray-500 dark:text-gray-400">Se deixar vazio, a imagem da frente será reutilizada na camada traseira.</p>
                                            )}
                                          </>
                                        )}
                                        {(depthBackMobileImageUrl || depthBackMobilePosterUrl || depthBackMobileVideoUrl) ? (
                                          <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50 p-2 dark:border-gray-800 dark:bg-gray-900/50">
                                            <p className="mb-1 text-[10px] text-gray-500">Prévia mobile</p>
                                            {depthBackMediaType === 'video' ? (
                                              <video src={depthBackMobileVideoUrl || depthBackVideoUrl || undefined} poster={depthBackMobilePosterUrl || depthBackPosterUrl || undefined} className="mx-auto h-20 w-full rounded-lg object-contain" muted playsInline loop preload="metadata" />
                                            ) : (
                                              <img src={depthBackMobileImageUrl} alt={`Fundo mobile ${roundIndex + 1}`} className="mx-auto h-20 w-full rounded-lg object-contain" />
                                            )}
                                          </div>
                                        ) : null}
                                      </div>
                                    </div>
                                  </div>
                                  {depthEffect.enabled && hasDepthPreviewMedia ? (
                                    <div className="rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-950/60">
                                      <div className="flex items-center justify-between gap-2">
                                        <p className="text-[11px] font-semibold text-gray-600 dark:text-gray-300">Previa do efeito</p>
                                        <div className="flex items-center gap-1.5">
                                          <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => toggleDepthPreviewMobileMode(entry.id)}
                                            className={`h-8 gap-1.5 px-2 text-[11px] ${
                                              isDepthPreviewMobile
                                                ? 'border-theme-primary/40 bg-theme-primary/10 text-theme-primary hover:bg-theme-primary/15'
                                                : 'border-gray-200 text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800'
                                            }`}
                                          >
                                            {isDepthPreviewMobile ? <Smartphone className="h-3.5 w-3.5" /> : <Monitor className="h-3.5 w-3.5" />}
                                            {isDepthPreviewMobile ? 'Mobile' : 'Desktop'}
                                          </Button>
                                          <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => toggleDepthPreviewPlayback(entry.id)}
                                            className="h-8 gap-1.5 px-2 text-[11px] border-theme-primary/30 text-theme-primary hover:bg-theme-primary/5"
                                          >
                                            {isDepthPreviewPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                                            {isDepthPreviewPaused ? 'Play' : 'Pause'}
                                          </Button>
                                        </div>
                                      </div>
                                      <div
                                        className="mt-3 overflow-hidden rounded-xl border border-gray-200 bg-[radial-gradient(circle_at_center,_rgba(255,255,255,0.98)_0%,_rgba(247,244,255,0.92)_55%,_rgba(241,235,255,0.88)_100%)] p-0 dark:border-gray-800 dark:bg-[radial-gradient(circle_at_center,_rgba(17,24,39,0.96)_0%,_rgba(31,41,55,0.94)_55%,_rgba(15,23,42,0.96)_100%)]"
                                        style={{ height: `${clampInt(entry.headerImageHeightPx, ROUND_HEADER_HEIGHT_MIN, ROUND_HEADER_HEIGHT_MAX, ROUND_HEADER_HEIGHT_FALLBACK)}px` }}
                                      >
                                        <ShowcaseDepthImageEffect
                                          key={`depth-preview-${entry.id}-${depthPreviewState.version}`}
                                          frontMediaType={depthFrontMediaType}
                                          frontImage={depthFrontImageUrl}
                                          frontMobileImage={depthFrontMobileImageUrl}
                                          frontVideoUrl={depthFrontVideoUrl}
                                          frontMobileVideoUrl={depthFrontMobileVideoUrl}
                                          frontPosterUrl={depthFrontPosterUrl}
                                          frontMobilePosterUrl={depthFrontMobilePosterUrl}
                                          backMediaType={depthBackMediaType}
                                          backImage={depthBackImageUrl}
                                          backMobileImage={depthBackMobileImageUrl}
                                          backVideoUrl={depthBackVideoUrl}
                                          backMobileVideoUrl={depthBackMobileVideoUrl}
                                          backPosterUrl={depthBackPosterUrl}
                                          backMobilePosterUrl={depthBackMobilePosterUrl}
                                          fallbackImage={entry.image ? resolveImageUrl(entry.image) : ''}
                                          alt={entry.alt || entry.label || `Opcao ${roundIndex + 1}`}
                                          lockScaleEnabled={depthEffect.lockScaleEnabled !== false}
                                          alignX={depthEffect.alignX}
                                          alignY={depthEffect.alignY}
                                          offsetXPx={depthEffect.offsetXPx}
                                          offsetYPx={depthEffect.offsetYPx}
                                          imageClassName={depthEffect.fillScreenWidth === true
                                            ? previewContainedHeaderImageClass
                                            : previewHeaderImageFitClass}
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
                                          backOpacity={(Number(depthEffect.backOpacityPercent) || ROUND_DEPTH_BACK_OPACITY_FALLBACK) / 100}
                                          useMobileMedia={isDepthPreviewMobile}
                                          paused={isDepthPreviewPaused}
                                          onAnimationComplete={() => handleDepthPreviewAnimationComplete(entry.id)}
                                        />
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="rounded-lg border border-dashed border-gray-200 bg-white/70 p-3 text-[11px] text-gray-500 dark:border-gray-800 dark:bg-gray-950/40 dark:text-gray-400">
                                      Ative o efeito e envie pelo menos a imagem da frente ou da tras para visualizar a animacao neste bloco.
                                    </div>
                                  )}
                                </div>
                                <div className="rounded-lg border border-gray-200 bg-white/95 p-2.5 dark:border-gray-800 dark:bg-gray-950/85 xl:sticky xl:top-4">
                                  <div className="flex items-center justify-between gap-1.5 pb-1.5 border-b border-gray-200 dark:border-gray-800">
                                    <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-gray-600 dark:text-gray-300">Tabela de ajustes</p>
                                    <span className="text-[9px] text-gray-400 dark:text-gray-500">Lateral</span>
                                  </div>
                                  <div className="mt-2 divide-y divide-gray-200 dark:divide-gray-800">
                                    <div className="py-2">
                                      <label className="inline-flex items-start gap-2 text-[10px] leading-tight font-semibold text-gray-700 dark:text-gray-300">
                                        <input
                                          type="checkbox"
                                          checked={floatingEffect.complexMovementEnabled === true}
                                          onChange={(e) => updateRoundImageOption(item.id, entry.id, { floatingEffect: { ...floatingEffect, complexMovementEnabled: e.target.checked } })}
                                          className="mt-0.5 h-3.5 w-3.5 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                                        />
                                        <span>Movimento em varias direcoes</span>
                                      </label>
                                      <p className="mt-1 pl-5 text-[9px] leading-tight text-gray-500 dark:text-gray-400">
                                        O frasco não oscila apenas numa linha reta, ele navega pelo espaco desenhando um caminho complexo.
                                      </p>
                                    </div>
                                    <div className="py-2">
                                      <label className="inline-flex items-start gap-2 text-[10px] leading-tight font-semibold text-gray-700 dark:text-gray-300">
                                        <input
                                          type="checkbox"
                                          checked={depthEffect.fillScreenWidth === true}
                                          onChange={(e) => updateRoundImageOption(item.id, entry.id, {
                                            depthEffect: {
                                              ...depthEffect,
                                              fillScreenWidth: e.target.checked
                                            }
                                          })}
                                          className="mt-0.5 h-3.5 w-3.5 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                                        />
                                        <span>Preencher largura total da tela</span>
                                      </label>
                                      <p className="mt-1 pl-5 text-[9px] leading-tight text-gray-500 dark:text-gray-400">
                                        Usa largura total na pagina da vitrine e faz a imagem ocupar todo o campo da previa.
                                      </p>
                                    </div>
                                    <div className="py-2">
                                      <label className="inline-flex items-start gap-2 text-[10px] leading-tight font-semibold text-gray-700 dark:text-gray-300">
                                        <input
                                          type="checkbox"
                                          checked={depthEffect.lockScaleEnabled !== false}
                                          onChange={(e) => updateRoundImageOption(item.id, entry.id, { depthEffect: { ...depthEffect, lockScaleEnabled: e.target.checked } })}
                                          className="mt-0.5 h-3.5 w-3.5 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                                        />
                                        <span>Travar tamanho definido</span>
                                      </label>
                                      <p className="mt-1 pl-5 text-[9px] leading-tight text-gray-500 dark:text-gray-400">
                                        Mantem o tamanho configurado fixo durante a animacao, sem oscilar junto com a entrada.
                                      </p>
                                    </div>
                                    <div className="grid grid-cols-[minmax(0,1fr)_78px] items-center gap-2 py-1.5">
                                      <label className="text-[10px] leading-tight font-semibold text-gray-600 dark:text-gray-300">Posicao horizontal</label>
                                      <select
                                        value={depthEffect.alignX}
                                        onChange={(e) => updateRoundImageOption(item.id, entry.id, { depthEffect: { ...depthEffect, alignX: e.target.value } })}
                                        className="w-full px-1.5 py-1.5 border rounded-lg text-[11px] bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                      >
                                        <option value="left">Esq.</option>
                                        <option value="center">Centro</option>
                                        <option value="right">Dir.</option>
                                      </select>
                                    </div>
                                    <div className="grid grid-cols-[minmax(0,1fr)_78px] items-center gap-2 py-1.5">
                                      <label className="text-[10px] leading-tight font-semibold text-gray-600 dark:text-gray-300">Posicao vertical</label>
                                      <select
                                        value={depthEffect.alignY}
                                        onChange={(e) => updateRoundImageOption(item.id, entry.id, { depthEffect: { ...depthEffect, alignY: e.target.value } })}
                                        className="w-full px-1.5 py-1.5 border rounded-lg text-[11px] bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                      >
                                        <option value="top">Topo</option>
                                        <option value="center">Centro</option>
                                        <option value="bottom">Base</option>
                                      </select>
                                    </div>
                                    <div className="grid grid-cols-[minmax(0,1fr)_78px] items-center gap-2 py-1.5">
                                      <label className="text-[10px] leading-tight font-semibold text-gray-600 dark:text-gray-300">Ajuste fino X</label>
                                      <input
                                        type="number"
                                        min={ROUND_EFFECT_OFFSET_MIN}
                                        max={ROUND_EFFECT_OFFSET_MAX}
                                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundDepthOffsetXInputKey) ? numericInputDrafts[roundDepthOffsetXInputKey] : depthEffect.offsetXPx}
                                        onChange={(e) => setNumericDraft(roundDepthOffsetXInputKey, e.target.value)}
                                        onBlur={(e) => commitNumericDraft({
                                          key: roundDepthOffsetXInputKey,
                                          rawValue: e.target.value,
                                          min: ROUND_EFFECT_OFFSET_MIN,
                                          max: ROUND_EFFECT_OFFSET_MAX,
                                          fallback: ROUND_EFFECT_OFFSET_FALLBACK,
                                          onCommit: (value) => updateRoundImageOption(item.id, entry.id, { depthEffect: { ...depthEffect, offsetXPx: value } })
                                        })}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') e.currentTarget.blur();
                                        }}
                                        className="w-full px-1.5 py-1.5 border rounded-lg text-[11px] bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                      />
                                    </div>
                                    <div className="grid grid-cols-[minmax(0,1fr)_78px] items-center gap-2 py-1.5">
                                      <label className="text-[10px] leading-tight font-semibold text-gray-600 dark:text-gray-300">Ajuste fino Y</label>
                                      <input
                                        type="number"
                                        min={ROUND_EFFECT_OFFSET_MIN}
                                        max={ROUND_EFFECT_OFFSET_MAX}
                                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundDepthOffsetYInputKey) ? numericInputDrafts[roundDepthOffsetYInputKey] : depthEffect.offsetYPx}
                                        onChange={(e) => setNumericDraft(roundDepthOffsetYInputKey, e.target.value)}
                                        onBlur={(e) => commitNumericDraft({
                                          key: roundDepthOffsetYInputKey,
                                          rawValue: e.target.value,
                                          min: ROUND_EFFECT_OFFSET_MIN,
                                          max: ROUND_EFFECT_OFFSET_MAX,
                                          fallback: ROUND_EFFECT_OFFSET_FALLBACK,
                                          onCommit: (value) => updateRoundImageOption(item.id, entry.id, { depthEffect: { ...depthEffect, offsetYPx: value } })
                                        })}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') e.currentTarget.blur();
                                        }}
                                        className="w-full px-1.5 py-1.5 border rounded-lg text-[11px] bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                      />
                                    </div>
                                    <div className="grid grid-cols-[minmax(0,1fr)_78px] items-center gap-2 py-1.5">
                                      <label className="text-[10px] leading-tight font-semibold text-gray-600 dark:text-gray-300">Altura do campo (px)</label>
                                      <input
                                        type="number"
                                        min={ROUND_HEADER_HEIGHT_MIN}
                                        max={ROUND_HEADER_HEIGHT_MAX}
                                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundHeaderImageHeightInputKey)
                                          ? numericInputDrafts[roundHeaderImageHeightInputKey]
                                          : (Number.isFinite(Number(entry.headerImageHeightPx)) ? Number(entry.headerImageHeightPx) : ROUND_HEADER_HEIGHT_FALLBACK)}
                                        onChange={(e) => setNumericDraft(roundHeaderImageHeightInputKey, e.target.value)}
                                        onBlur={(e) => commitNumericDraft({
                                          key: roundHeaderImageHeightInputKey,
                                          rawValue: e.target.value,
                                          min: ROUND_HEADER_HEIGHT_MIN,
                                          max: ROUND_HEADER_HEIGHT_MAX,
                                          fallback: ROUND_HEADER_HEIGHT_FALLBACK,
                                          onCommit: (value) => updateRoundImageOption(item.id, entry.id, { headerImageHeightPx: value })
                                        })}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') e.currentTarget.blur();
                                        }}
                                        className="w-full px-1.5 py-1.5 border rounded-lg text-[11px] bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                      />
                                    </div>
                                    <div className="grid grid-cols-[minmax(0,1fr)_78px] items-center gap-2 py-1.5">
                                      <label className="text-[10px] leading-tight font-semibold text-gray-600 dark:text-gray-300">Duracao (ms)</label>
                                      <input
                                        type="number"
                                        min={ROUND_DEPTH_DURATION_MIN}
                                        max={ROUND_DEPTH_DURATION_MAX}
                                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundDepthDurationInputKey) ? numericInputDrafts[roundDepthDurationInputKey] : depthEffect.durationMs}
                                        onChange={(e) => setNumericDraft(roundDepthDurationInputKey, e.target.value)}
                                        onBlur={(e) => commitNumericDraft({
                                          key: roundDepthDurationInputKey,
                                          rawValue: e.target.value,
                                          min: ROUND_DEPTH_DURATION_MIN,
                                          max: ROUND_DEPTH_DURATION_MAX,
                                          fallback: ROUND_DEPTH_DURATION_FALLBACK,
                                          onCommit: (value) => updateRoundImageOption(item.id, entry.id, { depthEffect: { ...depthEffect, durationMs: value } })
                                        })}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') e.currentTarget.blur();
                                        }}
                                        className="w-full px-1.5 py-1.5 border rounded-lg text-[11px] bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                      />
                                    </div>
                                    <div className="grid grid-cols-[minmax(0,1fr)_78px] items-center gap-2 py-1.5">
                                      <label className="text-[10px] leading-tight font-semibold text-gray-600 dark:text-gray-300">Atraso fundo (ms)</label>
                                      <input
                                        type="number"
                                        min={ROUND_DEPTH_DELAY_MIN}
                                        max={ROUND_DEPTH_DELAY_MAX}
                                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundDepthDelayInputKey) ? numericInputDrafts[roundDepthDelayInputKey] : depthEffect.delayMs}
                                        onChange={(e) => setNumericDraft(roundDepthDelayInputKey, e.target.value)}
                                        onBlur={(e) => commitNumericDraft({
                                          key: roundDepthDelayInputKey,
                                          rawValue: e.target.value,
                                          min: ROUND_DEPTH_DELAY_MIN,
                                          max: ROUND_DEPTH_DELAY_MAX,
                                          fallback: ROUND_DEPTH_DELAY_FALLBACK,
                                          onCommit: (value) => updateRoundImageOption(item.id, entry.id, { depthEffect: { ...depthEffect, delayMs: value } })
                                        })}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') e.currentTarget.blur();
                                        }}
                                        className="w-full px-1.5 py-1.5 border rounded-lg text-[11px] bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                      />
                                    </div>
                                    <div className="grid grid-cols-[minmax(0,1fr)_78px] items-center gap-2 py-1.5">
                                      <label className="text-[10px] leading-tight font-semibold text-gray-600 dark:text-gray-300">Deslocamento X (px)</label>
                                      <input
                                        type="number"
                                        min={ROUND_DEPTH_DISTANCE_MIN}
                                        max={ROUND_DEPTH_DISTANCE_MAX}
                                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundDepthDistanceInputKey) ? numericInputDrafts[roundDepthDistanceInputKey] : depthEffect.distancePx}
                                        onChange={(e) => setNumericDraft(roundDepthDistanceInputKey, e.target.value)}
                                        onBlur={(e) => commitNumericDraft({
                                          key: roundDepthDistanceInputKey,
                                          rawValue: e.target.value,
                                          min: ROUND_DEPTH_DISTANCE_MIN,
                                          max: ROUND_DEPTH_DISTANCE_MAX,
                                          fallback: ROUND_DEPTH_DISTANCE_FALLBACK,
                                          onCommit: (value) => updateRoundImageOption(item.id, entry.id, { depthEffect: { ...depthEffect, distancePx: value } })
                                        })}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') e.currentTarget.blur();
                                        }}
                                        className="w-full px-1.5 py-1.5 border rounded-lg text-[11px] bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                      />
                                    </div>
                                    <div className="grid grid-cols-[minmax(0,1fr)_78px] items-center gap-2 py-1.5">
                                      <label className="text-[10px] leading-tight font-semibold text-gray-600 dark:text-gray-300">Parada fundo X (px)</label>
                                      <input
                                        type="number"
                                        min={ROUND_DEPTH_BACK_OFFSET_MIN}
                                        max={ROUND_DEPTH_BACK_OFFSET_MAX}
                                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundDepthBackXInputKey) ? numericInputDrafts[roundDepthBackXInputKey] : depthEffect.backOffsetXPx}
                                        onChange={(e) => setNumericDraft(roundDepthBackXInputKey, e.target.value)}
                                        onBlur={(e) => commitNumericDraft({
                                          key: roundDepthBackXInputKey,
                                          rawValue: e.target.value,
                                          min: ROUND_DEPTH_BACK_OFFSET_MIN,
                                          max: ROUND_DEPTH_BACK_OFFSET_MAX,
                                          fallback: ROUND_DEPTH_BACK_OFFSET_X_FALLBACK,
                                          onCommit: (value) => updateRoundImageOption(item.id, entry.id, { depthEffect: { ...depthEffect, backOffsetXPx: value } })
                                        })}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') e.currentTarget.blur();
                                        }}
                                        className="w-full px-1.5 py-1.5 border rounded-lg text-[11px] bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                      />
                                    </div>
                                    <div className="grid grid-cols-[minmax(0,1fr)_78px] items-center gap-2 py-1.5">
                                      <label className="text-[10px] leading-tight font-semibold text-gray-600 dark:text-gray-300">Parada fundo Y (px)</label>
                                      <input
                                        type="number"
                                        min={ROUND_DEPTH_BACK_OFFSET_MIN}
                                        max={ROUND_DEPTH_BACK_OFFSET_MAX}
                                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundDepthBackYInputKey) ? numericInputDrafts[roundDepthBackYInputKey] : depthEffect.backOffsetYPx}
                                        onChange={(e) => setNumericDraft(roundDepthBackYInputKey, e.target.value)}
                                        onBlur={(e) => commitNumericDraft({
                                          key: roundDepthBackYInputKey,
                                          rawValue: e.target.value,
                                          min: ROUND_DEPTH_BACK_OFFSET_MIN,
                                          max: ROUND_DEPTH_BACK_OFFSET_MAX,
                                          fallback: ROUND_DEPTH_BACK_OFFSET_Y_FALLBACK,
                                          onCommit: (value) => updateRoundImageOption(item.id, entry.id, { depthEffect: { ...depthEffect, backOffsetYPx: value } })
                                        })}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') e.currentTarget.blur();
                                        }}
                                        className="w-full px-1.5 py-1.5 border rounded-lg text-[11px] bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                      />
                                    </div>
                                    <div className="grid grid-cols-[minmax(0,1fr)_78px] items-center gap-2 py-1.5">
                                      <label className="text-[10px] leading-tight font-semibold text-gray-600 dark:text-gray-300">Desloc. entrada X</label>
                                      <input
                                        type="number"
                                        min={ROUND_DEPTH_BACK_TRAVEL_MIN}
                                        max={ROUND_DEPTH_BACK_TRAVEL_MAX}
                                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundDepthBackTravelXInputKey) ? numericInputDrafts[roundDepthBackTravelXInputKey] : depthEffect.backTravelXPx}
                                        onChange={(e) => setNumericDraft(roundDepthBackTravelXInputKey, e.target.value)}
                                        onBlur={(e) => commitNumericDraft({
                                          key: roundDepthBackTravelXInputKey,
                                          rawValue: e.target.value,
                                          min: ROUND_DEPTH_BACK_TRAVEL_MIN,
                                          max: ROUND_DEPTH_BACK_TRAVEL_MAX,
                                          fallback: ROUND_DEPTH_BACK_TRAVEL_X_FALLBACK,
                                          onCommit: (value) => updateRoundImageOption(item.id, entry.id, { depthEffect: { ...depthEffect, backTravelXPx: value } })
                                        })}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') e.currentTarget.blur();
                                        }}
                                        className="w-full px-1.5 py-1.5 border rounded-lg text-[11px] bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                      />
                                    </div>
                                    <div className="grid grid-cols-[minmax(0,1fr)_78px] items-center gap-2 py-1.5">
                                      <label className="text-[10px] leading-tight font-semibold text-gray-600 dark:text-gray-300">Desloc. entrada Y</label>
                                      <input
                                        type="number"
                                        min={ROUND_DEPTH_BACK_TRAVEL_MIN}
                                        max={ROUND_DEPTH_BACK_TRAVEL_MAX}
                                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundDepthBackTravelYInputKey) ? numericInputDrafts[roundDepthBackTravelYInputKey] : depthEffect.backTravelYPx}
                                        onChange={(e) => setNumericDraft(roundDepthBackTravelYInputKey, e.target.value)}
                                        onBlur={(e) => commitNumericDraft({
                                          key: roundDepthBackTravelYInputKey,
                                          rawValue: e.target.value,
                                          min: ROUND_DEPTH_BACK_TRAVEL_MIN,
                                          max: ROUND_DEPTH_BACK_TRAVEL_MAX,
                                          fallback: ROUND_DEPTH_BACK_TRAVEL_Y_FALLBACK,
                                          onCommit: (value) => updateRoundImageOption(item.id, entry.id, { depthEffect: { ...depthEffect, backTravelYPx: value } })
                                        })}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') e.currentTarget.blur();
                                        }}
                                        className="w-full px-1.5 py-1.5 border rounded-lg text-[11px] bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                      />
                                    </div>
                                    <div className="grid grid-cols-[minmax(0,1fr)_78px] items-center gap-2 py-1.5">
                                      <label className="text-[10px] leading-tight font-semibold text-gray-600 dark:text-gray-300">Tamanho fundo (%)</label>
                                      <input
                                        type="number"
                                        min={ROUND_DEPTH_BACK_SCALE_MIN}
                                        max={ROUND_DEPTH_BACK_SCALE_MAX}
                                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundDepthBackScaleInputKey) ? numericInputDrafts[roundDepthBackScaleInputKey] : depthEffect.backScalePercent}
                                        onChange={(e) => setNumericDraft(roundDepthBackScaleInputKey, e.target.value)}
                                        onBlur={(e) => commitNumericDraft({
                                          key: roundDepthBackScaleInputKey,
                                          rawValue: e.target.value,
                                          min: ROUND_DEPTH_BACK_SCALE_MIN,
                                          max: ROUND_DEPTH_BACK_SCALE_MAX,
                                          fallback: ROUND_DEPTH_BACK_SCALE_FALLBACK,
                                          onCommit: (value) => updateRoundImageOption(item.id, entry.id, { depthEffect: { ...depthEffect, backScalePercent: value } })
                                        })}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') e.currentTarget.blur();
                                        }}
                                        className="w-full px-1.5 py-1.5 border rounded-lg text-[11px] bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                      />
                                    </div>
                                    <div className="grid grid-cols-[minmax(0,1fr)_78px] items-center gap-2 py-1.5">
                                      <label className="text-[10px] leading-tight font-semibold text-gray-600 dark:text-gray-300">Inclinacao (graus)</label>
                                      <input
                                        type="number"
                                        min={ROUND_DEPTH_BACK_ROTATION_MIN}
                                        max={ROUND_DEPTH_BACK_ROTATION_MAX}
                                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundDepthBackRotationInputKey) ? numericInputDrafts[roundDepthBackRotationInputKey] : depthEffect.backRotationDeg}
                                        onChange={(e) => setNumericDraft(roundDepthBackRotationInputKey, e.target.value)}
                                        onBlur={(e) => commitNumericDraft({
                                          key: roundDepthBackRotationInputKey,
                                          rawValue: e.target.value,
                                          min: ROUND_DEPTH_BACK_ROTATION_MIN,
                                          max: ROUND_DEPTH_BACK_ROTATION_MAX,
                                          fallback: ROUND_DEPTH_BACK_ROTATION_FALLBACK,
                                          onCommit: (value) => updateRoundImageOption(item.id, entry.id, { depthEffect: { ...depthEffect, backRotationDeg: value } })
                                        })}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') e.currentTarget.blur();
                                        }}
                                        className="w-full px-1.5 py-1.5 border rounded-lg text-[11px] bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                      />
                                    </div>
                                    <div className="grid grid-cols-[minmax(0,1fr)_78px] items-center gap-2 py-1.5">
                                      <label className="text-[10px] leading-tight font-semibold text-gray-600 dark:text-gray-300">Blur fundo (px)</label>
                                      <input
                                        type="number"
                                        min={ROUND_DEPTH_BLUR_MIN}
                                        max={ROUND_DEPTH_BLUR_MAX}
                                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundDepthBlurInputKey) ? numericInputDrafts[roundDepthBlurInputKey] : depthEffect.backBlurPx}
                                        onChange={(e) => setNumericDraft(roundDepthBlurInputKey, e.target.value)}
                                        onBlur={(e) => commitNumericDraft({
                                          key: roundDepthBlurInputKey,
                                          rawValue: e.target.value,
                                          min: ROUND_DEPTH_BLUR_MIN,
                                          max: ROUND_DEPTH_BLUR_MAX,
                                          fallback: ROUND_DEPTH_BLUR_FALLBACK,
                                          onCommit: (value) => updateRoundImageOption(item.id, entry.id, { depthEffect: { ...depthEffect, backBlurPx: value } })
                                        })}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') e.currentTarget.blur();
                                        }}
                                        className="w-full px-1.5 py-1.5 border rounded-lg text-[11px] bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                      />
                                    </div>
                                    <div className="grid grid-cols-[minmax(0,1fr)_78px] items-center gap-2 py-1.5">
                                      <label className="text-[10px] leading-tight font-semibold text-gray-600 dark:text-gray-300">Opacidade fundo (%)</label>
                                      <input
                                        type="number"
                                        min={ROUND_DEPTH_BACK_OPACITY_MIN}
                                        max={ROUND_DEPTH_BACK_OPACITY_MAX}
                                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundDepthOpacityInputKey) ? numericInputDrafts[roundDepthOpacityInputKey] : depthEffect.backOpacityPercent}
                                        onChange={(e) => setNumericDraft(roundDepthOpacityInputKey, e.target.value)}
                                        onBlur={(e) => commitNumericDraft({
                                          key: roundDepthOpacityInputKey,
                                          rawValue: e.target.value,
                                          min: ROUND_DEPTH_BACK_OPACITY_MIN,
                                          max: ROUND_DEPTH_BACK_OPACITY_MAX,
                                          fallback: ROUND_DEPTH_BACK_OPACITY_FALLBACK,
                                          onCommit: (value) => updateRoundImageOption(item.id, entry.id, { depthEffect: { ...depthEffect, backOpacityPercent: value } })
                                        })}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') e.currentTarget.blur();
                                        }}
                                        className="w-full px-1.5 py-1.5 border rounded-lg text-[11px] bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                      />
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                            ) : null}
                          </div>
                          <div className="lg:col-span-2 rounded-xl border border-gray-200 bg-theme-primary/[0.04] p-3 dark:border-gray-800 dark:bg-theme-primary/10">
                            <button
                              type="button"
                              onClick={() => toggleRoundEffectPanel(entry.id, 'floating')}
                              className={`w-full flex items-center justify-between rounded-lg border px-3 py-2 text-left transition ${
                                isFloatingEffectExpanded
                                  ? 'border-theme-primary/40 bg-theme-primary/10 hover:bg-theme-primary/15 dark:border-theme-primary/50 dark:bg-theme-primary/20 dark:hover:bg-theme-primary/25'
                                  : 'border-indigo-200 bg-indigo-50 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/40'
                              }`}
                            >
                              <span className="min-w-0">
                                <span className="block truncate text-sm font-bold text-gray-800 dark:text-gray-100">
                                  Animacao flutuante continua
                                </span>
                                <span className="block text-[11px] text-gray-500 dark:text-gray-400">
                                  {floatingEffect.enabled === true ? 'Ativo' : 'Inativo'} • Clique para {isFloatingEffectExpanded ? 'ocultar' : 'expandir'}
                                </span>
                              </span>
                              <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${isFloatingEffectExpanded ? 'rotate-180' : ''}`} />
                            </button>
                            {isFloatingEffectExpanded ? (
                            <div className="mt-3 flex flex-col gap-3">
                              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                                  Usa uma midia exclusiva do efeito flutuante, com versoes separadas para desktop e mobile.
                                </p>
                                <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                                  <input
                                    type="checkbox"
                                    checked={floatingEffect.enabled === true}
                                    onChange={(e) => updateRoundImageOption(item.id, entry.id, {
                                      floatingEffect: {
                                        ...floatingEffect,
                                        enabled: e.target.checked
                                      },
                                      depthEffect: e.target.checked
                                        ? { ...depthEffect, enabled: false }
                                        : depthEffect
                                    })}
                                    className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                                  />
                                  Ativar efeito
                                </label>
                              </div>
                              <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_272px] gap-3 items-start">
                                <div className="space-y-3 min-w-0">
                                  <div className="rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-950/60">
                                    <div className="flex items-center justify-between gap-2">
                                      <p className="text-[11px] font-semibold text-gray-600 dark:text-gray-300">Midia exclusiva do efeito</p>
                                      {(floatingEffect.image || floatingEffect.mobileImage || floatingEffect.videoUrl || floatingEffect.mobileVideoUrl || floatingEffect.posterUrl || floatingEffect.mobilePosterUrl) ? (
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="sm"
                                          onClick={async () => {
                                            await removeRoundFloatingEffectAsset(item.id, entry.id, 'image');
                                            await removeRoundFloatingEffectAsset(item.id, entry.id, 'mobileImage');
                                            await removeRoundFloatingEffectAsset(item.id, entry.id, 'videoUrl');
                                            await removeRoundFloatingEffectAsset(item.id, entry.id, 'mobileVideoUrl');
                                            await removeRoundFloatingEffectAsset(item.id, entry.id, 'posterUrl');
                                            await removeRoundFloatingEffectAsset(item.id, entry.id, 'mobilePosterUrl');
                                          }}
                                          className="h-7 px-2 text-red-500 hover:bg-red-50 hover:text-red-600"
                                        >
                                          Remover
                                        </Button>
                                      ) : null}
                                    </div>
                                    <div className="mt-2 space-y-3">
                                      <div className="flex gap-4">
                                        <label className="flex items-center gap-2 cursor-pointer">
                                          <input type="radio" name={`floating-media-type-${entry.id}`} value="image" checked={floatingPreviewMediaType === 'image'} onChange={() => updateRoundFloatingEffect(item.id, entry.id, { mediaType: 'image' })} className="text-theme-primary focus:ring-theme-primary" />
                                          <span className="text-xs text-gray-700 dark:text-gray-300 flex items-center gap-1"><ImageIcon className="w-3.5 h-3.5" /> Imagem</span>
                                        </label>
                                        <label className="flex items-center gap-2 cursor-pointer">
                                          <input type="radio" name={`floating-media-type-${entry.id}`} value="video" checked={floatingPreviewMediaType === 'video'} onChange={() => updateRoundFloatingEffect(item.id, entry.id, { mediaType: 'video' })} className="text-theme-primary focus:ring-theme-primary" />
                                          <span className="text-xs text-gray-700 dark:text-gray-300 flex items-center gap-1"><Video className="w-3.5 h-3.5" /> Vídeo</span>
                                        </label>
                                      </div>
                                      {floatingPreviewMediaType === 'video' ? (
                                        <>
                                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                            <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border ${uploadingId === `round-floating-videoUrl:${item.id}:${entry.id}` ? 'opacity-60 pointer-events-none' : 'hover:border-theme-primary/30'}`}>
                                              <Upload className="w-3.5 h-3.5" />
                                              {uploadingId === `round-floating-videoUrl:${item.id}:${entry.id}` ? 'Enviando...' : 'Vídeo desktop'}
                                              <input type="file" accept="video/mp4,video/webm,video/ogg" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; uploadRoundFloatingEffectAsset(item.id, entry.id, 'videoUrl', 'video', file); e.target.value = ''; }} />
                                            </label>
                                            <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border ${uploadingId === `round-floating-mobileVideoUrl:${item.id}:${entry.id}` ? 'opacity-60 pointer-events-none' : 'hover:border-theme-primary/30'}`}>
                                              <Upload className="w-3.5 h-3.5" />
                                              {uploadingId === `round-floating-mobileVideoUrl:${item.id}:${entry.id}` ? 'Enviando...' : 'Vídeo mobile'}
                                              <input type="file" accept="video/mp4,video/webm,video/ogg" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; uploadRoundFloatingEffectAsset(item.id, entry.id, 'mobileVideoUrl', 'video', file); e.target.value = ''; }} />
                                            </label>
                                            <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border ${uploadingId === `round-floating-posterUrl:${item.id}:${entry.id}` ? 'opacity-60 pointer-events-none' : 'hover:border-theme-primary/30'}`}>
                                              <Upload className="w-3.5 h-3.5" />
                                              {uploadingId === `round-floating-posterUrl:${item.id}:${entry.id}` ? 'Enviando...' : 'Poster desktop'}
                                              <input type="file" accept="image/*" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; uploadRoundFloatingEffectAsset(item.id, entry.id, 'posterUrl', 'image', file); e.target.value = ''; }} />
                                            </label>
                                            <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border ${uploadingId === `round-floating-mobilePosterUrl:${item.id}:${entry.id}` ? 'opacity-60 pointer-events-none' : 'hover:border-theme-primary/30'}`}>
                                              <Upload className="w-3.5 h-3.5" />
                                              {uploadingId === `round-floating-mobilePosterUrl:${item.id}:${entry.id}` ? 'Enviando...' : 'Poster mobile'}
                                              <input type="file" accept="image/*" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; uploadRoundFloatingEffectAsset(item.id, entry.id, 'mobilePosterUrl', 'image', file); e.target.value = ''; }} />
                                            </label>
                                          </div>
                                          {floatingPreviewVideoUrl || floatingPreviewPosterUrl ? (
                                            <div className="mt-3 rounded-lg border border-gray-200 bg-white p-2 dark:border-gray-800 dark:bg-gray-900">
                                              <video src={floatingPreviewVideoUrl || undefined} poster={floatingPreviewPosterUrl || undefined} className="mx-auto h-28 w-full rounded-lg object-contain" muted playsInline loop preload="metadata" />
                                            </div>
                                          ) : (
                                            <p className="mt-3 text-[11px] text-gray-500 dark:text-gray-400">
                                              Envie o vídeo desktop/mobile e, se quiser, posters separados para cada tela.
                                            </p>
                                          )}
                                        </>
                                      ) : (
                                        <>
                                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                            <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border ${uploadingId === `round-floating-image:${item.id}:${entry.id}` ? 'opacity-60 pointer-events-none' : 'hover:border-theme-primary/30'}`}>
                                              <Upload className="w-3.5 h-3.5" />
                                              {uploadingId === `round-floating-image:${item.id}:${entry.id}` ? 'Enviando...' : 'Imagem desktop'}
                                              <input type="file" accept="image/*" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; uploadRoundFloatingEffectAsset(item.id, entry.id, 'image', 'image', file); e.target.value = ''; }} />
                                            </label>
                                            <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border ${uploadingId === `round-floating-mobileImage:${item.id}:${entry.id}` ? 'opacity-60 pointer-events-none' : 'hover:border-theme-primary/30'}`}>
                                              <Upload className="w-3.5 h-3.5" />
                                              {uploadingId === `round-floating-mobileImage:${item.id}:${entry.id}` ? 'Enviando...' : 'Imagem mobile'}
                                              <input type="file" accept="image/*" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; uploadRoundFloatingEffectAsset(item.id, entry.id, 'mobileImage', 'image', file); e.target.value = ''; }} />
                                            </label>
                                          </div>
                                          {floatingPreviewImageUrl ? (
                                            <div className="mt-3 rounded-lg border border-gray-200 bg-white p-2 dark:border-gray-800 dark:bg-gray-900">
                                              <img src={floatingPreviewImageUrl} alt={entry.headerImageAlt || entry.alt || entry.label || `Flutuante ${roundIndex + 1}`} className="mx-auto h-28 w-full rounded-lg object-contain" />
                                            </div>
                                          ) : (
                                            <p className="mt-3 text-[11px] text-gray-500 dark:text-gray-400">
                                              Envie uma imagem exclusiva para o efeito flutuante.
                                            </p>
                                          )}
                                        </>
                                      )}
                                      {(floatingPreviewMobileImageUrl || floatingPreviewMobilePosterUrl || floatingPreviewMobileVideoUrl) ? (
                                        <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50 p-2 dark:border-gray-800 dark:bg-gray-900/50">
                                          <p className="mb-1 text-[10px] text-gray-500">Prévia mobile</p>
                                          {floatingPreviewMediaType === 'video' ? (
                                            <video src={floatingPreviewMobileVideoUrl || floatingPreviewVideoUrl || undefined} poster={floatingPreviewMobilePosterUrl || floatingPreviewPosterUrl || undefined} className="mx-auto h-20 w-full rounded-lg object-contain" muted playsInline loop preload="metadata" />
                                          ) : (
                                            <img src={floatingPreviewMobileImageUrl} alt={`Flutuante mobile ${roundIndex + 1}`} className="mx-auto h-20 w-full rounded-lg object-contain" />
                                          )}
                                        </div>
                                      ) : null}
                                    </div>
                                  </div>
                                  {floatingEffect.enabled && hasFloatingPreviewMedia ? (
                                    <div className="rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-950/60">
                                      <div className="flex items-center justify-between gap-2">
                                        <p className="text-[11px] font-semibold text-gray-600 dark:text-gray-300">Previa do efeito</p>
                                        <div className="flex items-center gap-1.5">
                                          <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => toggleFloatingPreviewMobileMode(entry.id)}
                                            className={`h-8 gap-1.5 px-2 text-[11px] ${
                                              isFloatingPreviewMobile
                                                ? 'border-theme-primary/40 bg-theme-primary/10 text-theme-primary hover:bg-theme-primary/15'
                                                : 'border-gray-200 text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800'
                                            }`}
                                          >
                                            {isFloatingPreviewMobile ? <Smartphone className="h-3.5 w-3.5" /> : <Monitor className="h-3.5 w-3.5" />}
                                            {isFloatingPreviewMobile ? 'Mobile' : 'Desktop'}
                                          </Button>
                                          <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => toggleFloatingPreviewPlayback(entry.id)}
                                            className="h-8 gap-1.5 px-2 text-[11px] border-theme-primary/30 text-theme-primary hover:bg-theme-primary/5"
                                          >
                                            {isFloatingPreviewPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                                            {isFloatingPreviewPaused ? 'Play' : 'Pause'}
                                          </Button>
                                        </div>
                                      </div>
                                      <div
                                        className="mt-3 rounded-xl border border-gray-200 bg-[radial-gradient(circle_at_center,_rgba(255,255,255,0.98)_0%,_rgba(247,244,255,0.92)_55%,_rgba(241,235,255,0.88)_100%)] p-0 dark:border-gray-800 dark:bg-[radial-gradient(circle_at_center,_rgba(17,24,39,0.96)_0%,_rgba(31,41,55,0.94)_55%,_rgba(15,23,42,0.96)_100%)]"
                                        style={{ height: `${clampInt(entry.headerImageHeightPx, ROUND_HEADER_HEIGHT_MIN, ROUND_HEADER_HEIGHT_MAX, ROUND_HEADER_HEIGHT_FALLBACK)}px` }}
                                      >
                                        <div className="w-full bg-transparent relative overflow-visible h-full">
                                          <div className="relative h-full w-full max-w-full flex justify-center items-start">
                                            <div className="absolute inset-0 isolate flex items-start justify-center overflow-visible">
                                              <div className="relative h-full w-full isolate overflow-visible">
                                                <ShowcaseFloatingImageEffect
                                                  key={`floating-preview-${entry.id}-${floatingPreviewState.version}`}
                                                  mediaType={floatingPreviewMediaType}
                                                  image={floatingPreviewImageUrl}
                                                  mobileImage={floatingPreviewMobileImageUrl}
                                                  videoUrl={floatingPreviewVideoUrl}
                                                  mobileVideoUrl={floatingPreviewMobileVideoUrl}
                                                  posterUrl={floatingPreviewPosterUrl}
                                                  mobilePosterUrl={floatingPreviewMobilePosterUrl}
                                                  alt={entry.headerImageAlt || entry.alt || entry.label || `Opcao ${roundIndex + 1}`}
                                                  lockScaleEnabled={floatingEffect.lockScaleEnabled === true}
                                                  alignX={floatingEffect.alignX}
                                                  alignY={floatingEffect.alignY}
                                                  offsetXPx={floatingEffect.offsetXPx}
                                                  offsetYPx={floatingEffect.offsetYPx}
                                                  imageClassName={previewHeaderImageFitClass}
                                                  durationMs={floatingEffect.durationMs}
                                                  displayDelayMs={floatingEffect.displayDelayMs}
                                                  translateXPx={floatingEffect.translateXPx}
                                                  translateYPx={floatingEffect.translateYPx}
                                                  rotationDeg={floatingEffect.rotationDeg}
                                                  scalePercent={floatingEffect.scalePercent}
                                                  blurPx={floatingEffect.blurPx}
                                                  complexMovementEnabled={floatingEffect.complexMovementEnabled === true}
                                                  useMobileMedia={isFloatingPreviewMobile}
                                                  paused={isFloatingPreviewPaused}
                                                />
                                              </div>
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="rounded-lg border border-dashed border-gray-200 bg-white/70 p-3 text-[11px] text-gray-500 dark:border-gray-800 dark:bg-gray-950/40 dark:text-gray-400">
                                      Ative o efeito e envie pelo menos uma mídia exclusiva para visualizar a animação flutuante neste bloco.
                                    </div>
                                  )}
                                </div>
                                <div className="rounded-lg border border-gray-200 bg-white/95 p-2.5 dark:border-gray-800 dark:bg-gray-950/85 xl:sticky xl:top-4">
                                  <div className="flex items-center justify-between gap-1.5 pb-1.5 border-b border-gray-200 dark:border-gray-800">
                                    <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-gray-600 dark:text-gray-300">Tabela de ajustes</p>
                                    <span className="text-[9px] text-gray-400 dark:text-gray-500">Lateral</span>
                                  </div>
                                  <div className="mt-2 divide-y divide-gray-200 dark:divide-gray-800">
                                    <div className="py-2">
                                      <p className="text-[10px] leading-tight font-semibold text-gray-700 dark:text-gray-300">
                                        Mantem ritmo `ease-in-out`, loop infinito e direcao alternada para a imagem ir e voltar sem trancos.
                                      </p>
                                    </div>
                                    <div className="py-2">
                                      <label className="inline-flex items-start gap-2 text-[10px] leading-tight font-semibold text-gray-700 dark:text-gray-300">
                                        <input
                                          type="checkbox"
                                          checked={floatingEffect.complexMovementEnabled === true}
                                          onChange={(e) => updateRoundImageOption(item.id, entry.id, { floatingEffect: { ...floatingEffect, complexMovementEnabled: e.target.checked } })}
                                          className="mt-0.5 h-3.5 w-3.5 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                                        />
                                        <span>Movimento em varias direcoes</span>
                                      </label>
                                      <p className="mt-1 pl-5 text-[9px] leading-tight text-gray-500 dark:text-gray-400">
                                        O frasco não oscila apenas numa linha reta, ele navega pelo espaco desenhando um caminho mais organico.
                                      </p>
                                    </div>
                                    <div className="py-2">
                                      <label className="inline-flex items-start gap-2 text-[10px] leading-tight font-semibold text-gray-700 dark:text-gray-300">
                                        <input
                                          type="checkbox"
                                          checked={floatingEffect.lockScaleEnabled === true}
                                          onChange={(e) => updateRoundImageOption(item.id, entry.id, { floatingEffect: { ...floatingEffect, lockScaleEnabled: e.target.checked } })}
                                          className="mt-0.5 h-3.5 w-3.5 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                                        />
                                        <span>Travar tamanho definido</span>
                                      </label>
                                      <p className="mt-1 pl-5 text-[9px] leading-tight text-gray-500 dark:text-gray-400">
                                        Mantem a escala escolhida fixa durante o loop, sem alternar de menor para maior.
                                      </p>
                                    </div>
                                    <div className="grid grid-cols-[minmax(0,1fr)_78px] items-center gap-2 py-1.5">
                                      <label className="text-[10px] leading-tight font-semibold text-gray-600 dark:text-gray-300">Posicao horizontal</label>
                                      <select
                                        value={floatingEffect.alignX}
                                        onChange={(e) => updateRoundImageOption(item.id, entry.id, { floatingEffect: { ...floatingEffect, alignX: e.target.value } })}
                                        className="w-full px-1.5 py-1.5 border rounded-lg text-[11px] bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                      >
                                        <option value="left">Esq.</option>
                                        <option value="center">Centro</option>
                                        <option value="right">Dir.</option>
                                      </select>
                                    </div>
                                    <div className="grid grid-cols-[minmax(0,1fr)_78px] items-center gap-2 py-1.5">
                                      <label className="text-[10px] leading-tight font-semibold text-gray-600 dark:text-gray-300">Posicao vertical</label>
                                      <select
                                        value={floatingEffect.alignY}
                                        onChange={(e) => updateRoundImageOption(item.id, entry.id, { floatingEffect: { ...floatingEffect, alignY: e.target.value } })}
                                        className="w-full px-1.5 py-1.5 border rounded-lg text-[11px] bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                      >
                                        <option value="top">Topo</option>
                                        <option value="center">Centro</option>
                                        <option value="bottom">Base</option>
                                      </select>
                                    </div>
                                    <div className="grid grid-cols-[minmax(0,1fr)_78px] items-center gap-2 py-1.5">
                                      <label className="text-[10px] leading-tight font-semibold text-gray-600 dark:text-gray-300">Ajuste fino X</label>
                                      <input
                                        type="number"
                                        min={ROUND_EFFECT_OFFSET_MIN}
                                        max={ROUND_EFFECT_OFFSET_MAX}
                                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundFloatOffsetXInputKey) ? numericInputDrafts[roundFloatOffsetXInputKey] : floatingEffect.offsetXPx}
                                        onChange={(e) => setNumericDraft(roundFloatOffsetXInputKey, e.target.value)}
                                        onBlur={(e) => commitNumericDraft({
                                          key: roundFloatOffsetXInputKey,
                                          rawValue: e.target.value,
                                          min: ROUND_EFFECT_OFFSET_MIN,
                                          max: ROUND_EFFECT_OFFSET_MAX,
                                          fallback: ROUND_EFFECT_OFFSET_FALLBACK,
                                          onCommit: (value) => updateRoundImageOption(item.id, entry.id, { floatingEffect: { ...floatingEffect, offsetXPx: value } })
                                        })}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') e.currentTarget.blur();
                                        }}
                                        className="w-full px-1.5 py-1.5 border rounded-lg text-[11px] bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                      />
                                    </div>
                                    <div className="grid grid-cols-[minmax(0,1fr)_78px] items-center gap-2 py-1.5">
                                      <label className="text-[10px] leading-tight font-semibold text-gray-600 dark:text-gray-300">Ajuste fino Y</label>
                                      <input
                                        type="number"
                                        min={ROUND_EFFECT_OFFSET_MIN}
                                        max={ROUND_EFFECT_OFFSET_MAX}
                                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundFloatOffsetYInputKey) ? numericInputDrafts[roundFloatOffsetYInputKey] : floatingEffect.offsetYPx}
                                        onChange={(e) => setNumericDraft(roundFloatOffsetYInputKey, e.target.value)}
                                        onBlur={(e) => commitNumericDraft({
                                          key: roundFloatOffsetYInputKey,
                                          rawValue: e.target.value,
                                          min: ROUND_EFFECT_OFFSET_MIN,
                                          max: ROUND_EFFECT_OFFSET_MAX,
                                          fallback: ROUND_EFFECT_OFFSET_FALLBACK,
                                          onCommit: (value) => updateRoundImageOption(item.id, entry.id, { floatingEffect: { ...floatingEffect, offsetYPx: value } })
                                        })}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') e.currentTarget.blur();
                                        }}
                                        className="w-full px-1.5 py-1.5 border rounded-lg text-[11px] bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                      />
                                    </div>
                                    <div className="grid grid-cols-[minmax(0,1fr)_78px] items-center gap-2 py-1.5">
                                      <label className="text-[10px] leading-tight font-semibold text-gray-600 dark:text-gray-300">Duracao (ms)</label>
                                      <input
                                        type="number"
                                        min={ROUND_FLOAT_DURATION_MIN}
                                        max={ROUND_FLOAT_DURATION_MAX}
                                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundFloatDurationInputKey) ? numericInputDrafts[roundFloatDurationInputKey] : floatingEffect.durationMs}
                                        onChange={(e) => setNumericDraft(roundFloatDurationInputKey, e.target.value)}
                                        onBlur={(e) => commitNumericDraft({
                                          key: roundFloatDurationInputKey,
                                          rawValue: e.target.value,
                                          min: ROUND_FLOAT_DURATION_MIN,
                                          max: ROUND_FLOAT_DURATION_MAX,
                                          fallback: ROUND_FLOAT_DURATION_FALLBACK,
                                          onCommit: (value) => updateRoundImageOption(item.id, entry.id, { floatingEffect: { ...floatingEffect, durationMs: value } })
                                        })}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') e.currentTarget.blur();
                                        }}
                                        className="w-full px-1.5 py-1.5 border rounded-lg text-[11px] bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                      />
                                    </div>
                                    <div className="grid grid-cols-[minmax(0,1fr)_78px] items-center gap-2 py-1.5">
                                      <label className="text-[10px] leading-tight font-semibold text-gray-600 dark:text-gray-300">Atraso exib. (ms)</label>
                                      <input
                                        type="number"
                                        min={ROUND_FLOAT_DISPLAY_DELAY_MIN}
                                        max={ROUND_FLOAT_DISPLAY_DELAY_MAX}
                                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundFloatDisplayDelayInputKey) ? numericInputDrafts[roundFloatDisplayDelayInputKey] : floatingEffect.displayDelayMs}
                                        onChange={(e) => setNumericDraft(roundFloatDisplayDelayInputKey, e.target.value)}
                                        onBlur={(e) => commitNumericDraft({
                                          key: roundFloatDisplayDelayInputKey,
                                          rawValue: e.target.value,
                                          min: ROUND_FLOAT_DISPLAY_DELAY_MIN,
                                          max: ROUND_FLOAT_DISPLAY_DELAY_MAX,
                                          fallback: ROUND_FLOAT_DISPLAY_DELAY_FALLBACK,
                                          onCommit: (value) => updateRoundImageOption(item.id, entry.id, { floatingEffect: { ...floatingEffect, displayDelayMs: value } })
                                        })}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') e.currentTarget.blur();
                                        }}
                                        className="w-full px-1.5 py-1.5 border rounded-lg text-[11px] bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                      />
                                    </div>
                                    <div className="grid grid-cols-[minmax(0,1fr)_78px] items-center gap-2 py-1.5">
                                      <label className="text-[10px] leading-tight font-semibold text-gray-600 dark:text-gray-300">Deslocamento X (px)</label>
                                      <input
                                        type="number"
                                        min={ROUND_FLOAT_TRANSLATE_MIN}
                                        max={ROUND_FLOAT_TRANSLATE_MAX}
                                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundFloatTranslateXInputKey) ? numericInputDrafts[roundFloatTranslateXInputKey] : floatingEffect.translateXPx}
                                        onChange={(e) => setNumericDraft(roundFloatTranslateXInputKey, e.target.value)}
                                        onBlur={(e) => commitNumericDraft({
                                          key: roundFloatTranslateXInputKey,
                                          rawValue: e.target.value,
                                          min: ROUND_FLOAT_TRANSLATE_MIN,
                                          max: ROUND_FLOAT_TRANSLATE_MAX,
                                          fallback: ROUND_FLOAT_TRANSLATE_X_FALLBACK,
                                          onCommit: (value) => updateRoundImageOption(item.id, entry.id, { floatingEffect: { ...floatingEffect, translateXPx: value } })
                                        })}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') e.currentTarget.blur();
                                        }}
                                        className="w-full px-1.5 py-1.5 border rounded-lg text-[11px] bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                      />
                                    </div>
                                    <div className="grid grid-cols-[minmax(0,1fr)_78px] items-center gap-2 py-1.5">
                                      <label className="text-[10px] leading-tight font-semibold text-gray-600 dark:text-gray-300">Deslocamento Y (px)</label>
                                      <input
                                        type="number"
                                        min={ROUND_FLOAT_TRANSLATE_MIN}
                                        max={ROUND_FLOAT_TRANSLATE_MAX}
                                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundFloatTranslateYInputKey) ? numericInputDrafts[roundFloatTranslateYInputKey] : floatingEffect.translateYPx}
                                        onChange={(e) => setNumericDraft(roundFloatTranslateYInputKey, e.target.value)}
                                        onBlur={(e) => commitNumericDraft({
                                          key: roundFloatTranslateYInputKey,
                                          rawValue: e.target.value,
                                          min: ROUND_FLOAT_TRANSLATE_MIN,
                                          max: ROUND_FLOAT_TRANSLATE_MAX,
                                          fallback: ROUND_FLOAT_TRANSLATE_Y_FALLBACK,
                                          onCommit: (value) => updateRoundImageOption(item.id, entry.id, { floatingEffect: { ...floatingEffect, translateYPx: value } })
                                        })}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') e.currentTarget.blur();
                                        }}
                                        className="w-full px-1.5 py-1.5 border rounded-lg text-[11px] bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                      />
                                    </div>
                                    <div className="grid grid-cols-[minmax(0,1fr)_78px] items-center gap-2 py-1.5">
                                      <label className="text-[10px] leading-tight font-semibold text-gray-600 dark:text-gray-300">Inclinacao (graus)</label>
                                      <input
                                        type="number"
                                        min={ROUND_FLOAT_ROTATION_MIN}
                                        max={ROUND_FLOAT_ROTATION_MAX}
                                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundFloatRotationInputKey) ? numericInputDrafts[roundFloatRotationInputKey] : floatingEffect.rotationDeg}
                                        onChange={(e) => setNumericDraft(roundFloatRotationInputKey, e.target.value)}
                                        onBlur={(e) => commitNumericDraft({
                                          key: roundFloatRotationInputKey,
                                          rawValue: e.target.value,
                                          min: ROUND_FLOAT_ROTATION_MIN,
                                          max: ROUND_FLOAT_ROTATION_MAX,
                                          fallback: ROUND_FLOAT_ROTATION_FALLBACK,
                                          onCommit: (value) => updateRoundImageOption(item.id, entry.id, { floatingEffect: { ...floatingEffect, rotationDeg: value } })
                                        })}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') e.currentTarget.blur();
                                        }}
                                        className="w-full px-1.5 py-1.5 border rounded-lg text-[11px] bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                      />
                                    </div>
                                    <div className="grid grid-cols-[minmax(0,1fr)_78px] items-center gap-2 py-1.5">
                                      <label className="text-[10px] leading-tight font-semibold text-gray-600 dark:text-gray-300">Escala (%)</label>
                                      <input
                                        type="number"
                                        min={ROUND_FLOAT_SCALE_MIN}
                                        max={ROUND_FLOAT_SCALE_MAX}
                                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundFloatScaleInputKey) ? numericInputDrafts[roundFloatScaleInputKey] : floatingEffect.scalePercent}
                                        onChange={(e) => setNumericDraft(roundFloatScaleInputKey, e.target.value)}
                                        onBlur={(e) => commitNumericDraft({
                                          key: roundFloatScaleInputKey,
                                          rawValue: e.target.value,
                                          min: ROUND_FLOAT_SCALE_MIN,
                                          max: ROUND_FLOAT_SCALE_MAX,
                                          fallback: ROUND_FLOAT_SCALE_FALLBACK,
                                          onCommit: (value) => updateRoundImageOption(item.id, entry.id, { floatingEffect: { ...floatingEffect, scalePercent: value } })
                                        })}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') e.currentTarget.blur();
                                        }}
                                        className="w-full px-1.5 py-1.5 border rounded-lg text-[11px] bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                      />
                                    </div>
                                    <div className="grid grid-cols-[minmax(0,1fr)_78px] items-center gap-2 py-1.5">
                                      <label className="text-[10px] leading-tight font-semibold text-gray-600 dark:text-gray-300">Blur (px)</label>
                                      <input
                                        type="number"
                                        min={ROUND_FLOAT_BLUR_MIN}
                                        max={ROUND_FLOAT_BLUR_MAX}
                                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, roundFloatBlurInputKey) ? numericInputDrafts[roundFloatBlurInputKey] : floatingEffect.blurPx}
                                        onChange={(e) => setNumericDraft(roundFloatBlurInputKey, e.target.value)}
                                        onBlur={(e) => commitNumericDraft({
                                          key: roundFloatBlurInputKey,
                                          rawValue: e.target.value,
                                          min: ROUND_FLOAT_BLUR_MIN,
                                          max: ROUND_FLOAT_BLUR_MAX,
                                          fallback: ROUND_FLOAT_BLUR_FALLBACK,
                                          onCommit: (value) => updateRoundImageOption(item.id, entry.id, { floatingEffect: { ...floatingEffect, blurPx: value } })
                                        })}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') e.currentTarget.blur();
                                        }}
                                        className="w-full px-1.5 py-1.5 border rounded-lg text-[11px] bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                      />
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                            ) : null}
                          </div>
                        </div>
                        <div className="mt-3 rounded-lg border border-gray-200 bg-white/70 dark:bg-gray-900/70 dark:border-gray-800">
                          <button
                            type="button"
                            onClick={() => toggleRoundProductsPanel(entry.id)}
                            className="w-full flex items-center justify-between px-3 py-2 text-left"
                          >
                            <span className="text-xs font-bold text-gray-600 dark:text-gray-300">
                              Produtos desta opção ({(entry.productIds || []).length} selecionados)
                            </span>
                            <span className="text-sm font-semibold text-green-700 dark:text-green-300">
                              {expandedRoundProducts[entry.id] ? 'Ocultar' : 'Mostrar'}
                            </span>
                          </button>
                          {expandedRoundProducts[entry.id] ? (
                            <div className="p-3 border-t border-gray-200 dark:border-gray-800">
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                                <div className="relative">
                                  <input
                                    type="text"
                                    value={searchByRoundOption[entry.id] || ''}
                                    onChange={(e) => setSearchByRoundOption((prev) => ({ ...prev, [entry.id]: e.target.value }))}
                                    placeholder="Buscar por nome, SKU ou marca..."
                                    className="w-full p-2 pr-9 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                  />
                                  {searchByRoundOption[entry.id] ? (
                                    <button
                                      type="button"
                                      onClick={() => setSearchByRoundOption((prev) => ({ ...prev, [entry.id]: '' }))}
                                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800 dark:hover:text-gray-200"
                                      aria-label="Limpar busca de produtos da opcao"
                                      title="Limpar"
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  ) : null}
                                </div>
                                <select
                                  value={categoryFilterByRoundOption[entry.id] || ''}
                                  onChange={(e) => setCategoryFilterByRoundOption((prev) => ({ ...prev, [entry.id]: e.target.value }))}
                                  className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                >
                                  <option value="">Todas as categorias</option>
                                  {categoryOptions.map((category) => (
                                    <option key={`${entry.id}-${category}`} value={category}>{category}</option>
                                  ))}
                                </select>
                                <select
                                  value={brandFilterByRoundOption[entry.id] || ''}
                                  onChange={(e) => setBrandFilterByRoundOption((prev) => ({ ...prev, [entry.id]: e.target.value }))}
                                  className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                >
                                  <option value="">Todas as marcas</option>
                                  {brandOptions.map((brand) => (
                                    <option key={`${entry.id}-${brand}`} value={brand}>{brand}</option>
                                  ))}
                                </select>
                              </div>
                              {(() => {
                                const filteredProducts = getFilteredProductsForRoundOption(entry.id);
                                const selectedSet = new Set((entry.productIds || []).map(String));
                                const filteredIds = filteredProducts.map((product) => String(product.id));
                                const allFilteredSelected = filteredIds.length > 0 && filteredIds.every((id) => selectedSet.has(id));
                                return (
                                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden dark:bg-gray-900 dark:border-gray-800">
                                    <table className="w-full">
                                      <thead className="bg-gray-50 text-left dark:bg-gray-950">
                                        <tr>
                                          <th className="p-4 w-10">
                                            <input
                                              type="checkbox"
                                              checked={allFilteredSelected}
                                              onChange={(e) => toggleAllFilteredRoundOptionProducts(item.id, entry.id, e.target.checked)}
                                              className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer dark:border-gray-700 dark:bg-gray-900"
                                            />
                                          </th>
                                          <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300">Produto</th>
                                          <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300">Categoria</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                        {filteredProducts.map((product) => {
                                          const checked = selectedSet.has(String(product.id));
                                          return (
                                            <tr key={`${entry.id}-${product.id}`} className="hover:bg-gray-50 dark:hover:bg-gray-900/60">
                                              <td className="p-4 w-10">
                                                <input
                                                  type="checkbox"
                                                  checked={checked}
                                                  onChange={(e) => toggleRoundImageOptionProduct(item.id, entry.id, product.id, e.target.checked)}
                                                  className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer dark:border-gray-700 dark:bg-gray-900"
                                                />
                                              </td>
                                              <td className="p-4">
                                                <div className="flex items-center gap-3">
                                                  <div className="w-12 h-12 bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center dark:bg-gray-800">
                                                    {product.imageThumb ? (
                                                      <img
                                                        src={resolveImageUrl(product.imageThumb)}
                                                        alt={product.name}
                                                        className="w-full h-full object-cover"
                                                        loading="lazy"
                                                      />
                                                    ) : (
                                                      <Package className="w-5 h-5 text-gray-400" />
                                                    )}
                                                  </div>
                                                  <div>
                                                    <div className="flex items-center gap-2">
                                                      <p className="font-bold text-gray-800 dark:text-gray-100">{product.name}</p>
                                                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border uppercase ${product.isActive ? 'bg-green-100 text-green-700 border-green-200' : 'bg-gray-100 text-gray-700 border-gray-200'}`}>
                                                        {product.isActive ? 'ATIVO' : 'INATIVO'}
                                                      </span>
                                                    </div>
                                                    {product.sku ? (
                                                      <p className="text-xs text-gray-500 dark:text-gray-400">SKU: {product.sku}</p>
                                                    ) : null}
                                                  </div>
                                                </div>
                                              </td>
                                              <td className="p-4 text-gray-600 dark:text-gray-300">{product.category || '-'}</td>
                                            </tr>
                                          );
                                        })}
                                        {filteredProducts.length === 0 ? (
                                          <tr>
                                            <td colSpan={3} className="p-6 text-center text-sm text-gray-500 dark:text-gray-400">
                                              Nenhum produto encontrado com os filtros atuais.
                                            </td>
                                          </tr>
                                        ) : null}
                                      </tbody>
                                    </table>
                                  </div>
                                );
                              })()}
                            </div>
                          ) : null}
                        </div>
                        </>
                        ) : null}
                      </div>
                      );
                    })}
                    {roundImageLinks.items.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-gray-200 p-3 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
                        Nenhuma opção redonda cadastrada. Clique em "Adicionar Opção Redonda".
                      </div>
                    ) : null}
                  </div>
                </div>
                <div className="lg:col-span-2 rounded-xl border border-dashed border-gray-200 p-3 bg-white/60 dark:bg-gray-900 dark:border-gray-800">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <p className="text-xs font-bold text-gray-500 dark:text-gray-400">Carrossel de Marcas da Vitrine</p>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => addBrandSlide(item.id)}
                      className="bg-theme-primary hover:bg-theme-primary/90 text-theme-primary-foreground shadow-lg shadow-theme-primary/20"
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" />
                      Adicionar Imagem
                    </Button>
                  </div>
                  <div className="mb-4 rounded-xl border border-gray-200 bg-gray-50/80 p-3 dark:border-gray-800 dark:bg-gray-950/40">
                    <button
                      type="button"
                      onClick={() => toggleRegisteredBrandsPanel(item.id)}
                      className="w-full grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left rounded-lg border transition border-indigo-200 bg-indigo-50 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/40"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-base font-bold text-gray-800 dark:text-gray-100">Marcas cadastradas</span>
                        <span className="block text-[11px] text-gray-500 dark:text-gray-400">
                          Selecione uma marca para adicionar no carrossel com a imagem ja cadastrada
                        </span>
                      </span>
                      <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${expandedRegisteredBrandsByShowcase[item.id] ? 'rotate-180' : ''}`} />
                    </button>

                    <div className={expandedRegisteredBrandsByShowcase[item.id] ? 'block mt-4' : 'hidden'}>
                      <div className="mb-3 relative shrink-0">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input
                          type="text"
                          placeholder="Buscar marca cadastrada..."
                          className="w-full pl-8 pr-9 py-2 text-sm border border-indigo-200 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary dark:bg-gray-950 dark:border-indigo-900 dark:text-gray-100"
                          value={searchRegisteredBrandsByShowcase[item.id] || ''}
                          onChange={(e) => setSearchRegisteredBrandsByShowcase((prev) => ({ ...prev, [item.id]: e.target.value }))}
                        />
                        {searchRegisteredBrandsByShowcase[item.id] ? (
                          <button
                            type="button"
                            onClick={() => setSearchRegisteredBrandsByShowcase((prev) => ({ ...prev, [item.id]: '' }))}
                            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800 dark:hover:text-gray-200"
                            aria-label="Limpar busca de marca cadastrada"
                            title="Limpar"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                      </div>

                      <div className="space-y-2 overflow-y-auto max-h-[300px] pr-2 custom-scrollbar">
                        {getFilteredRegisteredBrands(item.id).map((brand) => {
                          const alreadyAdded = isBrandAlreadyInCarousel(item.id, brand.id);
                          return (
                            <div
                              key={`${item.id}-registered-brand-${brand.id}`}
                              className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${alreadyAdded ? 'border-indigo-200 bg-indigo-50 dark:border-indigo-900 dark:bg-indigo-950/50' : 'border-gray-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/50 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-indigo-900 dark:hover:bg-indigo-950/30'}`}
                              onClick={() => addBrandSlideFromCatalog(item.id, brand)}
                            >
                              <div className="flex min-w-0 flex-1 items-center gap-3">
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950">
                                  {brand.image_path ? (
                                    <img
                                      src={resolveImageUrl(brand.image_path)}
                                      alt={brand.name}
                                      className="h-full w-full object-contain"
                                      loading="lazy"
                                    />
                                  ) : (
                                    <span className="text-[10px] font-bold uppercase tracking-wide text-gray-400">Sem img</span>
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <span className={`block truncate text-sm font-semibold ${alreadyAdded ? 'text-gray-800 dark:text-gray-100' : 'text-gray-700 dark:text-gray-300'}`}>
                                    {brand.name}
                                  </span>
                                  <span className="block text-[11px] text-gray-500 dark:text-gray-400">
                                    {alreadyAdded ? 'Ja esta no carrossel' : 'Clique para adicionar'}
                                  </span>
                                </div>
                              </div>
                              {alreadyAdded ? <Check className="h-5 w-5 shrink-0 text-green-700 dark:text-green-300" /> : null}
                            </div>
                          );
                        })}
                        {getFilteredRegisteredBrands(item.id).length === 0 ? (
                          <div className="rounded-xl border border-dashed border-gray-200 bg-white/70 p-3 text-xs text-gray-500 dark:border-gray-800 dark:bg-gray-900/60 dark:text-gray-400">
                            Nenhuma marca cadastrada encontrada com esse filtro.
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-3">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                      <input
                        type="checkbox"
                        checked={brandCarousel.enabled}
                        onChange={(e) => updateItem(item.id, { brandCarousel: { ...brandCarousel, enabled: e.target.checked } })}
                        className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                      />
                      Exibir carrossel de marcas
                    </label>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-500 mb-1 dark:text-gray-400">Tempo base de rolagem (segundos)</label>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-gray-500 dark:text-gray-400">Rápido</span>
                        <input
                          type="range"
                          min={BRAND_SCROLL_MIN}
                          max={BRAND_SCROLL_MAX}
                          step="10"
                          value={brandCarousel.scrollDuration}
                          onChange={(e) => updateItem(item.id, { brandCarousel: { ...brandCarousel, scrollDuration: clampInt(e.target.value, BRAND_SCROLL_MIN, BRAND_SCROLL_MAX, BRAND_SCROLL_FALLBACK) } })}
                          className="flex-1 accent-theme-primary"
                        />
                        <span className="text-[10px] text-gray-500 dark:text-gray-400">Lento</span>
                      </div>
                      <input
                        type="number"
                        min={BRAND_SCROLL_MIN}
                        max={BRAND_SCROLL_MAX}
                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, scrollDurationInputKey) ? numericInputDrafts[scrollDurationInputKey] : brandCarousel.scrollDuration}
                        onChange={(e) => setNumericDraft(scrollDurationInputKey, e.target.value)}
                        onBlur={(e) => commitNumericDraft({
                          key: scrollDurationInputKey,
                          rawValue: e.target.value,
                          min: BRAND_SCROLL_MIN,
                          max: BRAND_SCROLL_MAX,
                          fallback: BRAND_SCROLL_FALLBACK,
                          onCommit: (value) => updateItem(item.id, { brandCarousel: { ...brandCarousel, scrollDuration: value } })
                        })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') e.currentTarget.blur();
                        }}
                        className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                      />
                      <p className="mt-1 text-[10px] text-gray-500 dark:text-gray-400">
                        O tempo configurado e obedecido em qualquer tamanho de tela, mantendo a mesma velocidade visual.
                      </p>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-500 mb-1 dark:text-gray-400">Tamanho da imagem da marca (px)</label>
                      <input
                        type="number"
                        min={BRAND_LOGO_MIN}
                        max={BRAND_LOGO_MAX}
                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, logoHeightInputKey) ? numericInputDrafts[logoHeightInputKey] : brandCarousel.logoHeight}
                        onChange={(e) => setNumericDraft(logoHeightInputKey, e.target.value)}
                        onBlur={(e) => commitNumericDraft({
                          key: logoHeightInputKey,
                          rawValue: e.target.value,
                          min: BRAND_LOGO_MIN,
                          max: BRAND_LOGO_MAX,
                          fallback: BRAND_LOGO_FALLBACK,
                          onCommit: (value) => updateItem(item.id, { brandCarousel: { ...brandCarousel, logoHeight: value } })
                        })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') e.currentTarget.blur();
                        }}
                        className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-500 mb-1 dark:text-gray-400">Espaçamento entre imagens (px)</label>
                      <input
                        type="number"
                        min={BRAND_GAP_MIN}
                        max={BRAND_GAP_MAX}
                        value={Object.prototype.hasOwnProperty.call(numericInputDrafts, logoGapInputKey) ? numericInputDrafts[logoGapInputKey] : brandCarousel.logoGap}
                        onChange={(e) => setNumericDraft(logoGapInputKey, e.target.value)}
                        onBlur={(e) => commitNumericDraft({
                          key: logoGapInputKey,
                          rawValue: e.target.value,
                          min: BRAND_GAP_MIN,
                          max: BRAND_GAP_MAX,
                          fallback: BRAND_GAP_FALLBACK,
                          onCommit: (value) => updateItem(item.id, { brandCarousel: { ...brandCarousel, logoGap: value } })
                        })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') e.currentTarget.blur();
                        }}
                        className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                      />
                    </div>
                  </div>
                  <div className="space-y-3">
                    {brandCarousel.slides.map((slide, slideIndex) => {
                      const linkedRegisteredBrand = registeredBrandsById.get(String(slide.sourceBrandId || '')) || null;
                      const isSlideLinkedToRegisteredBrand = Boolean(linkedRegisteredBrand);
                      const effectiveSlideName = isSlideLinkedToRegisteredBrand
                        ? String(linkedRegisteredBrand?.name || '').trim()
                        : String(slide.label || slide.alt || '').trim();
                      const effectiveSlideAlt = isSlideLinkedToRegisteredBrand
                        ? String(linkedRegisteredBrand?.name || '').trim()
                        : String(slide.alt || '').trim();
                      const effectiveSlideImage = isSlideLinkedToRegisteredBrand
                        ? String(linkedRegisteredBrand?.image_path || '')
                        : String(slide.image || '');
                      const linkedBrandEffectEntry = brandEffectEntries.find((entry) => String(entry?.id) === String(slide.linkedRoundItemId || '')) || null;
                      const linkedBrandFloatingEffect = linkedBrandEffectEntry?.floatingEffect || null;
                      const linkedBrandDepthEffect = linkedBrandEffectEntry?.depthEffect || null;
                      const linkedBrandPreviewImageClass = linkedBrandEffectEntry?.headerImageFit === 'cover'
                        ? 'w-full h-full object-cover'
                        : 'w-full h-full object-contain object-top';
                      const linkedBrandFloatingMediaType = linkedBrandFloatingEffect?.mediaType === 'video' ? 'video' : 'image';
                      const linkedBrandFloatingImageUrl = resolveImageUrl(linkedBrandFloatingEffect?.image || linkedBrandEffectEntry?.headerImage || linkedBrandEffectEntry?.image || '');
                      const linkedBrandFloatingMobileImageUrl = resolveImageUrl(linkedBrandFloatingEffect?.mobileImage || '');
                      const linkedBrandFloatingVideoUrl = resolveImageUrl(linkedBrandFloatingEffect?.videoUrl || '');
                      const linkedBrandFloatingMobileVideoUrl = resolveImageUrl(linkedBrandFloatingEffect?.mobileVideoUrl || '');
                      const linkedBrandFloatingPosterUrl = resolveImageUrl(linkedBrandFloatingEffect?.posterUrl || linkedBrandFloatingEffect?.image || linkedBrandEffectEntry?.headerImage || linkedBrandEffectEntry?.image || '');
                      const linkedBrandFloatingMobilePosterUrl = resolveImageUrl(linkedBrandFloatingEffect?.mobilePosterUrl || linkedBrandFloatingEffect?.mobileImage || '');
                      const hasLinkedBrandFloatingPreviewMedia = linkedBrandFloatingMediaType === 'video'
                        ? Boolean(linkedBrandFloatingVideoUrl || linkedBrandFloatingPosterUrl)
                        : Boolean(linkedBrandFloatingImageUrl);
                      const linkedBrandDepthFrontMediaType = linkedBrandDepthEffect?.frontMediaType === 'video' ? 'video' : 'image';
                      const linkedBrandDepthBackMediaType = linkedBrandDepthEffect?.backMediaType === 'video' ? 'video' : 'image';
                      const linkedBrandDepthFrontImageUrl = resolveImageUrl(linkedBrandDepthEffect?.frontImage || linkedBrandEffectEntry?.image || '');
                      const linkedBrandDepthFrontMobileImageUrl = resolveImageUrl(linkedBrandDepthEffect?.frontMobileImage || '');
                      const linkedBrandDepthFrontVideoUrl = resolveImageUrl(linkedBrandDepthEffect?.frontVideoUrl || '');
                      const linkedBrandDepthFrontMobileVideoUrl = resolveImageUrl(linkedBrandDepthEffect?.frontMobileVideoUrl || '');
                      const linkedBrandDepthFrontPosterUrl = resolveImageUrl(linkedBrandDepthEffect?.frontPosterUrl || linkedBrandDepthEffect?.frontImage || linkedBrandEffectEntry?.image || '');
                      const linkedBrandDepthFrontMobilePosterUrl = resolveImageUrl(linkedBrandDepthEffect?.frontMobilePosterUrl || linkedBrandDepthEffect?.frontMobileImage || '');
                      const linkedBrandDepthBackImageUrl = resolveImageUrl(linkedBrandDepthEffect?.backImage || linkedBrandDepthEffect?.frontImage || linkedBrandEffectEntry?.image || '');
                      const linkedBrandDepthBackMobileImageUrl = resolveImageUrl(linkedBrandDepthEffect?.backMobileImage || '');
                      const linkedBrandDepthBackVideoUrl = resolveImageUrl(linkedBrandDepthEffect?.backVideoUrl || '');
                      const linkedBrandDepthBackMobileVideoUrl = resolveImageUrl(linkedBrandDepthEffect?.backMobileVideoUrl || '');
                      const linkedBrandDepthBackPosterUrl = resolveImageUrl(linkedBrandDepthEffect?.backPosterUrl || linkedBrandDepthEffect?.backImage || linkedBrandDepthEffect?.frontImage || linkedBrandEffectEntry?.image || '');
                      const linkedBrandDepthBackMobilePosterUrl = resolveImageUrl(linkedBrandDepthEffect?.backMobilePosterUrl || linkedBrandDepthEffect?.backMobileImage || '');
                      const hasLinkedBrandDepthPreviewMedia = (
                        (linkedBrandDepthFrontMediaType === 'video' ? Boolean(linkedBrandDepthFrontVideoUrl || linkedBrandDepthFrontPosterUrl) : Boolean(linkedBrandDepthFrontImageUrl))
                        || (linkedBrandDepthBackMediaType === 'video' ? Boolean(linkedBrandDepthBackVideoUrl || linkedBrandDepthBackPosterUrl) : Boolean(linkedBrandDepthBackImageUrl))
                      );
                      const shouldShowLinkedBrandFloatingPreview = linkedBrandFloatingEffect?.enabled === true && hasLinkedBrandFloatingPreviewMedia;
                      const shouldShowLinkedBrandDepthPreview = !shouldShowLinkedBrandFloatingPreview && linkedBrandDepthEffect?.enabled === true && hasLinkedBrandDepthPreviewMedia;
                      const isSlideExpanded = expandedBrandSlides[slide.id];
                      const toggleSlide = () => setExpandedBrandSlides(prev => ({ ...prev, [slide.id]: !prev[slide.id] }));
                      
                      return (
                      <div key={slide.id} className="rounded-lg border border-gray-200 bg-white dark:bg-gray-950 dark:border-gray-800 overflow-hidden">
                        <button
                          type="button"
                          onClick={toggleSlide}
                          className="w-full flex items-center justify-between p-3 text-left bg-gray-50 hover:bg-gray-100 dark:bg-gray-900/50 dark:hover:bg-gray-900 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {effectiveSlideImage ? (
                              <img
                                src={resolveImageUrl(effectiveSlideImage)}
                                alt=""
                                className="w-8 h-8 object-contain rounded bg-white dark:bg-gray-800"
                              />
                            ) : (
                              <div className="w-8 h-8 rounded bg-gray-200 dark:bg-gray-800 flex items-center justify-center flex-shrink-0">
                                <ImageIcon className="w-4 h-4 text-gray-400" />
                              </div>
                            )}
                            <span className="block truncate text-sm font-bold text-gray-800 dark:text-gray-100">
                              {effectiveSlideName || `Marca ${slideIndex + 1}`}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeBrandSlide(item.id, slide.id);
                              }}
                              className="text-red-500 hover:bg-red-50 hover:text-red-600 h-8 w-8"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                            <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${isSlideExpanded ? 'rotate-180' : ''}`} />
                          </div>
                        </button>
                        
                        {isSlideExpanded && (
                          <div className="p-3 border-t border-gray-200 dark:border-gray-800">
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-[11px] font-semibold text-gray-500 mb-1 dark:text-gray-400">Texto alternativo da imagem</label>
                                <input
                                  type="text"
                                  value={effectiveSlideAlt}
                                  onChange={(e) => updateBrandSlide(item.id, slide.id, { alt: e.target.value })}
                                  readOnly={isSlideLinkedToRegisteredBrand}
                                  className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                  placeholder={`Marca ${slideIndex + 1}`}
                                />
                                {isSlideLinkedToRegisteredBrand ? (
                                  <p className="mt-1 text-[10px] text-green-700 dark:text-green-300">
                                    Sincronizado automaticamente com a marca cadastrada.
                                  </p>
                                ) : null}
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold text-gray-500 mb-1 dark:text-gray-400">Título exibido abaixo da imagem</label>
                                <input
                                  type="text"
                                  value={effectiveSlideName}
                                  onChange={(e) => updateBrandSlide(item.id, slide.id, { label: e.target.value })}
                                  readOnly={isSlideLinkedToRegisteredBrand}
                                  className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                  placeholder={`Ex.: Categoria ${slideIndex + 1}`}
                                />
                                {isSlideLinkedToRegisteredBrand ? (
                                  <p className="mt-1 text-[10px] text-green-700 dark:text-green-300">
                                    O nome acompanha o cadastro da marca em tempo de edicao.
                                  </p>
                                ) : null}
                              </div>
                              <div className="flex items-end justify-start gap-2">
                                <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition border bg-gradient-to-r from-theme-primary/5 to-white text-theme-primary-dark dark:from-theme-primary-dark/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark/30 ${(uploadingId === `${item.id}:${slide.id}` || isSlideLinkedToRegisteredBrand) ? 'opacity-60 pointer-events-none cursor-not-allowed' : 'cursor-pointer hover:from-theme-primary/10 hover:to-white hover:border-theme-primary/30'}`}>
                                  <Upload className="w-3.5 h-3.5" />
                                  {isSlideLinkedToRegisteredBrand ? 'Imagem vinculada ao cadastro' : (uploadingId === `${item.id}:${slide.id}` ? 'Enviando...' : 'Selecionar imagem')}
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    disabled={isSlideLinkedToRegisteredBrand}
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      uploadBrandSlideImage(item.id, slide.id, file);
                                      e.target.value = '';
                                    }}
                                  />
                                </label>
                              </div>
                            </div>
                            {effectiveSlideImage ? (
                              <div className="mt-2 p-2 rounded-lg border bg-gray-50 dark:bg-gray-900 dark:border-gray-800">
                                <img
                                  src={resolveImageUrl(effectiveSlideImage)}
                                  alt={effectiveSlideAlt || `Marca ${slideIndex + 1}`}
                                  className="w-full object-contain"
                                  style={{ height: `${brandCarousel.logoHeight}px` }}
                                />
                              </div>
                            ) : null}
                        <div className="mt-3 rounded-lg border border-theme-primary/15 bg-theme-primary/[0.03] p-3 dark:border-theme-primary/20 dark:bg-theme-primary/[0.08]">
                          <label className="block text-[11px] font-semibold text-gray-600 mb-1 dark:text-gray-300">
                            Efeito do topo ao abrir esta marca
                          </label>
                          <select
                            value={slide.linkedRoundItemId || ''}
                            onChange={(e) => updateBrandSlide(item.id, slide.id, { linkedRoundItemId: e.target.value })}
                            className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                          >
                            <option value="">Sem efeito vinculado</option>
                            {brandEffectLinkOptions.map((option) => (
                              <option key={`${slide.id}-${option.value}`} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                          <p className="mt-2 text-[11px] leading-relaxed text-gray-500 dark:text-gray-400">
                            Ao clicar nesta marca, a vitrine usa a animacao da opcao escolhida em `Imagens redondas/retangulares` no topo da pagina.
                          </p>
                          {brandEffectLinkOptions.length === 0 ? (
                            <p className="mt-2 text-[11px] text-amber-600 dark:text-amber-400">
                              Nenhuma opcao com profundidade ou animacao flutuante ativa foi encontrada para esta vitrine.
                            </p>
                          ) : null}
                          {linkedBrandEffectEntry ? (
                            <div className="mt-3 rounded-lg border border-gray-200 bg-white/80 p-2 dark:border-gray-800 dark:bg-gray-950/70">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-[11px] font-semibold text-gray-600 dark:text-gray-300">Mini previa do efeito vinculado</p>
                                <span className="text-[10px] text-theme-primary">
                                  {String(linkedBrandEffectEntry.label || linkedBrandEffectEntry.alt || 'Opcao vinculada').trim()}
                                </span>
                              </div>
                              {shouldShowLinkedBrandFloatingPreview ? (
                                <div className="mt-2 overflow-hidden rounded-xl border border-gray-200 bg-[radial-gradient(circle_at_center,_rgba(255,255,255,0.98)_0%,_rgba(247,244,255,0.92)_55%,_rgba(241,235,255,0.88)_100%)] dark:border-gray-800 dark:bg-[radial-gradient(circle_at_center,_rgba(17,24,39,0.96)_0%,_rgba(31,41,55,0.94)_55%,_rgba(15,23,42,0.96)_100%)]" style={{ height: '110px' }}>
                                  <div className="w-full bg-transparent relative overflow-visible h-full">
                                    <div className="relative h-full w-full max-w-full flex justify-center items-start">
                                      <div className="absolute inset-0 isolate flex items-start justify-center overflow-visible">
                                        <div className="relative h-full w-full isolate overflow-visible">
                                          <ShowcaseFloatingImageEffect
                                            key={`brand-linked-floating-preview-${slide.id}-${linkedBrandEffectEntry.id}`}
                                            mediaType={linkedBrandFloatingMediaType}
                                            image={linkedBrandFloatingImageUrl}
                                            mobileImage={linkedBrandFloatingMobileImageUrl}
                                            videoUrl={linkedBrandFloatingVideoUrl}
                                            mobileVideoUrl={linkedBrandFloatingMobileVideoUrl}
                                            posterUrl={linkedBrandFloatingPosterUrl}
                                            mobilePosterUrl={linkedBrandFloatingMobilePosterUrl}
                                            alt={linkedBrandEffectEntry.headerImageAlt || linkedBrandEffectEntry.alt || linkedBrandEffectEntry.label || `Marca ${slideIndex + 1}`}
                                            lockScaleEnabled={linkedBrandFloatingEffect?.lockScaleEnabled === true}
                                            alignX={linkedBrandFloatingEffect?.alignX}
                                            alignY={linkedBrandFloatingEffect?.alignY}
                                            offsetXPx={linkedBrandFloatingEffect?.offsetXPx}
                                            offsetYPx={linkedBrandFloatingEffect?.offsetYPx}
                                            imageClassName={linkedBrandPreviewImageClass}
                                            durationMs={linkedBrandFloatingEffect?.durationMs}
                                            displayDelayMs={linkedBrandFloatingEffect?.displayDelayMs}
                                            translateXPx={linkedBrandFloatingEffect?.translateXPx}
                                            translateYPx={linkedBrandFloatingEffect?.translateYPx}
                                            rotationDeg={linkedBrandFloatingEffect?.rotationDeg}
                                            scalePercent={linkedBrandFloatingEffect?.scalePercent}
                                            blurPx={linkedBrandFloatingEffect?.blurPx}
                                            complexMovementEnabled={linkedBrandFloatingEffect?.complexMovementEnabled === true}
                                            paused={false}
                                          />
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              ) : shouldShowLinkedBrandDepthPreview ? (
                                <div className="mt-2 overflow-hidden rounded-xl border border-gray-200 bg-[radial-gradient(circle_at_center,_rgba(255,255,255,0.98)_0%,_rgba(247,244,255,0.92)_55%,_rgba(241,235,255,0.88)_100%)] dark:border-gray-800 dark:bg-[radial-gradient(circle_at_center,_rgba(17,24,39,0.96)_0%,_rgba(31,41,55,0.94)_55%,_rgba(15,23,42,0.96)_100%)]" style={{ height: '110px' }}>
                                  <ShowcaseDepthImageEffect
                                    key={`brand-linked-depth-preview-${slide.id}-${linkedBrandEffectEntry.id}`}
                                    frontMediaType={linkedBrandDepthFrontMediaType}
                                    frontImage={linkedBrandDepthFrontImageUrl}
                                    frontMobileImage={linkedBrandDepthFrontMobileImageUrl}
                                    frontVideoUrl={linkedBrandDepthFrontVideoUrl}
                                    frontMobileVideoUrl={linkedBrandDepthFrontMobileVideoUrl}
                                    frontPosterUrl={linkedBrandDepthFrontPosterUrl}
                                    frontMobilePosterUrl={linkedBrandDepthFrontMobilePosterUrl}
                                    backMediaType={linkedBrandDepthBackMediaType}
                                    backImage={linkedBrandDepthBackImageUrl}
                                    backMobileImage={linkedBrandDepthBackMobileImageUrl}
                                    backVideoUrl={linkedBrandDepthBackVideoUrl}
                                    backMobileVideoUrl={linkedBrandDepthBackMobileVideoUrl}
                                    backPosterUrl={linkedBrandDepthBackPosterUrl}
                                    backMobilePosterUrl={linkedBrandDepthBackMobilePosterUrl}
                                    fallbackImage={linkedBrandEffectEntry.image ? resolveImageUrl(linkedBrandEffectEntry.image) : ''}
                                    alt={linkedBrandEffectEntry.headerImageAlt || linkedBrandEffectEntry.alt || linkedBrandEffectEntry.label || `Marca ${slideIndex + 1}`}
                                    lockScaleEnabled={linkedBrandDepthEffect?.lockScaleEnabled !== false}
                                    alignX={linkedBrandDepthEffect?.alignX}
                                    alignY={linkedBrandDepthEffect?.alignY}
                                    offsetXPx={linkedBrandDepthEffect?.offsetXPx}
                                    offsetYPx={linkedBrandDepthEffect?.offsetYPx}
                                    imageClassName={linkedBrandDepthEffect?.fillScreenWidth === true ? 'w-full h-full object-contain object-top' : linkedBrandPreviewImageClass}
                                    durationMs={linkedBrandDepthEffect?.durationMs}
                                    delayMs={linkedBrandDepthEffect?.delayMs}
                                    distancePx={linkedBrandDepthEffect?.distancePx}
                                    backOffsetXPx={linkedBrandDepthEffect?.backOffsetXPx}
                                    backOffsetYPx={linkedBrandDepthEffect?.backOffsetYPx}
                                    backTravelXPx={linkedBrandDepthEffect?.backTravelXPx}
                                    backTravelYPx={linkedBrandDepthEffect?.backTravelYPx}
                                    backScalePercent={linkedBrandDepthEffect?.backScalePercent}
                                    backRotationDeg={linkedBrandDepthEffect?.backRotationDeg}
                                    backBlurPx={linkedBrandDepthEffect?.backBlurPx}
                                    backOpacity={(Number(linkedBrandDepthEffect?.backOpacityPercent) || ROUND_DEPTH_BACK_OPACITY_FALLBACK) / 100}
                                    paused={false}
                                  />
                                </div>
                              ) : (
                                <div className="mt-2 rounded-lg border border-dashed border-gray-200 bg-white/70 p-2 text-[11px] text-gray-500 dark:border-gray-800 dark:bg-gray-950/40 dark:text-gray-400">
                                  A opcao vinculada existe, mas ainda não tem midia suficiente para mostrar a previa.
                                </div>
                              )}
                            </div>
                          ) : null}
                        </div>
                        <div className="mt-3 rounded-lg border border-gray-200 bg-white/70 dark:bg-gray-900/70 dark:border-gray-800">
                          <button
                            type="button"
                            onClick={() => toggleBrandProductsPanel(slide.id)}
                            className="w-full flex items-center justify-between px-3 py-2 text-left"
                          >
                            <span className="text-xs font-bold text-gray-600 dark:text-gray-300">
                              Produtos da imagem ({(slide.productIds || []).length} selecionados)
                            </span>
                            <span className="text-sm font-semibold text-green-700 dark:text-green-300">
                              {expandedBrandProducts[slide.id] ? 'Ocultar' : 'Mostrar'}
                            </span>
                          </button>
                          {expandedBrandProducts[slide.id] ? (
                            <div className="p-3 border-t border-gray-200 dark:border-gray-800">
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                                <div className="relative">
                                  <input
                                    type="text"
                                    value={searchByBrandSlide[slide.id] || ''}
                                    onChange={(e) => setSearchByBrandSlide((prev) => ({ ...prev, [slide.id]: e.target.value }))}
                                    placeholder="Buscar por nome, SKU ou marca..."
                                    className="w-full p-2 pr-9 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                  />
                                  {searchByBrandSlide[slide.id] ? (
                                    <button
                                      type="button"
                                      onClick={() => setSearchByBrandSlide((prev) => ({ ...prev, [slide.id]: '' }))}
                                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800 dark:hover:text-gray-200"
                                      aria-label="Limpar busca de produtos da marca"
                                      title="Limpar"
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  ) : null}
                                </div>
                                <select
                                  value={categoryFilterByBrandSlide[slide.id] || ''}
                                  onChange={(e) => setCategoryFilterByBrandSlide((prev) => ({ ...prev, [slide.id]: e.target.value }))}
                                  className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                >
                                  <option value="">Todas as categorias</option>
                                  {categoryOptions.map((category) => (
                                    <option key={`${slide.id}-${category}`} value={category}>{category}</option>
                                  ))}
                                </select>
                                <select
                                  value={brandFilterByBrandSlide[slide.id] || ''}
                                  onChange={(e) => setBrandFilterByBrandSlide((prev) => ({ ...prev, [slide.id]: e.target.value }))}
                                  className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                >
                                  <option value="">Todas as marcas</option>
                                  {brandOptions.map((brand) => (
                                    <option key={`${slide.id}-${brand}`} value={brand}>{brand}</option>
                                  ))}
                                </select>
                              </div>
                              {(() => {
                                const filteredProducts = getFilteredProductsForBrandSlide(slide.id);
                                const selectedSet = new Set((slide.productIds || []).map(String));
                                const filteredIds = filteredProducts.map((product) => String(product.id));
                                const allFilteredSelected = filteredIds.length > 0 && filteredIds.every((id) => selectedSet.has(id));
                                return (
                                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden dark:bg-gray-900 dark:border-gray-800">
                                    <table className="w-full">
                                      <thead className="bg-gray-50 text-left dark:bg-gray-950">
                                        <tr>
                                          <th className="p-4 w-10">
                                            <input
                                              type="checkbox"
                                              checked={allFilteredSelected}
                                              onChange={(e) => toggleAllFilteredBrandSlideProducts(item.id, slide.id, e.target.checked)}
                                              className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer dark:border-gray-700 dark:bg-gray-900"
                                            />
                                          </th>
                                          <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300">Produto</th>
                                          <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300">Categoria</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                        {filteredProducts.map((product) => {
                                          const checked = selectedSet.has(String(product.id));
                                          return (
                                            <tr key={`${slide.id}-${product.id}`} className="hover:bg-gray-50 dark:hover:bg-gray-900/60">
                                              <td className="p-4 w-10">
                                                <input
                                                  type="checkbox"
                                                  checked={checked}
                                                  onChange={(e) => toggleBrandSlideProductSelection(item.id, slide.id, product.id, e.target.checked)}
                                                  className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer dark:border-gray-700 dark:bg-gray-900"
                                                />
                                              </td>
                                              <td className="p-4">
                                                <div className="flex items-center gap-3">
                                                  <div className="w-12 h-12 bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center dark:bg-gray-800">
                                                    {product.imageThumb ? (
                                                      <img
                                                        src={resolveImageUrl(product.imageThumb)}
                                                        alt={product.name}
                                                        className="w-full h-full object-cover"
                                                        loading="lazy"
                                                      />
                                                    ) : (
                                                      <Package className="w-5 h-5 text-gray-400" />
                                                    )}
                                                  </div>
                                                  <div>
                                                    <div className="flex items-center gap-2">
                                                      <p className="font-bold text-gray-800 dark:text-gray-100">{product.name}</p>
                                                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border uppercase ${product.isActive ? 'bg-green-100 text-green-700 border-green-200' : 'bg-gray-100 text-gray-700 border-gray-200'}`}>
                                                        {product.isActive ? 'ATIVO' : 'INATIVO'}
                                                      </span>
                                                    </div>
                                                    {product.sku ? (
                                                      <p className="text-xs text-gray-500 dark:text-gray-400">SKU: {product.sku}</p>
                                                    ) : null}
                                                  </div>
                                                </div>
                                              </td>
                                              <td className="p-4 text-gray-600 dark:text-gray-300">{product.category || '-'}</td>
                                            </tr>
                                          );
                                        })}
                                        {filteredProducts.length === 0 ? (
                                          <tr>
                                            <td colSpan={3} className="p-6 text-center text-sm text-gray-500 dark:text-gray-400">
                                              Nenhum produto encontrado com os filtros atuais.
                                            </td>
                                          </tr>
                                        ) : null}
                                      </tbody>
                                    </table>
                                  </div>
                                );
                              })()}
                            </div>
                          ) : null}
                        </div>
                          </div>
                        )}
                      </div>
                    );})}
                    {brandCarousel.slides.length === 0 ? (
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Nenhuma imagem de marca adicionada.
                      </p>
                    ) : null}
                  </div>
                </div>
                <div className="mt-4 lg:col-span-2 rounded-xl border border-dashed border-gray-200 p-3 bg-white/60 dark:bg-gray-900 dark:border-gray-800">
                  <label className="mb-3 block text-sm font-black uppercase tracking-[0.14em] text-gray-800 dark:text-gray-100">
                    Imagem de Título da Página da Vitrine
                  </label>
                  <div className="mb-3 rounded-xl border border-indigo-200 bg-indigo-50/90 px-3 py-2 text-xs font-semibold text-indigo-800 dark:border-indigo-900/50 dark:bg-indigo-950/30 dark:text-indigo-200">
                    Esta imagem aparece na nova pagina que sera aberta depois de clicar no banner do produto.
                  </div>
                  <input
                    type="text"
                    value={item.titleImageAlt}
                    onChange={(e) => updateItem(item.id, { titleImageAlt: e.target.value })}
                    className="w-full p-2 mb-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    placeholder="Texto alternativo da imagem de título"
                  />
                  <div className="flex items-center gap-3">
                    <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/5 to-white text-theme-primary-dark dark:from-theme-primary-dark/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark/30 ${uploadingId === item.id ? 'opacity-60 pointer-events-none' : 'hover:from-theme-primary/10 hover:to-white hover:border-theme-primary/30'}`}>
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingId === item.id ? 'Enviando...' : 'Selecionar'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          uploadImage(item.id, file, 'titleImage');
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {item.titleImage ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeImage(item.id, 'titleImage')}
                        className="text-red-500 hover:bg-red-50 hover:text-red-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </Button>
                    ) : null}
                  </div>
                  {item.titleImage ? (
                    <div className="mt-2 p-3 rounded-lg bg-white border dark:bg-gray-900 dark:border-gray-800">
                      <img
                        src={resolveImageUrl(item.titleImage)}
                        alt={item.titleImageAlt || item.name || 'Título da vitrine'}
                        className="w-full max-h-56 object-contain rounded-md"
                      />
                    </div>
                  ) : null}
                  {!brandCarousel.enabled ? (
                  <div className="mt-4 rounded-xl border border-gray-200 bg-white/70 dark:bg-gray-900/70 dark:border-gray-800">
                    <button
                      type="button"
                      onClick={() => toggleProductsPanel(item.id)}
                      className="w-full flex items-center justify-between px-3 py-2 text-left"
                    >
                      {(() => {
                        const selectedRefs = normalizeShowcaseProductRefs(item.productRefs, item.productIds);
                        const ecommerceCount = selectedRefs.filter((ref) => String(ref).startsWith(`${SHOWCASE_PRODUCT_SOURCE_ECOMMERCE}:`)).length;
                        const artisanCount = selectedRefs.filter((ref) => String(ref).startsWith(`${SHOWCASE_PRODUCT_SOURCE_ARTISAN}:`)).length;
                        return (
                          <>
                            <span className="text-xs font-bold text-gray-600 dark:text-gray-300">
                              Produtos da Vitrine ({selectedRefs.length} selecionados)
                            </span>
                            <span className="text-right text-[11px] font-semibold text-green-700 dark:text-green-300">
                              {artisanCount > 0 || ecommerceCount > 0 ? `${ecommerceCount} e-commerce • ${artisanCount} artesãos` : null}
                              <span className="ml-2 text-sm">{expandedProductsByShowcase[item.id] ? 'Ocultar' : 'Mostrar'}</span>
                            </span>
                          </>
                        );
                      })()}
                    </button>
                    {expandedProductsByShowcase[item.id] ? (
                    <div className="p-3 border-t border-gray-200 dark:border-gray-800">
                      {(() => {
                        const currentSource = getCurrentShowcaseSource(item.id);
                        const filteredProducts = getFilteredProducts(item.id);
                        const selectedRefs = normalizeShowcaseProductRefs(item.productRefs, item.productIds);
                        const selectedSet = new Set(selectedRefs);
                        const filteredRefs = filteredProducts.map((product) => buildShowcaseProductRef(currentSource, product.id));
                        const allFilteredSelected = filteredRefs.length > 0 && filteredRefs.every((ref) => selectedSet.has(ref));
                        const sourceCategoryOptions = categoryOptions[currentSource] || [];
                        const isArtisanSource = currentSource === SHOWCASE_PRODUCT_SOURCE_ARTISAN;

                        return (
                          <>
                      <div className={`grid grid-cols-1 gap-3 mb-3 ${isArtisanSource ? 'md:grid-cols-3' : 'md:grid-cols-4'}`}>
                        <select
                          value={currentSource}
                          onChange={(e) => {
                            const nextSource = e.target.value === SHOWCASE_PRODUCT_SOURCE_ARTISAN
                              ? SHOWCASE_PRODUCT_SOURCE_ARTISAN
                              : SHOWCASE_PRODUCT_SOURCE_ECOMMERCE;
                            setSourceFilterByShowcase((prev) => ({ ...prev, [item.id]: nextSource }));
                            setCategoryFilterByShowcase((prev) => ({ ...prev, [item.id]: '' }));
                            setBrandFilterByShowcase((prev) => ({ ...prev, [item.id]: '' }));
                          }}
                          className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        >
                          <option value={SHOWCASE_PRODUCT_SOURCE_ECOMMERCE}>Produtos do e-commerce</option>
                          <option value={SHOWCASE_PRODUCT_SOURCE_ARTISAN}>Produtos dos artesãos</option>
                        </select>
                        <div className="relative">
                          <input
                            type="text"
                            value={searchByShowcase[item.id] || ''}
                            onChange={(e) => setSearchByShowcase((prev) => ({ ...prev, [item.id]: e.target.value }))}
                            placeholder={isArtisanSource ? 'Buscar por nome ou artesão...' : 'Buscar por nome, SKU ou marca...'}
                            className="w-full p-2 pr-9 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                          />
                          {searchByShowcase[item.id] ? (
                            <button
                              type="button"
                              onClick={() => setSearchByShowcase((prev) => ({ ...prev, [item.id]: '' }))}
                              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800 dark:hover:text-gray-200"
                              aria-label="Limpar busca de produtos da vitrine"
                              title="Limpar"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          ) : null}
                        </div>
                        <select
                          value={categoryFilterByShowcase[item.id] || ''}
                          onChange={(e) => setCategoryFilterByShowcase((prev) => ({ ...prev, [item.id]: e.target.value }))}
                          className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        >
                          <option value="">Todas as categorias</option>
                          {sourceCategoryOptions.map((category) => (
                            <option key={category} value={category}>{category}</option>
                          ))}
                        </select>
                        {!isArtisanSource ? (
                          <select
                            value={brandFilterByShowcase[item.id] || ''}
                            onChange={(e) => setBrandFilterByShowcase((prev) => ({ ...prev, [item.id]: e.target.value }))}
                            className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                          >
                            <option value="">Todas as marcas</option>
                            {brandOptions.map((brand) => (
                              <option key={`${item.id}-${brand}`} value={brand}>{brand}</option>
                            ))}
                          </select>
                        ) : (
                          <div className="flex items-center rounded-lg border border-dashed border-gray-300 px-3 text-xs font-medium text-gray-500 dark:border-gray-700 dark:text-gray-400">
                            Filtro de marca indisponível para produtos dos artesãos
                          </div>
                        )}
                      </div>
                          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden dark:bg-gray-900 dark:border-gray-800">
                            <table className="w-full">
                              <thead className="bg-gray-50 text-left dark:bg-gray-950">
                                <tr>
                                  <th className="p-4 w-10">
                                    <input
                                      type="checkbox"
                                      checked={allFilteredSelected}
                                      onChange={(e) => toggleAllFilteredProducts(item.id, e.target.checked)}
                                      className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer dark:border-gray-700 dark:bg-gray-900"
                                    />
                                  </th>
                                  <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300">Produto</th>
                                  <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300">
                                    {isArtisanSource ? 'Artesão' : 'Marca'}
                                  </th>
                                  <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300">Categoria</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                {filteredProducts.map((product) => {
                                  const checked = selectedSet.has(buildShowcaseProductRef(currentSource, product.id));
                                  return (
                                    <tr key={`${item.id}-${product.id}`} className="hover:bg-gray-50 dark:hover:bg-gray-900/60">
                                      <td className="p-4 w-10">
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          onChange={(e) => toggleProductSelection(item.id, product.id, e.target.checked)}
                                          className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer dark:border-gray-700 dark:bg-gray-900"
                                        />
                                      </td>
                                      <td className="p-4">
                                        <div className="flex items-center gap-3">
                                          <div className="w-12 h-12 bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center dark:bg-gray-800">
                                            {product.imageThumb ? (
                                              <img
                                                src={resolveImageUrl(product.imageThumb)}
                                                alt={product.name}
                                                className="w-full h-full object-contain"
                                                loading="lazy"
                                                draggable={false}
                                                onDragStart={(e) => e.preventDefault()}
                                              />
                                            ) : (
                                              <Package className="w-5 h-5 text-gray-400" />
                                            )}
                                          </div>
                                          <div>
                                            <div className="flex items-center gap-2">
                                              <p className="font-bold text-gray-800 dark:text-gray-100">{product.name}</p>
                                              <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border uppercase ${product.isActive ? 'bg-green-100 text-green-700 border-green-200' : 'bg-gray-100 text-gray-700 border-gray-200'}`}>
                                                {product.isActive ? 'ATIVO' : 'INATIVO'}
                                              </span>
                                            </div>
                                            {product.sku ? (
                                              <p className="text-xs text-gray-500 dark:text-gray-400">SKU: {product.sku}</p>
                                            ) : null}
                                          </div>
                                        </div>
                                      </td>
                                      <td className="p-4 text-gray-600 dark:text-gray-300">
                                        {isArtisanSource ? (product.artisanName || '-') : (product.brand || '-')}
                                      </td>
                                      <td className="p-4 text-gray-600 dark:text-gray-300">{product.category || '-'}</td>
                                    </tr>
                                  );
                                })}
                                {filteredProducts.length === 0 ? (
                                  <tr>
                                    <td colSpan={4} className="p-6 text-center text-sm text-gray-500 dark:text-gray-400">
                                      Nenhum produto encontrado com os filtros atuais.
                                    </td>
                                  </tr>
                                ) : null}
                              </tbody>
                            </table>
                          </div>
                          </>
                        );
                      })()}
                    </div>
                    ) : null}
                  </div>
                ) : null}
                </div>
              </div>

              </div>
              ) : null}
            </div>
          );
          })}
          {items.length === 0 ? (
            <p className="text-center text-gray-400 py-4 italic dark:text-gray-500">Nenhuma vitrine configurada.</p>
          ) : null}
        </div>

      </div>

      {confirmDeleteId ? (
        <div className="fixed inset-0 z-[120] bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-6 shadow-2xl dark:bg-gray-900 dark:border-red-900/40">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
              <AlertTriangle className="h-6 w-6 text-red-600 dark:text-red-400" />
            </div>
            <h4 className="text-center text-lg font-bold text-gray-900 dark:text-gray-100">Confirmar exclusão</h4>
            <p className="mt-2 text-center text-sm text-gray-600 dark:text-gray-300">
              Esta vitrine de produtos será removida permanentemente.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setConfirmDeleteId('')}>
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={() => removeItem(confirmDeleteId)}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                Confirmar Exclusão
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default CategoryShowcaseManager;
