import React, { useEffect, useState, useRef } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Image, LogOut, Package, Settings, Mail, Truck, CreditCard, Wallet, Ticket, ShoppingBag, MessageSquare, Calculator, Menu, ChevronLeft, TrendingUp, Moon, Sun, Home, FileText, ArrowUp, Activity, Tag, BellRing, BadgePercent } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { hasAdminPermission } from '@/lib/adminPermissions';
import AdminChatWidget from '@/components/admin/AdminChatWidget';

// Configuration for Admin Layout Customization
const LAYOUT_CONFIG = {
  // Sidebar Background: Supports solid colors (bg-white), gradients (bg-gradient-to-b from-white to-gray-50), or images
  sidebarBg: "bg-white dark:bg-gray-900",
  // Header Border: Configure the border below the logo/theme toggle section
  headerBorder: "border-b border-gray-200 dark:border-gray-800",
  // Sidebar Width
  sidebarWidth: "w-64",
};

// Admin Navigation Items - Add or remove items here
const MENU_ITEMS = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/entrar-99x-log', permissionKey: 'dashboard' },
  { icon: Package, label: 'Produtos', path: '/entrar-99x-log/products', permissionKey: 'products' },
  { icon: Package, label: 'Moderação Artesãos', path: '/entrar-99x-log/artisan-products', permissionKey: 'products' },
  { icon: Truck, label: 'Fornecedores', path: '/entrar-99x-log/suppliers', permissionKey: 'suppliers' },
  { icon: BadgePercent, label: 'Marcas', path: '/entrar-99x-log/brands', permissionKey: 'brands' },
  { icon: Tag, label: 'Categorias', path: '/entrar-99x-log/categories', permissionKey: 'categories' },
  { icon: Calculator, label: 'Calculo de Vendas', path: '/entrar-99x-log/calculator', permissionKey: 'calculator' },
  { icon: ShoppingBag, label: 'Pedidos', path: '/entrar-99x-log/orders', permissionKey: 'orders' },
  { icon: Truck, label: 'Regras de Frete', path: '/entrar-99x-log/shipping-rules', permissionKey: 'shipping_rules' },
  { icon: Package, label: 'Embalagens', path: '/entrar-99x-log/shipping-packages', permissionKey: 'shipping_packages' },
  { icon: Settings, label: 'Configurações', path: '/entrar-99x-log/settings', permissionKey: 'settings' },
  { icon: CreditCard, label: 'Pagamentos', path: '/entrar-99x-log/payments', permissionKey: 'payments' },
  { icon: Ticket, label: 'Cupons', path: '/entrar-99x-log/coupons', permissionKey: 'coupons' },
  { icon: Wallet, label: 'Cashback', path: '/entrar-99x-log/cashback-rules', permissionKey: 'cashback_rules' },
  { icon: MessageSquare, label: 'Avaliações', path: '/entrar-99x-log/reviews', permissionKey: 'reviews' },
  { icon: MessageSquare, label: 'Perguntas', path: '/entrar-99x-log/qa', permissionKey: 'qa' },
  { icon: Mail, label: 'Fale Conosco', path: '/entrar-99x-log/contact-messages', permissionKey: 'contact_messages' },
  { icon: BellRing, label: 'Avisos de Estoque', path: '/entrar-99x-log/stock-alerts', permissionKey: 'stock_alerts' },
  { icon: Mail, label: 'Newsletter', path: '/entrar-99x-log/newsletter', permissionKey: 'newsletter' },
  { icon: FileText, label: 'Páginas', path: '/entrar-99x-log/custom-pages', permissionKey: 'custom_pages' },
  { icon: FileText, label: 'Auditoria', path: '/entrar-99x-log/audit-logs', permissionKey: 'audit_logs' },
  { icon: Activity, label: 'Observabilidade', path: '/entrar-99x-log/observability', permissionKey: 'observability' },
];

