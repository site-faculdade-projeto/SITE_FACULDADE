import {
  FACE_OVAL,
  LEFT_BROW,
  LEFT_BROW_LOWER,
  LEFT_EYE_LOWER,
  LEFT_EYE_UPPER,
  LIPS_INNER,
  LOWER_LIP_INNER,
  LOWER_LIP_OUTER,
  LIPS_OUTER,
  RIGHT_BROW,
  RIGHT_BROW_LOWER,
  RIGHT_EYE_LOWER,
  RIGHT_EYE_UPPER,
  TARGET_META,
  UPPER_LIP_INNER,
  UPPER_LIP_OUTER
} from './constants';
import { FINISH_PRESETS } from './finishPresets';
import { averagePoint, buildPoints, hexToRgba } from './detection';

const createLayerCanvas = () => {
  if (typeof window !== 'undefined' && typeof window.OffscreenCanvas !== 'undefined') {
    return new window.OffscreenCanvas(1, 1);
  }
  if (typeof document !== 'undefined') {
    return document.createElement('canvas');
  }
  return null;
};

const preprocessedTextureCache = new WeakMap();

const drawPolygon = (ctx, points) => {
  if (points.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) {
    ctx.lineTo(points[i].x, points[i].y);
  }
  ctx.closePath();
};

const SPLINE_ALPHA = 0.5;
const SPLINE_SEGMENT_STEPS = 12;
const SPLINE_EPSILON = 1e-4;

const distanceBetweenPoints = (pointA, pointB) => Math.hypot(
  (pointB?.x || 0) - (pointA?.x || 0),
  (pointB?.y || 0) - (pointA?.y || 0)
);

const interpolateLinearPoint = (pointA, pointB, ratio) => ({
  x: pointA.x + ((pointB.x - pointA.x) * ratio),
  y: pointA.y + ((pointB.y - pointA.y) * ratio)
});

const interpolateTimedPoint = (pointA, pointB, timeA, timeB, time) => {
  const denominator = timeB - timeA;
  if (Math.abs(denominator) < SPLINE_EPSILON) return { ...pointB };
  return interpolateLinearPoint(pointA, pointB, (time - timeA) / denominator);
};

const getReflectedPoint = (anchorPoint, neighborPoint) => ({
  x: anchorPoint.x + (anchorPoint.x - neighborPoint.x),
  y: anchorPoint.y + (anchorPoint.y - neighborPoint.y)
});

const getCentripetalKnot = (previousKnot, pointA, pointB, alpha = SPLINE_ALPHA) => (
  previousKnot + Math.pow(Math.max(distanceBetweenPoints(pointA, pointB), SPLINE_EPSILON), alpha)
);

const getCentripetalCatmullRomPoint = (point0, point1, point2, point3, time) => {
  const time0 = 0;
  const time1 = getCentripetalKnot(time0, point0, point1);
  const time2 = getCentripetalKnot(time1, point1, point2);
  const time3 = getCentripetalKnot(time2, point2, point3);

  const safeTime = Math.min(Math.max(time, time1), time2);

  const pointA1 = interpolateTimedPoint(point0, point1, time0, time1, safeTime);
  const pointA2 = interpolateTimedPoint(point1, point2, time1, time2, safeTime);
  const pointA3 = interpolateTimedPoint(point2, point3, time2, time3, safeTime);

  const pointB1 = interpolateTimedPoint(pointA1, pointA2, time0, time2, safeTime);
  const pointB2 = interpolateTimedPoint(pointA2, pointA3, time1, time3, safeTime);

  return interpolateTimedPoint(pointB1, pointB2, time1, time2, safeTime);
};

const appendCentripetalCatmullRomSegment = (ctx, point0, point1, point2, point3, steps = SPLINE_SEGMENT_STEPS) => {
  const time0 = 0;
  const time1 = getCentripetalKnot(time0, point0, point1);
  const time2 = getCentripetalKnot(time1, point1, point2);

  for (let step = 1; step <= steps; step += 1) {
    const time = time1 + (((time2 - time1) * step) / steps);
    const nextPoint = getCentripetalCatmullRomPoint(point0, point1, point2, point3, time);
    ctx.lineTo(nextPoint.x, nextPoint.y);
  }
};

const drawSplinePolygon = (ctx, points) => {
  if (points.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);

  for (let index = 0; index < points.length; index += 1) {
    const point0 = points[(index - 1 + points.length) % points.length];
    const point1 = points[index];
    const point2 = points[(index + 1) % points.length];
    const point3 = points[(index + 2) % points.length];
    appendCentripetalCatmullRomSegment(ctx, point0, point1, point2, point3);
  }

  ctx.closePath();
};

const drawOpenSplinePath = (ctx, points) => {
  if (points.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);

  if (points.length < 3) {
    ctx.lineTo(points[1].x, points[1].y);
    return;
  }

  for (let index = 0; index < points.length - 1; index += 1) {
    const point1 = points[index];
    const point2 = points[index + 1];
    const point0 = index === 0
      ? getReflectedPoint(point1, point2)
      : points[index - 1];
    const point3 = index === points.length - 2
      ? getReflectedPoint(point2, point1)
      : points[index + 2];

    appendCentripetalCatmullRomSegment(ctx, point0, point1, point2, point3);
  }
};

const drawSplineStroke = (ctx, points, color, width, blur, blendMode) => {
  if (points.length < 3) return;
  ctx.save();
  ctx.globalCompositeOperation = blendMode;
  ctx.filter = `blur(${blur}px)`;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  drawSplinePolygon(ctx, points);
  ctx.stroke();
  ctx.restore();
};

const drawOpenSplineStroke = (ctx, points, color, width, blur, blendMode) => {
  if (points.length < 2) return;
  ctx.save();
  ctx.globalCompositeOperation = blendMode;
  ctx.filter = `blur(${blur}px)`;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  drawOpenSplinePath(ctx, points);
  ctx.stroke();
  ctx.restore();
};

const fillSplinePolygon = (ctx, points, color, blur, blendMode) => {
  if (points.length < 3) return;
  ctx.save();
  ctx.globalCompositeOperation = blendMode;
  ctx.filter = `blur(${blur}px)`;
  ctx.fillStyle = color;
  drawSplinePolygon(ctx, points);
  ctx.fill();
  ctx.restore();
};

const maskSplinePolygon = (ctx, points, blur = 0) => {
  if (points.length < 3) return;
  ctx.save();
  ctx.globalCompositeOperation = 'destination-in';
  ctx.filter = `blur(${blur}px)`;
  drawSplinePolygon(ctx, points);
  ctx.fill();
  ctx.restore();
};

const softenSplinePolygon = (ctx, points, blur = 0, opacity = 0.35) => {
  if (points.length < 3) return;
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.globalAlpha = opacity;
  ctx.filter = `blur(${blur}px)`;
  drawSplinePolygon(ctx, points);
  ctx.fill();
  ctx.restore();
};

const buildClosedLipBand = (outerPoints, innerPoints) => {
  if (outerPoints.length < 3 || innerPoints.length < 3) return [];
  return [...outerPoints, ...[...innerPoints].reverse()];
};

const pullPointsTowards = (sourcePoints, targetPoints, amount = 0) => {
  if (sourcePoints.length !== targetPoints.length) return sourcePoints;
  return sourcePoints.map((point, index) => {
    const target = targetPoints[index];
    if (!target) return point;
    return {
      x: point.x + (target.x - point.x) * amount,
      y: point.y + (target.y - point.y) * amount
    };
  });
};

const shapeUpperLipOuter = ({
  rawUpperOuter,
  upperInner,
  lipsUpperLateralPull = 0,
  lipsUpperCenterPull = 0
}) => rawUpperOuter.map((point, index) => {
  const innerPoint = upperInner[index];
  if (!innerPoint) return point;

  if ((index >= 1 && index <= 3) || (index >= 7 && index <= 9)) {
    return {
      x: point.x + (innerPoint.x - point.x) * lipsUpperLateralPull,
      y: point.y + (innerPoint.y - point.y) * lipsUpperLateralPull
    };
  }

  if (index >= 4 && index <= 6) {
    // Mantemos o "V" do arco do cupido aplicando o maior deslocamento no
    // vale central e menos nos ombros. Antes estava invertido e isso achatava
    // a curva, fazendo a linha parecer reta acima da borda.
    const centerWeight = index === 5 ? 1.08 : 0.42;
    const pull = lipsUpperCenterPull * centerWeight;
    return {
      x: point.x + (innerPoint.x - point.x) * pull,
      y: point.y + (innerPoint.y - point.y) * pull
    };
  }

  return point;
});

const getAverageLipGap = (upperInnerPoints, lowerInnerPoints) => {
  if (!upperInnerPoints.length || upperInnerPoints.length !== lowerInnerPoints.length) return 0;
  const pairCount = Math.max(upperInnerPoints.length - 2, 1);
  let totalGap = 0;

  for (let index = 1; index < upperInnerPoints.length - 1; index += 1) {
    const upperPoint = upperInnerPoints[index];
    const lowerPoint = lowerInnerPoints[index];
    if (!upperPoint || !lowerPoint) continue;
    totalGap += Math.abs(lowerPoint.y - upperPoint.y);
  }

  return totalGap / pairCount;
};

const getBounds = (points) => {
  if (!points.length) {
    return {
      minX: 0,
      maxX: 0,
      minY: 0,
      maxY: 0,
      width: 0,
      height: 0
    };
  }

  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  return {
    minX,
    maxX,
    minY,
    maxY,
    width: maxX - minX,
    height: maxY - minY
  };
};

const shiftPoints = (points, dx = 0, dy = 0) => points.map((point) => ({
  x: point.x + dx,
  y: point.y + dy
}));

const scalePointsAroundCenter = (points, center, scaleX = 1, scaleY = 1) => {
  if (!center) return points;
  return points.map((point) => ({
    x: center.x + (point.x - center.x) * scaleX,
    y: center.y + (point.y - center.y) * scaleY
  }));
};

const setColorAlpha = (color, alphaMultiplier) => {
  if (!color) return `rgba(0, 0, 0, ${alphaMultiplier})`;
  if (color.startsWith('rgba(')) {
    const match = color.match(/rgba\((\d+),\s*(\d+),\s*(\d+),\s*([^)]+)\)/i);
    if (!match) return color;
    const [, r, g, b, currentAlpha] = match;
    const nextAlpha = Math.max(0, Math.min(Number(currentAlpha) * alphaMultiplier, 1));
    return `rgba(${r}, ${g}, ${b}, ${nextAlpha})`;
  }
  if (color.startsWith('rgb(')) {
    const match = color.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/i);
    if (!match) return color;
    const [, r, g, b] = match;
    const nextAlpha = Math.max(0, Math.min(alphaMultiplier, 1));
    return `rgba(${r}, ${g}, ${b}, ${nextAlpha})`;
  }
  return color;
};

const sortPointsByX = (points) => [...points].sort((a, b) => a.x - b.x);

const smoothPointSequence = (points, options = {}) => {
  if (points.length < 3) return points;
  const { smoothX = false, smoothY = true } = options;
  return points.map((point, index) => {
    if (index === 0 || index === points.length - 1) return point;
    const prev = points[index - 1];
    const next = points[index + 1];
    return {
      x: smoothX ? ((prev.x * 0.2) + (point.x * 0.6) + (next.x * 0.2)) : point.x,
      y: smoothY ? ((prev.y * 0.25) + (point.y * 0.5) + (next.y * 0.25)) : point.y
    };
  });
};

