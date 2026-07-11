import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function BackToTop() {
  const [isVisible, setIsVisible] = useState(false);
  const [isUserScrolling, setIsUserScrolling] = useState(false);
  const scrollStopTimeoutRef = useRef(null);
  const hasMountedRef = useRef(false);

  useEffect(() => {
    const toggleVisibility = () => {
      if (window.scrollY > 180) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }

      if (!hasMountedRef.current) {
        hasMountedRef.current = true;
        return;
      }

      setIsUserScrolling(true);
      if (scrollStopTimeoutRef.current) {
        window.clearTimeout(scrollStopTimeoutRef.current);
      }
      scrollStopTimeoutRef.current = window.setTimeout(() => {
        setIsUserScrolling(false);
      }, 180);
    };

    toggleVisibility();
    window.addEventListener('scroll', toggleVisibility, { passive: true });
    return () => {
      window.removeEventListener('scroll', toggleVisibility);
      if (scrollStopTimeoutRef.current) {
        window.clearTimeout(scrollStopTimeoutRef.current);
      }
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 20, x: 0 }}
          animate={{ opacity: isUserScrolling ? 0.88 : 1, y: 0, x: isUserScrolling ? 44 : 0 }}
          exit={{ opacity: 0, y: 20, x: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="fixed z-50 bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(0.35rem,env(safe-area-inset-right))] sm:bottom-6 sm:right-3 lg:bottom-8 lg:right-4"
        >
          <Button
            onClick={scrollToTop}
            size="icon"
            className="rounded-full h-8 w-8 bg-black/25 text-white/80 shadow-none backdrop-blur-sm hover:bg-black/40 hover:text-white"
            title="Voltar ao topo"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </Button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
