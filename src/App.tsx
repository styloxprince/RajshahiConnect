import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { AdBanner } from './components/AdBanner';
import { AllServicesSection } from './components/AllServicesSection';
import {
  BloodServiceModal,
  type BloodModalMode,
  type BloodModalTab,
} from './components/BloodServiceModal';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { MobileBottomNav, type MobileTabId } from './components/MobileBottomNav';
import { ModeratorPanelModal } from './components/ModeratorPanelModal';
import { NewsEventsSection } from './components/NewsEventsSection';
import { NewsPromoBanner } from './components/NewsPromoBanner';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PreviewDrawer, type DrawerContent } from './components/PreviewDrawer';
import { ALL_SERVICES, type ServiceCategory, type ServiceItem } from './data/rajshahiData';

const RcConnectApp = lazy(() => import('./modules/rc-connect/RcConnectApp'));

function HomePage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<ServiceCategory>('all');
  const [activeMobileTab, setActiveMobileTab] = useState<MobileTabId>('home');
  const [drawerContent, setDrawerContent] = useState<DrawerContent>(null);
  const [bloodModal, setBloodModal] = useState<{
    open: boolean;
    tab: BloodModalTab;
    mode: BloodModalMode;
  }>({
    open: false,
    tab: 'donor',
    mode: 'full',
  });
  const [moderatorOpen, setModeratorOpen] = useState(false);

  const navigate = useNavigate();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const handleSelectService = (service: ServiceItem) => {
    if (service.id === 'blood-donation') {
      setBloodModal({ open: true, tab: 'donor', mode: 'full' });
      return;
    }
    if (service.href) {
      navigate(service.href);
      return;
    }
    setDrawerContent({ type: 'service', data: service });
  };

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return ALL_SERVICES.filter((service) => {
      const matchesCategory =
        activeCategory === 'all' || service.category === activeCategory;
      if (!matchesCategory) return false;
      if (!q) return true;

      return (
        service.titleBn.toLowerCase().includes(q) ||
        service.titleEn.toLowerCase().includes(q) ||
        service.shortDesc.toLowerCase().includes(q) ||
        service.description.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, searchQuery]);

  const scrollToSection = (sectionId: string) => {
    if (sectionId === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setActiveMobileTab('home');
      return;
    }

    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    if (sectionId === 'services' || sectionId === 'news' || sectionId === 'events') {
      setActiveMobileTab(sectionId);
    }
  };

  const handleFocusSearch = () => {
    const input = searchInputRef.current;
    if (!input) {
      scrollToSection('services');
      return;
    }
    input.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => {
      input.focus({ preventScroll: true });
    }, 240);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setActiveCategory('all');
  };

  const handleMobileTabSelect = (tab: MobileTabId) => {
    if (tab === 'connect') {
      navigate('/connect');
      return;
    }
    setActiveMobileTab(tab);
    scrollToSection(tab === 'home' ? 'top' : tab);
  };

  // Sync active mobile tab gently while scrolling
  useEffect(() => {
    const sections: { id: string; tab: MobileTabId }[] = [
      { id: 'events', tab: 'events' },
      { id: 'news', tab: 'news' },
      { id: 'services', tab: 'services' },
    ];

    const onScroll = () => {
      const y = window.scrollY;
      if (y < 140) {
        setActiveMobileTab('home');
        return;
      }

      for (const section of sections) {
        const el = document.getElementById(section.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= 200) {
          setActiveMobileTab(section.tab);
          return;
        }
      }
      setActiveMobileTab('home');
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-[#18181B]">
      {/* 1. HEADER */}
      <Header
        onFocusSearch={handleFocusSearch}
        onNavigate={scrollToSection}
      />

      <main>
        {/* 2. HERO BANNER */}
        <HeroSection
          onExploreServices={() => scrollToSection('services')}
          onFocusSearch={handleFocusSearch}
          onSelectService={handleSelectService}
          onOpenFindDonors={() =>
            setBloodModal({ open: true, tab: 'request', mode: 'find-donors' })
          }
          searchQuery={searchQuery}
          onSearchChange={(val) => {
            setSearchQuery(val);
            if (val.trim() && activeCategory !== 'all') {
              setActiveCategory('all');
            }
          }}
        />

        {/* 3. ALL SERVICES — MAIN DOMINANT SECTION */}
        <AllServicesSection
          ref={searchInputRef}
          services={filteredServices}
          allCount={ALL_SERVICES.length}
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
          searchQuery={searchQuery}
          onSearchChange={(val) => {
            setSearchQuery(val);
            if (val.trim() && activeCategory !== 'all') {
              setActiveCategory('all');
            }
          }}
          onClearSearch={handleClearSearch}
          onSelectService={handleSelectService}
        />

        {/* 5. RAJSHAHI NEWS PORTAL PROMOTIONAL BANNER */}
        <NewsPromoBanner onExploreNews={() => scrollToSection('news')} />

        {/* 6. NEWS AND EVENTS (TWO-COLUMN LAYOUT) */}
        <NewsEventsSection
          onSelectNews={(item) => setDrawerContent({ type: 'news', data: item })}
          onSelectEvent={(event) => setDrawerContent({ type: 'event', data: event })}
          onViewAllNews={() => setDrawerContent({ type: 'all-news' })}
          onViewAllEvents={() => setDrawerContent({ type: 'all-events' })}
        />

        {/* 7. SECOND ADVERTISEMENT BANNER (SLIM) */}
        <AdBanner
          variant="secondary"
          onAction={() => setDrawerContent({ type: 'business' })}
        />
      </main>

      {/* 8. FOOTER */}
      <Footer
        onNavigate={scrollToSection}
        onOpenBusinessModal={() => setDrawerContent({ type: 'business' })}
      />

      {/* Mobile Fixed Bottom Navigation */}
      <MobileBottomNav
        activeTab={activeMobileTab}
        onSelectTab={handleMobileTabSelect}
      />

      {/* Preview Details Modal / Mobile Bottom Sheet */}
      <PreviewDrawer
        content={drawerContent}
        onClose={() => setDrawerContent(null)}
        onOpenModeratorPanel={() => setModeratorOpen(true)}
      />

      {/* Live Blood Donor Registration, Request, Search & Directory Modal */}
      <BloodServiceModal
        open={bloodModal.open}
        initialTab={bloodModal.tab}
        mode={bloodModal.mode}
        onClose={() => setBloodModal((prev) => ({ ...prev, open: false }))}
      />

      {/* Protected Moderator & Admin Panel */}
      <ModeratorPanelModal
        open={moderatorOpen}
        onClose={() => setModeratorOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route
          path="/connect/*"
          element={
            <Suspense
              fallback={
                <div className="flex min-h-screen items-center justify-center bg-[#FAF9F7] text-[14px] font-medium text-[#52525B]">
                  RC Connect লোড হচ্ছে...
                </div>
              }
            >
              <RcConnectApp />
            </Suspense>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <OfflineIndicator />
    </>
  );
}
