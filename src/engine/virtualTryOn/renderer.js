import {
  FACE_OVAL,
  LEFT_BROW,
  LEFT_EYE_LOWER,
  LEFT_EYE_UPPER,
  LIPS_INNER,
  LOWER_LIP_INNER,
  LOWER_LIP_OUTER,
  LIPS_OUTER,
  RIGHT_BROW,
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

const drawPolygon = (ctx, points) => {
  if (points.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) {
    ctx.lineTo(points[i].x, points[i].y);
  }
  ctx.closePath();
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

export class LayeredMakeupRenderer {
  constructor() {
    this.baseLayer = createLayerCanvas();
    this.makeupLayer = createLayerCanvas();
    this.finalLayer = createLayerCanvas();
    this.backend = this.baseLayer && this.makeupLayer && this.finalLayer ? 'layered-canvas' : 'canvas-2d';
  }

  setSize(width, height) {
    [this.baseLayer, this.makeupLayer, this.finalLayer].forEach((canvas) => {
      if (!canvas) return;
      canvas.width = width;
      canvas.height = height;
    });
  }

  renderFrame({ outputCanvas, source, landmarks, width, height, effects = [], intensity, finish = 'natural', virtualTryOnSettings = {} }) {
    if (!outputCanvas || !source || !landmarks?.length || !width || !height) return;

    const {
      lipsUpperLateralPull = -0.06,
      lipsUpperCenterPull = 0.10,
      lipsUpperBottomEdgePull = 0.05,
      lipsLowerExpansion = -0.07,
      lipsSkinMaskPull = -0.15,
      cheeksHorizontalOffset = 0,
      cheeksVerticalOffset = 0,
      cheeksRadiusScale = 1.15,
      eyeshadowLift = 0,
      eyeshadowWidthScale = 1,
      eyeshadowHeightScale = 1,
      eyeshadowInnerBrowGap = 0.18,
      eyeshadowInnerSoftness = 0.35,
      eyeshadowOuterSoftness = 0.3,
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

    baseCanvas.width = width;
    baseCanvas.height = height;
    makeupCanvas.width = width;
    makeupCanvas.height = height;
    targetCanvas.width = width;
    targetCanvas.height = height;

    const baseCtx = baseCanvas.getContext('2d');
    const makeupCtx = makeupCanvas.getContext('2d');
    const finalCtx = targetCanvas.getContext('2d');

    baseCtx.clearRect(0, 0, width, height);
    makeupCtx.clearRect(0, 0, width, height);
    finalCtx.clearRect(0, 0, width, height);

    baseCtx.drawImage(source, 0, 0, width, height);

    const faceOvalPoints = buildPoints(landmarks, FACE_OVAL, width, height);
    const faceBounds = getBounds(faceOvalPoints);
    const faceWidth = faceBounds.width || Math.abs((landmarks[454]?.x || 0.8) - (landmarks[234]?.x || 0.2)) * width;
    const faceHeight = faceBounds.height || height * 0.35;

    effects.forEach(({ target, color, intensity: effectIntensity = 100 }) => {
      const targetMeta = TARGET_META[target] || TARGET_META.lips;
      const blendMode = target === 'cheeks'
        ? 'soft-light'
        : (finishConfig.blendMode || 'multiply');
      const intensityRatio = Math.max(((intensity || 75) / 100) * (Math.max(effectIntensity, 0) / 100), 0);
      const effectiveIntensityRatio = target === 'eyeshadow'
        ? intensityRatio * (1 + (Math.max(intensityRatio - 0.55, 0) * 1.8))
        : target === 'cheeks'
          ? Math.pow(intensityRatio, 0.82) * (1 + (Math.max(intensityRatio - 0.35, 0) * 1.8))
          : intensityRatio;
      const alpha = Math.min(
        0.92,
        ((targetMeta.alpha || 0.4) * effectiveIntensityRatio) * (finishConfig.alphaMultiplier || 1)
      );
      const blur = (targetMeta.blur || 0) * (finishConfig.blurMultiplier || 1);
      const tint = hexToRgba(color, alpha);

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
      const upperOuter = rawUpperOuter.map((pt, i) => {
        if ((i >= 1 && i <= 3) || (i >= 7 && i <= 9)) {
          const innerPt = upperInner[i];
          const pull = lipsUpperLateralPull;
          return {
            x: pt.x + (innerPt.x - pt.x) * pull,
            y: pt.y + (innerPt.y - pt.y) * pull
          };
        }
        if (i >= 4 && i <= 6) {
          const innerPt = upperInner[i];
          const pull = (i === 4 || i === 6) ? lipsUpperCenterPull : (lipsUpperCenterPull / 2);
          return {
            x: pt.x + (innerPt.x - pt.x) * pull,
            y: pt.y + (innerPt.y - pt.y) * pull
          };
        }
        return pt;
      });

      const fullLipsInner = [...upperInner, ...[...lowerInner].reverse().slice(1, -1)];
      const averageLipGap = getAverageLipGap(upperInner, lowerInner);
      const shouldCutInnerMouth = averageLipGap > Math.max(height * 0.0075, 2.4);

      const upperLip = buildClosedLipBand(upperOuter, upperInner);
      
      const expandedLowerOuter = pullPointsTowards(lowerOuter, lowerInner, lipsLowerExpansion);
      const expandedLowerLip = buildClosedLipBand(expandedLowerOuter, lowerInner);
      const fullLipsOuter = [...upperOuter, ...[...expandedLowerOuter].reverse().slice(1, -1)];

      // Pintamos os lábios
      fillSoftPolygon(makeupCtx, upperLip, tint, Math.max(blur * 0.4, 1.0), blendMode);
      fillSoftPolygon(makeupCtx, expandedLowerLip, tint, Math.max(blur * 0.4, 1.0), blendMode);

      // Usamos a máscara de contenção para manter o batom na silhueta ajustada
      maskPolygon(makeupCtx, fullLipsOuter, Math.max(blur * 0.2, 0.5));
      
      // Apagador moderado (ainda importante para evitar vazamento central)
      const skinAbove = buildClosedLipBand(
        pullPointsTowards(rawUpperOuter, upperInner, lipsSkinMaskPull), 
        upperOuter 
      );
      cutPolygon(makeupCtx, skinAbove, Math.max(blur * 0.2, 0.5));

      // Corta a abertura interna da boca
      // Quando a boca está fechada, não podemos abrir um "buraco" artificial
      // entre os lábios; o recorte interno só entra quando a abertura real existe.
      if (shouldCutInnerMouth) {
        cutPolygon(makeupCtx, fullLipsInner, Math.max(blur * 0.15, 0.5));
      }
    }

    if (target === 'eyeshadow') {
      const buildShadowPolygon = (browIndices, eyeIndices) => {
        const browPoints = sortPointsByX(buildPoints(landmarks, browIndices, width, height));
        const eyeUpperPoints = sortPointsByX(buildPoints(landmarks, eyeIndices, width, height));
        if (!browPoints.length || !eyeUpperPoints.length) return [];

        const pointCount = Math.min(browPoints.length, eyeUpperPoints.length);
        const trimmedBrow = browPoints.slice(0, pointCount);
        const trimmedEye = eyeUpperPoints.slice(0, pointCount);
        const eyeBounds = getBounds(trimmedEye);
        const verticalGap = trimmedEye.reduce((sum, eyePoint, index) => (
          sum + Math.abs((trimmedBrow[index]?.y ?? eyePoint.y) - eyePoint.y)
        ), 0) / Math.max(pointCount, 1);
        const liftDistance = -(eyeshadowLift || 0) * Math.max(verticalGap, faceHeight * 0.045, 1);
        const widthScale = Math.max(eyeshadowWidthScale || 1, 0.4);
        const eyeCenterX = trimmedEye.reduce((sum, point) => sum + point.x, 0) / Math.max(pointCount, 1);
        const isLeftScreenEye = eyeCenterX < (faceBounds.minX + (faceBounds.width / 2));
        const extraHeight = (Math.max(eyeshadowHeightScale || 1, 0.4) - 1) * Math.max(verticalGap, faceHeight * 0.035, 1);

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
          );
          const safeBrowGap = Math.max(verticalGap * (isInnerEdge ? eyeshadowInnerBrowGap : 0.09), 1.2);
          const candidateY = (
            browPoint.y +
            safeBrowGap -
            (extraHeight * (0.58 + (centerWeight * 0.18))) -
            (liftDistance * 0.82)
          );
          return {
            x: browPoint.x + (horizontalDirection * widthExtension),
            y: Math.max(candidateY, browPoint.y + safeBrowGap)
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
          );
          return {
            x: eyePoint.x + (horizontalDirection * widthExtension),
            y: eyePoint.y + Math.max(eyeBounds.height * (0.12 + (centerWeight * 0.04)), 1)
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
        const centerX = faceBounds.minX + (faceBounds.width / 2);
        const eyeCenterX = bounds.minX + (bounds.width / 2);
        const innerSide = eyeCenterX < centerX ? 'right' : 'left';
        const outerSide = innerSide === 'left' ? 'right' : 'left';
        const center = averagePoint(points);

        fillSoftPolygon(makeupCtx, points, tint, blur, blendMode);

        const innerFade = buildEyeshadowFade(bounds, innerSide, eyeshadowInnerSoftness);
        const outerFade = buildEyeshadowFade(bounds, outerSide, eyeshadowOuterSoftness);
        if (innerFade) {
          softenPolygon(makeupCtx, innerFade.points, Math.max(blur * 0.65, 1), innerFade.opacity);
        }
        if (outerFade) {
          softenPolygon(makeupCtx, outerFade.points, Math.max(blur * 0.65, 1), outerFade.opacity);
        }

        const centerPoints = scalePointsAroundCenter(points, center, 0.56, 0.9);
        const normalizedCenterIntensity = Math.max(eyeshadowCenterIntensity || 1, 0.1);
        if (normalizedCenterIntensity > 1.001) {
          const centerBoostTint = hexToRgba(color, Math.min(alpha * (normalizedCenterIntensity - 1) * 0.7, 0.72));
          fillSoftPolygon(makeupCtx, centerPoints, centerBoostTint, Math.max(blur * 0.7, 1), blendMode);
        } else if (normalizedCenterIntensity < 0.999) {
          softenPolygon(
            makeupCtx,
            centerPoints,
            Math.max(blur * 0.6, 1),
            Math.min((1 - normalizedCenterIntensity) * 0.75, 0.65)
          );
        }
      };

      fillEyeshadow(buildShadowPolygon(LEFT_BROW, LEFT_EYE_UPPER));
      fillEyeshadow(buildShadowPolygon(RIGHT_BROW, RIGHT_EYE_UPPER));
    }

    if (target === 'lashes') {
      const tuneLashLine = (points) => {
        const bounds = getBounds(points);
        const liftDistance = -(lashesLift || 0) * Math.max(bounds.height, faceHeight * 0.03, 1);
        return shiftPoints(points, 0, liftDistance);
      };
      const lashWidth = Math.max(width * 0.006 * Math.max(lashesThicknessScale || 1, 0.35), 1.5);
      drawStroke(makeupCtx, tuneLashLine(buildPoints(landmarks, LEFT_EYE_UPPER, width, height)), tint, lashWidth, blur, blendMode);
      drawStroke(makeupCtx, tuneLashLine(buildPoints(landmarks, RIGHT_EYE_UPPER, width, height)), tint, lashWidth, blur, blendMode);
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
      fillSoftPolygon(makeupCtx, tuneBrows(buildPoints(landmarks, LEFT_BROW, width, height)), tint, blur, blendMode);
      fillSoftPolygon(makeupCtx, tuneBrows(buildPoints(landmarks, RIGHT_BROW, width, height)), tint, blur, blendMode);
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
      fillSoftPolygon(makeupCtx, adjustedFaceOval, tint, blur, blendMode);
      cutPolygon(makeupCtx, buildPoints(landmarks, [...LEFT_EYE_UPPER, ...LEFT_EYE_LOWER], width, height), 2);
      cutPolygon(makeupCtx, buildPoints(landmarks, [...RIGHT_EYE_UPPER, ...RIGHT_EYE_LOWER], width, height), 2);
      cutPolygon(makeupCtx, buildPoints(landmarks, LIPS_OUTER, width, height), 1);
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
      drawBlush(makeupCtx, {
        center: adjustedLeftCenter,
        radiusX: blushRadiusX,
        radiusY: blushRadiusY,
        color: tint,
        blendMode,
        rotation: -cheekTilt,
        outwardShiftX: -outwardShiftX,
        outwardShiftY: upwardShiftY
      });
      drawBlush(makeupCtx, {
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
