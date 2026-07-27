export const normalizePaletteCaseStyle = (value) => {
  const normalized = String(value || '').trim().toLowerCase();
  return normalized === 'acrylic' || normalized === 'glass' ? normalized : 'classic';
};

export const getPaletteCaseTheme = (value) => {
  const style = normalizePaletteCaseStyle(value);

  if (style === 'acrylic') {
    return {
      lidInner: {
        background: 'linear-gradient(to bottom, rgba(236,244,252,0.46), rgba(171,192,216,0.18))',
        boxShadow: '0 -5px 18px rgba(122,149,182,0.22), inset 0 1px 0 rgba(255,255,255,0.72), inset 0 -1px 0 rgba(255,255,255,0.14)',
        borderColor: 'rgba(232,241,255,0.44)',
        backdropFilter: 'blur(12px) saturate(135%)'
      },
      lidMirrorFrame: {
        background: 'linear-gradient(135deg, rgba(255,255,255,0.38), rgba(177,198,223,0.12))',
        boxShadow: 'inset 0 0 24px rgba(135,159,188,0.24)',
        borderColor: 'rgba(231,240,252,0.42)'
      },
      lidOuter: {
        background: 'linear-gradient(to top, rgba(226,239,252,0.26), rgba(146,171,198,0.18))',
        boxShadow: '0 18px 34px rgba(80,105,136,0.26), inset 0 1px 0 rgba(255,255,255,0.68), inset 0 -1px 0 rgba(255,255,255,0.12)',
        borderColor: 'rgba(232,241,255,0.44)',
        backdropFilter: 'blur(12px) saturate(145%)'
      },
      lidText: {
        color: '#f6fbff',
        textShadow: '0 1px 0 rgba(255,255,255,0.44), 0 -1px 0 rgba(78,96,121,0.52), 0 2px 10px rgba(103,131,167,0.28)',
        filter: 'drop-shadow(0 1px 1px rgba(255,255,255,0.16))'
      },
      hinges: {
        background: 'linear-gradient(to bottom, rgba(242,248,255,0.72), rgba(145,168,194,0.34))',
        borderColor: 'rgba(226,238,255,0.48)',
        boxShadow: '0 2px 6px rgba(91,117,147,0.2), inset 0 1px 0 rgba(255,255,255,0.56)'
      },
      base: {
        background: 'linear-gradient(180deg, rgba(229,241,252,0.24), rgba(171,192,216,0.16))',
        borderColor: 'rgba(229,240,255,0.32)',
        boxShadow: '0 20px 44px -12px rgba(92,117,150,0.28), inset 0 1px 0 rgba(255,255,255,0.54)',
        backdropFilter: 'blur(14px) saturate(135%)'
      },
      latch: {
        background: 'rgba(223,236,252,0.42)',
        boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.58), 0 2px 6px rgba(89,112,141,0.16)'
      },
      tray: {
        background: 'linear-gradient(180deg, rgba(245,250,255,0.34), rgba(170,192,219,0.14))',
        boxShadow: 'inset 0 4px 16px rgba(131,155,186,0.16), inset 0 -1px 0 rgba(255,255,255,0.48), 0 2px 0 rgba(255,255,255,0.18)',
        backdropFilter: 'blur(16px) saturate(145%)'
      },
      trayClosedShadow: {
        background: 'linear-gradient(180deg, rgba(132,159,194,0.22), rgba(34,48,70,0.48))',
        closedOpacity: 0.42
      },
      cavityFrame: {
        backgroundColor: 'rgba(238,246,255,0.4)',
        boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.72), 0 1px 4px rgba(102,127,160,0.22)'
      },
      cavitySurface: {
        boxShadow: 'inset 0 2px 8px rgba(86,107,139,0.18)'
      },
      cavityGloss: {
        background: 'linear-gradient(135deg, rgba(255,255,255,0.32) 0%, rgba(255,255,255,0.08) 28%, transparent 52%, rgba(120,145,178,0.16) 100%)'
      },
      labelColor: '#6f839c'
    };
  }

  if (style === 'glass') {
    return {
      lidInner: {
        background: 'transparent',
        boxShadow: '0 -4px 14px rgba(120,162,214,0.06), inset 0 1px 0 rgba(255,255,255,0.34)',
        borderColor: 'rgba(255,255,255,0.16)',
        backdropFilter: 'none'
      },
      lidMirrorFrame: {
        background: 'transparent',
        boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.12)',
        borderColor: 'rgba(255,255,255,0.12)'
      },
      lidOuter: {
        background: 'transparent',
        boxShadow: '0 14px 24px rgba(100,140,188,0.06), inset 0 1px 0 rgba(255,255,255,0.3)',
        borderColor: 'rgba(255,255,255,0.16)',
        backdropFilter: 'none'
      },
      lidText: {
        color: 'rgba(246,250,255,0.92)',
        textShadow: '0 1px 0 rgba(255,255,255,0.42), 0 -1px 0 rgba(94,120,153,0.24), 0 2px 10px rgba(145,184,228,0.14)',
        filter: 'drop-shadow(0 1px 1px rgba(255,255,255,0.08))'
      },
      hinges: {
        background: 'linear-gradient(to bottom, rgba(255,255,255,0.38), rgba(183,209,240,0.12))',
        borderColor: 'rgba(255,255,255,0.22)',
        boxShadow: '0 2px 6px rgba(120,152,191,0.1), inset 0 1px 0 rgba(255,255,255,0.4)'
      },
      base: {
        background: 'linear-gradient(180deg, rgba(255,255,255,0.09), rgba(181,212,248,0.045))',
        borderColor: 'rgba(255,255,255,0.16)',
        boxShadow: '0 22px 48px -14px rgba(103,139,183,0.16), inset 0 1px 0 rgba(255,255,255,0.36)',
        backdropFilter: 'blur(12px) saturate(145%)'
      },
      latch: {
        background: 'rgba(255,255,255,0.14)',
        boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.46), 0 2px 6px rgba(111,145,188,0.08)'
      },
      tray: {
        background: 'linear-gradient(180deg, rgba(255,255,255,0.11), rgba(198,224,255,0.04))',
        boxShadow: 'inset 0 4px 16px rgba(155,186,222,0.08), inset 0 -1px 0 rgba(255,255,255,0.3), 0 2px 0 rgba(255,255,255,0.08)',
        backdropFilter: 'blur(14px) saturate(150%)'
      },
      trayClosedShadow: {
        background: 'linear-gradient(180deg, rgba(178,207,242,0.03), rgba(39,58,84,0.16))',
        closedOpacity: 0.14
      },
      cavityFrame: {
        backgroundColor: 'rgba(255,255,255,0.14)',
        boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.54), 0 1px 4px rgba(129,160,200,0.12)'
      },
      cavitySurface: {
        boxShadow: 'inset 0 2px 8px rgba(122,152,194,0.1)'
      },
      cavityGloss: {
        background: 'linear-gradient(135deg, rgba(255,255,255,0.24) 0%, rgba(255,255,255,0.08) 26%, transparent 54%, rgba(170,202,240,0.06) 100%)'
      },
      labelColor: '#7d8fa7'
    };
  }

  return {
    lidInner: {
      background: 'linear-gradient(to bottom, #2a2a2c, #1a1a1c)',
      boxShadow: '0 -5px 15px rgba(0,0,0,0.3), inset 0 2px 3px rgba(255,255,255,0.1)',
      borderColor: '#050505'
    },
    lidMirrorFrame: {
      backgroundColor: '#222',
      boxShadow: 'inset 0 0 20px rgba(0,0,0,0.8)',
      borderColor: '#111'
    },
    lidOuter: {
      background: 'linear-gradient(to top, #222, #111)',
      boxShadow: '0 20px 30px rgba(0,0,0,0.8), inset 0 -2px 3px rgba(255,255,255,0.05)',
      borderColor: '#050505'
    },
    lidText: {
      color: '#8f9197',
      textShadow: '0 1px 0 rgba(255,255,255,0.16), 0 -1px 0 rgba(0,0,0,0.72), 0 2px 6px rgba(0,0,0,0.28)',
      filter: 'drop-shadow(0 1px 1px rgba(0,0,0,0.22))'
    },
    hinges: {
      background: 'linear-gradient(to bottom, #2a2a2c, #050505)',
      borderColor: '#000',
      boxShadow: '0 2px 4px rgba(0,0,0,0.6)'
    },
    base: {
      background: '#1a1a1c',
      borderColor: '#0a0a0a',
      boxShadow: '0 20px 40px -10px rgba(0,0,0,0.8), inset 0 2px 4px rgba(255,255,255,0.08)'
    },
    latch: {
      background: '#0a0a0a',
      boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.1)'
    },
    tray: {
      background: 'linear-gradient(to bottom, #2a2a2c, #1a1a1c)',
      boxShadow: 'inset 0 4px 10px rgba(0,0,0,0.45), inset 0 -2px 5px rgba(255,255,255,0.08), 0 2px 0 rgba(255,255,255,0.06)'
    },
    trayClosedShadow: {
      background: 'black',
      closedOpacity: 0.85
    },
    cavityFrame: {
      backgroundColor: '#111',
      boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.8), 0 1px 1px rgba(255,255,255,0.5)'
    },
    cavitySurface: {
      boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.4)'
    },
    cavityGloss: {
      background: 'linear-gradient(135deg, rgba(255,255,255,0.15) 0%, transparent 50%, rgba(0,0,0,0.15) 100%)'
    },
    labelColor: '#8a5c53'
  };
};
