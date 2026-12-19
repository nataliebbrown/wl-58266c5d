import { Link, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { isFirstTimeUser } from '@/lib/onboardingState';

// Shown inside the app's shell (header, theme, footer) for any address the app doesn't have.

const serif = { fontFamily: '"Playfair Display", Georgia, serif' };

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.warn('No page at', location.pathname);
  }, [location.pathname]);

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 overflow-auto">
        <div className="max-w-xl mx-auto px-6 py-16 sm:py-24 text-center">
          <p className="text-[11px] uppercase tracking-[0.3em] text-foreground/45 mb-3">Page not found</p>
          <h2 className="text-3xl leading-tight text-foreground mb-4" style={serif}>
            This page isn't here.
          </h2>
          <p className="text-[15px] text-foreground/70 leading-relaxed mb-8">
            The link may be old, or the address may have a small typo. You haven't lost your way, though. Everything you've
            saved is still here, and God is near wherever you are.
          </p>
          <Link
            to={isFirstTimeUser() ? '/' : '/dashboard'}
            className="inline-flex items-center justify-center rounded-full border border-foreground/20 bg-foreground/5 px-6 py-2.5 text-sm text-foreground/85 hover:bg-foreground/10 transition-colors"
          >
            Go Home
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
