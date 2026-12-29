import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckSquare, Menu, X } from 'lucide-react';
import { Button } from '../common/Button';
import { PWAInstallButton } from '../common/PWAInstallButton';

const NAV_LINKS = [
  { href: '#features', label: 'Features' },
  { href: '#workflows', label: 'Workflows' },
  { href: '#templates', label: 'Templates' },
  { href: '#privacy', label: 'Privacy' },
];

export function PublicHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileMenuOpen(false);
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [mobileMenuOpen]);

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-stone-200/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-3 md:gap-8">
        <Link
          to="/"
          onClick={() => setMobileMenuOpen(false)}
          className="inline-flex items-center gap-2 text-base md:text-lg font-display font-bold tracking-tight text-stone-900 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-md"
        >
          <CheckSquare className="w-5 h-5 text-blue-700 shrink-0" aria-hidden="true" />
          <span>TaskFlow</span>
        </Link>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-600"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="hover:text-stone-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {item.label}
            </a>
          ))}
          <Link
            to="/login"
            className="hover:text-stone-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Sign in
          </Link>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex">
            <PWAInstallButton compact />
          </div>
          <Link to="/register" className="shrink-0">
            <Button size="sm">Get Started</Button>
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="public-mobile-nav"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden h-9 w-9 inline-flex items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 cursor-pointer shrink-0"
          >
            {mobileMenuOpen ? (
              <X className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Menu className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Mobile Menu */}
      {mobileMenuOpen && (
        <nav
          id="public-mobile-nav"
          aria-label="Mobile navigation"
          className="md:hidden border-t border-stone-200/80 bg-white px-4 py-3 space-y-1 shadow-sm"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center h-10 px-2 rounded-lg text-sm font-medium text-stone-700 hover:bg-stone-50 hover:text-stone-900 transition-colors"
            >
              {item.label}
            </a>
          ))}
          <Link
            to="/login"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center h-10 px-2 rounded-lg text-sm font-medium text-stone-700 hover:bg-stone-50 hover:text-stone-900 transition-colors"
          >
            Sign in
          </Link>
          <div className="pt-2 border-t border-stone-100 sm:hidden empty:hidden">
            <PWAInstallButton className="w-full justify-center" />
          </div>
        </nav>
      )}
    </header>
  );
}
