import { Link } from 'react-router-dom';

/**
 * The short footer at the bottom of every page: copyright, Terms and Privacy.
 * Black on Home; elsewhere the colour the page's glow fades out to
 * (white in light mode, the soft black #0A0A0A in dark).
 */
export function SiteFooter({ tone }: { tone: 'home' | 'light' | 'dark' }) {
  const look =
    tone === 'home'
      ? { bg: '#000000', text: 'text-white/55', link: 'hover:text-white', border: 'border-white/10' }
      : tone === 'dark'
        ? { bg: '#0A0A0A', text: 'text-white/50', link: 'hover:text-white', border: 'border-white/[0.06]' }
        : { bg: '#FFFFFF', text: 'text-black/55', link: 'hover:text-black', border: 'border-black/[0.06]' };

  return (
    <footer className={`flex shrink-0 items-center justify-center gap-4 border-t px-4 py-2.5 font-sans text-[12px] ${look.text} ${look.border}`} style={{ background: look.bg }}>
      <span>© {new Date().getFullYear()} Wholelicity</span>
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
