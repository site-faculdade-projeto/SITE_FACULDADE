﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Instagram, Twitter, Youtube, Mail, Phone, MapPin, Heart, CreditCard, Banknote, QrCode, Barcode, ShoppingCart, ShoppingBag } from 'lucide-react';
import { useData } from '@/context/DataContext';
import mercadoLivreIcon from '@/assets/mercado-livre.png';
import { resolveMediaUrl } from '@/lib/mediaUrl';
import { isCategoryPublic } from '@/lib/categoryVisibility';

const DEFAULT_FOOTER_SERVICE_MENU = {
  visible: true,
  hiddenIds: []
};

const FOOTER_SERVICE_LINKS = [
  { id: 'help_center', label: 'Central de Ajuda', url: '/central-de-ajuda' },
  { id: 'returns', label: 'Devoluções', url: '/termos', state: { section: 'trocas' } },
  { id: 'track_order', label: 'Rastrear Pedido', url: '/central-de-ajuda', state: { category: 'orders' } },
  { id: 'contact', label: 'Fale Conosco', url: '/fale-conosco' }
];

const Footer = ({ onSelectCategory }) => {
  const { settings, categories } = useData();
  const navigate = useNavigate();
  const location = useLocation();
  const normalizeId = (value) => String(value || '').toLowerCase().trim();
  const normalizeLooseKey = (value) => normalizeId(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '');
  const dedupeFooterLinks = (items) => {
    const seen = new Set();
    return (items || []).filter((item) => {
      const dedupeKey = [normalizeId(item?.id), normalizeLooseKey(item?.label), normalizeId(item?.url)].filter(Boolean).join('::');
      if (!dedupeKey) return true;
      if (seen.has(dedupeKey)) return false;
      seen.add(dedupeKey);
      return true;
    });
  };
  const getFooterLinkRenderKey = (link, index) => {
    const idPart = normalizeId(link?.id) || 'sem-id';
    const labelPart = normalizeLooseKey(link?.label) || 'sem-label';
    const urlPart = normalizeLooseKey(link?.url) || 'sem-url';
    return `footer-link-${idPart}-${labelPart}-${urlPart}-${index}`;
  };
  const navHiddenIds = Array.isArray(settings?.navHiddenIds) ? settings.navHiddenIds : [];
  const navItems = Array.isArray(settings?.navItems) ? settings.navItems : [];
  const hiddenIds = new Set(navHiddenIds.map(normalizeId));
  const allCategories = categories || [];
  const publicCategories = allCategories.filter(isCategoryPublic);
  const categoryByKey = allCategories.reduce((acc, category) => {
    const idKey = normalizeId(category?.id);
    const slugKey = normalizeId(category?.slug);
    if (idKey) acc.set(idKey, category);
    if (slugKey) acc.set(slugKey, category);
    return acc;
  }, new Map());
  const footerLogoSrc = resolveMediaUrl(settings?.footerLogo);
  const resolveExternalUrl = (url, fallback) => {
    const raw = String(url || '').trim();
    if (!raw) return fallback;
    if (/^https?:\/\//i.test(raw)) return raw;
    if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(raw)) return `https://${raw}`;
    return fallback;
  };

  // Background Logic
  const footerBackground = settings?.footerBackground || { type: 'gradient', solid: '#111827', gradientFrom: '#111827', gradientTo: '#581c87' };
  const footerBackgroundType = footerBackground.type || 'gradient';
  const showFooterPayments = footerBackground.showFooterPayments !== false;
  const footerAlignment = footerBackground.footerAlignment || 'left';
  const footerTextColor = settings?.footerTextColor || '#ffffff';
  const footerServiceMenu = {
    ...DEFAULT_FOOTER_SERVICE_MENU,
    ...(footerBackground?.serviceMenu || {})
  };
  const footerServiceHiddenIds = new Set(
    (Array.isArray(footerServiceMenu.hiddenIds) ? footerServiceMenu.hiddenIds : []).map(normalizeId)
  );
  
  const footerShopMenu = {
    visible: true,
    title: 'Loja',
    ...(footerBackground?.shopMenu || {})
  };
  
  const footerStyle = footerBackgroundType === 'image'
    ? {
        backgroundImage: footerBackground.image
          ? `url(${resolveMediaUrl(footerBackground.image)})`
          : `linear-gradient(to bottom right, #111827, #581c87)`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        color: footerTextColor
      }
    : footerBackgroundType === 'solid'
      ? { backgroundColor: footerBackground.solid || '#111827', color: footerTextColor }
      : { 
          backgroundImage: `linear-gradient(to bottom right, ${footerBackground.gradientFrom || '#111827'}, ${footerBackground.gradientTo || '#581c87'})`,
          color: footerTextColor
        };

  // Helper to format label
  const formatLabel = (text) => {
    if (!text) return '';
    const lower = text.toLowerCase().replace('\n', ' ');
    return lower.split(' ').map((word, index) => {
      if (index > 0 && ['e', 'de', 'da', 'do', 'dos', 'das', 'para'].includes(word)) {
        return word;
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    }).join(' ');
  };

  // 1. Configured items
  const allConfiguredItems = navItems.map(item => {
    const rawId = String(item.id || '').trim();
    const normalizedIdValue = normalizeId(rawId);
    const matchedCategory = normalizedIdValue ? categoryByKey.get(normalizedIdValue) || null : null;
    const normalizedId = matchedCategory ? matchedCategory.slug : rawId;
    const labelValue = item.label && item.label.trim()
      ? item.label.trim()
      : (matchedCategory ? matchedCategory.name : item.label);

    return {
      label: formatLabel(labelValue),
      id: normalizedId,
      enabled: item.enabled !== false,
      _matchedCategory: matchedCategory || null
    };
  });

  const configuredItems = allConfiguredItems.filter((item) => {
    if (hiddenIds.has(normalizeId(item.id))) return false;
    if (item.enabled === false) return false;
    if (item._matchedCategory && !isCategoryPublic(item._matchedCategory)) return false;
    return true;
  }).map(({ _matchedCategory, ...item }) => item);

  // 2. Missing categories
  const missingCategories = publicCategories.filter(cat => {
      const catSlug = normalizeId(cat.slug);
      const catId = normalizeId(cat.id);
      
      return !allConfiguredItems.some(item => {
        const itemId = normalizeId(item.id);
        return itemId === catSlug || itemId === catId;
      }) && !hiddenIds.has(catSlug) && !hiddenIds.has(catId);
  }).map(cat => ({
      label: cat.name.charAt(0).toUpperCase() + cat.name.slice(1).toLowerCase(),
      id: cat.slug
  }));

  // 3. Merge
  const shopLinks = dedupeFooterLinks([...configuredItems, ...missingCategories]);

  const footerLinks = {};
  if (footerShopMenu.visible !== false) {
    footerLinks[footerShopMenu.title || 'Loja'] = shopLinks;
  }
  footerLinks['Atendimento'] = footerServiceMenu.visible !== false
    ? FOOTER_SERVICE_LINKS.filter((item) => !footerServiceHiddenIds.has(normalizeId(item.id)))
    : [];

  const visibleFooterSections = Object.entries(footerLinks).filter(([, links]) => Array.isArray(links) && links.length > 0);

  const handleLinkClick = (e, link) => {
    if (link.id) {
      e.preventDefault();
      if (location.pathname !== '/') {
        // Navigate to home and pass the category in state
        navigate('/', { state: { selectCategory: link.id } });
      } else if (onSelectCategory) {
        onSelectCategory(link.id);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setTimeout(() => {
          const productsSection = document.getElementById('products');
          if (productsSection) {
            productsSection.scrollIntoView({ behavior: 'smooth' });
          }
        }, 100);
      }
    }
  };

  const socialLinks = [
    { 
      icon: ({ className }) => {
        if (settings?.instagramIcon) {
          return (
            <img 
              src={resolveMediaUrl(settings.instagramIcon)}
              alt="Instagram"
              className="w-full h-full object-cover"
            />
          );
        }
        return <Instagram className="w-full h-full text-white p-1" />;
      }, 
      color: 'bg-gradient-to-tr from-[#f09433] via-[#bc1888] to-[#cc2366]', 
      label: 'Instagram', 
      enabled: settings?.instagramIconEnabled !== false,
      url: resolveExternalUrl(settings?.instagramUrl, 'https://www.instagram.com/Artesão Conectadoshop/')
    },
    { 
      icon: ({ className }) => {
        if (settings?.tiktokIcon) {
          return (
            <img 
              src={resolveMediaUrl(settings.tiktokIcon)}
              alt="TikTok"
              className="w-full h-full object-cover"
            />
          );
        }
        return (
          <svg viewBox="0 0 24 24" fill="currentColor" className={className} xmlns="http://www.w3.org/2000/svg">
            <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
          </svg>
        );
      },
      color: 'bg-black', 
      label: 'TikTok', 
      enabled: settings?.tiktokIconEnabled !== false,
      url: resolveExternalUrl(settings?.tiktokUrl, 'https://www.tiktok.com/@Artesão Conectadoshop')
    },
    { 
      icon: ({ className }) => {
        if (settings?.youtubeIcon) {
          return (
            <img 
              src={resolveMediaUrl(settings.youtubeIcon)} 
              alt="Youtube"
              className="w-full h-full object-cover"
            />
          );
        }
        return <Youtube className="w-full h-full text-white p-1" />;
      },
      color: 'bg-white', 
      label: 'Youtube', 
      enabled: settings?.youtubeIconEnabled !== false,
      url: resolveExternalUrl(settings?.youtubeUrl, 'https://www.youtube.com/@Artesão ConectadoShop')
    },
    {
      icon: ({ className }) => {
        const src = settings?.shopeeIcon ? resolveMediaUrl(settings.shopeeIcon) : "https://assets.zyrosite.com/dbwjAn00lnF2YTgH/logo-shopee-2-D9lrtwm7drZpywZd.png";
        return (
          <img 
            src={src}
            alt="Shopee"
            className={`w-full h-full ${settings?.shopeeIcon ? 'object-cover' : 'object-contain'}`}
          />
        );
      },
      color: 'bg-white',
      label: 'Shopee',
      enabled: settings?.shopeeIconEnabled !== false,
      url: resolveExternalUrl(settings?.shopeeUrl, 'https://shopee.com.br/Artesão Conectado3')
    },
    {
      icon: ({ className }) => {
        const src = settings?.mercadolivreIcon ? resolveMediaUrl(settings.mercadolivreIcon) : mercadoLivreIcon;
        return (
          <img 
            src={src}
            alt="Mercado Livre"
            className="w-full h-full object-cover"
          />
        );
      },
      color: 'bg-transparent',
      label: 'Mercado Livre',
      enabled: settings?.mercadolivreIconEnabled !== false,
      url: resolveExternalUrl(settings?.mercadolivreUrl, 'https://lista.mercadolivre.com.br/_CustId_12345678')
    },
    {
      icon: ({ className }) => {
        if (settings?.amazonIcon) {
          return (
            <img 
              src={resolveMediaUrl(settings.amazonIcon)}
              alt="Amazon"
              className="w-full h-full object-cover"
              draggable={false}
              onDragStart={(e) => e.preventDefault()}
            />
          );
        }
        return <ShoppingCart className="w-full h-full text-black p-1" />;
      },
      color: 'bg-white',
      label: 'Amazon',
      enabled: settings?.amazonIconEnabled !== false,
      url: resolveExternalUrl(settings?.amazonUrl, 'https://www.amazon.com.br/s?me=YOUR_SELLER_ID')
    },
  ].filter((social) => social.enabled !== false);

  const hasLogoOrSocial = Boolean(footerLogoSrc) || socialLinks.length > 0;
  const alignClass = footerAlignment === 'center' ? 'text-center' : footerAlignment === 'right' ? 'text-right' : 'text-left';
  const flexJustifyClass = footerAlignment === 'center' ? 'justify-center' : footerAlignment === 'right' ? 'justify-end' : 'justify-start';

  return (
    <footer 
      className="text-white pt-16 pb-8 transition-colors duration-300"
      style={footerStyle}
    >
      <div className="max-w-7xl mx-auto px-4">
        <div className={`grid md:grid-cols-2 ${hasLogoOrSocial ? 'lg:grid-cols-5' : 'lg:grid-cols-2'} gap-8 mb-12`}>
          {hasLogoOrSocial && (
            <div className="lg:col-span-2">
              <div className={`flex items-center gap-2 mb-12 ${flexJustifyClass}`}>
                <Link 
                  to="/" 
                  className="group relative inline-block cursor-pointer transition-transform duration-300 hover:scale-105"
                  onClick={() => {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  {footerLogoSrc ? (
                    <img
                      src={footerLogoSrc}
                      alt={settings?.siteName || 'Artesão Conectado'}
                      className="h-24 sm:h-32 w-auto drop-shadow-[0_4px_8px_rgba(0,0,0,0.3)] filter transition-all duration-300 group-hover:brightness-110"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  ) : null}
                </Link>
              </div>
              <div className={`flex flex-wrap gap-4 mb-6 ${flexJustifyClass}`}>
                {socialLinks.map((social) => {
                  if (social.variant === 'button') {
                    return (
                      <motion.a
                        key={social.label}
                        href={social.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.98 }}
                        className="h-10 px-4 bg-theme-accent text-theme-primary-dark rounded-full flex items-center gap-3 shadow-lg hover:shadow-xl transition-all duration-300 font-black"
                        aria-label={social.label}
                      >
                        <img src={social.logoUrl} alt={social.label} className="h-5 w-auto" />
                        <span className="text-sm leading-none">{social.label}</span>
                      </motion.a>
                    );
                  }

                  const Icon = social.icon;
                  return (
                    <motion.a
                      key={social.label}
                      href={social.url || `#${social.label.toLowerCase()}`}
                      target={social.url ? "_blank" : "_self"}
                      rel={social.url ? "noopener noreferrer" : ""}
                      whileHover={{ scale: 1.1, rotate: 5 }}
                      whileTap={{ scale: 0.95 }}
                      className={`w-12 h-12 ${social.color} rounded-xl flex items-center justify-center shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden`}
                      aria-label={social.label}
                    >
                      <Icon className="w-6 h-6 text-white" />
                    </motion.a>
                  );
                })}
              </div>
            </div>
          )}

          {visibleFooterSections.map(([category, links]) => (
            <div key={category} className={alignClass}>
              <h3 className="font-black text-lg mb-4" style={{ color: footerTextColor }}>{category}</h3>
              <ul className="space-y-2">
                {links.map((link, index) => {
                  const isInternal = link.url?.startsWith('/');
                  const commonClasses = "hover:!text-theme-primary transition-colors inline-block hover:translate-x-1 transform duration-200 cursor-pointer";
                  const linkStyle = { color: footerTextColor, opacity: 0.8 };
                  
                  return (
                    <li key={getFooterLinkRenderKey(link, index)}>
                      {link.id ? (
                        <button 
                          onClick={(e) => handleLinkClick(e, link)}
                          className={commonClasses}
                          style={linkStyle}
                        >
                          {link.label}
                        </button>
                      ) : isInternal ? (
                        <Link 
                          to={link.url} 
                          state={link.state}
                          className={commonClasses}
                          style={linkStyle}
                        >
                          {link.label}
                        </Link>
                      ) : (
                        <a
                          href={link.url || '#'}
                          target={link.external ? "_blank" : "_self"}
                          rel={link.external ? "noopener noreferrer" : ""}
                          className={commonClasses}
                          style={linkStyle}
                        >
                          {link.label}
                        </a>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t pt-8 mb-8" style={{ borderColor: `${footerTextColor}33` }}>
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            {showFooterPayments && (
              <div className="flex flex-col gap-4">
                <h4 className="font-bold text-lg" style={{ color: footerTextColor }}>Pagamentos disponíveis</h4>
                <div className="flex flex-wrap gap-4">
                  <div className="flex flex-col items-center gap-2 p-3 bg-white/5 rounded-xl border border-white/10 hover:border-theme-primary/50 transition-colors w-24">
                    <CreditCard className="w-8 h-8 text-gray-200" />
                    <span className="text-[10px] font-bold text-center leading-tight text-gray-400 uppercase">Cartão de Crédito</span>
                  </div>
                  <div className="flex flex-col items-center gap-2 p-3 bg-white/5 rounded-xl border border-white/10 hover:border-theme-primary/50 transition-colors w-24">
                    <Barcode className="w-8 h-8 text-orange-400" />
                    <span className="text-[10px] font-bold text-center leading-tight text-gray-400 uppercase">Boleto Bancário</span>
                  </div>
                  <div className="flex flex-col items-center gap-2 p-3 bg-white/5 rounded-xl border border-white/10 hover:border-theme-primary/50 transition-colors w-24">
                    <div className="relative">
                      <QrCode className="w-8 h-8 text-green-400" />
                      <div className="absolute -bottom-1 -right-1 bg-green-500 rounded-full w-3 h-3"></div>
                    </div>
                    <span className="text-[10px] font-bold text-center leading-tight text-gray-400 uppercase">Pix</span>
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-6 text-sm" style={{ color: footerTextColor, opacity: 0.8 }}>
              <Link to="/privacidade" className="hover:!text-theme-primary transition-colors" style={{ color: footerTextColor }}>Política de Privacidade</Link>
              <Link to="/termos#terms-top" className="hover:!text-theme-primary transition-colors" style={{ color: footerTextColor }}>Termos de Serviço</Link>
            </div>
          </div>
        </div>

        <div className="text-center text-sm" style={{ color: footerTextColor, opacity: 0.8 }}>
          <p className="flex items-center justify-center gap-2 flex-wrap">
            <span>© {new Date().getFullYear()} {settings?.siteName || 'Artesão Conectado'}. Todos os direitos reservados.</span>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
