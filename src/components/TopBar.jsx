import React from 'react';
import { Truck, CreditCard, Tag, Percent, Star, Heart, Bell, Gift } from 'lucide-react';
import { useData } from '@/context/DataContext';

const ICON_MAP = {
  Truck,
  CreditCard,
  Tag,
  Percent,
  Star,
  Heart,
  Bell,
  Gift
};

const TopBar = () => {
  const { settings } = useData();
  const envApiBase = import.meta.env.VITE_API_URL;
  const browserFallbackApiBase = typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:5000`
    : 'http://localhost:5000';
  const apiBase = (envApiBase || browserFallbackApiBase).replace(/\/$/, '');
  const resolveImageUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('data:')) return url;
    const normalizedUrl = url.replace(/^https?:\/\/(localhost|127\.0\.0\.1):5000/, apiBase);
    if (normalizedUrl !== url) return normalizedUrl;
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    return `${apiBase}${url}`;
  };
  const isIconUrl = (value) => {
    if (!value) return false;
    return value.startsWith('http://') || value.startsWith('https://') || value.startsWith('/');
  };
  
  const defaultItems = [
    { icon: 'Truck', text: "Frete Grátis acima de R$ 250 para Sul e Sudeste" },
    { icon: 'Percent', text: "5% OFF no PIX" },
    { icon: 'Tag', text: "10% OFF Cupom: PRIMEIRACOMPRA" },
    { icon: 'CreditCard', text: "Parcelamento até 4x sem juros!" },
  ];

  const defaultBackground = {
    type: 'gradient',
    solid: '#dc2626',
    gradientFrom: '#dc2626',
    gradientTo: '#f97316',
    image: ''
  };
  const defaultTextColor = '#ffffff';
  const defaultSpeed = 25;
  const defaultIconColor = '#facc15';

  const config = settings?.topBarItems;
  const resolved = Array.isArray(config)
    ? { enabled: true, items: config, background: defaultBackground, textColor: defaultTextColor, speed: defaultSpeed }
    : (config && typeof config === 'object')
      ? { 
          enabled: config.enabled !== false, 
          items: Array.isArray(config.items) ? config.items : [], 
          background: { ...defaultBackground, ...(config.background || {}) },
          textColor: config.textColor || defaultTextColor,
          speed: Number.isFinite(Number(config.speed)) ? Number(config.speed) : defaultSpeed
        }
      : null;
  const items = resolved ? resolved.items : defaultItems;
  const background = resolved ? resolved.background : defaultBackground;
  const textColor = resolved ? resolved.textColor : defaultTextColor;
  const speed = resolved ? resolved.speed : defaultSpeed;

  let backgroundClassName = 'bg-gradient-to-r from-red-600 to-orange-600';
  const backgroundStyle = {};
  if (background?.type === 'solid' && background.solid) {
    backgroundClassName = '';
    backgroundStyle.backgroundColor = background.solid;
  } else if (background?.type === 'gradient') {
    backgroundClassName = '';
    backgroundStyle.backgroundImage = `linear-gradient(90deg, ${background.gradientFrom || '#dc2626'}, ${background.gradientTo || '#f97316'})`;
  } else if (background?.type === 'image' && background.image) {
    backgroundClassName = '';
    backgroundStyle.backgroundImage = `url(${background.image})`;
    backgroundStyle.backgroundSize = 'cover';
    backgroundStyle.backgroundPosition = 'center';
  }

  if (resolved && resolved.enabled === false) return null;
  if (items.length === 0) return null;

  return (
    <div
      className={`${backgroundClassName} text-white text-xs py-2.5 overflow-hidden relative z-50 border-b border-theme-primary-dark`}
      style={backgroundStyle}
    >
      <div
        className="flex whitespace-nowrap animate-marquee hover:[animation-play-state:paused]"
        style={{ animationDuration: `${speed}s` }}
      >
        {[...Array(6)].map((_, i) => (
          <div key={i} className="flex items-center">
            {items.map((item, index) => {
              const iconType = item.iconType || (isIconUrl(item.iconUrl) || isIconUrl(item.icon) ? 'custom' : 'lucide');
              const iconUrl = item.iconUrl || (isIconUrl(item.icon) ? item.icon : '');
              const iconName = isIconUrl(item.icon) ? 'Star' : item.icon;
              const iconColor = item.iconColor || defaultIconColor;
              const IconComponent = ICON_MAP[iconName] || Tag;
              const useCustomIcon = iconType === 'custom' && iconUrl;
              return (
                <div key={index} className="flex items-center px-6">
                  {useCustomIcon ? (
                    <img
                      src={resolveImageUrl(iconUrl)}
                      alt=""
                      className="w-4 h-4 mr-2 object-contain"
                    />
                  ) : (
                    <IconComponent className="w-4 h-4 mr-2" style={{ color: iconColor }} />
                  )}
                  <span className="font-bold tracking-wide uppercase text-xs" style={{ color: textColor }}>{item.text}</span>
                  <span className="w-1.5 h-1.5 bg-white/30 rounded-full ml-6"></span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

export default TopBar;
