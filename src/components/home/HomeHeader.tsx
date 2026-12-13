import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, Search, User } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Monogram } from './homeIcons';
import type { HomeTheme } from './homeTheme';

const NAV = [
  { label: 'Home', path: '/dashboard' },
  { label: 'Bible', path: '/bible' },
  { label: 'Learn', path: '/learn' },
  { label: 'Today', path: '/today' },
];

const iconButton =
  'flex size-12 items-center justify-center rounded-full border border-white/20 bg-white/[0.06] text-white transition-colors hover:bg-white/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50';

/** Floating top navigation for Home (Figma: "Home dashboard / Header") */
export function HomeHeader({ theme, onSearch }: { theme: HomeTheme; onSearch: () => void }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (
    <header
      className="relative flex items-center justify-between rounded-[37px] border py-4 pl-8 pr-4"
      style={{ background: 'rgba(27,27,27,0.3)', borderColor: 'rgba(175,203,231,0.18)', backdropFilter: theme.headerBlur }}
    >
      <button type="button" onClick={() => navigate('/dashboard')} aria-label="Wholelicity home" className="shrink-0">
        <Monogram />
      </button>

      <nav className="absolute left-[calc(50%+8px)] top-[28px] hidden -translate-x-1/2 items-start gap-[102px] md:flex" aria-label="Main">
        {NAV.map(item => {
          const active = pathname === item.path;
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => navigate(item.path)}
              aria-current={active ? 'page' : undefined}
              className="flex h-11 flex-col items-center gap-[11.685px] px-2 leading-normal text-white"
              // Same size as the app's other header (14px on screen, whatever the page zoom)
              style={{ fontSize: 'var(--home-nav-size, 14px)', fontWeight: active ? 500 : 400 }}
            >
              <span className="whitespace-nowrap px-px">{item.label}</span>
              {active && <span className="h-[2px] w-full rounded-[1px] opacity-90" style={{ background: theme.navUnderline }} />}
            </button>
          );
        })}
      </nav>

      <div className="flex shrink-0 items-center gap-3">
        <button type="button" className={iconButton} aria-label="Search Scripture, insights, and more" onClick={onSearch}>
          <Search className="size-5" strokeWidth={1.75} />
        </button>
        <Popover>
          <PopoverTrigger asChild>
            <button type="button" className={iconButton} aria-label="Notifications">
              <Bell className="size-5" strokeWidth={1.75} />
            </button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            className="w-64 rounded-2xl border p-4 text-sm text-white"
            style={{ background: theme.sophia.composerBg, borderColor: theme.sophia.border }}
          >
            You’re all caught up. Nothing new right now.
          </PopoverContent>
        </Popover>
        <button type="button" className={iconButton} aria-label="Your profile and settings" onClick={() => navigate('/settings')}>
          <User className="size-5" strokeWidth={1.75} />
        </button>
      </div>
    </header>
  );
}
