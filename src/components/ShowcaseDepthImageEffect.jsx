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
  alignX = 'center',
  alignY = 'bottom',
  offsetXPx = 0,
  offsetYPx = 0,
  overlapPx = 12,
  backOffsetXPx,
  backOffsetYPx = 0,
  backTravelXPx,
  backTravelYPx = 0,
  backScalePercent = 98.5,
  lockScaleEnabled = true,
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

  const justifyContent = alignX === 'left'
    ? 'flex-start'
    : (alignX === 'right' ? 'flex-end' : 'center');
  const alignItems = alignY === 'top'
    ? 'flex-start'
    : (alignY === 'center' ? 'center' : 'flex-end');
  const horizontalOrigin = alignX === 'left'
    ? 'left'
    : (alignX === 'right' ? 'right' : 'center');
  const verticalOrigin = alignY === 'top'
    ? 'top'
    : (alignY === 'center' ? 'center' : 'bottom');
  const transformOrigin = `${horizontalOrigin} ${verticalOrigin}`;
  const objectPosition = `${horizontalOrigin} ${verticalOrigin}`;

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
        '--showcase-depth-back-scale': lockScaleEnabled ? 1 : (clampNumber(backScalePercent, 40, 220, 98.5) / 100),
        '--showcase-depth-back-rotation': `${clampNumber(backRotationDeg, -180, 180, 0)}deg`
      }}
      aria-hidden="true"
    >
      {normalizedBack ? (
        <span
          className="showcase-depth-effect__layer showcase-depth-effect__layer--back"
          style={{
            animationPlayState: paused ? 'paused' : 'running',
            justifyContent,
            alignItems
          }}
          onAnimationEnd={() => {
            if (paused || completionLockRef.current) return;
            completionLockRef.current = true;
            onAnimationComplete?.();
          }}
        >
          <span
            className="showcase-depth-effect__asset"
            style={{
              transformOrigin,
              transform: `translate(${clampNumber(offsetXPx, -600, 600, 0)}px, ${clampNumber(offsetYPx, -600, 600, 0)}px) scale(${lockScaleEnabled ? (clampNumber(backScalePercent, 40, 220, 98.5) / 100) : 1})`
            }}
          >
            <img
              src={normalizedBack}
              alt=""
              className={`showcase-depth-effect__image ${imageClassName}`.trim()}
              style={{ objectPosition }}
              draggable={false}
              loading="lazy"
            />
          </span>
        </span>
      ) : null}
      {normalizedFront ? (
        <span
          className="showcase-depth-effect__layer showcase-depth-effect__layer--front"
          style={{
            animationPlayState: paused ? 'paused' : 'running',
            justifyContent,
            alignItems
          }}
        >
          <span
            className="showcase-depth-effect__asset"
            style={{
              transformOrigin,
              transform: `translate(${clampNumber(offsetXPx, -600, 600, 0)}px, ${clampNumber(offsetYPx, -600, 600, 0)}px)`
            }}
          >
            <img
              src={normalizedFront}
              alt={alt || ''}
              className={`showcase-depth-effect__image ${imageClassName}`.trim()}
              style={{ objectPosition }}
              draggable={false}
              loading="lazy"
            />
          </span>
        </span>
      ) : null}
    </span>
  );
};

export default ShowcaseDepthImageEffect;
