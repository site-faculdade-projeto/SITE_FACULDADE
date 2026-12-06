import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ChevronRight,
  Menu,
  Blocks,
  Puzzle,
  Music,
  Dices,
  Sofa,
  Percent,
  Car,
  Baby,
  Sparkles,
  Gift,
  Headphones,
  Search,
  FileText,
  User,
  ShoppingCart
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useData } from '@/context/DataContext';
import { isCategoryPublic } from '@/lib/categoryVisibility';
import { getCustomPagePath, getVisibleCustomNavPages } from '@/lib/customPages';
import { resolveMediaUrl } from '@/lib/mediaUrl';

const SidebarMenu = ({ isOpen, onClose, onSelectCategory }) => {
  const { settings, categories, customPages } = useData();
  const normalizeId = (value) => String(value || '').toLowerCase().trim();
  const normalizeCategoryKey = (value) => normalizeId(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '');
  const hiddenIds = new Set((settings?.navHiddenIds || []).map(normalizeId));
  const allCategories = categories || [];
  const publicCategories = allCategories.filter(isCategoryPublic);
  const categoryByKey = allCategories.reduce((acc, category) => {
    const idKey = normalizeId(category?.id);
    const slugKey = normalizeId(category?.slug);
    if (idKey) acc.set(idKey, category);
    if (slugKey) acc.set(slugKey, category);
    return acc;
  }, new Map());
  const restrictedCategoryIds = new Set(
    allCategories
      .filter((category) => !isCategoryPublic(category))
      .flatMap((category) => [
        normalizeId(category?.id),
        normalizeId(category?.slug),
        normalizeCategoryKey(category?.id),
        normalizeCategoryKey(category?.slug),
        normalizeCategoryKey(category?.name)
      ])
      .filter(Boolean)
  );

  // Lock body scroll when menu is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  // 1. Process configured items from settings
  const allConfiguredItems = (settings?.navItems || []).map(item => {
    const iconValue = item.icon ? item.icon.trim() : '';
    const isUrl = iconValue && (iconValue.startsWith('http') || iconValue.startsWith('/'));
    const rawId = String(item.id || '').trim();
    const normalizedIdValue = normalizeId(rawId);
    const matchedCategory = normalizedIdValue ? categoryByKey.get(normalizedIdValue) || null : null;
    const normalizedId = matchedCategory ? matchedCategory.slug : rawId;
    const labelValue = item.label && item.label.trim()
      ? item.label.trim()
      : (matchedCategory ? matchedCategory.name.toUpperCase() : item.label);
    
    let IconComponent = null;
    if (!isUrl) {
         const iconMap = {
            Blocks, Puzzle, Music, Dices, Sofa, Percent, Car, Baby,
            Sparkles, Gift, Headphones, Search, Menu, User, ShoppingCart, X
        };
        IconComponent = iconMap[iconValue] || Blocks;
    }

    return { ...item, id: normalizedId, label: labelValue, icon: iconValue, enabled: item.enabled !== false, isUrl, IconComponent, _matchedCategory: matchedCategory || null };
  });

  const configuredItems = allConfiguredItems.filter(item => {
    const itemIdKey = normalizeId(item.id);
    const itemIdLooseKey = normalizeCategoryKey(item.id);
    const itemLabelLooseKey = normalizeCategoryKey(item.label);
    if (restrictedCategoryIds.has(itemIdKey) || restrictedCategoryIds.has(itemIdLooseKey) || restrictedCategoryIds.has(itemLabelLooseKey)) return false;
    if (item.enabled === false) return false;
    if (item._matchedCategory && !isCategoryPublic(item._matchedCategory)) return false;
    return !hiddenIds.has(normalizeId(item.id));
  }).map(({ _matchedCategory, ...item }) => item);

  // 2. Identify DB categories NOT in configured items
  const iconMapReference = {
      Blocks, Puzzle, Music, Dices, Sofa, Percent, Car, Baby,
      Sparkles, Gift, Headphones, Search, Menu, User, ShoppingCart, X,
      default: Gift
  };

  const missingCategories = publicCategories.filter(cat => {
      // Check if category slug or id exists in configured items
      const catSlug = normalizeId(cat.slug);
      const catId = normalizeId(cat.id);
      
      return !allConfiguredItems.some(item => {
        const itemId = normalizeId(item.id);
        return itemId === catSlug || itemId === catId;
      }) && !hiddenIds.has(catSlug) && !hiddenIds.has(catId);
  }).map(cat => ({
      label: cat.name.toUpperCase(),
      id: cat.slug,
      icon: cat.slug,
      isUrl: false,
      IconComponent: iconMapReference[cat.slug] || iconMapReference.default
  }));

  const customNavPages = getVisibleCustomNavPages(customPages).map((page) => ({
    label: page.navLabel || page.title,
    id: `custom-page-${page.slug}`,
    icon: page.navIcon ? resolveMediaUrl(page.navIcon) : '',
    isUrl: Boolean(page.navIcon),
    IconComponent: page.navIcon ? null : FileText,
    kind: 'custom_page',
    path: getCustomPagePath(page.slug)
  }));

  // 3. Merge configured items with discovered public categories
  let navigationItems = [...configuredItems, ...missingCategories, ...customNavPages];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 z-[60] backdrop-blur-sm"
          />

          {/* Sidebar */}
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed top-0 left-0 h-full w-[85vw] sm:w-[350px] bg-white z-[70] shadow-2xl overflow-y-auto scrollbar-thin scrollbar-thumb-[var(--color-primary-bg)] scrollbar-track-gray-100"
            style={{
              scrollbarColor: 'var(--color-primary-bg) #f3f4f6', // Fallback for Firefox
            }}
          >

            {/* Header */}
            <div className="sticky top-0 bg-white z-10 px-6 py-4 flex items-center justify-between border-b border-gray-100 shadow-sm">
              <div className="flex items-center gap-2 text-gray-800">
                <Menu className="w-6 h-6 text-icon" />
                <h2 className="text-lg font-black tracking-tight uppercase">Departamentos</h2>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={onClose}
                className="hover:bg-gray-100 rounded-full text-gray-500"
              >
                <X className="w-6 h-6" />
              </Button>
            </div>

            {/* Menu Items */}
            <nav className="p-2 space-y-1">
              {navigationItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    onSelectCategory(item);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 active:bg-primary-50 group transition-all duration-200"
                >
                  <div className="flex items-center gap-4">
                    <div className={`p-2 rounded-lg bg-gray-50 group-hover:bg-white group-hover:shadow-sm transition-all duration-200 text-icon`}>
                      {item.isUrl ? (
                        <img src={item.icon} alt={item.label} className="w-5 h-5 object-contain" />
                      ) : (
                        item.IconComponent && <item.IconComponent className="w-5 h-5" />
                      )}
                    </div>
                    <span className="font-medium text-gray-700 group-hover:text-primary transition-colors text-left whitespace-pre-line">
                      {item.label}
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-primary transform group-hover:translate-x-1 transition-all" />
                </button>
              ))}
            </nav>

            {/* Bottom Safe Area for Mobile */}
            <div className="h-safe-bottom pb-8" />
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default SidebarMenu;
