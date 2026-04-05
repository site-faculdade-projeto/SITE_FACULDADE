import { useEffect } from 'react';
import { useData } from '@/context/DataContext';

const GlobalStyles = () => {
  const { settings } = useData();

  useEffect(() => {
    const root = document.documentElement;
    const scrollbar = settings?.scrollbar;
    const mainBackground = settings?.mainBackground;

    // Scrollbar Styles
    if (scrollbar) {
      if (scrollbar.type === 'solid') {
        const color = scrollbar.thumbColor || '#a855f7';
        root.style.setProperty('--scrollbar-thumb', color);
        root.style.setProperty('--scrollbar-thumb-hover', color); 
      } else {
        const from = scrollbar.gradientFrom || '#a855f7';
        const to = scrollbar.gradientTo || '#ec4899';
        const gradient = `linear-gradient(to bottom, ${from}, ${to})`;
        root.style.setProperty('--scrollbar-thumb', gradient);
        root.style.setProperty('--scrollbar-thumb-hover', gradient);
      }
      
      if (scrollbar.trackColor) {
        root.style.setProperty('--scrollbar-track', scrollbar.trackColor);
      }
    } else {
        root.style.removeProperty('--scrollbar-thumb');
        root.style.removeProperty('--scrollbar-thumb-hover');
        root.style.removeProperty('--scrollbar-track');
    }

    // Main Background Styles
    if (mainBackground) {
      const type = mainBackground.type || 'solid';
      
      if (type === 'solid') {
        document.body.style.background = mainBackground.solid || '#f3f4f6';
        document.body.style.backgroundImage = 'none';
      } else if (type === 'gradient') {
        const from = mainBackground.gradientFrom || '#f3f4f6';
        const to = mainBackground.gradientTo || '#e5e7eb';
        document.body.style.background = `linear-gradient(to bottom, ${from}, ${to})`;
        document.body.style.backgroundAttachment = 'fixed';
      } else if (type === 'image' && mainBackground.image) {
        const imageUrl = mainBackground.image.startsWith('http') 
          ? mainBackground.image 
          : `${import.meta.env.VITE_API_URL}${mainBackground.image}`;
        
        document.body.style.backgroundImage = `url('${imageUrl}')`;
        document.body.style.backgroundSize = 'cover';
        document.body.style.backgroundPosition = 'center';
        document.body.style.backgroundAttachment = 'fixed';
        document.body.style.backgroundRepeat = 'no-repeat';
      } else {
         // Default fallback if image is missing or type is unknown
         document.body.style.background = '#f3f4f6';
         document.body.style.backgroundImage = 'none';
      }
    } else {
       // Default fallback
       document.body.style.background = '#f3f4f6';
       document.body.style.backgroundImage = 'none';
    }

    // Theme Colors Injection
    const themeColors = settings?.themeColors;
    
    const hexToRgb = (hex) => {
      if (!hex) return null;
      const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
      hex = hex.replace(shorthandRegex, (m, r, g, b) => {
        return r + r + g + g + b + b;
      });
      const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
      return result ? `${parseInt(result[1], 16)} ${parseInt(result[2], 16)} ${parseInt(result[3], 16)}` : null;
    };

    const hexToHsl = (hex) => {
      let r = 0, g = 0, b = 0;
      if (hex.length === 4) {
        r = "0x" + hex[1] + hex[1];
        g = "0x" + hex[2] + hex[2];
        b = "0x" + hex[3] + hex[3];
      } else if (hex.length === 7) {
        r = "0x" + hex[1] + hex[2];
        g = "0x" + hex[3] + hex[4];
        b = "0x" + hex[5] + hex[6];
      }
      r /= 255;
      g /= 255;
      b /= 255;
      let cmin = Math.min(r,g,b),
          cmax = Math.max(r,g,b),
          delta = cmax - cmin,
          h = 0,
          s = 0,
          l = 0;

      if (delta === 0)
        h = 0;
      else if (cmax === r)
        h = ((g - b) / delta) % 6;
      else if (cmax === g)
        h = (b - r) / delta + 2;
      else
        h = (r - g) / delta + 4;

      h = Math.round(h * 60);

      if (h < 0)
        h += 360;

      l = (cmax + cmin) / 2;
      s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));
      s = +(s * 100).toFixed(1);
      l = +(l * 100).toFixed(1);

      return `${h} ${s}% ${l}%`;
    };

    if (themeColors) {
      const primaryBg = themeColors.primary?.background || '#6b21a8';
      root.style.setProperty('--color-primary-bg', primaryBg);
      const primaryRgb = hexToRgb(primaryBg);
      if (primaryRgb) root.style.setProperty('--color-primary-rgb', primaryRgb);
      const primaryHsl = hexToHsl(primaryBg);
      if (primaryHsl) {
        root.style.setProperty('--primary', primaryHsl);
        root.style.setProperty('--ring', primaryHsl);
      }

      const primaryText = themeColors.primary?.text || '#ffffff';
      root.style.setProperty('--color-primary-text', primaryText);
      const primaryTextHsl = hexToHsl(primaryText);
      if (primaryTextHsl) root.style.setProperty('--primary-foreground', primaryTextHsl);
      root.style.setProperty('--color-primary-hover-bg', themeColors.primary?.hoverBackground || primaryBg);
      root.style.setProperty('--color-primary-hover-text', themeColors.primary?.hoverText || primaryText);
      const primaryBorderColor = themeColors.primary?.borderColor || primaryBg;
      const primaryBorderEnabled = Boolean(themeColors.primary?.borderEnabled);
      root.style.setProperty('--color-primary-border', primaryBorderColor);
      root.style.setProperty('--color-primary-border-width', primaryBorderEnabled ? '1px' : '0px');
      
      const secondaryBg = themeColors.secondary?.background || '#9333ea';
      root.style.setProperty('--color-secondary-bg', secondaryBg);
      const secondaryRgb = hexToRgb(secondaryBg);
      if (secondaryRgb) root.style.setProperty('--color-secondary-rgb', secondaryRgb);
      const secondaryHsl = hexToHsl(secondaryBg);
      if (secondaryHsl) root.style.setProperty('--secondary', secondaryHsl);

      const secondaryText = themeColors.secondary?.text || '#ffffff';
      root.style.setProperty('--color-secondary-text', secondaryText);
      const secondaryTextHsl = hexToHsl(secondaryText);
      if (secondaryTextHsl) root.style.setProperty('--secondary-foreground', secondaryTextHsl);
      root.style.setProperty('--color-secondary-hover-bg', themeColors.secondary?.hoverBackground || secondaryBg);
      root.style.setProperty('--color-secondary-hover-text', themeColors.secondary?.hoverText || secondaryText);
      const secondaryBorderColor = themeColors.secondary?.borderColor || secondaryBg;
      const secondaryBorderEnabled = Boolean(themeColors.secondary?.borderEnabled);
      root.style.setProperty('--color-secondary-border', secondaryBorderColor);
      root.style.setProperty('--color-secondary-border-width', secondaryBorderEnabled ? '1px' : '0px');
      
      const accentBg = themeColors.accent?.background || '#facc15';
      root.style.setProperty('--color-accent-bg', accentBg);
      const accentRgb = hexToRgb(accentBg);
      if (accentRgb) root.style.setProperty('--color-accent-rgb', accentRgb);
      const accentHsl = hexToHsl(accentBg);
      if (accentHsl) root.style.setProperty('--accent', accentHsl);

      const accentText = themeColors.accent?.text || '#000000';
      root.style.setProperty('--color-accent-text', accentText);
      root.style.setProperty('--color-accent-hover-bg', themeColors.accent?.hoverBackground || accentBg);
      root.style.setProperty('--color-accent-hover-text', themeColors.accent?.hoverText || accentText);
      const accentBorderColor = themeColors.accent?.borderColor || accentBg;
      const accentBorderEnabled = Boolean(themeColors.accent?.borderEnabled);
      root.style.setProperty('--color-accent-border', accentBorderColor);
      root.style.setProperty('--color-accent-border-width', accentBorderEnabled ? '1px' : '0px');

      // Additional Theme Colors
      root.style.setProperty('--color-icon', themeColors.icons || themeColors.primary?.background || '#6b21a8');
      root.style.setProperty('--color-link', themeColors.links || themeColors.primary?.background || '#6b21a8');
      
      const sidebarHoverText = themeColors.sidebarHoverText || themeColors.primary?.background || '#6b21a8';
      root.style.setProperty('--color-sidebar-hover-text', sidebarHoverText);
      const sidebarHoverTextRgb = hexToRgb(sidebarHoverText);
      if (sidebarHoverTextRgb) root.style.setProperty('--color-sidebar-hover-text-rgb', sidebarHoverTextRgb);
      const sidebarInactiveBackground = themeColors.sidebarInactiveBackground || '#ffffff';
      root.style.setProperty('--color-sidebar-inactive-bg', sidebarInactiveBackground);
    }
  }, [settings]);

  return null;
};

export default GlobalStyles;
