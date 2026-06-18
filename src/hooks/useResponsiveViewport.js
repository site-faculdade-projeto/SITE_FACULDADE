import { useEffect, useState } from 'react';

const getViewportWidth = () => {
  if (typeof window === 'undefined') return Number.POSITIVE_INFINITY;

  const candidates = [
    window.innerWidth,
    window.document?.documentElement?.clientWidth,
    window.visualViewport?.width,
    window.outerWidth
  ]
    .map((value) => Number(value))
    .filter((value) => Number.isFinite(value) && value > 0);

  if (candidates.length === 0) return Number.POSITIVE_INFINITY;
  return Math.min(...candidates);
};

export const isResponsiveViewport = (breakpointPx = 767) => {
  const normalizedBreakpoint = Number.isFinite(Number(breakpointPx))
    ? Math.max(0, Number(breakpointPx))
    : 767;

  return getViewportWidth() <= normalizedBreakpoint;
};

const useResponsiveViewport = (breakpointPx = 767) => {
  const [matchesBreakpoint, setMatchesBreakpoint] = useState(() => isResponsiveViewport(breakpointPx));

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const syncViewport = () => {
      setMatchesBreakpoint(isResponsiveViewport(breakpointPx));
    };

    syncViewport();
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);

    if (window.visualViewport && typeof window.visualViewport.addEventListener === 'function') {
      window.visualViewport.addEventListener('resize', syncViewport);
    }

    return () => {
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);

      if (window.visualViewport && typeof window.visualViewport.removeEventListener === 'function') {
        window.visualViewport.removeEventListener('resize', syncViewport);
      }
    };
  }, [breakpointPx]);

  return matchesBreakpoint;
};

export default useResponsiveViewport;
