import React, { useState, useEffect, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { Button } from '@/components/ui/button';
import HorizontalDragScrollArea from '@/components/ui/horizontal-drag-scroll-area';
import {
  Save, Plus, Trash2, Truck, CreditCard, Tag, Percent,
  Star, Heart, Bell, Gift, LayoutTemplate, Megaphone,
  Mail, Palette, ChevronRight, ChevronDown, Users, Shield, Upload, X, Image, TrendingUp, AlertTriangle, Edit, Camera, ArrowUp, ArrowDown, FileText,
  Database, Cookie, Share2, UserCheck, Lock, Clock, Baby, Info, Building2, Store, CheckCircle2, UserCircle, Package, RefreshCcw, ShieldCheck, FileEdit, Gavel, ShoppingCart
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { matchesSearchText } from '@/lib/searchText';
import CustomerManagement from '@/components/admin/CustomerManagement';
import AdminUserManagement from '@/components/admin/AdminUserManagement';
import CategoryManager from '@/components/admin/CategoryManager';
import CategoryShowcaseManager from '@/components/admin/CategoryShowcaseManager';
import BannersManager from './Banners';
import SearchTrendsManager from './SearchTrends';

import { defaultPrivacySections, defaultTermsSections } from '@/lib/legalDefaults';
import { hasAdminPermission, SETTINGS_SECTION_PERMISSION_MAP } from '@/lib/adminPermissions';
import { getDefaultSearchMatchingOptions } from '@/lib/searchText';
import { getVirtualTryOnCatalogBackgroundConfig, getVirtualTryOnCatalogBackgroundStyle } from '@/utils/virtualTryOnCatalogBackground';

const LEGAL_ICON_OPTIONS = [
  { value: 'Shield', label: 'Escudo' },
  { value: 'Database', label: 'Banco de Dados' },
  { value: 'Cookie', label: 'Cookie' },
  { value: 'Share2', label: 'Compartilhar' },
  { value: 'UserCheck', label: 'Usuário Verificado' },
  { value: 'Lock', label: 'Cadeado' },
  { value: 'Mail', label: 'E-mail' },
  { value: 'Clock', label: 'Relógio' },
  { value: 'Baby', label: 'Infantil' },
  { value: 'FileText', label: 'Documento' },
  { value: 'Info', label: 'Informação' },
  { value: 'Building2', label: 'Empresa' },
  { value: 'Store', label: 'Loja' },
  { value: 'CheckCircle2', label: 'Confirmação' },
  { value: 'UserCircle', label: 'Conta' },
  { value: 'Package', label: 'Produto' },
  { value: 'Tag', label: 'Etiqueta' },
  { value: 'CreditCard', label: 'Cartão' },
  { value: 'Truck', label: 'Entrega' },
  { value: 'RefreshCcw', label: 'Troca' },
  { value: 'AlertTriangle', label: 'Atenção' },
  { value: 'ShieldCheck', label: 'Proteção' },
  { value: 'FileEdit', label: 'Alteração' },
  { value: 'Gavel', label: 'Justiça' }
];

const LEGAL_ICON_MAP = {
  Shield,
  Database,
  Cookie,
  Share2,
  UserCheck,
  Lock,
  Mail,
  Clock,
  Baby,
  FileText,
  Info,
  Building2,
  Store,
  CheckCircle2,
  UserCircle,
  Package,
  Tag,
  CreditCard,
  Truck,
  RefreshCcw,
  AlertTriangle,
  ShieldCheck,
  FileEdit,
  Gavel
};

const CUSTOMER_DASHBOARD_MENU_OPTIONS = [
  { id: 'orders', label: 'Pedidos', icon: Package },
  { id: 'wallet', label: 'Meu Cashback', icon: ShoppingCart },
  { id: 'artisan', label: 'Minha Área', icon: Store },
  { id: 'personal', label: 'Dados pessoais', icon: UserCircle },
  { id: 'addresses', label: 'Endereços', icon: Building2 },
  { id: 'wishlist', label: 'Lista de desejos', icon: Heart },
  { id: 'auth', label: 'Autenticação', icon: Lock }
];

const getDefaultCustomerDashboardSettings = () => ({
  visibleMenuItems: CUSTOMER_DASHBOARD_MENU_OPTIONS.map((item) => item.id),
  showNewsletterCard: true
});

const parseLegalSectionsValue = (value, fallback) => {
  try {
    if (value) {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (error) {
    // Mantem o fallback quando houver dados antigos ou invalidos.
  }

  return fallback;
};

const normalizeLegalTitle = (title) => {
  const normalized = String(title || '').trim();

  if (normalized === 'Politica de Privacidade') return 'Política de Privacidade';
  if (normalized === 'Termos de Servico') return 'Termos de Serviço';
  if (normalized === 'Como usamos seus dado') return 'Como usamos seus dados';

  return normalized;
};

const normalizeLegalSections = (sections) =>
  (Array.isArray(sections) ? sections : []).map((section) => ({
    ...section,
    title: normalizeLegalTitle(section?.title)
  }));

const createEmptyLegalSection = () => ({
  id: `section-${Date.now()}`,
  title: 'Nova Seção',
  icon: 'FileText',
  content: '<div class="space-y-4"><p>Clique aqui e edite o conteúdo desta seção.</p></div>'
});

const EditableLegalContent = ({ value, onCommit }) => {
  const contentRef = React.useRef(null);
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    if (!isFocused && contentRef.current && contentRef.current.innerHTML !== (value || '')) {
      contentRef.current.innerHTML = value || '';
    }
  }, [isFocused, value]);

  return (
    <div className="rounded-2xl border border-purple-100 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
      <div
        ref={contentRef}
        contentEditable
        suppressContentEditableWarning
        onFocus={() => setIsFocused(true)}
        onBlur={(e) => {
          setIsFocused(false);
          onCommit(e.currentTarget.innerHTML);
        }}
        className="prose prose-purple max-w-none min-h-[180px] text-gray-600 leading-relaxed text-lg focus:outline-none dark:prose-invert dark:text-gray-200"
      />
    </div>
  );
};

const BagPlusIcon = ({ className, style }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    style={style}
    aria-hidden="true"
  >
    <path d="M6 8h12l-1 11H7L6 8Z" />
    <path d="M9 8a3 3 0 1 1 6 0" />
    <path d="M12 12v5" />
    <path d="M9.5 14.5h5" />
  </svg>
);

const COLOR_PICKER_SWATCHES = [
  '#dc2626',
  '#ea580c',
  '#ca8a04',
  '#16a34a',
  '#0891b2',
  '#2563eb',
  '#7c3aed',
  '#db2777',
  '#6b7280',
  '#111827'
];

const clampColorChannel = (value) => {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return 0;
  return Math.max(0, Math.min(255, Math.round(numericValue)));
};

const expandHexColor = (value) => value
  .split('')
  .map((char) => `${char}${char}`)
  .join('');

const normalizeHexColor = (value, fallback = '#dc2626') => {
  const rawValue = String(value || '').trim();
  const hexValue = rawValue.startsWith('#') ? rawValue.slice(1) : rawValue;

  if (/^[0-9a-fA-F]{3}$/.test(hexValue)) {
    return `#${expandHexColor(hexValue).toLowerCase()}`;
  }

  if (/^[0-9a-fA-F]{6}$/.test(hexValue)) {
    return `#${hexValue.toLowerCase()}`;
  }

  return fallback;
};

const hexToRgb = (value, fallback = '#dc2626') => {
  const normalizedHex = normalizeHexColor(value, fallback).slice(1);
  return {
    r: parseInt(normalizedHex.slice(0, 2), 16),
    g: parseInt(normalizedHex.slice(2, 4), 16),
    b: parseInt(normalizedHex.slice(4, 6), 16)
  };
};

const rgbToHex = ({ r, g, b }) => `#${[r, g, b]
  .map((channel) => clampColorChannel(channel).toString(16).padStart(2, '0'))
  .join('')}`;

const CustomColorPickerInput = ({
  value,
  onChange,
  defaultValue = '#dc2626',
  label = 'Selecionar cor'
}) => {
  const normalizedValue = normalizeHexColor(value, defaultValue);
  const rgb = hexToRgb(normalizedValue, defaultValue);
  const [hexDraft, setHexDraft] = useState(normalizedValue.toUpperCase());

  useEffect(() => {
    setHexDraft(normalizedValue.toUpperCase());
  }, [normalizedValue]);

  const commitHexColor = (nextValue) => {
    const nextHex = normalizeHexColor(nextValue, normalizedValue);
    setHexDraft(nextHex.toUpperCase());
    onChange(nextHex);
  };

  const handleChannelChange = (channel, nextValue) => {
    const nextHex = rgbToHex({ ...rgb, [channel]: nextValue });
    setHexDraft(nextHex.toUpperCase());
    onChange(nextHex);
  };

  return (
    <div className="w-full max-w-[420px] rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950">
      <div className="mb-4 flex items-center gap-3">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900"
          aria-hidden="true"
        >
          <span
            className="h-7 w-7 rounded-lg border border-white/70 shadow-inner"
            style={{ backgroundColor: normalizedValue }}
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400 dark:text-gray-500">{label}</p>
          <input
            type="text"
            inputMode="text"
            value={hexDraft}
            onChange={(e) => setHexDraft(e.target.value.toUpperCase())}
            onBlur={() => commitHexColor(hexDraft)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commitHexColor(hexDraft);
              }
              if (e.key === 'Escape') {
                setHexDraft(normalizedValue.toUpperCase());
              }
            }}
            className="mt-1 h-11 w-full rounded-xl border border-gray-200 bg-white px-4 font-medium uppercase tracking-[0.18em] text-gray-700 outline-none transition focus:border-purple-400 focus:ring-2 focus:ring-purple-100 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100 dark:focus:border-purple-500 dark:focus:ring-purple-900/30"
            placeholder="#DC2626"
            aria-label={`${label} em hexadecimal`}
          />
        </div>
      </div>

      <div className="mb-4 overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800">
        <div
          className="h-20 w-full"
          style={{
            background: `linear-gradient(135deg, ${normalizedValue} 0%, #ffffff 100%)`
          }}
        />
      </div>

      <div className="mb-4 grid grid-cols-5 gap-2">
        {COLOR_PICKER_SWATCHES.map((swatch) => {
          const isActive = swatch === normalizedValue;
          return (
            <button
              key={swatch}
              type="button"
              onClick={() => commitHexColor(swatch)}
              className={`h-9 rounded-xl border transition ${isActive ? 'border-purple-500 ring-2 ring-purple-200 dark:ring-purple-900/40' : 'border-gray-200 hover:scale-105 dark:border-gray-700'}`}
              style={{ backgroundColor: swatch }}
              aria-label={`Usar ${swatch}`}
            />
          );
        })}
      </div>

      <div className="space-y-3">
        {[
          { key: 'r', label: 'R', value: rgb.r, accent: 'bg-red-500' },
          { key: 'g', label: 'G', value: rgb.g, accent: 'bg-green-500' },
          { key: 'b', label: 'B', value: rgb.b, accent: 'bg-blue-500' }
        ].map((channel) => (
          <div key={channel.key} className="flex items-center gap-3">
            <span className="w-5 text-xs font-bold text-gray-500 dark:text-gray-400">{channel.label}</span>
            <div className="relative flex-1">
              <div className={`pointer-events-none absolute inset-y-0 left-0 my-auto h-2 w-full rounded-full opacity-20 ${channel.accent}`} />
              <input
                type="range"
                min="0"
                max="255"
                value={channel.value}
                onChange={(e) => handleChannelChange(channel.key, e.target.value)}
                className="relative h-2 w-full cursor-pointer appearance-none rounded-full bg-transparent"
                aria-label={`Canal ${channel.label}`}
              />
            </div>
            <span className="w-9 text-right text-xs font-semibold text-gray-500 dark:text-gray-400">{channel.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const ICON_OPTIONS = [
  { value: 'Truck', label: 'Caminhão (Frete)' },
  { value: 'CreditCard', label: 'Cartão (Pagamento)' },
  { value: 'Tag', label: 'Etiqueta (Cupom)' },
  { value: 'Percent', label: 'Porcentagem (Oferta)' },
  { value: 'Star', label: 'Estrela' },
  { value: 'Heart', label: 'Coração' },
  { value: 'Bell', label: 'Sino' },
  { value: 'Gift', label: 'Presente' }
];

const SECTIONS = [
  { id: 'category_showcases', label: 'Vitrine de Produtos', icon: LayoutTemplate },
  { id: 'banners', label: 'Gerenciar Banners', icon: Image },
  { id: 'search_trends', label: 'Tendências de Busca', icon: TrendingUp },
  { id: 'virtual_try_on', label: 'Provador Virtual', icon: Camera },
  { id: 'nav', label: 'Barra de Navegação', icon: LayoutTemplate },
  { id: 'topbar', label: 'Barra de Avisos', icon: Megaphone },
  { id: 'visual', label: 'Personalização Visual', icon: Palette },
  { id: 'email', label: 'Configurações de E-mail', icon: Mail },
  { id: 'maintenance', label: 'Modo Manutenção', icon: AlertTriangle },
  { id: 'oauth_google', label: 'OAuth Google', icon: Shield },
  { id: 'security', label: 'Segurança Admin', icon: Shield },
  { id: 'olist', label: 'Integração ERP', icon: Store },
  { id: 'legal', label: 'Políticas e Termos', icon: FileText },
  { id: 'customers', label: 'Gerenciar Clientes', icon: Users },
  { id: 'admin_users', label: 'Gerenciar Administradores', icon: Shield },
];

const LIP_GLOSS_PLACEMENT_OPTIONS = [
  { value: 'upper', label: 'Superior' },
  { value: 'lower', label: 'Inferior' },
  { value: 'both', label: 'Os dois' }
];

const toBooleanSetting = (value, fallback = true) => {
  if (value === undefined || value === null) return fallback;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (['0', 'false', 'off', 'no'].includes(normalized)) return false;
    if (['1', 'true', 'on', 'yes'].includes(normalized)) return true;
  }
  if (typeof value === 'number') return value !== 0;
  return Boolean(value);
};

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

const DEFAULT_VIRTUAL_TRY_ON_CALIBRATION_ORDER = VIRTUAL_TRY_ON_CALIBRATION_SECTIONS.map((section) => section.id);

const normalizeCalibrationSectionOrder = (order) => {
  const incomingOrder = Array.isArray(order)
    ? order.filter((id) => DEFAULT_VIRTUAL_TRY_ON_CALIBRATION_ORDER.includes(id))
    : [];
  const missingIds = DEFAULT_VIRTUAL_TRY_ON_CALIBRATION_ORDER.filter((id) => !incomingOrder.includes(id));
  return [...incomingOrder, ...missingIds];
};

const SettingsManager = () => {
  const { adminUser } = useAuth();
  const { settings, updateSettings, categories, products } = useData();
  const [activeSection, setActiveSection] = useState('category_showcases');
  const [activeLegalEditor, setActiveLegalEditor] = useState('privacy');
  const [isSaving, setIsSaving] = useState(false);
  const location = useLocation();
  const envApiBase = import.meta.env.VITE_API_URL;
  const browserFallbackApiBase = typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:5000`
    : 'http://localhost:5000';
  const apiBase = (envApiBase || browserFallbackApiBase).replace(/\/$/, '');
  const visibleSections = useMemo(() => SECTIONS.filter((section) => {
    const requiredFunction = SETTINGS_SECTION_PERMISSION_MAP[section.id];
    if (!requiredFunction) return true;
    return hasAdminPermission(adminUser, requiredFunction, 'function');
  }), [adminUser]);
  const fallbackSection = visibleSections[0]?.id || 'category_showcases';

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const section = params.get('section');
    const requestedSectionIsVisible = visibleSections.some((entry) => entry.id === section);
    if (section && requestedSectionIsVisible) {
      setActiveSection(section);
    } else {
      setActiveSection(fallbackSection);
    }
  }, [location, fallbackSection, visibleSections]);

  useEffect(() => {
    const sectionStillVisible = visibleSections.some((entry) => entry.id === activeSection);
    if (!sectionStillVisible) {
      setActiveSection(fallbackSection);
    }
  }, [activeSection, fallbackSection, visibleSections]);

  const [paymentSettings, setPaymentSettings] = useState({
    mp_public_key: '',
    mp_access_token: ''
  });

  const [emailSettings, setEmailSettings] = useState({
    smtp_host: '',
    smtp_port: 587,
    smtp_user: '',
    smtp_pass: '',
    smtp_secure: false,
    email_from: '',
    // Newsletter Settings
    newsletter_smtp_host: '',
    newsletter_smtp_port: 587,
    newsletter_smtp_user: '',
    newsletter_smtp_pass: '',
    newsletter_smtp_secure: false,
    newsletter_email_from: '',
    // Order Notification Settings
    orders_smtp_host: '',
    orders_smtp_port: 587,
    orders_smtp_user: '',
    orders_smtp_pass: '',
    orders_smtp_secure: false,
    orders_email_from: '',
    orders_notification_email: ''
  });
  const [testingEmail, setTestingEmail] = useState(false);
  const [testingNewsletterEmail, setTestingNewsletterEmail] = useState(false);
  const [testingOrderEmail, setTestingOrderEmail] = useState(false);
  const [savingGoogleOauth, setSavingGoogleOauth] = useState(false);
  const [savingCustomerDashboardSettings, setSavingCustomerDashboardSettings] = useState(false);
  const [trustedIps, setTrustedIps] = useState([]);
  const [loadingTrustedIps, setLoadingTrustedIps] = useState(false);
  const [revokingTrustedIpId, setRevokingTrustedIpId] = useState(null);
  const [revokingAllTrustedIps, setRevokingAllTrustedIps] = useState(false);
  const [olistConfig, setOlistConfig] = useState(null);
  const [olistOverview, setOlistOverview] = useState(null);
  const [olistLogs, setOlistLogs] = useState([]);
  const [loadingOlistDashboard, setLoadingOlistDashboard] = useState(false);
  const [loadingOlistLogs, setLoadingOlistLogs] = useState(false);
  const [testingOlistConnection, setTestingOlistConnection] = useState(false);
  const [olistConnectionResult, setOlistConnectionResult] = useState(null);
  const [olistActionLoading, setOlistActionLoading] = useState('');
  const [erpReconcileResult, setErpReconcileResult] = useState(null);
  const [connectingErpProvider, setConnectingErpProvider] = useState(false);
  const [disconnectingErpProvider, setDisconnectingErpProvider] = useState(false);
  const [olistForms, setOlistForms] = useState({
    productsPullLimit: '25',
    productRemoteId: '',
    orderLocalId: '',
    orderRemoteId: '',
    invoiceRemoteId: '',
    reconcileLimit: '100'
  });

  const getDefaultTopBarBackground = () => ({
    type: 'gradient',
    solid: '#dc2626',
    gradientFrom: '#dc2626',
    gradientTo: '#f97316',
    backgroundFit: 'cover',
    backgroundScale: 100,
    scaleByViewport: false,
    scaleViewportBreakpoint: 1023,
    image: '',
    mobileImage: '',
    mobileBreakpoint: 1023,
    slides: [],
    slideInterval: 6,
    showWhenEmpty: false
  });
  const getDefaultTopBarTextColor = () => '#ffffff';
  const getDefaultTopBarSpeed = () => 25;
  const getDefaultTopBarHeight = () => 40;
  const getDefaultTopBarItemSize = () => 16;
  const getDefaultTopBarTextStyle = () => ({
    fontFamily: '"DM Sans", sans-serif',
    fontSize: 12,
    color: '#ffffff',
    fontWeight: 700,
    italic: false,
    uppercase: true
  });
  const getDefaultProductCardTextStyle = (overrides = {}) => ({
    fontFamily: '"DM Sans", sans-serif',
    fontSize: 12,
    color: '#111827',
    fontWeight: 700,
    italic: false,
    uppercase: false,
    ...overrides
  });
  const getDefaultProductCardStyle = () => ({
    supplierText: getDefaultProductCardTextStyle({ fontSize: 12, uppercase: true }),
    titleText: getDefaultProductCardTextStyle({ fontSize: 16, fontWeight: 700, uppercase: false }),
    detailBrandText: getDefaultProductCardTextStyle({ fontSize: 14, uppercase: true, color: '#9ca3af' }),
    detailDescriptionText: getDefaultProductCardTextStyle({ fontSize: 18, fontWeight: 400, uppercase: false, color: '#4b5563' }),
    detailMedia: {
      desktopSpan: 8,
      heightPercent: 90
    },
    detailBrandLink: {
      url: '',
      openInNewTab: false
    },
    colorSwatchSize: 32
  });
  const getDefaultNavBackground = () => ({
    type: 'gradient',
    solid: '#dc2626',
    gradientFrom: '#dc2626',
    gradientTo: '#f97316',
    image: '',
    showDepartmentsButton: true,
    iconSize: 40,
    textSize: 11,
    textColor: '#ffffff',
    textHoverColor: '#fde68a',
    heightPx: 96,
    contentMode: 'both'
  });
  const getDefaultHeaderBackground = () => ({
    type: 'gradient',
    solid: '#f97316',
    gradientFrom: '#ec4899',
    gradientTo: '#eab308',
    image: '',
    menuHeightPx: 132
  });
  const getDefaultHeaderFrieze = () => ({
    enabled: true,
    type: 'gradient',
    solid: '#d97706',
    gradientFrom: '#d97706',
    gradientTo: '#fcd34d'
  });
  const getDefaultFooterBackground = () => ({
    type: 'gradient',
    solid: '#111827',
    gradientFrom: '#111827',
    gradientTo: '#581c87',
    image: '',
    showFooterPayments: true,
    footerAlignment: 'center',
    serviceMenu: {
      visible: true,
      hiddenIds: []
    }
  });
  const getDefaultHomeButtonsEffects = () => ({
    variant: 'classic',
    shimmerColor: '#ffffff',
    borderColor: '#facc15',
    glowColor: '#f59e0b',
    disableBorder: false,
    intensity: 70,
    addIcon: 'shopping_cart',
    addIconUrl: '',
    addIconSize: 20,
    cartIcon: 'shopping_cart',
    cartIconUrl: '',
    cartIconSize: 36,
    cartColorSwatchSize: 16,
    cartIconOnly: false,
    cartLabel: 'Meu Carrinho',
    cartPanelTitle: 'Carrinho de Compras',
    cartClearButtonLabel: 'Limpar carrinho',
    cartEmptyTitle: 'Sua sacola está vazia',
    cartEmptyMessage: 'Você ainda não adicionou nenhum produto à sacola :(',
    cartEmptyCtaLabel: 'Continuar Comprando',
    cartEmptyIconUrl: '',
    heroCarouselDesktopBelowTopBar: false,
    transparentHeaderOverCarousel: false,
    transparentHeaderOpacity: 24,
    transparentSearchOpacity: 45,
    transparentHeaderBlur: 3
  });
  const HOME_BUTTONS_EFFECTS_NAV_KEYS = [
    'variant',
    'shimmerColor',
    'borderColor',
    'glowColor',
    'disableBorder',
    'intensity',
    'headerButtonsColor',
    'showCartButton',
    'showUserMenuOptions'
  ];
  const HOME_BUTTONS_EFFECTS_VISUAL_KEYS = [
    'transparentHeaderOverCarousel',
    'transparentHeaderOpacity',
    'transparentSearchOpacity',
    'transparentHeaderBlur',
    'addIcon',
    'addIconUrl',
    'addIconSize',
    'cartIcon',
    'cartIconUrl',
    'cartIconSize',
    'cartColorSwatchSize',
    'cartIconOnly',
    'cartLabel',
    'cartPanelTitle',
    'cartClearButtonLabel',
    'cartEmptyTitle',
    'cartEmptyMessage',
    'cartEmptyCtaLabel',
    'cartEmptyIconUrl',
    'heroCarouselDesktopBelowTopBar',
    'showCartButton',
    'showUserMenuOptions'
  ];
  const mergeHomeButtonsEffectsSection = (baseValue, nextValue, allowedKeys) => {
    const base = {
      ...getDefaultHomeButtonsEffects(),
      ...(baseValue || {})
    };
    const updates = {};
    for (const key of allowedKeys) {
      if (Object.prototype.hasOwnProperty.call(nextValue || {}, key)) {
        updates[key] = nextValue[key];
      }
    }
    return {
      ...base,
      ...updates
    };
  };
  const getDefaultSearchBarStyle = () => ({
    variant: 'classic',
    backgroundColor: '#ffffff',
    borderColor: '#e5e7eb',
    borderWidth: 1,
    radius: 999,
    textColor: '#4b5563',
    placeholderColor: '#9ca3af',
    placeholderText: 'Buscar produtos...',
    shadowStrength: 20,
    glowColor: '#f59e0b',
    glowStrength: 50,
    hoverScale: 1.01,
    focusScale: 1,
    focusRingColor: '#a855f7',
    focusRingWidth: 2,
    buttonFrom: '#facc15',
    buttonTo: '#f97316',
    buttonIconColor: '#ffffff',
    buttonBorderColor: '#ffffff',
    buttonBorderAlpha: 0.5,
    buttonHoverScale: 1.05,
    buttonActiveScale: 0.98,
    buttonShimmer: true,
    ...getDefaultSearchMatchingOptions()
  });
  const getDefaultHeaderStarsEffect = () => ({
    enabled: true,
    opacity: 20,
    animationSpeed: 'normal', // slow, normal, fast
    image: 'https://www.transparenttextures.com/patterns/stardust.png',
    logoSparklesEnabled: true,
    logoSparklesCount: 6,
    logoSparklesIntensity: 70,
    logoSparklesSpeed: 'normal',
    logoSparklesDuration: 4
  });
  const getDefaultMainBackground = () => ({
    type: 'gradient',
    solid: '#f0f9ff',
    gradientFrom: '#f0f9ff',
    gradientTo: '#faf5ff',
    image: ''
  });
  const getDefaultLoginBackground = () => ({
    type: 'gradient',
    solid: '#f0f9ff',
    gradientFrom: '#f0f9ff',
    gradientTo: '#faf5ff',
    image: '',
    imageBaseType: 'solid',
    imageBaseSolid: '#f0f9ff',
    imageBaseGradientFrom: '#f0f9ff',
    imageBaseGradientTo: '#faf5ff',
    linksColor: '#7e22ce'
  });
  const getDefaultTitlesStyle = () => ({
    enabled: true,
    type: 'gradient',
    solid: '#6b21a8',
    gradientFrom: '#9333ea',
    gradientTo: '#4f46e5',
    baseColor: '#1f2937',
    text: 'Produtos',
    align: 'left'
  });
  const getDefaultThemeColors = () => ({
    primary: { background: '#7e22ce', text: '#ffffff', hoverBackground: '#6b21a8', hoverText: '#ffffff', borderEnabled: false, borderColor: '#7e22ce' },
    secondary: { background: '#9333ea', text: '#ffffff', hoverBackground: '#7e22ce', hoverText: '#ffffff', borderEnabled: false, borderColor: '#9333ea' },
    accent: { background: '#facc15', text: '#000000', hoverBackground: '#eab308', hoverText: '#000000', borderEnabled: false, borderColor: '#facc15' },
    icons: '#7e22ce',
    links: '#7e22ce',
    sidebarInactiveBackground: '#ffffff',
    helpCenter: {
      heroBackgroundType: 'solid',
      heroBackground: '#581c87',
      heroGradientFrom: '#581c87',
      heroGradientTo: '#7c3aed',
      heroPatternUrl: 'https://www.transparenttextures.com/patterns/stardust.png',
      heroPatternOpacity: 0.1,
      heroTitle: '#ffffff',
      heroSubtitle: '#ddd6fe',
      categoryCardBackgroundType: 'solid',
      categoryCardBackground: '#ffffff',
      categoryCardGradientFrom: '#ffffff',
      categoryCardGradientTo: '#f8fafc',
      categoryCardPatternUrl: '',
      categoryCardPatternOpacity: 0.08,
      categoryCardBorder: '#f3f4f6',
      categoryCardHoverBorder: '#f3e8ff',
      categoryCardActiveBorder: '#a855f7',
      categoryCardTitle: '#1f2937',
      categoryCardTitleHover: '#9333ea',
      categoryCardDescription: '#6b7280',
      ctaGradientFrom: '#111827',
      ctaGradientTo: '#581c87',
      ctaPatternUrl: 'https://www.transparenttextures.com/patterns/cubes.png',
      ctaPatternOpacity: 0.1,
      ctaTitle: '#ffffff',
      ctaText: '#d1d5db',
      whatsappButton: '#22c55e',
      whatsappButtonHover: '#16a34a',
      emailButton: '#7c3aed',
      emailButtonHover: '#6d28d9'
    }
  });

  const getDefaultVirtualTryOnSettings = () => ({
    lipsUpperLateralPull: -0.06,
    lipsUpperCenterPull: 0.10,
    lipsUpperBottomEdgePull: 0.05,
    lipsLowerExpansion: -0.07,
    lipsSkinMaskPull: -0.15,
    lipGlossPlacement: 'both',
    lipGlossIntensity: 52,
    lipLinerThickness: 1,
    lipLinerSoftness: 1,
    lipLinerRoundness: 1,
    lipLinerCupidBowBoost: 1,
    lipLinerLowerCenterBoost: 1,
    cheeksHorizontalOffset: 0,
    cheeksVerticalOffset: 0,
    cheeksRadiusScale: 1.15,
    eyeshadowLift: 0,
    eyeshadowWidthScale: 1,
    eyeshadowHeightScale: 1,
    eyeshadowOuterLowering: 0,
    eyeshadowInnerLowering: 0,
    eyeshadowInnerTopLowering: 0,
    eyeshadowInnerBrowGap: 0.18,
    eyeshadowInnerSoftness: 0.35,
    eyeshadowOuterSoftness: 0.3,
    eyeshadowEdgeSoftness: 1,
    eyeshadowTextureScale: 1,
    eyeshadowCenterIntensity: 1,
    lashesThicknessScale: 1,
    lashesLift: 0,
    browsLift: 0,
    browsWidthScale: 1,
    browsThicknessScale: 1,
    faceScale: 1,
    faceVerticalOffset: 0,
    consentText: 'Ao iniciar o provador virtual, você concorda com o uso da câmera ou foto enviada para gerar a simulação dos produtos. O resultado pode variar conforme iluminação, qualidade da imagem e tom de pele.',
    consentReferenceImage: '',
    selectionBorderColor: '#f2c14e',
    catalogSectionBackgroundColor: '#ececef',
    catalogSectionBackgroundType: 'solid',
    catalogSectionGradientColor1: '#f8ecff',
    catalogSectionGradientColor2: '#ffd6e7',
    catalogSectionGradientColor1X: 18,
    catalogSectionGradientColor1Y: 18,
    catalogSectionGradientColor2X: 84,
    catalogSectionGradientColor2Y: 86,
    catalogSectionLightFocusX: 24,
    catalogSectionLightFocusY: 16,
    shadeIconSizePx: 42,
    buyEffectActionDelayMs: 1180,
    buyEffectFlightDurationMs: 1900,
    buyEffectFeedbackLeadMs: 160,
    buyEffectButtonFeedbackDurationMs: 2800,
    buyEffectRingDurationMs: 1320,
    buyEffectArcSpread: 18,
    buyEffectArcLiftBase: 42,
    buyEffectArcLiftStep: 12,
    buyEffectPeakSizeMultiplier: 1.7,
    buyEffectMidSizeMultiplier: 0.82,
    buyEffectPeakScale: 1.62,
    buyEffectMidScale: 1.08,
    buyEffectEndScale: 0.34,
    buyEffectStartOpacity: 0.98,
    buyEffectMidOpacity: 0.95,
    buyEffectLateOpacity: 0.88,
    buyEffectEndOpacity: 0.34,
    calibrationSectionOrder: DEFAULT_VIRTUAL_TRY_ON_CALIBRATION_ORDER
  });

  const [visualSettings, setVisualSettings] = useState({
    customerDashboard: {
      activeBackground: '#5c3c92',
      activeText: '#ffffff',
      activeIconBackground: '#38B2AC',
      inactiveBackground: '#ffffff',
      inactiveText: '#4b5563',
      inactiveHoverBackground: '#f9fafb',
      logoutBackground: '#ffffff',
      logoutText: '#374151',
      logoutBorder: '#e5e7eb'
    }
  });

  const [formData, setFormData] = useState({
    siteName: 'Artesão Conectado',
    contactEmail: 'contato@Artesão Conectado.com.br',
    browserTabText: '',
    productAddButtonMode: 'text_icon',
    headerLogo: '',
    headerBackground: getDefaultHeaderBackground(),
    headerFrieze: getDefaultHeaderFrieze(),
    mainBackground: getDefaultMainBackground(),
    loginBackground: getDefaultLoginBackground(),
    titlesStyle: getDefaultTitlesStyle(),
    themeColors: getDefaultThemeColors(),
    footerLogo: '',
    footerBackground: getDefaultFooterBackground(),
    footerTextColor: '#ffffff',
    navBackground: getDefaultNavBackground(),
    topBarItems: [],
    topBarEnabled: true,
    topBarBackground: getDefaultTopBarBackground(),
    topBarTextColor: getDefaultTopBarTextColor(),
    topBarSpeed: getDefaultTopBarSpeed(),
    topBarHeight: getDefaultTopBarHeight(),
    topBarItemSize: getDefaultTopBarItemSize(),
    topBarTextStyle: getDefaultTopBarTextStyle(),
    topBarLinkType: 'none',
    topBarLinkValue: '',
    navItems: [],
    navHiddenIds: [],
    instagramUrl: '',
    tiktokUrl: '',
    youtubeUrl: '',
    shopeeUrl: '',
    mercadolivreUrl: '',
    amazonUrl: '',
    customerDashboardSettings: getDefaultCustomerDashboardSettings(),
    homeButtonsEffects: getDefaultHomeButtonsEffects(),
    productCardStyle: getDefaultProductCardStyle(),
    homeLooseCardsEnabled: true,
    searchBarStyle: getDefaultSearchBarStyle(),
    headerStarsEffect: getDefaultHeaderStarsEffect(),
    virtualTryOnSettings: getDefaultVirtualTryOnSettings()
  });
  const [googleOauthSettings, setGoogleOauthSettings] = useState({
    googleOauthEnabled: true,
    googleClientId: '',
    googleSupportEmail: ''
  });
  const [maintenanceSettings, setMaintenanceSettings] = useState({
    maintenanceEnabled: false,
    maintenanceScheduleEnabled: false,
    maintenanceWindowStart: '',
    maintenanceWindowEnd: '',
    maintenanceIpWhitelist: '',
    maintenanceTitle: 'Estamos em manutenção',
    maintenanceMessage: 'Estamos realizando melhorias para oferecer uma experiência melhor. Tente novamente em alguns instantes.',
    maintenanceEstimatedEnd: '',
    maintenanceShowContact: true,
    maintenanceContactEmail: '',
    maintenanceContactPhone: '',
    maintenanceCtaLabel: '',
    maintenanceCtaUrl: ''
  });
  const [capturingMaintenanceIp, setCapturingMaintenanceIp] = useState(false);
  const [themePreviewHover, setThemePreviewHover] = useState({
    primary: false,
    secondary: false,
    accent: false
  });
  const [topBarBackgroundUploading, setTopBarBackgroundUploading] = useState(false);
  const [topBarBackgroundMobileUploading, setTopBarBackgroundMobileUploading] = useState(false);
  const [navBackgroundUploading, setNavBackgroundUploading] = useState(false);
  const [visualUploading, setVisualUploading] = useState({
    headerLogo: false,
    headerBackground: false,
    navBackground: false,
    mainBackground: false,
    loginBackground: false,
    footerLogo: false,
    footerBackground: false,
    instagramIcon: false,
    tiktokIcon: false,
    youtubeIcon: false,
    shopeeIcon: false,
    mercadolivreIcon: false,
    amazonIcon: false,
    virtualTryOnConsentReferenceImage: false,
    addButtonIcon: false,
    cartButtonIcon: false,
    cartEmptyIcon: false
  });
  const [navIconUploading, setNavIconUploading] = useState({});
  const [topBarIconUploading, setTopBarIconUploading] = useState({});
  const [topBarSlideUploading, setTopBarSlideUploading] = useState({});
  const [isTopBarTargetProductPanelOpen, setIsTopBarTargetProductPanelOpen] = useState(false);
  const [topBarTargetProductSearch, setTopBarTargetProductSearch] = useState('');
  const [topBarTargetProductCategoryFilter, setTopBarTargetProductCategoryFilter] = useState('');
  const [topBarTargetProductBrandFilter, setTopBarTargetProductBrandFilter] = useState('');
  const [topBarProductPanelOpen, setTopBarProductPanelOpen] = useState({});
  const [topBarProductSearch, setTopBarProductSearch] = useState({});
  const [topBarProductCategoryFilter, setTopBarProductCategoryFilter] = useState({});
  const [topBarProductBrandFilter, setTopBarProductBrandFilter] = useState({});
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [blockedDeletion, setBlockedDeletion] = useState(null); // { count, name }
  const [topBarScaleDraft, setTopBarScaleDraft] = useState('100');
  const [topBarBreakpointDraft, setTopBarBreakpointDraft] = useState('1023');
  const [topBarScaleViewportDraft, setTopBarScaleViewportDraft] = useState('1023');
  const [navIconSizeDraft, setNavIconSizeDraft] = useState('40');
  const [navTextSizeDraft, setNavTextSizeDraft] = useState('11');
  const [navHeightDraft, setNavHeightDraft] = useState('96');
  const [headerMenuHeightDraft, setHeaderMenuHeightDraft] = useState('132');
  const [productCardBrandFontSizeDraft, setProductCardBrandFontSizeDraft] = useState('12');
  const [productCardTitleFontSizeDraft, setProductCardTitleFontSizeDraft] = useState('16');
  const [productDetailBrandFontSizeDraft, setProductDetailBrandFontSizeDraft] = useState('14');
  const [productDetailDescriptionFontSizeDraft, setProductDetailDescriptionFontSizeDraft] = useState('18');
  const [productDetailMediaDesktopSpanDraft, setProductDetailMediaDesktopSpanDraft] = useState('8');
  const [productDetailMediaHeightPercentDraft, setProductDetailMediaHeightPercentDraft] = useState('90');
  const [expandedVisualBlocks, setExpandedVisualBlocks] = useState({});
  const productOptions = React.useMemo(
    () => (products || []).map((product) => ({
      id: String(product.id),
      name: String(product.name || ''),
      sku: String(product.sku || ''),
      category: String(product.categoryName || product.category || ''),
      brand: String(product.brandName || product.brand || ''),
      imageThumb: String(product.imageThumb || product.image || ''),
      isActive: product.isActive !== false
    })).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    [products]
  );
  const topBarProductCategoryOptions = React.useMemo(
    () => Array.from(new Set(productOptions.map((product) => product.category).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'pt-BR')),
    [productOptions]
  );
  const topBarProductBrandOptions = React.useMemo(
    () => Array.from(new Set(productOptions.map((product) => product.brand).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'pt-BR')),
    [productOptions]
  );
  const showcaseOptions = React.useMemo(
    () => (Array.isArray(settings?.categoryShowcases) ? settings.categoryShowcases : [])
      .map((showcase) => ({
        id: String(showcase?.id || ''),
        name: String(showcase?.name || 'Vitrine sem nome')
      }))
      .filter((showcase) => showcase.id)
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    [settings?.categoryShowcases]
  );
  const filteredTopBarTargetProducts = React.useMemo(() => {
    const term = String(topBarTargetProductSearch || '').trim();
    const category = String(topBarTargetProductCategoryFilter || '');
    const brand = String(topBarTargetProductBrandFilter || '');

    return productOptions.filter((product) => {
      const matchesCategory = !category || product.category === category;
      const matchesBrand = !brand || product.brand === brand;
      const matchesTerm = !term
        || matchesSearchText(product.name, term)
        || matchesSearchText(product.sku, term)
        || matchesSearchText(product.brand, term);
      return matchesCategory && matchesBrand && matchesTerm;
    });
  }, [productOptions, topBarTargetProductBrandFilter, topBarTargetProductCategoryFilter, topBarTargetProductSearch]);
  const [expandedEmailBlocks, setExpandedEmailBlocks] = useState({});
  const [settingsViewportWidth, setSettingsViewportWidth] = useState(() => (
    typeof window !== 'undefined' ? window.innerWidth : 1920
  ));
  const normalizeThemeColors = (themeColors) => {
    const defaults = getDefaultThemeColors();
    const source = themeColors || {};
    return {
      ...defaults,
      ...source,
      primary: { ...defaults.primary, ...(source.primary || {}) },
      secondary: { ...defaults.secondary, ...(source.secondary || {}) },
      accent: { ...defaults.accent, ...(source.accent || {}) },
      customerDashboard: { ...defaults.customerDashboard, ...(source.customerDashboard || {}) },
      helpCenter: { ...defaults.helpCenter, ...(source.helpCenter || {}) }
    };
  };

  const visualFieldLabels = {
    headerLogo: 'Logo do Cabeçalho',
    navBackground: 'Fundo da Barra de Navegação',
    mainBackground: 'Fundo Principal',
    loginBackground: 'Fundo da Tela de Login',
    footerLogo: 'Logo do Rodapé',
    headerBackground: 'Fundo do Cabeçalho',
    footerBackground: 'Fundo do Rodapé',
    instagramIcon: 'Ícone do Instagram',
    tiktokIcon: 'Ícone do TikTok',
    youtubeIcon: 'Ícone do YouTube',
    shopeeIcon: 'Ícone da Shopee',
    mercadolivreIcon: 'Ícone do Mercado Livre',
    amazonIcon: 'Ícone da Amazon'
  };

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

  const normalizeBackgroundConfig = (value, defaults) => {
    if (typeof value === 'string') {
      return { ...defaults, image: value, type: value ? 'image' : defaults.type };
    }
    return { ...defaults, ...(value || {}) };
  };
  const isIconUrl = (value) => {
    if (!value) return false;
    return value.startsWith('http://') || value.startsWith('https://') || value.startsWith('/');
  };
  const getVisualPath = (value) => {
    if (!value || typeof value !== 'string') return '';
    if (value.startsWith('/uploads/visual/')) return value;
    if (value.includes('/uploads/visual/')) {
      return value.substring(value.indexOf('/uploads/visual/'));
    }
    return '';
  };
  const getNavBackgroundImage = (value) => {
    if (!value) return '';
    if (typeof value === 'string') return value;
    if (typeof value === 'object') return value.image || '';
    return '';
  };
  const updateVisualUploading = (field, value) => {
    setVisualUploading((prev) => ({ ...prev, [field]: value }));
  };
  const updateNavIconUploading = (index, value) => {
    setNavIconUploading((prev) => ({ ...prev, [index]: value }));
  };
  const updateTopBarIconUploading = (index, value) => {
    setTopBarIconUploading((prev) => ({ ...prev, [index]: value }));
  };
  const updateTopBarSlideUploading = (index, value) => {
    setTopBarSlideUploading((prev) => ({ ...prev, [index]: value }));
  };
  const resetTopBarItemSelectionState = (index) => {
    setTopBarProductPanelOpen((prev) => ({ ...prev, [index]: false }));
    setTopBarProductSearch((prev) => ({ ...prev, [index]: '' }));
    setTopBarProductCategoryFilter((prev) => ({ ...prev, [index]: '' }));
    setTopBarProductBrandFilter((prev) => ({ ...prev, [index]: '' }));
  };
  const clearTopBarItemSelectionState = () => {
    setTopBarProductPanelOpen({});
    setTopBarProductSearch({});
    setTopBarProductCategoryFilter({});
    setTopBarProductBrandFilter({});
  };
  const resetTopBarTargetSelectionState = () => {
    setIsTopBarTargetProductPanelOpen(false);
    setTopBarTargetProductSearch('');
    setTopBarTargetProductCategoryFilter('');
    setTopBarTargetProductBrandFilter('');
  };
  const getFilteredTopBarProducts = (index) => {
    const term = String(topBarProductSearch[index] || '').toLowerCase().trim();
    const category = String(topBarProductCategoryFilter[index] || '');
    const brand = String(topBarProductBrandFilter[index] || '');

    return productOptions.filter((product) => {
      const matchesCategory = !category || product.category === category;
      const matchesBrand = !brand || product.brand === brand;
      const matchesTerm = !term
        || matchesSearchText(product.name, term)
        || matchesSearchText(product.sku, term)
        || matchesSearchText(product.brand, term);
      return matchesCategory && matchesBrand && matchesTerm;
    });
  };
  const normalizeTopBarItem = (item) => {
    const iconType = item?.iconType || (isIconUrl(item?.icon) || isIconUrl(item?.iconUrl) ? 'custom' : 'lucide');
    const iconUrl = item?.iconUrl || (isIconUrl(item?.icon) ? item.icon : '');
    const icon = isIconUrl(item?.icon) ? 'Star' : (item?.icon || 'Star');
    return {
      ...item,
      iconType,
      iconUrl,
      icon,
      iconColor: item?.iconColor || '#facc15',
      linkType: item?.linkType || 'none',
      linkValue: String(item?.linkValue || '')
    };
  };
  const normalizeTopBarConfig = (value) => {
    if (Array.isArray(value)) {
      return {
        enabled: true,
        items: value.map(normalizeTopBarItem),
        background: getDefaultTopBarBackground(),
        textColor: getDefaultTopBarTextColor(),
        textStyle: getDefaultTopBarTextStyle(),
        speed: getDefaultTopBarSpeed(),
        heightPx: getDefaultTopBarHeight(),
        itemSizePx: getDefaultTopBarItemSize(),
        linkType: 'none',
        linkValue: ''
      };
    }
    if (value && typeof value === 'object') {
      const background = value.background && typeof value.background === 'object'
        ? value.background
        : {};
      const items = Array.isArray(value.items)
        ? value.items.map(normalizeTopBarItem)
        : [];
      return {
        enabled: value.enabled !== false,
        items,
        background: {
          type: background.type || 'gradient',
          solid: background.solid || '#dc2626',
          gradientFrom: background.gradientFrom || '#dc2626',
          gradientTo: background.gradientTo || '#f97316',
          backgroundFit: ['cover', 'contain', 'auto'].includes(background.backgroundFit) ? background.backgroundFit : 'cover',
          backgroundScale: Number.isFinite(Number(background.backgroundScale))
            ? Math.max(50, Math.min(200, Number(background.backgroundScale)))
            : 100,
          scaleByViewport: Boolean(background.scaleByViewport),
          scaleViewportBreakpoint: Number.isFinite(Number(background.scaleViewportBreakpoint))
            ? Math.max(360, Math.min(3840, Number(background.scaleViewportBreakpoint)))
            : 1023,
          image: background.image || '',
          mobileImage: background.mobileImage || '',
          mobileBreakpoint: Number.isFinite(Number(background.mobileBreakpoint)) ? Number(background.mobileBreakpoint) : 1023,
          slides: Array.isArray(background.slides)
            ? background.slides
              .map((slide) => ({
                image: String(slide?.image || ''),
                link: String(slide?.link || '')
              }))
              .filter((slide) => slide.image)
            : [],
          slideInterval: Number.isFinite(Number(background.slideInterval)) ? Number(background.slideInterval) : 6,
          showWhenEmpty: Boolean(background.showWhenEmpty)
        },
        textColor: value.textColor || getDefaultTopBarTextColor(),
        textStyle: {
          ...getDefaultTopBarTextStyle(),
          ...(value.textStyle || {}),
          color: value?.textStyle?.color || value.textColor || getDefaultTopBarTextColor()
        },
        speed: Number.isFinite(Number(value.speed)) ? Number(value.speed) : getDefaultTopBarSpeed(),
        heightPx: Number.isFinite(Number(value.heightPx)) ? Number(value.heightPx) : getDefaultTopBarHeight(),
        itemSizePx: Number.isFinite(Number(value.itemSizePx)) ? Number(value.itemSizePx) : getDefaultTopBarItemSize(),
        linkType: value.linkType || 'none',
        linkValue: String(value.linkValue || '')
      };
    }
    return {
      enabled: true,
      items: [],
      background: getDefaultTopBarBackground(),
      textColor: getDefaultTopBarTextColor(),
      textStyle: getDefaultTopBarTextStyle(),
      speed: getDefaultTopBarSpeed(),
      heightPx: getDefaultTopBarHeight(),
      itemSizePx: getDefaultTopBarItemSize(),
      linkType: 'none',
      linkValue: ''
    };
  };
  const normalizeNavBackground = (value) => {
    if (value && typeof value === 'object') {
      return {
        type: value.type || 'gradient',
        solid: value.solid || '#dc2626',
        gradientFrom: value.gradientFrom || '#dc2626',
        gradientTo: value.gradientTo || '#f97316',
        image: value.image || '',
        showNavBar: value.showNavBar !== false,
        showDepartmentsButton: value.showDepartmentsButton !== false,
        iconSize: Math.max(20, Math.min(64, Number(value.iconSize) || 40)),
        textSize: Math.max(9, Math.min(24, Number(value.textSize) || 11)),
        textColor: value.textColor || '#ffffff',
        textHoverColor: value.textHoverColor || '#fde68a',
        heightPx: Math.max(40, Math.min(180, Number(value.heightPx) || 96)),
        contentMode: ['both', 'text_only', 'icon_only'].includes(value.contentMode) ? value.contentMode : 'both'
      };
    }
    if (typeof value === 'string' && value) {
      return { ...getDefaultNavBackground(), type: 'image', image: value };
    }
    return getDefaultNavBackground();
  };
  const normalizeProductCardTextStyle = (value, fallback) => {
    const base = fallback || getDefaultProductCardTextStyle();
    if (!value || typeof value !== 'object') return base;
    return {
      ...base,
      fontFamily: value.fontFamily || base.fontFamily,
      fontSize: Math.max(8, Math.min(40, Number(value.fontSize) || base.fontSize)),
      color: value.color || base.color,
      fontWeight: Number(value.fontWeight) >= 700 ? 700 : 400,
      italic: Boolean(value.italic),
      uppercase: value.uppercase !== false
    };
  };
  const normalizeProductCardStyle = (value) => {
    const base = getDefaultProductCardStyle();
    if (!value || typeof value !== 'object') return base;
    return {
      supplierText: normalizeProductCardTextStyle(value.supplierText, base.supplierText),
      titleText: normalizeProductCardTextStyle(value.titleText, base.titleText),
      detailBrandText: normalizeProductCardTextStyle(value.detailBrandText, base.detailBrandText),
      detailDescriptionText: normalizeProductCardTextStyle(value.detailDescriptionText, base.detailDescriptionText),
      detailMedia: {
        desktopSpan: Math.max(4, Math.min(9, Number(value.detailMedia?.desktopSpan) || base.detailMedia.desktopSpan)),
        heightPercent: Math.max(60, Math.min(120, Number(value.detailMedia?.heightPercent) || base.detailMedia.heightPercent))
      },
      detailBrandLink: {
        url: String(value.detailBrandLink?.url || '').trim(),
        openInNewTab: Boolean(value.detailBrandLink?.openInNewTab)
      },
      colorSwatchSize: Math.max(18, Math.min(60, Number(value.colorSwatchSize) || base.colorSwatchSize))
    };
  };

  const normalizeId = (value) => String(value || '').toLowerCase().trim();

  const normalizeNavItemsOrder = (items) => {
    const safeItems = Array.isArray(items) ? items : [];
    return safeItems
      .map((item, index) => ({
        ...item,
        _originalIndex: index,
        _resolvedOrder: Number.isFinite(Number(item?.order))
          ? Math.max(1, Math.round(Number(item.order)))
          : (index + 1)
      }))
      .sort((a, b) => a._resolvedOrder - b._resolvedOrder || a._originalIndex - b._originalIndex)
      .map(({ _originalIndex, _resolvedOrder, ...item }, index) => ({
        ...item,
        order: index + 1
      }));
  };

  const moveNavItemToOrder = (items, sourceIndex, requestedOrder) => {
    const normalizedItems = normalizeNavItemsOrder(items);
    if (sourceIndex < 0 || sourceIndex >= normalizedItems.length) return normalizedItems;

    const nextItems = [...normalizedItems];
    const [movedItem] = nextItems.splice(sourceIndex, 1);
    const targetOrder = Math.max(
      1,
      Math.min(
        nextItems.length + 1,
        Number.isFinite(Number(requestedOrder)) ? Math.round(Number(requestedOrder)) : (nextItems.length + 1)
      )
    );
    nextItems.splice(targetOrder - 1, 0, movedItem);

    return nextItems.map((item, index) => ({
      ...item,
      order: index + 1
    }));
  };

  const mergeNavItemsWithCategories = (navItems, categoryList, hiddenList) => {
    const safeCategories = categoryList || [];
    const hiddenIds = new Set((hiddenList || []).map(normalizeId));
    const normalizedItems = (navItems || []).map((item) => {
      const rawId = String(item.id || '').trim();
      const normalizedIdValue = normalizeId(rawId);
      const matchedCategory = normalizedIdValue
        ? safeCategories.find((cat) => {
            const catId = normalizeId(cat.id);
            const catSlug = normalizeId(cat.slug);
            return catId === normalizedIdValue || catSlug === normalizedIdValue;
          })
        : null;
      const normalizedId = matchedCategory ? matchedCategory.slug : rawId;
      const labelValue = item.label && item.label.trim()
        ? item.label.trim()
        : (matchedCategory ? matchedCategory.name.toUpperCase() : item.label);

      return { ...item, id: normalizedId, label: labelValue, enabled: item.enabled !== false };
    }).filter((item) => !hiddenIds.has(normalizeId(item.id)));

    const existingIds = new Set(normalizedItems.map((item) => normalizeId(item.id)));
    const missingItems = safeCategories
      .filter((cat) => {
        const catSlug = normalizeId(cat.slug);
        const catId = normalizeId(cat.id);
        return !existingIds.has(catSlug) && !existingIds.has(catId) && !hiddenIds.has(catSlug) && !hiddenIds.has(catId);
      })
      .map((cat) => ({
        icon: '',
        label: cat.name.toUpperCase(),
        id: cat.slug,
        enabled: true
      }));

    return normalizeNavItemsOrder([...normalizedItems, ...missingItems]);
  };

  useEffect(() => {
    // Fetch Backend Settings (Email & Payment)
    const fetchBackendSettings = async () => {
      try {
        const response = await axios.get('/api/settings');
        if (response.data) {
          setGoogleOauthSettings({
            googleOauthEnabled: response.data.googleOauthEnabled !== false,
            googleClientId: response.data.googleClientId || '',
            googleSupportEmail: response.data.googleSupportEmail || ''
          });
          setMaintenanceSettings({
            maintenanceEnabled: response.data.maintenanceEnabled === true,
            maintenanceScheduleEnabled: response.data.maintenanceScheduleEnabled === true,
            maintenanceWindowStart: response.data.maintenanceWindowStart
              ? new Date(response.data.maintenanceWindowStart).toISOString().slice(0, 16)
              : '',
            maintenanceWindowEnd: response.data.maintenanceWindowEnd
              ? new Date(response.data.maintenanceWindowEnd).toISOString().slice(0, 16)
              : '',
            maintenanceIpWhitelist: response.data.maintenanceIpWhitelist || '',
            maintenanceTitle: response.data.maintenanceTitle || 'Estamos em manutenção',
            maintenanceMessage: response.data.maintenanceMessage || 'Estamos realizando melhorias para oferecer uma experiência melhor. Tente novamente em alguns instantes.',
            maintenanceEstimatedEnd: response.data.maintenanceEstimatedEnd
              ? new Date(response.data.maintenanceEstimatedEnd).toISOString().slice(0, 16)
              : '',
            maintenanceShowContact: response.data.maintenanceShowContact !== false,
            maintenanceContactEmail: response.data.maintenanceContactEmail || '',
            maintenanceContactPhone: response.data.maintenanceContactPhone || '',
            maintenanceCtaLabel: response.data.maintenanceCtaLabel || '',
            maintenanceCtaUrl: response.data.maintenanceCtaUrl || ''
          });
          if (response.data.smtp_host) {
            setEmailSettings({
                ...response.data,
                smtp_pass: '', // Don't show password
                newsletter_smtp_pass: '', // Don't show password
                orders_smtp_pass: '' // Don't show password
            });
          }
          if (response.data.mp_public_key || response.data.mp_access_token) {
            setPaymentSettings({
              mp_public_key: response.data.mp_public_key || '',
              mp_access_token: response.data.mp_access_token || '' // We might want to mask this too if needed, but for now show it or handle like pass
            });
          }
        }
      } catch (error) {
        console.error("Erro ao buscar configurações do backend:", error);
      }
    };
    fetchBackendSettings();

    if (settings) {
      const topBarConfig = normalizeTopBarConfig(settings.topBarItems);
      setFormData({
        ...settings,
        siteName: settings.siteName || 'Artesão Conectado',
        contactEmail: settings.contactEmail || 'contato@Artesão Conectado.com.br',
        browserTabText: settings.browserTabText || '',
        headerLogo: settings.headerLogo || '',
        headerBackground: settings.headerBackground || getDefaultHeaderBackground(),
        headerFrieze: settings.headerFrieze || getDefaultHeaderFrieze(),
        mainBackground: settings.mainBackground || getDefaultMainBackground(),
        loginBackground: normalizeBackgroundConfig(settings.mainBackground?.loginBackground || settings.mainBackground, getDefaultLoginBackground()),
        navBackground: normalizeNavBackground(settings.navBackground),
        footerLogo: settings.footerLogo || '',
        footerBackground: settings.footerBackground || getDefaultFooterBackground(),
        footerTextColor: settings.footerTextColor || '#ffffff',
        instagramIcon: settings.instagramIcon || '',
        tiktokIcon: settings.tiktokIcon || '',
        youtubeIcon: settings.youtubeIcon || '',
        shopeeIcon: settings.shopeeIcon || '',
        mercadolivreIcon: settings.mercadolivreIcon || '',
        amazonIcon: settings.amazonIcon || '',
        instagramUrl: settings.instagramUrl || '',
        tiktokUrl: settings.tiktokUrl || '',
        youtubeUrl: settings.youtubeUrl || '',
        shopeeUrl: settings.shopeeUrl || '',
        mercadolivreUrl: settings.mercadolivreUrl || '',
        amazonUrl: settings.amazonUrl || '',
        instagramIconEnabled: toBooleanSetting(settings.instagramIconEnabled, true),
        tiktokIconEnabled: toBooleanSetting(settings.tiktokIconEnabled, true),
        youtubeIconEnabled: toBooleanSetting(settings.youtubeIconEnabled, true),
        shopeeIconEnabled: toBooleanSetting(settings.shopeeIconEnabled, true),
        mercadolivreIconEnabled: toBooleanSetting(settings.mercadolivreIconEnabled, true),
        amazonIconEnabled: toBooleanSetting(settings.amazonIconEnabled, true),
        topBarItems: topBarConfig.items,
        topBarEnabled: topBarConfig.enabled,
        topBarBackground: topBarConfig.background || getDefaultTopBarBackground(),
        topBarTextColor: topBarConfig.textColor || getDefaultTopBarTextColor(),
        topBarSpeed: Number.isFinite(Number(topBarConfig.speed)) ? Number(topBarConfig.speed) : getDefaultTopBarSpeed(),
        topBarHeight: Number.isFinite(Number(topBarConfig.heightPx)) ? Number(topBarConfig.heightPx) : getDefaultTopBarHeight(),
        topBarItemSize: Number.isFinite(Number(topBarConfig.itemSizePx)) ? Number(topBarConfig.itemSizePx) : getDefaultTopBarItemSize(),
        topBarTextStyle: { ...getDefaultTopBarTextStyle(), ...(topBarConfig.textStyle || {}) },
        topBarLinkType: topBarConfig.linkType || 'none',
        topBarLinkValue: String(topBarConfig.linkValue || ''),
        navItems: mergeNavItemsWithCategories(settings.navItems || [], categories, settings.navHiddenIds || []),
        navHiddenIds: settings.navHiddenIds || [],
        customerDashboardSettings: {
          ...getDefaultCustomerDashboardSettings(),
          ...(settings.customerDashboardSettings || {})
        },
        homeButtonsEffects: settings.homeButtonsEffects || getDefaultHomeButtonsEffects(),
        productCardStyle: normalizeProductCardStyle(settings.productCardStyle),
        homeLooseCardsEnabled: toBooleanSetting(settings.homeLooseCardsEnabled, true),
        productAddButtonMode: settings.productAddButtonMode === 'icon_only' ? 'icon_only' : 'text_icon',
        searchBarStyle: { ...getDefaultSearchBarStyle(), ...(settings.searchBarStyle || {}) },
        headerStarsEffect: settings.headerStarsEffect || getDefaultHeaderStarsEffect(),
        virtualTryOnSettings: { ...getDefaultVirtualTryOnSettings(), ...(settings.virtualTryOnSettings || {}) },
        titlesStyle: { ...getDefaultTitlesStyle(), ...(settings.titlesStyle || {}) },
        themeColors: normalizeThemeColors(settings.themeColors)
      });
    }
  }, [settings, categories]);

  // --- Handlers for Nav Items ---
  const handleNavAddItem = () => {
    setFormData({
      ...formData,
      navItems: normalizeNavItemsOrder([
        ...formData.navItems,
        { icon: '', label: '', id: `nav-${Date.now()}`, order: formData.navItems.length + 1, enabled: true }
      ])
    });
  };

  const handleNavRemoveItem = async (index) => {
    const target = formData.navItems[index];
    const targetId = normalizeId(target?.id);
    const matchedCategory = targetId
      ? (categories || []).find((cat) => {
          const catId = normalizeId(cat.id);
          const catSlug = normalizeId(cat.slug);
          return catId === targetId || catSlug === targetId;
        })
      : null;
    
    // Check for associated products before removing
    if (target.id) {
      try {
        const { data } = await axios.get(`${apiBase}/api/products/categories/check-usage/${encodeURIComponent(target.id)}`);
        if (data.inUse) {
          // Trigger the nice blocked modal instead of alert
          setBlockedDeletion({
            count: data.count,
            name: target.label || 'Item do Menu'
          });
          setConfirmDelete(null); 
          return;
        }
      } catch (error) {
        console.error("Erro ao verificar categoria:", error);
        if (!confirm("Não foi possível verificar se há produtos nesta categoria. Deseja forçar a exclusão do menu?")) {
          setConfirmDelete(null);
          return;
        }
      }
    }

    const previousPath = getVisualPath(target?.icon);
    const newItems = normalizeNavItemsOrder(formData.navItems.filter((_, i) => i !== index));
    const hiddenIds = new Set((formData.navHiddenIds || []).map(normalizeId));
    if (matchedCategory?.slug) {
      hiddenIds.add(normalizeId(matchedCategory.slug));
    }
    setFormData({ ...formData, navItems: newItems, navHiddenIds: Array.from(hiddenIds) });
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover ícone:', error);
      }
    }
  };

  const handleNavItemChange = (index, field, value) => {
    if (field === 'order') {
      setFormData({ ...formData, navItems: moveNavItemToOrder(formData.navItems, index, value) });
      return;
    }

    const newItems = [...formData.navItems];
    newItems[index] = { ...newItems[index], [field]: value };
    if (field === 'id') {
      const targetId = normalizeId(value);
      const nextHidden = (formData.navHiddenIds || []).filter((id) => normalizeId(id) !== targetId);
      setFormData({ ...formData, navItems: newItems, navHiddenIds: nextHidden });
      return;
    }
    setFormData({ ...formData, navItems: newItems });
  };

  const saveNavSettings = async () => {
    const normalizedNavItems = normalizeNavItemsOrder(formData.navItems);
    const nextSettings = {
      ...settings,
      navItems: normalizedNavItems,
      navHiddenIds: formData.navHiddenIds || [],
      navBackground: formData.navBackground || getDefaultNavBackground(),
      headerFrieze: formData.headerFrieze || getDefaultHeaderFrieze(),
      homeButtonsEffects: mergeHomeButtonsEffectsSection(
        settings?.homeButtonsEffects,
        formData.homeButtonsEffects,
        HOME_BUTTONS_EFFECTS_NAV_KEYS
      )
    };
    await updateSettings(nextSettings);
    setFormData((prev) => ({ ...prev, navItems: normalizedNavItems }));
    const previousPath = getVisualPath(getNavBackgroundImage(settings?.navBackground));
    const nextPath = getVisualPath(getNavBackgroundImage(nextSettings.navBackground));
    if (previousPath && previousPath !== nextPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover imagem:', error);
      }
    }
  };

  const updateFooterBackground = (value) => {
    setFormData((prev) => {
      const currentBg = prev.footerBackground;
      const normalizedBg = (typeof currentBg === 'string')
        ? { ...getDefaultFooterBackground(), image: currentBg, type: currentBg ? 'image' : 'gradient' }
        : { ...getDefaultFooterBackground(), ...(currentBg || {}) };

      return {
        ...prev,
        footerBackground: {
          ...normalizedBg,
          ...value
        }
      };
    });
  };

  const handleFooterBackgroundUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      alert('Arquivo muito grande. Limite 20MB.');
      event.target.value = '';
      return;
    }
    const bg = formData.footerBackground;
    const normalizedBg = (typeof bg === 'string')
      ? { ...getDefaultFooterBackground(), image: bg }
      : { ...getDefaultFooterBackground(), ...(bg || {}) };
      
    const previousPath = getVisualPath(normalizedBg.image);
    updateVisualUploading('footerBackground', true);
    try {
      const imageUrl = await uploadVisualFile('footerBackground', file);
      updateFooterBackground({ image: imageUrl, type: 'image' });
      if (previousPath && previousPath !== imageUrl) {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Erro ao enviar imagem.');
    } finally {
      updateVisualUploading('footerBackground', false);
      event.target.value = '';
    }
  };

  const handleFooterBackgroundRemove = async () => {
    const bg = formData.footerBackground;
    const normalizedBg = (typeof bg === 'string')
      ? { ...getDefaultFooterBackground(), image: bg }
      : { ...getDefaultFooterBackground(), ...(bg || {}) };

    const previousPath = getVisualPath(normalizedBg.image);
    updateFooterBackground({ image: '' });
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover imagem:', error);
      }
    }
  };

  const updateMainBackground = (value) => {
    setFormData((prev) => {
      const currentBg = prev.mainBackground;
      const normalizedBg = normalizeBackgroundConfig(currentBg, getDefaultMainBackground());

      return {
        ...prev,
        mainBackground: {
          ...normalizedBg,
          ...value
        }
      };
    });
  };
  const updateLoginBackground = (value) => {
    setFormData((prev) => {
      const normalizedBg = normalizeBackgroundConfig(prev.loginBackground, getDefaultLoginBackground());
      return {
        ...prev,
        loginBackground: {
          ...normalizedBg,
          ...value
        }
      };
    });
  };

  const updateTitlesStyle = (value) => {
    setFormData((prev) => ({
      ...prev,
      titlesStyle: {
        ...prev.titlesStyle,
        ...value
      }
    }));
  };

  const updateThemeColors = (section, key, value) => {
    setFormData((prev) => {
      const currentTheme = normalizeThemeColors(prev.themeColors);
      
      if (section === 'icons' || section === 'links' || section === 'sidebarHoverText' || section === 'sidebarInactiveBackground') {
        return {
          ...prev,
          themeColors: {
            ...currentTheme,
            [section]: value
          }
        };
      }

      return {
        ...prev,
        themeColors: {
          ...currentTheme,
          [section]: {
            ...currentTheme[section],
            [key]: value
          }
        }
      };
    });
  };

  const handleMainBackgroundUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      alert('Arquivo muito grande. Limite 20MB.');
      event.target.value = '';
      return;
    }
    const bg = formData.mainBackground;
    const normalizedBg = (typeof bg === 'string')
      ? { ...getDefaultMainBackground(), image: bg }
      : { ...getDefaultMainBackground(), ...(bg || {}) };
      
    const previousPath = getVisualPath(normalizedBg.image);
    updateVisualUploading('mainBackground', true);
    try {
      const imageUrl = await uploadVisualFile('mainBackground', file);
      updateMainBackground({ image: imageUrl, type: 'image' });
      if (previousPath && previousPath !== imageUrl) {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Erro ao enviar imagem.');
    } finally {
      updateVisualUploading('mainBackground', false);
      event.target.value = '';
    }
  };

  const handleMainBackgroundRemove = async () => {
    const bg = formData.mainBackground;
    const normalizedBg = (typeof bg === 'string')
      ? { ...getDefaultMainBackground(), image: bg }
      : { ...getDefaultMainBackground(), ...(bg || {}) };

    const previousPath = getVisualPath(normalizedBg.image);
    updateMainBackground({ image: '' });
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover imagem:', error);
      }
    }
  };
  const handleLoginBackgroundUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      alert('Arquivo muito grande. Limite 20MB.');
      event.target.value = '';
      return;
    }
    const normalizedBg = normalizeBackgroundConfig(formData.loginBackground, getDefaultLoginBackground());
    const previousPath = getVisualPath(normalizedBg.image);
    updateVisualUploading('loginBackground', true);
    try {
      const imageUrl = await uploadVisualFile('loginBackground', file);
      updateLoginBackground({ image: imageUrl, type: 'image' });
      if (previousPath && previousPath !== imageUrl) {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Erro ao enviar imagem.');
    } finally {
      updateVisualUploading('loginBackground', false);
      event.target.value = '';
    }
  };
  const handleLoginBackgroundRemove = async () => {
    const normalizedBg = normalizeBackgroundConfig(formData.loginBackground, getDefaultLoginBackground());
    const previousPath = getVisualPath(normalizedBg.image);
    updateLoginBackground({ image: '' });
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover imagem:', error);
      }
    }
  };
  const handleNavIconUpload = async (index, event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      alert('Arquivo muito grande. Limite 20MB.');
      event.target.value = '';
      return;
    }
    const previousPath = getVisualPath(formData.navItems[index]?.icon);
    updateNavIconUploading(index, true);
    try {
      const imageUrl = await uploadVisualFile('nav-icon', file);
      const newItems = [...formData.navItems];
      newItems[index] = { ...newItems[index], icon: imageUrl };
      setFormData({ ...formData, navItems: newItems });
      if (previousPath && previousPath !== imageUrl) {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Erro ao enviar imagem.');
    } finally {
      updateNavIconUploading(index, false);
      event.target.value = '';
    }
  };
  const handleNavIconRemove = async (index) => {
    const previousPath = getVisualPath(formData.navItems[index]?.icon);
    const newItems = [...formData.navItems];
    newItems[index] = { ...newItems[index], icon: '' };
    setFormData({ ...formData, navItems: newItems });
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover ícone:', error);
      }
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    try {
      if (confirmDelete.type === 'visual') {
        await handleVisualRemove(confirmDelete.field);
      }
      if (confirmDelete.type === 'navIcon') {
        await handleNavIconRemove(confirmDelete.index);
      }
      if (confirmDelete.type === 'topBarIcon') {
        await handleTopBarIconRemove(confirmDelete.index);
      }
      if (confirmDelete.type === 'navItem') {
        await handleNavRemoveItem(confirmDelete.index);
      }
      if (confirmDelete.type === 'topBarItem') {
        await handleRemoveItem(confirmDelete.index);
      }
    } finally {
      setConfirmDelete(null);
    }
  };

  // --- Handlers for Top Bar Items ---
  const handleAddItem = () => {
    setFormData({
      ...formData,
      topBarItems: [...formData.topBarItems, { icon: 'Star', text: '', iconType: 'lucide', iconColor: '#facc15', iconUrl: '', linkType: 'none', linkValue: '' }]
    });
  };

  const handleRemoveItem = async (index) => {
    const previousPath = getVisualPath(formData.topBarItems[index]?.iconUrl);
    const newItems = formData.topBarItems.filter((_, i) => i !== index);
    setFormData({ ...formData, topBarItems: newItems });
    clearTopBarItemSelectionState();
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover ícone:', error);
      }
    }
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...formData.topBarItems];
    newItems[index] = { ...newItems[index], [field]: value };
    setFormData({ ...formData, topBarItems: newItems });
  };
  const handleTopBarItemLinkTypeChange = (index, nextLinkType) => {
    resetTopBarItemSelectionState(index);
    const newItems = [...formData.topBarItems];
    newItems[index] = {
      ...newItems[index],
      linkType: nextLinkType,
      linkValue: nextLinkType === newItems[index]?.linkType ? String(newItems[index]?.linkValue || '') : ''
    };
    setFormData({ ...formData, topBarItems: newItems });
  };
  const handleTopBarIconUpload = async (index, event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      alert('Arquivo muito grande. Limite 20MB.');
      event.target.value = '';
      return;
    }
    const previousPath = getVisualPath(formData.topBarItems[index]?.iconUrl);
    updateTopBarIconUploading(index, true);
    try {
      const imageUrl = await uploadVisualFile('topbar-icon', file);
      const newItems = [...formData.topBarItems];
      newItems[index] = { ...newItems[index], iconUrl: imageUrl, iconType: 'custom' };
      setFormData({ ...formData, topBarItems: newItems });
      if (previousPath && previousPath !== imageUrl) {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Erro ao enviar imagem.');
    } finally {
      updateTopBarIconUploading(index, false);
      event.target.value = '';
    }
  };
  const handleTopBarIconRemove = async (index) => {
    const previousPath = getVisualPath(formData.topBarItems[index]?.iconUrl);
    const newItems = [...formData.topBarItems];
    newItems[index] = { ...newItems[index], iconUrl: '', iconType: 'lucide' };
    setFormData({ ...formData, topBarItems: newItems });
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover ícone:', error);
      }
    }
  };
  const updateTopBarBackground = (value) => {
    setFormData((prev) => ({
      ...prev,
      topBarBackground: {
        ...getDefaultTopBarBackground(),
        ...(prev.topBarBackground || {}),
        ...value
      }
    }));
  };
  const handleTopBarBackgroundUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      alert('Arquivo muito grande. Limite 20MB.');
      event.target.value = '';
      return;
    }
    const previousPath = getVisualPath(formData.topBarBackground?.image);
    setTopBarBackgroundUploading(true);
    try {
      const imageUrl = await uploadVisualFile('topbar-background', file);
      updateTopBarBackground({ image: imageUrl });
      if (previousPath && previousPath !== imageUrl) {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Erro ao enviar imagem.');
    } finally {
      setTopBarBackgroundUploading(false);
      event.target.value = '';
    }
  };
  const handleTopBarBackgroundRemove = async () => {
    const previousPath = getVisualPath(formData.topBarBackground?.image);
    updateTopBarBackground({ image: '' });
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover imagem:', error);
      }
    }
  };
  const handleTopBarBackgroundMobileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      alert('Arquivo muito grande. Limite 20MB.');
      event.target.value = '';
      return;
    }
    const previousPath = getVisualPath(formData.topBarBackground?.mobileImage);
    setTopBarBackgroundMobileUploading(true);
    try {
      const imageUrl = await uploadVisualFile('topbar-background-mobile', file);
      updateTopBarBackground({ mobileImage: imageUrl });
      if (previousPath && previousPath !== imageUrl) {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Erro ao enviar imagem mobile.');
    } finally {
      setTopBarBackgroundMobileUploading(false);
      event.target.value = '';
    }
  };
  const handleTopBarBackgroundMobileRemove = async () => {
    const previousPath = getVisualPath(formData.topBarBackground?.mobileImage);
    updateTopBarBackground({ mobileImage: '' });
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover imagem mobile:', error);
      }
    }
  };
  const getTopBarSlides = () => {
    const slides = formData.topBarBackground?.slides;
    return Array.isArray(slides) ? slides : [];
  };
  const handleAddTopBarSlide = () => {
    const nextSlides = [...getTopBarSlides(), { image: '', link: '' }];
    updateTopBarBackground({ slides: nextSlides });
  };
  const handleTopBarSlideChange = (index, field, value) => {
    const nextSlides = [...getTopBarSlides()];
    nextSlides[index] = { ...nextSlides[index], [field]: value };
    updateTopBarBackground({ slides: nextSlides });
  };
  const handleTopBarSlideUpload = async (index, event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      alert('Arquivo muito grande. Limite 20MB.');
      event.target.value = '';
      return;
    }
    const slides = getTopBarSlides();
    const previousPath = getVisualPath(slides[index]?.image);
    updateTopBarSlideUploading(index, true);
    try {
      const imageUrl = await uploadVisualFile('topbar-slide', file);
      const nextSlides = [...slides];
      nextSlides[index] = { ...nextSlides[index], image: imageUrl };
      updateTopBarBackground({ slides: nextSlides });
      if (previousPath && previousPath !== imageUrl) {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Erro ao enviar imagem.');
    } finally {
      updateTopBarSlideUploading(index, false);
      event.target.value = '';
    }
  };
  const handleRemoveTopBarSlide = async (index) => {
    const slides = getTopBarSlides();
    const previousPath = getVisualPath(slides[index]?.image);
    const nextSlides = slides.filter((_, idx) => idx !== index);
    updateTopBarBackground({ slides: nextSlides });
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover imagem do slide:', error);
      }
    }
  };
  const updateNavBackground = (value) => {
    setFormData((prev) => {
      const currentBg = prev.navBackground;
      const normalizedBg = (typeof currentBg === 'string')
        ? { ...getDefaultNavBackground(), image: currentBg, type: currentBg ? 'image' : 'gradient' }
        : { ...getDefaultNavBackground(), ...(currentBg || {}) };

      return {
        ...prev,
        navBackground: {
          ...normalizedBg,
          ...value
        }
      };
    });
  };
  const handleNavBackgroundUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      alert('Arquivo muito grande. Limite 20MB.');
      event.target.value = '';
      return;
    }
    const previousPath = getVisualPath(formData.navBackground?.image);
    setNavBackgroundUploading(true);
    try {
      const imageUrl = await uploadVisualFile('navBackground', file);
      updateNavBackground({ image: imageUrl, type: 'image' });
      if (previousPath && previousPath !== imageUrl) {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Erro ao enviar imagem.');
    } finally {
      setNavBackgroundUploading(false);
      event.target.value = '';
    }
  };
  const handleNavBackgroundRemove = async () => {
    const previousPath = getVisualPath(formData.navBackground?.image);
    updateNavBackground({ image: '' });
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover imagem:', error);
      }
    }
  };

  const updateHeaderBackground = (value) => {
    setFormData((prev) => {
      const currentBg = prev.headerBackground;
      const normalizedBg = (typeof currentBg === 'string')
        ? { ...getDefaultHeaderBackground(), image: currentBg, type: currentBg ? 'image' : 'gradient' }
        : { ...getDefaultHeaderBackground(), ...(currentBg || {}) };

      return {
        ...prev,
        headerBackground: {
          ...normalizedBg,
          ...value
        }
      };
    });
  };
  const updateHomeButtonsEffects = (value) => {
    setFormData((prev) => ({
      ...prev,
      homeButtonsEffects: {
        ...getDefaultHomeButtonsEffects(),
        ...(prev.homeButtonsEffects || {}),
        ...value
      }
    }));
  };
  const updateCustomerDashboardSettings = (value) => {
    setFormData((prev) => ({
      ...prev,
      customerDashboardSettings: {
        ...getDefaultCustomerDashboardSettings(),
        ...(prev.customerDashboardSettings || {}),
        ...value
      }
    }));
  };
  const toggleCustomerDashboardMenuItem = (itemId, checked) => {
    setFormData((prev) => {
      const currentIds = new Set(
        (prev.customerDashboardSettings?.visibleMenuItems || getDefaultCustomerDashboardSettings().visibleMenuItems)
      );
      if (checked) {
        currentIds.add(itemId);
      } else {
        currentIds.delete(itemId);
      }

      return {
        ...prev,
        customerDashboardSettings: {
          ...getDefaultCustomerDashboardSettings(),
          ...(prev.customerDashboardSettings || {}),
          visibleMenuItems: CUSTOMER_DASHBOARD_MENU_OPTIONS
            .map((item) => item.id)
            .filter((id) => currentIds.has(id))
        }
      };
    });
  };
  const updateProductCardStyle = (value) => {
    setFormData((prev) => ({
      ...prev,
      productCardStyle: {
        ...getDefaultProductCardStyle(),
        ...(prev.productCardStyle || {}),
        ...value
      }
    }));
  };
  const updateProductCardTextStyle = (key, value) => {
    setFormData((prev) => {
      const current = normalizeProductCardStyle(prev.productCardStyle);
      return {
        ...prev,
        productCardStyle: {
          ...current,
          [key]: {
            ...current[key],
            ...value
          }
        }
      };
    });
  };
  const handleAddButtonIconUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      alert('Arquivo muito grande. Limite 20MB.');
      event.target.value = '';
      return;
    }
    const previousPath = getVisualPath(formData.homeButtonsEffects?.addIconUrl);
    updateVisualUploading('addButtonIcon', true);
    try {
      const imageUrl = await uploadVisualFile('add-button-icon', file);
      updateHomeButtonsEffects({ addIcon: 'custom', addIconUrl: imageUrl });
      if (previousPath && previousPath !== imageUrl) {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Erro ao enviar imagem.');
    } finally {
      updateVisualUploading('addButtonIcon', false);
      event.target.value = '';
    }
  };
  const handleAddButtonIconRemove = async () => {
    const previousPath = getVisualPath(formData.homeButtonsEffects?.addIconUrl);
    updateHomeButtonsEffects({ addIconUrl: '', addIcon: 'shopping_cart' });
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover ícone do botão:', error);
      }
    }
  };
  const handleCartButtonIconUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      alert('Arquivo muito grande. Limite 20MB.');
      event.target.value = '';
      return;
    }
    const previousPath = getVisualPath(formData.homeButtonsEffects?.cartIconUrl);
    updateVisualUploading('cartButtonIcon', true);
    try {
      const imageUrl = await uploadVisualFile('cart-button-icon', file);
      updateHomeButtonsEffects({ cartIcon: 'custom', cartIconUrl: imageUrl });
      if (previousPath && previousPath !== imageUrl) {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Erro ao enviar imagem.');
    } finally {
      updateVisualUploading('cartButtonIcon', false);
      event.target.value = '';
    }
  };
  const handleCartButtonIconRemove = async () => {
    const previousPath = getVisualPath(formData.homeButtonsEffects?.cartIconUrl);
    updateHomeButtonsEffects({ cartIconUrl: '', cartIcon: 'shopping_cart' });
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover ícone do carrinho:', error);
      }
    }
  };
  const handleCartEmptyIconUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      alert('Arquivo muito grande. Limite 20MB.');
      event.target.value = '';
      return;
    }
    const previousPath = getVisualPath(formData.homeButtonsEffects?.cartEmptyIconUrl);
    updateVisualUploading('cartEmptyIcon', true);
    try {
      const imageUrl = await uploadVisualFile('cart-empty-icon', file);
      updateHomeButtonsEffects({ cartEmptyIconUrl: imageUrl });
      if (previousPath && previousPath !== imageUrl) {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Erro ao enviar imagem.');
    } finally {
      updateVisualUploading('cartEmptyIcon', false);
      event.target.value = '';
    }
  };
  const handleCartEmptyIconRemove = async () => {
    const previousPath = getVisualPath(formData.homeButtonsEffects?.cartEmptyIconUrl);
    updateHomeButtonsEffects({ cartEmptyIconUrl: '' });
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover ícone da sacola vazia:', error);
      }
    }
  };
  const updateSearchBarStyle = (value) => {
    setFormData((prev) => ({
      ...prev,
      searchBarStyle: {
        ...getDefaultSearchBarStyle(),
        ...(prev.searchBarStyle || {}),
        ...value
      }
    }));
  };

  const updateHeaderStarsEffect = (changes) => {
    setFormData(prev => ({
      ...prev,
      headerStarsEffect: {
        ...getDefaultHeaderStarsEffect(),
        ...(prev.headerStarsEffect || {}),
        ...changes
      }
    }));
  };

  const handleHeaderBackgroundUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      alert('Arquivo muito grande. Limite 20MB.');
      event.target.value = '';
      return;
    }
    const bg = formData.headerBackground;
    const normalizedBg = (typeof bg === 'string')
      ? { ...getDefaultHeaderBackground(), image: bg }
      : { ...getDefaultHeaderBackground(), ...(bg || {}) };
      
    const previousPath = getVisualPath(normalizedBg.image);
    updateVisualUploading('headerBackground', true);
    try {
      const imageUrl = await uploadVisualFile('headerBackground', file);
      updateHeaderBackground({ image: imageUrl, type: 'image' });
      if (previousPath && previousPath !== imageUrl) {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Erro ao enviar imagem.');
    } finally {
      updateVisualUploading('headerBackground', false);
      event.target.value = '';
    }
  };

  const handleHeaderBackgroundRemove = async () => {
    const bg = formData.headerBackground;
    const normalizedBg = (typeof bg === 'string')
      ? { ...getDefaultHeaderBackground(), image: bg }
      : { ...getDefaultHeaderBackground(), ...(bg || {}) };

    const previousPath = getVisualPath(normalizedBg.image);
    updateHeaderBackground({ image: '' });
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover imagem:', error);
      }
    }
  };


  const saveTopBarSettings = () => {
    updateSettings({ 
      ...settings, 
      topBarItems: { 
        enabled: formData.topBarEnabled !== false, 
        items: formData.topBarItems.map((item) => ({
          ...item,
          linkType: item?.linkType || 'none',
          linkValue: String(item?.linkValue || '')
        })),
        background: formData.topBarBackground || getDefaultTopBarBackground(),
        textColor: formData.topBarTextColor || formData.topBarTextStyle?.color || getDefaultTopBarTextColor(),
        textStyle: { ...getDefaultTopBarTextStyle(), ...(formData.topBarTextStyle || {}) },
        speed: Number.isFinite(Number(formData.topBarSpeed)) ? Number(formData.topBarSpeed) : getDefaultTopBarSpeed(),
        heightPx: Number.isFinite(Number(formData.topBarHeight)) ? Number(formData.topBarHeight) : getDefaultTopBarHeight(),
        itemSizePx: Number.isFinite(Number(formData.topBarItemSize)) ? Number(formData.topBarItemSize) : getDefaultTopBarItemSize(),
        linkType: formData.topBarLinkType || 'none',
        linkValue: String(formData.topBarLinkValue || '')
      } 
    });
  };

  // --- Handlers for Visual Settings ---
  const uploadVisualFile = async (field, file) => {
    const payload = new FormData();
    payload.append('image', file);
    payload.append('type', field);
    const response = await axios.post('/api/upload/visual', payload, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    if (!response.data?.success) {
      throw new Error('Falha no upload');
    }
    return response.data.imageUrl;
  };
  const handleVisualUpload = async (field, event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      alert('Arquivo muito grande. Limite 20MB.');
      event.target.value = '';
      return;
    }
    const previousPath = getVisualPath(formData[field]);
    updateVisualUploading(field, true);
    try {
      const imageUrl = await uploadVisualFile(field, file);
      setFormData((prev) => ({ ...prev, [field]: imageUrl }));
      if (previousPath && previousPath !== imageUrl) {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Erro ao enviar imagem.');
    } finally {
      updateVisualUploading(field, false);
      event.target.value = '';
    }
  };
  const handleVisualRemove = async (field) => {
    const previousPath = getVisualPath(formData[field]);
    setFormData((prev) => ({ ...prev, [field]: '' }));
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover imagem:', error);
      }
    }
  };
  const handleVirtualTryOnConsentImageUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      alert('Arquivo muito grande. Limite 20MB.');
      event.target.value = '';
      return;
    }
    const previousPath = getVisualPath(formData.virtualTryOnSettings?.consentReferenceImage);
    updateVisualUploading('virtualTryOnConsentReferenceImage', true);
    try {
      const imageUrl = await uploadVisualFile('virtualTryOnConsentReferenceImage', file);
      setFormData((prev) => ({
        ...prev,
        virtualTryOnSettings: {
          ...getDefaultVirtualTryOnSettings(),
          ...(prev.virtualTryOnSettings || {}),
          consentReferenceImage: imageUrl
        }
      }));
      if (previousPath && previousPath !== imageUrl) {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Erro ao enviar imagem.');
    } finally {
      updateVisualUploading('virtualTryOnConsentReferenceImage', false);
      event.target.value = '';
    }
  };
  const handleVirtualTryOnConsentImageRemove = async () => {
    const previousPath = getVisualPath(formData.virtualTryOnSettings?.consentReferenceImage);
    setFormData((prev) => ({
      ...prev,
      virtualTryOnSettings: {
        ...getDefaultVirtualTryOnSettings(),
        ...(prev.virtualTryOnSettings || {}),
        consentReferenceImage: ''
      }
    }));
    if (previousPath) {
      try {
        await axios.delete('/api/upload/visual', { data: { path: previousPath } });
      } catch (error) {
        console.error('Erro ao remover imagem:', error);
      }
    }
  };
  const cleanupVisualFiles = async (nextSettings) => {
    const fields = ['headerLogo', 'headerBackground', 'navBackground', 'footerLogo'];
    const deletions = fields.map((field) => {
      const previous = getVisualPath(getNavBackgroundImage(settings?.[field]));
      const next = getVisualPath(getNavBackgroundImage(nextSettings[field]));
      if (previous && previous !== next) {
        return axios.delete('/api/upload/visual', { data: { path: previous } });
      }
      return null;
    }).filter(Boolean);
    if (deletions.length) {
      await Promise.allSettled(deletions);
    }
  };
  const saveVisualSettings = async () => {
    const mainBackgroundPayload = {
      ...normalizeBackgroundConfig(formData.mainBackground, getDefaultMainBackground()),
      loginBackground: normalizeBackgroundConfig(formData.loginBackground, getDefaultLoginBackground())
    };
    const nextSettings = {
      ...settings,
      siteName: formData.siteName,
      contactEmail: formData.contactEmail,
      browserTabText: formData.browserTabText,
      headerLogo: formData.headerLogo,
      headerBackground: formData.headerBackground,
      headerFrieze: formData.headerFrieze,
      mainBackground: mainBackgroundPayload,
      navBackground: formData.navBackground,
      footerLogo: formData.footerLogo,
      footerBackground: formData.footerBackground,
      footerTextColor: formData.footerTextColor,
      scrollbar: formData.scrollbar,
      homeButtonsEffects: mergeHomeButtonsEffectsSection(
        settings?.homeButtonsEffects,
        formData.homeButtonsEffects,
        HOME_BUTTONS_EFFECTS_VISUAL_KEYS
      ),
      productCardStyle: normalizeProductCardStyle(formData.productCardStyle),
      homeLooseCardsEnabled: toBooleanSetting(formData.homeLooseCardsEnabled, true),
      productAddButtonMode: formData.productAddButtonMode === 'icon_only' ? 'icon_only' : 'text_icon',
      searchBarStyle: formData.searchBarStyle,
      headerStarsEffect: formData.headerStarsEffect,
      virtualTryOnSettings: formData.virtualTryOnSettings,
      titlesStyle: formData.titlesStyle,
      themeColors: formData.themeColors,
      instagramIcon: formData.instagramIcon,
      tiktokIcon: formData.tiktokIcon,
      youtubeIcon: formData.youtubeIcon,
      shopeeIcon: formData.shopeeIcon,
      mercadolivreIcon: formData.mercadolivreIcon,
      amazonIcon: formData.amazonIcon,
      instagramUrl: formData.instagramUrl,
      tiktokUrl: formData.tiktokUrl,
      youtubeUrl: formData.youtubeUrl,
      shopeeUrl: formData.shopeeUrl,
      mercadolivreUrl: formData.mercadolivreUrl,
      amazonUrl: formData.amazonUrl,
      instagramIconEnabled: toBooleanSetting(formData.instagramIconEnabled, true),
      tiktokIconEnabled: toBooleanSetting(formData.tiktokIconEnabled, true),
      youtubeIconEnabled: toBooleanSetting(formData.youtubeIconEnabled, true),
      shopeeIconEnabled: toBooleanSetting(formData.shopeeIconEnabled, true),
      mercadolivreIconEnabled: toBooleanSetting(formData.mercadolivreIconEnabled, true),
      amazonIconEnabled: toBooleanSetting(formData.amazonIconEnabled, true)
    };
    await updateSettings(nextSettings);
    // await cleanupVisualFiles(nextSettings); // Desabilitado para evitar remoção acidental de arquivos que ainda podem estar em uso ou referenciados de outra forma
    setFormData((prev) => ({
      ...prev,
        siteName: nextSettings.siteName || 'Artesão Conectado',
        contactEmail: nextSettings.contactEmail || 'contato@Artesão Conectado.com.br',
        browserTabText: nextSettings.browserTabText || '',
      headerLogo: nextSettings.headerLogo || '',
      headerBackground: nextSettings.headerBackground || getDefaultHeaderBackground(),
      headerFrieze: nextSettings.headerFrieze || getDefaultHeaderFrieze(),
      mainBackground: nextSettings.mainBackground || getDefaultMainBackground(),
      loginBackground: normalizeBackgroundConfig(nextSettings.mainBackground?.loginBackground || nextSettings.mainBackground, getDefaultLoginBackground()),
      navBackground: nextSettings.navBackground || getDefaultNavBackground(),
      footerLogo: nextSettings.footerLogo || '',
      footerBackground: nextSettings.footerBackground || getDefaultFooterBackground(),
      footerTextColor: nextSettings.footerTextColor || '#ffffff',
      homeButtonsEffects: nextSettings.homeButtonsEffects || getDefaultHomeButtonsEffects(),
      productCardStyle: normalizeProductCardStyle(nextSettings.productCardStyle),
      homeLooseCardsEnabled: toBooleanSetting(nextSettings.homeLooseCardsEnabled, true),
      productAddButtonMode: nextSettings.productAddButtonMode === 'icon_only' ? 'icon_only' : 'text_icon',
      searchBarStyle: { ...getDefaultSearchBarStyle(), ...(nextSettings.searchBarStyle || {}) },
      headerStarsEffect: nextSettings.headerStarsEffect || getDefaultHeaderStarsEffect(),
      virtualTryOnSettings: { ...getDefaultVirtualTryOnSettings(), ...(nextSettings.virtualTryOnSettings || {}) },
      instagramIcon: nextSettings.instagramIcon || '',
      tiktokIcon: nextSettings.tiktokIcon || '',
      youtubeIcon: nextSettings.youtubeIcon || '',
      shopeeIcon: nextSettings.shopeeIcon || '',
      mercadolivreIcon: nextSettings.mercadolivreIcon || '',
      amazonIcon: nextSettings.amazonIcon || '',
      instagramUrl: nextSettings.instagramUrl || '',
      tiktokUrl: nextSettings.tiktokUrl || '',
      youtubeUrl: nextSettings.youtubeUrl || '',
      shopeeUrl: nextSettings.shopeeUrl || '',
      mercadolivreUrl: nextSettings.mercadolivreUrl || '',
      amazonUrl: nextSettings.amazonUrl || ''
    }));
  };

  // --- Handlers for Email Settings ---
  const testEmailSettings = async (type = 'transactional') => {
    if (type === 'transactional') setTestingEmail(true);
    else if (type === 'newsletter') setTestingNewsletterEmail(true);
    else if (type === 'orders') setTestingOrderEmail(true);

    try {
        const payload = { ...emailSettings, type };
        const response = await axios.post('/api/settings/test-email', payload);
        alert(response.data.message || "Sucesso! E-mail de teste enviado.");
    } catch (error) {
        console.error("Erro no teste de email:", error);
        alert(error.response?.data?.message || "Erro ao testar configurações.");
    } finally {
        if (type === 'transactional') setTestingEmail(false);
        else if (type === 'newsletter') setTestingNewsletterEmail(false);
        else if (type === 'orders') setTestingOrderEmail(false);
    }
  };

  const saveEmailSettings = async (sectionName = 'e-mail') => {
    try {
        const fullPayload = {
          ...settings,
          ...formData,
          ...emailSettings,
          ...paymentSettings,
          siteName: formData.siteName || settings?.siteName || 'Artesão Conectado',
          contactEmail: formData.contactEmail || settings?.contactEmail || 'contato@Artesão Conectado.com.br'
        };
        await axios.put('/api/settings', fullPayload);
        alert(`Configurações de ${sectionName} salvas com sucesso!`);
    } catch (error) {
        console.error("Erro ao salvar configurações de email:", error);
        alert("Erro ao salvar configurações de email.");
    }
  };

  const savePaymentSettings = async () => {
    try {
      const fullPayload = {
        ...settings,
        ...formData,
        ...emailSettings,
        ...paymentSettings,
        siteName: formData.siteName || settings?.siteName || 'Artesão Conectado',
        contactEmail: formData.contactEmail || settings?.contactEmail || 'contato@Artesão Conectado.com.br'
      };
      await axios.put('/api/settings', fullPayload);
      alert('Configurações de pagamento salvas com sucesso!');
    } catch (error) {
      console.error("Erro ao salvar configurações de pagamento:", error);
      alert("Erro ao salvar configurações de pagamento.");
    }
  };

  const saveGoogleOauthSettings = async () => {
    setSavingGoogleOauth(true);
    try {
      const fullPayload = {
        ...settings,
        ...formData,
        ...emailSettings,
        ...paymentSettings,
        ...googleOauthSettings,
        siteName: formData.siteName || settings?.siteName || 'Artesão Conectado',
        contactEmail: formData.contactEmail || settings?.contactEmail || 'contato@Artesão Conectado.com.br'
      };
      await axios.put('/api/settings', fullPayload);
      alert('Configurações do Google OAuth salvas com sucesso!');
    } catch (error) {
      console.error('Erro ao salvar configurações do Google OAuth:', error);
      alert(error.response?.data?.message || 'Erro ao salvar configurações do Google OAuth.');
    } finally {
      setSavingGoogleOauth(false);
    }
  };

  const saveLegalSettings = async () => {
    try {
      setIsSaving(true);
      const fullPayload = {
        ...settings,
        ...formData,
      };
      await axios.put('/api/settings', fullPayload);
      alert('Políticas e Termos salvos com sucesso!');
    } catch (error) {
      console.error('Erro ao salvar políticas:', error);
      alert(error.response?.data?.message || 'Erro ao salvar as políticas.');
    } finally {
      setIsSaving(false);
    }
  };

  const saveMaintenanceSettings = async () => {
    try {
      const fullPayload = {
        ...settings,
        ...formData,
        ...emailSettings,
        ...paymentSettings,
        ...googleOauthSettings,
        ...maintenanceSettings,
        maintenanceWindowStart: maintenanceSettings.maintenanceWindowStart || null,
        maintenanceWindowEnd: maintenanceSettings.maintenanceWindowEnd || null,
        maintenanceIpWhitelist: maintenanceSettings.maintenanceIpWhitelist || null,
        maintenanceEstimatedEnd: maintenanceSettings.maintenanceEstimatedEnd || null,
        siteName: formData.siteName || settings?.siteName || 'Artesão Conectado',
        contactEmail: formData.contactEmail || settings?.contactEmail || 'contato@Artesão Conectado.com.br'
      };
      await axios.put('/api/settings', fullPayload);
      alert('Configurações de manutenção salvas com sucesso!');
    } catch (error) {
      console.error('Erro ao salvar manutenção:', error);
      alert(error.response?.data?.message || 'Erro ao salvar configurações de manutenção.');
    }
  };

  const saveCustomerPanelSettings = async () => {
    setSavingCustomerDashboardSettings(true);
    try {
      await updateSettings({
        customerDashboardSettings: {
          ...getDefaultCustomerDashboardSettings(),
          ...(formData.customerDashboardSettings || {})
        }
      });
    } finally {
      setSavingCustomerDashboardSettings(false);
    }
  };

  const captureMaintenanceIp = async () => {
    if (capturingMaintenanceIp) return;
    setCapturingMaintenanceIp(true);
    try {
      const response = await axios.get('/api/settings/maintenance/my-ip');
      const capturedIp = String(response?.data?.ipAddress || '').trim();
      if (!capturedIp) {
        alert('Não foi possível capturar seu IP no momento.');
        return;
      }

      const currentList = String(maintenanceSettings.maintenanceIpWhitelist || '');
      const entries = currentList
        .split(/[\n,;]+/)
        .map((value) => value.trim())
        .filter(Boolean);

      if (entries.includes(capturedIp)) {
        alert(`Seu IP (${capturedIp}) já está na whitelist.`);
        return;
      }

      const nextList = [...entries, capturedIp].join('\n');
      setMaintenanceSettings((prev) => ({ ...prev, maintenanceIpWhitelist: nextList }));
      alert(`IP ${capturedIp} adicionado à whitelist. Clique em "Salvar Manutenção" para aplicar.`);
    } catch (error) {
      console.error('Erro ao capturar IP de manutenção:', error);
      alert(error?.response?.data?.message || 'Erro ao capturar seu IP atual.');
    } finally {
      setCapturingMaintenanceIp(false);
    }
  };

  const adminAuthConfig = () => {
    const token = sessionStorage.getItem('Artesão ConectadoAdminToken');
    return token ? { headers: { Authorization: `Bearer ${token}` } } : {};
  };

  const formatOlistDateTime = (value) => {
    if (!value) return '-';
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return String(value);
    return parsed.toLocaleString('pt-BR');
  };

  const handleOlistRequestError = (error, fallbackMessage) => {
    console.error(fallbackMessage, error);
    if (error?.response?.status === 401 || error?.response?.status === 403) {
      alert('Sessão admin expirou. Faça login novamente para acessar a integração ERP.');
      return;
    }
    alert(error?.response?.data?.message || fallbackMessage);
  };

  const copyOlistValue = async (value, label) => {
    if (!value) return;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
        alert(`${label} copiado com sucesso.`);
        return;
      }
    } catch (error) {
      console.error(`Erro ao copiar ${label}:`, error);
    }
    alert(`Não foi possível copiar ${label} automaticamente.`);
  };

  const fetchOlistConfig = async () => {
    const response = await axios.get('/api/erp/config', adminAuthConfig());
    setOlistConfig(response.data || null);
    return response.data;
  };

  const fetchOlistOverview = async () => {
    const response = await axios.get('/api/erp/overview', adminAuthConfig());
    setOlistOverview(response.data || null);
    return response.data;
  };

  const fetchOlistLogs = async (limit = 50, options = {}) => {
    setLoadingOlistLogs(true);
    try {
      const response = await axios.get('/api/erp/logs', {
        ...adminAuthConfig(),
        params: { limit }
      });
      setOlistLogs(response.data?.logs || []);
      return response.data;
    } catch (error) {
      if (!options.silent) {
        handleOlistRequestError(error, 'Não foi possível carregar os logs do ERP.');
      }
      throw error;
    } finally {
      setLoadingOlistLogs(false);
    }
  };

  const refreshOlistDashboard = async () => {
    setLoadingOlistDashboard(true);
    try {
      await Promise.all([
        fetchOlistConfig(),
        fetchOlistOverview(),
        fetchOlistLogs(50, { silent: true })
      ]);
    } catch (error) {
      handleOlistRequestError(error, 'Não foi possível carregar o painel ERP.');
    } finally {
      setLoadingOlistDashboard(false);
    }
  };

  const testOlistConnection = async () => {
    setTestingOlistConnection(true);
    try {
      const response = await axios.post('/api/erp/test-connection', {}, adminAuthConfig());
      setOlistConnectionResult(response.data?.result || null);
      alert('Conexão com o ERP validada com sucesso.');
    } catch (error) {
      setOlistConnectionResult(null);
      handleOlistRequestError(error, 'Não foi possível testar a conexão com o ERP.');
    } finally {
      setTestingOlistConnection(false);
    }
  };

  const connectBlingProvider = async () => {
    setConnectingErpProvider(true);
    try {
      const response = await axios.post('/api/erp/oauth/bling/start', {
        returnOrigin: window.location.origin
      }, adminAuthConfig());

      const authorizationUrl = response.data?.authorizationUrl;
      if (!authorizationUrl) {
        throw new Error('Não foi possível montar a URL de autorização do Bling.');
      }

      window.open(authorizationUrl, 'bling-oauth', 'width=720,height=820,resizable=yes,scrollbars=yes');
    } catch (error) {
      handleOlistRequestError(error, 'Não foi possível iniciar a conexão com o Bling.');
      setConnectingErpProvider(false);
    }
  };

  const disconnectBlingProvider = async () => {
    if (!window.confirm('Desconectar o Bling deste ambiente? A conexão OAuth local será revogada e será necessário autorizar novamente.')) return;
    setDisconnectingErpProvider(true);
    try {
      await axios.delete('/api/erp/providers/bling/connection', adminAuthConfig());
      setOlistConnectionResult(null);
      await refreshOlistDashboard();
      alert('Conexão local com o Bling removida com sucesso.');
    } catch (error) {
      handleOlistRequestError(error, 'Não foi possível desconectar o Bling.');
    } finally {
      setDisconnectingErpProvider(false);
    }
  };

  const runOlistAction = async (actionKey, actionLabel, requestFactory) => {
    setOlistActionLoading(actionKey);
    try {
      const response = await requestFactory();
      await Promise.all([fetchOlistOverview(), fetchOlistLogs(50)]);
      alert(`${actionLabel} executada com sucesso.`);
      return response?.data || null;
    } catch (error) {
      handleOlistRequestError(error, `Falha ao executar ${actionLabel.toLowerCase()}.`);
      return null;
    } finally {
      setOlistActionLoading('');
    }
  };

  const runErpColorReconciliation = async (apply = false) => {
    const limit = Math.max(1, Number(olistForms.reconcileLimit || 100));
    const actionKey = apply ? 'color_reconcile_apply' : 'color_reconcile_preview';
    const actionLabel = apply ? 'Aplicar conciliação de cores' : 'Gerar prévia da conciliação de cores';
    const responseData = await runOlistAction(actionKey, actionLabel, () =>
      axios.post('/api/erp/reconcile/colors', {
        limit,
        apply
      }, adminAuthConfig())
    );

    if (responseData?.result) {
      setErpReconcileResult(responseData.result);
    }
  };

  const fetchTrustedIps = async () => {
    setLoadingTrustedIps(true);
    try {
      const response = await axios.get('/api/auth/admin/trusted-ips', adminAuthConfig());
      setTrustedIps(response.data?.trustedIps || []);
    } catch (error) {
      console.error('Erro ao buscar IPs confiáveis:', error);
      if (error.response?.status === 401 || error.response?.status === 403) {
        alert('Sessão admin expirou. Faça login novamente para gerenciar IPs confiáveis.');
        return;
      }
      alert(error.response?.data?.message || 'Não foi possível carregar os IPs confiáveis.');
    } finally {
      setLoadingTrustedIps(false);
    }
  };

  const revokeTrustedIp = async (trustedIpId) => {
    if (!window.confirm('Tem certeza que deseja remover este IP confiável? O próximo acesso nesse IP vai exigir 2FA.')) return;
    setRevokingTrustedIpId(trustedIpId);
    try {
      await axios.delete(`/api/auth/admin/trusted-ips/${trustedIpId}`, adminAuthConfig());
      await fetchTrustedIps();
    } catch (error) {
      console.error('Erro ao revogar IP confiável:', error);
      alert(error.response?.data?.message || 'Não foi possível remover o IP confiável.');
    } finally {
      setRevokingTrustedIpId(null);
    }
  };

  const revokeAllTrustedIps = async () => {
    if (!window.confirm('Revogar todos os IPs confiáveis? Todos os próximos logins vão exigir 2FA.')) return;
    setRevokingAllTrustedIps(true);
    try {
      await axios.delete('/api/auth/admin/trusted-ips', adminAuthConfig());
      await fetchTrustedIps();
    } catch (error) {
      console.error('Erro ao revogar todos os IPs confiáveis:', error);
      alert(error.response?.data?.message || 'Não foi possível revogar os IPs confiáveis.');
    } finally {
      setRevokingAllTrustedIps(false);
    }
  };

  useEffect(() => {
    if (activeSection === 'security') {
      fetchTrustedIps();
    }
    if (activeSection === 'olist') {
      refreshOlistDashboard();
    }
  }, [activeSection]);

  useEffect(() => {
    const handleOauthMessage = async (event) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.source !== 'bling-oauth') return;

      setConnectingErpProvider(false);
      if (event.data?.success) {
        alert(event.data?.message || 'Bling conectado com sucesso.');
        await refreshOlistDashboard();
        return;
      }

      alert(event.data?.message || 'Falha ao concluir a conexão com o Bling.');
    };

    window.addEventListener('message', handleOauthMessage);
    return () => window.removeEventListener('message', handleOauthMessage);
  }, []);

  const topBarBackground = formData.topBarBackground || getDefaultTopBarBackground();
  const topBarBackgroundType = topBarBackground.type || 'gradient';
  const topBarBackgroundFit = ['cover', 'contain', 'auto'].includes(topBarBackground.backgroundFit)
    ? topBarBackground.backgroundFit
    : 'cover';
  const topBarBackgroundScale = Number.isFinite(Number(topBarBackground.backgroundScale))
    ? Math.max(50, Math.min(200, Number(topBarBackground.backgroundScale)))
    : 100;
  const topBarScaleByViewport = Boolean(topBarBackground.scaleByViewport);
  const topBarScaleViewportBreakpoint = Number.isFinite(Number(topBarBackground.scaleViewportBreakpoint))
    ? Math.max(360, Math.min(3840, Number(topBarBackground.scaleViewportBreakpoint)))
    : 1023;
  const topBarMobileBreakpoint = Number.isFinite(Number(topBarBackground.mobileBreakpoint))
    ? Math.max(360, Math.min(1920, Number(topBarBackground.mobileBreakpoint)))
    : 1023;
  const navBackgroundForDraft = normalizeNavBackground(formData.navBackground);
  const normalizedHeaderBackgroundForDraft = (() => {
    const bg = formData.headerBackground;
    return typeof bg === 'string'
      ? { ...getDefaultHeaderBackground(), image: bg, type: bg ? 'image' : 'gradient' }
      : { ...getDefaultHeaderBackground(), ...(bg || {}) };
  })();
  const headerMenuHeightPx = Math.max(72, Math.min(260, Number(normalizedHeaderBackgroundForDraft.menuHeightPx) || 132));
  const productCardStyle = normalizeProductCardStyle(formData.productCardStyle);
  const productCardSupplierTextStyle = productCardStyle.supplierText;
  const productCardTitleTextStyle = productCardStyle.titleText;
  const productDetailBrandTextStyle = productCardStyle.detailBrandText;
  const productDetailDescriptionTextStyle = productCardStyle.detailDescriptionText;
  const productDetailMediaSettings = productCardStyle.detailMedia;
  useEffect(() => {
    setTopBarScaleDraft(String(topBarBackgroundScale));
  }, [topBarBackgroundScale]);
  useEffect(() => {
    setTopBarBreakpointDraft(String(topBarMobileBreakpoint));
  }, [topBarMobileBreakpoint]);
  useEffect(() => {
    setTopBarScaleViewportDraft(String(topBarScaleViewportBreakpoint));
  }, [topBarScaleViewportBreakpoint]);
  useEffect(() => {
    setNavIconSizeDraft(String(Math.max(20, Math.min(64, Number(navBackgroundForDraft.iconSize) || 40))));
    setNavTextSizeDraft(String(Math.max(9, Math.min(24, Number(navBackgroundForDraft.textSize) || 11))));
    setNavHeightDraft(String(Math.max(40, Math.min(180, Number(navBackgroundForDraft.heightPx) || 96))));
  }, [navBackgroundForDraft.iconSize, navBackgroundForDraft.textSize, navBackgroundForDraft.heightPx]);
  useEffect(() => {
    setHeaderMenuHeightDraft(String(headerMenuHeightPx));
  }, [headerMenuHeightPx]);
  useEffect(() => {
    setProductCardBrandFontSizeDraft(String(productCardSupplierTextStyle.fontSize));
  }, [productCardSupplierTextStyle.fontSize]);
  useEffect(() => {
    setProductCardTitleFontSizeDraft(String(productCardTitleTextStyle.fontSize));
  }, [productCardTitleTextStyle.fontSize]);
  useEffect(() => {
    setProductDetailBrandFontSizeDraft(String(productDetailBrandTextStyle.fontSize));
  }, [productDetailBrandTextStyle.fontSize]);
  useEffect(() => {
    setProductDetailDescriptionFontSizeDraft(String(productDetailDescriptionTextStyle.fontSize));
  }, [productDetailDescriptionTextStyle.fontSize]);
  useEffect(() => {
    setProductDetailMediaDesktopSpanDraft(String(productDetailMediaSettings.desktopSpan));
  }, [productDetailMediaSettings.desktopSpan]);
  useEffect(() => {
    setProductDetailMediaHeightPercentDraft(String(productDetailMediaSettings.heightPercent));
  }, [productDetailMediaSettings.heightPercent]);
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const syncViewportWidth = () => setSettingsViewportWidth(window.innerWidth || 1920);
    syncViewportWidth();
    window.addEventListener('resize', syncViewportWidth);
    return () => window.removeEventListener('resize', syncViewportWidth);
  }, []);
  const commitTopBarScaleDraft = () => {
    const numeric = Number(topBarScaleDraft);
    const nextScale = Number.isFinite(numeric) ? Math.max(50, Math.min(200, numeric)) : topBarBackgroundScale;
    updateTopBarBackground({ backgroundScale: nextScale });
    setTopBarScaleDraft(String(nextScale));
  };
  const commitTopBarBreakpointDraft = () => {
    const numeric = Number(topBarBreakpointDraft);
    const nextBreakpoint = Number.isFinite(numeric) ? Math.max(360, Math.min(1920, numeric)) : topBarMobileBreakpoint;
    updateTopBarBackground({ mobileBreakpoint: nextBreakpoint });
    setTopBarBreakpointDraft(String(nextBreakpoint));
  };
  const commitTopBarScaleViewportDraft = () => {
    const numeric = Number(topBarScaleViewportDraft);
    const nextBreakpoint = Number.isFinite(numeric)
      ? Math.max(360, Math.min(3840, numeric))
      : topBarScaleViewportBreakpoint;
    updateTopBarBackground({ scaleViewportBreakpoint: nextBreakpoint });
    setTopBarScaleViewportDraft(String(nextBreakpoint));
  };
  const commitNavIconSizeDraft = () => {
    const numeric = Number(navIconSizeDraft);
    const nextValue = Number.isFinite(numeric) ? Math.max(20, Math.min(64, numeric)) : Math.max(20, Math.min(64, Number(navBackgroundForDraft.iconSize) || 40));
    updateNavBackground({ iconSize: nextValue });
    setNavIconSizeDraft(String(nextValue));
  };
  const commitNavTextSizeDraft = () => {
    const numeric = Number(navTextSizeDraft);
    const nextValue = Number.isFinite(numeric) ? Math.max(9, Math.min(24, numeric)) : Math.max(9, Math.min(24, Number(navBackgroundForDraft.textSize) || 11));
    updateNavBackground({ textSize: nextValue });
    setNavTextSizeDraft(String(nextValue));
  };
  const commitNavHeightDraft = () => {
    const numeric = Number(navHeightDraft);
    const nextValue = Number.isFinite(numeric) ? Math.max(40, Math.min(180, numeric)) : Math.max(40, Math.min(180, Number(navBackgroundForDraft.heightPx) || 96));
    updateNavBackground({ heightPx: nextValue });
    setNavHeightDraft(String(nextValue));
  };
  const commitHeaderMenuHeightDraft = () => {
    const numeric = Number(headerMenuHeightDraft);
    const nextValue = Number.isFinite(numeric) ? Math.max(72, Math.min(260, numeric)) : headerMenuHeightPx;
    updateHeaderBackground({ menuHeightPx: nextValue });
    setHeaderMenuHeightDraft(String(nextValue));
  };
  const commitProductCardBrandFontSizeDraft = () => {
    const numeric = Number(productCardBrandFontSizeDraft);
    const nextValue = Number.isFinite(numeric) ? Math.max(8, Math.min(40, numeric)) : productCardSupplierTextStyle.fontSize;
    updateProductCardTextStyle('supplierText', { fontSize: nextValue });
    setProductCardBrandFontSizeDraft(String(nextValue));
  };
  const commitProductCardTitleFontSizeDraft = () => {
    const numeric = Number(productCardTitleFontSizeDraft);
    const nextValue = Number.isFinite(numeric) ? Math.max(8, Math.min(40, numeric)) : productCardTitleTextStyle.fontSize;
    updateProductCardTextStyle('titleText', { fontSize: nextValue });
    setProductCardTitleFontSizeDraft(String(nextValue));
  };
  const commitProductDetailBrandFontSizeDraft = () => {
    const numeric = Number(productDetailBrandFontSizeDraft);
    const nextValue = Number.isFinite(numeric) ? Math.max(8, Math.min(40, numeric)) : productDetailBrandTextStyle.fontSize;
    updateProductCardTextStyle('detailBrandText', { fontSize: nextValue });
    setProductDetailBrandFontSizeDraft(String(nextValue));
  };
  const commitProductDetailDescriptionFontSizeDraft = () => {
    const numeric = Number(productDetailDescriptionFontSizeDraft);
    const nextValue = Number.isFinite(numeric) ? Math.max(10, Math.min(48, numeric)) : productDetailDescriptionTextStyle.fontSize;
    updateProductCardTextStyle('detailDescriptionText', { fontSize: nextValue });
    setProductDetailDescriptionFontSizeDraft(String(nextValue));
  };
  const commitProductDetailMediaDesktopSpanDraft = () => {
    const numeric = Number(productDetailMediaDesktopSpanDraft);
    const nextValue = Number.isFinite(numeric) ? Math.max(4, Math.min(9, numeric)) : productDetailMediaSettings.desktopSpan;
    updateProductCardStyle({ detailMedia: { ...(productDetailMediaSettings || {}), desktopSpan: nextValue } });
    setProductDetailMediaDesktopSpanDraft(String(nextValue));
  };
  const commitProductDetailMediaHeightPercentDraft = () => {
    const numeric = Number(productDetailMediaHeightPercentDraft);
    const nextValue = Number.isFinite(numeric) ? Math.max(60, Math.min(120, numeric)) : productDetailMediaSettings.heightPercent;
    updateProductCardStyle({ detailMedia: { ...(productDetailMediaSettings || {}), heightPercent: nextValue } });
    setProductDetailMediaHeightPercentDraft(String(nextValue));
  };
  const topBarTextStyle = { ...getDefaultTopBarTextStyle(), ...(formData.topBarTextStyle || {}) };
  const topBarTextColor = topBarTextStyle.color || formData.topBarTextColor || getDefaultTopBarTextColor();
  const topBarSpeed = Number.isFinite(Number(formData.topBarSpeed))
    ? Number(formData.topBarSpeed)
    : getDefaultTopBarSpeed();
  const topBarHeight = Number.isFinite(Number(formData.topBarHeight))
    ? Number(formData.topBarHeight)
    : getDefaultTopBarHeight();
  const topBarItemSize = Number.isFinite(Number(formData.topBarItemSize))
    ? Number(formData.topBarItemSize)
    : getDefaultTopBarItemSize();
  const selectedTopBarTargetProduct = productOptions.find((product) => product.id === String(formData.topBarLinkValue || '')) || null;
  const selectedTopBarTargetShowcase = showcaseOptions.find((showcase) => showcase.id === String(formData.topBarLinkValue || '')) || null;
  const topBarSlides = Array.isArray(topBarBackground.slides) ? topBarBackground.slides : [];
  const topBarPreviewImage = topBarSlides.find((slide) => slide?.image)?.image || topBarBackground.image;
  const homeButtonsEffects = formData.homeButtonsEffects || getDefaultHomeButtonsEffects();
  const clampControlValue = (value, min, max, fallback) => {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return fallback;
    return Math.max(min, Math.min(max, numeric));
  };
  const transparentHeaderOpacityValue = clampControlValue(homeButtonsEffects.transparentHeaderOpacity, 0, 100, 24);
  const transparentSearchOpacityValue = clampControlValue(homeButtonsEffects.transparentSearchOpacity, 0, 100, 45);
  const transparentHeaderBlurValue = clampControlValue(homeButtonsEffects.transparentHeaderBlur, 0, 20, 3);
  const addIconSizeValue = clampControlValue(homeButtonsEffects.addIconSize, 12, 30, 20);
  const cartIconSizeValue = clampControlValue(homeButtonsEffects.cartIconSize, 16, 56, 36);
  const cartColorSwatchSizeValue = clampControlValue(homeButtonsEffects.cartColorSwatchSize, 10, 40, 16);
  const homeButtonsEffectsIntensity = Number.isFinite(Number(homeButtonsEffects.intensity))
    ? Number(homeButtonsEffects.intensity)
    : getDefaultHomeButtonsEffects().intensity;
  const buyEffectSettings = formData.virtualTryOnSettings || getDefaultVirtualTryOnSettings();
  const buyEffectActionDelayValue = clampControlValue(buyEffectSettings.buyEffectActionDelayMs, 0, 3000, 1180);
  const buyEffectFlightDurationValue = clampControlValue(buyEffectSettings.buyEffectFlightDurationMs, 600, 4000, 1900);
  const buyEffectFeedbackLeadValue = clampControlValue(buyEffectSettings.buyEffectFeedbackLeadMs, 0, 1200, 160);
  const buyEffectButtonFeedbackDurationValue = clampControlValue(buyEffectSettings.buyEffectButtonFeedbackDurationMs, 400, 5000, 2800);
  const buyEffectRingDurationValue = clampControlValue(buyEffectSettings.buyEffectRingDurationMs, 300, 3000, 1320);
  const buyEffectArcSpreadValue = clampControlValue(buyEffectSettings.buyEffectArcSpread, 0, 60, 18);
  const buyEffectArcLiftBaseValue = clampControlValue(buyEffectSettings.buyEffectArcLiftBase, 0, 120, 42);
  const buyEffectPeakSizeMultiplierValue = clampControlValue(buyEffectSettings.buyEffectPeakSizeMultiplier, 1, 2.4, 1.7);
  const buyEffectMidSizeMultiplierValue = clampControlValue(buyEffectSettings.buyEffectMidSizeMultiplier, 0.4, 1.4, 0.82);
  const buyEffectPeakScaleValue = clampControlValue(buyEffectSettings.buyEffectPeakScale, 1, 2.4, 1.62);
  const buyEffectMidScaleValue = clampControlValue(buyEffectSettings.buyEffectMidScale, 0.4, 1.6, 1.08);
  const buyEffectEndScaleValue = clampControlValue(buyEffectSettings.buyEffectEndScale, 0.1, 1, 0.34);
  const buyEffectStartOpacityValue = clampControlValue(buyEffectSettings.buyEffectStartOpacity, 0.1, 1, 0.98);
  const buyEffectMidOpacityValue = clampControlValue(buyEffectSettings.buyEffectMidOpacity, 0.1, 1, 0.95);
  const buyEffectLateOpacityValue = clampControlValue(buyEffectSettings.buyEffectLateOpacity, 0.1, 1, 0.88);
  const buyEffectEndOpacityValue = clampControlValue(buyEffectSettings.buyEffectEndOpacity, 0.1, 1, 0.34);
  const previewStageRef = React.useRef(null);
  const previewProductRef = React.useRef(null);
  const previewBuyButtonRef = React.useRef(null);
  const previewBuyButtonIconRef = React.useRef(null);
  const previewFeedbackStartTimeoutRef = React.useRef(null);
  const previewAnimationCleanupTimeoutRef = React.useRef(null);
  const [buyEffectPreviewItem, setBuyEffectPreviewItem] = useState(null);
  const [isBuyEffectPreviewButtonActive, setIsBuyEffectPreviewButtonActive] = useState(false);
  const [buyEffectPreviewBurstKey, setBuyEffectPreviewBurstKey] = useState(0);
  const buyEffectPreviewRingGradientId = `admin-buy-effect-ring-${buyEffectPreviewBurstKey}`;
  const previewPlaceholderSvg = encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 280"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fde7f3"/><stop offset="100%" stop-color="#f7c7dd"/></linearGradient><linearGradient id="lip" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#b01263"/><stop offset="100%" stop-color="#ff4fa2"/></linearGradient></defs><rect width="280" height="280" rx="36" fill="url(#bg)"/><circle cx="140" cy="104" r="56" fill="#fff6fb"/><path d="M89 197c16-30 46-47 82-47s66 17 82 47" fill="#fff6fb"/><path d="M96 116c10 26 31 42 44 42s34-16 44-42" fill="url(#lip)" opacity=".93"/><path d="M98 112c12 14 28 22 42 22s30-8 42-22" fill="#ffd4e6" opacity=".74"/><circle cx="118" cy="95" r="5" fill="#8d2257"/><circle cx="162" cy="95" r="5" fill="#8d2257"/></svg>');
  const previewExampleImage = resolveImageUrl(buyEffectSettings.consentReferenceImage) || `data:image/svg+xml;charset=UTF-8,${previewPlaceholderSvg}`;
  const previewAddButtonIconType = String(homeButtonsEffects.addIcon || 'shopping_cart');
  const previewAddButtonIconUrl = String(homeButtonsEffects.addIconUrl || '').trim();
  const previewAddButtonIconMap = {
    shopping_cart: ShoppingCart,
    shopping_bag: BagPlusIcon,
    package: Package,
    gift: Gift
  };
  const isPreviewAddButtonCustom = previewAddButtonIconType === 'custom' && Boolean(previewAddButtonIconUrl);
  const PreviewAddButtonIcon = previewAddButtonIconMap[previewAddButtonIconType] || ShoppingCart;
  const renderAdminBuyPreviewIcon = (className) => {
    const iconStyle = { width: `${addIconSizeValue}px`, height: `${addIconSizeValue}px` };
    if (isPreviewAddButtonCustom) {
      return (
        <img
          src={resolveImageUrl(previewAddButtonIconUrl)}
          alt=""
          className={`${className} object-contain`}
          style={iconStyle}
          loading="lazy"
        />
      );
    }
    const shouldFillIcon = previewAddButtonIconType === 'shopping_cart';
    return (
      <PreviewAddButtonIcon
        className={`${className} ${shouldFillIcon ? 'fill-white text-white' : 'text-white'}`}
        style={iconStyle}
      />
    );
  };

  const clearBuyEffectPreviewTimers = () => {
    if (previewFeedbackStartTimeoutRef.current) {
      window.clearTimeout(previewFeedbackStartTimeoutRef.current);
      previewFeedbackStartTimeoutRef.current = null;
    }
    if (previewAnimationCleanupTimeoutRef.current) {
      window.clearTimeout(previewAnimationCleanupTimeoutRef.current);
      previewAnimationCleanupTimeoutRef.current = null;
    }
  };

  const triggerBuyEffectPreview = () => {
    const stageNode = previewStageRef.current;
    const productNode = previewProductRef.current;
    const buttonNode = previewBuyButtonRef.current;
    const buttonIconNode = previewBuyButtonIconRef.current;
    if (!stageNode || !productNode || !buttonNode || !buttonIconNode) return;

    clearBuyEffectPreviewTimers();
    setIsBuyEffectPreviewButtonActive(false);
    setBuyEffectPreviewItem(null);

    const stageRect = stageNode.getBoundingClientRect();
    const fromRect = productNode.getBoundingClientRect();
    const buttonRect = buttonNode.getBoundingClientRect();
    const toRect = buttonIconNode.getBoundingClientRect();

    setBuyEffectPreviewItem({
      key: Date.now(),
      image: previewExampleImage,
      from: {
        x: fromRect.left - stageRect.left,
        y: fromRect.top - stageRect.top,
        width: fromRect.width,
        height: fromRect.height
      },
      to: {
        x: toRect.left - stageRect.left + ((toRect.width - 36) / 2),
        y: toRect.top - stageRect.top + ((toRect.height - 36) / 2),
        width: 36,
        height: 36
      },
      arcOffsetX: Math.max(buyEffectArcSpreadValue * 0.35, (buttonRect.left - fromRect.left) * 0.04),
      arcLift: buyEffectArcLiftBaseValue
    });

    previewFeedbackStartTimeoutRef.current = window.setTimeout(() => {
      setBuyEffectPreviewBurstKey((value) => value + 1);
      setIsBuyEffectPreviewButtonActive(true);
      previewFeedbackStartTimeoutRef.current = null;
    }, Math.max(buyEffectFlightDurationValue - buyEffectFeedbackLeadValue, 0));

    previewAnimationCleanupTimeoutRef.current = window.setTimeout(() => {
      setBuyEffectPreviewItem(null);
      previewAnimationCleanupTimeoutRef.current = null;
    }, buyEffectFlightDurationValue + 120);
  };

  useEffect(() => {
    if (!isBuyEffectPreviewButtonActive) return undefined;
    const timeoutId = window.setTimeout(() => {
      setIsBuyEffectPreviewButtonActive(false);
    }, buyEffectButtonFeedbackDurationValue);
    return () => window.clearTimeout(timeoutId);
  }, [buyEffectButtonFeedbackDurationValue, isBuyEffectPreviewButtonActive]);

  useEffect(() => () => {
    clearBuyEffectPreviewTimers();
  }, []);
  const searchBarStyle = { ...getDefaultSearchBarStyle(), ...(formData.searchBarStyle || {}) };
  const headerStarsEffect = formData.headerStarsEffect || getDefaultHeaderStarsEffect();
  const topBarBackgroundPreviewStyle = topBarBackgroundType === 'solid'
    ? { backgroundColor: topBarBackground.solid || '#dc2626' }
    : topBarBackgroundType === 'gradient'
      ? { backgroundImage: `linear-gradient(90deg, ${topBarBackground.gradientFrom || '#dc2626'}, ${topBarBackground.gradientTo || '#f97316'})` }
      : { backgroundColor: '#111827' };
  const topBarPreviewShouldLockWidth = topBarScaleByViewport && settingsViewportWidth > topBarScaleViewportBreakpoint;
  const topBarPreviewScale = (!topBarScaleByViewport || settingsViewportWidth <= topBarScaleViewportBreakpoint)
    ? topBarBackgroundScale
    : 100;
  const topBarBackgroundPreviewLayerStyle = (topBarBackgroundType === 'image' || topBarBackgroundType === 'avif')
    ? {
        backgroundImage: topBarPreviewImage
          ? `url(${resolveImageUrl(topBarPreviewImage)})`
          : `linear-gradient(90deg, ${getDefaultTopBarBackground().gradientFrom}, ${getDefaultTopBarBackground().gradientTo})`,
        backgroundSize: topBarBackgroundFit,
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        left: topBarPreviewShouldLockWidth ? '50%' : 0,
        right: topBarPreviewShouldLockWidth ? 'auto' : 0,
        width: topBarPreviewShouldLockWidth ? `${topBarScaleViewportBreakpoint}px` : 'auto',
        transform: `${topBarPreviewShouldLockWidth ? 'translateX(-50%) ' : ''}scale(${topBarPreviewScale / 100})`,
        transformOrigin: 'center'
      }
    : null;
  const toggleVisualBlock = (blockId) => {
    setExpandedVisualBlocks((prev) => ({ ...prev, [blockId]: !prev[blockId] }));
  };
  const isVisualBlockExpanded = (blockId) => Boolean(expandedVisualBlocks[blockId]);
  const getVisualBlockButtonClass = (expanded) => (
    `w-full flex items-center justify-between rounded-lg border px-3 py-2 text-left transition ${
      expanded
        ? 'border-theme-primary/40 bg-theme-primary/10 hover:bg-theme-primary/15 dark:border-theme-primary/50 dark:bg-theme-primary/20 dark:hover:bg-theme-primary/25'
        : 'border-indigo-200 bg-indigo-50 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/40'
    }`
  );
  const toggleEmailBlock = (blockId) => {
    setExpandedEmailBlocks((prev) => ({ ...prev, [blockId]: !prev[blockId] }));
  };
  const isEmailBlockExpanded = (blockId) => Boolean(expandedEmailBlocks[blockId]);
  const updateVirtualTryOnSetting = (key, value) => {
    setFormData((prev) => ({
      ...prev,
      virtualTryOnSettings: {
        ...getDefaultVirtualTryOnSettings(),
        ...(prev.virtualTryOnSettings || {}),
        [key]: value
      }
    }));
  };
  const catalogSectionBackgroundConfig = getVirtualTryOnCatalogBackgroundConfig(formData.virtualTryOnSettings || {});
  const catalogSectionBackgroundPreviewStyle = getVirtualTryOnCatalogBackgroundStyle(formData.virtualTryOnSettings || {});
  const moveVirtualTryOnCalibrationSection = (sectionId, direction) => {
    setFormData((prev) => {
      const currentSettings = {
        ...getDefaultVirtualTryOnSettings(),
        ...(prev.virtualTryOnSettings || {})
      };
      const currentOrder = normalizeCalibrationSectionOrder(currentSettings.calibrationSectionOrder);
      const currentIndex = currentOrder.indexOf(sectionId);
      if (currentIndex === -1) return prev;

      const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
      if (targetIndex < 0 || targetIndex >= currentOrder.length) return prev;

      const nextOrder = [...currentOrder];
      [nextOrder[currentIndex], nextOrder[targetIndex]] = [nextOrder[targetIndex], nextOrder[currentIndex]];

      return {
        ...prev,
        virtualTryOnSettings: {
          ...currentSettings,
          calibrationSectionOrder: nextOrder
        }
      };
    });
  };
  const renderVirtualTryOnSlider = (slider) => {
    const currentValue = formData.virtualTryOnSettings?.[slider.key] ?? slider.defaultValue;
    const displayValue = typeof slider.formatValue === 'function'
      ? slider.formatValue(currentValue)
      : currentValue;
    return (
      <div key={slider.key} className={slider.className || ''}>
        <label className="text-sm font-medium text-gray-600 block mb-1 dark:text-gray-300">
          {slider.label}
        </label>
        <input
          type="range"
          min={slider.min}
          max={slider.max}
          step={slider.step}
          value={currentValue}
          onChange={(e) => updateVirtualTryOnSetting(slider.key, Number(e.target.value))}
          className="w-full accent-theme-primary"
        />
        <div className="text-xs text-gray-400 mt-1 flex justify-between gap-3">
          <span>{slider.leftLabel}</span>
          <span>{displayValue}</span>
          <span>{slider.rightLabel}</span>
        </div>
      </div>
    );
  };
  const renderLipGlossSettings = () => {
    const glossPlacement = formData.virtualTryOnSettings?.lipGlossPlacement || 'both';
    const glossIntensity = formData.virtualTryOnSettings?.lipGlossIntensity ?? 52;

    return (
      <div className="rounded-2xl border border-pink-100 bg-pink-50/60 p-4 space-y-4 dark:border-pink-900/40 dark:bg-pink-950/10">
        <div>
          <h5 className="text-sm font-semibold text-gray-800 dark:text-gray-100">Brilho gloss dos lábios</h5>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Adiciona o brilho especular dos lábios e permite escolher onde ele aparece.
          </p>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold uppercase text-gray-500">Área do brilho</label>
          <div className="flex flex-wrap gap-2">
            {LIP_GLOSS_PLACEMENT_OPTIONS.map((option) => {
              const isActive = glossPlacement === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => updateVirtualTryOnSetting('lipGlossPlacement', option.value)}
                  className={`rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                    isActive
                      ? 'border-theme-primary bg-theme-primary/10 text-theme-primary'
                      : 'border-gray-200 bg-white text-gray-600 hover:border-theme-primary/40 hover:text-theme-primary dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="text-sm font-medium text-gray-600 block mb-1 dark:text-gray-300">
            Intensidade do brilho
          </label>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={glossIntensity}
            onChange={(e) => updateVirtualTryOnSetting('lipGlossIntensity', Number(e.target.value))}
            className="w-full accent-theme-primary"
          />
          <div className="text-xs text-gray-400 mt-1 flex justify-between gap-3">
            <span>Sem brilho</span>
            <span>{glossIntensity}%</span>
            <span>Mais intenso</span>
          </div>
        </div>
      </div>
    );
  };
  const orderedVirtualTryOnCalibrationSections = normalizeCalibrationSectionOrder(
    formData.virtualTryOnSettings?.calibrationSectionOrder
  ).map((sectionId) => (
    VIRTUAL_TRY_ON_CALIBRATION_SECTIONS.find((section) => section.id === sectionId)
  )).filter(Boolean);

  const renderContent = () => {
    switch (activeSection) {
      case 'payment':
        return (
          <motion.div 
            key="payment"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800"
          >
            <div className="flex items-center justify-between border-b pb-4 dark:border-gray-800">
                <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100">Pagamento (Mercado Pago)</h3>
            </div>
            
            <div className="grid grid-cols-1 gap-6">
                <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 dark:bg-blue-900/10 dark:border-blue-900/30">
                    <p className="text-sm text-blue-800 dark:text-blue-200">
                        Insira as credenciais do Mercado Pago para habilitar o Checkout Bricks.
                        <br/>
                        Você pode obter essas chaves no painel de desenvolvedor do Mercado Pago.
                    </p>
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Public Key (Chave Pública)</label>
                    <input 
                        type="text" 
                        value={paymentSettings.mp_public_key}
                        onChange={(e) => setPaymentSettings({...paymentSettings, mp_public_key: e.target.value})}
                        className="w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                        placeholder="TEST-..."
                    />
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Access Token (Token de Acesso)</label>
                    <div className="relative">
                        <input 
                            type="password" 
                            value={paymentSettings.mp_access_token}
                            onChange={(e) => setPaymentSettings({...paymentSettings, mp_access_token: e.target.value})}
                            className="w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="TEST-..."
                        />
                    </div>
                    <p className="text-xs text-gray-500 mt-1 dark:text-gray-400">
                        O token de acesso é mantido seguro e nunca é exposto no frontend.
                    </p>
                </div>

                <div className="pt-4 flex justify-end">
                    <Button onClick={savePaymentSettings} className="bg-theme-primary hover:bg-theme-primary-dark text-theme-primary-foreground">
                        <Save className="w-4 h-4 mr-2" />
                        Salvar Configurações
                    </Button>
                </div>
            </div>

          </motion.div>
        );

      case 'categories':
        return (
          <motion.div
            key="categories"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <CategoryManager />
          </motion.div>
        );

      case 'category_showcases':
        return (
          <motion.div
            key="category_showcases"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <CategoryShowcaseManager />
          </motion.div>
        );

      case 'banners':
        return (
          <motion.div
            key="banners"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <BannersManager />
          </motion.div>
        );

      case 'search_trends':
        return (
          <motion.div
            key="search_trends"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <SearchTrendsManager />
          </motion.div>
        );

      case 'virtual_try_on':
        return (
          <motion.div
            key="virtual_try_on"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="flex justify-end">
              <Button onClick={saveVisualSettings} size="lg" className="bg-theme-primary hover:bg-theme-primary-dark text-theme-primary-foreground shadow-lg shadow-theme-primary/20">
                <Save className="w-5 h-5 mr-2" />
                Salvar Configurações
              </Button>
            </div>
            
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <div className="rounded-2xl border border-gray-200 p-5 space-y-5 dark:border-gray-800 dark:bg-gray-950/40">
                <div>
                  <h4 className="font-semibold text-gray-800 dark:text-gray-100">Mensagem de consentimento</h4>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Este conteúdo aparece antes de liberar o envio da foto ou o uso da câmera no provador.
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Texto exibido ao usuario
                  </label>
                  <textarea
                    rows={6}
                    value={formData.virtualTryOnSettings?.consentText || ''}
                    onChange={(event) => updateVirtualTryOnSetting('consentText', event.target.value)}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700 outline-none transition focus:border-theme-primary focus:ring-2 focus:ring-theme-primary/20 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                    placeholder="Digite a mensagem de consentimento do provador virtual."
                  />
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Foto de referencia para posicao
                    </label>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      Use uma imagem mostrando a posicao frontal ideal do rosto para orientar a cliente.
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/5 to-white text-theme-primary-dark dark:from-theme-primary-dark/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark/30 ${visualUploading.virtualTryOnConsentReferenceImage ? 'opacity-60 pointer-events-none' : 'hover:from-theme-primary/10 hover:to-white hover:border-theme-primary/30 dark:hover:from-theme-primary-dark/30 dark:hover:to-gray-900'}`}>
                      <Upload className="w-3.5 h-3.5" />
                      {visualUploading.virtualTryOnConsentReferenceImage ? 'Enviando...' : 'Selecionar imagem'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleVirtualTryOnConsentImageUpload}
                        disabled={visualUploading.virtualTryOnConsentReferenceImage}
                      />
                    </label>
                    {formData.virtualTryOnSettings?.consentReferenceImage && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={handleVirtualTryOnConsentImageRemove}
                        className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                      >
                        <X className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>

                  {formData.virtualTryOnSettings?.consentReferenceImage && (
                    <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-900/60">
                      <img
                        src={resolveImageUrl(formData.virtualTryOnSettings.consentReferenceImage)}
                        alt="Referencia de posicionamento do provador virtual"
                        className="h-64 w-full rounded-xl object-contain bg-white dark:bg-gray-950"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-gray-200 p-5 space-y-5 dark:border-gray-800 dark:bg-gray-950/40">
                <div>
                  <h4 className="font-semibold text-gray-800 dark:text-gray-100">Visual de Seleção</h4>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Defina a cor da borda luminosa para o produto e a cor selecionados no provador.
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <div
                    className="h-10 w-10 shrink-0 overflow-hidden rounded-full border border-gray-200 shadow-inner"
                    style={{ backgroundColor: formData.virtualTryOnSettings?.selectionBorderColor || '#f2c14e' }}
                  >
                    <input
                      type="color"
                      value={formData.virtualTryOnSettings?.selectionBorderColor || '#f2c14e'}
                      onChange={(e) => updateVirtualTryOnSetting('selectionBorderColor', e.target.value)}
                      className="h-full w-full cursor-pointer opacity-0"
                    />
                  </div>
                  <div className="flex-1">
                    <input
                      type="text"
                      value={formData.virtualTryOnSettings?.selectionBorderColor || '#f2c14e'}
                      onChange={(e) => updateVirtualTryOnSetting('selectionBorderColor', e.target.value)}
                      className="w-full max-w-[200px] rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm text-gray-700 outline-none transition focus:border-theme-primary focus:ring-2 focus:ring-theme-primary/20 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                    />
                  </div>
                </div>
                <div className="max-w-md">
                  {renderVirtualTryOnSlider({
                    key: 'shadeIconSizePx',
                    label: 'Tamanho do icone da cor',
                    min: 24,
                    max: 72,
                    step: 1,
                    defaultValue: 42,
                    leftLabel: 'Menor',
                    rightLabel: 'Maior',
                    formatValue: (value) => `${value}px`
                  })}
                </div>

                <div className="space-y-4">
                  <div>
                    <h5 className="text-sm font-medium text-gray-700 dark:text-gray-300">Cor de fundo das seções</h5>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      Controla o fundo das seções `Categorias` e `Produtos` no provador.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { key: 'solid', label: 'Solido' },
                      { key: 'gradient', label: 'Degrade' }
                    ].map((option) => {
                      const isActive = catalogSectionBackgroundConfig.backgroundType === option.key;
                      return (
                        <button
                          key={option.key}
                          type="button"
                          onClick={() => updateVirtualTryOnSetting('catalogSectionBackgroundType', option.key)}
                          className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                            isActive
                              ? 'border-theme-primary bg-theme-primary/10 text-theme-primary'
                              : 'border-gray-200 bg-white text-gray-600 hover:border-theme-primary/40 hover:text-theme-primary dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300'
                          }`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800">
                    <div className="h-28 w-full" style={catalogSectionBackgroundPreviewStyle} />
                    <div className="border-t border-gray-200 bg-white px-4 py-3 text-xs text-gray-500 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-400">
                      Previa ao vivo do fundo aplicado nas secoes do provador.
                    </div>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase text-gray-500">Cor base</label>
                      <div className="flex items-center gap-4">
                        <div
                          className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-gray-200 shadow-inner"
                          style={{ backgroundColor: catalogSectionBackgroundConfig.solidColor }}
                        >
                          <input
                            type="color"
                            value={catalogSectionBackgroundConfig.solidColor}
                            onChange={(e) => updateVirtualTryOnSetting('catalogSectionBackgroundColor', e.target.value)}
                            className="h-full w-full cursor-pointer opacity-0"
                          />
                        </div>
                        <div className="flex-1">
                          <input
                            type="text"
                            value={formData.virtualTryOnSettings?.catalogSectionBackgroundColor || '#ececef'}
                            onChange={(e) => updateVirtualTryOnSetting('catalogSectionBackgroundColor', e.target.value)}
                            className="w-full max-w-[220px] rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm text-gray-700 outline-none transition focus:border-theme-primary focus:ring-2 focus:ring-theme-primary/20 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                          />
                        </div>
                      </div>
                    </div>

                    {catalogSectionBackgroundConfig.backgroundType === 'gradient' && (
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase text-gray-500">Cor 2</label>
                        <div className="flex items-center gap-4">
                          <div
                            className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-gray-200 shadow-inner"
                            style={{ backgroundColor: catalogSectionBackgroundConfig.gradientColor2 }}
                          >
                            <input
                              type="color"
                              value={catalogSectionBackgroundConfig.gradientColor2}
                              onChange={(e) => updateVirtualTryOnSetting('catalogSectionGradientColor2', e.target.value)}
                              className="h-full w-full cursor-pointer opacity-0"
                            />
                          </div>
                          <div className="flex-1">
                            <input
                              type="text"
                              value={formData.virtualTryOnSettings?.catalogSectionGradientColor2 || '#ffd6e7'}
                              onChange={(e) => updateVirtualTryOnSetting('catalogSectionGradientColor2', e.target.value)}
                              className="w-full max-w-[220px] rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm text-gray-700 outline-none transition focus:border-theme-primary focus:ring-2 focus:ring-theme-primary/20 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {catalogSectionBackgroundConfig.backgroundType === 'gradient' && (
                    <>
                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                          <label className="text-xs font-bold uppercase text-gray-500">Cor 1 do degrade</label>
                          <div className="flex items-center gap-4">
                            <div
                              className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-gray-200 shadow-inner"
                              style={{ backgroundColor: catalogSectionBackgroundConfig.gradientColor1 }}
                            >
                              <input
                                type="color"
                                value={catalogSectionBackgroundConfig.gradientColor1}
                                onChange={(e) => updateVirtualTryOnSetting('catalogSectionGradientColor1', e.target.value)}
                                className="h-full w-full cursor-pointer opacity-0"
                              />
                            </div>
                            <div className="flex-1">
                              <input
                                type="text"
                                value={formData.virtualTryOnSettings?.catalogSectionGradientColor1 || '#f8ecff'}
                                onChange={(e) => updateVirtualTryOnSetting('catalogSectionGradientColor1', e.target.value)}
                                className="w-full max-w-[220px] rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm text-gray-700 outline-none transition focus:border-theme-primary focus:ring-2 focus:ring-theme-primary/20 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="grid gap-4 md:grid-cols-2">
                        {[
                          { key: 'catalogSectionGradientColor1X', label: 'Inicio X da Cor 1', defaultValue: 18 },
                          { key: 'catalogSectionGradientColor1Y', label: 'Inicio Y da Cor 1', defaultValue: 18 },
                          { key: 'catalogSectionGradientColor2X', label: 'Inicio X da Cor 2', defaultValue: 84 },
                          { key: 'catalogSectionGradientColor2Y', label: 'Inicio Y da Cor 2', defaultValue: 86 },
                          { key: 'catalogSectionLightFocusX', label: 'Foco da Luz X', defaultValue: 24 },
                          { key: 'catalogSectionLightFocusY', label: 'Foco da Luz Y', defaultValue: 16 }
                        ].map((slider) => renderVirtualTryOnSlider({
                          ...slider,
                          min: 0,
                          max: 100,
                          step: 1,
                          leftLabel: '0%',
                          rightLabel: '100%',
                          formatValue: (value) => `${value}%`
                        }))}
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-gray-200 p-5 space-y-5 dark:border-gray-800 dark:bg-gray-950/40">
                <div>
                  <h4 className="font-semibold text-gray-800 dark:text-gray-100">Animacao da Compra</h4>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Regule o voo da imagem ate o botao `Comprar`, incluindo tempo, arco, zoom e transparencia.
                  </p>
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  {[
                    { key: 'buyEffectActionDelayMs', label: 'Atraso da Compra', min: 0, max: 3000, step: 10, defaultValue: 1180, leftLabel: 'Rapido', rightLabel: 'Tardio', formatValue: (value) => `${value} ms` },
                    { key: 'buyEffectFlightDurationMs', label: 'Duracao do Voo', min: 600, max: 4000, step: 10, defaultValue: 1900, leftLabel: 'Curto', rightLabel: 'Longo', formatValue: (value) => `${value} ms` },
                    { key: 'buyEffectFeedbackLeadMs', label: 'Antecedencia do Brilho', min: 0, max: 1200, step: 10, defaultValue: 160, leftLabel: 'Junto', rightLabel: 'Antes', formatValue: (value) => `${value} ms` },
                    { key: 'buyEffectButtonFeedbackDurationMs', label: 'Duracao do Feedback', min: 400, max: 5000, step: 10, defaultValue: 2800, leftLabel: 'Curto', rightLabel: 'Longo', formatValue: (value) => `${value} ms` },
                    { key: 'buyEffectRingDurationMs', label: 'Duracao do Brilho do Botao', min: 300, max: 3000, step: 10, defaultValue: 1320, leftLabel: 'Curto', rightLabel: 'Longo', formatValue: (value) => `${value} ms` },
                    { key: 'buyEffectArcSpread', label: 'Abertura Horizontal do Arco', min: 0, max: 60, step: 1, defaultValue: 18, leftLabel: 'Fechado', rightLabel: 'Aberto', formatValue: (value) => `${value}px` },
                    { key: 'buyEffectArcLiftBase', label: 'Elevacao Base do Arco', min: 0, max: 120, step: 1, defaultValue: 42, leftLabel: 'Baixa', rightLabel: 'Alta', formatValue: (value) => `${value}px` },
                    { key: 'buyEffectArcLiftStep', label: 'Variacao de Elevacao', min: 0, max: 40, step: 1, defaultValue: 12, leftLabel: 'Constante', rightLabel: 'Variada', formatValue: (value) => `${value}px` },
                    { key: 'buyEffectPeakSizeMultiplier', label: 'Zoom Maximo do Tamanho', min: 1, max: 2.4, step: 0.01, defaultValue: 1.7, leftLabel: 'Menor', rightLabel: 'Maior', formatValue: (value) => `${Number(value).toFixed(2)}x` },
                    { key: 'buyEffectMidSizeMultiplier', label: 'Tamanho na Descida', min: 0.4, max: 1.4, step: 0.01, defaultValue: 0.82, leftLabel: 'Menor', rightLabel: 'Maior', formatValue: (value) => `${Number(value).toFixed(2)}x` },
                    { key: 'buyEffectPeakScale', label: 'Escala Maxima', min: 1, max: 2.4, step: 0.01, defaultValue: 1.62, leftLabel: 'Menor', rightLabel: 'Maior', formatValue: (value) => `${Number(value).toFixed(2)}x` },
                    { key: 'buyEffectMidScale', label: 'Escala Intermediaria', min: 0.4, max: 1.6, step: 0.01, defaultValue: 1.08, leftLabel: 'Menor', rightLabel: 'Maior', formatValue: (value) => `${Number(value).toFixed(2)}x` },
                    { key: 'buyEffectEndScale', label: 'Escala Final', min: 0.1, max: 1, step: 0.01, defaultValue: 0.34, leftLabel: 'Menor', rightLabel: 'Maior', formatValue: (value) => `${Number(value).toFixed(2)}x` },
                    { key: 'buyEffectStartOpacity', label: 'Opacidade Inicial', min: 0.1, max: 1, step: 0.01, defaultValue: 0.98, leftLabel: 'Mais Clara', rightLabel: 'Mais Forte', formatValue: (value) => `${Math.round(Number(value) * 100)}%` },
                    { key: 'buyEffectMidOpacity', label: 'Opacidade no Pico', min: 0.1, max: 1, step: 0.01, defaultValue: 0.95, leftLabel: 'Mais Clara', rightLabel: 'Mais Forte', formatValue: (value) => `${Math.round(Number(value) * 100)}%` },
                    { key: 'buyEffectLateOpacity', label: 'Opacidade na Descida', min: 0.1, max: 1, step: 0.01, defaultValue: 0.88, leftLabel: 'Mais Clara', rightLabel: 'Mais Forte', formatValue: (value) => `${Math.round(Number(value) * 100)}%` },
                    { key: 'buyEffectEndOpacity', label: 'Opacidade Final', min: 0.1, max: 1, step: 0.01, defaultValue: 0.34, leftLabel: 'Mais Clara', rightLabel: 'Mais Forte', formatValue: (value) => `${Math.round(Number(value) * 100)}%` }
                  ].map(renderVirtualTryOnSlider)}
                </div>
                <div className="rounded-2xl border border-dashed border-[#e8bfd2] bg-[#fff7fb] p-4 dark:border-[#5a2543] dark:bg-[#22111a]">
                  <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                    <div>
                      <h5 className="text-sm font-semibold text-gray-800 dark:text-gray-100">Previa do efeito</h5>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Clique no mesmo botao `Comprar` abaixo para testar a animacao usando os valores atuais.
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={triggerBuyEffectPreview}
                      className="w-full md:w-auto"
                    >
                      Reproduzir novamente
                    </Button>
                  </div>
                  <div
                    ref={previewStageRef}
                    className="relative mt-4 overflow-hidden rounded-[28px] border border-[#f1cddd] bg-gradient-to-br from-[#fffafc] via-[#fff1f7] to-[#fde8f1] p-5 shadow-inner dark:border-[#5a2543] dark:from-[#24111a] dark:via-[#2c1520] dark:to-[#1b0d15]"
                  >
                    <div className="pointer-events-none absolute inset-0 opacity-70" style={{ background: 'radial-gradient(circle at 20% 20%, rgba(255,255,255,0.92), rgba(255,255,255,0) 40%), radial-gradient(circle at 85% 15%, rgba(255,221,236,0.65), rgba(255,221,236,0) 32%), radial-gradient(circle at 55% 100%, rgba(245,188,214,0.28), rgba(245,188,214,0) 38%)' }} />
                    <div className="relative z-10 flex min-h-[280px] flex-col justify-between gap-6">
                      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                        <div className="flex items-start gap-4">
                          <div
                            ref={previewProductRef}
                            className="h-24 w-24 overflow-hidden rounded-[22px] border border-white/80 bg-white shadow-[0_14px_36px_rgba(160,39,94,0.16)] md:h-28 md:w-28"
                          >
                            <img
                              src={previewExampleImage}
                              alt="Imagem de exemplo da animacao de compra"
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="max-w-[260px]">
                            <p className="text-sm font-semibold text-[#6f1f4c] dark:text-[#f9d4e5]">Imagem de exemplo</p>
                            <p className="mt-1 text-xs leading-relaxed text-gray-600 dark:text-gray-300">
                              Esta mini vitrine simula o produto saindo do card e indo ate o botao com o mesmo movimento configurado no provador.
                            </p>
                          </div>
                        </div>
                        <div className="rounded-2xl border border-white/80 bg-white/85 px-4 py-3 text-xs text-gray-600 shadow-sm backdrop-blur dark:border-white/10 dark:bg-white/5 dark:text-gray-300">
                          <p>Duração: {buyEffectFlightDurationValue} ms</p>
                          <p>Brilho do botão: {buyEffectRingDurationValue} ms</p>
                          <p>Opacidade final: {Math.round(buyEffectEndOpacityValue * 100)}%</p>
                        </div>
                      </div>

                      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                        <div className="max-w-[300px] text-xs leading-relaxed text-gray-500 dark:text-gray-400">
                          O efeito usa a imagem de referencia enviada no provador virtual. Se nao houver uma imagem enviada, a previa usa uma ilustração padrao.
                        </div>
                        <Button
                          ref={previewBuyButtonRef}
                          type="button"
                          onClick={triggerBuyEffectPreview}
                          className={`relative h-[40px] min-w-[126px] overflow-visible rounded-full border border-[#f0aacb] bg-primary px-5 text-[14px] font-semibold text-primary-foreground transition-all duration-300 hover:scale-[1.02] hover:bg-primary/90 active:scale-[0.98] ${isBuyEffectPreviewButtonActive ? 'translate-y-[1px] scale-[0.985]' : ''}`}
                          style={{
                            animation: isBuyEffectPreviewButtonActive ? `virtual-try-on-buy-button-gold-glow ${Math.max(0.3, buyEffectRingDurationValue / 1000)}s cubic-bezier(0.22,1,0.36,1)` : 'none'
                          }}
                        >
                          <AnimatePresence>
                            {isBuyEffectPreviewButtonActive ? (
                              <>
                                <motion.svg
                                  key={`admin-buy-preview-ring-${buyEffectPreviewBurstKey}`}
                                  className="pointer-events-none absolute inset-[-2px] h-[calc(100%+4px)] w-[calc(100%+4px)] overflow-visible"
                                  viewBox="0 0 126 40"
                                  preserveAspectRatio="none"
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: [0, 1, 1, 0] }}
                                  exit={{ opacity: 0 }}
                                  transition={{ duration: buyEffectRingDurationValue / 1000, ease: [0.22, 1, 0.36, 1] }}
                                >
                                  <defs>
                                    <linearGradient id={buyEffectPreviewRingGradientId} x1="0%" y1="0%" x2="100%" y2="0%">
                                      <stop offset="0%" stopColor="rgba(255,229,145,0.08)" />
                                      <stop offset="26%" stopColor="rgba(255,246,214,0.96)" />
                                      <stop offset="55%" stopColor="rgba(255,212,92,1)" />
                                      <stop offset="80%" stopColor="rgba(255,244,210,0.92)" />
                                      <stop offset="100%" stopColor="rgba(255,229,145,0.08)" />
                                    </linearGradient>
                                  </defs>
                                  <motion.rect
                                    x="1.4"
                                    y="1.4"
                                    width="123.2"
                                    height="37.2"
                                    rx="18.6"
                                    fill="none"
                                    stroke={`url(#${buyEffectPreviewRingGradientId})`}
                                    strokeWidth="2.1"
                                    strokeLinecap="round"
                                    pathLength="1"
                                    initial={{ strokeDasharray: '0.16 0.84', strokeDashoffset: 1.04, opacity: 0 }}
                                    animate={{
                                      strokeDasharray: ['0.16 0.84', '0.24 0.76', '0.18 0.82'],
                                      strokeDashoffset: [1.04, 0.42, -0.06],
                                      opacity: [0, 1, 1, 0]
                                    }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: buyEffectRingDurationValue / 1000, ease: [0.22, 1, 0.36, 1] }}
                                    style={{ filter: 'drop-shadow(0 0 4px rgba(255,221,120,0.9)) drop-shadow(0 0 10px rgba(255,205,90,0.42))' }}
                                  />
                                </motion.svg>
                                <motion.span
                                  className="pointer-events-none absolute inset-0 rounded-full"
                                  initial={{ opacity: 0, scale: 0.94 }}
                                  animate={{ opacity: [0, 0.82, 0.35, 0], scale: [0.94, 1.01, 1.05, 1.08] }}
                                  exit={{ opacity: 0 }}
                                  transition={{ duration: Math.max(0.3, buyEffectRingDurationValue / 1000), ease: [0.22, 1, 0.36, 1] }}
                                  style={{
                                    background: 'radial-gradient(circle at 50% 50%, rgba(255,231,171,0.34) 0%, rgba(255,210,96,0.22) 42%, rgba(255,210,96,0) 74%)',
                                    filter: 'blur(2px)'
                                  }}
                                />
                                <motion.span
                                  className="pointer-events-none absolute inset-[1px] rounded-full"
                                  initial={{ opacity: 0, x: '-32%' }}
                                  animate={{ opacity: [0, 0.95, 0], x: ['-32%', '8%', '34%'] }}
                                  exit={{ opacity: 0 }}
                                  transition={{ duration: Math.max(0.24, buyEffectRingDurationValue / 1000 * 0.82), ease: [0.22, 1, 0.36, 1] }}
                                  style={{
                                    background: 'linear-gradient(105deg, rgba(255,255,255,0) 24%, rgba(255,241,193,0.16) 40%, rgba(255,220,126,0.92) 50%, rgba(255,247,219,0.48) 58%, rgba(255,255,255,0) 72%)',
                                    mixBlendMode: 'screen'
                                  }}
                                />
                              </>
                            ) : null}
                          </AnimatePresence>
                          <span className="relative z-10 flex items-center gap-2">
                            <motion.span
                              ref={previewBuyButtonIconRef}
                              animate={isBuyEffectPreviewButtonActive ? { y: [0, -4, 0], scale: [1, 1.14, 0.95, 1], rotate: [0, -7, 5, 0] } : { y: 0, scale: 1, rotate: 0 }}
                              transition={{ duration: Math.max(0.2, buyEffectRingDurationValue / 1000 * 0.62), ease: [0.22, 1, 0.36, 1] }}
                              className="flex shrink-0 items-center justify-center"
                            >
                              {renderAdminBuyPreviewIcon('h-4 w-4 shrink-0')}
                            </motion.span>
                            <span>Comprar</span>
                          </span>
                        </Button>
                      </div>
                    </div>

                    <AnimatePresence>
                      {buyEffectPreviewItem ? (
                        <motion.div
                          key={buyEffectPreviewItem.key}
                          className="pointer-events-none absolute left-0 top-0 z-20 overflow-hidden rounded-[22px] border border-white/85 shadow-[0_18px_44px_rgba(124,19,69,0.22)]"
                          initial={{
                            x: buyEffectPreviewItem.from.x,
                            y: buyEffectPreviewItem.from.y,
                            width: buyEffectPreviewItem.from.width,
                            height: buyEffectPreviewItem.from.height,
                            opacity: buyEffectStartOpacityValue,
                            scale: 1,
                            rotate: 0
                          }}
                          animate={{
                            x: [
                              buyEffectPreviewItem.from.x,
                              buyEffectPreviewItem.from.x + buyEffectPreviewItem.arcOffsetX,
                              (buyEffectPreviewItem.from.x + buyEffectPreviewItem.to.x) / 2,
                              buyEffectPreviewItem.to.x
                            ],
                            y: [
                              buyEffectPreviewItem.from.y,
                              Math.max(0, buyEffectPreviewItem.from.y - buyEffectPreviewItem.arcLift),
                              ((buyEffectPreviewItem.from.y + buyEffectPreviewItem.to.y) / 2) - Math.max(12, buyEffectPreviewItem.arcLift * 0.4),
                              buyEffectPreviewItem.to.y
                            ],
                            width: [
                              buyEffectPreviewItem.from.width,
                              Math.max(buyEffectPreviewItem.from.width * buyEffectPeakSizeMultiplierValue, buyEffectPreviewItem.from.width + 54),
                              Math.max(86, buyEffectPreviewItem.from.width * buyEffectMidSizeMultiplierValue),
                              buyEffectPreviewItem.to.width
                            ],
                            height: [
                              buyEffectPreviewItem.from.height,
                              Math.max(buyEffectPreviewItem.from.height * buyEffectPeakSizeMultiplierValue, buyEffectPreviewItem.from.height + 54),
                              Math.max(86, buyEffectPreviewItem.from.height * buyEffectMidSizeMultiplierValue),
                              buyEffectPreviewItem.to.height
                            ],
                            opacity: [buyEffectStartOpacityValue, 1, buyEffectMidOpacityValue, buyEffectLateOpacityValue, buyEffectEndOpacityValue],
                            scale: [1, buyEffectPeakScaleValue, buyEffectMidScaleValue, 0.64, buyEffectEndScaleValue],
                            rotate: [0, -8, 2, 8, 12]
                          }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: buyEffectFlightDurationValue / 1000, ease: [0.2, 0.88, 0.2, 1] }}
                          style={{ willChange: 'transform, width, height, opacity' }}
                        >
                          <img
                            src={buyEffectPreviewItem.image}
                            alt=""
                            className="h-full w-full object-cover"
                            draggable={false}
                          />
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </div>
                </div>
              </div>

              <h3 className="text-xl font-bold text-gray-800 border-b pb-4 dark:text-gray-100 dark:border-gray-800">
                Calibragem do Provador Virtual
              </h3>
              <p className="text-sm text-gray-500">
                Organize os ajustes por área do rosto para calibrar lábios, blush, olhos, cílios, sobrancelhas e pele conforme o comportamento real do provador.
              </p>
              
              <div className="space-y-6">
                {orderedVirtualTryOnCalibrationSections.map((section, index) => (
                  <div key={section.id} className="rounded-2xl border border-gray-200 p-5 space-y-4 dark:border-gray-800 dark:bg-gray-950/40">
                    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-theme-primary/10 px-2 text-xs font-bold text-theme-primary">
                            {index + 1}
                          </span>
                          <h4 className="font-semibold text-gray-800 dark:text-gray-100">{section.title}</h4>
                        </div>
                        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{section.description}</p>
                      </div>
                      <div className="flex items-center gap-2 self-start">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => moveVirtualTryOnCalibrationSection(section.id, 'up')}
                          disabled={index === 0}
                          className="h-9 px-3"
                        >
                          <ArrowUp className="w-4 h-4 mr-1" />
                          Subir
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => moveVirtualTryOnCalibrationSection(section.id, 'down')}
                          disabled={index === orderedVirtualTryOnCalibrationSections.length - 1}
                          className="h-9 px-3"
                        >
                          <ArrowDown className="w-4 h-4 mr-1" />
                          Descer
                        </Button>
                      </div>
                    </div>
                    <div className="grid md:grid-cols-2 gap-4">
                      {section.sliders.map(renderVirtualTryOnSlider)}
                    </div>
                    {section.id === 'lips' && renderLipGlossSettings()}
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        );

      case 'nav':
        return (
          <motion.div 
            key="nav"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="flex justify-end">
              <Button onClick={saveNavSettings} size="lg" className="bg-theme-primary hover:bg-theme-primary-dark text-theme-primary-foreground shadow-lg shadow-theme-primary/20">
                <Save className="w-5 h-5 mr-2" />
                Salvar Navegação
              </Button>
            </div>

            {/* Card 1: Aparência */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-4 dark:text-gray-100 dark:border-gray-800">Aparência da Barra</h3>
              
              {(() => {
                const bg = formData.navBackground;
                const normalizedBg = (typeof bg === 'string')
                  ? { ...getDefaultNavBackground(), image: bg, type: bg ? 'image' : 'gradient' }
                  : { ...getDefaultNavBackground(), ...(bg || {}) };
                const bgType = normalizedBg.type || 'gradient';
                const navIconSize = Math.max(20, Math.min(64, Number(normalizedBg.iconSize) || 40));
                const navTextSize = Math.max(9, Math.min(24, Number(normalizedBg.textSize) || 11));
                const navHeightPx = Math.max(40, Math.min(180, Number(normalizedBg.heightPx) || 96));
                const navTextColor = normalizedBg.textColor || '#ffffff';
                const navTextHoverColor = normalizedBg.textHoverColor || '#fde68a';
                const navContentMode = ['both', 'text_only', 'icon_only'].includes(normalizedBg.contentMode) ? normalizedBg.contentMode : 'both';
                const showNavBar = normalizedBg.showNavBar !== false;
                const showDepartmentsButton = normalizedBg.showDepartmentsButton !== false;

                return (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 pb-3 border-b border-gray-100 dark:border-gray-800">
                      <label className="text-sm font-semibold text-gray-700 dark:text-gray-200 sm:w-72">Exibir barra de navegação</label>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          className="sr-only peer"
                          checked={showNavBar}
                          onChange={(e) => updateNavBackground({ showNavBar: e.target.checked })}
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-theme-primary/30 dark:peer-focus:ring-theme-primary/50 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-theme-primary"></div>
                      </label>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 pb-3 border-b border-gray-100 dark:border-gray-800">
                      <label className="text-sm font-semibold text-gray-700 dark:text-gray-200 sm:w-72">Exibir botão "Todos os Departamentos"</label>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          className="sr-only peer"
                          checked={showDepartmentsButton}
                          onChange={(e) => updateNavBackground({ showDepartmentsButton: e.target.checked })}
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-theme-primary/30 dark:peer-focus:ring-theme-primary/50 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-theme-primary"></div>
                      </label>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">Fundo da Barra de Navegação</label>
                      <select
                        value={bgType}
                        onChange={(e) => updateNavBackground({ type: e.target.value })}
                        className="w-full sm:w-64 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                      >
                        <option value="image">Imagem</option>
                        <option value="solid">Cor sólida</option>
                        <option value="gradient">Gradiente</option>
                      </select>
                    </div>

                    {bgType === 'image' && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/10 to-white text-theme-primary dark:from-theme-primary/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark ${navBackgroundUploading ? 'opacity-60 pointer-events-none' : 'hover:from-theme-primary/20 hover:to-white hover:border-theme-primary/50 dark:hover:from-theme-primary/30 dark:hover:to-gray-900'}`}>
                            <Upload className="w-3.5 h-3.5" />
                            {navBackgroundUploading ? 'Enviando...' : 'Selecionar'}
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={handleNavBackgroundUpload}
                              disabled={navBackgroundUploading}
                            />
                          </label>
                          {normalizedBg.image && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={handleNavBackgroundRemove}
                              className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                            >
                              <X className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        </div>
                        {normalizedBg.image && (
                          <div className="mt-2 p-4 rounded-lg flex justify-center h-32 items-center bg-cover bg-center" style={{ backgroundImage: `url(${resolveImageUrl(normalizedBg.image)})` }}>
                          </div>
                        )}
                      </div>
                    )}

                    {bgType === 'solid' && (
                      <div className="flex flex-wrap items-center gap-4">
                        <label className="text-sm text-gray-600 dark:text-gray-300">Cor</label>
                        <CustomColorPickerInput
                          value={normalizedBg.solid || '#dc2626'}
                          onChange={(nextColor) => updateNavBackground({ solid: nextColor })}
                          label="Selecionar cor de fundo"
                        />
                      </div>
                    )}

                    {bgType === 'gradient' && (
                      <div className="flex flex-wrap items-center gap-4">
                        <div className="flex items-center gap-2">
                          <label className="text-sm text-gray-600 dark:text-gray-300">Cor 1</label>
                          <input
                            type="color"
                            value={normalizedBg.gradientFrom || '#dc2626'}
                            onChange={(e) => updateNavBackground({ gradientFrom: e.target.value })}
                            className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <label className="text-sm text-gray-600 dark:text-gray-300">Cor 2</label>
                          <input
                            type="color"
                            value={normalizedBg.gradientTo || '#f97316'}
                            onChange={(e) => updateNavBackground({ gradientTo: e.target.value })}
                            className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                          />
                        </div>
                      </div>
                    )}

                    <div className="space-y-3 rounded-lg border border-gray-200 p-3 bg-gray-50/60 dark:bg-gray-900/40 dark:border-gray-800">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <label className="text-sm font-semibold text-gray-700 dark:text-gray-200 sm:w-72">Conteúdo dos botões da navegação</label>
                        <select
                          value={navContentMode}
                          onChange={(e) => updateNavBackground({ contentMode: e.target.value })}
                          className="w-full sm:w-72 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        >
                          <option value="both">Ícone + texto</option>
                          <option value="text_only">Somente texto</option>
                          <option value="icon_only">Somente ícone</option>
                        </select>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <label className="text-sm font-semibold text-gray-700 dark:text-gray-200 sm:w-72">Tamanho do ícone dos botões (px)</label>
                        <div className="w-full sm:w-72">
                          <input
                            type="range"
                            min="20"
                            max="64"
                            step="1"
                            value={navIconSize}
                            onChange={(e) => {
                              const nextValue = Math.max(20, Math.min(64, Number(e.target.value) || 40));
                              updateNavBackground({ iconSize: nextValue });
                              setNavIconSizeDraft(String(nextValue));
                            }}
                            className="w-full accent-theme-primary"
                          />
                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{navIconSize}px</p>
                        </div>
                        <input
                          type="number"
                          min="20"
                          max="64"
                          step="1"
                          value={navIconSizeDraft}
                          onChange={(e) => setNavIconSizeDraft(e.target.value)}
                          onBlur={commitNavIconSizeDraft}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') e.currentTarget.blur();
                          }}
                          className="w-20 p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        />
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <label className="text-sm font-semibold text-gray-700 dark:text-gray-200 sm:w-72">Tamanho do texto dos botões (px)</label>
                        <div className="w-full sm:w-72">
                          <input
                            type="range"
                            min="9"
                            max="24"
                            step="1"
                            value={navTextSize}
                            onChange={(e) => {
                              const nextValue = Math.max(9, Math.min(24, Number(e.target.value) || 11));
                              updateNavBackground({ textSize: nextValue });
                              setNavTextSizeDraft(String(nextValue));
                            }}
                            className="w-full accent-theme-primary"
                          />
                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{navTextSize}px</p>
                        </div>
                        <input
                          type="number"
                          min="9"
                          max="24"
                          step="1"
                          value={navTextSizeDraft}
                          onChange={(e) => setNavTextSizeDraft(e.target.value)}
                          onBlur={commitNavTextSizeDraft}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') e.currentTarget.blur();
                          }}
                          className="w-20 p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        />
                      </div>

                      <div className="grid md:grid-cols-2 gap-4">
                        <div className="flex items-center gap-3">
                          <label className="text-sm font-semibold text-gray-700 dark:text-gray-200 sm:w-40">Cor padrão do texto</label>
                          <input
                            type="color"
                            value={navTextColor}
                            onChange={(e) => updateNavBackground({ textColor: e.target.value })}
                            className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                          />
                        </div>
                        <div className="flex items-center gap-3">
                          <label className="text-sm font-semibold text-gray-700 dark:text-gray-200 sm:w-40">Cor do texto no hover</label>
                          <input
                            type="color"
                            value={navTextHoverColor}
                            onChange={(e) => updateNavBackground({ textHoverColor: e.target.value })}
                            className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                          />
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <label className="text-sm font-semibold text-gray-700 dark:text-gray-200 sm:w-72">Altura da barra de navegação (px)</label>
                        <div className="w-full sm:w-72">
                          <input
                            type="range"
                            min="40"
                            max="180"
                            step="1"
                            value={navHeightPx}
                            onChange={(e) => {
                              const nextValue = Math.max(40, Math.min(180, Number(e.target.value) || 96));
                              updateNavBackground({ heightPx: nextValue });
                              setNavHeightDraft(String(nextValue));
                            }}
                            className="w-full accent-theme-primary"
                          />
                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{navHeightPx}px</p>
                        </div>
                        <input
                          type="number"
                          min="40"
                          max="180"
                          step="1"
                          value={navHeightDraft}
                          onChange={(e) => setNavHeightDraft(e.target.value)}
                          onBlur={commitNavHeightDraft}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') e.currentTarget.blur();
                          }}
                          className="w-20 p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        />
                      </div>

                      <div className="pt-3 border-t border-gray-200 dark:border-gray-800">
                        <p className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3">Efeitos visuais dos botões</p>
                        <div className="space-y-4 p-4 bg-white rounded-lg border border-gray-200 dark:bg-gray-950/40 dark:border-gray-800">
                          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                            <label className="text-sm text-gray-600 dark:text-gray-300 w-24">Estilo</label>
                            <select
                              value={homeButtonsEffects.variant || 'classic'}
                              onChange={(e) => updateHomeButtonsEffects({ variant: e.target.value })}
                              className="w-full sm:w-64 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                            >
                              <option value="classic">Clássico</option>
                              <option value="soft">Suave</option>
                              <option value="none">Desativado</option>
                            </select>
                          </div>

                          <div className="grid md:grid-cols-3 gap-4">
                            <div className="flex items-center gap-3">
                              <label className="text-sm text-gray-600 dark:text-gray-300">Shimmer</label>
                              <input
                                type="color"
                                value={homeButtonsEffects.shimmerColor || '#ffffff'}
                                onChange={(e) => updateHomeButtonsEffects({ shimmerColor: e.target.value })}
                                className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                              />
                            </div>
                            <div className="flex items-center gap-3">
                              <label className="text-sm text-gray-600 dark:text-gray-300">Borda</label>
                              <input
                                type="color"
                                value={homeButtonsEffects.borderColor || '#facc15'}
                                onChange={(e) => updateHomeButtonsEffects({ borderColor: e.target.value })}
                                disabled={homeButtonsEffects.disableBorder}
                                className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer disabled:opacity-50"
                              />
                              <label className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                                <input
                                  type="checkbox"
                                  checked={homeButtonsEffects.disableBorder || false}
                                  onChange={(e) => updateHomeButtonsEffects({ disableBorder: e.target.checked })}
                                  className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer"
                                />
                                Desativar
                              </label>
                            </div>
                            <div className="flex items-center gap-3">
                              <label className="text-sm text-gray-600 dark:text-gray-300">Glow</label>
                              <input
                                type="color"
                                value={homeButtonsEffects.glowColor || '#f59e0b'}
                                onChange={(e) => updateHomeButtonsEffects({ glowColor: e.target.value })}
                                className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                              />
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-4">
                            <label className="text-sm text-gray-600 dark:text-gray-300">Intensidade</label>
                            <input
                              type="range"
                              min="0"
                              max="100"
                              step="1"
                              value={homeButtonsEffectsIntensity}
                              onChange={(e) => updateHomeButtonsEffects({ intensity: Number(e.target.value) })}
                              className="w-40 accent-theme-primary"
                            />
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="1"
                              value={homeButtonsEffectsIntensity}
                              onChange={(e) => updateHomeButtonsEffects({ intensity: Number(e.target.value) })}
                              className="w-24 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="pt-4 border-t dark:border-gray-800">
                <div className="flex items-center justify-between mb-4">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200">Frizo (Divisor)</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={formData.headerFrieze?.enabled !== false}
                      onChange={(e) => setFormData(prev => ({ ...prev, headerFrieze: { ...prev.headerFrieze, enabled: e.target.checked } }))}
                      className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer"
                    />
                    <span className="text-sm text-gray-600 dark:text-gray-400">Exibir</span>
                  </div>
                </div>
                
                {(formData.headerFrieze?.enabled !== false) && (
                  <div className="space-y-4 p-4 bg-gray-50 rounded-lg dark:bg-gray-800/50 border dark:border-gray-800">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <label className="text-sm text-gray-600 dark:text-gray-400 w-24">Tipo</label>
                        <select
                          value={formData.headerFrieze?.type || 'gradient'}
                          onChange={(e) => setFormData(prev => ({ ...prev, headerFrieze: { ...prev.headerFrieze, type: e.target.value } }))}
                          className="w-full sm:w-64 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        >
                          <option value="solid">Cor sólida</option>
                          <option value="gradient">Gradiente</option>
                        </select>
                      </div>

                      {formData.headerFrieze?.type === 'solid' && (
                        <div className="flex items-center gap-4">
                          <label className="text-sm text-gray-600 dark:text-gray-300 w-24">Cor</label>
                          <input
                            type="color"
                            value={formData.headerFrieze?.solid || '#d97706'}
                            onChange={(e) => setFormData(prev => ({ ...prev, headerFrieze: { ...prev.headerFrieze, solid: e.target.value } }))}
                            className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                          />
                        </div>
                      )}

                      {(formData.headerFrieze?.type === 'gradient' || !formData.headerFrieze?.type) && (
                        <div className="flex flex-wrap items-center gap-4">
                          <div className="flex items-center gap-2">
                            <label className="text-sm text-gray-600 dark:text-gray-300">Cor Inicial</label>
                            <input
                              type="color"
                              value={formData.headerFrieze?.gradientFrom || '#d97706'}
                              onChange={(e) => setFormData(prev => ({ ...prev, headerFrieze: { ...prev.headerFrieze, gradientFrom: e.target.value } }))}
                              className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <label className="text-sm text-gray-600 dark:text-gray-300">Cor Final</label>
                            <input
                              type="color"
                              value={formData.headerFrieze?.gradientTo || '#fcd34d'}
                              onChange={(e) => setFormData(prev => ({ ...prev, headerFrieze: { ...prev.headerFrieze, gradientTo: e.target.value } }))}
                              className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                            />
                          </div>
                        </div>
                      )}

                      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mt-4 border-t pt-4 border-gray-200 dark:border-gray-700">
                        <label className="text-sm text-gray-600 dark:text-gray-400 w-24">Espessura</label>
                        <div className="flex items-center gap-4 flex-1">
                          <input
                            type="range"
                            min="1"
                            max="20"
                            step="1"
                            value={formData.headerFrieze?.height || 4}
                            onChange={(e) => setFormData(prev => ({ ...prev, headerFrieze: { ...prev.headerFrieze, ...prev.headerFrieze, height: Number(e.target.value) } }))}
                            className="w-full max-w-[200px] accent-theme-primary cursor-pointer"
                          />
                          <span className="text-sm font-medium text-gray-700 dark:text-gray-300 w-12 text-center bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded px-2 py-1">
                            {formData.headerFrieze?.height || 4}px
                          </span>
                        </div>
                      </div>
                  </div>
                )}
              </div>
            </div>

            {/* Card 2: Itens */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <div className="flex items-center justify-between border-b pb-4 dark:border-gray-800">
                  <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100">Itens de Navegação</h3>
                  <Button type="button" onClick={handleNavAddItem} size="sm" className="bg-theme-primary hover:bg-theme-primary/90 text-theme-primary-foreground shadow-lg shadow-theme-primary/20">
                      <Plus className="w-4 h-4 mr-2" />
                      Adicionar Item
                  </Button>
              </div>

              <HorizontalDragScrollArea className="custom-scrollbar">
                <div className="space-y-4 min-w-[700px]">
                    {formData.navItems.map((item, index) => (
                      <div key={index} className="flex gap-4 items-start bg-gray-50 p-4 rounded-xl dark:bg-gray-950">
                          <div className="w-1/4">
                              <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Ícone (Upload)</label>
                              <div className="flex items-center gap-2">
                                  <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-[11px] font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/5 to-white text-theme-primary-dark dark:from-theme-primary-dark/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark/30 ${navIconUploading[index] ? 'opacity-60 pointer-events-none' : 'hover:from-theme-primary/10 hover:to-white hover:border-theme-primary/30 dark:hover:from-theme-primary-dark/30 dark:hover:to-gray-900'}`}>
                                      <Upload className="w-3.5 h-3.5" />
                                      Selecionar
                                      <input
                                          type="file"
                                          accept="image/*"
                                          className="hidden"
                                          onChange={(e) => handleNavIconUpload(index, e)}
                                      />
                                  </label>
                                  {item.icon ? (
                                      <Button
                                          type="button"
                                          variant="ghost"
                                          size="icon"
                                          onClick={() => setConfirmDelete({ type: 'navIcon', index })}
                                          className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                                      >
                                          <X className="w-3.5 h-3.5" />
                                      </Button>
                                  ) : null}
                              </div>
                              {item.icon && isIconUrl(item.icon) && (
                                  <div className="mt-2 h-16 w-16 rounded-lg border bg-white flex items-center justify-center dark:bg-gray-900 dark:border-gray-800">
                                      <img
                                          src={resolveImageUrl(item.icon)}
                                          alt={item.label || 'Ícone'}
                                          className="max-h-full max-w-full object-contain"
                                      />
                                  </div>
                              )}
                          </div>
                          <div className="flex-1">
                              <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Texto (Label)</label>
                              <textarea
                                  value={item.label || ''}
                                  onChange={(e) => handleNavItemChange(index, 'label', e.target.value)}
                                  className="w-full p-2 border rounded-lg text-sm h-[38px] resize-none overflow-hidden focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                  placeholder="BRINQUEDOS"
                                  rows={1}
                              />
                          </div>
                          <div className="w-1/4">
                              <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Categoria</label>
                              <select
                                  value={item.id || ''}
                                  onChange={(e) => handleNavItemChange(index, 'id', e.target.value)}
                                  className="w-full p-2 border rounded-lg text-sm focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                              >
                                  <option value="">Selecione...</option>
                                  {(categories || []).map((cat) => (
                                      <option key={cat.id} value={String(cat.slug ?? cat.id)}>
                                          {cat.name}
                                      </option>
                                  ))}
                              </select>
                          </div>
                          <div className="w-20">
                              <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Posição</label>
                              <select
                                  value={item.order || (index + 1)}
                                  onChange={(e) => handleNavItemChange(index, 'order', parseInt(e.target.value))}
                                  className="w-full p-2 border rounded-lg text-sm font-bold text-gray-700 focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-200"
                              >
                                  {Array.from({ length: Math.max(1, formData.navItems.length) }, (_, i) => i + 1).map(num => (
                                      <option key={num} value={num}>{num}</option>
                                  ))}
                              </select>
                          </div>
                          <div className="w-28">
                              <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Exibir</label>
                              <label className="flex h-[42px] items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200">
                                  <input
                                      type="checkbox"
                                      checked={item.enabled !== false}
                                      onChange={(e) => handleNavItemChange(index, 'enabled', e.target.checked)}
                                      className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                                  />
                                  Visível
                              </label>
                          </div>
                          <div className="pt-6">
                              <Button 
                                  type="button" 
                                  variant="ghost" 
                                  size="icon"
                                  onClick={() => setConfirmDelete({ type: 'navItem', index })}
                                  className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                              >
                                  <Trash2 className="w-4 h-4" />
                              </Button>
                          </div>
                      </div>
                  ))}
                  {formData.navItems.length === 0 && (
                      <p className="text-center text-gray-400 py-4 italic dark:text-gray-500">Nenhum item na navegação.</p>
                  )}
                </div>
              </HorizontalDragScrollArea>
            </div>

          </motion.div>
        );

      case 'topbar':
        return (
          <motion.div 
            key="topbar"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="flex justify-end">
              <Button onClick={saveTopBarSettings} size="lg" className="bg-theme-primary hover:bg-theme-primary-dark text-theme-primary-foreground shadow-lg shadow-theme-primary/20">
                <Save className="w-5 h-5 mr-2" />
                Salvar Barra de Avisos
              </Button>
            </div>

            {/* Card 1: Configurações Gerais */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-4 dark:text-gray-100 dark:border-gray-800">Configurações Gerais</h3>
              
              <label className="flex items-center gap-3 text-sm text-gray-700 dark:text-gray-200">
                <input
                  type="checkbox"
                  checked={formData.topBarEnabled !== false}
                  onChange={(e) => setFormData({ ...formData, topBarEnabled: e.target.checked })}
                  className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary dark:border-gray-700"
                />
                Exibir barra de avisos no site
              </label>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200">
                  <input
                    type="checkbox"
                    checked={Boolean(topBarBackground.showWhenEmpty)}
                    onChange={(e) => updateTopBarBackground({ showWhenEmpty: e.target.checked })}
                    className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary dark:border-gray-700"
                  />
                  Exibir imagem mesmo sem itens
                </label>
                <div className="flex items-center gap-3">
                  <label className="text-sm text-gray-600 dark:text-gray-300">Altura da barra (px)</label>
                  <input
                    type="number"
                    min="24"
                    max="180"
                    step="1"
                    value={topBarHeight}
                    onChange={(e) => setFormData({ ...formData, topBarHeight: Number(e.target.value) })}
                    className="w-28 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Tamanho dos itens (px)</label>
                    <input
                      type="number"
                      min="10"
                      max="40"
                      step="1"
                      value={topBarItemSize}
                      onChange={(e) => setFormData({ ...formData, topBarItemSize: Number(e.target.value) })}
                      className="w-28 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Velocidade (segundos)</label>
                    <input
                      type="range"
                      min="5"
                      max="60"
                      step="1"
                      value={topBarSpeed}
                      onChange={(e) => setFormData({ ...formData, topBarSpeed: Number(e.target.value) })}
                      className="w-40 accent-theme-primary"
                    />
                    <input
                      type="number"
                      min="5"
                      max="60"
                      step="1"
                      value={topBarSpeed}
                      onChange={(e) => setFormData({ ...formData, topBarSpeed: Number(e.target.value) })}
                      className="w-24 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 p-4 space-y-3 bg-gray-50 dark:bg-gray-950/40 dark:border-gray-800">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1 dark:text-gray-200">Destino ao clicar na barra</label>
                  <select
                    value={formData.topBarLinkType || 'none'}
                    onChange={(e) => {
                      const nextLinkType = e.target.value;
                      resetTopBarTargetSelectionState();
                      setFormData((prev) => ({
                        ...prev,
                        topBarLinkType: nextLinkType,
                        topBarLinkValue: nextLinkType === prev.topBarLinkType ? prev.topBarLinkValue : ''
                      }));
                    }}
                    className="w-full p-2 border rounded-lg bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                  >
                    <option value="none">Sem redirecionamento</option>
                    <option value="category">Categoria</option>
                    <option value="page">Página do site</option>
                    <option value="showcase">Vitrine existente</option>
                    <option value="product">Produto específico</option>
                  </select>
                </div>

                {formData.topBarLinkType === 'category' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Categoria</label>
                    <select
                      value={formData.topBarLinkValue || ''}
                      onChange={(e) => setFormData((prev) => ({ ...prev, topBarLinkValue: e.target.value }))}
                      className="w-full p-2 border rounded-lg bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                    >
                      <option value="">Selecione uma categoria</option>
                      {(categories || []).map((category) => (
                        <option key={category.id} value={String(category.slug ?? category.id)}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {formData.topBarLinkType === 'page' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Página do site</label>
                    <input
                      type="text"
                      value={formData.topBarLinkValue || ''}
                      onChange={(e) => setFormData((prev) => ({ ...prev, topBarLinkValue: e.target.value }))}
                      className="w-full p-2 border rounded-lg dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                      placeholder="/fale-conosco"
                    />
                  </div>
                )}

                {formData.topBarLinkType === 'showcase' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Vitrine existente</label>
                      <select
                        value={formData.topBarLinkValue || ''}
                        onChange={(e) => setFormData((prev) => ({ ...prev, topBarLinkValue: e.target.value }))}
                        className="w-full p-2 border rounded-lg bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                      >
                        <option value="">Selecione uma vitrine</option>
                        {showcaseOptions.map((showcase) => (
                          <option key={showcase.id} value={showcase.id}>
                            {showcase.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    {selectedTopBarTargetShowcase ? (
                      <div className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs text-indigo-700 dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-indigo-200">
                        Vitrine selecionada: <strong>{selectedTopBarTargetShowcase.name}</strong>
                      </div>
                    ) : (
                      <div className="rounded-lg border border-dashed border-gray-200 px-3 py-2 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
                        Selecione uma vitrine cadastrada para usar como destino da barra.
                      </div>
                    )}
                  </div>
                )}

                {formData.topBarLinkType === 'product' && (
                  <div className="space-y-3">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Produto específico</label>

                    {selectedTopBarTargetProduct ? (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-indigo-200 bg-indigo-50 p-3 dark:border-indigo-900/50 dark:bg-indigo-950/20">
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-indigo-700 dark:text-indigo-200">{selectedTopBarTargetProduct.name}</div>
                          <div className="text-xs text-indigo-600/80 dark:text-indigo-300/80">
                            {selectedTopBarTargetProduct.sku ? `SKU: ${selectedTopBarTargetProduct.sku}` : 'Sem SKU'}
                            {selectedTopBarTargetProduct.brand ? ` | ${selectedTopBarTargetProduct.brand}` : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, topBarLinkValue: '' }))}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-900/20"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Limpar
                        </button>
                      </div>
                    ) : null}

                    <div className="rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950/60">
                      <button
                        type="button"
                        onClick={() => setIsTopBarTargetProductPanelOpen((prev) => !prev)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                      >
                        <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                          Produto da barra ({selectedTopBarTargetProduct ? '1 selecionado' : '0 selecionados'})
                        </span>
                        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                          {isTopBarTargetProductPanelOpen ? 'Ocultar' : 'Mostrar'}
                        </span>
                      </button>

                      {isTopBarTargetProductPanelOpen ? (
                        <div className="border-t border-gray-200 p-3 dark:border-gray-800">
                          <div className="grid grid-cols-1 gap-3 md:grid-cols-3 mb-3">
                            <div className="relative">
                              <input
                                type="text"
                                value={topBarTargetProductSearch}
                                onChange={(e) => setTopBarTargetProductSearch(e.target.value)}
                                placeholder="Buscar por nome, SKU ou marca"
                                className="w-full rounded-lg border p-2 pr-9 text-sm dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                              />
                              {topBarTargetProductSearch ? (
                                <button
                                  type="button"
                                  onClick={() => setTopBarTargetProductSearch('')}
                                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800 dark:hover:text-gray-200"
                                  aria-label="Limpar busca de produto da barra"
                                  title="Limpar"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              ) : null}
                            </div>
                            <select
                              value={topBarTargetProductCategoryFilter}
                              onChange={(e) => setTopBarTargetProductCategoryFilter(e.target.value)}
                              className="w-full rounded-lg border p-2 text-sm bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            >
                              <option value="">Todas as categorias</option>
                              {topBarProductCategoryOptions.map((category) => (
                                <option key={category} value={category}>{category}</option>
                              ))}
                            </select>
                            <select
                              value={topBarTargetProductBrandFilter}
                              onChange={(e) => setTopBarTargetProductBrandFilter(e.target.value)}
                              className="w-full rounded-lg border p-2 text-sm bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            >
                              <option value="">Todas as marcas</option>
                              {topBarProductBrandOptions.map((brand) => (
                                <option key={brand} value={brand}>{brand}</option>
                              ))}
                            </select>
                          </div>

                          <HorizontalDragScrollArea className="custom-scrollbar">
                            <div className="min-w-[720px] overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800">
                              <table className="min-w-full text-sm">
                                <thead className="bg-gray-100 dark:bg-gray-900/80">
                                  <tr className="text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                                    <th className="p-4 w-10">Sel.</th>
                                    <th className="p-4">Produto</th>
                                    <th className="p-4">Categoria</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                  {filteredTopBarTargetProducts.length > 0 ? filteredTopBarTargetProducts.map((product) => {
                                    const selected = String(formData.topBarLinkValue || '') === String(product.id);
                                    return (
                                      <tr key={product.id} className="hover:bg-gray-50 dark:hover:bg-gray-900/60">
                                        <td className="p-4 w-10">
                                          <input
                                            type="checkbox"
                                            checked={selected}
                                            onChange={(e) => setFormData((prev) => ({ ...prev, topBarLinkValue: e.target.checked ? String(product.id) : '' }))}
                                            className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer dark:border-gray-700 dark:bg-gray-900"
                                          />
                                        </td>
                                        <td className="p-4">
                                          <div className="flex items-center gap-3">
                                            <div className="w-12 h-12 bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center dark:bg-gray-800">
                                              {product.imageThumb ? (
                                                <img
                                                  src={resolveImageUrl(product.imageThumb)}
                                                  alt={product.name}
                                                  className="w-full h-full object-cover"
                                                  loading="lazy"
                                                />
                                              ) : (
                                                <Package className="w-4 h-4 text-gray-400" />
                                              )}
                                            </div>
                                            <div className="min-w-0">
                                              <div className="text-sm font-semibold text-gray-800 truncate dark:text-gray-100">{product.name}</div>
                                              <div className="text-xs text-gray-500 truncate dark:text-gray-400">
                                                {product.sku ? `SKU: ${product.sku}` : 'Sem SKU'}
                                                {product.brand ? ` | ${product.brand}` : ''}
                                                {!product.isActive ? ' | Inativo' : ''}
                                              </div>
                                            </div>
                                          </div>
                                        </td>
                                        <td className="p-4 text-sm text-gray-600 dark:text-gray-300">{product.category || '-'}</td>
                                      </tr>
                                    );
                                  }) : (
                                    <tr>
                                      <td colSpan="3" className="p-4 text-center text-sm text-gray-500 dark:text-gray-400">
                                        Nenhum produto encontrado com os filtros informados.
                                      </td>
                                    </tr>
                                  )}
                                </tbody>
                              </table>
                            </div>
                          </HorizontalDragScrollArea>
                        </div>
                      ) : null}
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-gray-100 p-4 space-y-4 dark:border-gray-800">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">Fundo da barra de avisos</label>
                  <select
                    value={topBarBackgroundType}
                    onChange={(e) => updateTopBarBackground({ type: e.target.value })}
                    className="w-full sm:w-64 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                  >
                    <option value="image">Imagem</option>
                    <option value="avif">Arquivo AVIF</option>
                    <option value="solid">Cor sólida</option>
                    <option value="gradient">Gradiente</option>
                  </select>
                </div>

                {(topBarBackgroundType === 'image' || topBarBackgroundType === 'avif') && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <label className="inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/5 to-white text-theme-primary-dark dark:from-theme-primary-dark/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark/30 hover:from-theme-primary/10 hover:to-white hover:border-theme-primary/30 dark:hover:from-theme-primary-dark/30 dark:hover:to-gray-900">
                        <Upload className="w-3.5 h-3.5" />
                        {topBarBackgroundUploading ? 'Enviando...' : 'Selecionar'}
                        <input
                          type="file"
                          accept="image/*,.avif,image/avif"
                          className="hidden"
                          onChange={handleTopBarBackgroundUpload}
                          disabled={topBarBackgroundUploading}
                        />
                      </label>
                      {topBarBackground.image && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={handleTopBarBackgroundRemove}
                          className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                        >
                          <X className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                    {topBarBackground.image ? (
                      <div
                        className="mt-2 p-4 rounded-lg flex justify-center h-24 items-center bg-center"
                        style={{
                          backgroundImage: `url(${resolveImageUrl(topBarBackground.image)})`,
                          backgroundSize: topBarBackgroundFit,
                          backgroundRepeat: 'no-repeat'
                        }}
                      />
                    ) : (
                      <p className="text-xs text-gray-500 dark:text-gray-400">Sem imagem principal. Você pode usar apenas os slides abaixo.</p>
                    )}
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="text-xs text-gray-600 dark:text-gray-300">Enquadramento da imagem (proporção)</label>
                      <select
                        value={topBarBackgroundFit}
                        onChange={(e) => updateTopBarBackground({ backgroundFit: e.target.value })}
                        className="w-full sm:w-64 p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                      >
                        <option value="cover">Preencher (pode cortar)</option>
                        <option value="contain">Enquadrar (sem cortar)</option>
                        <option value="auto">Original (automático)</option>
                      </select>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="text-xs text-gray-600 dark:text-gray-300">Escala fina da imagem (%)</label>
                      <input
                        type="range"
                        min="50"
                        max="200"
                        step="1"
                        value={topBarBackgroundScale}
                        onChange={(e) => {
                          const nextScale = Number(e.target.value);
                          updateTopBarBackground({ backgroundScale: nextScale });
                          setTopBarScaleDraft(String(nextScale));
                        }}
                        className="w-full sm:w-56"
                      />
                      <input
                        type="number"
                        min="50"
                        max="200"
                        step="1"
                        value={topBarScaleDraft}
                        onChange={(e) => setTopBarScaleDraft(e.target.value)}
                        onBlur={commitTopBarScaleDraft}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') e.currentTarget.blur();
                        }}
                        className="w-20 p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                      />
                    </div>
                    <div className="space-y-2 rounded-lg border border-gray-200 p-3 dark:border-gray-800">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                        <input
                          type="checkbox"
                          checked={topBarScaleByViewport}
                          onChange={(e) => updateTopBarBackground({ scaleByViewport: e.target.checked })}
                          className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                        />
                        Escalar somente at&eacute; determinada largura da tela
                      </label>
                      {topBarScaleByViewport ? (
                        <div className="flex flex-wrap items-center gap-3">
                          <label className="text-xs text-gray-600 dark:text-gray-300">Escalar at&eacute; (max-width px)</label>
                          <input
                            type="number"
                            min="360"
                            max="3840"
                            step="1"
                            value={topBarScaleViewportDraft}
                            onChange={(e) => setTopBarScaleViewportDraft(e.target.value)}
                            onBlur={commitTopBarScaleViewportDraft}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') e.currentTarget.blur();
                            }}
                            className="w-24 p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                          />
                        </div>
                      ) : null}
                    </div>
                    <div className="pt-1 border-t border-gray-200 dark:border-gray-800 space-y-2">
                      <p className="text-xs font-semibold text-gray-600 dark:text-gray-300">Arquivo para telas menores (opcional)</p>
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="text-xs text-gray-600 dark:text-gray-300">Aplicar em telas at&eacute; (max-width px)</label>
                        <input
                          type="number"
                          min="360"
                          max="1920"
                          step="1"
                          value={topBarBreakpointDraft}
                          onChange={(e) => setTopBarBreakpointDraft(e.target.value)}
                          onBlur={commitTopBarBreakpointDraft}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') e.currentTarget.blur();
                          }}
                          className="w-24 p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        />
                      </div>
                      <div className="flex items-center gap-3">
                        <label className="inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/5 to-white text-theme-primary-dark dark:from-theme-primary-dark/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark/30 hover:from-theme-primary/10 hover:to-white hover:border-theme-primary/30 dark:hover:from-theme-primary-dark/30 dark:hover:to-gray-900">
                          <Upload className="w-3.5 h-3.5" />
                          {topBarBackgroundMobileUploading ? 'Enviando...' : 'Selecionar'}
                          <input
                            type="file"
                            accept="image/*,.avif,image/avif"
                            className="hidden"
                            onChange={handleTopBarBackgroundMobileUpload}
                            disabled={topBarBackgroundMobileUploading}
                          />
                        </label>
                        {topBarBackground.mobileImage ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={handleTopBarBackgroundMobileRemove}
                            className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                          >
                            <X className="w-3.5 h-3.5" />
                          </Button>
                        ) : null}
                      </div>
                      {topBarBackground.mobileImage ? (
                        <div
                          className="mt-2 p-4 rounded-lg flex justify-center h-24 items-center bg-center"
                          style={{
                            backgroundImage: `url(${resolveImageUrl(topBarBackground.mobileImage)})`,
                            backgroundSize: topBarBackgroundFit,
                            backgroundRepeat: 'no-repeat'
                          }}
                        />
                      ) : (
                        <p className="text-xs text-gray-500 dark:text-gray-400">Se vazio, usa o arquivo principal automaticamente.</p>
                      )}
                    </div>

                    <div className="rounded-lg border border-gray-200 p-3 space-y-3 dark:border-gray-800">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-gray-600 dark:text-gray-300">Carrossel de imagens da barra</p>
                        <Button type="button" onClick={handleAddTopBarSlide} size="sm" className="bg-theme-primary hover:bg-theme-primary/90 text-theme-primary-foreground shadow-lg shadow-theme-primary/20">
                          <Plus className="w-4 h-4 mr-2" />
                          Adicionar imagem
                        </Button>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="text-xs text-gray-600 dark:text-gray-300">Tempo entre imagens (segundos)</label>
                        <input
                          type="number"
                          min="2"
                          max="60"
                          step="1"
                          value={Number.isFinite(Number(topBarBackground.slideInterval)) ? Number(topBarBackground.slideInterval) : 6}
                          onChange={(e) => updateTopBarBackground({ slideInterval: Number(e.target.value) })}
                          className="w-20 p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        />
                      </div>
                      <div className="space-y-3">
                        {topBarSlides.map((slide, slideIndex) => (
                          <div key={`topbar-slide-${slideIndex}`} className="rounded-lg border border-gray-200 p-3 bg-white dark:bg-gray-950 dark:border-gray-800">
                            <div className="flex items-center gap-2 mb-2">
                              <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-[11px] font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/5 to-white text-theme-primary-dark dark:from-theme-primary-dark/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark/30 ${topBarSlideUploading[slideIndex] ? 'opacity-60 pointer-events-none' : 'hover:from-theme-primary/10 hover:to-white hover:border-theme-primary/30 dark:hover:from-theme-primary-dark/30 dark:hover:to-gray-900'}`}>
                                <Upload className="w-3.5 h-3.5" />
                                {topBarSlideUploading[slideIndex] ? 'Enviando...' : 'Selecionar imagem'}
                                <input
                                  type="file"
                                  accept="image/*,.avif,image/avif"
                                  className="hidden"
                                  onChange={(e) => handleTopBarSlideUpload(slideIndex, e)}
                                />
                              </label>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => handleRemoveTopBarSlide(slideIndex)}
                                className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                            {slide?.image ? (
                              <div className="mb-2 h-20 rounded-md bg-cover bg-center border border-gray-100 dark:border-gray-800" style={{ backgroundImage: `url(${resolveImageUrl(slide.image)})` }} />
                            ) : null}
                            <label className="block text-[11px] font-semibold text-gray-500 mb-1 dark:text-gray-400">Link da imagem (opcional)</label>
                            <input
                              type="text"
                              value={slide?.link || ''}
                              onChange={(e) => handleTopBarSlideChange(slideIndex, 'link', e.target.value)}
                              placeholder="/vitrine/seu-slug ou https://..."
                              className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                            />
                          </div>
                        ))}
                        {topBarSlides.length === 0 ? (
                          <p className="text-xs text-gray-500 dark:text-gray-400">Nenhum slide adicionado. A barra usará a imagem principal.</p>
                        ) : null}
                      </div>
                    </div>
                  </div>
                )}

                {topBarBackgroundType === 'solid' && (
                  <div className="flex items-center gap-4">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Cor</label>
                    <input
                      type="color"
                      value={topBarBackground.solid || '#dc2626'}
                      onChange={(e) => updateTopBarBackground({ solid: e.target.value })}
                      className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                    />
                  </div>
                )}

                {topBarBackgroundType === 'gradient' && (
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-2">
                      <label className="text-sm text-gray-600 dark:text-gray-300">Cor 1</label>
                      <input
                        type="color"
                        value={topBarBackground.gradientFrom || '#dc2626'}
                        onChange={(e) => updateTopBarBackground({ gradientFrom: e.target.value })}
                        className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="text-sm text-gray-600 dark:text-gray-300">Cor 2</label>
                      <input
                        type="color"
                        value={topBarBackground.gradientTo || '#f97316'}
                        onChange={(e) => updateTopBarBackground({ gradientTo: e.target.value })}
                        className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                      />
                    </div>
                  </div>
                )}

                <div className="rounded-lg border border-gray-200 p-3 space-y-3 dark:border-gray-800">
                  <p className="text-xs font-bold text-gray-600 dark:text-gray-300">Texto da barra de avisos</p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1 dark:text-gray-400">Fonte</label>
                      <select
                        value={topBarTextStyle.fontFamily}
                        onChange={(e) => setFormData({ ...formData, topBarTextStyle: { ...topBarTextStyle, fontFamily: e.target.value } })}
                        className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                      >
                        <option value='"DM Sans", sans-serif'>DM Sans</option>
                        <option value='"Arial", sans-serif'>Arial</option>
                        <option value='"Georgia", serif'>Georgia</option>
                        <option value='"Times New Roman", serif'>Times New Roman</option>
                        <option value='"Montserrat", sans-serif'>Montserrat</option>
                        <option value='"Poppins", sans-serif'>Poppins</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1 dark:text-gray-400">Tamanho da fonte (px)</label>
                      <input
                        type="number"
                        min="10"
                        max="30"
                        step="1"
                        value={topBarTextStyle.fontSize}
                        onChange={(e) => setFormData({ ...formData, topBarTextStyle: { ...topBarTextStyle, fontSize: Number(e.target.value) } })}
                        className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1 dark:text-gray-400">Cor da fonte</label>
                      <input
                        type="color"
                        value={topBarTextColor}
                        onChange={(e) => setFormData({ ...formData, topBarTextStyle: { ...topBarTextStyle, color: e.target.value }, topBarTextColor: e.target.value })}
                        className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                      <input
                        type="checkbox"
                        checked={Number(topBarTextStyle.fontWeight) >= 700}
                        onChange={(e) => setFormData({ ...formData, topBarTextStyle: { ...topBarTextStyle, fontWeight: e.target.checked ? 700 : 400 } })}
                        className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                      />
                      Negrito
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                      <input
                        type="checkbox"
                        checked={Boolean(topBarTextStyle.italic)}
                        onChange={(e) => setFormData({ ...formData, topBarTextStyle: { ...topBarTextStyle, italic: e.target.checked } })}
                        className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                      />
                      Itálico
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                      <input
                        type="checkbox"
                        checked={topBarTextStyle.uppercase !== false}
                        onChange={(e) => setFormData({ ...formData, topBarTextStyle: { ...topBarTextStyle, uppercase: e.target.checked } })}
                        className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                      />
                      Maiúsculas
                    </label>
                  </div>
                </div>

                <div
                  className="rounded-lg border border-gray-200 dark:border-gray-800 flex items-center justify-center relative overflow-hidden"
                  style={{
                    ...topBarBackgroundPreviewStyle,
                    color: topBarTextColor,
                    minHeight: `${topBarHeight}px`,
                    fontFamily: topBarTextStyle.fontFamily,
                    fontSize: `${Math.max(10, Math.min(30, Number(topBarTextStyle.fontSize) || 12))}px`,
                    fontWeight: Number(topBarTextStyle.fontWeight) >= 700 ? 700 : 400,
                    fontStyle: topBarTextStyle.italic ? 'italic' : 'normal',
                    textTransform: topBarTextStyle.uppercase !== false ? 'uppercase' : 'none'
                  }}
                >
                  {topBarBackgroundPreviewLayerStyle ? (
                    <div
                      className="absolute top-0 bottom-0 pointer-events-none"
                      style={topBarBackgroundPreviewLayerStyle}
                    />
                  ) : null}
                  Texto da barra
                </div>
              </div>
            </div>
            
            {/* Card 2: Itens da Barra */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <div className="flex items-center justify-between border-b pb-4 dark:border-gray-800">
                  <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100">Itens da Barra</h3>
                  <Button type="button" onClick={handleAddItem} size="sm" className="bg-theme-primary hover:bg-theme-primary/90 text-theme-primary-foreground shadow-lg shadow-theme-primary/20">
                      <Plus className="w-4 h-4 mr-2" />
                      Adicionar Item
                  </Button>
              </div>

              <HorizontalDragScrollArea className="custom-scrollbar">
                <div className="space-y-4 min-w-[700px]">
                  {formData.topBarItems.map((item, index) => {
                      const iconType = item.iconType || (isIconUrl(item.iconUrl) || isIconUrl(item.icon) ? 'custom' : 'lucide');
                      const iconColor = item.iconColor || '#facc15';
                      const linkType = item.linkType || 'none';
                      const selectedTopBarProduct = productOptions.find((product) => product.id === String(item.linkValue || '')) || null;
                      const selectedTopBarShowcase = showcaseOptions.find((showcase) => showcase.id === String(item.linkValue || '')) || null;
                      const filteredTopBarProducts = getFilteredTopBarProducts(index);
                      const isProductPanelOpen = Boolean(topBarProductPanelOpen[index]);
                      return (
                          <div key={index} className="flex gap-4 items-start bg-gray-50 p-4 rounded-xl dark:bg-gray-950">
                              <div className="flex-1 space-y-3">
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                      <div>
                                          <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Tipo de ícone</label>
                                          <select
                                              value={iconType}
                                              onChange={(e) => {
                                                  const nextType = e.target.value;
                                                  const nextItems = [...formData.topBarItems];
                                                  nextItems[index] = {
                                                      ...nextItems[index],
                                                      iconType: nextType,
                                                      iconUrl: nextType === 'lucide' ? '' : nextItems[index]?.iconUrl
                                                  };
                                                  setFormData({ ...formData, topBarItems: nextItems });
                                              }}
                                              className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                          >
                                              <option value="lucide">Padrão</option>
                                              <option value="custom">Personalizado</option>
                                          </select>
                                      </div>
                                      <div>
                                          <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Ícone</label>
                                          {iconType === 'lucide' ? (
                                              <select 
                                                  value={item.icon || ''}
                                                  onChange={(e) => handleItemChange(index, 'icon', e.target.value)}
                                                  className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                              >
                                                  {ICON_OPTIONS.map(opt => (
                                                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                                                  ))}
                                              </select>
                                          ) : (
                                              <div className="flex items-center gap-3">
                                                  <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-[11px] font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/5 to-white text-theme-primary-dark dark:from-theme-primary-dark/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark/30 ${topBarIconUploading[index] ? 'opacity-60 pointer-events-none' : 'hover:from-theme-primary/10 hover:to-white hover:border-theme-primary/30 dark:hover:from-theme-primary-dark/30 dark:hover:to-gray-900'}`}>
                                                      <Upload className="w-3.5 h-3.5" />
                                                      {topBarIconUploading[index] ? 'Enviando...' : 'Selecionar'}
                                                      <input
                                                          type="file"
                                                          accept="image/*,.avif,image/avif"
                                                          className="hidden"
                                                          onChange={(e) => handleTopBarIconUpload(index, e)}
                                                      />
                                                  </label>
                                                  {item.iconUrl ? (
                                                      <Button
                                                          type="button"
                                                          variant="ghost"
                                                          size="icon"
                                                          onClick={() => setConfirmDelete({ type: 'topBarIcon', index })}
                                                          className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                                                      >
                                                          <X className="w-3.5 h-3.5" />
                                                      </Button>
                                                  ) : null}
                                              </div>
                                          )}
                                      </div>
                                      <div>
                                          <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Cor do ícone</label>
                                          <input
                                              type="color"
                                              value={iconColor}
                                              onChange={(e) => handleItemChange(index, 'iconColor', e.target.value)}
                                              className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                                          />
                                      </div>
                                  </div>
                                  {iconType === 'custom' && item.iconUrl && (
                                      <div className="flex items-center gap-3">
                                          <div className="h-12 w-12 rounded-lg border bg-white flex items-center justify-center dark:bg-gray-900 dark:border-gray-800">
                                              <img
                                                  src={resolveImageUrl(item.iconUrl)}
                                                  alt="Ícone personalizado"
                                                  className="h-8 w-8 object-contain"
                                              />
                                          </div>
                                      </div>
                                  )}
                                  <div>
                                      <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Texto</label>
                                      <input
                                          type="text"
                                          value={item.text || ''}
                                          onChange={(e) => handleItemChange(index, 'text', e.target.value)}
                                          className="w-full p-2 border rounded-lg text-sm focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                          placeholder="Ex: Frete Grátis..."
                                      />
                                  </div>
                                  <div className="rounded-xl border border-gray-200 p-4 space-y-3 bg-white dark:bg-gray-900 dark:border-gray-800">
                                      <div>
                                          <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Destino do aviso</label>
                                          <select
                                              value={linkType}
                                              onChange={(e) => handleTopBarItemLinkTypeChange(index, e.target.value)}
                                              className="w-full p-2 border rounded-lg bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                          >
                                              <option value="none">Sem redirecionamento</option>
                                              <option value="category">Categoria</option>
                                              <option value="page">Página do site</option>
                                              <option value="showcase">Vitrine existente</option>
                                              <option value="product">Produto específico</option>
                                          </select>
                                      </div>

                                      {linkType === 'category' && (
                                          <div>
                                              <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Categoria</label>
                                              <select
                                                  value={item.linkValue || ''}
                                                  onChange={(e) => handleItemChange(index, 'linkValue', e.target.value)}
                                                  className="w-full p-2 border rounded-lg bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                              >
                                                  <option value="">Selecione uma categoria</option>
                                                  {(categories || []).map((category) => (
                                                      <option key={category.id} value={String(category.slug ?? category.id)}>
                                                          {category.name}
                                                      </option>
                                                  ))}
                                              </select>
                                          </div>
                                      )}

                                      {linkType === 'page' && (
                                          <div>
                                              <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Página do site</label>
                                              <input
                                                  type="text"
                                                  value={item.linkValue || ''}
                                                  onChange={(e) => handleItemChange(index, 'linkValue', e.target.value)}
                                                  className="w-full p-2 border rounded-lg dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                                  placeholder="/fale-conosco"
                                              />
                                          </div>
                                      )}

                                      {linkType === 'showcase' && (
                                          <div className="space-y-3">
                                              <div>
                                                  <label className="block text-xs font-bold text-gray-500 mb-1 dark:text-gray-400">Vitrine existente</label>
                                                  <select
                                                      value={item.linkValue || ''}
                                                      onChange={(e) => handleItemChange(index, 'linkValue', e.target.value)}
                                                      className="w-full p-2 border rounded-lg bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                                  >
                                                      <option value="">Selecione uma vitrine</option>
                                                      {showcaseOptions.map((showcase) => (
                                                          <option key={showcase.id} value={showcase.id}>
                                                              {showcase.name}
                                                          </option>
                                                      ))}
                                                  </select>
                                              </div>
                                              {selectedTopBarShowcase ? (
                                                  <div className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs text-indigo-700 dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-indigo-200">
                                                      Vitrine selecionada: <strong>{selectedTopBarShowcase.name}</strong>
                                                  </div>
                                              ) : (
                                                  <div className="rounded-lg border border-dashed border-gray-200 px-3 py-2 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
                                                      Selecione uma vitrine cadastrada para usar como destino do aviso.
                                                  </div>
                                              )}
                                          </div>
                                      )}

                                      {linkType === 'product' && (
                                          <div className="space-y-3">
                                              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400">Produto específico</label>

                                              {selectedTopBarProduct ? (
                                                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-indigo-200 bg-indigo-50 p-3 dark:border-indigo-900/50 dark:bg-indigo-950/20">
                                                      <div className="min-w-0">
                                                          <div className="text-sm font-semibold text-indigo-700 dark:text-indigo-200">{selectedTopBarProduct.name}</div>
                                                          <div className="text-xs text-indigo-600/80 dark:text-indigo-300/80">
                                                              {selectedTopBarProduct.sku ? `SKU: ${selectedTopBarProduct.sku}` : 'Sem SKU'}
                                                              {selectedTopBarProduct.brand ? ` | ${selectedTopBarProduct.brand}` : ''}
                                                          </div>
                                                      </div>
                                                      <button
                                                          type="button"
                                                          onClick={() => handleItemChange(index, 'linkValue', '')}
                                                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-900/20"
                                                      >
                                                          <Trash2 className="w-3.5 h-3.5" />
                                                          Limpar
                                                      </button>
                                                  </div>
                                              ) : null}

                                              <div className="rounded-xl border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-950/60">
                                                  <button
                                                      type="button"
                                                      onClick={() => setTopBarProductPanelOpen((prev) => ({ ...prev, [index]: !prev[index] }))}
                                                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                                                  >
                                                      <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                                                          Produto do aviso ({selectedTopBarProduct ? '1 selecionado' : '0 selecionados'})
                                                      </span>
                                                      <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                                                          {isProductPanelOpen ? 'Ocultar' : 'Mostrar'}
                                                      </span>
                                                  </button>

                                                  {isProductPanelOpen ? (
                                                      <div className="border-t border-gray-200 p-3 dark:border-gray-800">
                                                          <div className="grid grid-cols-1 gap-3 md:grid-cols-3 mb-3">
                                                              <div className="relative">
                                                                  <input
                                                                      type="text"
                                                                      value={topBarProductSearch[index] || ''}
                                                                      onChange={(e) => setTopBarProductSearch((prev) => ({ ...prev, [index]: e.target.value }))}
                                                                      placeholder="Buscar por nome, SKU ou marca"
                                                                      className="w-full rounded-lg border p-2 pr-9 text-sm dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                                                  />
                                                                  {topBarProductSearch[index] ? (
                                                                      <button
                                                                          type="button"
                                                                          onClick={() => setTopBarProductSearch((prev) => ({ ...prev, [index]: '' }))}
                                                                          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800 dark:hover:text-gray-200"
                                                                          aria-label="Limpar busca de produto"
                                                                          title="Limpar"
                                                                      >
                                                                          <X className="h-3.5 w-3.5" />
                                                                      </button>
                                                                  ) : null}
                                                              </div>
                                                              <select
                                                                  value={topBarProductCategoryFilter[index] || ''}
                                                                  onChange={(e) => setTopBarProductCategoryFilter((prev) => ({ ...prev, [index]: e.target.value }))}
                                                                  className="w-full rounded-lg border p-2 text-sm bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                                              >
                                                                  <option value="">Todas as categorias</option>
                                                                  {topBarProductCategoryOptions.map((category) => (
                                                                      <option key={category} value={category}>{category}</option>
                                                                  ))}
                                                              </select>
                                                              <select
                                                                  value={topBarProductBrandFilter[index] || ''}
                                                                  onChange={(e) => setTopBarProductBrandFilter((prev) => ({ ...prev, [index]: e.target.value }))}
                                                                  className="w-full rounded-lg border p-2 text-sm bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                                              >
                                                                  <option value="">Todas as marcas</option>
                                                                  {topBarProductBrandOptions.map((brand) => (
                                                                      <option key={brand} value={brand}>{brand}</option>
                                                                  ))}
                                                              </select>
                                                          </div>

                                                          <HorizontalDragScrollArea className="custom-scrollbar">
                                                              <div className="min-w-[720px] overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800">
                                                                  <table className="min-w-full text-sm">
                                                                      <thead className="bg-gray-100 dark:bg-gray-900/80">
                                                                          <tr className="text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                                                                              <th className="p-4 w-10">Sel.</th>
                                                                              <th className="p-4">Produto</th>
                                                                              <th className="p-4">Categoria</th>
                                                                          </tr>
                                                                      </thead>
                                                                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                                                          {filteredTopBarProducts.length > 0 ? filteredTopBarProducts.map((product) => {
                                                                              const selected = String(item.linkValue || '') === String(product.id);
                                                                              return (
                                                                                  <tr key={product.id} className="hover:bg-gray-50 dark:hover:bg-gray-900/60">
                                                                                      <td className="p-4 w-10">
                                                                                          <input
                                                                                              type="checkbox"
                                                                                              checked={selected}
                                                                                              onChange={(e) => handleItemChange(index, 'linkValue', e.target.checked ? String(product.id) : '')}
                                                                                              className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer dark:border-gray-700 dark:bg-gray-900"
                                                                                          />
                                                                                      </td>
                                                                                      <td className="p-4">
                                                                                          <div className="flex items-center gap-3">
                                                                                              <div className="w-12 h-12 bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center dark:bg-gray-800">
                                                                                                  {product.imageThumb ? (
                                                                                                      <img
                                                                                                          src={resolveImageUrl(product.imageThumb)}
                                                                                                          alt={product.name}
                                                                                                          className="w-full h-full object-cover"
                                                                                                          loading="lazy"
                                                                                                      />
                                                                                                  ) : (
                                                                                                      <Package className="w-4 h-4 text-gray-400" />
                                                                                                  )}
                                                                                              </div>
                                                                                              <div className="min-w-0">
                                                                                                  <div className="text-sm font-semibold text-gray-800 truncate dark:text-gray-100">{product.name}</div>
                                                                                                  <div className="text-xs text-gray-500 truncate dark:text-gray-400">
                                                                                                      {product.sku ? `SKU: ${product.sku}` : 'Sem SKU'}
                                                                                                      {product.brand ? ` | ${product.brand}` : ''}
                                                                                                      {!product.isActive ? ' | Inativo' : ''}
                                                                                                  </div>
                                                                                              </div>
                                                                                          </div>
                                                                                      </td>
                                                                                      <td className="p-4 text-sm text-gray-600 dark:text-gray-300">{product.category || '-'}</td>
                                                                                  </tr>
                                                                              );
                                                                          }) : (
                                                                              <tr>
                                                                                  <td colSpan="3" className="p-4 text-center text-sm text-gray-500 dark:text-gray-400">
                                                                                      Nenhum produto encontrado com os filtros informados.
                                                                                  </td>
                                                                              </tr>
                                                                          )}
                                                                      </tbody>
                                                                  </table>
                                                              </div>
                                                          </HorizontalDragScrollArea>
                                                      </div>
                                                  ) : null}
                                              </div>
                                          </div>
                                      )}
                                  </div>
                              </div>
                              <div className="pt-6">
                                  <Button 
                                      type="button" 
                                      variant="ghost" 
                                      size="icon"
                                      onClick={() => setConfirmDelete({ type: 'topBarItem', index })}
                                      className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                                  >
                                      <Trash2 className="w-4 h-4" />
                                  </Button>
                              </div>
                          </div>
                      );
                  })}
                  {formData.topBarItems.length === 0 && (
                      <p className="text-center text-gray-400 py-4 italic dark:text-gray-500">Nenhum item na barra de avisos.</p>
                  )}
                </div>
              </HorizontalDragScrollArea>
            </div>

          </motion.div>
        );

      case 'visual':
        return (
          <motion.div 
            key="visual"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="flex justify-end">
              <Button onClick={saveVisualSettings} size="lg" className="bg-theme-primary hover:bg-theme-primary/90 text-theme-primary-foreground shadow-lg shadow-theme-primary/20">
                <Save className="w-5 h-5 mr-2" />
                Salvar Visual
              </Button>
            </div>

            {/* Identity Section */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <button
                type="button"
                onClick={() => toggleVisualBlock('visual-identity')}
                className={getVisualBlockButtonClass(isVisualBlockExpanded('visual-identity'))}
              >
                <span className="text-sm font-bold text-gray-800 dark:text-gray-100">Identidade do Site</span>
                <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${isVisualBlockExpanded('visual-identity') ? 'rotate-180' : ''}`} />
              </button>
              {isVisualBlockExpanded('visual-identity') ? (
              <div className="grid md:grid-cols-2 gap-6 pt-1">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Nome do Site</label>
                  <p className="text-xs text-gray-500 mb-2 dark:text-gray-400">Substitui o nome padrão do site em textos e títulos.</p>
                  <input
                    type="text"
                    value={formData.siteName}
                    onChange={(e) => setFormData({ ...formData, siteName: e.target.value })}
                    className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                    placeholder="Ex: Minha Loja"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Email de Contato</label>
                  <p className="text-xs text-gray-500 mb-2 dark:text-gray-400">Exibido em Termos, Privacidade e Rodapé.</p>
                  <input
                    type="email"
                    value={formData.contactEmail}
                    onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                    className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                    placeholder="Ex: contato@minhaloja.com.br"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Texto da Aba do Navegador (Home)</label>
                  <p className="text-xs text-gray-500 mb-2 dark:text-gray-400">Define o texto exibido na aba do navegador para a página inicial.</p>
                  <input
                    type="text"
                    value={formData.browserTabText || ''}
                    onChange={(e) => setFormData({ ...formData, browserTabText: e.target.value })}
                    className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                    placeholder="Ex: Artesão Conectado - Produtos Divertidos e Educativos"
                  />
                </div>
              </div>
              ) : null}
            </div>

            {/* Header Section */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <button
                type="button"
                onClick={() => toggleVisualBlock('visual-header')}
                className={getVisualBlockButtonClass(isVisualBlockExpanded('visual-header'))}
              >
                <span className="text-sm font-bold text-gray-800 dark:text-gray-100">Cabeçalho (Header)</span>
                <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${isVisualBlockExpanded('visual-header') ? 'rotate-180' : ''}`} />
              </button>
              {isVisualBlockExpanded('visual-header') ? (
              <div className="grid md:grid-cols-2 gap-6 pt-1">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Logo do Cabeçalho</label>
                  <div className="flex items-center gap-3">
                    <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/5 to-white text-theme-primary-dark dark:from-theme-primary-dark/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark/30 ${visualUploading.headerLogo ? 'opacity-60 pointer-events-none' : 'hover:from-theme-primary/10 hover:to-white hover:border-theme-primary/30 dark:hover:from-theme-primary-dark/30 dark:hover:to-gray-900'}`}>
                      <Upload className="w-3.5 h-3.5" />
                      Selecionar
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleVisualUpload('headerLogo', e)}
                      />
                    </label>
                    {formData.headerLogo && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setConfirmDelete({ type: 'visual', field: 'headerLogo' })}
                        className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                      >
                        <X className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                  {resolveImageUrl(formData.headerLogo) && (
                    <div className="mt-2 p-4 bg-gray-100 rounded-lg flex justify-center h-32 items-center dark:bg-gray-950">
                      <img 
                        src={resolveImageUrl(formData.headerLogo)} 
                        alt="Preview Header" 
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                  )}
                  <div className="mt-4 rounded-lg border p-3 space-y-3 dark:border-gray-800">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Estrelas no logo (hover)</span>
                      <input
                        type="checkbox"
                        checked={toBooleanSetting(headerStarsEffect.logoSparklesEnabled, true)}
                        onChange={(e) => updateHeaderStarsEffect({ logoSparklesEnabled: e.target.checked })}
                        className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer"
                      />
                    </div>
                    {toBooleanSetting(headerStarsEffect.logoSparklesEnabled, true) ? (
                      <>
                        <div>
                          <div className="flex justify-between mb-1">
                            <label className="text-xs font-medium text-gray-600 dark:text-gray-300">Quantidade</label>
                            <span className="text-xs text-gray-500">{Number(headerStarsEffect.logoSparklesCount ?? 6)}</span>
                          </div>
                          <input
                            type="range"
                            min="2"
                            max="12"
                            value={Number(headerStarsEffect.logoSparklesCount ?? 6)}
                            onChange={(e) => updateHeaderStarsEffect({ logoSparklesCount: Number(e.target.value) })}
                            className="w-full accent-theme-primary"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between mb-1">
                            <label className="text-xs font-medium text-gray-600 dark:text-gray-300">Intensidade</label>
                            <span className="text-xs text-gray-500">{Number(headerStarsEffect.logoSparklesIntensity ?? 70)}%</span>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max="100"
                            value={Number(headerStarsEffect.logoSparklesIntensity ?? 70)}
                            onChange={(e) => updateHeaderStarsEffect({ logoSparklesIntensity: Number(e.target.value) })}
                            className="w-full accent-theme-primary"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1 dark:text-gray-300">Velocidade das estrelas</label>
                          <select
                            value={headerStarsEffect.logoSparklesSpeed || 'normal'}
                            onChange={(e) => updateHeaderStarsEffect({ logoSparklesSpeed: e.target.value })}
                            className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                          >
                            <option value="slow">Lento</option>
                            <option value="normal">Normal</option>
                            <option value="fast">Rápido</option>
                          </select>
                        </div>
                        <div>
                          <div className="flex justify-between mb-1">
                            <label className="text-xs font-medium text-gray-600 dark:text-gray-300">Tempo do efeito apos ativar</label>
                            <span className="text-xs text-gray-500">{Number(headerStarsEffect.logoSparklesDuration ?? 4)}s</span>
                          </div>
                          <input
                            type="range"
                            min="1"
                            max="20"
                            value={Number(headerStarsEffect.logoSparklesDuration ?? 4)}
                            onChange={(e) => updateHeaderStarsEffect({ logoSparklesDuration: Number(e.target.value) })}
                            className="w-full accent-theme-primary"
                          />
                        </div>
                      </>
                    ) : null}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1 dark:text-gray-200">Fundo do Cabeçalho</label>
                  
                  {(() => {
                    const bg = formData.headerBackground;
                    const normalizedBg = (typeof bg === 'string')
                      ? { ...getDefaultHeaderBackground(), image: bg, type: bg ? 'image' : 'gradient' }
                      : { ...getDefaultHeaderBackground(), ...(bg || {}) };
                    const bgType = normalizedBg.type || 'gradient';
                    
                    return (
                      <div className="space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                          <select
                            value={bgType}
                            onChange={(e) => updateHeaderBackground({ type: e.target.value })}
                            className="w-full sm:w-64 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                          >
                            <option value="image">Imagem</option>
                            <option value="solid">Cor sólida</option>
                            <option value="gradient">Gradiente</option>
                          </select>
                        </div>

                        {bgType === 'image' && (
                          <div className="space-y-2">
                            <div className="flex items-center gap-3">
                              <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/5 to-white text-theme-primary-dark dark:from-theme-primary-dark/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark/30 ${visualUploading.headerBackground ? 'opacity-60 pointer-events-none' : 'hover:from-theme-primary/10 hover:to-white hover:border-theme-primary/30 dark:hover:from-theme-primary-dark/30 dark:hover:to-gray-900'}`}>
                                <Upload className="w-3.5 h-3.5" />
                                {visualUploading.headerBackground ? 'Enviando...' : 'Selecionar'}
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={handleHeaderBackgroundUpload}
                                  disabled={visualUploading.headerBackground}
                                />
                              </label>
                              {normalizedBg.image && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  onClick={handleHeaderBackgroundRemove}
                                  className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </Button>
                              )}
                            </div>
                            <p className="text-xs text-gray-500 mt-1 dark:text-gray-400">Deixe vazio para usar o padrão.</p>
                            {normalizedBg.image && (
                              <div className="mt-2 p-4 rounded-lg flex justify-center h-32 items-center bg-cover bg-center" style={{ backgroundImage: `url(${resolveImageUrl(normalizedBg.image)})` }}>
                              </div>
                            )}
                          </div>
                        )}

                        {bgType === 'solid' && (
                          <div className="flex items-center gap-4">
                            <label className="text-sm text-gray-600 dark:text-gray-300">Cor</label>
                            <input
                              type="color"
                              value={normalizedBg.solid || '#ffffff'}
                              onChange={(e) => updateHeaderBackground({ solid: e.target.value })}
                              className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                            />
                          </div>
                        )}

                        {bgType === 'gradient' && (
                          <div className="flex flex-wrap items-center gap-4">
                            <div className="flex items-center gap-2">
                              <label className="text-sm text-gray-600 dark:text-gray-300">Cor 1</label>
                              <input
                                type="color"
                                value={normalizedBg.gradientFrom || '#ec4899'}
                                onChange={(e) => updateHeaderBackground({ gradientFrom: e.target.value })}
                                className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                              />
                            </div>
                            <div className="flex items-center gap-2">
                              <label className="text-sm text-gray-600 dark:text-gray-300">Cor 2</label>
                              <input
                                type="color"
                                value={normalizedBg.gradientTo || '#eab308'}
                                onChange={(e) => updateHeaderBackground({ gradientTo: e.target.value })}
                                className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                              />
                            </div>
                          </div>
                        )}

                        <div className="pt-2 border-t border-gray-200 dark:border-gray-800 space-y-2">
                          <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">Altura do menu principal (px)</label>
                          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                            <div className="w-full sm:w-64">
                              <input
                                type="range"
                                min="72"
                                max="260"
                                step="1"
                                value={headerMenuHeightPx}
                                onChange={(e) => {
                                  const nextValue = Math.max(72, Math.min(260, Number(e.target.value) || 132));
                                  updateHeaderBackground({ menuHeightPx: nextValue });
                                  setHeaderMenuHeightDraft(String(nextValue));
                                }}
                                className="w-full accent-theme-primary"
                              />
                              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{headerMenuHeightPx}px</p>
                            </div>
                            <input
                              type="number"
                              min="72"
                              max="260"
                              step="1"
                              value={headerMenuHeightDraft}
                              onChange={(e) => setHeaderMenuHeightDraft(e.target.value)}
                              onBlur={commitHeaderMenuHeightDraft}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') e.currentTarget.blur();
                              }}
                              className="w-24 p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
              ) : null}
            </div>

            {/* Main Background Section */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <button
                type="button"
                onClick={() => toggleVisualBlock('visual-main-background')}
                className={getVisualBlockButtonClass(isVisualBlockExpanded('visual-main-background'))}
              >
                <span className="text-sm font-bold text-gray-800 dark:text-gray-100">Fundo Principal (Main)</span>
                <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${isVisualBlockExpanded('visual-main-background') ? 'rotate-180' : ''}`} />
              </button>
              {isVisualBlockExpanded('visual-main-background') ? (
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1 dark:text-gray-200">Fundo do Conteúdo Principal</label>
                
                {(() => {
                  const bg = formData.mainBackground;
                  const normalizedBg = (typeof bg === 'string')
                    ? { ...getDefaultMainBackground(), image: bg, type: bg ? 'image' : 'gradient' }
                    : { ...getDefaultMainBackground(), ...(bg || {}) };
                  const bgType = normalizedBg.type || 'solid';
                  
                  return (
                    <div className="space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <select
                          value={bgType}
                          onChange={(e) => updateMainBackground({ type: e.target.value })}
                          className="w-full sm:w-64 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        >
                          <option value="image">Imagem</option>
                          <option value="solid">Cor sólida</option>
                          <option value="gradient">Gradiente</option>
                        </select>
                      </div>

                      {bgType === 'image' && (
                        <div className="space-y-2">
                          <div className="flex items-center gap-3">
                            <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/10 to-white text-theme-primary dark:from-theme-primary/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark ${visualUploading.mainBackground ? 'opacity-60 pointer-events-none' : 'hover:from-theme-primary/20 hover:to-white hover:border-theme-primary/50 dark:hover:from-theme-primary/30 dark:hover:to-gray-900'}`}>
                              <Upload className="w-3.5 h-3.5" />
                              {visualUploading.mainBackground ? 'Enviando...' : 'Selecionar'}
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleMainBackgroundUpload}
                                disabled={visualUploading.mainBackground}
                              />
                            </label>
                            {normalizedBg.image && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={handleMainBackgroundRemove}
                                className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                              >
                                <X className="w-3.5 h-3.5" />
                              </Button>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 mt-1 dark:text-gray-400">Deixe vazio para usar o padrão.</p>
                          {normalizedBg.image && (
                            <div className="mt-2 p-4 rounded-lg flex justify-center h-32 items-center bg-cover bg-center" style={{ backgroundImage: `url(${resolveImageUrl(normalizedBg.image)})` }}>
                            </div>
                          )}
                        </div>
                      )}

                      {bgType === 'solid' && (
                        <div className="flex items-center gap-4">
                          <label className="text-sm text-gray-600 dark:text-gray-300">Cor</label>
                          <input
                            type="color"
                            value={normalizedBg.solid || '#f3f4f6'}
                            onChange={(e) => updateMainBackground({ solid: e.target.value })}
                            className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                          />
                        </div>
                      )}

                      {bgType === 'gradient' && (
                        <div className="flex flex-wrap items-center gap-4">
                          <div className="flex items-center gap-2">
                            <label className="text-sm text-gray-600 dark:text-gray-300">Cor 1</label>
                            <input
                              type="color"
                              value={normalizedBg.gradientFrom || '#f3f4f6'}
                              onChange={(e) => updateMainBackground({ gradientFrom: e.target.value })}
                              className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <label className="text-sm text-gray-600 dark:text-gray-300">Cor 2</label>
                            <input
                              type="color"
                              value={normalizedBg.gradientTo || '#e5e7eb'}
                              onChange={(e) => updateMainBackground({ gradientTo: e.target.value })}
                              className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
              ) : null}
            </div>

            {/* Login Background Section */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <button
                type="button"
                onClick={() => toggleVisualBlock('visual-login-background')}
                className={getVisualBlockButtonClass(isVisualBlockExpanded('visual-login-background'))}
              >
                <span className="text-sm font-bold text-gray-800 dark:text-gray-100">Fundo da Tela de Login</span>
                <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${isVisualBlockExpanded('visual-login-background') ? 'rotate-180' : ''}`} />
              </button>
              {isVisualBlockExpanded('visual-login-background') ? (
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1 dark:text-gray-200">Plano de fundo exclusivo da página de login</label>
                {(() => {
                  const normalizedBg = normalizeBackgroundConfig(formData.loginBackground, getDefaultLoginBackground());
                  const bgType = normalizedBg.type || 'solid';

                  return (
                    <div className="space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <select
                          value={bgType}
                          onChange={(e) => updateLoginBackground({ type: e.target.value })}
                          className="w-full sm:w-64 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        >
                          <option value="image">Imagem</option>
                          <option value="solid">Cor sólida</option>
                          <option value="gradient">Gradiente</option>
                        </select>
                      </div>

                      {bgType === 'image' && (
                        <div className="space-y-2">
                          <div className="flex items-center gap-3">
                            <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/10 to-white text-theme-primary dark:from-theme-primary/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark ${visualUploading.loginBackground ? 'opacity-60 pointer-events-none' : 'hover:from-theme-primary/20 hover:to-white hover:border-theme-primary/50 dark:hover:from-theme-primary/30 dark:hover:to-gray-900'}`}>
                              <Upload className="w-3.5 h-3.5" />
                              {visualUploading.loginBackground ? 'Enviando...' : 'Selecionar'}
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleLoginBackgroundUpload}
                                disabled={visualUploading.loginBackground}
                              />
                            </label>
                            {normalizedBg.image && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={handleLoginBackgroundRemove}
                                className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                              >
                                <X className="w-3.5 h-3.5" />
                              </Button>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 mt-1 dark:text-gray-400">Deixe vazio para herdar o fundo principal.</p>
                          {normalizedBg.image && (
                            <div className="mt-2 p-4 rounded-lg flex justify-center h-32 items-center bg-cover bg-center" style={{ backgroundImage: `url(${resolveImageUrl(normalizedBg.image)})` }} />
                          )}

                          <div className="pt-2 border-t border-gray-200 dark:border-gray-800 space-y-3">
                            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200">Fundo de apoio (atrás da imagem)</label>
                            <select
                              value={normalizedBg.imageBaseType || 'solid'}
                              onChange={(e) => updateLoginBackground({ imageBaseType: e.target.value })}
                              className="w-full sm:w-64 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                            >
                              <option value="solid">Cor sólida</option>
                              <option value="gradient">Gradiente</option>
                            </select>

                            {(normalizedBg.imageBaseType || 'solid') === 'solid' && (
                              <div className="flex items-center gap-4">
                                <label className="text-sm text-gray-600 dark:text-gray-300">Cor de apoio</label>
                                <input
                                  type="color"
                                  value={normalizedBg.imageBaseSolid || '#f3f4f6'}
                                  onChange={(e) => updateLoginBackground({ imageBaseSolid: e.target.value })}
                                  className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                                />
                              </div>
                            )}

                            {(normalizedBg.imageBaseType || 'solid') === 'gradient' && (
                              <div className="flex flex-wrap items-center gap-4">
                                <div className="flex items-center gap-2">
                                  <label className="text-sm text-gray-600 dark:text-gray-300">Cor 1</label>
                                  <input
                                    type="color"
                                    value={normalizedBg.imageBaseGradientFrom || '#f3f4f6'}
                                    onChange={(e) => updateLoginBackground({ imageBaseGradientFrom: e.target.value })}
                                    className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                                  />
                                </div>
                                <div className="flex items-center gap-2">
                                  <label className="text-sm text-gray-600 dark:text-gray-300">Cor 2</label>
                                  <input
                                    type="color"
                                    value={normalizedBg.imageBaseGradientTo || '#e5e7eb'}
                                    onChange={(e) => updateLoginBackground({ imageBaseGradientTo: e.target.value })}
                                    className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {bgType === 'solid' && (
                        <div className="flex items-center gap-4">
                          <label className="text-sm text-gray-600 dark:text-gray-300">Cor</label>
                          <input
                            type="color"
                            value={normalizedBg.solid || '#f3f4f6'}
                            onChange={(e) => updateLoginBackground({ solid: e.target.value })}
                            className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                          />
                        </div>
                      )}

                      {bgType === 'gradient' && (
                        <div className="flex flex-wrap items-center gap-4">
                          <div className="flex items-center gap-2">
                            <label className="text-sm text-gray-600 dark:text-gray-300">Cor 1</label>
                            <input
                              type="color"
                              value={normalizedBg.gradientFrom || '#f3f4f6'}
                              onChange={(e) => updateLoginBackground({ gradientFrom: e.target.value })}
                              className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <label className="text-sm text-gray-600 dark:text-gray-300">Cor 2</label>
                            <input
                              type="color"
                              value={normalizedBg.gradientTo || '#e5e7eb'}
                              onChange={(e) => updateLoginBackground({ gradientTo: e.target.value })}
                              className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                            />
                          </div>
                        </div>
                      )}

                      <div className="pt-2 border-t border-gray-200 dark:border-gray-800">
                        <div className="flex items-center gap-4">
                          <label className="text-sm text-gray-600 dark:text-gray-300">Cor dos links inferiores</label>
                          <input
                            type="color"
                            value={normalizedBg.linksColor || '#7e22ce'}
                            onChange={(e) => updateLoginBackground({ linksColor: e.target.value })}
                            className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
              ) : null}
            </div>

            {/* Titles Style Section */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <button
                type="button"
                onClick={() => toggleVisualBlock('visual-titles-style')}
                className={getVisualBlockButtonClass(isVisualBlockExpanded('visual-titles-style'))}
              >
                <span className="text-sm font-bold text-gray-800 dark:text-gray-100">Estilo dos Títulos (Produtos)</span>
                <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${isVisualBlockExpanded('visual-titles-style') ? 'rotate-180' : ''}`} />
              </button>
              {isVisualBlockExpanded('visual-titles-style') ? (
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1 dark:text-gray-200">Configuração do Título</label>
                
                {(() => {
                  const style = formData.titlesStyle || getDefaultTitlesStyle();
                  const styleType = style.type || 'gradient';
                  const titleText = style.text || 'Produtos';
                  const titleAlign = ['left', 'center', 'right'].includes(style.align) ? style.align : 'left';
                  
                  return (
                    <div className="space-y-4">
                      {/* Title Enable Toggle */}
                      <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border dark:bg-gray-800 dark:border-gray-700">
                        <div className="space-y-0.5">
                          <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">Exibir Título</label>
                          <p className="text-xs text-gray-500 dark:text-gray-400">Ative para mostrar o título na seção de produtos</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={style.enabled !== false}
                            onChange={(e) => updateTitlesStyle({ enabled: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-theme-primary"></div>
                        </label>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 bg-gray-50 rounded-lg border dark:bg-gray-800 dark:border-gray-700">
                        <label className="text-sm font-semibold text-gray-700 dark:text-gray-200 w-full sm:w-auto">Alinhamento do Título:</label>
                        <select
                          value={titleAlign}
                          onChange={(e) => updateTitlesStyle({ align: e.target.value })}
                          className="w-full sm:w-64 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        >
                          <option value="left">Esquerda</option>
                          <option value="center">Centro</option>
                          <option value="right">Direita</option>
                        </select>
                      </div>

                      {/* Title Text */}
                      <div>
                        <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">Texto do Título</label>
                        <input
                          type="text"
                          value={titleText}
                          onChange={(e) => updateTitlesStyle({ text: e.target.value })}
                          className="w-full p-2 border rounded-lg bg-white dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                          placeholder="Ex: Produtos"
                        />
                      </div>

                      {/* Base Color Section */}
                      <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg border dark:bg-gray-800 dark:border-gray-700">
                        <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">Cor do Texto Base</label>
                        <input
                          type="color"
                          value={style.baseColor || '#1f2937'}
                          onChange={(e) => updateTitlesStyle({ baseColor: e.target.value })}
                          className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                        />
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <label className="text-sm font-semibold text-gray-700 dark:text-gray-200 w-full sm:w-auto">Estilo do Destaque:</label>
                        <select
                          value={styleType}
                          onChange={(e) => updateTitlesStyle({ type: e.target.value })}
                          className="w-full sm:w-64 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        >
                          <option value="solid">Cor sólida</option>
                          <option value="gradient">Gradiente</option>
                        </select>
                      </div>

                      {styleType === 'solid' && (
                        <div className="flex items-center gap-4">
                          <label className="text-sm text-gray-600 dark:text-gray-300">Cor do Destaque</label>
                          <input
                            type="color"
                            value={style.solid || '#6b21a8'}
                            onChange={(e) => updateTitlesStyle({ solid: e.target.value })}
                            className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                          />
                        </div>
                      )}

                      {styleType === 'gradient' && (
                        <div className="flex flex-wrap items-center gap-4">
                          <div className="flex items-center gap-2">
                            <label className="text-sm text-gray-600 dark:text-gray-300">Cor Inicial</label>
                            <input
                              type="color"
                              value={style.gradientFrom || '#9333ea'}
                              onChange={(e) => updateTitlesStyle({ gradientFrom: e.target.value })}
                              className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <label className="text-sm text-gray-600 dark:text-gray-300">Cor Final</label>
                            <input
                              type="color"
                              value={style.gradientTo || '#4f46e5'}
                              onChange={(e) => updateTitlesStyle({ gradientTo: e.target.value })}
                              className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                            />
                          </div>
                        </div>
                      )}
                      
                      {/* Preview */}
                      <div className="mt-4 p-4 border rounded-lg bg-gray-50 dark:bg-gray-800">
                        <p className="text-sm text-gray-500 mb-2">Pré-visualização:</p>
                        <h2
                          className="text-2xl font-black mb-2"
                          style={{ color: style.baseColor || '#1f2937', textAlign: titleAlign }}
                        >
                          {titleText.split(' ').map((word, i) => {
                            if (i === titleText.split(' ').length - 1) {
                              return (
                                <span 
                                  key={i}
                                  className={styleType === 'gradient' ? 'bg-clip-text text-transparent' : ''}
                                  style={{
                                    backgroundImage: styleType === 'gradient' ? `linear-gradient(to right, ${style.gradientFrom}, ${style.gradientTo})` : 'none',
                                    color: styleType === 'solid' ? style.solid : 'transparent'
                                  }}
                                >
                                  {word}
                                </span>
                              );
                            }
                            return <span key={i}>{word} </span>;
                          })}
                        </h2>
                      </div>
                    </div>
                  );
                })()}
              </div>
              ) : null}
            </div>

            {/* Theme Colors Section */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <button
                type="button"
                onClick={() => toggleVisualBlock('visual-theme-colors')}
                className={getVisualBlockButtonClass(isVisualBlockExpanded('visual-theme-colors'))}
              >
                <span className="text-sm font-bold text-gray-800 dark:text-gray-100">Cores do Tema (Botões e Elementos)</span>
                <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${isVisualBlockExpanded('visual-theme-colors') ? 'rotate-180' : ''}`} />
              </button>
              {isVisualBlockExpanded('visual-theme-colors') ? (
              
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Primary Button */}
                <div className="space-y-3">
                   <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Botão Primário</h4>
                   <p className="text-xs text-gray-500 dark:text-gray-400">Usado para ações principais (ex: Comprar, Salvar)</p>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Fundo</label>
                     <input
                       type="color"
                       value={formData.themeColors?.primary?.background || '#6b21a8'}
                       onChange={(e) => updateThemeColors('primary', 'background', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Texto</label>
                     <input
                       type="color"
                       value={formData.themeColors?.primary?.text || '#ffffff'}
                       onChange={(e) => updateThemeColors('primary', 'text', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Hover BG</label>
                     <input
                       type="color"
                       value={formData.themeColors?.primary?.hoverBackground || formData.themeColors?.primary?.background || '#6b21a8'}
                       onChange={(e) => updateThemeColors('primary', 'hoverBackground', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Hover Txt</label>
                     <input
                       type="color"
                       value={formData.themeColors?.primary?.hoverText || formData.themeColors?.primary?.text || '#ffffff'}
                       onChange={(e) => updateThemeColors('primary', 'hoverText', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center justify-between gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300">Borda</label>
                     <input
                       type="checkbox"
                       checked={Boolean(formData.themeColors?.primary?.borderEnabled)}
                       onChange={(e) => updateThemeColors('primary', 'borderEnabled', e.target.checked)}
                       className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Cor Borda</label>
                     <input
                       type="color"
                       value={formData.themeColors?.primary?.borderColor || formData.themeColors?.primary?.background || '#6b21a8'}
                       onChange={(e) => updateThemeColors('primary', 'borderColor', e.target.value)}
                       disabled={!formData.themeColors?.primary?.borderEnabled}
                       className="h-8 w-12 rounded border border-gray-200 bg-white disabled:opacity-40 disabled:cursor-not-allowed dark:border-gray-800"
                     />
                   </div>
                   <div className="pt-2">
                      <button 
                        className="px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                        onMouseEnter={() => setThemePreviewHover((prev) => ({ ...prev, primary: true }))}
                        onMouseLeave={() => setThemePreviewHover((prev) => ({ ...prev, primary: false }))}
                        style={{ 
                          backgroundColor: themePreviewHover.primary
                            ? (formData.themeColors?.primary?.hoverBackground || formData.themeColors?.primary?.background || '#6b21a8')
                            : (formData.themeColors?.primary?.background || '#6b21a8'),
                          color: themePreviewHover.primary
                            ? (formData.themeColors?.primary?.hoverText || formData.themeColors?.primary?.text || '#ffffff')
                            : (formData.themeColors?.primary?.text || '#ffffff'),
                          borderStyle: 'solid',
                          borderWidth: formData.themeColors?.primary?.borderEnabled ? '1px' : '0px',
                          borderColor: formData.themeColors?.primary?.borderColor || formData.themeColors?.primary?.background || '#6b21a8'
                        }}
                      >
                        Botão Primário
                      </button>
                   </div>
                </div>

                {/* Secondary Button */}
                <div className="space-y-3">
                   <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Botão Secundário</h4>
                   <p className="text-xs text-gray-500 dark:text-gray-400">Usado para ações secundárias</p>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Fundo</label>
                     <input
                       type="color"
                       value={formData.themeColors?.secondary?.background || '#9333ea'}
                       onChange={(e) => updateThemeColors('secondary', 'background', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Texto</label>
                     <input
                       type="color"
                       value={formData.themeColors?.secondary?.text || '#ffffff'}
                       onChange={(e) => updateThemeColors('secondary', 'text', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Hover BG</label>
                     <input
                       type="color"
                       value={formData.themeColors?.secondary?.hoverBackground || formData.themeColors?.secondary?.background || '#9333ea'}
                       onChange={(e) => updateThemeColors('secondary', 'hoverBackground', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Hover Txt</label>
                     <input
                       type="color"
                       value={formData.themeColors?.secondary?.hoverText || formData.themeColors?.secondary?.text || '#ffffff'}
                       onChange={(e) => updateThemeColors('secondary', 'hoverText', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center justify-between gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300">Borda</label>
                     <input
                       type="checkbox"
                       checked={Boolean(formData.themeColors?.secondary?.borderEnabled)}
                       onChange={(e) => updateThemeColors('secondary', 'borderEnabled', e.target.checked)}
                       className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Cor Borda</label>
                     <input
                       type="color"
                       value={formData.themeColors?.secondary?.borderColor || formData.themeColors?.secondary?.background || '#9333ea'}
                       onChange={(e) => updateThemeColors('secondary', 'borderColor', e.target.value)}
                       disabled={!formData.themeColors?.secondary?.borderEnabled}
                       className="h-8 w-12 rounded border border-gray-200 bg-white disabled:opacity-40 disabled:cursor-not-allowed dark:border-gray-800"
                     />
                   </div>
                   <div className="pt-2">
                      <button 
                        className="px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                        onMouseEnter={() => setThemePreviewHover((prev) => ({ ...prev, secondary: true }))}
                        onMouseLeave={() => setThemePreviewHover((prev) => ({ ...prev, secondary: false }))}
                        style={{ 
                          backgroundColor: themePreviewHover.secondary
                            ? (formData.themeColors?.secondary?.hoverBackground || formData.themeColors?.secondary?.background || '#9333ea')
                            : (formData.themeColors?.secondary?.background || '#9333ea'),
                          color: themePreviewHover.secondary
                            ? (formData.themeColors?.secondary?.hoverText || formData.themeColors?.secondary?.text || '#ffffff')
                            : (formData.themeColors?.secondary?.text || '#ffffff'),
                          borderStyle: 'solid',
                          borderWidth: formData.themeColors?.secondary?.borderEnabled ? '1px' : '0px',
                          borderColor: formData.themeColors?.secondary?.borderColor || formData.themeColors?.secondary?.background || '#9333ea'
                        }}
                      >
                        Botão Secundário
                      </button>
                   </div>
                </div>

                {/* Accent Button */}
                <div className="space-y-3">
                   <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Botão de Destaque</h4>
                   <p className="text-xs text-gray-500 dark:text-gray-400">Usado para chamadas de atenção</p>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Fundo</label>
                     <input
                       type="color"
                       value={formData.themeColors?.accent?.background || '#facc15'}
                       onChange={(e) => updateThemeColors('accent', 'background', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Texto</label>
                     <input
                       type="color"
                       value={formData.themeColors?.accent?.text || '#000000'}
                       onChange={(e) => updateThemeColors('accent', 'text', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Hover BG</label>
                     <input
                       type="color"
                       value={formData.themeColors?.accent?.hoverBackground || formData.themeColors?.accent?.background || '#facc15'}
                       onChange={(e) => updateThemeColors('accent', 'hoverBackground', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Hover Txt</label>
                     <input
                       type="color"
                       value={formData.themeColors?.accent?.hoverText || formData.themeColors?.accent?.text || '#000000'}
                       onChange={(e) => updateThemeColors('accent', 'hoverText', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center justify-between gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300">Borda</label>
                     <input
                       type="checkbox"
                       checked={Boolean(formData.themeColors?.accent?.borderEnabled)}
                       onChange={(e) => updateThemeColors('accent', 'borderEnabled', e.target.checked)}
                       className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Cor Borda</label>
                     <input
                       type="color"
                       value={formData.themeColors?.accent?.borderColor || formData.themeColors?.accent?.background || '#facc15'}
                       onChange={(e) => updateThemeColors('accent', 'borderColor', e.target.value)}
                       disabled={!formData.themeColors?.accent?.borderEnabled}
                       className="h-8 w-12 rounded border border-gray-200 bg-white disabled:opacity-40 disabled:cursor-not-allowed dark:border-gray-800"
                     />
                   </div>
                   <div className="pt-2">
                      <button 
                        className="px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                        onMouseEnter={() => setThemePreviewHover((prev) => ({ ...prev, accent: true }))}
                        onMouseLeave={() => setThemePreviewHover((prev) => ({ ...prev, accent: false }))}
                        style={{ 
                          backgroundColor: themePreviewHover.accent
                            ? (formData.themeColors?.accent?.hoverBackground || formData.themeColors?.accent?.background || '#facc15')
                            : (formData.themeColors?.accent?.background || '#facc15'),
                          color: themePreviewHover.accent
                            ? (formData.themeColors?.accent?.hoverText || formData.themeColors?.accent?.text || '#000000')
                            : (formData.themeColors?.accent?.text || '#000000'),
                          borderStyle: 'solid',
                          borderWidth: formData.themeColors?.accent?.borderEnabled ? '1px' : '0px',
                          borderColor: formData.themeColors?.accent?.borderColor || formData.themeColors?.accent?.background || '#facc15'
                        }}
                      >
                        Botão Destaque
                      </button>
                   </div>
                </div>

                {/* Icons & Links */}
                <div className="space-y-3">
                   <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Ícones e Links</h4>
                   <p className="text-xs text-gray-500 dark:text-gray-400">Elementos soltos na interface</p>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Ícones (SVG)</label>
                     <input
                       type="color"
                       value={formData.themeColors?.icons || '#6b21a8'}
                       onChange={(e) => updateThemeColors('icons', null, e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Links (a)</label>
                     <input
                       type="color"
                       value={formData.themeColors?.links || '#6b21a8'}
                       onChange={(e) => updateThemeColors('links', null, e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="pt-2 flex gap-4 items-center">
                      <Star className="w-6 h-6" style={{ color: formData.themeColors?.icons || '#6b21a8' }} />
                      <a href="#" className="underline text-sm" style={{ color: formData.themeColors?.links || '#6b21a8' }}>Link Exemplo</a>
                   </div>
                </div>

                {/* Sidebar Menu Colors */}
                <div className="space-y-3">
                   <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Menu Lateral</h4>
                   <p className="text-xs text-gray-500 dark:text-gray-400">Personalize o fundo dos itens inativos e o texto no hover</p>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-24">Inativo Fundo</label>
                     <input
                       type="color"
                       value={formData.themeColors?.sidebarInactiveBackground || '#ffffff'}
                       onChange={(e) => updateThemeColors('sidebarInactiveBackground', null, e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-16">Hover Texto</label>
                     <input
                       type="color"
                       value={formData.themeColors?.sidebarHoverText || formData.themeColors?.primary?.background || '#6b21a8'}
                       onChange={(e) => updateThemeColors('sidebarHoverText', null, e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="pt-2">
                     <p className="text-xs text-gray-500 mb-2 dark:text-gray-400">Prévia (passe o mouse)</p>
                     <button
                       type="button"
                       className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-300 group text-gray-600 hover:bg-theme-primary/10 hover:text-theme-sidebar-hover-text dark:text-gray-300 dark:hover:bg-theme-primary/20 dark:hover:text-theme-sidebar-hover-text/90"
                       style={{ backgroundColor: formData.themeColors?.sidebarInactiveBackground || '#ffffff' }}
                     >
                       <LayoutTemplate className="w-5 h-5 shrink-0 text-gray-400 group-hover:text-theme-sidebar-hover-text dark:text-gray-500 dark:group-hover:text-theme-sidebar-hover-text/80" />
                       <span className="font-bold text-sm text-left">Item Não Selecionado</span>
                       <ChevronRight className="w-4 h-4 ml-auto transition-transform opacity-0 -rotate-90 group-hover:opacity-100 group-hover:rotate-0" />
                     </button>
                   </div>
                </div>

                <div className="space-y-3 md:col-span-2 lg:col-span-3">
                   <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Central de Ajuda</h4>
                   <p className="text-xs text-gray-500 dark:text-gray-400">Personalize hero, cards e bloco de contato</p>
                   <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Hero Tipo</label>
                       <select
                         value={formData.themeColors?.helpCenter?.heroBackgroundType || 'solid'}
                         onChange={(e) => updateThemeColors('helpCenter', 'heroBackgroundType', e.target.value)}
                         className="h-8 flex-1 rounded border border-gray-200 bg-white px-2 text-xs dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                       >
                         <option value="solid">Sólido</option>
                         <option value="gradient">Degradê</option>
                       </select>
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Hero BG</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.heroBackground || '#581c87'} onChange={(e) => updateThemeColors('helpCenter', 'heroBackground', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     {((formData.themeColors?.helpCenter?.heroBackgroundType || 'solid') === 'gradient') && (
                       <>
                         <div className="flex items-center gap-2">
                           <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Hero De</label>
                           <input type="color" value={formData.themeColors?.helpCenter?.heroGradientFrom || '#581c87'} onChange={(e) => updateThemeColors('helpCenter', 'heroGradientFrom', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                         </div>
                         <div className="flex items-center gap-2">
                           <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Hero Até</label>
                           <input type="color" value={formData.themeColors?.helpCenter?.heroGradientTo || '#7c3aed'} onChange={(e) => updateThemeColors('helpCenter', 'heroGradientTo', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                         </div>
                       </>
                     )}
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Hero Título</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.heroTitle || '#ffffff'} onChange={(e) => updateThemeColors('helpCenter', 'heroTitle', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Hero Texto</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.heroSubtitle || '#ddd6fe'} onChange={(e) => updateThemeColors('helpCenter', 'heroSubtitle', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     <div className="flex items-center gap-2 lg:col-span-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Desenho Hero</label>
                       <input
                         type="text"
                         value={formData.themeColors?.helpCenter?.heroPatternUrl || ''}
                         onChange={(e) => updateThemeColors('helpCenter', 'heroPatternUrl', e.target.value)}
                         placeholder="URL da textura"
                         className="h-8 flex-1 rounded border border-gray-200 bg-white px-2 text-xs dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                       />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Opac. Hero</label>
                       <input
                         type="number"
                         min="0"
                         max="1"
                         step="0.05"
                         value={formData.themeColors?.helpCenter?.heroPatternOpacity ?? 0.1}
                         onChange={(e) => updateThemeColors('helpCenter', 'heroPatternOpacity', Math.max(0, Math.min(1, Number(e.target.value) || 0)))}
                         className="h-8 flex-1 rounded border border-gray-200 bg-white px-2 text-xs dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                       />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Card Tipo</label>
                       <select
                         value={formData.themeColors?.helpCenter?.categoryCardBackgroundType || 'solid'}
                         onChange={(e) => updateThemeColors('helpCenter', 'categoryCardBackgroundType', e.target.value)}
                         className="h-8 flex-1 rounded border border-gray-200 bg-white px-2 text-xs dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                       >
                         <option value="solid">Sólido</option>
                         <option value="gradient">Degradê</option>
                       </select>
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Card BG</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.categoryCardBackground || '#ffffff'} onChange={(e) => updateThemeColors('helpCenter', 'categoryCardBackground', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     {((formData.themeColors?.helpCenter?.categoryCardBackgroundType || 'solid') === 'gradient') && (
                       <>
                         <div className="flex items-center gap-2">
                           <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Card De</label>
                           <input type="color" value={formData.themeColors?.helpCenter?.categoryCardGradientFrom || '#ffffff'} onChange={(e) => updateThemeColors('helpCenter', 'categoryCardGradientFrom', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                         </div>
                         <div className="flex items-center gap-2">
                           <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Card Até</label>
                           <input type="color" value={formData.themeColors?.helpCenter?.categoryCardGradientTo || '#f8fafc'} onChange={(e) => updateThemeColors('helpCenter', 'categoryCardGradientTo', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                         </div>
                       </>
                     )}
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Card Hover</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.categoryCardHoverBorder || '#f3e8ff'} onChange={(e) => updateThemeColors('helpCenter', 'categoryCardHoverBorder', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Card Ativo</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.categoryCardActiveBorder || '#a855f7'} onChange={(e) => updateThemeColors('helpCenter', 'categoryCardActiveBorder', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Título Card</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.categoryCardTitle || '#1f2937'} onChange={(e) => updateThemeColors('helpCenter', 'categoryCardTitle', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Hover Título</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.categoryCardTitleHover || '#9333ea'} onChange={(e) => updateThemeColors('helpCenter', 'categoryCardTitleHover', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Texto Card</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.categoryCardDescription || '#6b7280'} onChange={(e) => updateThemeColors('helpCenter', 'categoryCardDescription', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     <div className="flex items-center gap-2 lg:col-span-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Desenho Card</label>
                       <input
                         type="text"
                         value={formData.themeColors?.helpCenter?.categoryCardPatternUrl || ''}
                         onChange={(e) => updateThemeColors('helpCenter', 'categoryCardPatternUrl', e.target.value)}
                         placeholder="URL da textura"
                         className="h-8 flex-1 rounded border border-gray-200 bg-white px-2 text-xs dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                       />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Opac. Card</label>
                       <input
                         type="number"
                         min="0"
                         max="1"
                         step="0.05"
                         value={formData.themeColors?.helpCenter?.categoryCardPatternOpacity ?? 0.08}
                         onChange={(e) => updateThemeColors('helpCenter', 'categoryCardPatternOpacity', Math.max(0, Math.min(1, Number(e.target.value) || 0)))}
                         className="h-8 flex-1 rounded border border-gray-200 bg-white px-2 text-xs dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                       />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">CTA De</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.ctaGradientFrom || '#111827'} onChange={(e) => updateThemeColors('helpCenter', 'ctaGradientFrom', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">CTA Até</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.ctaGradientTo || '#581c87'} onChange={(e) => updateThemeColors('helpCenter', 'ctaGradientTo', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">CTA Título</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.ctaTitle || '#ffffff'} onChange={(e) => updateThemeColors('helpCenter', 'ctaTitle', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">CTA Texto</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.ctaText || '#d1d5db'} onChange={(e) => updateThemeColors('helpCenter', 'ctaText', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     <div className="flex items-center gap-2 lg:col-span-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Desenho CTA</label>
                       <input
                         type="text"
                         value={formData.themeColors?.helpCenter?.ctaPatternUrl || ''}
                         onChange={(e) => updateThemeColors('helpCenter', 'ctaPatternUrl', e.target.value)}
                         placeholder="URL da textura"
                         className="h-8 flex-1 rounded border border-gray-200 bg-white px-2 text-xs dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                       />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Opac. CTA</label>
                       <input
                         type="number"
                         min="0"
                         max="1"
                         step="0.05"
                         value={formData.themeColors?.helpCenter?.ctaPatternOpacity ?? 0.1}
                         onChange={(e) => updateThemeColors('helpCenter', 'ctaPatternOpacity', Math.max(0, Math.min(1, Number(e.target.value) || 0)))}
                         className="h-8 flex-1 rounded border border-gray-200 bg-white px-2 text-xs dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                       />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Zap Btn</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.whatsappButton || '#22c55e'} onChange={(e) => updateThemeColors('helpCenter', 'whatsappButton', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Zap Hover</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.whatsappButtonHover || '#16a34a'} onChange={(e) => updateThemeColors('helpCenter', 'whatsappButtonHover', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Email Btn</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.emailButton || '#7c3aed'} onChange={(e) => updateThemeColors('helpCenter', 'emailButton', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                     <div className="flex items-center gap-2">
                       <label className="text-xs text-gray-600 dark:text-gray-300 w-20">Email Hover</label>
                       <input type="color" value={formData.themeColors?.helpCenter?.emailButtonHover || '#6d28d9'} onChange={(e) => updateThemeColors('helpCenter', 'emailButtonHover', e.target.value)} className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800" />
                     </div>
                   </div>
                   <div className="pt-2 space-y-3">
                     <div
                       className="rounded-xl p-4 relative overflow-hidden"
                       style={{
                         backgroundColor: formData.themeColors?.helpCenter?.heroBackground || '#581c87',
                         backgroundImage: (formData.themeColors?.helpCenter?.heroBackgroundType || 'solid') === 'gradient'
                           ? `linear-gradient(to right, ${formData.themeColors?.helpCenter?.heroGradientFrom || '#581c87'}, ${formData.themeColors?.helpCenter?.heroGradientTo || '#7c3aed'})`
                           : 'none'
                       }}
                     >
                       {(formData.themeColors?.helpCenter?.heroPatternUrl || '').trim() && (
                         <div
                           className="absolute inset-0"
                           style={{
                             backgroundImage: `url('${formData.themeColors?.helpCenter?.heroPatternUrl}')`,
                             opacity: Number(formData.themeColors?.helpCenter?.heroPatternOpacity ?? 0.1)
                           }}
                         />
                       )}
                       <div className="relative z-10">
                         <p className="text-sm font-bold" style={{ color: formData.themeColors?.helpCenter?.heroTitle || '#ffffff' }}>Como podemos ajudar você?</p>
                         <p className="text-xs mt-1" style={{ color: formData.themeColors?.helpCenter?.heroSubtitle || '#ddd6fe' }}>Prévia do hero da central de ajuda</p>
                       </div>
                     </div>
                     <button
                       type="button"
                      className="w-full text-left p-4 rounded-2xl border-2 transition-all duration-300 relative overflow-hidden"
                       style={{
                         backgroundColor: formData.themeColors?.helpCenter?.categoryCardBackground || '#ffffff',
                         backgroundImage: (formData.themeColors?.helpCenter?.categoryCardBackgroundType || 'solid') === 'gradient'
                           ? `linear-gradient(to right, ${formData.themeColors?.helpCenter?.categoryCardGradientFrom || '#ffffff'}, ${formData.themeColors?.helpCenter?.categoryCardGradientTo || '#f8fafc'})`
                           : 'none',
                         borderColor: formData.themeColors?.helpCenter?.categoryCardHoverBorder || '#f3e8ff'
                       }}
                     >
                      {(formData.themeColors?.helpCenter?.categoryCardPatternUrl || '').trim() && (
                        <div
                          className="absolute inset-0"
                          style={{
                            backgroundImage: `url('${formData.themeColors?.helpCenter?.categoryCardPatternUrl}')`,
                            opacity: Number(formData.themeColors?.helpCenter?.categoryCardPatternOpacity ?? 0.08)
                          }}
                        />
                      )}
                      <div className="relative z-10">
                        <p className="font-bold text-sm" style={{ color: formData.themeColors?.helpCenter?.categoryCardTitle || '#1f2937' }}>Card de Categoria</p>
                        <p className="text-xs mt-1" style={{ color: formData.themeColors?.helpCenter?.categoryCardDescription || '#6b7280' }}>Exemplo de botão/card da central de ajuda</p>
                      </div>
                     </button>
                     <div
                       className="rounded-xl p-4 relative overflow-hidden"
                       style={{
                         backgroundImage: `linear-gradient(to right, ${formData.themeColors?.helpCenter?.ctaGradientFrom || '#111827'}, ${formData.themeColors?.helpCenter?.ctaGradientTo || '#581c87'})`
                       }}
                     >
                       {(formData.themeColors?.helpCenter?.ctaPatternUrl || '').trim() && (
                         <div
                           className="absolute inset-0"
                           style={{
                             backgroundImage: `url('${formData.themeColors?.helpCenter?.ctaPatternUrl}')`,
                             opacity: Number(formData.themeColors?.helpCenter?.ctaPatternOpacity ?? 0.1)
                           }}
                         />
                       )}
                       <div className="relative z-10">
                         <p className="text-sm font-bold" style={{ color: formData.themeColors?.helpCenter?.ctaTitle || '#ffffff' }}>Prévia do bloco de contato</p>
                         <p className="text-xs mt-1" style={{ color: formData.themeColors?.helpCenter?.ctaText || '#d1d5db' }}>Com desenho de fundo configurável</p>
                       </div>
                     </div>
                   </div>
                </div>

                <div className="space-y-3">
                   <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Menu do Cliente</h4>
                   <p className="text-xs text-gray-500 dark:text-gray-400">Botões do painel Minha Conta</p>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-24">Ativo Fundo</label>
                     <input
                       type="color"
                       value={formData.themeColors?.customerDashboard?.activeBackground || '#5c3c92'}
                       onChange={(e) => updateThemeColors('customerDashboard', 'activeBackground', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-24">Ativo Texto</label>
                     <input
                       type="color"
                       value={formData.themeColors?.customerDashboard?.activeText || '#ffffff'}
                       onChange={(e) => updateThemeColors('customerDashboard', 'activeText', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-24">Ícone Ativo</label>
                     <input
                       type="color"
                       value={formData.themeColors?.customerDashboard?.activeIconBackground || '#38B2AC'}
                       onChange={(e) => updateThemeColors('customerDashboard', 'activeIconBackground', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-24">Inativo Fundo</label>
                     <input
                       type="color"
                       value={formData.themeColors?.customerDashboard?.inactiveBackground || '#ffffff'}
                       onChange={(e) => updateThemeColors('customerDashboard', 'inactiveBackground', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-24">Inativo Texto</label>
                     <input
                       type="color"
                       value={formData.themeColors?.customerDashboard?.inactiveText || '#4b5563'}
                       onChange={(e) => updateThemeColors('customerDashboard', 'inactiveText', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-24">Inativo Hover</label>
                     <input
                       type="color"
                       value={formData.themeColors?.customerDashboard?.inactiveHoverBackground || '#f9fafb'}
                       onChange={(e) => updateThemeColors('customerDashboard', 'inactiveHoverBackground', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-24">Sair Fundo</label>
                     <input
                       type="color"
                       value={formData.themeColors?.customerDashboard?.logoutBackground || '#ffffff'}
                       onChange={(e) => updateThemeColors('customerDashboard', 'logoutBackground', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-24">Sair Texto</label>
                     <input
                       type="color"
                       value={formData.themeColors?.customerDashboard?.logoutText || '#374151'}
                       onChange={(e) => updateThemeColors('customerDashboard', 'logoutText', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="flex items-center gap-3">
                     <label className="text-xs text-gray-600 dark:text-gray-300 w-24">Sair Borda</label>
                     <input
                       type="color"
                       value={formData.themeColors?.customerDashboard?.logoutBorder || '#e5e7eb'}
                       onChange={(e) => updateThemeColors('customerDashboard', 'logoutBorder', e.target.value)}
                       className="h-8 w-12 rounded border border-gray-200 bg-white dark:border-gray-800"
                     />
                   </div>
                   <div className="pt-2 space-y-2">
                      <button
                        className="w-full px-3 py-2 rounded-lg text-xs font-semibold"
                        style={{
                          backgroundColor: formData.themeColors?.customerDashboard?.activeBackground || '#5c3c92',
                          color: formData.themeColors?.customerDashboard?.activeText || '#ffffff'
                        }}
                      >
                        Botão Ativo
                      </button>
                      <button
                        className="w-full px-3 py-2 rounded-lg text-xs font-semibold border"
                        style={{
                          backgroundColor: formData.themeColors?.customerDashboard?.logoutBackground || '#ffffff',
                          color: formData.themeColors?.customerDashboard?.logoutText || '#374151',
                          borderColor: formData.themeColors?.customerDashboard?.logoutBorder || '#e5e7eb'
                        }}
                      >
                        Botão Desconectar
                      </button>
                   </div>
                </div>

              </div>
              ) : null}
            </div>

            {/* Footer Section */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <button
                type="button"
                onClick={() => toggleVisualBlock('visual-footer')}
                className={getVisualBlockButtonClass(isVisualBlockExpanded('visual-footer'))}
              >
                <span className="text-sm font-bold text-gray-800 dark:text-gray-100">Rodapé (Footer)</span>
                <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${isVisualBlockExpanded('visual-footer') ? 'rotate-180' : ''}`} />
              </button>
              {isVisualBlockExpanded('visual-footer') ? (
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Logo do Rodapé</label>
                  <div className="flex items-center gap-3">
                    <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/5 to-white text-theme-primary-dark dark:from-theme-primary-dark/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark/30 ${visualUploading.footerLogo ? 'opacity-60 pointer-events-none' : 'hover:from-theme-primary/10 hover:to-white hover:border-theme-primary/30 dark:hover:from-theme-primary-dark/30 dark:hover:to-gray-900'}`}>
                      <Upload className="w-3.5 h-3.5" />
                      Selecionar
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleVisualUpload('footerLogo', e)}
                      />
                    </label>
                    {formData.footerLogo && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setConfirmDelete({ type: 'visual', field: 'footerLogo' })}
                        className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                      >
                        <X className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                  {resolveImageUrl(formData.footerLogo) && (
                    <div className="mt-2 p-4 bg-gray-900 rounded-lg flex justify-center h-32 items-center dark:bg-gray-950">
                      <img 
                        src={resolveImageUrl(formData.footerLogo)} 
                        alt="Preview Footer" 
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2 dark:text-gray-200">Fundo do Rodapé</label>
                    {(() => {
                      const bg = formData.footerBackground;
                      const normalizedBg = (typeof bg === 'string')
                        ? { ...getDefaultFooterBackground(), image: bg, type: bg ? 'image' : 'gradient' }
                        : { ...getDefaultFooterBackground(), ...(bg || {}) };
                      const bgType = normalizedBg.type || 'gradient';
                      
                      return (
                        <div className="space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                            <select
                              value={bgType}
                              onChange={(e) => updateFooterBackground({ type: e.target.value })}
                              className="w-full sm:w-64 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                            >
                              <option value="image">Imagem</option>
                              <option value="solid">Cor sólida</option>
                              <option value="gradient">Gradiente</option>
                            </select>
                          </div>

                          {bgType === 'image' && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-3">
                                <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/5 to-white text-theme-primary-dark dark:from-theme-primary-dark/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark/30 ${visualUploading.footerBackground ? 'opacity-60 pointer-events-none' : 'hover:from-theme-primary/10 hover:to-white hover:border-theme-primary/30 dark:hover:from-theme-primary-dark/30 dark:hover:to-gray-900'}`}>
                                  <Upload className="w-3.5 h-3.5" />
                                  {visualUploading.footerBackground ? 'Enviando...' : 'Selecionar'}
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={handleFooterBackgroundUpload}
                                    disabled={visualUploading.footerBackground}
                                  />
                                </label>
                                {normalizedBg.image && (
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={handleFooterBackgroundRemove}
                                    className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </Button>
                                )}
                              </div>
                              <p className="text-xs text-gray-500 mt-1 dark:text-gray-400">Deixe vazio para usar o padrão.</p>
                              {normalizedBg.image && (
                                <div className="mt-2 p-4 rounded-lg flex justify-center h-32 items-center bg-cover bg-center" style={{ backgroundImage: `url(${resolveImageUrl(normalizedBg.image)})` }}>
                                </div>
                              )}
                            </div>
                          )}

                          {bgType === 'solid' && (
                            <div className="flex items-center gap-4">
                              <label className="text-sm text-gray-600 dark:text-gray-300">Cor</label>
                              <input
                                type="color"
                                value={normalizedBg.solid || '#111827'}
                                onChange={(e) => updateFooterBackground({ solid: e.target.value })}
                                className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                              />
                            </div>
                          )}

                          {bgType === 'gradient' && (
                            <div className="flex flex-wrap items-center gap-4">
                              <div className="flex items-center gap-2">
                                <label className="text-sm text-gray-600 dark:text-gray-300">Cor 1</label>
                                <input
                                  type="color"
                                  value={normalizedBg.gradientFrom || '#111827'}
                                  onChange={(e) => updateFooterBackground({ gradientFrom: e.target.value })}
                                  className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                                />
                              </div>
                              <div className="flex items-center gap-2">
                                <label className="text-sm text-gray-600 dark:text-gray-300">Cor 2</label>
                                <input
                                  type="color"
                                  value={normalizedBg.gradientTo || '#581c87'}
                                  onChange={(e) => updateFooterBackground({ gradientTo: e.target.value })}
                                  className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2 dark:text-gray-200">Cor do Texto do Rodapé</label>
                    <div className="flex items-center gap-4">
                      <input
                        type="color"
                        value={formData.footerTextColor || '#ffffff'}
                        onChange={(e) => setFormData(prev => ({ ...prev, footerTextColor: e.target.value }))}
                        className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                      />
                      <span className="text-sm text-gray-500">{formData.footerTextColor || '#ffffff'}</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2 dark:text-gray-200">Alinhamento dos Componentes</label>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      <select
                        value={formData.footerBackground?.footerAlignment || 'left'}
                        onChange={(e) => updateFooterBackground({ footerAlignment: e.target.value })}
                        className="w-full sm:w-64 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                      >
                        <option value="left">Esquerda</option>
                        <option value="center">Centro</option>
                        <option value="right">Direita</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-200">
                      <input
                        type="checkbox"
                        checked={formData.footerBackground?.showFooterPayments !== false}
                        onChange={(e) => updateFooterBackground({ showFooterPayments: e.target.checked })}
                        className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                      />
                      Exibir pagamentos disponíveis no rodapé
                    </label>
                  </div>

                  <div className="space-y-3 rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                    <label className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-200">
                      <input
                        type="checkbox"
                        checked={formData.footerBackground?.shopMenu?.visible !== false}
                        onChange={(e) => updateFooterBackground({
                          shopMenu: {
                            ...(formData.footerBackground?.shopMenu || {}),
                            visible: e.target.checked
                          }
                        })}
                        className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                      />
                      Exibir menu Loja/Vitrine no rodapé
                    </label>

                    {formData.footerBackground?.shopMenu?.visible !== false && (
                      <div className="flex flex-col gap-2 mt-2">
                        <label className="text-xs font-semibold uppercase tracking-[0.12em] text-gray-500 dark:text-gray-400">
                          Título do Menu
                        </label>
                        <input
                          type="text"
                          value={formData.footerBackground?.shopMenu?.title || 'Loja'}
                          onChange={(e) => updateFooterBackground({
                            shopMenu: {
                              ...(formData.footerBackground?.shopMenu || {}),
                              title: e.target.value
                            }
                          })}
                          placeholder="Ex: Vitrine"
                          className="w-full sm:w-64 rounded-lg border border-gray-200 p-2 text-sm outline-none focus:border-theme-primary focus:ring-1 focus:ring-theme-primary dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                        />
                      </div>
                    )}
                  </div>

                  <div className="space-y-3 rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                    <label className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-200">
                      <input
                        type="checkbox"
                        checked={formData.footerBackground?.serviceMenu?.visible !== false}
                        onChange={(e) => updateFooterBackground({
                          serviceMenu: {
                            ...getDefaultFooterBackground().serviceMenu,
                            ...(formData.footerBackground?.serviceMenu || {}),
                            visible: e.target.checked
                          }
                        })}
                        className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                      />
                      Exibir menu Atendimento no rodapé
                    </label>

                    {formData.footerBackground?.serviceMenu?.visible !== false ? (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-gray-500 dark:text-gray-400">
                          Itens visíveis do menu Atendimento
                        </p>
                        {[
                          { id: 'help_center', label: 'Central de Ajuda' },
                          { id: 'returns', label: 'Devoluções' },
                          { id: 'track_order', label: 'Rastrear Pedido' },
                          { id: 'contact', label: 'Fale Conosco' }
                        ].map((item) => {
                          const hiddenIds = Array.isArray(formData.footerBackground?.serviceMenu?.hiddenIds)
                            ? formData.footerBackground.serviceMenu.hiddenIds
                            : [];
                          const isChecked = !hiddenIds.includes(item.id);

                          return (
                            <label key={item.id} className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) => {
                                  const nextHiddenIds = e.target.checked
                                    ? hiddenIds.filter((id) => id !== item.id)
                                    : Array.from(new Set([...hiddenIds, item.id]));

                                  updateFooterBackground({
                                    serviceMenu: {
                                      ...getDefaultFooterBackground().serviceMenu,
                                      ...(formData.footerBackground?.serviceMenu || {}),
                                      hiddenIds: nextHiddenIds
                                    }
                                  });
                                }}
                                className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                              />
                              {item.label}
                            </label>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
              ) : null}
            </div>

            {/* Social Icons Section */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <button
                type="button"
                onClick={() => toggleVisualBlock('visual-social-icons')}
                className={getVisualBlockButtonClass(isVisualBlockExpanded('visual-social-icons'))}
              >
                <span className="text-sm font-bold text-gray-800 dark:text-gray-100">Ícones de Redes Sociais</span>
                <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${isVisualBlockExpanded('visual-social-icons') ? 'rotate-180' : ''}`} />
              </button>
              {isVisualBlockExpanded('visual-social-icons') ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                {[
                  { key: 'instagramIcon', urlKey: 'instagramUrl', label: 'Instagram', enabledKey: 'instagramIconEnabled' },
                  { key: 'tiktokIcon', urlKey: 'tiktokUrl', label: 'TikTok', enabledKey: 'tiktokIconEnabled' },
                  { key: 'youtubeIcon', urlKey: 'youtubeUrl', label: 'YouTube', enabledKey: 'youtubeIconEnabled' },
                  { key: 'shopeeIcon', urlKey: 'shopeeUrl', label: 'Shopee', enabledKey: 'shopeeIconEnabled' },
                  { key: 'mercadolivreIcon', urlKey: 'mercadolivreUrl', label: 'Mercado Livre', enabledKey: 'mercadolivreIconEnabled' },
                  { key: 'amazonIcon', urlKey: 'amazonUrl', label: 'Amazon', enabledKey: 'amazonIconEnabled' }
                ].map(({ key, urlKey, label, enabledKey }) => (
                  <div key={key}>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">{label}</label>
                      <label className="inline-flex items-center gap-2 text-xs text-gray-500 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={toBooleanSetting(formData[enabledKey], true)}
                          onChange={(e) => setFormData(prev => ({ ...prev, [enabledKey]: e.target.checked }))}
                          className="h-3.5 w-3.5 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                        />
                        Exibir
                      </label>
                    </div>
                    <div className="flex items-center gap-3">
                      <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/5 to-white text-theme-primary-dark dark:from-theme-primary-dark/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark/30 ${visualUploading[key] ? 'opacity-60 pointer-events-none' : 'hover:from-theme-primary/10 hover:to-white hover:border-theme-primary/30 dark:hover:from-theme-primary-dark/30 dark:hover:to-gray-900'}`}>
                        <Upload className="w-3.5 h-3.5" />
                        {visualUploading[key] ? '...' : 'Selecionar'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleVisualUpload(key, e)}
                          disabled={visualUploading[key]}
                        />
                      </label>
                      {formData[key] && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleVisualRemove(key)}
                          className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                        >
                          <X className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                    {resolveImageUrl(formData[key]) && (
                      <div className="mt-2 p-2 bg-gray-50 rounded-lg flex justify-center h-20 items-center dark:bg-gray-800 border dark:border-gray-700">
                        <img 
                          src={resolveImageUrl(formData[key])} 
                          alt={`Preview ${label}`} 
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                    )}
                    <div className="mt-2">
                      <input
                        type="url"
                        value={formData[urlKey] || ''}
                        onChange={(e) => setFormData((prev) => ({ ...prev, [urlKey]: e.target.value }))}
                        placeholder={`URL da ${label}`}
                        className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                      />
                    </div>
                  </div>
                ))}
              </div>
              ) : null}
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <button
                type="button"
                onClick={() => toggleVisualBlock('visual-home-buttons')}
                className={getVisualBlockButtonClass(isVisualBlockExpanded('visual-home-buttons'))}
              >
                <span className="text-sm font-bold text-gray-800 dark:text-gray-100">Botões da Home</span>
                <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${isVisualBlockExpanded('visual-home-buttons') ? 'rotate-180' : ''}`} />
              </button>
              {isVisualBlockExpanded('visual-home-buttons') ? (
              <>
              <label className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
                <input
                  type="checkbox"
                  checked={toBooleanSetting(formData.homeLooseCardsEnabled, true)}
                  onChange={(e) => setFormData((prev) => ({ ...prev, homeLooseCardsEnabled: e.target.checked }))}
                  className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                />
                Exibir cards soltos na home principal
              </label>
              <label className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
                <input
                  type="checkbox"
                  checked={toBooleanSetting(homeButtonsEffects.transparentHeaderOverCarousel, false)}
                  onChange={(e) => updateHomeButtonsEffects({ transparentHeaderOverCarousel: e.target.checked })}
                  className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                />
                Header transparente sobre o carrossel (fundo aparece no hover)
              </label>
              {toBooleanSetting(homeButtonsEffects.transparentHeaderOverCarousel, false) ? (
                <div className="space-y-3 rounded-lg border border-gray-200 p-3 bg-gray-50/60 dark:bg-gray-900/40 dark:border-gray-800">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 sm:w-72">Transparência do header (%)</label>
                    <div className="w-full sm:w-72 flex items-center gap-2">
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="1"
                        value={transparentHeaderOpacityValue}
                        onChange={(e) => updateHomeButtonsEffects({ transparentHeaderOpacity: clampControlValue(e.target.value, 0, 100, 24) })}
                        className="w-full accent-theme-primary"
                      />
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="1"
                        value={transparentHeaderOpacityValue}
                        onChange={(e) => updateHomeButtonsEffects({ transparentHeaderOpacity: clampControlValue(e.target.value, 0, 100, 24) })}
                        className="w-20 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                      />
                    </div>
                    <div className="w-full sm:w-72 sm:ml-[calc(18rem+0.75rem)] sm:-mt-1">
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        {transparentHeaderOpacityValue}%
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 sm:w-72">Transparência da busca (%)</label>
                    <div className="w-full sm:w-72 flex items-center gap-2">
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="1"
                        value={transparentSearchOpacityValue}
                        onChange={(e) => updateHomeButtonsEffects({ transparentSearchOpacity: clampControlValue(e.target.value, 0, 100, 45) })}
                        className="w-full accent-theme-primary"
                      />
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="1"
                        value={transparentSearchOpacityValue}
                        onChange={(e) => updateHomeButtonsEffects({ transparentSearchOpacity: clampControlValue(e.target.value, 0, 100, 45) })}
                        className="w-20 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                      />
                    </div>
                    <div className="w-full sm:w-72 sm:ml-[calc(18rem+0.75rem)] sm:-mt-1">
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        {transparentSearchOpacityValue}%
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 sm:w-72">Desfoque do header (px)</label>
                    <div className="w-full sm:w-72 flex items-center gap-2">
                      <input
                        type="range"
                        min="0"
                        max="20"
                        step="1"
                        value={transparentHeaderBlurValue}
                        onChange={(e) => updateHomeButtonsEffects({ transparentHeaderBlur: clampControlValue(e.target.value, 0, 20, 3) })}
                        className="w-full accent-theme-primary"
                      />
                      <input
                        type="number"
                        min="0"
                        max="20"
                        step="1"
                        value={transparentHeaderBlurValue}
                        onChange={(e) => updateHomeButtonsEffects({ transparentHeaderBlur: clampControlValue(e.target.value, 0, 20, 3) })}
                        className="w-20 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                      />
                    </div>
                    <div className="w-full sm:w-72 sm:ml-[calc(18rem+0.75rem)] sm:-mt-1">
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        {transparentHeaderBlurValue}px
                      </p>
                    </div>
                  </div>
                </div>
              ) : null}
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 sm:w-72">Botão Adicionar no card</label>
                <select
                  value={formData.productAddButtonMode === 'icon_only' ? 'icon_only' : 'text_icon'}
                  onChange={(e) => setFormData((prev) => ({ ...prev, productAddButtonMode: e.target.value === 'icon_only' ? 'icon_only' : 'text_icon' }))}
                  className="w-full sm:w-72 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                >
                  <option value="text_icon">Texto + ícone</option>
                  <option value="icon_only">Somente ícone</option>
                </select>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 sm:w-72">Ícone do botão Adicionar</label>
                <select
                  value={homeButtonsEffects.addIcon || 'shopping_cart'}
                  onChange={(e) => updateHomeButtonsEffects({ addIcon: e.target.value })}
                  className="w-full sm:w-72 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                >
                  <option value="shopping_cart">Carrinho</option>
                  <option value="shopping_bag">Sacola</option>
                  <option value="package">Pacote</option>
                  <option value="gift">Presente</option>
                  <option value="custom">Ícone personalizado</option>
                </select>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 sm:w-72">Tamanho do ícone (px)</label>
                <div className="w-full sm:w-72 flex items-center gap-2">
                  <input
                    type="range"
                    min="12"
                    max="30"
                    step="1"
                    value={addIconSizeValue}
                    onChange={(e) => updateHomeButtonsEffects({ addIconSize: clampControlValue(e.target.value, 12, 30, 20) })}
                    className="w-full accent-theme-primary"
                  />
                  <input
                    type="number"
                    min="12"
                    max="30"
                    step="1"
                    value={addIconSizeValue}
                    onChange={(e) => updateHomeButtonsEffects({ addIconSize: clampControlValue(e.target.value, 12, 30, 20) })}
                    className="w-20 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                  />
                </div>
                <div className="w-full sm:w-72 sm:ml-[calc(18rem+0.75rem)] sm:-mt-1">
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {addIconSizeValue}px
                  </p>
                </div>
              </div>
              <div className="rounded-lg border border-gray-200 p-3 space-y-4 bg-white/60 dark:bg-gray-900 dark:border-gray-800">
                <p className="text-xs font-bold text-gray-600 dark:text-gray-300">Card do produto e página do produto</p>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                  <div className="space-y-3 rounded-lg border border-gray-200 p-3 dark:border-gray-800">
                    <p className="text-xs font-bold text-gray-600 dark:text-gray-300">Marca no card</p>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1 dark:text-gray-400">Fonte</label>
                      <select
                        value={productCardSupplierTextStyle.fontFamily}
                        onChange={(e) => updateProductCardTextStyle('supplierText', { fontFamily: e.target.value })}
                        className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                      >
                        <option value='"DM Sans", sans-serif'>DM Sans</option>
                        <option value='"Arial", sans-serif'>Arial</option>
                        <option value='"Georgia", serif'>Georgia</option>
                        <option value='"Times New Roman", serif'>Times New Roman</option>
                        <option value='"Montserrat", sans-serif'>Montserrat</option>
                        <option value='"Poppins", sans-serif'>Poppins</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1 dark:text-gray-400">Tamanho (px)</label>
                        <input
                          type="number"
                          min="8"
                          max="40"
                          step="1"
                          value={productCardBrandFontSizeDraft}
                          onChange={(e) => setProductCardBrandFontSizeDraft(e.target.value)}
                          onBlur={commitProductCardBrandFontSizeDraft}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') e.currentTarget.blur();
                          }}
                          className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1 dark:text-gray-400">Cor</label>
                        <input
                          type="color"
                          value={productCardSupplierTextStyle.color}
                          onChange={(e) => updateProductCardTextStyle('supplierText', { color: e.target.value })}
                          className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-4">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                        <input
                          type="checkbox"
                          checked={Number(productCardSupplierTextStyle.fontWeight) >= 700}
                          onChange={(e) => updateProductCardTextStyle('supplierText', { fontWeight: e.target.checked ? 700 : 400 })}
                          className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                        />
                        Negrito
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                        <input
                          type="checkbox"
                          checked={Boolean(productCardSupplierTextStyle.italic)}
                          onChange={(e) => updateProductCardTextStyle('supplierText', { italic: e.target.checked })}
                          className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                        />
                        Itálico
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                        <input
                          type="checkbox"
                          checked={productCardSupplierTextStyle.uppercase !== false}
                          onChange={(e) => updateProductCardTextStyle('supplierText', { uppercase: e.target.checked })}
                          className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                        />
                        Maiúsculas
                      </label>
                    </div>
                  </div>
                  <div className="space-y-3 rounded-lg border border-gray-200 p-3 dark:border-gray-800">
                    <p className="text-xs font-bold text-gray-600 dark:text-gray-300">Descrição do card (título)</p>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1 dark:text-gray-400">Fonte</label>
                      <select
                        value={productCardTitleTextStyle.fontFamily}
                        onChange={(e) => updateProductCardTextStyle('titleText', { fontFamily: e.target.value })}
                        className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                      >
                        <option value='"DM Sans", sans-serif'>DM Sans</option>
                        <option value='"Arial", sans-serif'>Arial</option>
                        <option value='"Georgia", serif'>Georgia</option>
                        <option value='"Times New Roman", serif'>Times New Roman</option>
                        <option value='"Montserrat", sans-serif'>Montserrat</option>
                        <option value='"Poppins", sans-serif'>Poppins</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1 dark:text-gray-400">Tamanho (px)</label>
                        <input
                          type="number"
                          min="8"
                          max="40"
                          step="1"
                          value={productCardTitleFontSizeDraft}
                          onChange={(e) => setProductCardTitleFontSizeDraft(e.target.value)}
                          onBlur={commitProductCardTitleFontSizeDraft}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') e.currentTarget.blur();
                          }}
                          className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1 dark:text-gray-400">Cor</label>
                        <input
                          type="color"
                          value={productCardTitleTextStyle.color}
                          onChange={(e) => updateProductCardTextStyle('titleText', { color: e.target.value })}
                          className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-4">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                        <input
                          type="checkbox"
                          checked={Number(productCardTitleTextStyle.fontWeight) >= 700}
                          onChange={(e) => updateProductCardTextStyle('titleText', { fontWeight: e.target.checked ? 700 : 400 })}
                          className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                        />
                        Negrito
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                        <input
                          type="checkbox"
                          checked={Boolean(productCardTitleTextStyle.italic)}
                          onChange={(e) => updateProductCardTextStyle('titleText', { italic: e.target.checked })}
                          className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                        />
                        Itálico
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                        <input
                          type="checkbox"
                          checked={Boolean(productCardTitleTextStyle.uppercase)}
                          onChange={(e) => updateProductCardTextStyle('titleText', { uppercase: e.target.checked })}
                          className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                        />
                        Maiúsculas
                      </label>
                    </div>
                  </div>
                  <div className="space-y-3 rounded-lg border border-gray-200 p-3 dark:border-gray-800">
                    <p className="text-xs font-bold text-gray-600 dark:text-gray-300">Marca na página do produto</p>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1 dark:text-gray-400">Fonte</label>
                      <select
                        value={productDetailBrandTextStyle.fontFamily}
                        onChange={(e) => updateProductCardTextStyle('detailBrandText', { fontFamily: e.target.value })}
                        className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                      >
                        <option value='"DM Sans", sans-serif'>DM Sans</option>
                        <option value='"Arial", sans-serif'>Arial</option>
                        <option value='"Georgia", serif'>Georgia</option>
                        <option value='"Times New Roman", serif'>Times New Roman</option>
                        <option value='"Montserrat", sans-serif'>Montserrat</option>
                        <option value='"Poppins", sans-serif'>Poppins</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1 dark:text-gray-400">Tamanho (px)</label>
                        <input
                          type="number"
                          min="8"
                          max="40"
                          step="1"
                          value={productDetailBrandFontSizeDraft}
                          onChange={(e) => setProductDetailBrandFontSizeDraft(e.target.value)}
                          onBlur={commitProductDetailBrandFontSizeDraft}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') e.currentTarget.blur();
                          }}
                          className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1 dark:text-gray-400">Cor</label>
                        <input
                          type="color"
                          value={productDetailBrandTextStyle.color}
                          onChange={(e) => updateProductCardTextStyle('detailBrandText', { color: e.target.value })}
                          className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-4">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                        <input
                          type="checkbox"
                          checked={Number(productDetailBrandTextStyle.fontWeight) >= 700}
                          onChange={(e) => updateProductCardTextStyle('detailBrandText', { fontWeight: e.target.checked ? 700 : 400 })}
                          className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                        />
                        Negrito
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                        <input
                          type="checkbox"
                          checked={Boolean(productDetailBrandTextStyle.italic)}
                          onChange={(e) => updateProductCardTextStyle('detailBrandText', { italic: e.target.checked })}
                          className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                        />
                        Itálico
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                        <input
                          type="checkbox"
                          checked={Boolean(productDetailBrandTextStyle.uppercase)}
                          onChange={(e) => updateProductCardTextStyle('detailBrandText', { uppercase: e.target.checked })}
                          className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                        />
                        Maiúsculas
                      </label>
                    </div>
                    <div className="space-y-2 border-t border-gray-200 pt-3 dark:border-gray-800">
                      <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400">Link ao clicar na marca</label>
                      <input
                        type="text"
                        value={productCardStyle.detailBrandLink?.url || ''}
                        onChange={(e) => updateProductCardStyle({ detailBrandLink: { ...(productCardStyle.detailBrandLink || {}), url: e.target.value } })}
                        className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        placeholder="Ex: /categoria/perfumes ou https://..."
                      />
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                        <input
                          type="checkbox"
                          checked={Boolean(productCardStyle.detailBrandLink?.openInNewTab)}
                          onChange={(e) => updateProductCardStyle({ detailBrandLink: { ...(productCardStyle.detailBrandLink || {}), openInNewTab: e.target.checked } })}
                          className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                        />
                        Abrir em nova aba
                      </label>
                    </div>
                  </div>
                  <div className="space-y-3 rounded-lg border border-gray-200 p-3 dark:border-gray-800">
                    <p className="text-xs font-bold text-gray-600 dark:text-gray-300">Descrição na página do produto</p>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1 dark:text-gray-400">Fonte</label>
                      <select
                        value={productDetailDescriptionTextStyle.fontFamily}
                        onChange={(e) => updateProductCardTextStyle('detailDescriptionText', { fontFamily: e.target.value })}
                        className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                      >
                        <option value='"DM Sans", sans-serif'>DM Sans</option>
                        <option value='"Arial", sans-serif'>Arial</option>
                        <option value='"Georgia", serif'>Georgia</option>
                        <option value='"Times New Roman", serif'>Times New Roman</option>
                        <option value='"Montserrat", sans-serif'>Montserrat</option>
                        <option value='"Poppins", sans-serif'>Poppins</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1 dark:text-gray-400">Tamanho (px)</label>
                        <input
                          type="number"
                          min="10"
                          max="48"
                          step="1"
                          value={productDetailDescriptionFontSizeDraft}
                          onChange={(e) => setProductDetailDescriptionFontSizeDraft(e.target.value)}
                          onBlur={commitProductDetailDescriptionFontSizeDraft}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') e.currentTarget.blur();
                          }}
                          className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1 dark:text-gray-400">Cor</label>
                        <input
                          type="color"
                          value={productDetailDescriptionTextStyle.color}
                          onChange={(e) => updateProductCardTextStyle('detailDescriptionText', { color: e.target.value })}
                          className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-4">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                        <input
                          type="checkbox"
                          checked={Number(productDetailDescriptionTextStyle.fontWeight) >= 700}
                          onChange={(e) => updateProductCardTextStyle('detailDescriptionText', { fontWeight: e.target.checked ? 700 : 400 })}
                          className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                        />
                        Negrito
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                        <input
                          type="checkbox"
                          checked={Boolean(productDetailDescriptionTextStyle.italic)}
                          onChange={(e) => updateProductCardTextStyle('detailDescriptionText', { italic: e.target.checked })}
                          className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                        />
                        Itálico
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                        <input
                          type="checkbox"
                          checked={Boolean(productDetailDescriptionTextStyle.uppercase)}
                          onChange={(e) => updateProductCardTextStyle('detailDescriptionText', { uppercase: e.target.checked })}
                          className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                        />
                        Maiúsculas
                      </label>
                    </div>
                  </div>
                  <div className="space-y-3 rounded-lg border border-gray-200 p-3 bg-theme-primary/5 dark:bg-theme-primary/10 dark:border-gray-800">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs font-bold text-gray-700 dark:text-gray-200">Imagem principal da página do produto</p>
                      <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-theme-primary shadow-sm dark:bg-gray-900">
                        Global
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400">
                      Esses valores valem para todos os produtos no site.
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1 dark:text-gray-400">Largura no desktop</label>
                        <input
                          type="number"
                          min="4"
                          max="9"
                          step="1"
                          value={productDetailMediaDesktopSpanDraft}
                          onChange={(e) => setProductDetailMediaDesktopSpanDraft(e.target.value)}
                          onBlur={commitProductDetailMediaDesktopSpanDraft}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') e.currentTarget.blur();
                          }}
                          className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        />
                        <p className="mt-1 text-[11px] text-gray-400 dark:text-gray-500">Controla quantas colunas a imagem ocupa no desktop.</p>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1 dark:text-gray-400">Altura do campo (%)</label>
                        <input
                          type="number"
                          min="60"
                          max="120"
                          step="1"
                          value={productDetailMediaHeightPercentDraft}
                          onChange={(e) => setProductDetailMediaHeightPercentDraft(e.target.value)}
                          onBlur={commitProductDetailMediaHeightPercentDraft}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') e.currentTarget.blur();
                          }}
                          className="w-full p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        />
                        <p className="mt-1 text-[11px] text-gray-400 dark:text-gray-500">Valores menores deixam o campo da imagem mais baixo.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              {(homeButtonsEffects.addIcon || 'shopping_cart') === 'custom' ? (
                <div className="rounded-lg border border-dashed border-gray-200 p-3 bg-white/60 dark:bg-gray-900 dark:border-gray-800">
                  <label className="block text-xs font-semibold text-gray-600 mb-2 dark:text-gray-300">Upload do ícone personalizado</label>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/5 to-white text-theme-primary-dark dark:from-theme-primary-dark/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark/30 ${visualUploading.addButtonIcon ? 'opacity-60 pointer-events-none' : 'hover:from-theme-primary/10 hover:to-white hover:border-theme-primary/30 dark:hover:from-theme-primary-dark/30 dark:hover:to-gray-900'}`}>
                      <Upload className="w-3.5 h-3.5" />
                      {visualUploading.addButtonIcon ? 'Enviando...' : 'Selecionar'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleAddButtonIconUpload}
                        disabled={visualUploading.addButtonIcon}
                      />
                    </label>
                    {homeButtonsEffects.addIconUrl ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={handleAddButtonIconRemove}
                        className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    ) : null}
                  </div>
                  {homeButtonsEffects.addIconUrl ? (
                    <div className="mt-2 h-14 w-14 rounded-md border border-gray-200 bg-white p-1 dark:bg-gray-900 dark:border-gray-800">
                      <img
                        src={resolveImageUrl(homeButtonsEffects.addIconUrl)}
                        alt="Ícone personalizado do botão adicionar"
                        className="h-full w-full object-contain"
                      />
                    </div>
                  ) : (
                    <p className="mt-2 text-[11px] text-gray-500 dark:text-gray-400">Envie uma imagem PNG/WebP/SVG para usar como ícone.</p>
                  )}
                </div>
              ) : null}
              <div className="rounded-lg border border-dashed border-gray-200 p-3 bg-white/60 dark:bg-gray-900 dark:border-gray-800 space-y-3">
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300">Botão do Carrinho (Header)</label>
                
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 pb-2 border-b border-gray-100 dark:border-gray-800">
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 sm:w-72">Exibir botão de carrinho</label>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={homeButtonsEffects.showCartButton !== false}
                      onChange={(e) => updateHomeButtonsEffects({ showCartButton: e.target.checked })}
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-theme-primary/30 dark:peer-focus:ring-theme-primary/50 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-theme-primary"></div>
                  </label>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 sm:w-72">Texto do botão carrinho</label>
                  <input
                    type="text"
                    value={homeButtonsEffects.cartLabel ?? 'Meu Carrinho'}
                    onChange={(e) => updateHomeButtonsEffects({ cartLabel: e.target.value })}
                    className="w-full sm:w-72 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    placeholder="Ex: Minha Sacola"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-3 pb-2 border-b border-gray-100 dark:border-gray-800">
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 sm:w-72">Exibir opções "Meus Pedidos" e "Favoritos" no menu Entrar</label>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={homeButtonsEffects.showUserMenuOptions !== false}
                      onChange={(e) => updateHomeButtonsEffects({ showUserMenuOptions: e.target.checked })}
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-theme-primary/30 dark:peer-focus:ring-theme-primary/50 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-theme-primary"></div>
                  </label>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 sm:w-72">Exibição do botão carrinho</label>
                  <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <input
                      type="checkbox"
                      checked={toBooleanSetting(homeButtonsEffects.cartIconOnly, false)}
                      onChange={(e) => updateHomeButtonsEffects({ cartIconOnly: e.target.checked })}
                      className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary/40"
                    />
                    Somente ícone (sem texto)
                  </label>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 sm:w-72">Título do painel do carrinho (h2)</label>
                  <input
                    type="text"
                    value={homeButtonsEffects.cartPanelTitle || 'Carrinho de Compras'}
                    onChange={(e) => updateHomeButtonsEffects({ cartPanelTitle: e.target.value })}
                    className="w-full sm:w-72 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    placeholder="Ex: Minha Sacola"
                  />
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 sm:w-72">Texto do botão limpar carrinho</label>
                  <input
                    type="text"
                    value={homeButtonsEffects.cartClearButtonLabel || 'Limpar carrinho'}
                    onChange={(e) => updateHomeButtonsEffects({ cartClearButtonLabel: e.target.value })}
                    className="w-full sm:w-72 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    placeholder="Ex: Esvaziar sacola"
                  />
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 sm:w-72">Título da mensagem de sacola vazia</label>
                  <input
                    type="text"
                    value={homeButtonsEffects.cartEmptyTitle || 'Sua sacola está vazia'}
                    onChange={(e) => updateHomeButtonsEffects({ cartEmptyTitle: e.target.value })}
                    className="w-full sm:w-72 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    placeholder="Ex: Sua sacola está vazia"
                  />
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 sm:w-72">Mensagem de sacola vazia</label>
                  <input
                    type="text"
                    value={homeButtonsEffects.cartEmptyMessage || 'Você ainda não adicionou nenhum produto à sacola :('}
                    onChange={(e) => updateHomeButtonsEffects({ cartEmptyMessage: e.target.value })}
                    className="w-full sm:w-72 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    placeholder="Ex: Você ainda não adicionou nenhum produto à sacola :("
                  />
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 sm:w-72">Texto do botão da mensagem vazia</label>
                  <input
                    type="text"
                    value={homeButtonsEffects.cartEmptyCtaLabel || 'Continuar Comprando'}
                    onChange={(e) => updateHomeButtonsEffects({ cartEmptyCtaLabel: e.target.value })}
                    className="w-full sm:w-72 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    placeholder="Ex: Continuar Comprando"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-2 dark:text-gray-300">Upload do ícone da mensagem de sacola vazia</label>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/5 to-white text-theme-primary-dark dark:from-theme-primary-dark/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark/30 ${visualUploading.cartEmptyIcon ? 'opacity-60 pointer-events-none' : 'hover:from-theme-primary/10 hover:to-white hover:border-theme-primary/30 dark:hover:from-theme-primary-dark/30 dark:hover:to-gray-900'}`}>
                      <Upload className="w-3.5 h-3.5" />
                      {visualUploading.cartEmptyIcon ? 'Enviando...' : 'Selecionar'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleCartEmptyIconUpload}
                        disabled={visualUploading.cartEmptyIcon}
                      />
                    </label>
                    {homeButtonsEffects.cartEmptyIconUrl ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={handleCartEmptyIconRemove}
                        className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    ) : null}
                  </div>
                  {homeButtonsEffects.cartEmptyIconUrl ? (
                    <div className="mt-2 h-14 w-14 rounded-md border border-gray-200 bg-white p-1 dark:bg-gray-900 dark:border-gray-800">
                      <img
                        src={resolveImageUrl(homeButtonsEffects.cartEmptyIconUrl)}
                        alt="Ícone da mensagem de sacola vazia"
                        className="h-full w-full object-contain"
                      />
                    </div>
                  ) : (
                    <p className="mt-2 text-[11px] text-gray-500 dark:text-gray-400">Envie uma imagem PNG/WebP/SVG para a mensagem de sacola vazia.</p>
                  )}
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 sm:w-72">Ícone do botão carrinho</label>
                  <select
                    value={homeButtonsEffects.cartIcon || 'shopping_cart'}
                    onChange={(e) => updateHomeButtonsEffects({ cartIcon: e.target.value })}
                    className="w-full sm:w-72 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                  >
                    <option value="shopping_cart">Carrinho</option>
                    <option value="shopping_bag">Sacola</option>
                    <option value="package">Pacote</option>
                    <option value="gift">Presente</option>
                    <option value="custom">Ícone personalizado</option>
                  </select>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 sm:w-72">Tamanho do ícone do carrinho (px)</label>
                  <div className="w-full sm:w-72 flex items-center gap-2">
                    <input
                      type="range"
                      min="16"
                      max="56"
                      step="1"
                      value={cartIconSizeValue}
                      onChange={(e) => updateHomeButtonsEffects({ cartIconSize: clampControlValue(e.target.value, 16, 56, 36) })}
                      className="w-full accent-theme-primary"
                    />
                    <input
                      type="number"
                      min="16"
                      max="56"
                      step="1"
                      value={cartIconSizeValue}
                      onChange={(e) => updateHomeButtonsEffects({ cartIconSize: clampControlValue(e.target.value, 16, 56, 36) })}
                      className="w-20 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    />
                  </div>
                  <div className="w-full sm:w-72 sm:ml-[calc(18rem+0.75rem)] sm:-mt-1">
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {cartIconSizeValue}px
                    </p>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 sm:w-72">Tamanho da amostra da cor no carrinho (px)</label>
                  <div className="w-full sm:w-72 flex items-center gap-2">
                    <input
                      type="range"
                      min="10"
                      max="40"
                      step="1"
                      value={cartColorSwatchSizeValue}
                      onChange={(e) => updateHomeButtonsEffects({ cartColorSwatchSize: clampControlValue(e.target.value, 10, 40, 16) })}
                      className="w-full accent-theme-primary"
                    />
                    <input
                      type="number"
                      min="10"
                      max="40"
                      step="1"
                      value={cartColorSwatchSizeValue}
                      onChange={(e) => updateHomeButtonsEffects({ cartColorSwatchSize: clampControlValue(e.target.value, 10, 40, 16) })}
                      className="w-20 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    />
                  </div>
                  <div className="w-full sm:w-72 sm:ml-[calc(18rem+0.75rem)] sm:-mt-1">
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {cartColorSwatchSizeValue}px
                    </p>
                  </div>
                </div>
                {(homeButtonsEffects.cartIcon || 'shopping_cart') === 'custom' ? (
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-2 dark:text-gray-300">Upload do ícone personalizado do carrinho</label>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition border bg-gradient-to-r from-theme-primary/5 to-white text-theme-primary-dark dark:from-theme-primary-dark/20 dark:to-gray-900 dark:text-theme-primary-light dark:border-theme-primary-dark/30 ${visualUploading.cartButtonIcon ? 'opacity-60 pointer-events-none' : 'hover:from-theme-primary/10 hover:to-white hover:border-theme-primary/30 dark:hover:from-theme-primary-dark/30 dark:hover:to-gray-900'}`}>
                        <Upload className="w-3.5 h-3.5" />
                        {visualUploading.cartButtonIcon ? 'Enviando...' : 'Selecionar'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleCartButtonIconUpload}
                          disabled={visualUploading.cartButtonIcon}
                        />
                      </label>
                      {homeButtonsEffects.cartIconUrl ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={handleCartButtonIconRemove}
                          className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      ) : null}
                    </div>
                    {homeButtonsEffects.cartIconUrl ? (
                      <div className="mt-2 h-14 w-14 rounded-md border border-gray-200 bg-white p-1 dark:bg-gray-900 dark:border-gray-800">
                        <img
                          src={resolveImageUrl(homeButtonsEffects.cartIconUrl)}
                          alt="Ícone personalizado do carrinho"
                          className="h-full w-full object-contain"
                        />
                      </div>
                    ) : (
                      <p className="mt-2 text-[11px] text-gray-500 dark:text-gray-400">Envie uma imagem PNG/WebP/SVG para o botão do carrinho.</p>
                    )}
                  </div>
                ) : null}
              </div>
              </>
              ) : null}
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <button
                type="button"
                onClick={() => toggleVisualBlock('visual-search-bar')}
                className={getVisualBlockButtonClass(isVisualBlockExpanded('visual-search-bar'))}
              >
                <span className="text-sm font-bold text-gray-800 dark:text-gray-100">Barra de Pesquisa</span>
                <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${isVisualBlockExpanded('visual-search-bar') ? 'rotate-180' : ''}`} />
              </button>
              {isVisualBlockExpanded('visual-search-bar') ? (
              <>
              <div className="space-y-4 p-4 bg-gray-50 rounded-lg dark:bg-gray-800/50 border dark:border-gray-800">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <label className="text-sm text-gray-600 dark:text-gray-300 w-24">Estilo</label>
                  <select
                    value={searchBarStyle.variant || 'classic'}
                    onChange={(e) => updateSearchBarStyle({ variant: e.target.value })}
                  className="w-full sm:w-64 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                >
                    <option value="classic">Clássico</option>
                    <option value="soft">Suave</option>
                    <option value="flat">Plano</option>
                  </select>
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Fundo</label>
                    <input
                      type="color"
                      value={searchBarStyle.backgroundColor || '#ffffff'}
                      onChange={(e) => updateSearchBarStyle({ backgroundColor: e.target.value })}
                      className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Borda</label>
                    <input
                      type="color"
                      value={searchBarStyle.borderColor || '#e5e7eb'}
                      onChange={(e) => updateSearchBarStyle({ borderColor: e.target.value })}
                      className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Texto</label>
                    <input
                      type="color"
                      value={searchBarStyle.textColor || '#4b5563'}
                      onChange={(e) => updateSearchBarStyle({ textColor: e.target.value })}
                      className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Placeholder</label>
                    <input
                      type="color"
                      value={searchBarStyle.placeholderColor || '#9ca3af'}
                      onChange={(e) => updateSearchBarStyle({ placeholderColor: e.target.value })}
                      className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-sm text-gray-600 dark:text-gray-300">Texto do Placeholder</label>
                  <input
                    type="text"
                    value={searchBarStyle.placeholderText || 'Buscar produtos...'}
                    onChange={(e) => updateSearchBarStyle({ placeholderText: e.target.value })}
                    className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                  />
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Raio</label>
                    <input
                      type="range"
                      min="0"
                      max="1000"
                      step="1"
                      value={Number(searchBarStyle.radius ?? 999)}
                      onChange={(e) => updateSearchBarStyle({ radius: Number(e.target.value) })}
                      className="w-32 accent-theme-primary"
                    />
                    <input
                      type="number"
                      min="0"
                      max="1000"
                      step="1"
                      value={Number(searchBarStyle.radius ?? 999)}
                      onChange={(e) => updateSearchBarStyle({ radius: Number(e.target.value) })}
                      className="w-20 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Largura</label>
                    <input
                      type="range"
                      min="0"
                      max="6"
                      step="1"
                      value={Number(searchBarStyle.borderWidth ?? 1)}
                      onChange={(e) => updateSearchBarStyle({ borderWidth: Number(e.target.value) })}
                      className="w-24 accent-theme-primary"
                    />
                    <input
                      type="number"
                      min="0"
                      max="6"
                      step="1"
                      value={Number(searchBarStyle.borderWidth ?? 1)}
                      onChange={(e) => updateSearchBarStyle({ borderWidth: Number(e.target.value) })}
                      className="w-16 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Sombra</label>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="1"
                      value={Number(searchBarStyle.shadowStrength ?? 20)}
                      onChange={(e) => updateSearchBarStyle({ shadowStrength: Number(e.target.value) })}
                      className="w-24 accent-theme-primary"
                    />
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      value={Number(searchBarStyle.shadowStrength ?? 20)}
                      onChange={(e) => updateSearchBarStyle({ shadowStrength: Number(e.target.value) })}
                      className="w-16 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Glow</label>
                    <input
                      type="color"
                      value={searchBarStyle.glowColor || '#f59e0b'}
                      onChange={(e) => updateSearchBarStyle({ glowColor: e.target.value })}
                      className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Intensidade</label>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="1"
                      value={Number(searchBarStyle.glowStrength ?? 50)}
                      onChange={(e) => updateSearchBarStyle({ glowStrength: Number(e.target.value) })}
                      className="w-24 accent-theme-primary"
                    />
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      value={Number(searchBarStyle.glowStrength ?? 50)}
                      onChange={(e) => updateSearchBarStyle({ glowStrength: Number(e.target.value) })}
                      className="w-16 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Hover</label>
                    <input
                      type="number"
                      min="1"
                      max="1.2"
                      step="0.01"
                      value={Number(searchBarStyle.hoverScale ?? 1.01)}
                      onChange={(e) => updateSearchBarStyle({ hoverScale: Number(e.target.value) })}
                      className="w-20 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Focus</label>
                    <input
                      type="color"
                      value={searchBarStyle.focusRingColor || '#a855f7'}
                      onChange={(e) => updateSearchBarStyle({ focusRingColor: e.target.value })}
                      className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Largura</label>
                    <input
                      type="range"
                      min="0"
                      max="8"
                      step="1"
                      value={Number(searchBarStyle.focusRingWidth ?? 2)}
                      onChange={(e) => updateSearchBarStyle({ focusRingWidth: Number(e.target.value) })}
                      className="w-24 accent-theme-primary"
                    />
                    <input
                      type="number"
                      min="0"
                      max="8"
                      step="1"
                      value={Number(searchBarStyle.focusRingWidth ?? 2)}
                      onChange={(e) => updateSearchBarStyle({ focusRingWidth: Number(e.target.value) })}
                      className="w-16 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Scale</label>
                    <input
                      type="number"
                      min="1"
                      max="1.2"
                      step="0.01"
                      value={Number(searchBarStyle.focusScale ?? 1)}
                      onChange={(e) => updateSearchBarStyle({ focusScale: Number(e.target.value) })}
                      className="w-20 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4 p-4 bg-gray-50 rounded-lg dark:bg-gray-800/50 border dark:border-gray-800">
                <div className="text-sm font-semibold text-gray-700 dark:text-gray-200">Botão de Busca</div>
                <div className="grid md:grid-cols-3 gap-4">
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Gradiente 1</label>
                    <input
                      type="color"
                      value={searchBarStyle.buttonFrom || '#facc15'}
                      onChange={(e) => updateSearchBarStyle({ buttonFrom: e.target.value })}
                      className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Gradiente 2</label>
                    <input
                      type="color"
                      value={searchBarStyle.buttonTo || '#f97316'}
                      onChange={(e) => updateSearchBarStyle({ buttonTo: e.target.value })}
                      className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Ícone</label>
                    <input
                      type="color"
                      value={searchBarStyle.buttonIconColor || '#ffffff'}
                      onChange={(e) => updateSearchBarStyle({ buttonIconColor: e.target.value })}
                      className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Borda</label>
                    <input
                      type="color"
                      value={searchBarStyle.buttonBorderColor || '#ffffff'}
                      onChange={(e) => updateSearchBarStyle({ buttonBorderColor: e.target.value })}
                      className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Alpha</label>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="1"
                      value={Math.round(Number(searchBarStyle.buttonBorderAlpha ?? 0.5) * 100)}
                      onChange={(e) => updateSearchBarStyle({ buttonBorderAlpha: Number(e.target.value) / 100 })}
                      className="w-24 accent-theme-primary"
                    />
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      value={Math.round(Number(searchBarStyle.buttonBorderAlpha ?? 0.5) * 100)}
                      onChange={(e) => updateSearchBarStyle({ buttonBorderAlpha: Number(e.target.value) / 100 })}
                      className="w-16 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Hover</label>
                    <input
                      type="number"
                      min="1"
                      max="1.2"
                      step="0.01"
                      value={Number(searchBarStyle.buttonHoverScale ?? 1.05)}
                      onChange={(e) => updateSearchBarStyle({ buttonHoverScale: Number(e.target.value) })}
                      className="w-20 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Active</label>
                    <input
                      type="number"
                      min="0.9"
                      max="1"
                      step="0.01"
                      value={Number(searchBarStyle.buttonActiveScale ?? 0.98)}
                      onChange={(e) => updateSearchBarStyle({ buttonActiveScale: Number(e.target.value) })}
                      className="w-20 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={searchBarStyle.buttonShimmer ?? true}
                      onChange={(e) => updateSearchBarStyle({ buttonShimmer: e.target.checked })}
                      className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer"
                    />
                    <span className="text-sm text-gray-600 dark:text-gray-300">Shimmer</span>
                  </div>
                </div>
              </div>
              <div className="space-y-4 p-4 bg-gray-50 rounded-lg dark:bg-gray-800/50 border dark:border-gray-800">
                <div>
                  <div className="text-sm font-semibold text-gray-700 dark:text-gray-200">Inteligência da Busca</div>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Controle manualmente busca sem acento, tolerância a separadores e pequenos erros de digitação.
                  </p>
                </div>
                <div className="grid md:grid-cols-2 gap-3">
                  <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                    <input
                      type="checkbox"
                      checked={searchBarStyle.ignoreAccents !== false}
                      onChange={(e) => updateSearchBarStyle({ ignoreAccents: e.target.checked })}
                      className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer"
                    />
                    <span>Ignorar acentos</span>
                  </label>
                  <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                    <input
                      type="checkbox"
                      checked={searchBarStyle.ignoreSpecialCharacters !== false}
                      onChange={(e) => updateSearchBarStyle({ ignoreSpecialCharacters: e.target.checked })}
                      className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer"
                    />
                    <span>Ignorar pontuação e símbolos</span>
                  </label>
                  <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                    <input
                      type="checkbox"
                      checked={searchBarStyle.ignoreWordSeparators !== false}
                      onChange={(e) => updateSearchBarStyle({ ignoreWordSeparators: e.target.checked })}
                      className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer"
                    />
                    <span>Ignorar espaços e separadores</span>
                  </label>
                  <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                    <input
                      type="checkbox"
                      checked={searchBarStyle.fuzzyEnabled !== false}
                      onChange={(e) => updateSearchBarStyle({ fuzzyEnabled: e.target.checked })}
                      className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer"
                    />
                    <span>Permitir erros de digitação</span>
                  </label>
                </div>
                <div className="grid md:grid-cols-3 gap-4">
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Erro curto</label>
                    <input
                      type="range"
                      min="0"
                      max="2"
                      step="1"
                      value={Number(searchBarStyle.fuzzyShortWordDistance ?? 1)}
                      onChange={(e) => updateSearchBarStyle({ fuzzyShortWordDistance: Number(e.target.value) })}
                      disabled={searchBarStyle.fuzzyEnabled === false}
                      className="w-24 accent-theme-primary disabled:opacity-40"
                    />
                    <input
                      type="number"
                      min="0"
                      max="2"
                      step="1"
                      value={Number(searchBarStyle.fuzzyShortWordDistance ?? 1)}
                      onChange={(e) => updateSearchBarStyle({ fuzzyShortWordDistance: Number(e.target.value) })}
                      disabled={searchBarStyle.fuzzyEnabled === false}
                      className="w-16 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none disabled:opacity-40 dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Erro médio</label>
                    <input
                      type="range"
                      min="0"
                      max="3"
                      step="1"
                      value={Number(searchBarStyle.fuzzyMediumWordDistance ?? 2)}
                      onChange={(e) => updateSearchBarStyle({ fuzzyMediumWordDistance: Number(e.target.value) })}
                      disabled={searchBarStyle.fuzzyEnabled === false}
                      className="w-24 accent-theme-primary disabled:opacity-40"
                    />
                    <input
                      type="number"
                      min="0"
                      max="3"
                      step="1"
                      value={Number(searchBarStyle.fuzzyMediumWordDistance ?? 2)}
                      onChange={(e) => updateSearchBarStyle({ fuzzyMediumWordDistance: Number(e.target.value) })}
                      disabled={searchBarStyle.fuzzyEnabled === false}
                      className="w-16 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none disabled:opacity-40 dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-300">Erro longo</label>
                    <input
                      type="range"
                      min="0"
                      max="4"
                      step="1"
                      value={Number(searchBarStyle.fuzzyLongWordDistance ?? 3)}
                      onChange={(e) => updateSearchBarStyle({ fuzzyLongWordDistance: Number(e.target.value) })}
                      disabled={searchBarStyle.fuzzyEnabled === false}
                      className="w-24 accent-theme-primary disabled:opacity-40"
                    />
                    <input
                      type="number"
                      min="0"
                      max="4"
                      step="1"
                      value={Number(searchBarStyle.fuzzyLongWordDistance ?? 3)}
                      onChange={(e) => updateSearchBarStyle({ fuzzyLongWordDistance: Number(e.target.value) })}
                      disabled={searchBarStyle.fuzzyEnabled === false}
                      className="w-16 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none disabled:opacity-40 dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    />
                  </div>
                </div>
              </div>
              </>
              ) : null}
            </div>

            {/* Header Stars Effect Section */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <button
                type="button"
                onClick={() => toggleVisualBlock('visual-header-stars')}
                className={getVisualBlockButtonClass(isVisualBlockExpanded('visual-header-stars'))}
              >
                <span className="inline-flex items-center gap-2 text-sm font-bold text-gray-800 dark:text-gray-100">
                  <Star className="w-4 h-4 text-theme-primary" />
                  Efeito de Estrelas (Background)
                </span>
                <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${isVisualBlockExpanded('visual-header-stars') ? 'rotate-180' : ''}`} />
              </button>
              {isVisualBlockExpanded('visual-header-stars') ? (
              
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={headerStarsEffect.enabled}
                      onChange={(e) => updateHeaderStarsEffect({ enabled: e.target.checked })}
                      className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-5 h-5"
                    />
                    <span className="font-medium text-gray-700 dark:text-gray-200">Habilitar Efeito</span>
                  </label>
                </div>

                {headerStarsEffect.enabled && (
                  <div className="grid md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className="space-y-4">
                      <div>
                        <div className="flex justify-between mb-1">
                          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Opacidade (%)</label>
                          <span className="text-sm text-gray-500">{headerStarsEffect.opacity}%</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={headerStarsEffect.opacity}
                          onChange={(e) => updateHeaderStarsEffect({ opacity: Number(e.target.value) })}
                          className="w-full accent-theme-primary"
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Velocidade da Animação</label>
                        <select
                          value={headerStarsEffect.animationSpeed}
                          onChange={(e) => updateHeaderStarsEffect({ animationSpeed: e.target.value })}
                          className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        >
                          <option value="slow">Lento</option>
                          <option value="normal">Normal</option>
                          <option value="fast">Rápido</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-4">
                       <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">URL da Imagem (Textura)</label>
                        <input
                          type="text"
                          value={headerStarsEffect.image}
                          onChange={(e) => updateHeaderStarsEffect({ image: e.target.value })}
                          className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                          placeholder="https://..."
                        />
                        <p className="text-xs text-gray-500 mt-1">Padrão: Transparent Textures Stardust</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              ) : null}
            </div>

            {/* Scrollbar Section */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <button
                type="button"
                onClick={() => toggleVisualBlock('visual-scrollbar')}
                className={getVisualBlockButtonClass(isVisualBlockExpanded('visual-scrollbar'))}
              >
                <span className="text-sm font-bold text-gray-800 dark:text-gray-100">Barra de Rolagem (Scrollbar)</span>
                <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${isVisualBlockExpanded('visual-scrollbar') ? 'rotate-180' : ''}`} />
              </button>
              {isVisualBlockExpanded('visual-scrollbar') ? (
              
              <div className="space-y-4 p-4 bg-gray-50 rounded-lg dark:bg-gray-800/50 border dark:border-gray-800">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-400 w-24">Tipo</label>
                    <select
                      value={formData.scrollbar?.type || 'gradient'}
                      onChange={(e) => setFormData(prev => ({ ...prev, scrollbar: { ...prev.scrollbar, type: e.target.value } }))}
                      className="w-full sm:w-64 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                    >
                      <option value="solid">Cor sólida</option>
                      <option value="gradient">Gradiente</option>
                    </select>
                  </div>

                  {formData.scrollbar?.type === 'solid' && (
                    <div className="flex items-center gap-4">
                      <label className="text-sm text-gray-600 dark:text-gray-300 w-24">Cor</label>
                      <input
                        type="color"
                        value={formData.scrollbar?.thumbColor || '#a855f7'}
                        onChange={(e) => setFormData(prev => ({ ...prev, scrollbar: { ...prev.scrollbar, thumbColor: e.target.value } }))}
                        className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                      />
                    </div>
                  )}

                  {(formData.scrollbar?.type === 'gradient' || !formData.scrollbar?.type) && (
                    <div className="flex flex-wrap items-center gap-4">
                      <div className="flex items-center gap-2">
                        <label className="text-sm text-gray-600 dark:text-gray-300">Cor Inicial</label>
                        <input
                          type="color"
                          value={formData.scrollbar?.gradientFrom || '#a855f7'}
                          onChange={(e) => setFormData(prev => ({ ...prev, scrollbar: { ...prev.scrollbar, gradientFrom: e.target.value } }))}
                          className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="text-sm text-gray-600 dark:text-gray-300">Cor Final</label>
                        <input
                          type="color"
                          value={formData.scrollbar?.gradientTo || '#ec4899'}
                          onChange={(e) => setFormData(prev => ({ ...prev, scrollbar: { ...prev.scrollbar, gradientTo: e.target.value } }))}
                          className="h-10 w-14 rounded border border-gray-200 bg-white dark:border-gray-800 cursor-pointer"
                        />
                      </div>
                    </div>
                  )}
              </div>
              ) : null}
            </div>

          </motion.div>
        );

      case 'email':
        return (
          <motion.div 
            key="email"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <button
                type="button"
                onClick={() => toggleEmailBlock('email-contact')}
                className={getVisualBlockButtonClass(isEmailBlockExpanded('email-contact'))}
              >
                <span className="inline-flex items-center gap-2 text-sm font-bold text-gray-800 dark:text-gray-100">
                  <Mail className="w-4 h-4 text-theme-primary" />
                  E-mail de Contato do Site
                </span>
                <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${isEmailBlockExpanded('email-contact') ? 'rotate-180' : ''}`} />
              </button>
              {isEmailBlockExpanded('email-contact') ? (
              <>
              <div className="grid md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">E-mail de Contato</label>
                  <input
                    type="email"
                    value={formData.contactEmail || ''}
                    onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                    placeholder="contato@seudominio.com"
                  />
                  <p className="text-xs text-gray-500 mt-1 dark:text-gray-400">
                    Este endereço é usado como contato principal do site (ex.: páginas de contato e comunicações institucionais).
                  </p>
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t gap-3 dark:border-gray-800">
                <Button onClick={() => saveEmailSettings('Contato')} size="lg" className="bg-theme-primary hover:bg-theme-primary/90 text-theme-primary-foreground shadow-lg shadow-theme-primary/20">
                  <Save className="w-5 h-5 mr-2" />
                  Salvar Contato
                </Button>
              </div>
              </>
              ) : null}
            </div>

            {/* Transactional Email Settings */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
                <button
                  type="button"
                  onClick={() => toggleEmailBlock('email-system')}
                  className={getVisualBlockButtonClass(isEmailBlockExpanded('email-system'))}
                >
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-gray-800 dark:text-gray-100">
                    <Shield className="w-4 h-4 text-theme-primary" />
                    E-mail do Sistema (Códigos, Recuperação)
                  </span>
                  <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${isEmailBlockExpanded('email-system') ? 'rotate-180' : ''}`} />
                </button>
                {isEmailBlockExpanded('email-system') ? (
                <>
                <div className="grid md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Host SMTP</label>
                        <input 
                            type="text" 
                            value={emailSettings.smtp_host || ''}
                            onChange={(e) => setEmailSettings({...emailSettings, smtp_host: e.target.value})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="smtp.gmail.com"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Porta SMTP</label>
                        <input 
                            type="number" 
                            value={emailSettings.smtp_port || 587}
                            onChange={(e) => setEmailSettings({...emailSettings, smtp_port: parseInt(e.target.value)})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="587"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Usuário SMTP</label>
                        <input 
                            type="text" 
                            value={emailSettings.smtp_user || ''}
                            onChange={(e) => setEmailSettings({...emailSettings, smtp_user: e.target.value})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="seu-email@gmail.com"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Senha SMTP</label>
                        <input 
                            type="password" 
                            value={emailSettings.smtp_pass || ''}
                            onChange={(e) => setEmailSettings({...emailSettings, smtp_pass: e.target.value})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="Deixe vazio para manter a atual"
                        />
                    </div>
                    <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">E-mail de Envio (From)</label>
                        <input 
                            type="text" 
                            value={emailSettings.email_from || ''}
                            onChange={(e) => setEmailSettings({...emailSettings, email_from: e.target.value})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="noreply@Artesão Conectado.com"
                        />
                    </div>
                    <div className="md:col-span-2 flex items-center pt-2">
                        <label className="flex items-center space-x-2 cursor-pointer select-none">
                            <input 
                                type="checkbox"
                                checked={emailSettings.smtp_secure || false}
                                onChange={(e) => setEmailSettings({...emailSettings, smtp_secure: e.target.checked})}
                                className="w-5 h-5 text-theme-primary rounded focus:ring-theme-primary border-gray-300 dark:border-gray-700 dark:bg-gray-900"
                            />
                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Usar conexão segura (SSL/TLS)</span>
                        </label>
                    </div>
                </div>

                <div className="flex justify-end pt-4 border-t gap-3 dark:border-gray-800">
                  <Button 
                    type="button" 
                    onClick={() => testEmailSettings('transactional')} 
                    disabled={testingEmail}
                    variant="outline"
                    className="bg-theme-primary text-theme-primary-foreground hover:bg-theme-primary/90 border-theme-primary dark:bg-theme-primary dark:text-theme-primary-foreground dark:hover:bg-theme-primary/90 dark:border-theme-primary"
                  >
                    {testingEmail ? 'Testando...' : 'Testar Conexão Sistema'}
                  </Button>
                  <Button onClick={() => saveEmailSettings('Sistema')} size="lg" className="bg-theme-primary hover:bg-theme-primary/90 text-theme-primary-foreground shadow-lg shadow-theme-primary/20">
                    <Save className="w-5 h-5 mr-2" />
                    Salvar Sistema
                  </Button>
                </div>
                </>
                ) : null}
            </div>

            {/* Newsletter Email Settings */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
                <button
                  type="button"
                  onClick={() => toggleEmailBlock('email-newsletter')}
                  className={getVisualBlockButtonClass(isEmailBlockExpanded('email-newsletter'))}
                >
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-gray-800 dark:text-gray-100">
                    <Mail className="w-4 h-4 text-theme-primary" />
                    E-mail de Marketing (Newsletter)
                  </span>
                  <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${isEmailBlockExpanded('email-newsletter') ? 'rotate-180' : ''}`} />
                </button>
                {isEmailBlockExpanded('email-newsletter') ? (
                <>
                <div className="grid md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Host SMTP</label>
                        <input 
                            type="text" 
                            value={emailSettings.newsletter_smtp_host || ''}
                            onChange={(e) => setEmailSettings({...emailSettings, newsletter_smtp_host: e.target.value})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="smtp.marketing.com"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Porta SMTP</label>
                        <input 
                            type="number" 
                            value={emailSettings.newsletter_smtp_port || 587}
                            onChange={(e) => setEmailSettings({...emailSettings, newsletter_smtp_port: parseInt(e.target.value)})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="587"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Usuário SMTP</label>
                        <input 
                            type="text" 
                            value={emailSettings.newsletter_smtp_user || ''}
                            onChange={(e) => setEmailSettings({...emailSettings, newsletter_smtp_user: e.target.value})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="marketing@Artesão Conectado.com"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Senha SMTP</label>
                        <input 
                            type="password" 
                            value={emailSettings.newsletter_smtp_pass || ''}
                            onChange={(e) => setEmailSettings({...emailSettings, newsletter_smtp_pass: e.target.value})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="Deixe vazio para manter a atual"
                        />
                    </div>
                    <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">E-mail de Envio (From)</label>
                        <input 
                            type="text" 
                            value={emailSettings.newsletter_email_from || ''}
                            onChange={(e) => setEmailSettings({...emailSettings, newsletter_email_from: e.target.value})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="news@Artesão Conectado.com"
                        />
                    </div>
                    <div className="md:col-span-2 flex items-center pt-2">
                        <label className="flex items-center space-x-2 cursor-pointer select-none">
                            <input 
                                type="checkbox"
                                checked={emailSettings.newsletter_smtp_secure || false}
                                onChange={(e) => setEmailSettings({...emailSettings, newsletter_smtp_secure: e.target.checked})}
                                className="w-5 h-5 text-theme-primary rounded focus:ring-theme-primary border-gray-300 dark:border-gray-700 dark:bg-gray-900"
                            />
                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Usar conexão segura (SSL/TLS)</span>
                        </label>
                    </div>
                </div>

                <div className="flex justify-end pt-4 border-t gap-3 dark:border-gray-800">
                  <Button 
                    type="button" 
                    onClick={() => testEmailSettings('newsletter')} 
                    disabled={testingNewsletterEmail}
                    variant="outline"
                    className="bg-theme-primary text-theme-primary-foreground hover:bg-theme-primary/90 border-theme-primary dark:bg-theme-primary dark:text-theme-primary-foreground dark:hover:bg-theme-primary/90 dark:border-theme-primary"
                  >
                    {testingNewsletterEmail ? 'Testando...' : 'Testar Conexão Marketing'}
                  </Button>
                  <Button onClick={() => saveEmailSettings('Marketing')} size="lg" className="bg-theme-primary hover:bg-theme-primary/90 text-theme-primary-foreground shadow-lg shadow-theme-primary/20">
                    <Save className="w-5 h-5 mr-2" />
                    Salvar Marketing
                  </Button>
                </div>
                </>
                ) : null}
            </div>

            {/* Order Notification Email Settings */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
                <button
                  type="button"
                  onClick={() => toggleEmailBlock('email-orders')}
                  className={getVisualBlockButtonClass(isEmailBlockExpanded('email-orders'))}
                >
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-gray-800 dark:text-gray-100">
                    <Bell className="w-4 h-4 text-theme-primary" />
                    Notificações de Pedidos (Alertas)
                  </span>
                  <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${isEmailBlockExpanded('email-orders') ? 'rotate-180' : ''}`} />
                </button>
                {isEmailBlockExpanded('email-orders') ? (
                <>
                <div className="grid md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Host SMTP</label>
                        <input 
                            type="text" 
                            value={emailSettings.orders_smtp_host || ''}
                            onChange={(e) => setEmailSettings({...emailSettings, orders_smtp_host: e.target.value})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="smtp.zoho.com"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Porta SMTP</label>
                        <input 
                            type="number" 
                            value={emailSettings.orders_smtp_port || 587}
                            onChange={(e) => setEmailSettings({...emailSettings, orders_smtp_port: parseInt(e.target.value)})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="587"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Usuário SMTP</label>
                        <input 
                            type="text" 
                            value={emailSettings.orders_smtp_user || ''}
                            onChange={(e) => setEmailSettings({...emailSettings, orders_smtp_user: e.target.value})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="pedidos@Artesão Conectado.com"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Senha SMTP</label>
                        <input 
                            type="password" 
                            value={emailSettings.orders_smtp_pass || ''}
                            onChange={(e) => setEmailSettings({...emailSettings, orders_smtp_pass: e.target.value})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="Deixe vazio para manter a atual"
                        />
                    </div>
                    <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">E-mail de Envio (From)</label>
                        <input 
                            type="text" 
                            value={emailSettings.orders_email_from || ''}
                            onChange={(e) => setEmailSettings({...emailSettings, orders_email_from: e.target.value})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="pedidos@Artesão Conectado.com"
                        />
                    </div>
                    <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">E-mail para Receber Notificações</label>
                        <input 
                            type="text" 
                            value={emailSettings.orders_notification_email || ''}
                            onChange={(e) => setEmailSettings({...emailSettings, orders_notification_email: e.target.value})}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                            placeholder="admin@Artesão Conectado.com"
                        />
                        <p className="text-xs text-gray-500 mt-1 dark:text-gray-400">Este endereço receberá um e-mail sempre que um novo pedido for criado.</p>
                    </div>
                    <div className="md:col-span-2 flex items-center pt-2">
                        <label className="flex items-center space-x-2 cursor-pointer select-none">
                            <input 
                                type="checkbox"
                                checked={emailSettings.orders_smtp_secure || false}
                                onChange={(e) => setEmailSettings({...emailSettings, orders_smtp_secure: e.target.checked})}
                                className="w-5 h-5 text-theme-primary rounded focus:ring-theme-primary border-gray-300 dark:border-gray-700 dark:bg-gray-900"
                            />
                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Usar conexão segura (SSL/TLS)</span>
                        </label>
                    </div>
                </div>

                <div className="flex justify-end pt-4 border-t gap-3 dark:border-gray-800">
                  <Button 
                    type="button" 
                    onClick={() => testEmailSettings('orders')} 
                    disabled={testingOrderEmail}
                    variant="outline"
                    className="bg-theme-primary text-theme-primary-foreground hover:bg-theme-primary/90 border-theme-primary dark:bg-theme-primary dark:text-theme-primary-foreground dark:hover:bg-theme-primary/90 dark:border-theme-primary"
                  >
                    {testingOrderEmail ? 'Testando...' : 'Testar Conexão Pedidos'}
                  </Button>
                  <Button onClick={() => saveEmailSettings('Pedidos')} size="lg" className="bg-theme-primary hover:bg-theme-primary/90 text-theme-primary-foreground shadow-lg shadow-theme-primary/20">
                    <Save className="w-5 h-5 mr-2" />
                    Salvar Pedidos
                  </Button>
                </div>
                </>
                ) : null}
            </div>
          </motion.div>
        );

      case 'olist': {
        const config = olistConfig?.config || {};
        const activeProvider = olistConfig?.activeProvider || null;
        const providerCatalog = Array.isArray(olistConfig?.providers) ? olistConfig.providers : [];
        const activeProviderReady = Boolean(activeProvider?.implementationReady ?? activeProvider);
        const activeProviderCapabilities = Array.isArray(activeProvider?.capabilities) ? activeProvider.capabilities : [];
        const connectionEstablished = Boolean(config.connectionEstablished || activeProvider?.connectionEstablished);
        const activeProviderOperational = activeProvider?.authType === 'oauth2'
          ? activeProviderReady && connectionEstablished
          : activeProviderReady;
        const overview = olistOverview?.overview || null;
        const webhookUrls = olistOverview?.webhookUrls || olistConfig?.webhookUrls || {};
        const webhookEntries = Object.entries(webhookUrls);
        const statusCards = [
          {
            label: 'Integração',
            value: config.enabled ? 'Ativa' : 'Inativa',
            tone: config.enabled ? 'text-emerald-600 dark:text-emerald-300' : 'text-amber-600 dark:text-amber-300'
          },
          {
            label: 'Provedor ativo',
            value: activeProvider?.label || 'Nenhum',
            tone: activeProvider ? 'text-blue-600 dark:text-blue-300' : 'text-gray-600 dark:text-gray-300'
          },
          {
            label: 'Autenticação',
            value: activeProvider?.authType === 'oauth2' ? 'OAuth 2.0' : 'Token API',
            tone: 'text-gray-700 dark:text-gray-200'
          },
          {
            label: 'Pronto para uso',
            value: activeProviderOperational ? 'Sim' : 'Pendente',
            tone: activeProviderOperational ? 'text-emerald-600 dark:text-emerald-300' : 'text-amber-600 dark:text-amber-300'
          },
          {
            label: 'Conexão',
            value: connectionEstablished ? 'Conectado' : 'Desconectado',
            tone: connectionEstablished ? 'text-emerald-600 dark:text-emerald-300' : 'text-amber-600 dark:text-amber-300'
          },
          {
            label: 'Autoexportar pedidos',
            value: config.autoExportOrders ? 'Ligado' : 'Desligado',
            tone: config.autoExportOrders ? 'text-emerald-600 dark:text-emerald-300' : 'text-gray-600 dark:text-gray-300'
          }
        ];

        const overviewCards = overview ? [
          { label: 'Produtos vinculados', value: overview.productsMapped },
          { label: 'Contatos vinculados', value: overview.contactsMapped },
          { label: 'Pedidos exportados', value: overview.ordersExported },
          { label: 'Notas vinculadas', value: overview.invoicesLinked },
          { label: 'Rastreios recebidos', value: overview.trackingLinked },
          { label: 'Falhas 7 dias', value: overview.logsLast7Days?.failed || 0 }
        ] : [];

        return (
          <motion.div
            key="olist"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="flex flex-wrap justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={refreshOlistDashboard}
                disabled={loadingOlistDashboard}
                className="dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
              >
                <RefreshCcw className="w-4 h-4 mr-2" />
                {loadingOlistDashboard ? 'Atualizando...' : 'Atualizar Painel'}
              </Button>
              <Button
                type="button"
                onClick={testOlistConnection}
                disabled={testingOlistConnection || !activeProviderOperational}
                className="bg-theme-primary hover:bg-theme-primary/90 text-theme-primary-foreground"
              >
                <ShieldCheck className="w-4 h-4 mr-2" />
                {testingOlistConnection ? 'Testando...' : 'Testar Conexão'}
              </Button>
              {activeProvider?.id === 'bling' && !connectionEstablished ? (
                <Button
                  type="button"
                  onClick={connectBlingProvider}
                  disabled={connectingErpProvider}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  <Lock className="w-4 h-4 mr-2" />
                  {connectingErpProvider ? 'Conectando...' : 'Conectar Bling'}
                </Button>
              ) : null}
              {activeProvider?.id === 'bling' && connectionEstablished ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={disconnectBlingProvider}
                  disabled={disconnectingErpProvider}
                  className="dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                >
                  <X className="w-4 h-4 mr-2" />
                  {disconnectingErpProvider ? 'Desconectando...' : 'Desconectar Bling'}
                </Button>
              ) : null}
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between border-b pb-4 dark:border-gray-800">
                <div>
                  <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2 dark:text-gray-100">
                    <Store className="w-5 h-5 text-theme-primary" />
                    Integração ERP
                  </h3>
                  <p className="text-sm text-gray-500 mt-1 dark:text-gray-400">
                    Camada genérica de integração preparada para operar múltiplos ERPs com segurança.
                  </p>
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  Provedor atual: <span className="font-medium text-gray-700 dark:text-gray-200">{activeProvider?.label || '-'}</span>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800 dark:border-blue-900/30 dark:bg-blue-900/10 dark:text-blue-200">
                  Credenciais de ERP permanecem somente no backend via <strong>.env</strong>. O painel não expõe nem salva segredos no navegador.
                </div>
                <div className="rounded-xl border border-amber-100 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900/30 dark:bg-amber-900/10 dark:text-amber-200">
                  Para máxima segurança, use o modelo mínimo de privilégios, segredos de webhook e listas de IP quando o provedor suportar esse controle.
                </div>
              </div>

              {activeProvider && !activeProviderOperational ? (
                <div className="rounded-xl border border-amber-100 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900/30 dark:bg-amber-900/10 dark:text-amber-200">
                  {activeProvider?.id === 'bling'
                    ? 'O Bling já está implementado no backend, mas depende de uma autorização OAuth concluída antes das operações protegidas.'
                    : `O provedor ativo ${activeProvider.label} ainda precisa de configuração adicional para operar.`}
                </div>
              ) : null}

              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {statusCards.map((card) => (
                  <div key={card.label} className="rounded-xl border border-gray-200 bg-gray-50/80 p-4 dark:border-gray-800 dark:bg-gray-950/60">
                    <div className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">{card.label}</div>
                    <div className={`mt-2 text-lg font-bold ${card.tone}`}>{card.value}</div>
                  </div>
                ))}
              </div>

              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                  <div className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">Criar produtos locais</div>
                  <div className="mt-2 text-base font-bold text-gray-800 dark:text-gray-100">
                    {config.autoCreateProducts ? 'Habilitado' : 'Desabilitado'}
                  </div>
                </div>
                <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                  <div className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">Timeout API</div>
                  <div className="mt-2 text-base font-bold text-gray-800 dark:text-gray-100">{config.timeoutMs || '-'} ms</div>
                </div>
                <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                  <div className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">{activeProvider?.id === 'bling' ? 'Empresa conectada' : 'Allowlist Webhook'}</div>
                  <div className="mt-2 text-sm font-medium text-gray-700 dark:text-gray-200">
                    {activeProvider?.id === 'bling'
                      ? (config.companyName || 'Nenhuma empresa conectada')
                      : Array.isArray(config.webhookIpAllowlist) && config.webhookIpAllowlist.length > 0
                      ? config.webhookIpAllowlist.join(', ')
                      : 'Nenhum IP restrito configurado'}
                  </div>
                </div>
              </div>

              {providerCatalog.length > 0 ? (
                <div className="space-y-4">
                  <div className="text-sm font-semibold text-gray-800 dark:text-gray-100">Provedores ERP mapeados</div>
                  <div className="grid gap-4 xl:grid-cols-2">
                    {providerCatalog.map((provider) => (
                      <div key={provider.id} className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-base font-bold text-gray-800 dark:text-gray-100">{provider.label}</div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">{provider.summary}</div>
                          </div>
                          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            provider.active
                              ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-200'
                              : provider.implementationReady
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-200'
                                : 'bg-amber-100 text-amber-700 dark:bg-amber-900/20 dark:text-amber-200'
                          }`}>
                            {provider.active ? 'Ativo' : provider.connectionEstablished ? 'Conectado' : provider.implementationReady ? 'Pronto' : 'Planejado'}
                          </span>
                        </div>
                        <div className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                          Autenticação: {provider.authType === 'oauth2' ? 'OAuth 2.0' : 'Token API'}
                        </div>
                        {provider.connectionEstablished ? (
                          <div className="mt-2 text-xs text-emerald-600 dark:text-emerald-300">Conexão autorizada neste ambiente</div>
                        ) : null}
                        <div className="mt-3 space-y-2">
                          {provider.requirements.map((item) => (
                            <div key={item} className="text-sm text-gray-700 dark:text-gray-200">
                              - {item}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <div className="flex items-center justify-between border-b pb-4 dark:border-gray-800">
                <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100">Resumo Operacional</h3>
                <span className="text-xs text-gray-500 dark:text-gray-400">Vínculos locais e logs dos últimos 7 dias</span>
              </div>

              {!overview ? (
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  {loadingOlistDashboard ? 'Carregando overview do ERP...' : 'Nenhum dado de overview disponível no momento.'}
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {overviewCards.map((card) => (
                    <div key={card.label} className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                      <div className="text-sm text-gray-500 dark:text-gray-400">{card.label}</div>
                      <div className="mt-2 text-2xl font-black text-gray-800 dark:text-gray-100">{card.value}</div>
                    </div>
                  ))}
                </div>
              )}

              {olistConnectionResult ? (
                <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900/30 dark:bg-emerald-900/10 dark:text-emerald-200">
                  Conectado em {formatOlistDateTime(olistConnectionResult.checkedAt)}. Limites atuais: restante {olistConnectionResult.rateLimit?.remaining ?? '-'} de {olistConnectionResult.rateLimit?.limit ?? '-'}.
                </div>
              ) : null}
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <div className="flex items-center justify-between border-b pb-4 dark:border-gray-800">
                <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100">Webhooks</h3>
                <span className="text-xs text-gray-500 dark:text-gray-400">Retorne HTTP 200 para confirmação de recebimento</span>
              </div>

              {webhookEntries.length === 0 ? (
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  Não foi possível montar as URLs públicas automaticamente. Verifique o domínio/base URL do ambiente.
                </div>
              ) : (
                <div className="space-y-4">
                  {webhookEntries.map(([key, url]) => (
                    <div key={key} className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                        <div>
                          <div className="text-sm font-semibold text-gray-800 capitalize dark:text-gray-100">{key}</div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {key === 'sales' ? 'Pedidos criados/alterados' : key === 'shipping' ? 'Pedidos enviados/rastreio' : key === 'stock' ? 'Atualizações de estoque' : 'Notas fiscais autorizadas'}
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => copyOlistValue(url, `Webhook ${key}`)}
                          className="dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                        >
                          Copiar URL
                        </Button>
                      </div>
                      <input
                        type="text"
                        readOnly
                        value={url}
                        className="mt-3 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700 outline-none dark:border-gray-700 dark:bg-gray-950 dark:text-gray-200"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <div className="flex items-center justify-between border-b pb-4 dark:border-gray-800">
                <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100">Operações Manuais</h3>
                <span className="text-xs text-gray-500 dark:text-gray-400">Use para homologação, reprocessamento e suporte</span>
              </div>

              <div className="grid gap-4 xl:grid-cols-2">
                <div className="rounded-xl border border-gray-200 p-4 space-y-4 dark:border-gray-800 xl:col-span-2">
                  <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                    <div>
                      <div className="font-semibold text-gray-800 dark:text-gray-100">Conciliar vínculos remotos das cores</div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">
                        Localiza cores locais sem ID remoto e tenta vincular automaticamente pelo `SKU`.
                      </div>
                    </div>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      Provedor atual: {activeProvider?.label || '-'}
                    </span>
                  </div>

                  <div className="grid gap-3 md:grid-cols-[200px_auto_auto]">
                    <input
                      type="number"
                      min="1"
                      max="500"
                      value={olistForms.reconcileLimit}
                      onChange={(e) => setOlistForms((prev) => ({ ...prev, reconcileLimit: e.target.value }))}
                      className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                      placeholder="100"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      disabled={
                        olistActionLoading === 'color_reconcile_preview' ||
                        !activeProviderOperational ||
                        !activeProviderCapabilities.includes('color_reconciliation')
                      }
                      onClick={() => runErpColorReconciliation(false)}
                      className="dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                    >
                      <Database className="w-4 h-4 mr-2" />
                      {olistActionLoading === 'color_reconcile_preview' ? 'Processando...' : 'Gerar Prévia'}
                    </Button>
                    <Button
                      type="button"
                      disabled={
                        olistActionLoading === 'color_reconcile_apply' ||
                        !activeProviderOperational ||
                        !activeProviderCapabilities.includes('color_reconciliation')
                      }
                      onClick={() => runErpColorReconciliation(true)}
                      className="bg-theme-primary hover:bg-theme-primary/90 text-theme-primary-foreground"
                    >
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      {olistActionLoading === 'color_reconcile_apply' ? 'Aplicando...' : 'Aplicar Conciliação'}
                    </Button>
                  </div>

                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    O limite controla quantas cores locais sem vínculo remoto serão analisadas nesta execução.
                  </div>

                  {erpReconcileResult ? (
                    <div className="space-y-4 rounded-xl border border-gray-200 bg-gray-50/60 p-4 dark:border-gray-800 dark:bg-gray-950/40">
                      <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
                        <div className="rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
                          <div className="text-xs uppercase tracking-[0.2em] text-gray-400">Analisadas</div>
                          <div className="mt-2 text-xl font-black text-gray-800 dark:text-gray-100">{erpReconcileResult.summary?.analyzed ?? 0}</div>
                        </div>
                        <div className="rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
                          <div className="text-xs uppercase tracking-[0.2em] text-gray-400">Correspondências</div>
                          <div className="mt-2 text-xl font-black text-emerald-600 dark:text-emerald-300">{erpReconcileResult.summary?.matched ?? 0}</div>
                        </div>
                        <div className="rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
                          <div className="text-xs uppercase tracking-[0.2em] text-gray-400">Aplicadas</div>
                          <div className="mt-2 text-xl font-black text-blue-600 dark:text-blue-300">{erpReconcileResult.summary?.applied ?? 0}</div>
                        </div>
                        <div className="rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
                          <div className="text-xs uppercase tracking-[0.2em] text-gray-400">Ambíguas</div>
                          <div className="mt-2 text-xl font-black text-amber-600 dark:text-amber-300">{erpReconcileResult.summary?.ambiguous ?? 0}</div>
                        </div>
                        <div className="rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
                          <div className="text-xs uppercase tracking-[0.2em] text-gray-400">Sem vínculo</div>
                          <div className="mt-2 text-xl font-black text-rose-600 dark:text-rose-300">{erpReconcileResult.summary?.notFound ?? 0}</div>
                        </div>
                        <div className="rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
                          <div className="text-xs uppercase tracking-[0.2em] text-gray-400">Remotos lidos</div>
                          <div className="mt-2 text-xl font-black text-gray-800 dark:text-gray-100">{erpReconcileResult.summary?.scannedProducts ?? 0}</div>
                        </div>
                      </div>

                      {Array.isArray(erpReconcileResult.matches) && erpReconcileResult.matches.length > 0 ? (
                        <div className="space-y-2">
                          <div className="text-sm font-semibold text-gray-800 dark:text-gray-100">Correspondências encontradas</div>
                          <div className="space-y-2">
                            {erpReconcileResult.matches.slice(0, 8).map((item) => (
                              <div key={`match-${item.colorOptionId}-${item.remoteId}`} className="rounded-lg border border-emerald-100 bg-emerald-50 p-3 text-sm dark:border-emerald-900/30 dark:bg-emerald-900/10">
                                <div className="font-medium text-emerald-900 dark:text-emerald-200">{item.productName} · {item.colorName}</div>
                                <div className="text-emerald-800/90 dark:text-emerald-200/90">SKU {item.sku}{' -> '}remoto #{item.remoteId}{item.remoteName ? ` (${item.remoteName})` : ''}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : null}

                      {Array.isArray(erpReconcileResult.ambiguous) && erpReconcileResult.ambiguous.length > 0 ? (
                        <div className="space-y-2">
                          <div className="text-sm font-semibold text-gray-800 dark:text-gray-100">Casos ambíguos</div>
                          <div className="space-y-2">
                            {erpReconcileResult.ambiguous.slice(0, 6).map((item) => (
                              <div key={`ambiguous-${item.colorOptionId}`} className="rounded-lg border border-amber-100 bg-amber-50 p-3 text-sm dark:border-amber-900/30 dark:bg-amber-900/10">
                                <div className="font-medium text-amber-900 dark:text-amber-200">{item.productName} · {item.colorName}</div>
                                <div className="text-amber-800/90 dark:text-amber-200/90">
                                  SKU {item.sku} retornou {Array.isArray(item.candidates) ? item.candidates.length : 0} opções remotas.
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : null}

                      {Array.isArray(erpReconcileResult.notFound) && erpReconcileResult.notFound.length > 0 ? (
                        <div className="space-y-2">
                          <div className="text-sm font-semibold text-gray-800 dark:text-gray-100">Sem correspondência</div>
                          <div className="space-y-2">
                            {erpReconcileResult.notFound.slice(0, 6).map((item) => (
                              <div key={`missing-${item.colorOptionId}`} className="rounded-lg border border-rose-100 bg-rose-50 p-3 text-sm dark:border-rose-900/30 dark:bg-rose-900/10">
                                <div className="font-medium text-rose-900 dark:text-rose-200">{item.productName} · {item.colorName}</div>
                                <div className="text-rose-800/90 dark:text-rose-200/90">SKU {item.sku} não foi encontrado no catálogo remoto analisado.</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                <div className="rounded-xl border border-gray-200 p-4 space-y-3 dark:border-gray-800">
                  <div className="font-semibold text-gray-800 dark:text-gray-100">Puxar produtos em lote</div>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={olistForms.productsPullLimit}
                    onChange={(e) => setOlistForms((prev) => ({ ...prev, productsPullLimit: e.target.value }))}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                    placeholder="25"
                  />
                  <Button
                    type="button"
                    disabled={olistActionLoading === 'products_pull' || !activeProviderOperational || !activeProviderCapabilities.includes('products_pull')}
                    onClick={() => runOlistAction('products_pull', 'Puxar produtos em lote', () =>
                      axios.post('/api/erp/sync/products/pull', {
                        limit: Number(olistForms.productsPullLimit || 25)
                      }, adminAuthConfig())
                    )}
                    className="bg-theme-primary hover:bg-theme-primary/90 text-theme-primary-foreground"
                  >
                    <Package className="w-4 h-4 mr-2" />
                    {olistActionLoading === 'products_pull' ? 'Processando...' : 'Puxar Produtos'}
                  </Button>
                </div>

                <div className="rounded-xl border border-gray-200 p-4 space-y-3 dark:border-gray-800">
                  <div className="font-semibold text-gray-800 dark:text-gray-100">Puxar produto específico do ERP</div>
                  <input
                    type="text"
                    value={olistForms.productRemoteId}
                    onChange={(e) => setOlistForms((prev) => ({ ...prev, productRemoteId: e.target.value }))}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                    placeholder="ID remoto do produto"
                  />
                  <Button
                    type="button"
                    disabled={olistActionLoading === 'product_pull' || !olistForms.productRemoteId.trim() || !activeProviderOperational || !activeProviderCapabilities.includes('products_pull')}
                    onClick={() => runOlistAction('product_pull', 'Puxar produto específico', () =>
                      axios.post(`/api/erp/sync/products/${encodeURIComponent(olistForms.productRemoteId.trim())}/pull`, {}, adminAuthConfig())
                    )}
                    className="bg-theme-primary hover:bg-theme-primary/90 text-theme-primary-foreground"
                  >
                    <Database className="w-4 h-4 mr-2" />
                    {olistActionLoading === 'product_pull' ? 'Processando...' : 'Sincronizar Produto'}
                  </Button>
                </div>

                <div className="rounded-xl border border-gray-200 p-4 space-y-3 dark:border-gray-800">
                  <div className="font-semibold text-gray-800 dark:text-gray-100">Enviar pedido local para o ERP</div>
                  <input
                    type="text"
                    value={olistForms.orderLocalId}
                    onChange={(e) => setOlistForms((prev) => ({ ...prev, orderLocalId: e.target.value }))}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                    placeholder="ID local do pedido"
                  />
                  <Button
                    type="button"
                    disabled={olistActionLoading === 'order_push' || !olistForms.orderLocalId.trim() || !activeProviderOperational || !activeProviderCapabilities.includes('orders_push')}
                    onClick={() => runOlistAction('order_push', 'Enviar pedido local', () =>
                      axios.post(`/api/erp/sync/orders/${encodeURIComponent(olistForms.orderLocalId.trim())}/push`, {}, adminAuthConfig())
                    )}
                    className="bg-theme-primary hover:bg-theme-primary/90 text-theme-primary-foreground"
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    {olistActionLoading === 'order_push' ? 'Processando...' : 'Enviar Pedido'}
                  </Button>
                </div>

                <div className="rounded-xl border border-gray-200 p-4 space-y-3 dark:border-gray-800">
                  <div className="font-semibold text-gray-800 dark:text-gray-100">Puxar pedido remoto do ERP</div>
                  <input
                    type="text"
                    value={olistForms.orderRemoteId}
                    onChange={(e) => setOlistForms((prev) => ({ ...prev, orderRemoteId: e.target.value }))}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                    placeholder="ID remoto do pedido"
                  />
                  <Button
                    type="button"
                    disabled={olistActionLoading === 'order_pull' || !olistForms.orderRemoteId.trim() || !activeProviderOperational || !activeProviderCapabilities.includes('orders_pull')}
                    onClick={() => runOlistAction('order_pull', 'Puxar pedido remoto', () =>
                      axios.post(`/api/erp/sync/orders/remote/${encodeURIComponent(olistForms.orderRemoteId.trim())}/pull`, {}, adminAuthConfig())
                    )}
                    className="bg-theme-primary hover:bg-theme-primary/90 text-theme-primary-foreground"
                  >
                    <RefreshCcw className="w-4 h-4 mr-2" />
                    {olistActionLoading === 'order_pull' ? 'Processando...' : 'Sincronizar Pedido'}
                  </Button>
                </div>

                <div className="rounded-xl border border-gray-200 p-4 space-y-3 dark:border-gray-800 xl:col-span-2">
                  <div className="font-semibold text-gray-800 dark:text-gray-100">Puxar nota fiscal remota</div>
                  <div className="grid gap-3 md:grid-cols-[1fr_auto]">
                    <input
                      type="text"
                      value={olistForms.invoiceRemoteId}
                      onChange={(e) => setOlistForms((prev) => ({ ...prev, invoiceRemoteId: e.target.value }))}
                      className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                      placeholder="ID remoto da nota fiscal"
                    />
                    <Button
                      type="button"
                      disabled={olistActionLoading === 'invoice_pull' || !olistForms.invoiceRemoteId.trim() || !activeProviderOperational || !activeProviderCapabilities.includes('invoices_pull')}
                      onClick={() => runOlistAction('invoice_pull', 'Puxar nota fiscal remota', () =>
                        axios.post(`/api/erp/sync/invoices/${encodeURIComponent(olistForms.invoiceRemoteId.trim())}/pull`, {}, adminAuthConfig())
                      )}
                      className="bg-theme-primary hover:bg-theme-primary/90 text-theme-primary-foreground"
                    >
                      <Truck className="w-4 h-4 mr-2" />
                      {olistActionLoading === 'invoice_pull' ? 'Processando...' : 'Sincronizar Nota'}
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <div className="flex items-center justify-between border-b pb-4 dark:border-gray-800">
                <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100">Logs Recentes</h3>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fetchOlistLogs(50)}
                  disabled={loadingOlistLogs}
                  className="dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                >
                  {loadingOlistLogs ? 'Atualizando...' : 'Atualizar Logs'}
                </Button>
              </div>

              {loadingOlistLogs ? (
                <div className="text-sm text-gray-500 dark:text-gray-400">Carregando logs do ERP...</div>
              ) : olistLogs.length === 0 ? (
                <div className="text-sm text-gray-500 dark:text-gray-400">Nenhum log encontrado para a integração ERP.</div>
              ) : (
                <div className="space-y-3">
                  {olistLogs.map((log) => (
                    <div key={log.id} className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-gray-800 dark:text-gray-100">{log.event_type}</span>
                            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                              log.status === 'SUCCESS'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-200'
                                : log.status === 'FAILED'
                                  ? 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-200'
                                  : 'bg-amber-100 text-amber-700 dark:bg-amber-900/20 dark:text-amber-200'
                            }`}>
                              {log.status}
                            </span>
                            <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                              {log.direction}
                            </span>
                          </div>
                          <div className="text-sm text-gray-600 dark:text-gray-300">
                            {log.message || 'Sem mensagem detalhada.'}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {log.entity_type} {log.entity_id ? `#${log.entity_id}` : ''} {log.external_id ? `· externo ${log.external_id}` : ''}
                          </div>
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {formatOlistDateTime(log.created_at)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        );
      }

      case 'security':
        return (
          <motion.div
            key="security"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between border-b pb-4 dark:border-gray-800">
                <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2 dark:text-gray-100">
                  <Shield className="w-5 h-5 text-theme-primary" />
                  Máquinas Confiáveis (2FA)
                </h3>
                <Button
                  type="button"
                  onClick={fetchTrustedIps}
                  variant="outline"
                  className="dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                >
                  Atualizar Lista
                </Button>
              </div>

              <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-sm text-blue-800 dark:bg-blue-900/10 dark:border-blue-900/30 dark:text-blue-200">
                Se um IP não estiver nesta lista, o login admin exigirá código 2FA enviado para <strong>rg142silva@gmail.com</strong>.
              </div>

              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={revokeAllTrustedIps}
                  disabled={revokingAllTrustedIps || loadingTrustedIps || trustedIps.length === 0}
                  className="border-red-200 text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-900/20"
                >
                  {revokingAllTrustedIps ? 'Revogando...' : 'Revogar Todos os IPs'}
                </Button>
              </div>

              {loadingTrustedIps ? (
                <div className="text-sm text-gray-500 dark:text-gray-400">Carregando IPs confiáveis...</div>
              ) : trustedIps.length === 0 ? (
                <div className="text-sm text-gray-500 dark:text-gray-400">Nenhum IP confiável ativo.</div>
              ) : (
                <div className="space-y-3">
                  {trustedIps.map((ipItem) => (
                    <div key={ipItem.id} className="border rounded-xl p-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between dark:border-gray-800">
                      <div>
                        <div className="font-semibold text-gray-800 dark:text-gray-100">{ipItem.ipAddress}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {ipItem.label || 'trusted-machine'} · Criado em {new Date(ipItem.createdAt).toLocaleString('pt-BR')}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          Último uso: {ipItem.lastUsedAt ? new Date(ipItem.lastUsedAt).toLocaleString('pt-BR') : 'nunca'}
                          {ipItem.isCurrent ? ' · IP atual' : ''}
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => revokeTrustedIp(ipItem.id)}
                        disabled={revokingTrustedIpId === ipItem.id}
                        className="border-red-200 text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-900/20"
                      >
                        {revokingTrustedIpId === ipItem.id ? 'Removendo...' : 'Remover'}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        );

      case 'oauth_google':
        return (
          <motion.div
            key="oauth_google"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-4 flex items-center gap-2 dark:text-gray-100 dark:border-gray-800">
                <Shield className="w-5 h-5 text-theme-primary" />
                OAuth Google (Login com Google)
              </h3>

              <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 text-sm text-amber-800 dark:bg-amber-900/10 dark:border-amber-900/30 dark:text-amber-200">
                Esta seção controla os dados usados pelo site para iniciar o login com Google. O nome exibido no popup e o e-mail oficial de suporte são definidos no Google Cloud Console.
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="md:col-span-2 flex items-center pt-1">
                  <label className="flex items-center space-x-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(googleOauthSettings.googleOauthEnabled)}
                      onChange={(e) => setGoogleOauthSettings({ ...googleOauthSettings, googleOauthEnabled: e.target.checked })}
                      className="w-5 h-5 text-theme-primary rounded focus:ring-theme-primary border-gray-300 dark:border-gray-700 dark:bg-gray-900"
                    />
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Ativar botão "Entrar com Google"</span>
                  </label>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Google Client ID</label>
                  <input
                    type="text"
                    value={googleOauthSettings.googleClientId || ''}
                    onChange={(e) => setGoogleOauthSettings({ ...googleOauthSettings, googleClientId: e.target.value })}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                    placeholder="1234567890-abc123def456.apps.googleusercontent.com"
                  />
                  <p className="text-xs text-gray-500 mt-1 dark:text-gray-400">Configure este valor no Google Cloud Console → APIs e serviços → Credenciais.</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">E-mail de suporte OAuth (referência)</label>
                  <input
                    type="email"
                    value={googleOauthSettings.googleSupportEmail || ''}
                    onChange={(e) => setGoogleOauthSettings({ ...googleOauthSettings, googleSupportEmail: e.target.value })}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                    placeholder="suporte@seudominio.com"
                  />
                </div>

              </div>

              <div className="flex justify-end pt-4 border-t dark:border-gray-800">
                <Button
                  onClick={saveGoogleOauthSettings}
                  disabled={savingGoogleOauth}
                  size="lg"
                  className="bg-theme-primary hover:bg-theme-primary/90 text-theme-primary-foreground shadow-lg shadow-theme-primary/20"
                >
                  <Save className="w-5 h-5 mr-2" />
                  {savingGoogleOauth ? 'Salvando...' : 'Salvar OAuth Google'}
                </Button>
              </div>
            </div>
          </motion.div>
        );

      case 'legal': {
        const privacySections = normalizeLegalSections(parseLegalSectionsValue(formData.privacyPolicyText, defaultPrivacySections));
        const termsSections = normalizeLegalSections(parseLegalSectionsValue(formData.termsOfServiceText, defaultTermsSections));

        const persistLegalSections = (field, nextSections) => {
          setFormData((prev) => ({
            ...prev,
            [field]: JSON.stringify(nextSections)
          }));
        };

        const updateLegalSection = (field, sections, index, updates) => {
          const nextSections = [...sections];
          nextSections[index] = { ...nextSections[index], ...updates };
          persistLegalSections(field, nextSections);
        };

        const moveLegalSection = (field, sections, index, direction) => {
          const targetIndex = index + direction;
          if (targetIndex < 0 || targetIndex >= sections.length) return;
          const nextSections = [...sections];
          const [current] = nextSections.splice(index, 1);
          nextSections.splice(targetIndex, 0, current);
          persistLegalSections(field, nextSections);
        };

        const addLegalSection = (field, sections) => {
          persistLegalSections(field, [...sections, createEmptyLegalSection()]);
        };

        const removeLegalSection = (field, sections, index) => {
          persistLegalSections(field, sections.filter((_, currentIndex) => currentIndex !== index));
        };

        const activeLegalConfig = activeLegalEditor === 'privacy'
          ? {
              key: 'privacy',
              title: 'Política de Privacidade',
              description: 'Edite os tópicos da política em uma visualização parecida com a página final.',
              field: 'privacyPolicyText',
              sections: privacySections
            }
          : {
              key: 'terms',
              title: 'Termos de Serviço',
              description: 'Edite os tópicos dos termos em uma visualização parecida com a página final.',
              field: 'termsOfServiceText',
              sections: termsSections
            };

        return (
          <motion.div
            key="legal"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="flex justify-end">
              <Button
                onClick={saveLegalSettings}
                disabled={isSaving}
                className="bg-theme-primary text-white hover:bg-theme-primary/90 shadow-md shadow-theme-primary/20"
              >
                {isSaving ? (
                  <span className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Salvando...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <Save className="w-4 h-4" />
                    Salvar {activeLegalConfig.title}
                  </span>
                )}
              </Button>
            </div>

            <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-800 p-6 md:p-8">
              <div className="flex items-center gap-4 mb-8">
                <div className="bg-theme-primary/10 p-3 rounded-2xl">
                  <FileText className="w-6 h-6 text-theme-primary" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-800 dark:text-white">Políticas e Termos</h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Escolha qual página deseja editar e altere os textos em uma visualização próxima da exibição final do site.
                  </p>
                </div>
              </div>

              <div className="space-y-8">
                <div className="grid gap-3 md:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setActiveLegalEditor('privacy')}
                    className={`rounded-2xl border px-5 py-4 text-left transition-all ${
                      activeLegalEditor === 'privacy'
                        ? 'border-purple-500 bg-purple-50 shadow-sm dark:border-purple-400 dark:bg-purple-900/20'
                        : 'border-gray-200 bg-white hover:border-purple-200 hover:bg-purple-50/40 dark:border-gray-800 dark:bg-gray-950'
                    }`}
                  >
                    <p className="mt-1 text-lg font-bold text-gray-800 dark:text-white">Política de Privacidade</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveLegalEditor('terms')}
                    className={`rounded-2xl border px-5 py-4 text-left transition-all ${
                      activeLegalEditor === 'terms'
                        ? 'border-purple-500 bg-purple-50 shadow-sm dark:border-purple-400 dark:bg-purple-900/20'
                        : 'border-gray-200 bg-white hover:border-purple-200 hover:bg-purple-50/40 dark:border-gray-800 dark:bg-gray-950'
                    }`}
                  >
                    <p className="mt-1 text-lg font-bold text-gray-800 dark:text-white">Termos de Serviço</p>
                  </button>
                </div>

                <div className="rounded-3xl border border-gray-200 bg-gray-50/70 p-5 dark:border-gray-800 dark:bg-gray-950/60">
                  <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                      <h3 className="text-2xl font-black text-gray-900 dark:text-white">{activeLegalConfig.title}</h3>
                    </div>
                    <Button
                      onClick={() => addLegalSection(activeLegalConfig.field, activeLegalConfig.sections)}
                      variant="outline"
                      size="sm"
                      className="gap-2 self-start md:self-auto"
                    >
                      <Plus className="w-4 h-4" />
                      Adicionar Seção
                    </Button>
                  </div>
                </div>

                <div className="space-y-6">
                  {activeLegalConfig.sections.map((section, index) => {
                    const IconComponent = LEGAL_ICON_MAP[section.icon] || FileText;

                    return (
                      <div
                        key={section.id || `${activeLegalConfig.key}-${index}`}
                        className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900"
                      >
                        <div className="border-b border-gray-100 bg-gradient-to-r from-purple-50 to-white p-4 dark:border-gray-800 dark:from-purple-950/20 dark:to-gray-900">
                          <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                            <div className="flex items-start gap-4">
                              <div className="rounded-2xl bg-purple-100 p-3 dark:bg-purple-900/30">
                                <IconComponent className="h-6 w-6 text-purple-600 dark:text-purple-300" />
                              </div>
                              <div className="space-y-3">
                                <div>
                                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">Seção {index + 1}</p>
                                  <input
                                    type="text"
                                    value={section.title || ''}
                                    onChange={(e) => updateLegalSection(activeLegalConfig.field, activeLegalConfig.sections, index, { title: e.target.value })}
                                    className="mt-1 w-full min-w-[280px] border-0 bg-transparent p-0 text-2xl font-black text-gray-800 outline-none placeholder:text-gray-300 dark:text-white"
                                    placeholder="Título da seção"
                                  />
                                </div>
                                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                  <label className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">Ícone</label>
                                  <div className="flex items-center gap-2 rounded-xl border border-purple-100 bg-purple-50 px-3 py-2 text-sm font-medium text-purple-700 dark:border-purple-900/30 dark:bg-purple-900/20 dark:text-purple-200">
                                    <IconComponent className="h-4 w-4" />
                                    <span>{LEGAL_ICON_OPTIONS.find((option) => option.value === (section.icon || 'FileText'))?.label || 'Documento'}</span>
                                  </div>
                                  <select
                                    value={section.icon || 'FileText'}
                                    onChange={(e) => updateLegalSection(activeLegalConfig.field, activeLegalConfig.sections, index, { icon: e.target.value })}
                                    className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-purple-400 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-200"
                                  >
                                    {LEGAL_ICON_OPTIONS.map((option) => (
                                      <option key={option.value} value={option.value}>
                                        {option.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => moveLegalSection(activeLegalConfig.field, activeLegalConfig.sections, index, -1)}
                                disabled={index === 0}
                                className="rounded-xl border border-gray-200 p-2 text-gray-500 transition hover:border-purple-200 hover:text-purple-600 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300"
                              >
                                <ArrowUp className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveLegalSection(activeLegalConfig.field, activeLegalConfig.sections, index, 1)}
                                disabled={index === activeLegalConfig.sections.length - 1}
                                className="rounded-xl border border-gray-200 p-2 text-gray-500 transition hover:border-purple-200 hover:text-purple-600 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300"
                              >
                                <ArrowDown className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeLegalSection(activeLegalConfig.field, activeLegalConfig.sections, index)}
                                className="rounded-xl border border-red-100 bg-red-50 p-2 text-red-500 transition hover:bg-red-100 dark:border-red-900/30 dark:bg-red-950/20"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="p-5 md:p-8">
                          <div className="mb-4 flex items-center gap-4 border-b border-gray-100 pb-6 dark:border-gray-800">
                            <div className="rounded-2xl bg-purple-100 p-3 dark:bg-purple-900/30">
                              <IconComponent className="h-8 w-8 text-purple-600 dark:text-purple-300" />
                            </div>
                            <h4 className="text-2xl md:text-3xl font-black text-gray-800 dark:text-white">{section.title || 'Sem título'}</h4>
                          </div>

                          <EditableLegalContent
                            value={section.content || ''}
                            onCommit={(nextContent) => updateLegalSection(activeLegalConfig.field, activeLegalConfig.sections, index, { content: nextContent })}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.div>
        );
      }

      case 'maintenance':
        return (
          <motion.div
            key="maintenance"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="flex justify-end">
              <Button
                onClick={saveMaintenanceSettings}
                size="lg"
                className="bg-theme-primary hover:bg-theme-primary/90 text-theme-primary-foreground shadow-lg shadow-theme-primary/20"
              >
                <Save className="w-5 h-5 mr-2" />
                Salvar Manutenção
              </Button>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-6 dark:bg-gray-900 dark:border-gray-800">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-4 flex items-center gap-2 dark:text-gray-100 dark:border-gray-800">
                <AlertTriangle className="w-5 h-5 text-theme-primary" />
                Modo de Manutenção
              </h3>

              <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 text-sm text-amber-800 dark:bg-amber-900/10 dark:border-amber-900/30 dark:text-amber-200">
                Quando ativado, clientes verão uma tela de manutenção ao acessar a loja. O painel admin continua acessível para você.
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="md:col-span-2 flex items-center pt-1">
                  <label className="flex items-center space-x-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(maintenanceSettings.maintenanceEnabled)}
                      onChange={(e) => setMaintenanceSettings({ ...maintenanceSettings, maintenanceEnabled: e.target.checked })}
                      className="w-5 h-5 text-theme-primary rounded focus:ring-theme-primary border-gray-300 dark:border-gray-700 dark:bg-gray-900"
                    />
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Ativar modo de manutenção</span>
                  </label>
                </div>

                <div className="md:col-span-2 flex items-center pt-1">
                  <label className="flex items-center space-x-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(maintenanceSettings.maintenanceScheduleEnabled)}
                      onChange={(e) => setMaintenanceSettings({ ...maintenanceSettings, maintenanceScheduleEnabled: e.target.checked })}
                      className="w-5 h-5 text-theme-primary rounded focus:ring-theme-primary border-gray-300 dark:border-gray-700 dark:bg-gray-900"
                    />
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Programar manutenção por horário</span>
                  </label>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Início programado</label>
                  <input
                    type="datetime-local"
                    value={maintenanceSettings.maintenanceWindowStart || ''}
                    onChange={(e) => setMaintenanceSettings({ ...maintenanceSettings, maintenanceWindowStart: e.target.value })}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Fim programado</label>
                  <input
                    type="datetime-local"
                    value={maintenanceSettings.maintenanceWindowEnd || ''}
                    onChange={(e) => setMaintenanceSettings({ ...maintenanceSettings, maintenanceWindowEnd: e.target.value })}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Título</label>
                  <input
                    type="text"
                    value={maintenanceSettings.maintenanceTitle || ''}
                    onChange={(e) => setMaintenanceSettings({ ...maintenanceSettings, maintenanceTitle: e.target.value })}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                    placeholder="Estamos em manutenção"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Mensagem ao cliente</label>
                  <textarea
                    value={maintenanceSettings.maintenanceMessage || ''}
                    onChange={(e) => setMaintenanceSettings({ ...maintenanceSettings, maintenanceMessage: e.target.value })}
                    className="w-full min-h-[110px] p-3 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                    placeholder="Explique rapidamente a manutenção para o cliente."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Previsão de retorno</label>
                  <input
                    type="datetime-local"
                    value={maintenanceSettings.maintenanceEstimatedEnd || ''}
                    onChange={(e) => setMaintenanceSettings({ ...maintenanceSettings, maintenanceEstimatedEnd: e.target.value })}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                  />
                </div>

                <div className="flex items-end">
                  <label className="flex items-center space-x-2 cursor-pointer select-none pb-2">
                    <input
                      type="checkbox"
                      checked={Boolean(maintenanceSettings.maintenanceShowContact)}
                      onChange={(e) => setMaintenanceSettings({ ...maintenanceSettings, maintenanceShowContact: e.target.checked })}
                      className="w-5 h-5 text-theme-primary rounded focus:ring-theme-primary border-gray-300 dark:border-gray-700 dark:bg-gray-900"
                    />
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Exibir contato na tela de manutenção</span>
                  </label>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">E-mail de contato</label>
                  <input
                    type="email"
                    value={maintenanceSettings.maintenanceContactEmail || ''}
                    onChange={(e) => setMaintenanceSettings({ ...maintenanceSettings, maintenanceContactEmail: e.target.value })}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                    placeholder="contato@seudominio.com"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Telefone/WhatsApp</label>
                  <input
                    type="text"
                    value={maintenanceSettings.maintenanceContactPhone || ''}
                    onChange={(e) => setMaintenanceSettings({ ...maintenanceSettings, maintenanceContactPhone: e.target.value })}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                    placeholder="+55 11 99999-9999"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Texto do botão opcional</label>
                  <input
                    type="text"
                    value={maintenanceSettings.maintenanceCtaLabel || ''}
                    onChange={(e) => setMaintenanceSettings({ ...maintenanceSettings, maintenanceCtaLabel: e.target.value })}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                    placeholder="Acompanhar status"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">URL do botão opcional</label>
                  <input
                    type="url"
                    value={maintenanceSettings.maintenanceCtaUrl || ''}
                    onChange={(e) => setMaintenanceSettings({ ...maintenanceSettings, maintenanceCtaUrl: e.target.value })}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                    placeholder="https://status.seudominio.com"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Whitelist de IP (bypass)</label>
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      onClick={captureMaintenanceIp}
                      size="sm"
                      disabled={capturingMaintenanceIp}
                      className="bg-theme-primary hover:bg-theme-primary/90 text-theme-primary-foreground shadow-lg shadow-theme-primary/20"
                    >
                      {capturingMaintenanceIp ? 'Capturando...' : 'Capturar meu IP'}
                    </Button>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      Adiciona automaticamente o IP atual para liberar seu acesso durante manutenção.
                    </span>
                  </div>
                  <textarea
                    value={maintenanceSettings.maintenanceIpWhitelist || ''}
                    onChange={(e) => setMaintenanceSettings({ ...maintenanceSettings, maintenanceIpWhitelist: e.target.value })}
                    className="w-full min-h-[100px] p-3 border rounded-lg focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                    placeholder={'Um IP por linha, separados por vírgula ou quebra de linha.\nExemplos:\n203.0.113.10\n203.0.113.0/24'}
                  />
                  <p className="text-xs text-gray-500 mt-1 dark:text-gray-400">IPs aqui cadastrados conseguem visualizar o site normalmente durante manutenção.</p>
                </div>
              </div>

            </div>
          </motion.div>
        );

      case 'customers':
        return (
          <motion.div
            key="customers"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="bg-white p-6 rounded-2xl shadow-sm border dark:bg-gray-900 dark:border-gray-800">
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div>
                  <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100">Minha Conta</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Escolha quais botões aparecem no menu do cliente e se a `div` da newsletter deve ser exibida.
                  </p>
                </div>
                <Button
                  type="button"
                  onClick={saveCustomerPanelSettings}
                  disabled={savingCustomerDashboardSettings}
                  className="bg-theme-primary hover:bg-theme-primary/90 text-theme-primary-foreground"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {savingCustomerDashboardSettings ? 'Salvando...' : 'Salvar Minha Conta'}
                </Button>
              </div>

              <div className="mt-6 grid gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-gray-100 p-5 space-y-4 dark:border-gray-800">
                  <div>
                    <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-100">Itens do menu do cliente</h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Controle os botões da `div.space-y-3` da lateral em Minha Conta.</p>
                  </div>

                  <div className="space-y-3">
                    {CUSTOMER_DASHBOARD_MENU_OPTIONS.map((item) => {
                      const Icon = item.icon;
                      const checked = (formData.customerDashboardSettings?.visibleMenuItems || []).includes(item.id);
                      return (
                        <label
                          key={item.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 px-4 py-3 cursor-pointer hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/50"
                        >
                          <span className="inline-flex items-center gap-3 text-sm font-medium text-gray-700 dark:text-gray-200">
                            <Icon className="w-4 h-4 text-theme-primary" />
                            {item.label}
                          </span>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => toggleCustomerDashboardMenuItem(item.id, e.target.checked)}
                            className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-2xl border border-gray-100 p-5 space-y-4 dark:border-gray-800">
                  <div>
                    <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-100">Blocos adicionais</h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Aqui você controla a exibição da `div` da newsletter dentro de Dados pessoais.</p>
                  </div>

                  <label className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 px-4 py-3 cursor-pointer hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/50">
                    <span className="inline-flex items-center gap-3 text-sm font-medium text-gray-700 dark:text-gray-200">
                      <Mail className="w-4 h-4 text-theme-primary" />
                      Exibir bloco Newsletter
                    </span>
                    <input
                      type="checkbox"
                      checked={formData.customerDashboardSettings?.showNewsletterCard !== false}
                      onChange={(e) => updateCustomerDashboardSettings({ showNewsletterCard: e.target.checked })}
                      className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border dark:bg-gray-900 dark:border-gray-800">
              <CustomerManagement />
            </div>
          </motion.div>
        );

      case 'admin_users':
        return (
          <motion.div
            key="admin_users"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="bg-white p-6 rounded-2xl shadow-sm border dark:bg-gray-900 dark:border-gray-800"
          >
            <AdminUserManagement />
          </motion.div>
        );

      default:
        return null;
    }
  };

  const confirmTitle = confirmDelete?.type === 'navIcon'
    ? 'Excluir ícone?'
    : confirmDelete?.type === 'navItem'
      ? 'Excluir item?'
      : confirmDelete?.type === 'topBarItem'
        ? 'Excluir aviso?'
      : 'Excluir imagem?';
  const confirmTarget = confirmDelete?.type === 'visual'
    ? (visualFieldLabels[confirmDelete.field] || 'esta imagem')
    : confirmDelete?.type === 'navIcon'
      ? (formData.navItems[confirmDelete.index]?.label || `Item ${confirmDelete.index + 1}`)
      : confirmDelete?.type === 'navItem'
        ? (formData.navItems[confirmDelete.index]?.label || `Item ${confirmDelete.index + 1}`)
        : confirmDelete?.type === 'topBarItem'
          ? (formData.topBarItems[confirmDelete.index]?.text || `Aviso ${confirmDelete.index + 1}`)
        : '';
  const confirmDescription = confirmDelete?.type === 'navIcon'
    ? `Tem certeza que deseja excluir o ícone${confirmTarget ? ` de "${confirmTarget}"` : ''}?`
    : confirmDelete?.type === 'navItem'
      ? `Tem certeza que deseja excluir o item${confirmTarget ? ` "${confirmTarget}"` : ''}?`
      : confirmDelete?.type === 'topBarItem'
        ? `Tem certeza que deseja excluir o aviso${confirmTarget ? ` "${confirmTarget}"` : ''}?`
      : `Tem certeza que deseja excluir ${confirmTarget}?`;

  return (
    <div className="max-w-7xl mx-auto">
      <h2 className="text-3xl font-bold text-gray-800 mb-8 dark:text-gray-100">Configurações do Site</h2>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar */}
        <aside className="lg:w-80 shrink-0">
           <div className="sticky top-8 bg-white p-2 lg:p-4 rounded-3xl shadow-sm border border-gray-100 dark:bg-gray-900 dark:border-gray-800 overflow-hidden">
              <p className="hidden lg:block text-xs font-bold text-gray-400 uppercase tracking-widest px-4 mb-4 dark:text-gray-500">Configurações</p>
              <div className="flex overflow-x-auto lg:overflow-x-visible lg:flex-col gap-2 lg:gap-0 lg:space-y-2 pb-2 lg:pb-0 custom-scrollbar">
                 {visibleSections.map(section => {
                    const Icon = section.icon;
                    const isActive = activeSection === section.id;
                    return (
                        <button
                            key={section.id}
                            onClick={() => setActiveSection(section.id)}
                            className={`flex-none lg:w-full flex items-center gap-2 lg:gap-3 px-3 lg:px-4 py-2.5 lg:py-3 rounded-xl lg:rounded-2xl transition-all duration-300 group ${
                                isActive 
                                    ? 'bg-theme-primary text-theme-primary-foreground shadow-md lg:shadow-lg shadow-theme-primary/20 lg:translate-x-2 dark:shadow-theme-primary/30' 
                                    : 'border border-input bg-background text-gray-900 hover:bg-accent hover:text-accent-foreground dark:border-transparent dark:bg-transparent dark:text-gray-300 dark:hover:bg-theme-primary/20 dark:hover:text-theme-sidebar-hover-text/90'
                            }`}
                        >
                            <Icon className={`w-4 h-4 lg:w-5 lg:h-5 shrink-0 ${isActive ? 'text-theme-primary-foreground' : 'text-gray-500 group-hover:text-accent-foreground dark:text-gray-500 dark:group-hover:text-theme-sidebar-hover-text/80'}`} />
                            <span className="font-bold text-sm text-left whitespace-nowrap">{section.label}</span>
                            <ChevronRight className={`hidden lg:block w-4 h-4 ml-auto transition-transform ${isActive ? 'opacity-100 rotate-0' : 'opacity-0 -rotate-90'}`} />
                        </button>
                    );
                 })}
              </div>
           </div>
        </aside>

        {/* Content Area */}
        <div className="flex-1">
            <AnimatePresence mode="wait">
                {renderContent()}
            </AnimatePresence>
        </div>
      </div>

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-6 animate-in zoom-in-95 duration-200 dark:bg-gray-900">
            <div className="flex items-center gap-4 text-red-600 dark:text-red-400">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center dark:bg-red-900/30">
                <Trash2 size={24} />
              </div>
              <div>
                <h3 className="text-xl font-black">{confirmTitle}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Confirme a exclusão.</p>
              </div>
            </div>

            <div className="bg-red-50 p-4 rounded-2xl flex gap-3 border border-red-100 dark:bg-red-900/10 dark:border-red-900/30">
              <Trash2 className="text-red-600 shrink-0 dark:text-red-400" size={20} />
              <p className="text-xs text-red-700 leading-relaxed dark:text-red-300">{confirmDescription}</p>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                onClick={() => setConfirmDelete(null)}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                onClick={handleConfirmDelete}
              >
                Confirmar Exclusão
              </Button>
            </div>
          </div>
        </div>
      )}
      
      {blockedDeletion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-300 transform transition-all dark:bg-gray-900">
             {/* BLOCKED STATE - FLASHY */}
             <div className="bg-red-50 p-8 flex flex-col items-center justify-center text-center border-b border-red-100 relative dark:bg-red-900/10 dark:border-red-900/30">
               <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-[0_8px_30px_rgb(0,0,0,0.05)] mb-4 z-10 dark:bg-gray-900">
                   <AlertTriangle className="w-12 h-12 text-red-500 fill-red-50 dark:text-red-400 dark:fill-red-900/30" />
               </div>
               <h3 className="text-2xl font-black text-gray-900 z-10 tracking-tight dark:text-gray-100">
                 Não é possível excluir
               </h3>
               <p className="text-red-600 font-bold z-10 mt-1 uppercase tracking-wider text-xs dark:text-red-400">
                 Categoria em uso
               </p>
             </div>

             <div className="p-6 space-y-6">
               <div className="bg-white border-2 border-red-50 rounded-xl p-4 flex items-center gap-4 shadow-sm dark:bg-gray-900 dark:border-red-900/30">
                 <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center text-red-700 font-black text-2xl shrink-0 border-4 border-white shadow-sm dark:bg-red-900/30 dark:text-red-300 dark:border-gray-900">
                     {blockedDeletion.count}
                 </div>
                 <div>
                     <p className="text-sm font-bold text-gray-900 dark:text-gray-100">Produtos Encontrados</p>
                     <p className="text-xs text-gray-500 leading-tight mt-0.5 dark:text-gray-400">
                       Existem produtos ativos vinculados à categoria <strong>{blockedDeletion.name}</strong>.
                     </p>
                 </div>
               </div>

               <div className="text-center px-4">
                  <p className="text-sm text-gray-500 leading-relaxed dark:text-gray-400">
                     O sistema protege seus dados impedindo a exclusão de categorias com produtos.
                  </p>
                  <p className="text-sm font-bold text-theme-primary mt-2 flex items-center justify-center gap-2 dark:text-theme-primary/80">
                     <Edit className="w-4 h-4" />
                     Reatribua os produtos antes de excluir.
                  </p>
               </div>

               <Button 
                 className="w-full bg-gray-900 hover:bg-gray-800 text-white font-bold py-6 rounded-xl shadow-lg hover:shadow-xl transition-all active:scale-95 dark:bg-gray-100 dark:text-gray-900 dark:hover:bg-gray-200"
                 onClick={() => setBlockedDeletion(null)}
               >
                 Entendi
               </Button>
             </div>
          </div>
        </div>
      )}

      {/* Spacer */}
      <div className="h-20"></div>
    </div>
  );
};

export default SettingsManager;
