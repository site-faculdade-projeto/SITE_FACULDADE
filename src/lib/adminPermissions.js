export const SCREEN_PERMISSIONS = [
  { key: 'dashboard', label: 'Dashboard', description: 'Visualizar o painel principal do admin.' },
  { key: 'products', label: 'Produtos', description: 'Gerenciar produtos e suas configurações.' },
  { key: 'suppliers', label: 'Fornecedores', description: 'Gerenciar fornecedores.' },
  { key: 'brands', label: 'Marcas', description: 'Gerenciar marcas.' },
  { key: 'categories', label: 'Categorias', description: 'Gerenciar categorias.' },
  { key: 'calculator', label: 'Cálculo de Vendas', description: 'Acessar a calculadora de vendas.' },
  { key: 'orders', label: 'Pedidos', description: 'Visualizar e gerenciar pedidos.' },
  { key: 'shipping_rules', label: 'Regras de Frete', description: 'Configurar regras de frete.' },
  { key: 'shipping_packages', label: 'Embalagens', description: 'Gerenciar embalagens de frete.' },
  { key: 'settings', label: 'Configurações', description: 'Acessar a tela de configurações do site.' },
  { key: 'payments', label: 'Pagamentos', description: 'Gerenciar pagamentos.' },
  { key: 'coupons', label: 'Cupons', description: 'Gerenciar cupons.' },
  { key: 'cashback_rules', label: 'Cashback', description: 'Gerenciar regras de cashback.' },
  { key: 'reviews', label: 'Avaliações', description: 'Gerenciar avaliações de produtos.' },
  { key: 'qa', label: 'Perguntas', description: 'Responder perguntas de produtos.' },
  { key: 'contact_messages', label: 'Fale Conosco', description: 'Visualizar mensagens de contato.' },
  { key: 'stock_alerts', label: 'Avisos de Estoque', description: 'Gerenciar avisos de estoque.' },
  { key: 'newsletter', label: 'Newsletter', description: 'Gerenciar newsletter.' },
  { key: 'custom_pages', label: 'Páginas', description: 'Criar e editar páginas livres do site.' },
  { key: 'audit_logs', label: 'Auditoria', description: 'Visualizar logs de auditoria.' },
  { key: 'observability', label: 'Observabilidade', description: 'Visualizar métricas e observabilidade.' }
];

export const GLOBAL_FUNCTION_PERMISSIONS = [
  { key: 'authorize_admin_access', label: 'Autorizar acessos', description: 'Definir telas e funções para outros administradores.' }
];

export const SETTINGS_ITEM_PERMISSIONS = [
  { key: 'manage_settings_category_showcases', label: 'Vitrine de Produtos', description: 'Editar a vitrine de produtos dentro de Configurações.' },
  { key: 'manage_settings_banners', label: 'Gerenciar Banners', description: 'Criar, editar e remover banners.' },
  { key: 'manage_settings_search_trends', label: 'Tendências de Busca', description: 'Gerenciar tendências e sugestões de busca.' },
  { key: 'manage_settings_virtual_try_on', label: 'Provador Virtual', description: 'Editar as configurações do provador virtual.' },
  { key: 'manage_settings_nav', label: 'Barra de Navegação', description: 'Editar navegação, fundo, itens e faixa superior do cabeçalho.' },
  { key: 'manage_settings_topbar', label: 'Barra de Avisos', description: 'Editar a barra de avisos e seus itens.' },
  { key: 'manage_settings_visual', label: 'Personalização Visual', description: 'Editar identidade visual, rodapé, cores, botões e aparência do site.' },
  { key: 'manage_settings_email', label: 'Configurações de E-mail', description: 'Gerenciar SMTP e envio de e-mails do sistema.' },
  { key: 'manage_settings_maintenance', label: 'Modo Manutenção', description: 'Gerenciar o modo manutenção e sua whitelist de IPs.' },
  { key: 'manage_settings_oauth_google', label: 'OAuth Google', description: 'Configurar login e suporte do Google.' },
  { key: 'manage_settings_security', label: 'Segurança Admin', description: 'Gerenciar IPs confiáveis e recursos sensíveis de segurança administrativa.' },
  { key: 'manage_settings_olist', label: 'Integração ERP', description: 'Gerenciar a integração ERP e sincronizações.' },
  { key: 'manage_settings_legal', label: 'Políticas e Termos', description: 'Editar políticas, termos e conteúdos legais.' },
  { key: 'manage_settings_customers', label: 'Gerenciar Clientes', description: 'Acessar a gestão de clientes dentro de Configurações.' },
  { key: 'manage_settings_admin_users', label: 'Gerenciar Administradores', description: 'Acessar a gestão de administradores dentro de Configurações.' }
];

