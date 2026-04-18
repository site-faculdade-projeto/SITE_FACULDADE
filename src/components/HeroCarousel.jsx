import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useData } from '@/context/DataContext';
import { useLocation, useNavigate } from 'react-router-dom';

const HeroCarousel = ({ paused, onSelectCategory }) => {
  const { banners } = useData();
  const navigate = useNavigate();
  const location = useLocation();
  const activeSlides = banners.filter(b => b.active).sort((a, b) => (a.order || 0) - (b.order || 0));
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
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    return `${apiBase}${url}`;
  };
  
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState(0);
  const dragLockRef = useRef(false);
  const videoRefs = useRef({});

  useEffect(() => {
    if (paused || activeSlides.length === 0) return;
    
    const currentSlideData = activeSlides[current];
    const duration = currentSlideData?.duration 
      ? currentSlideData.duration * 1000 
      : 5000;

    const timer = setInterval(() => {
      nextSlide();
    }, duration);
    
    return () => clearInterval(timer);
  }, [current, paused, activeSlides.length, activeSlides]);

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
  }, [current, paused, activeSlides]);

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
        onSelectCategory(linkValue);
        setTimeout(() => {
          const productsSection = document.getElementById('products');
          if (productsSection) {
            productsSection.scrollIntoView({ behavior: 'smooth' });
          }
        }, 50);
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
    <section id="home" className="relative overflow-hidden w-full">
      <div className="relative w-full aspect-[21/7] md:aspect-[24/7] min-h-[250px] md:min-h-[350px] overflow-hidden shadow-2xl">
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
            className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing bg-gray-100 dark:bg-gray-900 select-none"
          >
            {/* Blurred Background Layer - Fills the space */}
            <div className="absolute inset-0 overflow-hidden bg-black/5 dark:bg-black/20">
              <img 
                src={resolveImageUrl(currentSlide.type === 'video' ? currentSlide.posterUrl : currentSlide.image)}
                alt=""
                className="w-full h-full object-cover blur-xl opacity-50 scale-110 select-none"
                draggable={false}
                onDragStart={(e) => e.preventDefault()}
                loading="lazy"
              />
            </div>

            {/* Main Content - Centered */}
            <div className="relative w-full h-full flex items-center justify-center z-10">
              {currentSlide.type === 'video' ? (
                <video
                  ref={(el) => (videoRefs.current[current] = el)}
                  src={resolveImageUrl(currentSlide.videoUrl)}
                  poster={resolveImageUrl(currentSlide.posterUrl)}
                  className="w-full h-full object-contain drop-shadow-xl select-none bg-black/10"
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  onDragStart={(e) => e.preventDefault()}
                />
              ) : (
                <img 
                  src={resolveImageUrl(currentSlide.image)}
                  alt={currentSlide.title}
                  className="w-full h-full object-contain drop-shadow-xl select-none"
                  draggable={false}
                  onDragStart={(e) => e.preventDefault()}
                  loading="lazy"
                />
              )}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Navigation Buttons */}
        <div className="absolute top-1/2 -translate-y-1/2 left-2 md:left-4 z-20">
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => { e.stopPropagation(); prevSlide(); }}
            className="w-8 h-8 md:w-12 md:h-12 rounded-full bg-white/50 backdrop-blur-sm hover:bg-white/80 shadow-lg text-gray-800 transition-all hover:scale-110"
          >
            <ChevronLeft className="w-4 h-4 md:w-6 md:h-6" />
          </Button>
        </div>
        
        <div className="absolute top-1/2 -translate-y-1/2 right-2 md:right-4 z-20">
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
      </div>
    </section>
  );
};

export default HeroCarousel;
