import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useData } from '@/context/DataContext';
import { useLocation, useNavigate } from 'react-router-dom';
import { resolveMediaUrl } from '@/lib/mediaUrl';
import useResponsiveViewport from '@/hooks/useResponsiveViewport';

const HeroCarousel = ({ paused, onSelectCategory }) => {
  const { banners, settings } = useData();
  const navigate = useNavigate();
  const location = useLocation();
  const activeSlides = banners.filter(b => b.active).sort((a, b) => {
    const orderA = a.order || 999;
    const orderB = b.order || 999;
    return orderA - orderB;
  });
  
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState(0);
  const [isAutoAdvancePaused, setIsAutoAdvancePaused] = useState(false);
  const isMobileViewport = useResponsiveViewport(767);
  const isNarrowHeaderViewport = useResponsiveViewport(1023);
  const dragLockRef = useRef(false);
  const videoRefs = useRef({});
  const controlsOffsetYSource = settings?.homeButtonsEffects?.heroCarouselControlsOffsetY ?? settings?.heroCarouselControlsOffsetY;
  const controlsOffsetY = Number.isFinite(Number(controlsOffsetYSource))
    ? Math.max(5, Math.min(95, Number(controlsOffsetYSource)))
    : 50;
  const desktopHeightSource = settings?.homeButtonsEffects?.heroCarouselHeightDesktop;
  const mobileHeightSource = settings?.homeButtonsEffects?.heroCarouselHeightMobile;
  const desktopHeightPx = Number.isFinite(Number(desktopHeightSource))
    ? Math.max(220, Number(desktopHeightSource))
    : 520;
  const mobileHeightPx = Number.isFinite(Number(mobileHeightSource))
    ? Math.max(140, Number(mobileHeightSource))
    : 280;
  const topBarConfig = settings?.topBarItems;
  const resolvedTopBar = Array.isArray(topBarConfig)
    ? {
        enabled: true,
        items: topBarConfig,
        background: null,
        heightPx: 40
      }
    : (topBarConfig && typeof topBarConfig === 'object')
      ? {
          enabled: topBarConfig.enabled !== false,
          items: Array.isArray(topBarConfig.items) ? topBarConfig.items : [],
          background: topBarConfig.background || null,
          heightPx: Number.isFinite(Number(topBarConfig.heightPx)) ? Number(topBarConfig.heightPx) : 40
        }
      : null;
  const topBarBackground = resolvedTopBar?.background;
  const topBarHasSlides = Array.isArray(topBarBackground?.slides)
    ? topBarBackground.slides.some((slide) => String(slide?.image || '').trim())
    : false;
  const topBarHasImageFallback = String(topBarBackground?.image || '').trim().length > 0;
  const topBarShowsWhenEmpty = Boolean(topBarBackground?.showWhenEmpty);
  const topBarHasRenderableContent = Boolean(
    resolvedTopBar
    && resolvedTopBar.enabled !== false
    && (
      resolvedTopBar.items.length > 0
      || ((topBarHasSlides || topBarHasImageFallback) && topBarShowsWhenEmpty)
    )
  );
  const desktopBelowTopBarEnabled = Boolean(settings?.homeButtonsEffects?.heroCarouselDesktopBelowTopBar);
  const mobileBelowTopBarEnabled = Boolean(settings?.homeButtonsEffects?.heroCarouselMobileBelowTopBar);
  const transparentHeaderOverCarouselEnabled = Boolean(settings?.homeButtonsEffects?.transparentHeaderOverCarousel);
  const heroTopBarOffsetPx = transparentHeaderOverCarouselEnabled && topBarHasRenderableContent && !isNarrowHeaderViewport
    ? (desktopBelowTopBarEnabled ? Math.max(24, Number(resolvedTopBar?.heightPx) || 40) : 0)
    : 0;

  useEffect(() => {
    if (paused || isAutoAdvancePaused || activeSlides.length === 0) return;
    
    const currentSlideData = activeSlides[current];
    const duration = currentSlideData?.duration 
      ? currentSlideData.duration * 1000 
      : 5000;

    const timer = setInterval(() => {
      nextSlide();
    }, duration);
    
    return () => clearInterval(timer);
  }, [current, paused, isAutoAdvancePaused, activeSlides.length, activeSlides]);

  // Handle video playback
  useEffect(() => {
    const video = videoRefs.current[current];
    if (!video) return;
    
    if (!paused) {
      // Small timeout ensures the video is ready and rendered before attempting to play
      const timeoutId = setTimeout(() => {
        const playPromise = video.play();
        if (playPromise !== undefined) {
          playPromise.catch(error => {
            console.warn("Autoplay prevented or interrupted:", error);
          });
        }
      }, 50);
      return () => clearTimeout(timeoutId);
    } else {
      video.pause();
    }
  }, [current, paused, activeSlides, isMobileViewport]);

  const nextSlide = () => {
    if (activeSlides.length === 0) return;
    setDirection(1);
    setCurrent((prev) => (prev === activeSlides.length - 1 ? 0 : prev + 1));
  };

  const prevSlide = () => {
    if (activeSlides.length === 0) return;
    setDirection(-1);
    setCurrent((prev) => (prev === 0 ? activeSlides.length - 1 : prev - 1));
  };

  const handleBannerClick = (banner) => {
    if (!banner) return;

    const linkType = banner.linkType || 'none';
    const linkValue = banner.linkValue;

    if (linkType === 'category' && linkValue) {
      if (location.pathname !== '/') {
        navigate('/', { state: { selectCategory: linkValue } });
        return;
      }
      if (onSelectCategory) {
        onSelectCategory(linkValue, false);
        return;
      }
      navigate('/', { state: { selectCategory: linkValue } });
      return;
    }

    if (linkType === 'page' && linkValue) {
      if (linkValue.startsWith('#')) {
        const element = document.querySelector(linkValue);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
        return;
      }
      const target = linkValue.startsWith('/') ? linkValue : `/${linkValue}`;
      if (location.pathname === target) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        navigate(target);
      }
      return;
    }

    if (linkType === 'product' && linkValue) {
      navigate(`/produto/${linkValue}`);
      return;
    }

    if (linkType === 'showcase' && linkValue) {
      navigate(`/vitrine/${encodeURIComponent(linkValue)}`);
      return;
    }

    const legacyLink = banner.link;
    if (!legacyLink) return;
    if (legacyLink.startsWith('#')) {
      const element = document.querySelector(legacyLink);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      window.location.href = legacyLink;
    }
  };

  if (activeSlides.length === 0) return null;

  const currentSlide = activeSlides[current];
  const mobileMediaType = currentSlide?.mobileType || (currentSlide?.mobileVideoUrl ? 'video' : 'image');
  const useMobileVideo = Boolean(isMobileViewport && mobileMediaType === 'video' && currentSlide?.mobileVideoUrl);
  const useDesktopVideo = Boolean(!useMobileVideo && currentSlide?.type === 'video');
  const shouldRenderVideo = useMobileVideo || useDesktopVideo;
  const activeVideoUrl = useMobileVideo ? currentSlide?.mobileVideoUrl : currentSlide?.videoUrl;
  const activePosterUrl = useMobileVideo
    ? (currentSlide?.mobilePosterUrl || currentSlide?.posterUrl || currentSlide?.mobileImage || currentSlide?.image)
    : (currentSlide?.posterUrl || currentSlide?.image);
  const activeImageUrl = isMobileViewport
    ? (
      currentSlide?.mobileImage
      || (currentSlide?.type === 'video' ? (currentSlide?.posterUrl || currentSlide?.image) : currentSlide?.image)
    )
    : (currentSlide?.type === 'video' ? (currentSlide?.posterUrl || currentSlide?.image) : currentSlide?.image);

  const slideVariants = {
    enter: (direction) => ({
      x: direction > 0 ? '100%' : '-100%',
      opacity: 0
    }),
    center: {
      zIndex: 1,
      x: 0,
      opacity: 1
    },
    exit: (direction) => ({
      zIndex: 0,
      x: direction < 0 ? '100%' : '-100%',
      opacity: 0
    })
  };

  const swipeDistanceThreshold = 120;

  return (
    <section id="home" className="relative overflow-hidden w-full" style={heroTopBarOffsetPx > 0 ? { marginTop: `${heroTopBarOffsetPx}px` } : undefined}>
      <div
        className="relative w-full overflow-hidden shadow-2xl"
        style={{ height: 'auto' }}
      >
        {shouldRenderVideo && activePosterUrl ? (
          <img src={resolveMediaUrl(activePosterUrl)} className="w-full h-auto opacity-0 pointer-events-none block select-none" aria-hidden="true" />
        ) : (
          !shouldRenderVideo && activeImageUrl ? (
            <img src={resolveMediaUrl(activeImageUrl)} className="w-full h-auto opacity-0 pointer-events-none block select-none" aria-hidden="true" />
          ) : (
            <div className="w-full" style={{ paddingTop: '56.25%' }} />
          )
        )}
        <AnimatePresence initial={false} custom={direction}>
          <motion.div
            key={current}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{
              x: { type: "spring", stiffness: 300, damping: 30 },
              opacity: { duration: 0.2 }
            }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={1}
            onDragStart={() => {
              dragLockRef.current = true;
            }}
            onDragEnd={(e, { offset }) => {
              if (offset.x < -swipeDistanceThreshold) {
                nextSlide();
              } else if (offset.x > swipeDistanceThreshold) {
                prevSlide();
              }
              setTimeout(() => {
                dragLockRef.current = false;
              }, 0);
            }}
            onClick={() => {
              if (dragLockRef.current) return;
              handleBannerClick(currentSlide);
            }}
            className="absolute inset-0 w-full h-full cursor-pointer active:cursor-grabbing bg-gray-100 dark:bg-gray-900 select-none"
          >
            {/* Main Content - Centered */}
            <div className="relative w-full h-full flex items-center justify-center z-10">
              {shouldRenderVideo ? (
                <video
                  ref={(el) => (videoRefs.current[current] = el)}
                  src={resolveMediaUrl(activeVideoUrl)}
                  poster={resolveMediaUrl(activePosterUrl)}
                  className="w-full h-full object-cover select-none"
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  onDragStart={(e) => e.preventDefault()}
                />
              ) : (
                <img 
                  src={resolveMediaUrl(activeImageUrl)}
                  alt={currentSlide.title}
                  className="w-full h-full object-cover select-none"
                  draggable={false}
                  onDragStart={(e) => e.preventDefault()}
                  loading="lazy"
                />
              )}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Navigation Buttons */}
        <div className="absolute left-2 md:left-4 z-20" style={{ top: `${controlsOffsetY}%`, transform: 'translateY(-50%)' }}>
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => { e.stopPropagation(); prevSlide(); }}
            className="w-8 h-8 md:w-12 md:h-12 rounded-full bg-white/50 backdrop-blur-sm hover:bg-white/80 shadow-lg text-gray-800 transition-all hover:scale-110"
          >
            <ChevronLeft className="w-4 h-4 md:w-6 md:h-6" />
          </Button>
        </div>
        
        <div className="absolute right-2 md:right-4 z-20" style={{ top: `${controlsOffsetY}%`, transform: 'translateY(-50%)' }}>
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => { e.stopPropagation(); nextSlide(); }}
            className="w-8 h-8 md:w-12 md:h-12 rounded-full bg-white/50 backdrop-blur-sm hover:bg-white/80 shadow-lg text-gray-800 transition-all hover:scale-110"
          >
            <ChevronRight className="w-4 h-4 md:w-6 md:h-6" />
          </Button>
        </div>

        {/* Dots Indicators */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-20">
          {activeSlides.map((_, index) => (
            <button
              key={index}
              onClick={(e) => {
                e.stopPropagation();
                setDirection(index > current ? 1 : -1);
                setCurrent(index);
              }}
              className={`h-2 rounded-full transition-all duration-300 shadow-sm ${
                current === index 
                  ? 'w-8 bg-white' 
                  : 'w-2 bg-white/50 hover:bg-white/80'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsAutoAdvancePaused((prev) => !prev);
          }}
          aria-label={isAutoAdvancePaused ? 'Retomar troca automática do banner' : 'Pausar troca automática do banner'}
          title={isAutoAdvancePaused ? 'Retomar rotação' : 'Pausar rotação'}
          className="absolute bottom-4 right-4 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/25 text-white/80 backdrop-blur-sm transition-all duration-200 hover:bg-black/40 hover:text-white"
        >
          {isAutoAdvancePaused ? (
            <Play className="h-3.5 w-3.5 fill-current" />
          ) : (
            <Pause className="h-3.5 w-3.5" />
          )}
        </button>
      </div>
    </section>
  );
};

export default HeroCarousel;
