# Guia: Replicar controle do menu do cliente no projeto Belamori

Este arquivo documenta a implementacao feita no projeto atual para permitir que o painel admin escolha:

- quais itens aparecem no menu lateral de `Minha Conta`
- se a `div` da newsletter deve aparecer ou nao em `Dados pessoais`

O guia abaixo ja inclui as duas correcoes finais aplicadas no `Dashboard`:

1. corrigir a ordem de inicializacao de `fallbackActiveTab`
2. sincronizar a aba ativa com a URL (`?tab=`), para o clique em `Enderecos` nao voltar para `Dados pessoais`

## Arquivos usados nesta implementacao

1. `server/routes/settings.js`
2. `src/context/DataContext.jsx`
3. `src/pages/admin/Settings.jsx`
4. `src/pages/Dashboard.jsx`

## Visao geral da ideia

Foi criado um novo campo de configuracao chamado:

```json
customerDashboardSettings
```

Estrutura usada:

```json
{
  "visibleMenuItems": ["orders", "wallet", "personal", "addresses", "wishlist", "auth"],
  "showNewsletterCard": true
}
```

Esse objeto:

- e salvo no backend dentro de `site_settings.customer_dashboard_settings`
- e carregado no `DataContext`
- e editado no admin em `Configuracoes > Gerenciar Clientes`
- e consumido no `Dashboard.jsx`

## 1. Backend: salvar e expor a configuracao

Arquivo: `server/routes/settings.js`

### 1.1. Adicionar permissao/grupo da configuracao

Trecho usado:

```js
const CUSTOMER_SETTINGS_FIELDS = ['customerDashboardSettings'];

const SETTINGS_ROUTE_ACCESS_FUNCTIONS = [
  // ...
  'manage_settings_customers',
  'manage_settings_admin_users'
];

const SETTINGS_GROUPS = [
  // ...
  {
    name: 'customers',
    fields: CUSTOMER_SETTINGS_FIELDS,
    allowed: (req) => hasFunctionPermission(req, 'manage_settings_customers')
  }
];
```

Objetivo:

- permitir que essa configuracao entre no mesmo fluxo de `settings`
- respeitar permissao por area

### 1.2. Criar a coluna no banco

Trecho usado:

```js
{ name: 'customer_dashboard_settings', ddl: "TEXT NULL" },
```

Esse trecho foi adicionado dentro do array `columns` da funcao `ensureSettingsColumns`.

Observacao:

- neste projeto, a propria rota cria a coluna automaticamente se ela nao existir
- se o projeto `belamori` nao tiver esse helper, sera preciso criar a coluna via migration/manual SQL

### 1.3. Expor o campo no GET publico

Trecho usado:

```js
customer_dashboard_settings AS customerDashboardSettings,
```

e depois:

```js
settings.customerDashboardSettings = parseJsonField(settings.customerDashboardSettings, null);
```

Esse trecho foi aplicado no `GET /api/settings/public`.

### 1.4. Expor o campo no GET admin

Trecho usado:

```js
customer_dashboard_settings AS customerDashboardSettings,
```

e depois:

```js
settings.customerDashboardSettings = parseJsonField(settings.customerDashboardSettings, null);
```

Esse trecho foi aplicado no `GET /api/settings`.

### 1.5. Salvar no UPDATE

Trecho usado no corpo da rota:

```js
const {
  // ...
  customerDashboardSettings,
  // ...
} = req.body;
```

Serializacao:

```js
const customerDashboardSettingsJson = serializeJsonField(
  pickPayload('customerDashboardSettings', current.customer_dashboard_settings),
  null
);
```

Inclusao nos params:

```js
categoryShowcasesJson,
customerDashboardSettingsJson,
virtualTryOnSettingsJson,
```

Inclusao no SQL:

```sql
category_showcases=?,
customer_dashboard_settings=?,
virtual_try_on_settings=?,
```

### 1.6. Salvar no INSERT inicial

Trecho usado:

```js
const customerDashboardSettingsJson = serializeJsonField(customerDashboardSettings, null);
```

No `INSERT INTO site_settings`, foi incluido:

