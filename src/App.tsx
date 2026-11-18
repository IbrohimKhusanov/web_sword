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
      <div className="max-w-[760px] mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#141619]">404</h1>
        <p className="text-sm text-[#52565E]">{t.product.notFound}</p>
        <button
          type="button"
          onClick={() => navigate(localePath('/'))}
          className="px-5 py-2.5 text-xs font-medium bg-[#141619] text-white"
        >
          {t.common.backToCatalog}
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
