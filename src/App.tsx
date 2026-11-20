import { Layout } from './components/Layout';
import { StoreProvider, useStore } from './context/StoreContext';
import { AdminPage } from './pages/AdminPage';
import { BookingPage } from './pages/BookingPage';
import { CatalogPage } from './pages/CatalogPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { HomePage } from './pages/HomePage';
import { AboutPage, ContactsPage, DeliveryPage, PrivacyPage } from './pages/InfoPages';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ServiceInfoPage } from './pages/ServiceInfoPage';

function AppRoutes() {
  const { isAdminRoute, routeSubpath, t, navigate, localePath } = useStore();

  if (isAdminRoute) {
    return <AdminPage />;
  }

  let content = <HomePage />;

  if (routeSubpath === '/' || routeSubpath === '') {
    content = <HomePage />;
  } else if (routeSubpath === '/catalog') {
    content = <CatalogPage />;
  } else if (routeSubpath.startsWith('/product/')) {
    const slug = decodeURIComponent(routeSubpath.replace('/product/', '').split('/')[0] || '');
    content = <ProductDetailPage slug={slug} />;
  } else if (routeSubpath === '/checkout') {
    content = <CheckoutPage />;
  } else if (routeSubpath === '/services/sharpening') {
    content = <ServiceInfoPage mode="SHARPENING" />;
  } else if (routeSubpath === '/services/repair') {
    content = <ServiceInfoPage mode="REPAIR" />;
  } else if (routeSubpath === '/booking') {
    content = <BookingPage />;
  } else if (routeSubpath === '/delivery') {
    content = <DeliveryPage />;
  } else if (routeSubpath === '/about') {
    content = <AboutPage />;
  } else if (routeSubpath === '/contacts') {
    content = <ContactsPage />;
  } else if (routeSubpath === '/privacy') {
    content = <PrivacyPage />;
  } else {
    content = (
      <div className="sword-site-container max-w-[760px] py-16 sm:py-24 text-center space-y-6">
        <h1 className="text-3xl font-bold text-[#111214]">404</h1>
        <p className="text-sm text-[#52565D]">{t.common.pageNotFound}</p>
        <button
          type="button"
          onClick={() => navigate(localePath('/'))}
          className="sword-button-primary"
        >
          {t.common.backHome}
        </button>
      </div>
    );
  }

  return <Layout>{content}</Layout>;
}

export default function App() {
  return (
    <StoreProvider>
      <AppRoutes />
    </StoreProvider>
  );
}