const AdminLayout = () => {
  const { logout, adminUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const mainRef = useRef(null);

  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window === 'undefined') return false;
    const stored = localStorage.getItem('admin-theme');
    if (stored === 'dark') return true;
    if (stored === 'light') return false;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
      localStorage.setItem('admin-theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('admin-theme', 'light');
    }
    return () => {
      root.classList.remove('dark');
    };
  }, [isDarkMode]);

  useEffect(() => {
    const mainElement = mainRef.current;
    if (!mainElement) return;

    const handleScroll = () => {
      if (mainElement.scrollTop > 0) {
        setShowScrollTop(true);
      } else {
        setShowScrollTop(false);
      }
    };

    mainElement.addEventListener('scroll', handleScroll);
    return () => mainElement.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    mainRef.current?.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  };

  const handleLogout = () => {
    logout();
    navigate('/entrar-99x-log/login');
  };

  const visibleMenuItems = MENU_ITEMS.filter((item) => hasAdminPermission(adminUser, item.permissionKey, 'screen'));

  return (
    <div className="flex h-screen bg-gray-100 text-gray-900 dark:bg-gray-950 dark:text-gray-100">
      {/* Sidebar */}
      <aside 
        className={`${LAYOUT_CONFIG.sidebarBg} shadow-md z-10 flex flex-col transition-all duration-300 ease-in-out dark:bg-gray-900 dark:border-gray-800 ${
          isSidebarOpen ? `${LAYOUT_CONFIG.sidebarWidth} translate-x-0` : 'w-0 -translate-x-full opacity-0 overflow-hidden'
        }`}
      >
        <div className={`p-6 flex-shrink-0 flex justify-between items-center dark:border-gray-800 ${LAYOUT_CONFIG.headerBorder}`}>
          <div className="flex flex-col items-start gap-2">
            <h1 className="text-xl font-black text-gray-900 dark:text-gray-100 truncate">
              Painel Admin
            </h1>
            <button
              onClick={() => setIsDarkMode((prev) => !prev)}
              className="inline-flex items-center gap-2 text-xs font-semibold text-gray-500 hover:text-gray-800 transition-colors dark:text-gray-400 dark:hover:text-gray-200"
              title={isDarkMode ? 'Ativar modo claro' : 'Ativar modo escuro'}
            >
              <span className="flex items-center justify-center h-7 w-7 rounded-full border border-gray-200 bg-white shadow-sm hover:shadow-md transition-all dark:border-gray-700 dark:bg-gray-800">
                {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-theme-primary" />}
              </span>
              {isDarkMode ? 'Modo claro' : 'Modo escuro'}
            </button>
          </div>
          <button 
            onClick={() => setIsSidebarOpen(false)}
            className="p-1 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-gray-700 transition-colors dark:hover:bg-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
            title="Recolher menu"
          >
            <ChevronLeft size={20} />
          </button>
        </div>
        
        <nav className="p-4 space-y-2 flex-1 overflow-y-auto overflow-x-hidden">
          {visibleMenuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path || (item.path.includes('?') && (location.pathname + location.search) === item.path);
            
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all whitespace-nowrap group ${
                  isActive 
                    ? 'bg-theme-primary text-white font-bold shadow-lg shadow-theme-primary/20 translate-x-2 dark:shadow-theme-primary/30'
                    : 'border border-input bg-background text-gray-900 hover:bg-accent hover:text-accent-foreground dark:border-transparent dark:bg-transparent dark:text-gray-200 dark:hover:bg-theme-primary/20 dark:hover:text-gray-100'
                }`}
              >
                <Icon className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-white' : 'text-gray-500 group-hover:text-accent-foreground dark:text-gray-500 dark:group-hover:text-gray-100'}`} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t bg-white flex-shrink-0 overflow-hidden dark:bg-gray-900 dark:border-gray-800">
          <div className="flex gap-2">
            <Link
              to="/"
              className="flex items-center justify-center gap-2 px-4 py-3 w-full rounded-xl border border-input bg-background text-gray-900 hover:bg-accent hover:text-accent-foreground transition-all font-medium whitespace-nowrap dark:border-transparent dark:bg-transparent dark:text-gray-200 dark:hover:bg-gray-800 dark:hover:text-gray-100"
            >
              <Home className="w-5 h-5 flex-shrink-0 text-gray-500 dark:text-current" />
              Site
            </Link>
            <button
              onClick={handleLogout}
              className="flex items-center justify-center gap-2 px-4 py-3 w-full rounded-xl text-red-500 hover:bg-red-50 transition-all font-medium whitespace-nowrap dark:hover:bg-red-900/30"
            >
              <LogOut className="w-5 h-5 flex-shrink-0" />
              Sair
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main
        ref={mainRef}
        className="relative flex min-h-0 flex-1 flex-col overflow-y-auto bg-gray-100 dark:bg-gray-950"
      >
        {!isSidebarOpen && (
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="absolute top-4 left-4 z-20 p-2 rounded-lg bg-theme-primary text-theme-primary-foreground shadow-lg shadow-theme-primary/20 hover:bg-theme-primary/90 transition-all"
            style={{
              borderStyle: 'solid',
              borderColor: 'var(--color-primary-border, var(--color-primary-bg, #6b21a8))',
              borderWidth: 'var(--color-primary-border-width, 0px)'
            }}
            title="Expandir menu"
          >
            <Menu size={24} />
          </button>
        )}
        <div className={`flex min-h-full flex-col p-8 ${!isSidebarOpen ? 'pt-20' : ''} transition-all duration-300`}>
          <Outlet />
        </div>

        {/* Scroll to Top Button */}
        <button
          onClick={scrollToTop}
          className={`fixed bottom-24 right-8 z-40 inline-flex items-center justify-center text-sm font-medium ring-offset-background transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 rounded-full h-12 w-12 bg-theme-primary hover:bg-theme-primary/90 shadow-lg text-white ${
            showScrollTop ? 'translate-y-0 opacity-100' : 'translate-y-16 opacity-0 pointer-events-none'
          }`}
          title="Voltar ao topo"
        >
          <ArrowUp className="h-6 w-6" />
        </button>

        <AdminChatWidget />
      </main>
    </div>
  );
};

export default AdminLayout;
