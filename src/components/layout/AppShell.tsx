import { Outlet, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { HomeHeader, type HeaderLook } from '@/components/home/HomeHeader';
import { SearchOverlay } from '@/components/search/SearchOverlay';
import { MODULE_BACKGROUND_BLEND, moduleBackground, moduleVars } from '@/lib/moduleAmbient';
import { BottomTabBar } from '@/components/navigation/BottomTabBar';
import { GlobalSophia } from '@/components/sophia/GlobalSophia';
import { SophiaOrbInterceptProvider } from '@/components/sophia/SophiaOrbInterceptContext';
import { isFirstTimeUser } from '@/lib/onboardingState';
import { DarkModeContext } from './DarkModeContext';
import { useAuth } from '@/contexts/AuthContext';
import { AuthGateModal } from '@/components/auth/AuthGateModal';

/** Header styling on module pages: neutral glass over the module glow */
const MODULE_HEADER: HeaderLook = {
  underline: '#f2ece2',
  blur: 'blur(5px)',
  menuBg: '#242427',
  menuBorder: 'rgba(255,255,255,0.12)',
};

export function AppShell() {
  const location = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  // Show auth gate on all routes except dashboard and terms when not authenticated
  const publicPaths = ['/dashboard', '/terms'];
  const needsAuth = !authLoading && !isAuthenticated && !publicPaths.includes(location.pathname);

  // Show floating Sophia on pages that don't already have a chat pane
  const hideSophiaOrb = ['/dashboard', '/chat'].some(
    p => location.pathname === p || location.pathname.startsWith(p + '/')
  );
  const showGlobalSophia = !hideSophiaOrb && !isFirstTimeUser();

  // Home is a full-screen landscape with its own floating header
  if (location.pathname === '/dashboard') {
    return (
      <SophiaOrbInterceptProvider>
        <DarkModeContext.Provider value>
          <div className="dark">
            <Outlet />
          </div>
          <BottomTabBar />
          {needsAuth && <AuthGateModal />}
        </DarkModeContext.Provider>
      </SophiaOrbInterceptProvider>
    );
  }

  // Every module: one soft glow of the module's colour over charcoal, the same
  // floating header as Home, and the page below. Always dark; colours don't follow
  // the time of day.
  return (
    <SophiaOrbInterceptProvider>
    <DarkModeContext.Provider value>
      <div
        className="dark relative flex h-screen flex-col overflow-auto lg:overflow-hidden"
        style={{ background: moduleBackground(location.pathname), backgroundBlendMode: MODULE_BACKGROUND_BLEND, ...moduleVars(location.pathname) }}
      >
        <div className="relative z-30 w-full shrink-0 px-4 pt-4 sm:px-6">
          <HomeHeader look={MODULE_HEADER} onSearch={() => setSearchOpen(true)} navClassName="gap-6 lg:gap-12 xl:gap-[72px]" />
        </div>

        <div className="relative min-h-0 flex-1 overflow-hidden">
          <Outlet />
          <SearchOverlay isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
        </div>
      </div>

      {showGlobalSophia && <GlobalSophia />}
      <BottomTabBar />
      {needsAuth && <AuthGateModal />}
    </DarkModeContext.Provider>
    </SophiaOrbInterceptProvider>
  );
}