const smoothClosedPointSequence = (points, options = {}) => {
  if (points.length < 4) return points;
  const {
    smoothX = true,
    smoothY = true,
    iterations = 2,
    tension = 0.22,
    preserveIndices = []
  } = options;

  let output = [...points];
  const totalIterations = Math.max(1, Math.round(iterations));

  for (let iteration = 0; iteration < totalIterations; iteration += 1) {
    output = output.map((point, index) => {
      if (preserveIndices.includes(index)) {
        return point;
      }
      const previous = output[(index - 1 + output.length) % output.length];
      const next = output[(index + 1) % output.length];
      return {
        x: smoothX ? ((previous.x * tension) + (point.x * (1 - (tension * 2))) + (next.x * tension)) : point.x,
        y: smoothY ? ((previous.y * tension) + (point.y * (1 - (tension * 2))) + (next.y * tension)) : point.y
      };
    });
  }

  return output;
};

const fillSoftPolygon = (ctx, points, color, blur, blendMode) => {
  if (points.length < 3) return;
  ctx.save();
  ctx.globalCompositeOperation = blendMode;
  ctx.filter = `blur(${blur}px)`;
  ctx.fillStyle = color;
  drawPolygon(ctx, points);
  ctx.fill();
  ctx.restore();
};

const fillTexturedPolygon = (ctx, points, image, alpha, blur, blendMode = 'source-over', extraFilter = '') => {
  if (points.length < 3 || !image) return;
  const bounds = getBounds(points);
  const drawWidth = Math.max(bounds.width, 1);
  const drawHeight = Math.max(bounds.height, 1);
  const sourceWidth = Math.max(image.naturalWidth || image.videoWidth || image.width || drawWidth, 1);
  const sourceHeight = Math.max(image.naturalHeight || image.videoHeight || image.height || drawHeight, 1);
  const sourceRatio = sourceWidth / sourceHeight;
  const targetRatio = drawWidth / drawHeight;

  let sx = 0;
  let sy = 0;
  let sw = sourceWidth;
  let sh = sourceHeight;

  // Use "cover" cropping so square glitter/textures fill the lip area
  // without stretching and losing the reflective details.
  if (sourceRatio > targetRatio) {
    sw = sourceHeight * targetRatio;
    sx = (sourceWidth - sw) / 2;
  } else {
    sh = sourceWidth / targetRatio;
    sy = (sourceHeight - sh) / 2;
  }

  ctx.save();
  ctx.globalCompositeOperation = blendMode;
  ctx.globalAlpha = alpha;
  ctx.filter = `${extraFilter} blur(${blur}px)`.trim();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  drawPolygon(ctx, points);
  ctx.clip();
  ctx.drawImage(image, sx, sy, sw, sh, bounds.minX, bounds.minY, drawWidth, drawHeight);
  ctx.restore();
};

const clampValue = (value, min, max) => Math.min(Math.max(value, min), max);
const getLuminance = (r, g, b) => ((0.2126 * r) + (0.7152 * g) + (0.0722 * b));
const blendNumber = (from, to, amount) => from + ((to - from) * amount);

const getOrCreatePreprocessedTexture = (image, mode = 'video', options = {}) => {
  if (!image) return image;
  const removeLighting = !!options.removeLighting;
  const uniformBrightness = !!options.uniformBrightness;
  if (!removeLighting && !uniformBrightness) return image;
  const cacheKey = `${mode}:${removeLighting ? 1 : 0}:${uniformBrightness ? 1 : 0}`;

  let imageCache = preprocessedTextureCache.get(image);
  if (!imageCache) {
    imageCache = new Map();
    preprocessedTextureCache.set(image, imageCache);
  }
  if (imageCache.has(cacheKey)) {
    return imageCache.get(cacheKey);
  }

  const width = Math.max(image.naturalWidth || image.videoWidth || image.width || 0, 1);
  const height = Math.max(image.naturalHeight || image.videoHeight || image.height || 0, 1);
  const baseCanvas = createLayerCanvas();
  const blurCanvas = createLayerCanvas();
  if (!baseCanvas || !blurCanvas) return image;

  baseCanvas.width = width;
  baseCanvas.height = height;
  blurCanvas.width = width;
  blurCanvas.height = height;

  const baseCtx = baseCanvas.getContext('2d', { willReadFrequently: true }) || baseCanvas.getContext('2d');
  const blurCtx = blurCanvas.getContext('2d', { willReadFrequently: true }) || blurCanvas.getContext('2d');
  if (!baseCtx || !blurCtx) return image;

  baseCtx.clearRect(0, 0, width, height);
  baseCtx.drawImage(image, 0, 0, width, height);

  blurCtx.clearRect(0, 0, width, height);
  blurCtx.filter = `blur(${mode === 'photo' ? 18 : 12}px)`;
  blurCtx.drawImage(image, 0, 0, width, height);
  blurCtx.filter = 'none';

  const baseImageData = baseCtx.getImageData(0, 0, width, height);
  const blurImageData = blurCtx.getImageData(0, 0, width, height);
  const output = baseCtx.createImageData(width, height);
  const illuminationMix = removeLighting ? (mode === 'photo' ? 0.38 : 0.28) : 0;
  const detailMix = uniformBrightness ? (mode === 'photo' ? 0.08 : 0.05) : (mode === 'photo' ? 0.2 : 0.14);
  const minGain = removeLighting ? (mode === 'photo' ? 0.9 : 0.92) : 1;
  const maxGain = removeLighting ? (mode === 'photo' ? 1.12 : 1.08) : 1;
  const brightnessUniformityMix = uniformBrightness ? (mode === 'photo' ? 0.3 : 0.22) : 0;
  let totalBlurredLuminance = 0;
  let visiblePixelCount = 0;

  for (let index = 0; index < baseImageData.data.length; index += 4) {
    const alpha = baseImageData.data[index + 3];
    if (!alpha) continue;
    totalBlurredLuminance += getLuminance(
      blurImageData.data[index],
      blurImageData.data[index + 1],
      blurImageData.data[index + 2]
    );
    visiblePixelCount += 1;
  }

  const averageBlurredLuminance = visiblePixelCount > 0
    ? totalBlurredLuminance / visiblePixelCount
    : 160;

  for (let index = 0; index < baseImageData.data.length; index += 4) {
    const alpha = baseImageData.data[index + 3];
    if (!alpha) continue;

    const r = baseImageData.data[index];
    const g = baseImageData.data[index + 1];
    const b = baseImageData.data[index + 2];
    const blurR = blurImageData.data[index];
    const blurG = blurImageData.data[index + 1];
    const blurB = blurImageData.data[index + 2];
    const luminance = getLuminance(r, g, b);
    const blurredLuminance = Math.max(getLuminance(blurR, blurG, blurB), 24);
    const illuminationGain = clampValue(averageBlurredLuminance / blurredLuminance, minGain, maxGain);
    const normalizedLuminance = luminance * blendNumber(1, illuminationGain, illuminationMix);
    const microDetail = (luminance - blurredLuminance) * detailMix;
    const uniformLuminance = blendNumber(normalizedLuminance, averageBlurredLuminance, brightnessUniformityMix);
    const targetLuminance = clampValue(uniformLuminance + microDetail, 0, 255);
    const lumaScale = luminance > 1 ? (targetLuminance / luminance) : 1;

    output.data[index] = clampValue(r * lumaScale, 0, 255);
    output.data[index + 1] = clampValue(g * lumaScale, 0, 255);
    output.data[index + 2] = clampValue(b * lumaScale, 0, 255);
    output.data[index + 3] = alpha;
  }

  baseCtx.putImageData(output, 0, 0);
  imageCache.set(cacheKey, baseCanvas);
  return baseCanvas;
};

const expandBounds = (bounds, padding, maxWidth, maxHeight) => {
  const minX = clampValue(Math.floor(bounds.minX - padding), 0, Math.max(maxWidth - 1, 0));
  const minY = clampValue(Math.floor(bounds.minY - padding), 0, Math.max(maxHeight - 1, 0));
  const maxX = clampValue(Math.ceil(bounds.maxX + padding), minX + 1, maxWidth);
  const maxY = clampValue(Math.ceil(bounds.maxY + padding), minY + 1, maxHeight);
  return {
    minX,
    minY,
    maxX,
    maxY,
    width: Math.max(maxX - minX, 1),
    height: Math.max(maxY - minY, 1)
  };
};

const buildBandTriangles = (outerPoints, innerPoints) => {
  const count = Math.min(outerPoints.length, innerPoints.length);
  if (count < 2) return [];
  const triangles = [];

  for (let index = 0; index < count - 1; index += 1) {
    const outerStart = outerPoints[index];
    const outerEnd = outerPoints[index + 1];
    const innerStart = innerPoints[index];
    const innerEnd = innerPoints[index + 1];
    triangles.push([outerStart, outerEnd, innerStart]);
    triangles.push([innerStart, outerEnd, innerEnd]);
  }

  return triangles;
};

const mapPointToTexture = (point, bounds, textureWidth, textureHeight) => {
  const normalizedX = bounds.width > 0 ? (point.x - bounds.minX) / bounds.width : 0.5;
  const normalizedY = bounds.height > 0 ? (point.y - bounds.minY) / bounds.height : 0.5;
  return {
    x: clampValue(normalizedX, 0, 1) * textureWidth,
    y: clampValue(normalizedY, 0, 1) * textureHeight
  };
};

const getAffineTransform = (srcTri, dstTri) => {
  const [{ x: x0, y: y0 }, { x: x1, y: y1 }, { x: x2, y: y2 }] = srcTri;
  const [{ x: u0, y: v0 }, { x: u1, y: v1 }, { x: u2, y: v2 }] = dstTri;
  const denominator = (x0 * (y1 - y2)) + (x1 * (y2 - y0)) + (x2 * (y0 - y1));

  if (Math.abs(denominator) < 1e-6) {
    return null;
  }

  const a = ((u0 * (y1 - y2)) + (u1 * (y2 - y0)) + (u2 * (y0 - y1))) / denominator;
  const c = ((u0 * (x2 - x1)) + (u1 * (x0 - x2)) + (u2 * (x1 - x0))) / denominator;
  const e = (
    (u0 * ((x1 * y2) - (x2 * y1))) +
    (u1 * ((x2 * y0) - (x0 * y2))) +
    (u2 * ((x0 * y1) - (x1 * y0)))
  ) / denominator;

  const b = ((v0 * (y1 - y2)) + (v1 * (y2 - y0)) + (v2 * (y0 - y1))) / denominator;
  const d = ((v0 * (x2 - x1)) + (v1 * (x0 - x2)) + (v2 * (x1 - x0))) / denominator;
  const f = (
    (v0 * ((x1 * y2) - (x2 * y1))) +
    (v1 * ((x2 * y0) - (x0 * y2))) +
    (v2 * ((x0 * y1) - (x1 * y0)))
  ) / denominator;

  return { a, b, c, d, e, f };
};

