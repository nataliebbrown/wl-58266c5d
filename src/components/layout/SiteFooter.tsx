import { Link } from 'react-router-dom';

/**
 * The short footer at the bottom of every page: copyright, About, Terms and Privacy.
 * On Home, the colour the landscape fades to at the bottom (it changes with the time of day);
 * elsewhere white in light mode and black in dark.
 */
export function SiteFooter({ tone, bg }: { tone: 'home' | 'light' | 'dark'; /** Home: the colour the scene fades to at the bottom */ bg?: string }) {
  const look =
    tone === 'home'
      ? { bg: bg ?? '#000000', text: 'text-white/55', link: 'hover:text-white' }
      : tone === 'dark'
        ? { bg: '#0A0A0A', text: 'text-white/50', link: 'hover:text-white' }
        : { bg: '#FFFFFF', text: 'text-black/55', link: 'hover:text-black' };

  return (
    <footer
      // Home's colour follows the landscape's slow crossfade; elsewhere it switches with the theme at once
      className={`flex h-[38px] shrink-0 items-center justify-center gap-4 px-4 font-sans text-[12px] ${tone === 'home' ? 'transition-colors duration-[2500ms]' : ''} ${look.text}`}
      style={{ background: look.bg }}
    >
      <span>© {new Date().getFullYear()} wholelicity</span>
      <span aria-hidden>·</span>
      <Link to="/about" className={`transition-colors ${look.link}`}>
        About
      </Link>
      <span aria-hidden>·</span>
      <Link to="/terms" className={`transition-colors ${look.link}`}>
        Terms
      </Link>
      <span aria-hidden>·</span>
      <Link to="/privacy" className={`transition-colors ${look.link}`}>
        Privacy
      </Link>
    </footer>
  );
}
