const VIRTUAL_TRY_ON_LIP_GEOMETRY_SLIDERS = [
  {
    key: 'lipsUpperCenterPull',
    label: 'Centro do Lábio Superior (Arco do Cupido)',
    min: -0.3,
    max: 0.3,
    step: 0.01,
    defaultValue: 0.1,
    leftLabel: 'Sobe',
    rightLabel: 'Desce'
  },
  {
    key: 'lipsUpperLateralPull',
    label: 'Laterais do Lábio Superior',
    min: -0.3,
    max: 0.3,
    step: 0.01,
    defaultValue: -0.06,
    leftLabel: 'Sobe',
    rightLabel: 'Desce'
  },
  {
    key: 'lipsUpperBottomEdgePull',
    label: 'Base do Lábio Superior (Abertura da Boca)',
    min: -0.3,
    max: 0.3,
    step: 0.01,
    defaultValue: 0.05,
    leftLabel: 'Sobe a base',
    rightLabel: 'Desce a base',
    className: 'md:col-span-2'
  },
  {
    key: 'lipsLowerExpansion',
    label: 'Base do Lábio Inferior',
    min: -0.2,
    max: 0.2,
    step: 0.01,
    defaultValue: -0.07,
    leftLabel: 'Sobe',
    rightLabel: 'Desce'
  },
  {
    key: 'lipsSkinMaskPull',
    label: 'Limpeza da Pele ao Redor',
    min: -0.4,
    max: 0,
    step: 0.01,
    defaultValue: -0.15,
    leftLabel: 'Limpa mais longe',
    rightLabel: 'Limpa mais rente'
  }
];

