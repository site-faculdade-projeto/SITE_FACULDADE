export const SCREEN_PERMISSIONS = [
  { key: 'dashboard', label: 'Dashboard', description: 'Visualizar o painel principal do admin.' },
  { key: 'products', label: 'Produtos', description: 'Gerenciar produtos e suas configurações.' },
  { key: 'suppliers', label: 'Fornecedores', description: 'Gerenciar fornecedores.' },
  { key: 'brands', label: 'Marcas', description: 'Gerenciar marcas.' },
  { key: 'categories', label: 'Categorias', description: 'Gerenciar categorias.' },
  { key: 'calculator', label: 'Cálculo de Vendas', description: 'Acessar a calculadora de vendas.' },
  { key: 'orders', label: 'Pedidos', description: 'Visualizar e gerenciar pedidos.' },
  { key: 'shipping_rules', label: 'Regras de Frete', description: 'Configurar regras de frete.' },
  { key: 'settings', label: 'Configurações', description: 'Acessar a tela de configurações do site.' },
  { key: 'payments', label: 'Pagamentos', description: 'Gerenciar pagamentos.' },
  { key: 'coupons', label: 'Cupons', description: 'Gerenciar cupons.' },
  { key: 'cashback_rules', label: 'Cashback', description: 'Gerenciar regras de cashback.' },
  { key: 'reviews', label: 'Avaliações', description: 'Gerenciar avaliações de produtos.' },
  { key: 'qa', label: 'Perguntas', description: 'Responder perguntas de produtos.' },
  { key: 'contact_messages', label: 'Fale Conosco', description: 'Visualizar mensagens de contato.' },
  { key: 'stock_alerts', label: 'Avisos de Estoque', description: 'Gerenciar avisos de estoque.' },
  { key: 'newsletter', label: 'Newsletter', description: 'Gerenciar newsletter.' },
  { key: 'audit_logs', label: 'Auditoria', description: 'Visualizar logs de auditoria.' },
  { key: 'observability', label: 'Observabilidade', description: 'Visualizar métricas e observabilidade.' }
];

export const FUNCTION_PERMISSIONS = [
  { key: 'manage_storefront_content', label: 'Conteúdo da loja', description: 'Editar banners, vitrine, visual, navegação, barra de avisos e provador.' },
  { key: 'manage_integrations', label: 'Integrações', description: 'Editar e-mail, OAuth Google e integração ERP.' },
  { key: 'manage_site_security', label: 'Segurança do site', description: 'Alterar segurança admin e seções sensíveis.' },
  { key: 'manage_legal_content', label: 'Políticas e termos', description: 'Editar políticas, termos e textos legais.' },
  { key: 'manage_customers', label: 'Clientes', description: 'Gerenciar clientes dentro das configurações.' },
  { key: 'manage_admin_users', label: 'Administradores', description: 'Visualizar a gestão de administradores.' },
  { key: 'authorize_admin_access', label: 'Autorizar acessos', description: 'Definir telas e funções para outros administradores.' }
];

export const ALL_SCREEN_PERMISSION_KEYS = SCREEN_PERMISSIONS.map((item) => item.key);
export const ALL_FUNCTION_PERMISSION_KEYS = FUNCTION_PERMISSIONS.map((item) => item.key);

export const SETTINGS_SECTION_PERMISSION_MAP = {
  category_showcases: 'manage_storefront_content',
  banners: 'manage_storefront_content',
  search_trends: 'manage_storefront_content',
  virtual_try_on: 'manage_storefront_content',
  nav: 'manage_storefront_content',
  topbar: 'manage_storefront_content',
  visual: 'manage_storefront_content',
  email: 'manage_integrations',
  oauth_google: 'manage_integrations',
  olist: 'manage_integrations',
  security: 'manage_site_security',
  legal: 'manage_legal_content',
  customers: 'manage_customers',
  admin_users: 'manage_admin_users'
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

export const normalizeAdminPermissions = (permissions) => ({
  screens: uniqueKeys(permissions?.screens, ALL_SCREEN_PERMISSION_KEYS),
  functions: uniqueKeys(permissions?.functions, ALL_FUNCTION_PERMISSION_KEYS)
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
