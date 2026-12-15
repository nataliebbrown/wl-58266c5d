import { Outlet, useLocation } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { HomeHeader, type HeaderLook } from '@/components/home/HomeHeader';
import { SearchOverlay } from '@/components/search/SearchOverlay';
import { moduleBackground, moduleVars } from '@/lib/moduleAmbient';
import { SiteFooter } from './SiteFooter';
import { BottomTabBar } from '@/components/navigation/BottomTabBar';
import { GlobalSophia } from '@/components/sophia/GlobalSophia';
import { SophiaOrbInterceptProvider } from '@/components/sophia/SophiaOrbInterceptContext';
import { isFirstTimeUser } from '@/lib/onboardingState';
import { DarkModeContext } from './DarkModeContext';
import { useTheme } from '@/lib/theme';
import { useAuth } from '@/contexts/AuthContext';
import { useConstellationSync } from '@/lib/constellation/sync';
import { AuthGateModal } from '@/components/auth/AuthGateModal';

/** The sign-up prompt on every page except Home and Terms. Off for now. */
const AUTH_GATE_ON = false;

/** Header on module pages: identical to Home's (Figma's dark glass, blur and nav underline) */
const MODULE_HEADER: HeaderLook = {
  underline: '#ffd1bd',
  blur: 'blur(5px)',
  menuBg: '#1c1c1e',
  menuBorder: 'rgba(255,255,255,0.12)',
};
/** The same header in light mode: frosted white glass, dark text */
const MODULE_HEADER_LIGHT: HeaderLook = {
  tone: 'light',
  underline: '#000000',
  blur: 'blur(5px)',
  fill: 'rgba(255,255,255,0.3)',
  menuBg: '#ffffff',
  menuBorder: 'rgba(15,23,42,0.1)',
};

/** Home's design width; on desktop the header scales with the window exactly as Home's does */
const DESIGN_W = 1846;
const DESKTOP_MIN = 1280;
const MIN_ZOOM = 0.8;

function useHeaderZoom() {
  const read = () => (window.innerWidth >= DESKTOP_MIN ? Math.min(1, Math.max(window.innerWidth / DESIGN_W, MIN_ZOOM)) : null);
  const [zoom, setZoom] = useState(read);
  useEffect(() => {
    const onResize = () => setZoom(read());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return zoom;
}

export function AppShell() {
  const location = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);
  const headerZoom = useHeaderZoom();
  // The header's height, so the page under it fills exactly the rest of the screen
  const headerRef = useRef<HTMLDivElement>(null);
  const [headerH, setHeaderH] = useState(0);
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const measure = () => setHeaderH(el.getBoundingClientRect().height);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
    // Attach when the module layout (which has the header) mounts
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname === '/dashboard']);
  const { isAuthenticated, isLoading: authLoading, user } = useAuth();
  // Signed in: the constellation follows them to every device
  useConstellationSync(user?.id ?? null);
  // Light or dark on every page except Home (set in Settings)
  const [theme] = useTheme();
  // The constellation is a night sky, whatever the theme
  const isDark = theme === 'dark' || location.pathname.startsWith('/constellation');

  // Show auth gate on all routes except dashboard and terms when not authenticated.
  // Turned off for now (AUTH_GATE_ON): set it back to true to ask signed-out visitors to sign up again.
  const publicPaths = ['/dashboard', '/terms', '/privacy'];
  const needsAuth = AUTH_GATE_ON && !authLoading && !isAuthenticated && !publicPaths.includes(location.pathname);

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

  // Every module: one soft glow of the module's colour fading to charcoal (dark) or
  // white (light), the same floating header as Home, and the page below. Colours
  // don't follow the time of day.
  return (
    <SophiaOrbInterceptProvider>
    <DarkModeContext.Provider value={isDark}>
      <div
        // The page fills the screen under the header; the footer sits just below it, revealed by scrolling past the end
        className={`${isDark ? 'dark' : ''} relative flex h-screen flex-col overflow-y-auto overflow-x-hidden bg-background text-foreground`}
        style={{ background: moduleBackground(location.pathname, theme), ...moduleVars(location.pathname, theme) }}
      >
        {/* Same size, spacing and placement as Home's header (Home: 24px sides, 16px top, in design pixels) */}
        <div
          ref={headerRef}
          className={`sticky top-0 z-30 w-full shrink-0 ${headerZoom ? '' : 'px-4 pt-4'}`}
          style={headerZoom ? { zoom: headerZoom, padding: '16px 24.65px 0 24px', ['--home-nav-size' as string]: `${14 / headerZoom}px` } : undefined}
        >
          <HomeHeader look={isDark ? MODULE_HEADER : MODULE_HEADER_LIGHT} onSearch={() => setSearchOpen(true)} />
        </div>

        <div className="relative shrink-0 overflow-hidden" style={{ height: `calc(100dvh - ${headerH}px)` }}>
          <Outlet />
          <SearchOverlay isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
        </div>
        {/* Below the page (scroll past the end to see it): white in light mode, black in dark */}
        <SiteFooter tone={isDark ? 'dark' : 'light'} />
      </div>

      {showGlobalSophia && <GlobalSophia />}
      <BottomTabBar />
      {needsAuth && <AuthGateModal />}
    </DarkModeContext.Provider>
    </SophiaOrbInterceptProvider>
  );
}