const drawWarpedTriangle = (ctx, image, srcTri, dstTri, options = {}) => {
  if (!ctx || !image || srcTri.length !== 3 || dstTri.length !== 3) return;
  const transform = getAffineTransform(srcTri, dstTri);
  if (!transform) return;

  const {
    alpha = 1,
    blendMode = 'source-over',
    extraFilter = '',
    blur = 0
  } = options;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(dstTri[0].x, dstTri[0].y);
  ctx.lineTo(dstTri[1].x, dstTri[1].y);
  ctx.lineTo(dstTri[2].x, dstTri[2].y);
  ctx.closePath();
  ctx.clip();
  ctx.globalCompositeOperation = blendMode;
  ctx.globalAlpha = alpha;
  ctx.filter = `${extraFilter} blur(${blur}px)`.trim();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.setTransform(transform.a, transform.b, transform.c, transform.d, transform.e, transform.f);
  ctx.drawImage(image, 0, 0);
  ctx.restore();
};

const drawWarpedLipBandTexture = (ctx, outerPoints, innerPoints, image, bounds, options = {}) => {
  if (!ctx || !image || !outerPoints.length || !innerPoints.length) return;
  const textureWidth = Math.max(image.naturalWidth || image.videoWidth || image.width || 1, 1);
  const textureHeight = Math.max(image.naturalHeight || image.videoHeight || image.height || 1, 1);
  const triangles = buildBandTriangles(outerPoints, innerPoints);

  triangles.forEach((triangle) => {
    const sourceTriangle = triangle.map((point) => mapPointToTexture(point, bounds, textureWidth, textureHeight));
    drawWarpedTriangle(ctx, image, sourceTriangle, triangle, options);
  });
};

const fillProjectedTextureMask = (ctx, points, image, bounds, options = {}) => {
  if (!ctx || !image || points.length < 3) return;
  const {
    alpha = 1,
    blendMode = 'source-over',
    extraFilter = '',
    blur = 0,
    overscan = 1.08,
    anchorY = 0.52
  } = options;

  const sourceWidth = Math.max(image.naturalWidth || image.videoWidth || image.width || 1, 1);
  const sourceHeight = Math.max(image.naturalHeight || image.videoHeight || image.height || 1, 1);
  const targetWidth = Math.max(bounds.width, 1);
  const targetHeight = Math.max(bounds.height, 1);
  const sourceRatio = sourceWidth / sourceHeight;
  const targetRatio = targetWidth / targetHeight;

  let sx = 0;
  let sy = 0;
  let sw = sourceWidth;
  let sh = sourceHeight;

  if (sourceRatio > targetRatio) {
    sw = sourceHeight * targetRatio;
    sx = (sourceWidth - sw) * 0.5;
  } else {
    sh = sourceWidth / targetRatio;
    sy = (sourceHeight - sh) * clampValue(anchorY, 0, 1);
  }

  const drawWidth = targetWidth * overscan;
  const drawHeight = targetHeight * overscan;
  const drawX = bounds.minX - ((drawWidth - targetWidth) * 0.5);
  const drawY = bounds.minY - ((drawHeight - targetHeight) * 0.45);

  ctx.save();
  ctx.globalCompositeOperation = blendMode;
  ctx.globalAlpha = alpha;
  ctx.filter = `${extraFilter} blur(${blur}px)`.trim();
  drawPolygon(ctx, points);
  ctx.clip();
  ctx.drawImage(image, sx, sy, sw, sh, drawX, drawY, drawWidth, drawHeight);
  ctx.restore();
};

const fillProjectedTextureMaskSpline = (ctx, points, image, bounds, options = {}) => {
  if (!ctx || !image || points.length < 3) return;
  const {
    alpha = 1,
    blendMode = 'source-over',
    extraFilter = '',
    overscan = 1.08,
    anchorY = 0.52,
    textureScale = 1
  } = options;

  ctx.save();
  ctx.globalCompositeOperation = blendMode;
  ctx.globalAlpha = alpha;
  if (extraFilter) {
    ctx.filter = extraFilter.trim();
  }

  const pattern = ctx.createPattern(image, 'repeat');
  if (pattern) {
    const imgW = image.naturalWidth || image.videoWidth || image.width || 1;
    const imgH = image.naturalHeight || image.videoHeight || image.height || 1;
    
    const targetW = Math.max(bounds.width * overscan, 1);
    const targetH = Math.max(bounds.height * overscan, 1);
    
    const scale = Math.max(targetW / imgW, targetH / imgH) * Math.max(textureScale, 0.01);
    
    const offsetX = bounds.minX - ((targetW - bounds.width) / 2);
    const offsetY = bounds.minY - ((targetH - bounds.height) * clampValue(anchorY, 0, 1));
    
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
    
    ctx.fillStyle = pattern;
    
    const pad = 150 / scale; 
    ctx.fillRect(-pad, -pad, (targetW / scale) + pad * 2, (targetH / scale) + pad * 2);
  }
  ctx.restore();
};

const drawClippedSourceDetail = (ctx, source, outerPoints, innerPoints, shouldCutInnerMouth, options = {}) => {
  if (!ctx || !source || outerPoints.length < 3) return;
  const { alpha = 0.2, blendMode = 'soft-light', extraFilter = '' } = options;
  const targetWidth = ctx.canvas?.width || source.videoWidth || source.naturalWidth || source.width || 0;
  const targetHeight = ctx.canvas?.height || source.videoHeight || source.naturalHeight || source.height || 0;

  ctx.save();
  drawPolygon(ctx, outerPoints);
  ctx.clip();
  ctx.globalCompositeOperation = blendMode;
  ctx.globalAlpha = alpha;
  ctx.filter = extraFilter;
  ctx.drawImage(source, 0, 0, targetWidth, targetHeight);
  ctx.restore();

  if (shouldCutInnerMouth && innerPoints.length >= 3) {
    cutPolygon(ctx, innerPoints, 0.2);
  }
};

const cutPolygon = (ctx, points, blur = 0) => {
  if (points.length < 3) return;
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.filter = `blur(${blur}px)`;
  drawPolygon(ctx, points);
  ctx.fill();
  ctx.restore();
};

const maskPolygon = (ctx, points, blur = 0) => {
  if (points.length < 3) return;
  ctx.save();
  ctx.globalCompositeOperation = 'destination-in';
  ctx.filter = `blur(${blur}px)`;
  drawPolygon(ctx, points);
  ctx.fill();
  ctx.restore();
};

const softenPolygon = (ctx, points, blur = 0, opacity = 0.35) => {
  if (points.length < 3) return;
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.globalAlpha = opacity;
  ctx.filter = `blur(${blur}px)`;
  drawPolygon(ctx, points);
  ctx.fill();
  ctx.restore();
};

const drawStroke = (ctx, points, color, width, blur, blendMode) => {
  if (points.length < 2) return;
  ctx.save();
  ctx.globalCompositeOperation = blendMode;
  ctx.filter = `blur(${blur}px)`;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) {
    ctx.lineTo(points[i].x, points[i].y);
  }
  ctx.stroke();
  ctx.restore();
};

const drawClosedStroke = (ctx, points, color, width, blur, blendMode) => {
  if (points.length < 3) return;
  ctx.save();
  ctx.globalCompositeOperation = blendMode;
  ctx.filter = `blur(${blur}px)`;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  drawPolygon(ctx, points);
  ctx.stroke();
  ctx.restore();
};

