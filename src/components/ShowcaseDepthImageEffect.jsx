import React, { useRef } from 'react';
import './ShowcaseDepthImageEffect.css';

const clampNumber = (value, min, max, fallback) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.min(max, Math.max(min, numeric));
};

const pickResponsiveMedia = (desktopValue, mobileValue, useMobileMedia) => {
  if (useMobileMedia && mobileValue) return mobileValue;
  return desktopValue || '';
};

const ShowcaseDepthImageEffect = ({
  frontMediaType = 'image',
  frontImage,
  frontMobileImage = '',
  frontVideoUrl = '',
  frontMobileVideoUrl = '',
  frontPosterUrl = '',
  frontMobilePosterUrl = '',
  backMediaType = 'image',
  backImage,
  backMobileImage = '',
  backVideoUrl = '',
  backMobileVideoUrl = '',
  backPosterUrl = '',
  backMobilePosterUrl = '',
  fallbackImage,
  useMobileMedia = false,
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
  const normalizedFrontMediaType = frontMediaType === 'video' ? 'video' : 'image';
  const normalizedBackMediaType = backMediaType === 'video' ? 'video' : 'image';
  const resolvedFrontImage = pickResponsiveMedia(frontImage, frontMobileImage, useMobileMedia) || fallbackImage || '';
  const resolvedBackImage = pickResponsiveMedia(backImage, backMobileImage, useMobileMedia) || resolvedFrontImage || '';
  const resolvedFrontVideoUrl = pickResponsiveMedia(frontVideoUrl, frontMobileVideoUrl, useMobileMedia);
  const resolvedBackVideoUrl = pickResponsiveMedia(backVideoUrl, backMobileVideoUrl, useMobileMedia);
  const resolvedFrontPosterUrl = pickResponsiveMedia(frontPosterUrl, frontMobilePosterUrl, useMobileMedia) || resolvedFrontImage;
  const resolvedBackPosterUrl = pickResponsiveMedia(backPosterUrl, backMobilePosterUrl, useMobileMedia) || resolvedBackImage;
  const hasFrontMedia = normalizedFrontMediaType === 'video'
    ? Boolean(resolvedFrontVideoUrl || resolvedFrontPosterUrl)
    : Boolean(resolvedFrontImage);
  const hasBackMedia = normalizedBackMediaType === 'video'
    ? Boolean(resolvedBackVideoUrl || resolvedBackPosterUrl)
    : Boolean(resolvedBackImage);

  if (!hasFrontMedia && !hasBackMedia) {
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
        '--showcase-depth-distance': `calc(${clampNumber(distancePx, 0, 240, 50)} * 1cqh / 4)`,
        '--showcase-depth-back-blur': `calc(${clampNumber(backBlurPx, 0, 40, 12)} * 1cqh / 4)`,
        '--showcase-depth-back-opacity': clampNumber(backOpacity, 0.05, 1, 0.38),
        '--showcase-depth-overlap': `calc(${clampNumber(overlapPx, -120, 120, 12)} * 1cqh / 4)`,
        '--showcase-depth-back-x': `calc(${clampNumber(backOffsetXPx ?? overlapPx, -240, 240, 12)} * 1cqh / 4)`,
        '--showcase-depth-back-y': `calc(${clampNumber(backOffsetYPx, -240, 240, 0)} * 1cqh / 4)`,
        '--showcase-depth-back-travel-x': `calc(${clampNumber(backTravelXPx ?? distancePx, -320, 320, 50)} * 1cqh / 4)`,
        '--showcase-depth-back-travel-y': `calc(${clampNumber(backTravelYPx, -320, 320, 0)} * 1cqh / 4)`,
        '--showcase-depth-back-scale': lockScaleEnabled ? 1 : (clampNumber(backScalePercent, 40, 220, 98.5) / 100),
        '--showcase-depth-back-rotation': `${clampNumber(backRotationDeg, -180, 180, 0)}deg`
      }}
      aria-hidden="true"
    >
      {hasBackMedia ? (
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
              transform: `translate(calc(${clampNumber(offsetXPx, -600, 600, 0)} * 1cqh / 4), calc(${clampNumber(offsetYPx, -600, 600, 0)} * 1cqh / 4)) scale(${lockScaleEnabled ? (clampNumber(backScalePercent, 40, 220, 98.5) / 100) : 1})`
            }}
          >
            {normalizedBackMediaType === 'video' ? (
              <video
                src={resolvedBackVideoUrl || undefined}
                poster={resolvedBackPosterUrl || undefined}
                aria-label=""
                className={`showcase-depth-effect__image ${imageClassName}`.trim()}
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
                src={resolvedBackImage}
                alt=""
                className={`showcase-depth-effect__image ${imageClassName}`.trim()}
                style={{ objectPosition }}
                draggable={false}
                loading="lazy"
              />
            )}
          </span>
        </span>
      ) : null}
      {hasFrontMedia ? (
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
              transform: `translate(calc(${clampNumber(offsetXPx, -600, 600, 0)} * 1cqh / 4), calc(${clampNumber(offsetYPx, -600, 600, 0)} * 1cqh / 4))`
            }}
          >
            {normalizedFrontMediaType === 'video' ? (
              <video
                src={resolvedFrontVideoUrl || undefined}
                poster={resolvedFrontPosterUrl || undefined}
                aria-label={alt || ''}
                className={`showcase-depth-effect__image ${imageClassName}`.trim()}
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
                src={resolvedFrontImage}
                alt={alt || ''}
                className={`showcase-depth-effect__image ${imageClassName}`.trim()}
                style={{ objectPosition }}
                draggable={false}
                loading="lazy"
              />
            )}
          </span>
        </span>
      ) : null}
    </span>
  );
};

export default ShowcaseDepthImageEffect;
