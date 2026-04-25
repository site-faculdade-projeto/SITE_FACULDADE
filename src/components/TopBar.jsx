import React, { useEffect, useMemo, useState } from 'react';
import { Truck, CreditCard, Tag, Percent, Star, Heart, Bell, Gift } from 'lucide-react';
import { useData } from '@/context/DataContext';

const ICON_MAP = {
  Truck,
  CreditCard,
  Tag,
  Percent,
  Star,
  Heart,
  Bell,
  Gift
};

const TopBar = () => {
  const { settings } = useData();
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [mobileBreakpointPx, setMobileBreakpointPx] = useState(1023);
  const [scaleViewportBreakpointPx, setScaleViewportBreakpointPx] = useState(1023);
  const [isSmallViewport, setIsSmallViewport] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(max-width: 1023px)').matches;
  });
  const [shouldApplyScaleByViewport, setShouldApplyScaleByViewport] = useState(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia('(max-width: 1023px)').matches;
  });
  const envApiBase = import.meta.env.VITE_API_URL;
  const browserFallbackApiBase = typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:5000`
    : 'http://localhost:5000';
  const apiBase = (envApiBase || browserFallbackApiBase).replace(/\/$/, '');
  const resolveImageUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('data:')) return url;
    if (url.startsWith('/uploads/')) return url;
    if (/^https?:\/\/(localhost|127\.0\.0\.1):5000\/uploads\//.test(url)) {
      return url.replace(/^https?:\/\/(localhost|127\.0\.0\.1):5000/, '');
    }
    const normalizedUrl = url.replace(/^https?:\/\/(localhost|127\.0\.0\.1):5000/, apiBase);
    if (normalizedUrl !== url) return normalizedUrl;
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    return `${apiBase}${url}`;
  };
  const isIconUrl = (value) => {
    if (!value) return false;
    return value.startsWith('http://') || value.startsWith('https://') || value.startsWith('/');
  };
  
  const defaultItems = [
    { icon: 'Truck', text: "Frete Grátis acima de R$ 250 para Sul e Sudeste" },
    { icon: 'Percent', text: "5% OFF no PIX" },
    { icon: 'Tag', text: "10% OFF Cupom: PRIMEIRACOMPRA" },
    { icon: 'CreditCard', text: "Parcelamento até 4x sem juros!" },
  ];

  const defaultBackground = {
    type: 'gradient',
    solid: '#dc2626',
    gradientFrom: '#dc2626',
    gradientTo: '#f97316',
    backgroundFit: 'cover',
    backgroundScale: 100,
    scaleByViewport: false,
    scaleViewportBreakpoint: 1023,
    image: '',
    mobileImage: '',
    mobileBreakpoint: 1023
  };
  const defaultTextColor = '#ffffff';
  const defaultSpeed = 25;
  const defaultIconColor = '#facc15';
  const defaultHeightPx = 40;
  const defaultItemSizePx = 16;
  const defaultTextStyle = {
    fontFamily: '"DM Sans", sans-serif',
    fontSize: 12,
    color: '#ffffff',
    fontWeight: 700,
    italic: false,
    uppercase: true
  };

  const config = settings?.topBarItems;
  const resolved = Array.isArray(config)
    ? {
        enabled: true,
        items: config,
        background: defaultBackground,
        textColor: defaultTextColor,
        textStyle: defaultTextStyle,
        speed: defaultSpeed,
        heightPx: defaultHeightPx,
        itemSizePx: defaultItemSizePx
      }
    : (config && typeof config === 'object')
      ? { 
          enabled: config.enabled !== false, 
          items: Array.isArray(config.items) ? config.items : [], 
          background: {
            ...defaultBackground,
            ...(config.background || {}),
            mobileImage: String(config?.background?.mobileImage || ''),
            mobileBreakpoint: Number.isFinite(Number(config?.background?.mobileBreakpoint))
              ? Number(config.background.mobileBreakpoint)
              : 1023,
            slides: Array.isArray(config?.background?.slides)
              ? config.background.slides
                .map((slide) => ({
                  image: String(slide?.image || ''),
                  link: String(slide?.link || '')
                }))
                .filter((slide) => slide.image)
              : [],
            slideInterval: Number.isFinite(Number(config?.background?.slideInterval))
              ? Number(config.background.slideInterval)
              : 6,
            showWhenEmpty: Boolean(config?.background?.showWhenEmpty)
          },
          textColor: config.textColor || defaultTextColor,
          textStyle: {
            ...defaultTextStyle,
            ...(config.textStyle || {}),
            color: config?.textStyle?.color || config.textColor || defaultTextColor
          },
          speed: Number.isFinite(Number(config.speed)) ? Number(config.speed) : defaultSpeed,
          heightPx: Number.isFinite(Number(config.heightPx)) ? Number(config.heightPx) : defaultHeightPx,
          itemSizePx: Number.isFinite(Number(config.itemSizePx)) ? Number(config.itemSizePx) : defaultItemSizePx
        }
      : null;
  const items = resolved ? resolved.items : defaultItems;
  const background = resolved ? resolved.background : defaultBackground;
  const textColor = resolved ? resolved.textColor : defaultTextColor;
  const textStyle = resolved ? { ...defaultTextStyle, ...(resolved.textStyle || {}) } : defaultTextStyle;
  const speed = resolved ? resolved.speed : defaultSpeed;
  const heightPx = resolved ? resolved.heightPx : defaultHeightPx;
  const itemSizePx = Math.max(10, Math.min(40, Number(resolved?.itemSizePx) || defaultItemSizePx));
  const showWhenEmpty = Boolean(background?.showWhenEmpty);
  const topBarBackgroundFit = ['cover', 'contain', 'auto'].includes(background?.backgroundFit)
    ? background.backgroundFit
    : 'cover';
  const topBarBackgroundScale = Number.isFinite(Number(background?.backgroundScale))
    ? Math.max(50, Math.min(200, Number(background.backgroundScale)))
    : 100;
  const topBarScaleByViewport = Boolean(background?.scaleByViewport);
  const topBarScaleViewportBreakpoint = Number.isFinite(Number(background?.scaleViewportBreakpoint))
    ? Math.max(360, Math.min(3840, Number(background.scaleViewportBreakpoint)))
    : 1023;
  const shouldLockBackgroundWidth = topBarScaleByViewport && !shouldApplyScaleByViewport;
  const effectiveBackgroundScale = topBarScaleByViewport
    ? (shouldApplyScaleByViewport ? topBarBackgroundScale : 100)
    : topBarBackgroundScale;
  const slideInterval = Number.isFinite(Number(background?.slideInterval)) ? Number(background.slideInterval) : 6;
  useEffect(() => {
    const nextBreakpoint = Number.isFinite(Number(background?.mobileBreakpoint))
      ? Math.max(360, Math.min(1920, Number(background.mobileBreakpoint)))
      : 1023;
    setMobileBreakpointPx(nextBreakpoint);
  }, [background?.mobileBreakpoint]);
  useEffect(() => {
    const nextBreakpoint = Number.isFinite(Number(background?.scaleViewportBreakpoint))
      ? Math.max(360, Math.min(3840, Number(background.scaleViewportBreakpoint)))
      : 1023;
    setScaleViewportBreakpointPx(nextBreakpoint);
  }, [background?.scaleViewportBreakpoint]);
  const selectedBackgroundImage = useMemo(() => {
    const mobileImage = String(background?.mobileImage || '').trim();
    if (isSmallViewport && mobileImage) return mobileImage;
    return String(background?.image || '').trim();
  }, [background?.image, background?.mobileImage, isSmallViewport]);
  const slides = useMemo(() => {
    const fromConfig = Array.isArray(background?.slides) ? background.slides : [];
    if (fromConfig.length > 0) {
      return fromConfig.map((slide) => ({ ...slide, image: resolveImageUrl(slide.image) }));
    }
    if (selectedBackgroundImage) {
      return [{ image: resolveImageUrl(selectedBackgroundImage), link: '' }];
    }
    return [];
  }, [background, resolveImageUrl, selectedBackgroundImage]);
  const activeSlide = slides.length > 0 ? slides[activeSlideIndex % slides.length] : null;

  useEffect(() => {
    setActiveSlideIndex(0);
  }, [slides.length]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mediaQuery = window.matchMedia(`(max-width: ${mobileBreakpointPx}px)`);
    const syncViewport = () => setIsSmallViewport(mediaQuery.matches);
    syncViewport();
    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', syncViewport);
      return () => mediaQuery.removeEventListener('change', syncViewport);
    }
    mediaQuery.addListener(syncViewport);
    return () => mediaQuery.removeListener(syncViewport);
  }, [mobileBreakpointPx]);
  useEffect(() => {
    if (!topBarScaleByViewport) {
      setShouldApplyScaleByViewport(true);
      return undefined;
    }
    if (typeof window === 'undefined') return undefined;
    const mediaQuery = window.matchMedia(`(max-width: ${scaleViewportBreakpointPx}px)`);
    const syncViewport = () => setShouldApplyScaleByViewport(mediaQuery.matches);
    syncViewport();
    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', syncViewport);
      return () => mediaQuery.removeEventListener('change', syncViewport);
    }
    mediaQuery.addListener(syncViewport);
    return () => mediaQuery.removeListener(syncViewport);
  }, [topBarScaleByViewport, scaleViewportBreakpointPx]);

  useEffect(() => {
    if (slides.length <= 1) return undefined;
    const intervalMs = Math.max(2, slideInterval) * 1000;
    const timer = window.setInterval(() => {
      setActiveSlideIndex((prev) => (prev + 1) % slides.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [slideInterval, slides.length]);

  let backgroundClassName = 'bg-gradient-to-r from-red-600 to-orange-600';
  const backgroundStyle = {};
  let imageLayerStyle = null;
  if (background?.type === 'solid' && background.solid) {
    backgroundClassName = '';
    backgroundStyle.backgroundColor = background.solid;
  } else if (background?.type === 'gradient') {
    backgroundClassName = '';
    backgroundStyle.backgroundImage = `linear-gradient(90deg, ${background.gradientFrom || '#dc2626'}, ${background.gradientTo || '#f97316'})`;
  } else if ((background?.type === 'image' || background?.type === 'avif') && activeSlide?.image) {
    backgroundClassName = '';
    imageLayerStyle = {
      backgroundImage: `url(${activeSlide.image})`,
      backgroundSize: topBarBackgroundFit,
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
      left: shouldLockBackgroundWidth ? '50%' : 0,
      right: shouldLockBackgroundWidth ? 'auto' : 0,
      width: shouldLockBackgroundWidth ? `${scaleViewportBreakpointPx}px` : 'auto',
      transform: `${shouldLockBackgroundWidth ? 'translateX(-50%) ' : ''}scale(${effectiveBackgroundScale / 100})`,
      transformOrigin: 'center'
    };
  }

  if (resolved && resolved.enabled === false) return null;
  if (items.length === 0 && !((background?.type === 'image' || background?.type === 'avif') && slides.length > 0 && showWhenEmpty)) return null;

  const currentLink = (activeSlide?.link || '').trim();
  const safeLink = /^(https?:\/\/|\/)/.test(currentLink) ? currentLink : '';
  const resolvedHeight = Math.max(24, Number(heightPx) || defaultHeightPx);
  const rootStyle = { ...backgroundStyle, height: `${resolvedHeight}px` };
  const RootTag = safeLink ? 'a' : 'div';
  const rootProps = safeLink ? { href: safeLink } : {};
  const hasItems = items.length > 0;
  const textInlineStyle = {
    color: textStyle.color || textColor,
    fontFamily: textStyle.fontFamily || defaultTextStyle.fontFamily,
    fontSize: `${Math.max(10, Math.min(30, Number(textStyle.fontSize) || 12))}px`,
    fontWeight: Number(textStyle.fontWeight) >= 700 ? 700 : 400,
    fontStyle: textStyle.italic ? 'italic' : 'normal',
    textTransform: textStyle.uppercase !== false ? 'uppercase' : 'none'
  };
  const dotSize = Math.max(4, Math.min(10, Math.round(itemSizePx * 0.38)));

  return (
    <RootTag
      className={`${backgroundClassName} text-white text-xs overflow-hidden relative z-50 block`}
      style={rootStyle}
      {...rootProps}
    >
      {imageLayerStyle ? (
        <div className="absolute top-0 bottom-0 pointer-events-none" style={imageLayerStyle} />
      ) : null}
      {hasItems ? (
        <div className="absolute inset-0 flex items-center">
          <div
            className="flex whitespace-nowrap animate-marquee hover:[animation-play-state:paused] items-center leading-none"
            style={{ animationDuration: `${speed}s` }}
          >
            {[...Array(6)].map((_, i) => (
              <div key={i} className="flex items-center">
                {items.map((item, index) => {
                  const iconType = item.iconType || (isIconUrl(item.iconUrl) || isIconUrl(item.icon) ? 'custom' : 'lucide');
                  const iconUrl = item.iconUrl || (isIconUrl(item.icon) ? item.icon : '');
                  const iconName = isIconUrl(item.icon) ? 'Star' : item.icon;
                  const iconColor = item.iconColor || defaultIconColor;
                  const IconComponent = ICON_MAP[iconName] || Tag;
                  const useCustomIcon = iconType === 'custom' && iconUrl;
                  return (
                    <div key={index} className="flex items-center px-6">
                      {useCustomIcon ? (
                        <img
                          src={resolveImageUrl(iconUrl)}
                          alt=""
                          className="mr-2 object-contain"
                          style={{ width: `${itemSizePx}px`, height: `${itemSizePx}px` }}
                        />
                      ) : (
                        <IconComponent className="mr-2" style={{ color: iconColor, width: `${itemSizePx}px`, height: `${itemSizePx}px` }} />
                      )}
                      <span className="tracking-wide" style={textInlineStyle}>{item.text}</span>
                      <span className="bg-white/30 rounded-full ml-6" style={{ width: `${dotSize}px`, height: `${dotSize}px` }} />
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </RootTag>
  );
};

export default TopBar;
