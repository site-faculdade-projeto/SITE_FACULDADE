import React, { useRef } from 'react';
import './ShowcaseDepthImageEffect.css';

const clampNumber = (value, min, max, fallback) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.min(max, Math.max(min, numeric));
};

const ShowcaseDepthImageEffect = ({
  frontImage,
  backImage,
  fallbackImage,
  alt,
  imageClassName = '',
  overlapPx = 12,
  backOffsetXPx,
  backOffsetYPx = 0,
  backTravelXPx,
  backTravelYPx = 0,
  backScalePercent = 98.5,
  backRotationDeg = 0,
  durationMs = 2000,
  delayMs = 300,
  distancePx = 50,
  backBlurPx = 12,
  backOpacity = 0.38,
  paused = false,
  onAnimationComplete
}) => {
  const completionLockRef = useRef(false);
  const normalizedFront = frontImage || fallbackImage || '';
  const normalizedBack = backImage || normalizedFront || '';

  if (!normalizedFront && !normalizedBack) {
    return null;
  }

  if (paused) {
    completionLockRef.current = false;
  }

  return (
    <span
      className="showcase-depth-effect"
      style={{
        '--showcase-depth-duration': `${clampNumber(durationMs, 200, 6000, 2000)}ms`,
        '--showcase-depth-delay': `${clampNumber(delayMs, 0, 3000, 300)}ms`,
        '--showcase-depth-distance': `${clampNumber(distancePx, 0, 240, 50)}px`,
        '--showcase-depth-back-blur': `${clampNumber(backBlurPx, 0, 40, 12)}px`,
        '--showcase-depth-back-opacity': clampNumber(backOpacity, 0.05, 1, 0.38),
        '--showcase-depth-overlap': `${clampNumber(overlapPx, -120, 120, 12)}px`,
        '--showcase-depth-back-x': `${clampNumber(backOffsetXPx ?? overlapPx, -240, 240, 12)}px`,
        '--showcase-depth-back-y': `${clampNumber(backOffsetYPx, -240, 240, 0)}px`,
        '--showcase-depth-back-travel-x': `${clampNumber(backTravelXPx ?? distancePx, -320, 320, 50)}px`,
        '--showcase-depth-back-travel-y': `${clampNumber(backTravelYPx, -320, 320, 0)}px`,
        '--showcase-depth-back-scale': clampNumber(backScalePercent, 40, 220, 98.5) / 100,
        '--showcase-depth-back-rotation': `${clampNumber(backRotationDeg, -180, 180, 0)}deg`
      }}
      aria-hidden="true"
    >
      {normalizedBack ? (
        <span
          className="showcase-depth-effect__layer showcase-depth-effect__layer--back"
          style={{ animationPlayState: paused ? 'paused' : 'running' }}
          onAnimationEnd={() => {
            if (paused || completionLockRef.current) return;
            completionLockRef.current = true;
            onAnimationComplete?.();
          }}
        >
          <img
            src={normalizedBack}
            alt=""
            className={`showcase-depth-effect__image ${imageClassName}`.trim()}
            draggable={false}
            loading="lazy"
          />
        </span>
      ) : null}
      {normalizedFront ? (
        <span
          className="showcase-depth-effect__layer showcase-depth-effect__layer--front"
          style={{ animationPlayState: paused ? 'paused' : 'running' }}
        >
          <img
            src={normalizedFront}
            alt={alt || ''}
            className={`showcase-depth-effect__image ${imageClassName}`.trim()}
            draggable={false}
            loading="lazy"
          />
        </span>
      ) : null}
    </span>
  );
};

export default ShowcaseDepthImageEffect;
