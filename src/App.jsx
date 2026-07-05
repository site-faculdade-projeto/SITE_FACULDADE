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
import ShippingRules from '@/pages/admin/ShippingRules';
import CashbackRules from '@/pages/admin/CashbackRules';
import CouponsManager from '@/pages/admin/Coupons';
import ProductsManager from '@/pages/admin/Products';
import EntityCatalogManager from '@/pages/admin/EntityCatalogManager';
import NewsletterManager from '@/pages/admin/NewsletterManager';
import StockAlerts from '@/pages/admin/StockAlerts';
import PaymentSettings from '@/pages/admin/PaymentSettings';
import AdminOrders from '@/pages/admin/Orders';
import AdminCategories from '@/pages/admin/Categories';
import ReviewsManager from '@/pages/admin/Reviews';
import QAManager from '@/pages/admin/qamanager';
import SalesCalculator from '@/pages/admin/SalesCalculator';
import ContactMessages from '@/pages/admin/ContactMessages';
import SearchTrendsManager from '@/pages/admin/SearchTrends';
import AuditLogs from '@/pages/admin/AuditLogs';
import Observability from '@/pages/admin/Observability';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import VerifyEmail from '@/pages/VerifyEmail';
import Dashboard from '@/pages/Dashboard';
import ProductPage from '@/pages/ProductPage';
import ShowcasePage from '@/pages/ShowcasePage';
import Terms from '@/pages/Terms';
import Privacy from '@/pages/Privacy';
import HelpCenter from '@/pages/HelpCenter';
import Contact from '@/pages/Contact';
import Checkout from '@/pages/Checkout';
import Maintenance from '@/pages/Maintenance';
import { Toaster } from '@/components/ui/toaster';
import GlobalStyles from '@/components/GlobalStyles';
import CookieConsentManager from '@/components/CookieConsentManager';
import AnalyticsTracker from '@/components/AnalyticsTracker';

const RequireAuth = ({ children }) => {
  const { isAdmin } = useAuth();
  if (!isAdmin) {
    return <Navigate to="/entrar-99x-log/login" replace />;
  }
  return children;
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
              <Route path="/produto/:id" element={<ProductPage />} />
              <Route path="/vitrine/:showcaseId" element={<ShowcasePage />} />
              <Route path="/termos" element={<Terms />} />
              <Route path="/privacidade" element={<Privacy />} />
              <Route path="/central-de-ajuda" element={<HelpCenter />} />
              <Route path="/fale-conosco" element={<Contact />} />
              <Route path="/checkout" element={<Checkout />} />

              {/* Admin Routes */}
              <Route path="/entrar-99x-log/login" element={<AdminLogin />} />
              
              <Route path="/entrar-99x-log" element={
                <RequireAuth>
                  <AdminLayout />
                </RequireAuth>
              }>
                <Route index element={<AdminDashboard />} />
                <Route path="banners" element={<BannersManager />} />
                <Route path="settings" element={<SettingsManager />} />
                <Route path="payments" element={<PaymentSettings />} />
                <Route path="cashback-rules" element={<CashbackRules />} />
                <Route path="coupons" element={<CouponsManager />} />
                <Route path="shipping-rules" element={<ShippingRules />} />
                <Route path="products" element={<ProductsManager />} />
                <Route path="suppliers" element={<EntityCatalogManager entity="supplier" />} />
                <Route path="brands" element={<EntityCatalogManager entity="brand" />} />
                <Route path="categories" element={<AdminCategories />} />
                <Route path="orders" element={<AdminOrders />} />
                <Route path="reviews" element={<ReviewsManager />} />
                <Route path="qa" element={<QAManager />} />
                <Route path="calculator" element={<SalesCalculator />} />
                <Route path="newsletter" element={<NewsletterManager />} />
                <Route path="stock-alerts" element={<StockAlerts />} />
                <Route path="contact-messages" element={<ContactMessages />} />
                <Route path="search-trends" element={<SearchTrendsManager />} />
                <Route path="audit-logs" element={<AuditLogs />} />
                <Route path="observability" element={<Observability />} />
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
