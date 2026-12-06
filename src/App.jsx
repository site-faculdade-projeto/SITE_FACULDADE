import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { DataProvider } from '@/context/DataContext';
import { useData } from '@/context/DataContext';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { WishlistProvider } from '@/context/WishlistContext';
import Home from '@/pages/Home';
import AdminLayout from '@/pages/admin/Layout';
import AdminLogin from '@/pages/admin/Login';
import AdminDashboard from '@/pages/admin/Dashboard';
import BannersManager from '@/pages/admin/Banners';
import SettingsManager from '@/pages/admin/Settings';
import AdminCategories from '@/pages/admin/Categories';
import ContactMessages from '@/pages/admin/ContactMessages';
import SearchTrendsManager from '@/pages/admin/SearchTrends';
import CustomPagesManager from '@/pages/admin/CustomPages';
import ArtisanProducts from '@/pages/admin/ArtisanProducts';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import VerifyEmail from '@/pages/VerifyEmail';
import Dashboard from '@/pages/Dashboard';
import ShowcasePage from '@/pages/ShowcasePage';
import Terms from '@/pages/Terms';
import Privacy from '@/pages/Privacy';
import HelpCenter from '@/pages/HelpCenter';
import Contact from '@/pages/Contact';
import CustomPage from '@/pages/CustomPage';
import Maintenance from '@/pages/Maintenance';
import { Toaster } from '@/components/ui/toaster';
import GlobalStyles from '@/components/GlobalStyles';
import CookieConsentManager from '@/components/CookieConsentManager';
import AnalyticsTracker from '@/components/AnalyticsTracker';
import { hasAdminPermission } from '@/lib/adminPermissions';

const RequireAuth = ({ children }) => {
  const { isAdmin } = useAuth();
  if (!isAdmin) {
    return <Navigate to="/entrar-99x-log/login" replace />;
  }
  return children;
};

const RequireAdminPermission = ({ permissionKey, children }) => {
  const { adminUser } = useAuth();
  const permissionKeys = Array.isArray(permissionKey) ? permissionKey : [permissionKey];

  if (!adminUser) {
    return null;
  }

  if (permissionKeys.some((key) => hasAdminPermission(adminUser, key, 'screen'))) {
    return children;
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 rounded-3xl border border-red-100 bg-white p-8 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Acesso não autorizado</h2>
      <p className="text-sm text-gray-600 dark:text-gray-300">
        Sua conta não possui autorização para acessar esta tela do painel administrativo.
      </p>
    </div>
  );
};

const MaintenanceGate = ({ children }) => {
  const { settings, criticalServiceDown, isBootstrapping } = useData();
  const { isAdmin } = useAuth();
  const location = useLocation();
  const shouldEnforceCriticalMaintenance =
    import.meta.env.VITE_DISABLE_CRITICAL_MAINTENANCE !== 'true';

  const maintenanceEnabled = Boolean(settings?.maintenanceActive ?? settings?.maintenanceEnabled);
  const maintenanceBypass = Boolean(settings?.maintenanceBypass);
  const isAdminPath = location.pathname.startsWith('/entrar-99x-log');

  if (isBootstrapping) {
    return null;
  }

  if (shouldEnforceCriticalMaintenance && criticalServiceDown && !isAdminPath) {
    return (
      <Maintenance
        config={{
          ...settings,
          maintenanceTitle: settings?.maintenanceTitle || 'Sistema temporariamente indisponível',
          maintenanceMessage: settings?.maintenanceMessage || 'Estamos com instabilidade no servidor. Nossa equipe já está atuando para normalizar.'
        }}
      />
    );
  }

  if (!maintenanceEnabled || maintenanceBypass || isAdmin || isAdminPath) {
    return children;
  }
  return <Maintenance config={settings} />;
};

const App = () => {
  return (
    <AuthProvider>
      <DataProvider>
        <GlobalStyles />
        <CartProvider>
          <WishlistProvider>
            <Router>
              <AnalyticsTracker />
              <MaintenanceGate>
                <Routes>
                {/* Public Routes */}
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/recuperar-senha" element={<ForgotPassword />} />
              <Route path="/redefinir-senha" element={<ResetPassword />} />
              <Route path="/cadastro" element={<Register />} />
              <Route path="/verificar-email" element={<VerifyEmail />} />
              <Route path="/minha-conta" element={<Dashboard />} />
              <Route path="/vitrine/:showcaseId" element={<ShowcasePage />} />
              <Route path="/termos" element={<Terms />} />
              <Route path="/privacidade" element={<Privacy />} />
              <Route path="/central-de-ajuda" element={<HelpCenter />} />
              <Route path="/fale-conosco" element={<Contact />} />
              <Route path="/pagina/:slug" element={<CustomPage />} />

              {/* Admin Routes */}
              <Route path="/entrar-99x-log/login" element={<AdminLogin />} />
              
              <Route path="/entrar-99x-log" element={
                <RequireAuth>
                  <AdminLayout />
                </RequireAuth>
              }>
                <Route index element={<RequireAdminPermission permissionKey="dashboard"><AdminDashboard /></RequireAdminPermission>} />
                <Route path="banners" element={<RequireAdminPermission permissionKey="settings"><BannersManager /></RequireAdminPermission>} />
                <Route path="settings" element={<RequireAdminPermission permissionKey={['settings', 'audit_logs']}><SettingsManager /></RequireAdminPermission>} />
                <Route path="artisan-products" element={<RequireAdminPermission permissionKey="products"><ArtisanProducts /></RequireAdminPermission>} />
                <Route path="categories" element={<RequireAdminPermission permissionKey="categories"><AdminCategories /></RequireAdminPermission>} />
                <Route path="contact-messages" element={<RequireAdminPermission permissionKey="contact_messages"><ContactMessages /></RequireAdminPermission>} />
                <Route path="search-trends" element={<RequireAdminPermission permissionKey="settings"><SearchTrendsManager /></RequireAdminPermission>} />
                <Route path="audit-logs" element={<RequireAdminPermission permissionKey="audit_logs"><Navigate to="/entrar-99x-log/settings?section=audit_logs" replace /></RequireAdminPermission>} />
                <Route path="custom-pages" element={<RequireAdminPermission permissionKey="custom_pages"><CustomPagesManager /></RequireAdminPermission>} />
              </Route>

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
              </MaintenanceGate>
              <CookieConsentManager />
              <Toaster />
            </Router>
          </WishlistProvider>
        </CartProvider>
      </DataProvider>
    </AuthProvider>
  );
};

export default App;
