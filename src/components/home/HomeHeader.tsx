import { eraseEverything } from '@/lib/eraseEverything';
import { useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { Bell, ChevronDown, RotateCcw, Search, User } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { navItems } from '@/components/layout/navItems';
import { Monogram } from './homeIcons';
import { getPractice, isPracticeDone } from '@/lib/today/practices';
import { formatTime, remindersOn, rhythmByTime } from '@/lib/today/rhythmTimes';

const NAV = [
  { label: 'Home', path: '/dashboard' },
  { label: 'Bible', path: '/bible' },
  { label: 'Chat', path: '/chat' },
  { label: 'Learn', path: '/learn' },
];
/** After Learn (then More) */
const NAV_AFTER = [{ label: 'Journal', path: '/journal' }];

/** Every other module, under More (opens on hover or click) */
const MORE = navItems.filter(i => i.available && ![...NAV, ...NAV_AFTER].some(n => n.path === i.path));

const iconButtonDark =
  'flex size-12 items-center justify-center rounded-full border border-white/20 bg-white/[0.06] text-white transition-colors hover:bg-white/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50';
const iconButtonLight =
  'flex size-12 items-center justify-center rounded-full border border-black/15 bg-black/[0.03] text-black transition-colors hover:bg-black/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/40';

export interface HeaderLook {
  /** Dark glass with white text (default), or light glass with dark text */
  tone?: 'dark' | 'light';
  /** Active page underline */
  underline: string;
  /** Backdrop blur behind the bar */
  blur?: string;
  /** Bar fill (defaults to Figma's 30% dark glass) */
  fill?: string;
  /** Fill and border for the menus that open from the header */
  menuBg: string;
  menuBorder: string;
}

const isActive = (pathname: string, path: string) => pathname === path || pathname.startsWith(path + '/');

/** Floating top navigation, shared by Home and every module (Figma: "Home dashboard / Header") */
export function HomeHeader({ look, onSearch, navClassName = 'xl:gap-[28px]' }: { look: HeaderLook; onSearch: () => void; navClassName?: string }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const moreActive = MORE.find(i => [i.path, ...(i.also ?? [])].some(p => isActive(pathname, p)));
  // More opens on hover (with a short grace period to move into the menu) or on click
  const [moreOpen, setMoreOpen] = useState(false);
  const closeTimer = useRef<number>();
  const hoverOpen = () => {
    window.clearTimeout(closeTimer.current);
    setMoreOpen(true);
  };
  const hoverClose = () => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setMoreOpen(false), 160);
  };
  useEffect(() => () => window.clearTimeout(closeTimer.current), []);
  const light = look.tone === 'light';
  const iconButton = light ? iconButtonLight : iconButtonDark;
  const textColor = light ? 'text-black' : 'text-white';
  const menuStyle = { background: look.menuBg, borderColor: look.menuBorder };
  const navText = (active: boolean) => ({ fontSize: 'var(--home-nav-size, 14px)', fontWeight: active ? 500 : 400 });
  // The active page's underline; on hover, the others show it faintly (40%)
  const underline = (active: boolean) => (
    <span
      className={`h-[2px] w-full rounded-[1px] transition-opacity duration-200 ${active ? 'opacity-90' : 'opacity-0 group-hover:opacity-40 group-focus-visible:opacity-40'}`}
      style={{ background: look.underline }}
      aria-hidden
    />
  );

  const navLink = (item: { label: string; path: string }) => {
    const active = isActive(pathname, item.path);
    return (
      <button
        key={item.path}
        type="button"
        onClick={() => navigate(item.path)}
        aria-current={active ? 'page' : undefined}
        className={`group flex h-11 flex-col items-center gap-[11.685px] px-2 leading-normal ${textColor} max-xl:h-auto max-xl:gap-1.5 max-xl:pt-3`}
        // Same size as the app's previous header: 14px on screen, whatever the page zoom
        style={navText(active)}
      >
        <span className="whitespace-nowrap px-px">{item.label}</span>
        {underline(active)}
      </button>
    );
  };

  return (
    <header
      className="relative flex items-center justify-between rounded-[37px] border py-4 pl-8 pr-4"
      style={{ background: look.fill ?? 'rgba(27,27,27,0.3)', borderColor: light ? 'rgba(15,23,42,0.1)' : 'rgba(175,203,231,0.18)', backdropFilter: look.blur, WebkitBackdropFilter: look.blur }}
    >
      <button type="button" onClick={() => navigate('/dashboard')} aria-label="wholelicity home" className="shrink-0">
        <Monogram color={light ? '#000000' : undefined} />
      </button>

      {/* Centred like Figma on large screens; in line between the logo and buttons on tablets */}
      <nav data-tour-id="nav-tabs" className={`hidden items-start gap-6 md:flex xl:absolute xl:left-[calc(50%+8px)] xl:top-[28px] xl:-translate-x-1/2 ${navClassName}`} aria-label="Main">
        {NAV.map(item => navLink(item))}
        {NAV_AFTER.map(item => navLink(item))}

        <DropdownMenu open={moreOpen} onOpenChange={setMoreOpen} modal={false}>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              data-tour-id="nav-more"
              onMouseEnter={hoverOpen}
              onMouseLeave={hoverClose}
              aria-current={moreActive ? 'page' : undefined}
              aria-label={moreActive ? `More pages (you're in ${moreActive.label})` : 'More pages'}
              className={`group flex h-11 flex-col items-center gap-[11.685px] px-2 leading-normal ${textColor} max-xl:h-auto max-xl:gap-1.5 max-xl:pt-3`}
              style={navText(!!moreActive)}
            >
              <span className="flex items-center gap-1 whitespace-nowrap px-px">
                More
                <ChevronDown className={`size-3.5 opacity-70 transition-transform ${moreOpen ? 'rotate-180' : ''}`} strokeWidth={2} />
              </span>
              {underline(!!moreActive)}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="center"
            sideOffset={6}
            onMouseEnter={hoverOpen}
            onMouseLeave={hoverClose}
            className={`${light ? '' : 'dark'} min-w-[200px] rounded-2xl border p-1.5 ${textColor}`}
            style={menuStyle}
          >
            {MORE.map(item => {
              const Icon = item.icon;
              const current = isActive(pathname, item.path);
              return (
                <DropdownMenuItem
                  key={item.path}
                  onSelect={() => navigate(item.path)}
                  className={`gap-2.5 rounded-xl px-3 py-2 text-[14px] ${
                    light ? 'text-black focus:bg-black/[0.06] focus:text-black' : 'text-white focus:bg-white/10 focus:text-white'
                  } ${current ? (light ? 'bg-black/[0.05] font-medium' : 'bg-white/[0.08] font-medium') : ''}`}
                >
                  <Icon className="size-4 opacity-75" strokeWidth={1.75} />
                  {item.label}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      </nav>

      <div className="flex shrink-0 items-center gap-3">
        <button type="button" data-tour-id="nav-search" className={iconButton} aria-label="Search Scripture, insights, and more" onClick={onSearch}>
          <Search className="size-5" strokeWidth={1.75} />
        </button>
        <Popover>
          <PopoverTrigger asChild>
            <button type="button" className={iconButton} aria-label="Notifications">
              <Bell className="size-5" strokeWidth={1.75} />
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className={`w-64 rounded-2xl border p-4 text-sm ${textColor}`} style={menuStyle}>
            <BellContents />
          </PopoverContent>
        </Popover>
        <button type="button" data-tour-id="nav-profile" className={iconButton} aria-label="Your profile and settings" onClick={() => navigate('/settings')}>
          <User className="size-5" strokeWidth={1.75} />
        </button>
        {/* For testing only (never in the published app): wipe this device and start over, after asking */}
        {import.meta.env.DEV && (
          <button
            type="button"
            className={iconButton}
            aria-label="Restart the experience from the beginning (testing)"
            title="Restart from the beginning (testing)"
            onClick={() => {
              if (window.confirm('Testing: erase everything on this device and start from the beginning?')) eraseEverything();
            }}
          >
            <RotateCcw className="size-5" strokeWidth={1.75} />
          </button>
        )}

      </div>
    </header>
  );
}

/** The bell: their rhythm's times today, once they've set them on the clock */
function BellContents() {
  const navigate = useNavigate();
  const today = rhythmByTime().filter(x => x.at !== null);
  if (!today.length) return <>You’re all caught up. Nothing new right now.</>;
  return (
    <div>
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.1em] opacity-60">Your day</p>
      <ul className="flex flex-col gap-1.5">
        {today.map(({ id, at }) => {
          const p = getPractice(id);
          const done = p ? isPracticeDone(p) : false;
          return (
            <li key={id} className={`flex items-center justify-between gap-3 ${done ? 'opacity-50 line-through' : ''}`}>
              <span>{p?.name}</span>
              <span className="tabular-nums opacity-70">{formatTime(at!)}</span>
            </li>
          );
        })}
      </ul>
      <button type="button" onClick={() => navigate('/practices/times', { state: { adjust: true } })} className="mt-3 text-[13px] underline-offset-4 opacity-75 hover:underline hover:opacity-100">
        {remindersOn() ? 'Reminders on · change times' : 'Change times or turn on reminders'}
      </button>
    </div>
  );
}