```sql
customer_dashboard_settings
```

e no array de valores:

```js
categoryShowcasesJson,
customerDashboardSettingsJson,
virtualTryOnSettingsJson,
```

## 2. Frontend: normalizar o payload no contexto

Arquivo: `src/context/DataContext.jsx`

Trecho usado:

```js
const normalizeSettingsPayload = (raw) => {
  if (!raw || typeof raw !== 'object') return {};
  return {
    ...raw,
    navHiddenIds: coerceArray(raw.navHiddenIds),
    navItems: coerceArray(raw.navItems),
    categoryShowcases: coerceArray(raw.categoryShowcases),
    customerDashboardSettings: raw.customerDashboardSettings && typeof raw.customerDashboardSettings === 'object'
      ? raw.customerDashboardSettings
      : {},
    topBarItems: coerceTopBarItems(raw.topBarItems),
    virtualTryOnSettings: normalizeLegacyVirtualTryOnSettings(raw.virtualTryOnSettings)
  };
};
```

Objetivo:

- garantir que `settings.customerDashboardSettings` sempre exista como objeto
- evitar quebrar o `Dashboard` quando o backend ainda nao tiver salvo nada

## 3. Admin: criar a interface para escolher os itens do menu

Arquivo: `src/pages/admin/Settings.jsx`

### 3.1. Definir as opcoes do menu

Trecho usado:

```js
const CUSTOMER_DASHBOARD_MENU_OPTIONS = [
  { id: 'orders', label: 'Pedidos', icon: Package },
  { id: 'wallet', label: 'Meu Cashback', icon: ShoppingCart },
  { id: 'personal', label: 'Dados pessoais', icon: UserCircle },
  { id: 'addresses', label: 'Endereços', icon: Building2 },
  { id: 'wishlist', label: 'Lista de desejos', icon: Heart },
  { id: 'auth', label: 'Autenticação', icon: Lock }
];

const getDefaultCustomerDashboardSettings = () => ({
  visibleMenuItems: CUSTOMER_DASHBOARD_MENU_OPTIONS.map((item) => item.id),
  showNewsletterCard: true
});
```

### 3.2. Colocar no `formData`

Trecho usado:

```js
const [formData, setFormData] = useState({
  // ...
  customerDashboardSettings: getDefaultCustomerDashboardSettings(),
  // ...
});
```

### 3.3. Popular a tela ao carregar `settings`

Trecho usado:

```js
customerDashboardSettings: {
  ...getDefaultCustomerDashboardSettings(),
  ...(settings.customerDashboardSettings || {})
},
```

### 3.4. Helpers de atualizacao

Trecho usado:

```js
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
```

### 3.5. Salvar so esse bloco

Trecho usado:

```js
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
```

### 3.6. UI no admin

Trecho usado:

```jsx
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
            <label key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 px-4 py-3 cursor-pointer hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/50">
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
```

## 4. Dashboard do cliente: respeitar a configuracao

Arquivo: `src/pages/Dashboard.jsx`

### 4.1. Default local

Trecho usado:

```js
const getDefaultCustomerDashboardSettings = () => ({
  visibleMenuItems: ['orders', 'wallet', 'personal', 'addresses', 'wishlist', 'auth'],
  showNewsletterCard: true
});
```

### 4.2. Aplicar configuracao recebida do `settings`

Trecho usado:

```js
const customerDashboardSettings = {
  ...getDefaultCustomerDashboardSettings(),
  ...(settings?.customerDashboardSettings || {})
};

const menuItems = [
  { id: 'orders', label: 'Pedidos', icon: Package, color: 'text-green-500', bgIcon: 'bg-green-100' },
  { id: 'wallet', label: 'Meu Cashback', icon: Wallet, color: 'text-purple-600', bgIcon: 'bg-purple-100' },
  { id: 'personal', label: 'Dados pessoais', icon: User, color: 'text-gray-600', bgIcon: 'bg-gray-100' },
  { id: 'addresses', label: 'Endereços', icon: MapPin, color: 'text-purple-600', bgIcon: 'bg-purple-100' },
  { id: 'wishlist', label: 'Lista de desejos', icon: Heart, color: 'text-red-500', bgIcon: 'bg-red-100' },
  { id: 'auth', label: 'Autenticação', icon: Lock, color: 'text-indigo-600', bgIcon: 'bg-indigo-100' },
];

const visibleMenuItems = useMemo(() => {
  const allowedIds = new Set(customerDashboardSettings.visibleMenuItems || []);
  return menuItems.filter((item) => allowedIds.has(item.id));
}, [customerDashboardSettings.visibleMenuItems]);

const fallbackActiveTab = visibleMenuItems[0]?.id || 'personal';
const visibleTabIds = useMemo(() => new Set(visibleMenuItems.map((item) => item.id)), [visibleMenuItems]);
const showNewsletterCard = customerDashboardSettings.showNewsletterCard !== false;
```

### 4.3. Correcao importante 1: ordem da inicializacao

Essa foi a primeira correcao final.

Nao deixe um `useEffect` usar `fallbackActiveTab` ou `visibleTabIds` antes de essas constantes existirem.

A ordem correta e:

1. `customerDashboardSettings`
2. `menuItems`
3. `visibleMenuItems`
4. `fallbackActiveTab`
5. `visibleTabIds`
6. `useEffect` que sincroniza a aba

Se inverter isso, aparece erro como:

```txt
ReferenceError: Cannot access 'fallbackActiveTab' before initialization
```

### 4.4. Correcao importante 2: sincronizar estado com a URL

Essa foi a segunda correcao final.

Sem isso, ao clicar em `Enderecos`, a tela podia voltar para `Dados pessoais`, porque a URL continuava com `?tab=personal`.

Trecho usado:

```js
useEffect(() => {
  const params = new URLSearchParams(location.search);
  const tabFromUrl = params.get('tab');

  if (tabFromUrl && visibleTabIds.has(tabFromUrl)) {
    if (activeTab !== tabFromUrl) {
      setActiveTab(tabFromUrl);
    }
    return;
  }

  params.set('tab', fallbackActiveTab);
  navigate(
    {
      pathname: location.pathname,
      search: `?${params.toString()}`
    },
    { replace: true }
  );

  if (activeTab !== fallbackActiveTab) {
    setActiveTab(fallbackActiveTab);
  }
}, [activeTab, fallbackActiveTab, location.pathname, location.search, navigate, visibleTabIds]);
```

E no clique do menu:

```js
const handleTabChange = (tabId) => {
  const params = new URLSearchParams(location.search);
  params.set('tab', tabId);

  if (typeof window !== 'undefined' && window.innerWidth < 768) {
    pendingMobileScrollTabRef.current = tabId;
  }

  navigate(
    {
      pathname: location.pathname,
      search: `?${params.toString()}`
    },
    { replace: true }
  );

  setActiveTab(tabId);

  if (activeTab === tabId) {
    setActiveTab(null);
    setTimeout(() => setActiveTab(tabId), 0);
  }
};
```

### 4.5. Renderizar so os itens liberados

Trecho usado:

```jsx
{visibleMenuItems.map((item) => {
  const isActive = activeTab === item.id;
  return (
    <button
      key={item.id}
      onClick={() => handleTabChange(item.id)}
      className={`w-full flex items-center gap-4 px-6 py-4 text-sm font-semibold rounded-lg transition-all relative shadow-sm ${
        isActive ? '' : 'hover:brightness-95'
      }`}
      style={{
        backgroundColor: isActive ? dashboardMenuPalette.activeBackground : dashboardMenuPalette.inactiveBackground,
        color: isActive ? dashboardMenuPalette.activeText : dashboardMenuPalette.inactiveText
      }}
    >
      <div
        className={`w-8 h-8 rounded-full flex items-center justify-center ${isActive ? 'text-white' : ''}`}
        style={{
          backgroundColor: isActive ? dashboardMenuPalette.activeIconBackground : 'transparent'
        }}
      >
        <item.icon size={isActive ? 16 : 20} className={isActive ? 'text-white' : item.color} />
      </div>
      <span>{item.label}</span>

      {isActive && (
        <div className="absolute -right-2 top-1/2 transform -translate-y-1/2 w-4 h-4 rotate-45" style={{ backgroundColor: dashboardMenuPalette.activeBackground }} />
      )}
    </button>
  );
})}
```

