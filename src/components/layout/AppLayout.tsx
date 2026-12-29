import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CalendarClock, CheckSquare, LayoutGrid } from 'lucide-react';
import { PWAInstallButton } from '../common/PWAInstallButton';
import { UserMenu } from './UserMenu';

export function AppLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const isListsActive =
    location.pathname === '/dashboard' || location.pathname.startsWith('/lists/');
  const isUpcomingActive = location.pathname === '/upcoming';

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 text-stone-900">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-stone-200">
        {/* Primary Top Bar */}
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3 sm:gap-6">
          <div className="flex items-center gap-5 min-w-0">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 text-base sm:text-lg font-display font-bold tracking-tight text-stone-900 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-md"
            >
              <CheckSquare className="w-5 h-5 text-blue-700 shrink-0" aria-hidden="true" />
              <span>TaskFlow</span>
            </Link>

            {/* Desktop inline nav */}
            <nav aria-label="Workspace" className="hidden sm:flex items-center gap-1">
              <Link
                to="/dashboard"
                aria-current={isListsActive ? 'page' : undefined}
                className={[
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0',
                  'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700',
                  isListsActive
                    ? 'bg-stone-100 text-stone-900'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50',
                ].join(' ')}
              >
                <LayoutGrid className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Lists</span>
              </Link>
              <Link
                to="/upcoming"
                aria-current={isUpcomingActive ? 'page' : undefined}
                className={[
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0',
                  'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700',
                  isUpcomingActive
                    ? 'bg-stone-100 text-stone-900'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50',
                ].join(' ')}
              >
                <CalendarClock className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Upcoming</span>
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton compact />
            <UserMenu />
          </div>
        </div>

        {/* Mobile Secondary Tab Row (keeps primary row roomy down to 320px) */}
        <nav
          aria-label="Workspace mobile navigation"
          className="grid sm:hidden grid-cols-2 border-t border-stone-100 bg-white"
        >
          <Link
            to="/dashboard"
            aria-current={isListsActive ? 'page' : undefined}
            className={[
              'inline-flex items-center justify-center gap-1.5 h-10 text-xs font-medium border-b-2 transition-colors whitespace-nowrap',
              'focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-700',
              isListsActive
                ? 'border-blue-700 text-blue-800 bg-blue-50/40'
                : 'border-transparent text-stone-600 hover:text-stone-900',
            ].join(' ')}
          >
            <LayoutGrid className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Lists</span>
          </Link>
          <Link
            to="/upcoming"
            aria-current={isUpcomingActive ? 'page' : undefined}
            className={[
              'inline-flex items-center justify-center gap-1.5 h-10 text-xs font-medium border-b-2 transition-colors whitespace-nowrap',
              'focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-700',
              isUpcomingActive
                ? 'border-blue-700 text-blue-800 bg-blue-50/40'
                : 'border-transparent text-stone-600 hover:text-stone-900',
            ].join(' ')}
          >
            <CalendarClock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Upcoming</span>
          </Link>
        </nav>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}