const drawBlush = (ctx, {
  center,
  radiusX,
  radiusY,
  color,
  blendMode,
  rotation = 0,
  outwardShiftX = 0,
  outwardShiftY = 0
}) => {
  if (!center || !radiusX || !radiusY) return;

  // O blush usa "soft-light", que naturalmente suaviza demais o efeito.
  // Reforcamos as camadas para que o slider de intensidade tenha resposta visivel,
  // mantendo o centro macio para evitar a "bola" artificial.
  const blushCore = setColorAlpha(color, 1.18);
  const blushMid = setColorAlpha(color, 0.88);
  const blushEdge = setColorAlpha(color, 0.3);
  const blushTransparent = setColorAlpha(color, 0);

  const paintBlushLayer = ({
    offsetX = 0,
    offsetY = 0,
    scaleX = 1,
    scaleY = 1,
    alpha = 1,
    blurStrength = 1
  }) => {
    const scaledRadiusX = Math.max(radiusX * scaleX, 1);
    const scaledRadiusY = Math.max(radiusY * scaleY, 1);
    ctx.save();
    ctx.globalCompositeOperation = blendMode;
    ctx.globalAlpha = alpha;
    ctx.filter = `blur(${Math.max(Math.min(scaledRadiusX, scaledRadiusY) * 0.16 * blurStrength, 8)}px)`;
    ctx.translate(center.x + offsetX, center.y + offsetY);
    ctx.rotate(rotation);
    ctx.scale(1, scaledRadiusY / scaledRadiusX);
    const gradient = ctx.createRadialGradient(0, 0, scaledRadiusX * 0.16, 0, 0, scaledRadiusX);
    gradient.addColorStop(0, blushMid);
    gradient.addColorStop(0.24, blushCore);
    gradient.addColorStop(0.58, blushEdge);
    gradient.addColorStop(0.82, setColorAlpha(color, 0.08));
    gradient.addColorStop(1, blushTransparent);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, scaledRadiusX, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  paintBlushLayer({
    offsetX: outwardShiftX * 0.4,
    offsetY: outwardShiftY * 0.55,
    scaleX: 1.5,
    scaleY: 1.18,
    alpha: 0.62,
    blurStrength: 1.18
  });
  paintBlushLayer({
    offsetX: outwardShiftX * 0.15,
    offsetY: outwardShiftY * 0.3,
    scaleX: 1.05,
    scaleY: 0.9,
    alpha: 0.46,
    blurStrength: 1.04
  });
  paintBlushLayer({
    offsetX: outwardShiftX * 0.8,
    offsetY: outwardShiftY * 0.2,
    scaleX: 0.82,
    scaleY: 0.72,
    alpha: 0.18,
    blurStrength: 0.96
  });
};

const applyFinishPass = (ctx, width, height, finishConfig) => {
  if (!finishConfig) return;

  if (finishConfig.glowStrength > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.filter = `blur(${Math.max(width, height) * 0.008}px)`;
    ctx.globalAlpha = finishConfig.glowStrength;
    ctx.drawImage(ctx.canvas, 0, 0, width, height);
    ctx.restore();
  }

  if (finishConfig.shineStrength > 0) {
    ctx.save();
    const gradient = ctx.createLinearGradient(width * 0.2, height * 0.1, width * 0.8, height * 0.9);
    gradient.addColorStop(0, 'rgba(255,255,255,0)');
    gradient.addColorStop(0.45, `rgba(255,255,255,${finishConfig.shineStrength})`);
    gradient.addColorStop(0.55, `rgba(255,255,255,${finishConfig.shineStrength * 0.6})`);
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
};

const fillGlossEllipse = (
  ctx,
  {
    centerX,
    centerY,
    radiusX,
    radiusY,
    alpha,
    blur = 0,
    rotation = 0,
    edgeSoftness = 0.72,
    tint = '255,255,255'
  }
) => {
  if (alpha <= 0 || radiusX <= 0 || radiusY <= 0) return;

  const scaleY = radiusY / radiusX;

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(rotation);
  ctx.scale(1, scaleY);
  ctx.filter = blur > 0 ? `blur(${blur}px)` : 'none';

  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radiusX);
  gradient.addColorStop(0, `rgba(${tint},${alpha})`);
  gradient.addColorStop(0.28, `rgba(${tint},${alpha * 0.96})`);
  gradient.addColorStop(edgeSoftness, `rgba(${tint},${alpha * 0.18})`);
  gradient.addColorStop(1, `rgba(${tint},0)`);

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, radiusX, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};

const getDeterministicUnitValue = (seed) => {
  const normalizedSeed = Math.sin(seed * 12.9898) * 43758.5453123;
  return normalizedSeed - Math.floor(normalizedSeed);
};

const buildGlossSparkleDescriptors = ({
  bounds,
  count,
  startSeed,
  focusX,
  focusY,
  spreadX,
  spreadY,
  intensityRatio,
  baseRadiusX,
  baseRadiusY,
  blur,
  rotation
}) => Array.from({ length: count }, (_, index) => {
  const seed = startSeed + index;
  const offsetX = (getDeterministicUnitValue(seed) - 0.5) * spreadX;
  const offsetY = (getDeterministicUnitValue(seed + 13) - 0.5) * spreadY;
  const sizeFactor = 0.55 + (getDeterministicUnitValue(seed + 29) * 0.95);
  const alphaFactor = 0.42 + (getDeterministicUnitValue(seed + 43) * 0.9);
  const sparkleRotation = rotation + ((getDeterministicUnitValue(seed + 61) - 0.5) * 0.55);

  return {
    centerX: bounds.minX + (bounds.width * focusX) + (bounds.width * offsetX),
    centerY: bounds.minY + (bounds.height * focusY) + (bounds.height * offsetY),
    radiusX: bounds.width * baseRadiusX * sizeFactor,
    radiusY: bounds.height * baseRadiusY * Math.max(0.55, sizeFactor * 0.92),
    alpha: Math.min(0.95, intensityRatio * alphaFactor),
    blur,
    rotation: sparkleRotation,
    edgeSoftness: 0.58
  };
});

const buildGlossClusterRows = ({
  bounds,
  rows,
  focusX,
  focusY,
  spreadX,
  spreadY,
  baseRadiusX,
  baseRadiusY,
  intensityRatio,
  rotation = 0,
  fanOut = 0,
  blur = 0,
  tint = '255,255,255',
  seedOffset = 0
}) => rows.flatMap((row, rowIndex) => Array.from({ length: row.count }, (_, itemIndex) => {
  const seed = seedOffset + (rowIndex * 100) + itemIndex;
  const horizontalProgress = row.count === 1 ? 0.5 : itemIndex / (row.count - 1);
  const centeredProgress = horizontalProgress - 0.5;
  const xJitter = (getDeterministicUnitValue(seed + 7) - 0.5) * 0.03;
  const yJitter = (getDeterministicUnitValue(seed + 19) - 0.5) * spreadY;
  const sizeFactor = 0.5 + (getDeterministicUnitValue(seed + 31) * 1.0);
  const alphaFactor = (row.alphaMultiplier || 1) * (0.6 + (getDeterministicUnitValue(seed + 47) * 0.6));
  const baseRotation = rotation + (centeredProgress * fanOut);

  return {
    centerX: bounds.minX + (bounds.width * (focusX + (centeredProgress * spreadX) + xJitter)),
    centerY: bounds.minY + (bounds.height * (focusY + (row.offsetY ?? 0) + (centeredProgress * (row.curve ?? 0)) + yJitter)),
    radiusX: bounds.width * baseRadiusX * sizeFactor,
    radiusY: bounds.height * baseRadiusY * Math.max(0.65, sizeFactor * 0.96),
    alpha: Math.min(0.98, intensityRatio * alphaFactor),
    blur,
    rotation: baseRotation + ((getDeterministicUnitValue(seed + 59) - 0.5) * 0.15),
    edgeSoftness: row.edgeSoftness ?? 0.3,
    tint
  };
}));

const renderLipGlossHighlight = (ctx, upperLipPoints, lowerLipPoints, options = {}) => {
  const placement = ['upper', 'lower', 'both'].includes(options.placement) ? options.placement : 'both';
  const intensityRatio = clampValue((Number(options.intensity) || 0) / 100, 0, 1);

  if (!upperLipPoints?.length || !lowerLipPoints?.length || intensityRatio <= 0) return;

  const renderMode = options.renderMode || 'video';
  const upperBounds = getBounds(upperLipPoints);
  const lowerBounds = getBounds(lowerLipPoints);
  const upperBlur = renderMode === 'photo' ? 0.18 : 0.55;
  const lowerBlur = renderMode === 'photo' ? 0.2 : 0.65;

  const paintGlossPasses = (points, passes) => {
    if (!points?.length || !passes?.length) return;

    ctx.save();
    drawPolygon(ctx, points);
    ctx.clip();

    passes.forEach((pass) => {
      if (!pass.descriptors?.length) return;
      ctx.save();
      ctx.globalCompositeOperation = pass.compositeOperation || 'screen';
      pass.descriptors.forEach((descriptor) => fillGlossEllipse(ctx, descriptor));
      ctx.restore();
    });

    ctx.restore();
  };

  if (placement === 'upper' || placement === 'both') {
    paintGlossPasses(upperLipPoints, [
      {
        compositeOperation: 'screen',
        descriptors: [
          {
            centerX: upperBounds.minX + (upperBounds.width * 0.5),
            centerY: upperBounds.minY + (upperBounds.height * 0.6),
            radiusX: upperBounds.width * 0.15,
            radiusY: upperBounds.height * 0.04,
            alpha: 0.08 * intensityRatio,
            blur: upperBlur,
            rotation: 0,
            edgeSoftness: 0.6,
            tint: '255,244,246'
          },
          {
            centerX: upperBounds.minX + (upperBounds.width * 0.5),
            centerY: upperBounds.minY + (upperBounds.height * 0.58),
            radiusX: upperBounds.width * 0.08,
            radiusY: upperBounds.height * 0.02,
            alpha: 0.12 * intensityRatio,
            blur: upperBlur * 0.3,
            rotation: 0,
            edgeSoftness: 0.4
          }
        ]
      }
    ]);
  }

  if (placement === 'lower' || placement === 'both') {
    const lowerWetFilm = [
      {
        centerX: lowerBounds.minX + (lowerBounds.width * 0.5),
        centerY: lowerBounds.minY + (lowerBounds.height * 0.5),
        radiusX: lowerBounds.width * 0.22,
        radiusY: lowerBounds.height * 0.08,
        alpha: 0.1 * intensityRatio,
        blur: lowerBlur,
        rotation: 0,
        edgeSoftness: 0.6,
        tint: '255,242,245'
      },
      {
        centerX: lowerBounds.minX + (lowerBounds.width * 0.5),
        centerY: lowerBounds.minY + (lowerBounds.height * 0.52),
        radiusX: lowerBounds.width * 0.15,
        radiusY: lowerBounds.height * 0.05,
        alpha: 0.08 * intensityRatio,
        blur: lowerBlur * 0.9,
        rotation: 0,
        edgeSoftness: 0.56,
        tint: '255,245,247'
      }
    ];

    const lowerSoftFragments = buildGlossSparkleDescriptors({
      bounds: lowerBounds,
      count: 24,
      startSeed: lowerBounds.minX + lowerBounds.minY + lowerBounds.width,
      focusX: 0.5,
      focusY: 0.5,
      spreadX: 0.45,
      spreadY: 0.18,
      intensityRatio: 0.35 * intensityRatio,
      baseRadiusX: 0.015,
      baseRadiusY: 0.025,
      blur: lowerBlur * 0.2,
      rotation: 0
    }).map((descriptor) => ({
      ...descriptor,
      edgeSoftness: 0.38,
      tint: '255,249,250'
    }));

    const lowerClusterDots = buildGlossClusterRows({
      bounds: lowerBounds,
      rows: [
        { count: 12, offsetY: -0.04, curve: 0.02, alphaMultiplier: 0.8, edgeSoftness: 0.25 },
        { count: 16, offsetY: 0.0, curve: 0.01, alphaMultiplier: 1.0, edgeSoftness: 0.2 },
        { count: 14, offsetY: 0.04, curve: 0.0, alphaMultiplier: 0.85, edgeSoftness: 0.2 }
      ],
      focusX: 0.5,
      focusY: 0.5,
      spreadX: 0.45,
      spreadY: 0.15,
      baseRadiusX: 0.008,
      baseRadiusY: 0.018,
      intensityRatio: 0.85 * intensityRatio,
      rotation: 0,
      fanOut: 0.25,
      blur: 0,
      tint: '255,255,255',
      seedOffset: lowerBounds.maxX + lowerBounds.height
    });

    const lowerSpecularCores = buildGlossClusterRows({
      bounds: lowerBounds,
      rows: [
        { count: 8, offsetY: -0.02, curve: 0.01, alphaMultiplier: 1.1, edgeSoftness: 0.15 },
        { count: 10, offsetY: 0.02, curve: 0.0, alphaMultiplier: 1.1, edgeSoftness: 0.15 }
      ],
      focusX: 0.5,
      focusY: 0.5,
      spreadX: 0.35,
      spreadY: 0.1,
      baseRadiusX: 0.005,
      baseRadiusY: 0.012,
      intensityRatio: 1.0 * intensityRatio,
      rotation: 0,
      fanOut: 0.2,
      blur: 0,
      tint: '255,255,255',
      seedOffset: lowerBounds.minX + lowerBounds.maxY
    });

    paintGlossPasses(lowerLipPoints, [
      {
        compositeOperation: 'screen',
        descriptors: lowerWetFilm
      },
      {
        compositeOperation: 'lighter',
        descriptors: [...lowerSoftFragments, ...lowerClusterDots]
      },
      {
        compositeOperation: 'lighter',
        descriptors: lowerSpecularCores
      }
    ]);
  }
};

export class LayeredMakeupRenderer {
  constructor() {
    this.baseLayer = createLayerCanvas();
    this.makeupLayer = createLayerCanvas();
    this.effectLayer = createLayerCanvas();
    this.finalLayer = createLayerCanvas();
    this.textureLayer = createLayerCanvas();
    this.detailLayer = createLayerCanvas();
    this.maskLayer = createLayerCanvas();
    this.blurLayer = createLayerCanvas();
    this.backend = this.baseLayer && this.makeupLayer && this.effectLayer && this.finalLayer && this.textureLayer && this.detailLayer && this.maskLayer && this.blurLayer
      ? 'layered-canvas'
      : 'canvas-2d';
  }

  setSize(width, height) {
    [this.baseLayer, this.makeupLayer, this.effectLayer, this.finalLayer, this.textureLayer, this.detailLayer, this.maskLayer, this.blurLayer].forEach((canvas) => {
      if (!canvas) return;
      canvas.width = width;
      canvas.height = height;
    });
  }

  renderFrame({ outputCanvas, source, landmarks, width, height, effects = [], intensity, finish = 'natural', virtualTryOnSettings = {}, renderMode = 'video' }) {
    if (!outputCanvas || !source || !landmarks?.length || !width || !height) return;

    const {
      lipsUpperLateralPull = -0.06,
      lipsUpperCenterPull = 0.10,
      lipsUpperBottomEdgePull = 0.05,
      lipsLowerExpansion = -0.07,
      lipsSkinMaskPull = -0.15,
      lipGlossPlacement = 'both',
      lipGlossIntensity = 52,
      lipLinerThickness = 1,
      lipLinerSoftness = 1,
      lipLinerRoundness = 1,
      lipLinerCupidBowBoost = 1,
      lipLinerLowerCenterBoost = 1,
      cheeksHorizontalOffset = 0,
      cheeksVerticalOffset = 0,
      cheeksRadiusScale = 1.15,
      eyeshadowLift = 0,
      eyeshadowWidthScale = 1,
      eyeshadowHeightScale = 1,
      eyeshadowOuterLowering = 0,
      eyeshadowInnerLowering = 0,
      eyeshadowInnerTopLowering = 0,
      eyeshadowInnerBrowGap = 0.18,
      eyeshadowInnerSoftness = 0.35,
      eyeshadowOuterSoftness = 0.3,
      eyeshadowEdgeSoftness = 1,
      eyeshadowTextureScale = 1,
      eyeshadowCenterIntensity = 1,
      lashesThicknessScale = 1,
      lashesLift = 0,
      browsLift = 0,
      browsWidthScale = 1,
      browsThicknessScale = 1,
      faceScale = 1,
      faceVerticalOffset = 0
    } = virtualTryOnSettings;

    const finishConfig = FINISH_PRESETS[finish] || FINISH_PRESETS.natural;

    const targetCanvas = this.finalLayer || outputCanvas;
    const baseCanvas = this.baseLayer || outputCanvas;
    const makeupCanvas = this.makeupLayer || outputCanvas;
    const effectCanvas = this.effectLayer || createLayerCanvas() || outputCanvas;
    const textureCanvas = this.textureLayer || createLayerCanvas() || outputCanvas;
    const detailCanvas = this.detailLayer || createLayerCanvas() || outputCanvas;
    const maskCanvas = this.maskLayer || createLayerCanvas() || outputCanvas;
    const blurCanvas = this.blurLayer || createLayerCanvas() || outputCanvas;

    baseCanvas.width = width;
    baseCanvas.height = height;
    makeupCanvas.width = width;
    makeupCanvas.height = height;
    effectCanvas.width = width;
    effectCanvas.height = height;
    targetCanvas.width = width;
    targetCanvas.height = height;
    textureCanvas.width = width;
    textureCanvas.height = height;
    detailCanvas.width = width;
    detailCanvas.height = height;
    maskCanvas.width = width;
    maskCanvas.height = height;
    blurCanvas.width = width;
    blurCanvas.height = height;

    const baseCtx = baseCanvas.getContext('2d');
    const makeupCtx = makeupCanvas.getContext('2d');
    const effectCtx = effectCanvas.getContext('2d');
    const finalCtx = targetCanvas.getContext('2d');
    const textureCtx = textureCanvas.getContext('2d');
    const detailCtx = detailCanvas.getContext('2d', { willReadFrequently: true }) || detailCanvas.getContext('2d');
    const maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true }) || maskCanvas.getContext('2d');
    const blurCtx = blurCanvas.getContext('2d', { willReadFrequently: true }) || blurCanvas.getContext('2d');

    baseCtx.clearRect(0, 0, width, height);
    makeupCtx.clearRect(0, 0, width, height);
    finalCtx.clearRect(0, 0, width, height);

    baseCtx.drawImage(source, 0, 0, width, height);

    const faceOvalPoints = buildPoints(landmarks, FACE_OVAL, width, height);
    const faceBounds = getBounds(faceOvalPoints);
    const faceWidth = faceBounds.width || Math.abs((landmarks[454]?.x || 0.8) - (landmarks[234]?.x || 0.2)) * width;
    const faceHeight = faceBounds.height || height * 0.35;

    effects.forEach(({
      target,
      color,
      intensity: effectIntensity = 100,
      opacity = 100,
      hasTextureSource = false,
      textureImage = null,
      texturePreprocessEnabled = false,
      textureRemoveLightingEnabled = false,
      textureUniformBrightnessEnabled = false,
      textureOpacity = 100
    }) => {
      const targetMeta = TARGET_META[target] || TARGET_META.lips;
      const blendMode = target === 'cheeks'
        ? 'soft-light'
        : (finishConfig.blendMode || 'multiply');
      const intensityRatio = Math.max(((intensity || 75) / 100) * (Math.max(effectIntensity, 0) / 100), 0);
      const opacityRatio = Math.max(0, Math.min(1, Number(opacity) / 100));
      const textureOpacityRatio = Math.max(0, Math.min(1, Number(textureOpacity) / 100));
      const effectiveIntensityRatio = target === 'eyeshadow'
        ? intensityRatio * (1 + (Math.max(intensityRatio - 0.55, 0) * 1.8))
        : target === 'cheeks'
          ? Math.pow(intensityRatio, 0.82) * (1 + (Math.max(intensityRatio - 0.35, 0) * 1.8))
          : intensityRatio;
      const alpha = Math.min(
        0.92,
        ((targetMeta.alpha || 0.4) * effectiveIntensityRatio * opacityRatio) * (finishConfig.alphaMultiplier || 1)
      );
      const blur = (targetMeta.blur || 0) * (finishConfig.blurMultiplier || 1);
      const tint = hexToRgba(color, alpha);
      const shouldUseTextureOnly = hasTextureSource === true;
      effectCtx.clearRect(0, 0, width, height);

      if (target === 'lips') {
      const rawUpperOuter = buildPoints(landmarks, UPPER_LIP_OUTER, width, height);
      const rawUpperInner = buildPoints(landmarks, UPPER_LIP_INNER, width, height);
      const lowerOuter = buildPoints(landmarks, LOWER_LIP_OUTER, width, height);
      const lowerInner = buildPoints(landmarks, LOWER_LIP_INNER, width, height);

      // Ajuste da abertura do lábio superior (linha de baixo do lábio de cima)
      // Quando valores positivos são aplicados (ex: 0.3), queremos que a linha de baixo DESÇA.
      // O pullPointsTowards aproxima (pull positivo) ou afasta (pull negativo) o primeiro array em direção ao segundo.
      // Aqui, rawUpperInner (linha de baixo do lábio superior) e rawUpperOuter (linha de cima do lábio superior).
      // Para fazer a linha de baixo DESCER (se afastar da de cima), precisamos empurrá-la para longe, ou seja, pull NEGATIVO.
      const upperInner = pullPointsTowards(rawUpperInner, rawUpperOuter, -lipsUpperBottomEdgePull);

      // RECALIBRAGEM FINA DO LÁBIO SUPERIOR E INFERIOR
      // Lábio superior: Subimos levemente as extremidades sem mexer no centro (arco do cupido).
      // Para subir, aplicamos um fator de "pull" negativo, empurrando o ponto para fora.
      const upperOuter = shapeUpperLipOuter({
        rawUpperOuter,
        upperInner,
        lipsUpperLateralPull,
        lipsUpperCenterPull
      });

      const fullLipsInner = [...upperInner, ...[...lowerInner].reverse().slice(1, -1)];
      const averageLipGap = getAverageLipGap(upperInner, lowerInner);
      const shouldCutInnerMouth = averageLipGap > Math.max(height * 0.0075, 2.4);

      const upperLip = buildClosedLipBand(upperOuter, upperInner);
      
      const expandedLowerOuter = pullPointsTowards(lowerOuter, lowerInner, lipsLowerExpansion);
      const expandedLowerLip = buildClosedLipBand(expandedLowerOuter, lowerInner);
      const fullLipsOuter = [...upperOuter, ...[...expandedLowerOuter].reverse().slice(1, -1)];
      const lipsBounds = getBounds(fullLipsOuter);

      // Quando a cor usa imagem/textura, aplicamos o bitmap dentro do contorno
      // dos lábios; caso contrário, mantemos a tinta sólida original.
      if (textureImage) {
        const preparedTextureImage = (texturePreprocessEnabled || textureRemoveLightingEnabled || textureUniformBrightnessEnabled)
          ? getOrCreatePreprocessedTexture(textureImage, renderMode, {
            removeLighting: textureRemoveLightingEnabled || texturePreprocessEnabled,
            uniformBrightness: textureUniformBrightnessEnabled || texturePreprocessEnabled
          })
          : textureImage;
        const textureStrength = Math.max(0, Math.min(effectiveIntensityRatio, 1));
        const textureAlpha = Math.min(Math.max(Math.pow(textureStrength, renderMode === 'photo' ? 0.72 : 0.84) * 0.99 * textureOpacityRatio, 0.02), 0.99);
        const textureBlur = renderMode === 'photo'
          ? Math.max(blur * 0.015, 0)
          : Math.max(blur * 0.04, 0.08);
        const highlightAlpha = renderMode === 'photo'
          ? Math.min(Math.max(Math.pow(textureStrength, 0.88) * 0.36 * textureOpacityRatio, 0), 0.42)
          : Math.min(Math.max(Math.pow(textureStrength, 0.95) * 0.22 * textureOpacityRatio, 0), 0.28);

        textureCtx.clearRect(0, 0, width, height);
        detailCtx.clearRect(0, 0, width, height);
        maskCtx.clearRect(0, 0, width, height);
        blurCtx.clearRect(0, 0, width, height);

        fillProjectedTextureMask(
          textureCtx,
          fullLipsOuter,
          preparedTextureImage,
          lipsBounds,
          {
            alpha: textureAlpha,
            blendMode: 'source-over',
            extraFilter: renderMode === 'photo' ? 'saturate(1.24) contrast(1.12)' : 'saturate(1.12) contrast(1.06)',
            blur: textureBlur,
            overscan: renderMode === 'photo' ? 1.1 : 1.06,
            anchorY: 0.5
          }
        );
        fillProjectedTextureMask(
          textureCtx,
          fullLipsOuter,
          preparedTextureImage,
          lipsBounds,
          {
            alpha: highlightAlpha,
            blendMode: 'screen',
            extraFilter: 'brightness(1.14) saturate(1.08)',
            blur: renderMode === 'photo' ? 0 : Math.max(textureBlur * 0.25, 0),
            overscan: renderMode === 'photo' ? 1.1 : 1.06,
            anchorY: 0.5
          }
        );

        maskCtx.save();
        maskCtx.fillStyle = '#ffffff';
        drawPolygon(maskCtx, fullLipsOuter);
        maskCtx.fill();
        maskCtx.restore();

        maskPolygon(textureCtx, fullLipsOuter, 0.08);
        if (shouldCutInnerMouth) {
          cutPolygon(textureCtx, fullLipsInner, 0.15);
        }

        if (renderMode === 'photo') {
          blurCtx.save();
          blurCtx.filter = 'blur(3px)';
          blurCtx.drawImage(source, 0, 0, width, height);
          blurCtx.restore();

          const sampleBounds = expandBounds(lipsBounds, 4, width, height);
          const textureData = textureCtx.getImageData(sampleBounds.minX, sampleBounds.minY, sampleBounds.width, sampleBounds.height);
          const sourceData = baseCtx.getImageData(sampleBounds.minX, sampleBounds.minY, sampleBounds.width, sampleBounds.height);
          const blurredSourceData = blurCtx.getImageData(sampleBounds.minX, sampleBounds.minY, sampleBounds.width, sampleBounds.height);
          const maskData = maskCtx.getImageData(sampleBounds.minX, sampleBounds.minY, sampleBounds.width, sampleBounds.height);
          const outputData = detailCtx.createImageData(sampleBounds.width, sampleBounds.height);

          for (let index = 0; index < textureData.data.length; index += 4) {
            const maskAlpha = maskData.data[index + 3] / 255;
            const texturePixelAlpha = (textureData.data[index + 3] / 255) * maskAlpha;

            if (texturePixelAlpha <= 0) continue;

            const texR = textureData.data[index];
            const texG = textureData.data[index + 1];
            const texB = textureData.data[index + 2];
            const srcLum = getLuminance(sourceData.data[index], sourceData.data[index + 1], sourceData.data[index + 2]);
            const blurLum = getLuminance(blurredSourceData.data[index], blurredSourceData.data[index + 1], blurredSourceData.data[index + 2]);
            const rawDetail = (srcLum - blurLum) / 255;
            const shadeFactor = rawDetail < 0
              ? clampValue(1 + (rawDetail * 1.5), 0.62, 1.06)
              : clampValue(1 + (rawDetail * 0.95), 0.94, 1.38);
            const sparkleLift = Math.max(rawDetail, 0) * 28;

            outputData.data[index] = clampValue((texR * shadeFactor) + sparkleLift, 0, 255);
            outputData.data[index + 1] = clampValue((texG * shadeFactor) + sparkleLift, 0, 255);
            outputData.data[index + 2] = clampValue((texB * shadeFactor) + sparkleLift, 0, 255);
            outputData.data[index + 3] = clampValue(textureData.data[index + 3] * maskAlpha, 0, 255);
          }

          detailCtx.putImageData(outputData, sampleBounds.minX, sampleBounds.minY);
          maskPolygon(detailCtx, fullLipsOuter, 0);
          effectCtx.drawImage(detailCanvas, 0, 0, width, height);
          drawClippedSourceDetail(effectCtx, source, fullLipsOuter, fullLipsInner, shouldCutInnerMouth, {
            alpha: 0.16 * textureStrength,
            blendMode: 'soft-light',
            extraFilter: 'contrast(1.08)'
          });
        } else {
          drawClippedSourceDetail(textureCtx, source, fullLipsOuter, fullLipsInner, shouldCutInnerMouth, {
            alpha: 0.18 * textureStrength,
            blendMode: 'soft-light',
            extraFilter: 'contrast(1.04)'
          });
          effectCtx.drawImage(textureCanvas, 0, 0, width, height);
        }
      } else if (!shouldUseTextureOnly) {
        fillSoftPolygon(effectCtx, upperLip, tint, Math.max(blur * 0.4, 1.0), blendMode);
        fillSoftPolygon(effectCtx, expandedLowerLip, tint, Math.max(blur * 0.4, 1.0), blendMode);
      }

      // Usamos a máscara de contenção para manter o batom na silhueta ajustada
      maskPolygon(effectCtx, fullLipsOuter, Math.max(blur * 0.2, 0.5));
      
      // Apagador moderado (ainda importante para evitar vazamento central)
      const skinAbove = buildClosedLipBand(
        pullPointsTowards(rawUpperOuter, upperInner, lipsSkinMaskPull), 
        upperOuter 
      );
      cutPolygon(effectCtx, skinAbove, Math.max(blur * 0.2, 0.5));

      // Corta a abertura interna da boca
      // Quando a boca está fechada, não podemos abrir um "buraco" artificial
      // entre os lábios; o recorte interno só entra quando a abertura real existe.
      if (shouldCutInnerMouth) {
        cutPolygon(effectCtx, fullLipsInner, Math.max(blur * 0.15, 0.5));
      }

      renderLipGlossHighlight(effectCtx, upperLip, expandedLowerLip, {
        placement: lipGlossPlacement,
        intensity: lipGlossIntensity,
        renderMode
      });
    }

    if (target === 'lip_liner') {
      const rawUpperOuter = buildPoints(landmarks, UPPER_LIP_OUTER, width, height);
      const rawUpperInner = buildPoints(landmarks, UPPER_LIP_INNER, width, height);
      const lowerOuter = buildPoints(landmarks, LOWER_LIP_OUTER, width, height);
      const lowerInner = buildPoints(landmarks, LOWER_LIP_INNER, width, height);
      const normalizedThickness = clampValue(lipLinerThickness || 1, 0.6, 1.8);
      const normalizedSoftness = clampValue(lipLinerSoftness || 1, 0.6, 1.8);
      const normalizedRoundness = clampValue(lipLinerRoundness || 1, 0.7, 1.6);
      const normalizedCupidBowBoost = clampValue(lipLinerCupidBowBoost || 1, 0.5, 1.8);
      const normalizedLowerCenterBoost = clampValue(lipLinerLowerCenterBoost || 1, 0.5, 1.8);

      const upperInner = pullPointsTowards(rawUpperInner, rawUpperOuter, -lipsUpperBottomEdgePull);
      
      const upperOuterPulled = shapeUpperLipOuter({
        rawUpperOuter,
        upperInner,
        lipsUpperLateralPull,
        lipsUpperCenterPull
      });

      // O labio superior precisa de uma expansao mais contida para nao criar
      // uma linha acima do vermilion border; o inferior pode receber um pouco
      // mais de alcance para manter a base bem definida.
      const upperLipExpansionFactor = -0.016;
      const lowerLipExpansionFactor = -0.05;
      const upperOuter = pullPointsTowards(upperOuterPulled, upperInner, upperLipExpansionFactor);
      const lowerOuterExpanded = pullPointsTowards(lowerOuter, lowerInner, lowerLipExpansionFactor);

      const fullLipsOuterRaw = [...upperOuter, ...[...lowerOuterExpanded].reverse().slice(1, -1)];
      const fullLipsInnerRaw = [...upperInner, ...[...lowerInner].reverse().slice(1, -1)];

      const roundnessPasses = normalizedRoundness > 1.18 ? 3 : 2;
      const tension = 0.22 + ((normalizedRoundness - 1) * 0.15);

      // Indices para proteger da suavização passa-baixa e evitar achatamento:
      // 5: pico central superior (arco do cupido)
      // 0 e 10: cantos esquerdo e direito da boca
      // 15: centro exato do lábio inferior (dependendo da quantia de pontos no lowerOuter)
      const protectedIndices = [0, 5, 10];

      const fullLipsOuterBase = smoothClosedPointSequence(fullLipsOuterRaw, {
        smoothX: true, 
        smoothY: true, 
        iterations: roundnessPasses, 
        tension: clampValue(tension, 0.1, 0.4),
        preserveIndices: protectedIndices
      });
      const lipCenter = averagePoint(fullLipsOuterBase);
      const fullLipsOuterSmoothed = scalePointsAroundCenter(
        fullLipsOuterBase,
        lipCenter,
        1 + (0.002 * normalizedThickness),
        1
      );

      const upperOutlineSmoothed = fullLipsOuterSmoothed.slice(0, 11);
      const lowerOutlineSmoothed = [
        fullLipsOuterSmoothed[0],
        ...[...fullLipsOuterSmoothed.slice(11)].reverse(),
        fullLipsOuterSmoothed[10]
      ];

      const bandThickness = clampValue(0.14 * normalizedThickness, 0.08, 0.26);
      const hazeThickness = clampValue(0.21 * normalizedThickness, 0.12, 0.34);

      const fullBandInner = pullPointsTowards(fullLipsOuterSmoothed, fullLipsInnerRaw, bandThickness);
      const fullHazeInner = pullPointsTowards(fullLipsOuterSmoothed, fullLipsInnerRaw, hazeThickness);

      const fullBand = buildClosedLipBand(fullLipsOuterSmoothed, fullBandInner);
      const fullHazeBand = buildClosedLipBand(fullLipsOuterSmoothed, fullHazeInner);

      const lipBounds = getBounds(fullLipsOuterSmoothed);
      
      const softnessOpacityFactor = clampValue(1.04 - ((normalizedSoftness - 1) * 0.22), 0.76, 1.08);
      const softnessBlurFactor = clampValue(0.9 + ((normalizedSoftness - 1) * 0.42), 0.72, 1.32);
      const hazeTint = setColorAlpha(tint, (renderMode === 'photo' ? 0.56 : 0.62) * softnessOpacityFactor);
      const linerTint = setColorAlpha(tint, (renderMode === 'photo' ? 0.7 : 0.78) * softnessOpacityFactor);
      const upperAccentTint = setColorAlpha(tint, (renderMode === 'photo' ? 0.72 : 0.8) * normalizedCupidBowBoost * softnessOpacityFactor);
      const lowerAccentTint = setColorAlpha(tint, (renderMode === 'photo' ? 0.62 : 0.7) * normalizedLowerCenterBoost * softnessOpacityFactor);
      
      const contourStrokeWidth = Math.max(lipBounds.width * 0.0106 * normalizedThickness, width * 0.00145 * normalizedThickness, 0.9);
      const accentStrokeWidth = contourStrokeWidth * 1.3;

      fillSplinePolygon(effectCtx, fullHazeBand, hazeTint, Math.max(blur * 0.9 * softnessBlurFactor, 1.08), blendMode);
      fillSplinePolygon(effectCtx, fullBand, linerTint, Math.max(blur * 0.42 * softnessBlurFactor, 0.72), blendMode);
      
      drawSplineStroke(effectCtx, fullLipsOuterSmoothed, linerTint, contourStrokeWidth, Math.max(blur * 0.14 * softnessBlurFactor, 0.18), blendMode);

      const cupidBowPath = upperOutlineSmoothed.slice(3, 8);
      const lowerCenterPath = lowerOutlineSmoothed.slice(2, 9);
      
      drawOpenSplineStroke(effectCtx, cupidBowPath, upperAccentTint, accentStrokeWidth, Math.max(blur * 0.08 * softnessBlurFactor, 0.14), blendMode);
      drawOpenSplineStroke(effectCtx, lowerCenterPath, lowerAccentTint, accentStrokeWidth * 0.8, Math.max(blur * 0.1 * softnessBlurFactor, 0.16), blendMode);

      maskSplinePolygon(effectCtx, fullLipsOuterSmoothed, Math.max(blur * 0.06 * softnessBlurFactor, 0.18));

      const skinAboveRaw = pullPointsTowards(rawUpperOuter, upperInner, lipsSkinMaskPull * 0.55);
      const skinAbove = buildClosedLipBand(skinAboveRaw, upperOutlineSmoothed);
      cutPolygon(effectCtx, skinAbove, Math.max(blur * 0.16 * softnessBlurFactor, 0.24));
    }

    if (target === 'eyeshadow') {
      const interpolateArray = (pts, targetCount) => {
        if (pts.length === targetCount) return pts;
        const res = [];
        for (let i = 0; i < targetCount; i++) {
          const t = i / (targetCount - 1);
          const floatIndex = t * (pts.length - 1);
          const idx0 = Math.floor(floatIndex);
          const idx1 = Math.min(idx0 + 1, pts.length - 1);
          const localT = floatIndex - idx0;
          res.push({
            x: pts[idx0].x * (1 - localT) + pts[idx1].x * localT,
            y: pts[idx0].y * (1 - localT) + pts[idx1].y * localT,
          });
        }
        return res;
      };

      const buildShadowPolygon = (browIndices, eyeIndices) => {
        let browPoints = sortPointsByX(buildPoints(landmarks, browIndices, width, height));
        const eyeUpperPoints = sortPointsByX(buildPoints(landmarks, eyeIndices, width, height));
        if (!browPoints.length || !eyeUpperPoints.length) return [];

        browPoints = interpolateArray(browPoints, eyeUpperPoints.length);

        const pointCount = eyeUpperPoints.length;
        const trimmedBrow = browPoints;
        const trimmedEye = eyeUpperPoints;
        const eyeBounds = getBounds(trimmedEye);
        const verticalGap = trimmedEye.reduce((sum, eyePoint, index) => (
          sum + Math.abs((trimmedBrow[index]?.y ?? eyePoint.y) - eyePoint.y)
        ), 0) / Math.max(pointCount, 1);
        const liftDistance = -(eyeshadowLift || 0) * Math.max(verticalGap, faceHeight * 0.045, 1);
        const widthScale = Math.max(eyeshadowWidthScale || 1, 0.4);
        const eyeCenterX = trimmedEye.reduce((sum, point) => sum + point.x, 0) / Math.max(pointCount, 1);
        const noseTipX = (landmarks[1] ? landmarks[1].x : 0.5) * width;
        const isLeftScreenEye = eyeCenterX < noseTipX;

        const topContourRaw = trimmedEye.map((eyePoint, index) => {
          const browPoint = trimmedBrow[index] || eyePoint;
          const t = pointCount === 1 ? 0.5 : index / (pointCount - 1);
          const centerWeight = 1 - Math.abs((t * 2) - 1);
          const innerFactor = isLeftScreenEye ? t : (1 - t);
          const outerFactor = 1 - innerFactor;
          const isInnerEdge = innerFactor > 0.72;
          const horizontalDirection = t < 0.5 ? -1 : 1;
          const widthExtension = (widthScale - 1) * eyeBounds.width * (
            0.08 +
            (outerFactor * 0.42) +
            (innerFactor * 0.12)
          ) * Math.max(centerWeight, 0.1);
          const safeBrowGap = Math.max(verticalGap * (isInnerEdge ? eyeshadowInnerBrowGap : 0.09), 1.2);
          
          const maxShadowY = browPoint.y + safeBrowGap;
          const minShadowY = eyePoint.y - Math.max(eyeBounds.height * 0.08, 1);
          const hScale = Math.max(eyeshadowHeightScale || 1, 0.1);
          
          let candidateY = minShadowY - (minShadowY - maxShadowY) * hScale;
          candidateY -= (liftDistance * 0.82);
          candidateY = Math.max(candidateY, maxShadowY);
          
          const outerCornerShiftY = (eyeshadowOuterLowering || 0) * Math.pow(outerFactor, 2) * Math.max(verticalGap * 0.8, eyeBounds.height * 0.5, 1);
          
          const strictInnerFactor = Math.pow(Math.max(0, (innerFactor - 0.6) * 2.5), 2);
          const innerCornerShiftY = (eyeshadowInnerLowering || 0) * strictInnerFactor * Math.max(verticalGap * 0.8, eyeBounds.height * 0.5, 1);
          
          const upperInnerFactor = Math.pow(Math.max(0, (innerFactor - 0.75) * 4), 2);
          const innerTopShiftY = (eyeshadowInnerTopLowering || 0) * upperInnerFactor * Math.max(verticalGap * 1.2, eyeBounds.height * 0.8, 1);
          
          return {
            x: browPoint.x + (horizontalDirection * widthExtension),
            y: candidateY + outerCornerShiftY + innerCornerShiftY + innerTopShiftY
          };
        });
        const topContour = smoothPointSequence(topContourRaw, { smoothX: false, smoothY: true });

        const bottomContour = [...trimmedEye].reverse().map((eyePoint, reverseIndex) => {
          const index = pointCount - 1 - reverseIndex;
          const t = pointCount === 1 ? 0.5 : index / (pointCount - 1);
          const centerWeight = 1 - Math.abs((t * 2) - 1);
          const innerFactor = isLeftScreenEye ? t : (1 - t);
          const outerFactor = 1 - innerFactor;
          const horizontalDirection = t < 0.5 ? -1 : 1;
          const widthExtension = (widthScale - 1) * eyeBounds.width * (
            0.05 +
            (outerFactor * 0.28) +
            (innerFactor * 0.08)
          ) * Math.max(centerWeight, 0.1);
          
          const outerCornerShiftY = (eyeshadowOuterLowering || 0) * outerFactor * Math.max(verticalGap * 0.8, eyeBounds.height * 0.5, 1);
          
          return {
            x: eyePoint.x + (horizontalDirection * widthExtension),
            y: eyePoint.y + Math.max(eyeBounds.height * (0.12 + (centerWeight * 0.04)), 1) + outerCornerShiftY
          };
        });

        return [...topContour, ...bottomContour];
      };

      const buildEyeshadowFade = (bounds, side, softness) => {
        const strength = Math.max(0, Math.min(softness || 0, 0.9));
        if (strength <= 0.001) return null;
        const fadeWidth = Math.max(bounds.width * (0.08 + (strength * 0.16)), 3);
        const taperWidth = fadeWidth * 0.6;
        const topY = bounds.minY - Math.max(bounds.height * 0.08, 1);
        const bottomY = bounds.maxY + Math.max(bounds.height * 0.14, 1);
        if (side === 'left') {
          return {
            points: [
              { x: bounds.minX - 1, y: topY },
              { x: bounds.minX + fadeWidth, y: topY },
              { x: bounds.minX + taperWidth, y: bottomY },
              { x: bounds.minX - 1, y: bottomY }
            ],
            opacity: 0.18 + (strength * 0.42)
          };
        }

        return {
          points: [
            { x: bounds.maxX - fadeWidth, y: topY },
            { x: bounds.maxX + 1, y: topY },
            { x: bounds.maxX + 1, y: bottomY },
            { x: bounds.maxX - taperWidth, y: bottomY }
          ],
          opacity: 0.18 + (strength * 0.42)
        };
      };

      const fillEyeshadow = (points) => {
        if (!points.length) return;
        const bounds = getBounds(points);
        const noseTipX = (landmarks[1] ? landmarks[1].x : 0.5) * width;
        const eyeCenterX = bounds.minX + (bounds.width / 2);
        const innerSide = eyeCenterX < noseTipX ? 'right' : 'left';
        const outerSide = innerSide === 'left' ? 'right' : 'left';
        const center = averagePoint(points);

        if (textureImage) {
          const preparedTextureImage = (texturePreprocessEnabled || textureRemoveLightingEnabled || textureUniformBrightnessEnabled)
            ? getOrCreatePreprocessedTexture(textureImage, renderMode, {
              removeLighting: textureRemoveLightingEnabled || texturePreprocessEnabled,
              uniformBrightness: textureUniformBrightnessEnabled || texturePreprocessEnabled
            })
            : textureImage;

          const textureStrength = Math.max(0, Math.min(effectiveIntensityRatio, 1));
          const textureAlpha = Math.min(Math.max(Math.pow(textureStrength, renderMode === 'photo' ? 0.72 : 0.84) * 0.99 * textureOpacityRatio, 0.02), 0.99);
          
          const textureBlur = renderMode === 'photo'
            ? Math.max(blur * 0.015, 0)
            : Math.max(blur * 0.04, 0.08);

          detailCtx.clearRect(0, 0, width, height);

          fillProjectedTextureMaskSpline(
            detailCtx,
            points,
            preparedTextureImage,
            bounds,
            {
              alpha: textureAlpha,
              blendMode: 'source-over',
              extraFilter: renderMode === 'photo' ? 'saturate(1.24) contrast(1.12)' : 'saturate(1.12) contrast(1.06)',
              blur: textureBlur,
              overscan: 1.1,
              anchorY: 0.5,
              textureScale: eyeshadowTextureScale
            }
          );
          
          const highlightAlpha = renderMode === 'photo'
            ? Math.min(Math.max(Math.pow(textureStrength, 0.88) * 0.36 * textureOpacityRatio, 0), 0.42)
            : Math.min(Math.max(Math.pow(textureStrength, 0.95) * 0.22 * textureOpacityRatio, 0), 0.28);
            
          fillProjectedTextureMaskSpline(
            detailCtx,
            points,
            preparedTextureImage,
            bounds,
            {
              alpha: highlightAlpha,
              blendMode: 'screen',
              extraFilter: 'brightness(1.14) saturate(1.08)',
              blur: renderMode === 'photo' ? 0 : Math.max(textureBlur * 0.25, 0),
              overscan: 1.1,
              anchorY: 0.5,
              textureScale: eyeshadowTextureScale
            }
          );

        maskSplinePolygon(detailCtx, points, Math.max(blur * eyeshadowEdgeSoftness, 1));

        effectCtx.save();
        effectCtx.globalCompositeOperation = blendMode;
          effectCtx.drawImage(detailCanvas, 0, 0, width, height);
          effectCtx.restore();

        } else if (!shouldUseTextureOnly) {
          fillSplinePolygon(effectCtx, points, tint, Math.max(blur * eyeshadowEdgeSoftness, 1), blendMode);
        }

        const innerFade = buildEyeshadowFade(bounds, innerSide, eyeshadowInnerSoftness);
        const outerFade = buildEyeshadowFade(bounds, outerSide, eyeshadowOuterSoftness);
        if (innerFade) {
          softenPolygon(effectCtx, innerFade.points, Math.max(blur * 0.65, 1), innerFade.opacity);
        }
        if (outerFade) {
          softenPolygon(effectCtx, outerFade.points, Math.max(blur * 0.65, 1), outerFade.opacity);
        }

        const centerPoints = scalePointsAroundCenter(points, center, 0.56, 0.9);
        const normalizedCenterIntensity = Math.max(eyeshadowCenterIntensity || 1, 0.1);
        if (!shouldUseTextureOnly && normalizedCenterIntensity > 1.001) {
          const centerBoostTint = hexToRgba(color, Math.min(alpha * (normalizedCenterIntensity - 1) * 0.7, 0.72));
          fillSplinePolygon(effectCtx, centerPoints, centerBoostTint, Math.max(blur * 0.7, 1), blendMode);
        } else if (!shouldUseTextureOnly && normalizedCenterIntensity < 0.999) {
          softenSplinePolygon(
            effectCtx,
            centerPoints,
            Math.max(blur * 0.6, 1),
            Math.min((1 - normalizedCenterIntensity) * 0.75, 0.65)
          );
        }
      };

      fillEyeshadow(buildShadowPolygon(LEFT_BROW_LOWER, LEFT_EYE_UPPER));
      fillEyeshadow(buildShadowPolygon(RIGHT_BROW_LOWER, RIGHT_EYE_UPPER));

      const buildEyeCutLoop = (upperIndices, lowerIndices) => {
        const u = buildPoints(landmarks, upperIndices, width, height);
        const l = buildPoints(landmarks, lowerIndices, width, height);
        return [...u, ...l];
      };

      cutPolygon(effectCtx, buildEyeCutLoop(LEFT_EYE_UPPER, LEFT_EYE_LOWER), Math.max(blur * 0.15, 0.5));
      cutPolygon(effectCtx, buildEyeCutLoop(RIGHT_EYE_UPPER, RIGHT_EYE_LOWER), Math.max(blur * 0.15, 0.5));

      const maskDarkEyelashes = (indices) => {
        const points = buildPoints(landmarks, indices, width, height);
        if (points.length < 2) return;
        
        const bounds = getBounds(points);
        const padX = bounds.width * 0.2;
        const padY = bounds.height * 1.5; 
        
        const sx = Math.max(0, Math.floor(bounds.minX - padX));
        const sy = Math.max(0, Math.floor(bounds.minY - padY));
        const sw = Math.min(width - sx, Math.ceil(bounds.width + padX * 2));
        const sh = Math.min(height - sy, Math.ceil(bounds.height + padY * 1.5));

        if (sw <= 0 || sh <= 0) return;

        try {
          const baseData = baseCtx.getImageData(sx, sy, sw, sh).data;
          const effectData = effectCtx.getImageData(sx, sy, sw, sh);
          const data = effectData.data;

          for (let i = 0; i < data.length; i += 4) {
            if (data[i + 3] === 0) continue; 
            
            const r = baseData[i];
            const g = baseData[i + 1];
            const b = baseData[i + 2];
            
            const luma = (r * 0.299 + g * 0.587 + b * 0.114);
            
            if (luma < 95) {
              const factor = Math.max(0, luma - 20) / 75; 
              data[i + 3] = data[i + 3] * factor;
            }
          }
          effectCtx.putImageData(effectData, sx, sy);
        } catch (e) {
          // Fallback if cross-origin getImageData fails
          const upShift = -Math.max(bounds.height * 0.1, 1);
          const shiftedPoints = shiftPoints(points, 0, upShift);
          effectCtx.save();
          effectCtx.globalCompositeOperation = 'destination-out';
          effectCtx.lineWidth = Math.max(width * 0.008, 1.5);
          effectCtx.lineCap = 'round';
          effectCtx.lineJoin = 'round';
          effectCtx.globalAlpha = 0.55; 
          effectCtx.filter = `blur(${Math.max(blur * 0.3, 1)}px)`;
          effectCtx.beginPath();
          effectCtx.moveTo(shiftedPoints[0].x, shiftedPoints[0].y);
          for (let i = 1; i < shiftedPoints.length; i += 1) {
            effectCtx.lineTo(shiftedPoints[i].x, shiftedPoints[i].y);
          }
          effectCtx.stroke();
          effectCtx.restore();
        }
      };

      maskDarkEyelashes(LEFT_EYE_UPPER);
      maskDarkEyelashes(RIGHT_EYE_UPPER);
    }

    if (target === 'lashes') {
      const tuneLashLine = (points) => {
        const bounds = getBounds(points);
        const liftDistance = -(lashesLift || 0) * Math.max(bounds.height, faceHeight * 0.03, 1);
        return shiftPoints(points, 0, liftDistance);
      };
      const lashWidth = Math.max(width * 0.006 * Math.max(lashesThicknessScale || 1, 0.35), 1.5);
      drawStroke(effectCtx, tuneLashLine(buildPoints(landmarks, LEFT_EYE_UPPER, width, height)), tint, lashWidth, blur, blendMode);
      drawStroke(effectCtx, tuneLashLine(buildPoints(landmarks, RIGHT_EYE_UPPER, width, height)), tint, lashWidth, blur, blendMode);
    }

    if (target === 'brows') {
      const tuneBrows = (points) => {
        const bounds = getBounds(points);
        const center = averagePoint(points);
        const liftDistance = -(browsLift || 0) * Math.max(bounds.height, faceHeight * 0.04, 1);
        const shifted = shiftPoints(points, 0, liftDistance);
        const shiftedCenter = center ? { x: center.x, y: center.y + liftDistance } : averagePoint(shifted);
        return scalePointsAroundCenter(
          shifted,
          shiftedCenter,
          Math.max(browsWidthScale || 1, 0.4),
          Math.max(browsThicknessScale || 1, 0.4)
        );
      };
      fillSoftPolygon(effectCtx, tuneBrows(buildPoints(landmarks, LEFT_BROW, width, height)), tint, blur, blendMode);
      fillSoftPolygon(effectCtx, tuneBrows(buildPoints(landmarks, RIGHT_BROW, width, height)), tint, blur, blendMode);
    }

    if (target === 'face') {
      const verticalOffset = (faceVerticalOffset || 0) * Math.max(faceHeight, 1);
      const shiftedFaceOval = shiftPoints(faceOvalPoints, 0, verticalOffset);
      const shiftedFaceCenter = averagePoint(shiftedFaceOval);
      const adjustedFaceOval = scalePointsAroundCenter(
        shiftedFaceOval,
        shiftedFaceCenter,
        Math.max(faceScale || 1, 0.5),
        Math.max(faceScale || 1, 0.5)
      );
      const buildExpandedCutLoop = (upperIndices, lowerIndices, scaleX, scaleY) => {
        const upperPoints = buildPoints(landmarks, upperIndices, width, height);
        const lowerPoints = buildPoints(landmarks, lowerIndices, width, height);
        const shouldReverse = upperIndices[0] === lowerIndices[0];
        const loop = shouldReverse ? [...upperPoints, ...[...lowerPoints].reverse()] : [...upperPoints, ...lowerPoints];
        const center = averagePoint(loop);
        return scalePointsAroundCenter(loop, center, scaleX, scaleY);
      };
      const buildSoftCutLoop = (points, scaleX, scaleY) => (
        scalePointsAroundCenter(points, averagePoint(points), scaleX, scaleY)
      );
      const leftEyeHardCut = buildExpandedCutLoop(LEFT_EYE_UPPER, LEFT_EYE_LOWER, 1.24, 1.42);
      const rightEyeHardCut = buildExpandedCutLoop(RIGHT_EYE_UPPER, RIGHT_EYE_LOWER, 1.24, 1.42);
      const leftEyeSoftCut = buildSoftCutLoop(leftEyeHardCut, 1.06, 1.1);
      const rightEyeSoftCut = buildSoftCutLoop(rightEyeHardCut, 1.06, 1.1);
      const lipsHardCut = buildExpandedCutLoop(UPPER_LIP_OUTER, LOWER_LIP_OUTER, 1.15, 1.25);
      const lipsSoftCut = buildSoftCutLoop(lipsHardCut, 1.08, 1.12);

      fillSoftPolygon(effectCtx, adjustedFaceOval, tint, blur, blendMode);
      cutPolygon(effectCtx, leftEyeHardCut, 0);
      cutPolygon(effectCtx, rightEyeHardCut, 0);
      cutPolygon(effectCtx, lipsHardCut, 0);
      softenPolygon(effectCtx, leftEyeSoftCut, Math.max(blur * 0.55, 2.6), 0.96);
      softenPolygon(effectCtx, rightEyeSoftCut, Math.max(blur * 0.55, 2.6), 0.96);
      softenPolygon(effectCtx, lipsSoftCut, Math.max(blur * 0.45, 2.1), 0.94);
    }

    if (target === 'cheeks') {
      const leftEyeOuter = landmarks[33] ? { x: landmarks[33].x * width, y: landmarks[33].y * height } : null;
      const rightEyeOuter = landmarks[263] ? { x: landmarks[263].x * width, y: landmarks[263].y * height } : null;
      const leftMouthCorner = landmarks[61] ? { x: landmarks[61].x * width, y: landmarks[61].y * height } : null;
      const rightMouthCorner = landmarks[291] ? { x: landmarks[291].x * width, y: landmarks[291].y * height } : null;
      const leftFaceEdge = landmarks[234] ? { x: landmarks[234].x * width, y: landmarks[234].y * height } : null;
      const rightFaceEdge = landmarks[454] ? { x: landmarks[454].x * width, y: landmarks[454].y * height } : null;

      const fallbackLeftCenter = averagePoint(buildPoints(landmarks, [50, 101, 118, 205, 117, 116], width, height));
      const fallbackRightCenter = averagePoint(buildPoints(landmarks, [280, 330, 347, 425, 346, 345], width, height));
      const buildCheekCenter = (eyeOuter, mouthCorner, faceEdge, fallbackCenter) => {
        if (!eyeOuter || !mouthCorner || !faceEdge) return fallbackCenter;
        return {
          x: (eyeOuter.x * 0.23) + (mouthCorner.x * 0.34) + (faceEdge.x * 0.43),
          y: (eyeOuter.y * 0.4) + (mouthCorner.y * 0.6)
        };
      };

      const leftCenter = buildCheekCenter(leftEyeOuter, leftMouthCorner, leftFaceEdge, fallbackLeftCenter);
      const rightCenter = buildCheekCenter(rightEyeOuter, rightMouthCorner, rightFaceEdge, fallbackRightCenter);
      const sizeScale = Math.max(cheeksRadiusScale || 1.15, 0.4);
      const blushRadiusX = Math.max(faceWidth * 0.11, faceWidth * 0.17 * sizeScale);
      const blushRadiusY = Math.max(faceHeight * 0.07, faceHeight * 0.12 * sizeScale);
      const horizontalOffset = (cheeksHorizontalOffset || 0) * faceWidth;
      const verticalOffset = (cheeksVerticalOffset || 0) * faceHeight;
      const adjustedLeftCenter = leftCenter ? { x: leftCenter.x - horizontalOffset, y: leftCenter.y + verticalOffset } : null;
      const adjustedRightCenter = rightCenter ? { x: rightCenter.x + horizontalOffset, y: rightCenter.y + verticalOffset } : null;
      const cheekTilt = Math.PI / 7.2;
      const outwardShiftX = faceWidth * 0.028 * sizeScale;
      const upwardShiftY = -faceHeight * 0.018 * sizeScale;
      drawBlush(effectCtx, {
        center: adjustedLeftCenter,
        radiusX: blushRadiusX,
        radiusY: blushRadiusY,
        color: tint,
        blendMode,
        rotation: -cheekTilt,
        outwardShiftX: -outwardShiftX,
        outwardShiftY: upwardShiftY
      });
      drawBlush(effectCtx, {
        center: adjustedRightCenter,
        radiusX: blushRadiusX,
        radiusY: blushRadiusY,
        color: tint,
        blendMode,
        rotation: cheekTilt,
        outwardShiftX,
        outwardShiftY: upwardShiftY
      });
    }
      makeupCtx.drawImage(effectCanvas, 0, 0, width, height);
    });

    finalCtx.drawImage(baseCanvas, 0, 0, width, height);
    finalCtx.drawImage(makeupCanvas, 0, 0, width, height);
    applyFinishPass(finalCtx, width, height, finishConfig);

    if (targetCanvas !== outputCanvas) {
      outputCanvas.width = width;
      outputCanvas.height = height;
      const outCtx = outputCanvas.getContext('2d');
      outCtx.clearRect(0, 0, width, height);
      outCtx.drawImage(targetCanvas, 0, 0, width, height);
    }
  }
}