### 4.6. Exibir/ocultar a `div` da newsletter

Trecho usado:

```jsx
<div className="w-full lg:w-72 flex-shrink-0">
  {showNewsletterCard && (
    <div className="bg-gray-50 p-6 rounded-lg border border-gray-100">
      <h4 className="font-semibold text-gray-800 mb-3">Newsletter</h4>
      <p className="text-sm text-gray-600 mb-4">
        Deseja receber e-mails com promoções?
      </p>
      <label className="flex items-start gap-3 cursor-pointer">
        <input
          type="checkbox"
          name="newsletter"
          checked={formData.newsletter}
          onChange={handleChange}
          disabled={!isEditing}
          className={`mt-1 w-4 h-4 text-[#5c3c92] border-gray-300 rounded focus:ring-[#5c3c92] ${!isEditing ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}
        />
        <span className="text-sm text-gray-700">
          Quero receber e-mails com promoções
        </span>
      </label>
    </div>
  )}
</div>
```

## 5. Resumo objetivo para passar para outra I.A.

Se voce quiser colar um resumo menor para outra I.A., use algo assim:

```md
Preciso adicionar no meu projeto um controle via admin para o menu lateral da conta do cliente.

Objetivo:
- salvar em settings um objeto `customerDashboardSettings`
- permitir escolher os itens visiveis do menu: `orders`, `wallet`, `personal`, `addresses`, `wishlist`, `auth`
- permitir ocultar/exibir o card lateral de newsletter em `Dados pessoais`

Formato do objeto:
{
  visibleMenuItems: ['orders', 'wallet', 'personal', 'addresses', 'wishlist', 'auth'],
  showNewsletterCard: true
}

Arquivos que precisam ser ajustados:
- backend de settings: leitura publica, leitura admin, update, insert e criacao da coluna `customer_dashboard_settings`
- contexto frontend de settings: normalizar `customerDashboardSettings`
- tela admin de configuracoes: criar checkboxes e botao de salvar em `Gerenciar Clientes`
- dashboard do cliente: renderizar `visibleMenuItems`, usar `showNewsletterCard`

Correcoes obrigatorias:
1. definir `fallbackActiveTab` e `visibleTabIds` antes dos `useEffect`
2. ao trocar a aba, atualizar a URL com `?tab=...`, senao a tela volta para `Dados pessoais`
```

## 6. Checklist de implementacao no Belamori

1. Criar/suportar coluna `customer_dashboard_settings` em `site_settings`
2. Expor esse campo em `GET /settings/public`
3. Expor esse campo em `GET /settings`
4. Persistir esse campo em `PUT /settings`
5. Normalizar `customerDashboardSettings` no contexto frontend
6. Criar a UI do admin para marcar/desmarcar os itens
7. Filtrar o menu lateral do dashboard com `visibleMenuItems`
8. Envolver a `div` da newsletter com `showNewsletterCard`
9. Sincronizar a aba ativa com a URL
10. Rodar build/testes

## 7. Validacao que foi usada aqui

Comandos usados neste projeto:

```bash
npm run build
npx vitest run tests/security/settings-public-security.test.js tests/security/admin-permissions-regression.test.js
```

## 8. Arquivos de referencia desta implementacao

- [server/routes/settings.js](file:///d:/Users/Public/SITE_FACUL/SITE-FACUL/server/routes/settings.js)
- [src/context/DataContext.jsx](file:///d:/Users/Public/SITE_FACUL/SITE-FACUL/src/context/DataContext.jsx)
- [src/pages/admin/Settings.jsx](file:///d:/Users/Public/SITE_FACUL/SITE-FACUL/src/pages/admin/Settings.jsx)
- [src/pages/Dashboard.jsx](file:///d:/Users/Public/SITE_FACUL/SITE-FACUL/src/pages/Dashboard.jsx)

