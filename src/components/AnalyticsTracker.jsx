import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useCart } from '@/context/CartContext';
import { trackEvent } from '@/lib/analytics';

const AnalyticsTracker = () => {
  const location = useLocation();
  const { cartItemsCount } = useCart();
  const lastPathRef = useRef('');

  useEffect(() => {
    const currentPath = location.pathname;
    if (lastPathRef.current === currentPath) return;
    lastPathRef.current = currentPath;
    trackEvent('page_view', {
      path: currentPath,
      title: document.title || '',
      referrer: document.referrer || '',
      query: location.search || ''
    });
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onError = (event) => {
      trackEvent('js_error', {
        message: event?.message || 'unknown_js_error',
        source: event?.filename || '',
        line: event?.lineno || null,
        column: event?.colno || null
      });
    };
    const onUnhandledRejection = (event) => {
      const reason = event?.reason;
      trackEvent('promise_rejection', {
        reason: typeof reason === 'string' ? reason : (reason?.message || 'promise_rejection')
      });
    };

    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onUnhandledRejection);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
    };
  }, []);

  useEffect(() => {
    const handleBeforeUnload = () => {
      if (location.pathname !== '/checkout') return;
      if (cartItemsCount <= 0) return;
      trackEvent(
        'checkout_abandon',
        {
          cart_items_count: cartItemsCount,
          path: location.pathname
        },
        { beacon: true }
      );
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [location.pathname, cartItemsCount]);

  return null;
};

export default AnalyticsTracker;