export const VIRTUAL_TRY_ON_CALIBRATION_SECTIONS = [
  {
    id: 'lips',
    title: 'Lábios',
    description: 'Refina contorno, base e limpeza ao redor da boca.',
    sliders: VIRTUAL_TRY_ON_LIP_GEOMETRY_SLIDERS
  },
  {
    id: 'lip_liner',
    title: 'Contorno Labial',
    description: 'Controla a identificacao do contorno labial com os mesmos ajustes de geometria dos labios, alem da espessura, suavidade e reforcos do contorno labial.',
    sliders: [
      ...VIRTUAL_TRY_ON_LIP_GEOMETRY_SLIDERS,
      {
        key: 'lipLinerThickness',
        label: 'Espessura do Contorno Labial',
        min: 0.6,
        max: 1.8,
        step: 0.01,
        defaultValue: 1,
        leftLabel: 'Mais fina',
        rightLabel: 'Mais grossa'
      },
      {
        key: 'lipLinerSoftness',
        label: 'Suavidade',
        min: 0.6,
        max: 1.8,
        step: 0.01,
        defaultValue: 1,
        leftLabel: 'Mais definida',
        rightLabel: 'Mais esfumada'
      },
      {
        key: 'lipLinerRoundness',
        label: 'Arredondamento',
        min: 0.7,
        max: 1.6,
        step: 0.01,
        defaultValue: 1,
        leftLabel: 'Mais fiel',
        rightLabel: 'Mais arredondado'
      },
      {
        key: 'lipLinerCupidBowBoost',
        label: 'Destaque no Arco do Cupido',
        min: 0.5,
        max: 1.8,
        step: 0.01,
        defaultValue: 1,
        leftLabel: 'Mais suave',
        rightLabel: 'Mais marcado'
      },
      {
        key: 'lipLinerLowerCenterBoost',
        label: 'Destaque no Centro Inferior',
        min: 0.5,
        max: 1.8,
        step: 0.01,
        defaultValue: 1,
        leftLabel: 'Mais suave',
        rightLabel: 'Mais marcado'
      }
    ]
  },
  {
    id: 'cheeks',
    title: 'Blush / Bochechas',
    description: 'Move o blush e ajusta sua área de aplicação.',
    sliders: [
      {
        key: 'cheeksHorizontalOffset',
        label: 'Posição Horizontal',
        min: -0.2,
        max: 0.2,
        step: 0.01,
        defaultValue: 0,
        leftLabel: 'Mais para dentro',
        rightLabel: 'Mais para fora'
      },
      {
        key: 'cheeksVerticalOffset',
        label: 'Posição Vertical',
        min: -0.2,
        max: 0.2,
        step: 0.01,
        defaultValue: 0,
        leftLabel: 'Sobe',
        rightLabel: 'Desce'
      },
      {
        key: 'cheeksRadiusScale',
        label: 'Tamanho do Blush',
        min: 0.6,
        max: 1.5,
        step: 0.01,
        defaultValue: 1.15,
        leftLabel: 'Menor',
        rightLabel: 'Maior',
        className: 'md:col-span-2'
      }
    ]
  },
  {
    id: 'eyeshadow',
    title: 'Olhos / Sombra',
    description: 'Controla elevação e cobertura da sombra.',
    sliders: [
      {
        key: 'eyeshadowLift',
        label: 'Elevação da Sombra',
        min: -0.2,
        max: 0.2,
        step: 0.01,
        defaultValue: 0,
        leftLabel: 'Desce',
        rightLabel: 'Sobe'
      },
      {
        key: 'eyeshadowWidthScale',
        label: 'Largura da Sombra',
        min: 0.6,
        max: 1.5,
        step: 0.01,
        defaultValue: 1,
        leftLabel: 'Mais estreita',
        rightLabel: 'Mais larga'
      },
      {
        key: 'eyeshadowHeightScale',
        label: 'Altura da Sombra',
        min: 0.6,
        max: 1.5,
        step: 0.01,
        defaultValue: 1,
        leftLabel: 'Mais baixa',
        rightLabel: 'Mais alta',
        className: 'md:col-span-2'
      },
      {
        key: 'eyeshadowOuterLowering',
        label: 'Queda no Canto Externo',
        min: -0.5,
        max: 0.5,
        step: 0.01,
        defaultValue: 0,
        leftLabel: 'Sobe mais',
        rightLabel: 'Desce mais'
      },
      {
        key: 'eyeshadowInnerLowering',
        label: 'Queda no Canto Interno',
        min: -0.5,
        max: 0.5,
        step: 0.01,
        defaultValue: 0,
        leftLabel: 'Sobe mais',
        rightLabel: 'Desce mais'
      },
      {
        key: 'eyeshadowInnerTopLowering',
        label: 'Queda da Curva Interna',
        min: -0.5,
        max: 0.5,
        step: 0.01,
        defaultValue: 0,
        leftLabel: 'Sobe mais',
        rightLabel: 'Desce mais'
      },
      {
        key: 'eyeshadowInnerBrowGap',
        label: 'Limite Interno na Sobrancelha (Nariz)',
        min: 0.05,
        max: 0.45,
        step: 0.01,
        defaultValue: 0.18,
        leftLabel: 'Avança mais',
        rightLabel: 'Segura mais'
      },
      {
        key: 'eyeshadowInnerSoftness',
        label: 'Suavidade no Início do Olho',
        min: 0,
        max: 0.8,
        step: 0.01,
        defaultValue: 0.35,
        leftLabel: 'Mais intensa',
        rightLabel: 'Mais suave'
      },
      {
        key: 'eyeshadowOuterSoftness',
        label: 'Suavidade no Fim do Olho',
        min: 0,
        max: 0.8,
        step: 0.01,
        defaultValue: 0.3,
        leftLabel: 'Mais intensa',
        rightLabel: 'Mais suave'
      },
      {
        key: 'eyeshadowEdgeSoftness',
        label: 'Suavidade da Borda',
        min: 0,
        max: 3,
        step: 0.01,
        defaultValue: 1,
        leftLabel: 'Mais dura',
        rightLabel: 'Mais esfumada'
      },
      {
        key: 'eyeshadowTextureScale',
        label: 'Tamanho da Textura',
        min: 0.2,
        max: 3,
        step: 0.01,
        defaultValue: 1,
        leftLabel: 'Menor',
        rightLabel: 'Maior'
      },
      {
        key: 'eyeshadowCenterIntensity',
        label: 'Intensidade no Meio da Sombra',
        min: 0.4,
        max: 1.8,
        step: 0.01,
        defaultValue: 1,
        leftLabel: 'Mais suave',
        rightLabel: 'Mais intensa',
        className: 'md:col-span-2'
      }
    ]
  },
  {
    id: 'lashes',
    title: 'Cílios',
    description: 'Ajusta espessura e elevação da linha aplicada.',
    sliders: [
      {
        key: 'lashesThicknessScale',
        label: 'Espessura',
        min: 0.5,
        max: 2,
        step: 0.01,
        defaultValue: 1,
        leftLabel: 'Mais fina',
        rightLabel: 'Mais grossa'
      },
      {
        key: 'lashesLift',
        label: 'Elevação',
        min: -0.2,
        max: 0.2,
        step: 0.01,
        defaultValue: 0,
        leftLabel: 'Desce',
        rightLabel: 'Sobe'
      }
    ]
  },
  {
    id: 'brows',
    title: 'Sobrancelhas',
    description: 'Reposiciona e ajusta o corpo da sobrancelha.',
    sliders: [
      {
        key: 'browsLift',
        label: 'Elevação',
        min: -0.2,
        max: 0.2,
        step: 0.01,
        defaultValue: 0,
        leftLabel: 'Desce',
        rightLabel: 'Sobe'
      },
      {
        key: 'browsWidthScale',
        label: 'Largura',
        min: 0.6,
        max: 1.5,
        step: 0.01,
        defaultValue: 1,
        leftLabel: 'Mais estreita',
        rightLabel: 'Mais larga'
      },
      {
        key: 'browsThicknessScale',
        label: 'Espessura',
        min: 0.6,
        max: 1.6,
        step: 0.01,
        defaultValue: 1,
        leftLabel: 'Mais fina',
        rightLabel: 'Mais grossa',
        className: 'md:col-span-2'
      }
    ]
  },
  {
    id: 'face',
    title: 'Rosto / Pele',
    description: 'Define o alcance geral da aplicação no rosto.',
    sliders: [
      {
        key: 'faceScale',
        label: 'Cobertura',
        min: 0.7,
        max: 1.2,
        step: 0.01,
        defaultValue: 1,
        leftLabel: 'Menor',
        rightLabel: 'Maior'
      },
      {
        key: 'faceVerticalOffset',
        label: 'Posição Vertical',
        min: -0.15,
        max: 0.15,
        step: 0.01,
        defaultValue: 0,
        leftLabel: 'Sobe',
        rightLabel: 'Desce'
      }
    ]
  }
];
