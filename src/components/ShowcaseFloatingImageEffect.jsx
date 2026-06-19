import React from 'react';
import './ShowcaseFloatingImageEffect.css';

const clampNumber = (value, min, max, fallback) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.min(max, Math.max(min, numeric));
};

const pickResponsiveMedia = (desktopValue, mobileValue, useMobileMedia) => {
  if (useMobileMedia && mobileValue) return mobileValue;
  return desktopValue || '';
};

const ShowcaseFloatingImageEffect = ({
  mediaType = 'image',
  image,
  mobileImage = '',
  videoUrl = '',
  mobileVideoUrl = '',
  posterUrl = '',
  mobilePosterUrl = '',
  useMobileMedia = false,
  alt,
  imageClassName = '',
  alignX = 'center',
  alignY = 'bottom',
  offsetXPx = 0,
  offsetYPx = 0,
  durationMs = 10000,
  displayDelayMs = 0,
  translateXPx = 5,
  translateYPx = 8,
  rotationDeg = 0,
  scalePercent = 100,
  lockScaleEnabled = false,
  complexMovementEnabled = false,
  paused = false
}) => {
  const normalizedMediaType = mediaType === 'video' ? 'video' : 'image';
  const resolvedImage = pickResponsiveMedia(image, mobileImage, useMobileMedia);
  const resolvedVideoUrl = pickResponsiveMedia(videoUrl, mobileVideoUrl, useMobileMedia);
  const resolvedPosterUrl = pickResponsiveMedia(posterUrl, mobilePosterUrl, useMobileMedia);
  const hasRenderableMedia = normalizedMediaType === 'video'
    ? Boolean(resolvedVideoUrl || resolvedPosterUrl)
    : Boolean(resolvedImage);

  if (!hasRenderableMedia) {
    return null;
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
      className={`showcase-floating-effect ${complexMovementEnabled ? 'showcase-floating-effect--mode-complex' : 'showcase-floating-effect--mode-simple'}`}
      style={{
        '--showcase-floating-duration': `${clampNumber(durationMs, 1000, 30000, 10000)}ms`,
        '--showcase-floating-display-delay': `${clampNumber(displayDelayMs, 0, 10000, 0)}ms`,
        '--showcase-floating-x': `calc(${clampNumber(translateXPx, -240, 240, 5)} * 1cqh / 4)`,
        '--showcase-floating-y': `calc(${clampNumber(translateYPx, -240, 240, 8)} * 1cqh / 4)`,
        '--showcase-floating-rotation': `${clampNumber(rotationDeg, -180, 180, 0)}deg`,
        '--showcase-floating-animated-scale': lockScaleEnabled ? 1 : (clampNumber(scalePercent, 40, 220, 100) / 100),
        overflow: 'hidden',
        clipPath: 'inset(0 0 0 0)',
        WebkitClipPath: 'inset(0 0 0 0)',
        maskImage: 'linear-gradient(#fff, #fff)',
        WebkitMaskImage: 'linear-gradient(#fff, #fff)',
        isolation: 'isolate',
        contain: 'layout paint'
      }}
    >
      <span
        className="showcase-floating-effect__positioner"
        style={{
          justifyContent,
          alignItems
        }}
      >
        <span
          className="showcase-floating-effect__offset"
          style={{
            transform: `translate(calc(${clampNumber(offsetXPx, -600, 600, 0)} * 1cqh / 4), calc(${clampNumber(offsetYPx, -600, 600, 0)} * 1cqh / 4))`,
            justifyContent,
            alignItems
          }}
        >
          <span
            className="showcase-floating-effect__layer"
            style={{
              animationPlayState: paused ? 'paused' : 'running',
              justifyContent,
              alignItems
            }}
          >
            <span
              className="showcase-floating-effect__asset"
              style={{
                transformOrigin,
                transform: `scale(${lockScaleEnabled ? (clampNumber(scalePercent, 40, 220, 100) / 100) : 1})`
              }}
            >
              {normalizedMediaType === 'video' ? (
                <video
                  src={resolvedVideoUrl || undefined}
                  poster={resolvedPosterUrl || undefined}
                  aria-label={alt || ''}
                  className={`showcase-floating-effect__image ${imageClassName}`.trim()}
                  style={{ objectPosition }}
                  draggable={false}
                  autoPlay={!paused}
                  muted
                  loop
                  playsInline
                  preload="metadata"
                />
              ) : (
                <img
                  src={resolvedImage}
                  alt={alt || ''}
                  className={`showcase-floating-effect__image ${imageClassName}`.trim()}
                  style={{ objectPosition }}
                  draggable={false}
                  loading="lazy"
                />
              )}
            </span>
          </span>
        </span>
        </span>
    </span>
  );
};

export default ShowcaseFloatingImageEffect;