export const LEGACY_FUNCTION_PERMISSION_GROUPS = {
  manage_storefront_content: [
    'manage_settings_category_showcases',
    'manage_settings_banners',
    'manage_settings_search_trends',
    'manage_settings_virtual_try_on',
    'manage_settings_nav',
    'manage_settings_topbar',
    'manage_settings_visual'
  ],
  manage_integrations: [
    'manage_settings_email',
    'manage_settings_oauth_google',
    'manage_settings_olist'
  ],
  manage_site_security: [
    'manage_settings_maintenance',
    'manage_settings_security'
  ],
  manage_legal_content: ['manage_settings_legal'],
  manage_customers: ['manage_settings_customers'],
  manage_admin_users: ['manage_settings_admin_users']
};

export const FUNCTION_PERMISSIONS = [
  ...GLOBAL_FUNCTION_PERMISSIONS,
  ...SETTINGS_ITEM_PERMISSIONS
];

export const ALL_SCREEN_PERMISSION_KEYS = SCREEN_PERMISSIONS.map((item) => item.key);
export const ALL_FUNCTION_PERMISSION_KEYS = [
  ...FUNCTION_PERMISSIONS.map((item) => item.key),
  ...Object.keys(LEGACY_FUNCTION_PERMISSION_GROUPS)
];

export const SETTINGS_SECTION_PERMISSION_MAP = {
  category_showcases: 'manage_settings_category_showcases',
  banners: 'manage_settings_banners',
  search_trends: 'manage_settings_search_trends',
  virtual_try_on: 'manage_settings_virtual_try_on',
  nav: 'manage_settings_nav',
  topbar: 'manage_settings_topbar',
  visual: 'manage_settings_visual',
  email: 'manage_settings_email',
  maintenance: 'manage_settings_maintenance',
  oauth_google: 'manage_settings_oauth_google',
  security: 'manage_settings_security',
  olist: 'manage_settings_olist',
  legal: 'manage_settings_legal',
  customers: 'manage_settings_customers',
  admin_users: 'manage_settings_admin_users'
};

const uniqueKeys = (values, allowedKeys) => {
  if (!Array.isArray(values)) return [];
  const allowedSet = new Set(allowedKeys);
  return [...new Set(
    values
      .map((value) => String(value || '').trim())
      .filter((value) => value && allowedSet.has(value))
  )];
};

const LEGACY_FUNCTION_KEYS = Object.keys(LEGACY_FUNCTION_PERMISSION_GROUPS);

const expandFunctionPermissions = (values) => {
  const normalized = uniqueKeys(values, ALL_FUNCTION_PERMISSION_KEYS);
  const expanded = new Set();

  normalized.forEach((key) => {
    if (LEGACY_FUNCTION_PERMISSION_GROUPS[key]) {
      LEGACY_FUNCTION_PERMISSION_GROUPS[key].forEach((childKey) => expanded.add(childKey));
      return;
    }
    expanded.add(key);
  });

  return [...expanded];
};

export const normalizeAdminPermissions = (permissions) => ({
  screens: uniqueKeys(permissions?.screens, ALL_SCREEN_PERMISSION_KEYS),
  functions: expandFunctionPermissions(permissions?.functions)
    .filter((key) => !LEGACY_FUNCTION_KEYS.includes(key))
});

export const resolveAdminAccess = (admin) => {
  const role = String(admin?.role || '');
  const normalized = normalizeAdminPermissions(admin?.permissions);

  if (role === 'superadmin') {
    return {
      isSuperAdmin: true,
      permissionsConfigured: true,
      permissionsSource: 'superadmin',
      permissions: {
        screens: [...ALL_SCREEN_PERMISSION_KEYS],
        functions: [...ALL_FUNCTION_PERMISSION_KEYS]
      }
    };
  }

  if (admin?.permissionsConfigured) {
    return {
      isSuperAdmin: false,
      permissionsConfigured: true,
      permissionsSource: admin?.permissionsSource || 'custom',
      permissions: normalized
    };
  }

  return {
    isSuperAdmin: false,
    permissionsConfigured: false,
    permissionsSource: admin?.permissionsSource || 'legacy-full-access',
    permissions: {
      screens: [...ALL_SCREEN_PERMISSION_KEYS],
      functions: [...ALL_FUNCTION_PERMISSION_KEYS]
    }
  };
};

export const hasAdminPermission = (admin, permissionKey, type = 'screen') => {
  if (!permissionKey) return false;
  const access = resolveAdminAccess(admin);
  if (access.isSuperAdmin) return true;

  const list = type === 'function'
    ? access.permissions.functions
    : access.permissions.screens;

  if (!access.permissionsConfigured) {
    return true;
  }

  return list.includes(permissionKey);
};

export const describeAdminAccess = (admin) => {
  const access = resolveAdminAccess(admin);

  if (access.isSuperAdmin) {
    return 'Acesso total';
  }

  if (!access.permissionsConfigured) {
    return 'Acesso total legado';
  }

  return `${access.permissions.screens.length} telas • ${access.permissions.functions.length} funções`;
};
