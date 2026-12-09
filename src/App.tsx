import React, { lazy, Suspense, useEffect, useState } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import i18n from './i18n';
import Layout from './components/layout/Layout';
import PageTransition from './components/motion/PageTransition';

// Pages
import Home from './pages/Home';
import MaintenancePage from './pages/Maintenance';
import ReviewModeration from './pages/ReviewModeration';
import { SiteContentProvider } from './components/layout/SiteContentProvider';
import { loadSiteSettings, type MaintenanceSettings } from './lib/siteSettings';
import type { CompanyInfo } from './lib/companyInfo';

const pageModules = {
  About: () => import('./pages/About'),
  Services: () => import('./pages/Services'),
  Properties: () => import('./pages/Properties'),
  PropertyDetails: () => import('./pages/PropertyDetails'),
  ServiceDetail: () => import('./pages/ServiceDetail'),
  Destinations: () => import('./pages/Destinations'),
  Hospitality: () => import('./pages/Hospitality'),
  HospitalityDetails: () => import('./pages/HospitalityDetails'),
  Contact: () => import('./pages/Contact'),
  Projects: () => import('./pages/Projects'),
  Reviews: () => import('./pages/Reviews'),
};

const About = lazy(pageModules.About);
const Services = lazy(pageModules.Services);
const Properties = lazy(pageModules.Properties);
const PropertyDetails = lazy(pageModules.PropertyDetails);
const ServiceDetail = lazy(pageModules.ServiceDetail);
const Destinations = lazy(pageModules.Destinations);
const Hospitality = lazy(pageModules.Hospitality);
const HospitalityDetails = lazy(pageModules.HospitalityDetails);
const Contact = lazy(pageModules.Contact);
const Projects = lazy(pageModules.Projects);
const Reviews = lazy(pageModules.Reviews);

const AdminApp = lazy(() => import('./pages/Admin'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const TermsOfService = lazy(() => import('./pages/TermsOfService'));


const pageModuleAt = (path: string) => {
  if (path.startsWith('/services/')) return pageModules.ServiceDetail;
  if (path.startsWith('/properties/')) return pageModules.PropertyDetails;
  if (path.startsWith('/hospitality/')) return pageModules.HospitalityDetails;
  switch (path) {
    case '/about': return pageModules.About;
    case '/services': return pageModules.Services;
    case '/properties': return pageModules.Properties;
    case '/destinations': return pageModules.Destinations;
    case '/hospitality': return pageModules.Hospitality;
    case '/contact': return pageModules.Contact;
    case '/projects': return pageModules.Projects;
    case '/reviews': return pageModules.Reviews;
  }
};

/** Public pages. The routes render against a fixed location so the outgoing page can finish its exit transition. */
const SitePages: React.FC = () => {
  const { t } = useTranslation();
  const location = useLocation();
  useEffect(() => {
    void pageModuleAt(location.pathname)?.().catch(() => {});
  }, [location.pathname]);
  return (
    <PageTransition routeKey={location.pathname}>
      <Routes location={location}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<Suspense fallback={null}><About /></Suspense>} />
        <Route path="/services" element={<Suspense fallback={null}><Services /></Suspense>} />
        <Route path="/services/:slug" element={<Suspense fallback={null}><ServiceDetail /></Suspense>} />
        <Route path="/properties" element={<Suspense fallback={null}><Properties /></Suspense>} />
        <Route path="/properties/:slug" element={<Suspense fallback={null}><PropertyDetails /></Suspense>} />
        <Route path="/destinations" element={<Suspense fallback={null}><Destinations /></Suspense>} />
        <Route path="/hospitality" element={<Suspense fallback={null}><Hospitality /></Suspense>} />
        <Route path="/hospitality/:slug" element={<Suspense fallback={null}><HospitalityDetails /></Suspense>} />
        <Route path="/contact" element={<Suspense fallback={null}><Contact /></Suspense>} />
        <Route path="/projects" element={<Suspense fallback={null}><Projects /></Suspense>} />
        <Route path="/reviews" element={<Suspense fallback={null}><Reviews /></Suspense>} />
        <Route path="/privacy-policy" element={<Suspense fallback={null}><PrivacyPolicy /></Suspense>} />
        <Route path="/terms-of-service" element={<Suspense fallback={null}><TermsOfService /></Suspense>} />
        {/* 404 */}
        <Route path="*" element={
          <div className="min-h-screen flex items-center justify-center bg-beige-50">
            <div className="text-center">
              <h1 className="font-serif text-6xl font-bold text-navy-900 mb-4">404</h1>
              <p className="text-navy-500 text-xl mb-6">{t('notFound.page')}</p>
              <a href="/" className="btn-primary">{t('notFound.home')}</a>
            </div>
          </div>
        } />
      </Routes>
    </PageTransition>
  );
};

const App: React.FC = () => {
  const [maintenance, setMaintenance] = useState<MaintenanceSettings | null>(null);
  const [company, setCompany] = useState<Partial<CompanyInfo> | null>(null);

  useEffect(() => {
    if (window.location.pathname === '/admin' || window.location.pathname.startsWith('/admin/')) {
      void i18n.changeLanguage('en');
    }
    if (window.location.pathname.startsWith('/admin') || window.location.pathname.startsWith('/review-moderation')) return;
    loadSiteSettings().then((settings) => {
        setMaintenance(settings.maintenance ?? null);
        setCompany(settings.company ?? null);
        const seo = settings.seo;
        if (seo?.title?.trim()) document.title = seo.title.trim();
        if (seo?.description?.trim()) {
          document.querySelector('meta[name="description"]')?.setAttribute('content', seo.description.trim());
        }
      })
      .catch(() => setMaintenance(null));
  }, []);

  if (window.location.pathname !== '/admin' && !window.location.pathname.startsWith('/admin/') && maintenance?.enabled) {
    return (
      <MaintenancePage
        design={maintenance.design}
        message={maintenance.message}
        reopeningAt={maintenance.reopeningAt}
        email={company?.email}
        phone={company?.phone}
        whatsapp={company?.whatsapp}
        facebook={company?.facebook}
        instagram={company?.instagram}
      />
    );
  }

  return (
    <Routes>
      <Route path="/admin/*" element={<Suspense fallback={<div role="status" className="flex min-h-screen items-center justify-center text-slate-500">Loading admin...</div>}><AdminApp /></Suspense>} />
      {/* Utility page for the email approve/reject links: no site header, footer or navigation; works during maintenance. */}
      <Route path="/review-moderation" element={<ReviewModeration />} />
      <Route path="*" element={<SiteContentProvider><Layout><SitePages /></Layout></SiteContentProvider>} />
    </Routes>
  );
};

export default App;
