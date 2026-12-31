import { useEffect, useRef, useState } from 'react';
import { Bell, ChevronDown, LogOut, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useReminderAlerts } from '../../contexts/ReminderAlertContext';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';

export function UserMenu() {
  const { user, displayName, logout } = useAuth();
  const { showToast } = useToast();
  const { openSettings } = useReminderAlerts();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      setOpen(false);
      showToast('You have been logged out.', 'info');
      navigate('/login', { replace: true });
    } catch {
      showToast('Unable to log out right now. Please try again.', 'error');
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Account menu"
        className="inline-flex items-center justify-center sm:justify-start gap-2 rounded-lg border border-stone-200 bg-white h-11 w-11 sm:h-auto sm:w-auto sm:px-3 sm:py-1.5 text-sm font-medium text-stone-800 hover:bg-stone-50 hover:border-stone-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 transition-colors cursor-pointer sm:max-w-[200px] shrink-0"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-md sm:bg-stone-100 text-stone-700 shrink-0">
          <User className="w-4 h-4 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
        </span>
        <span className="hidden sm:inline truncate">{displayName}</span>
        <ChevronDown className="hidden sm:block w-4 h-4 text-stone-500 shrink-0" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Account options"
          className="absolute right-0 mt-2 w-60 max-w-[calc(100vw-2rem)] rounded-xl border border-stone-200 bg-white shadow-lg py-1.5 z-40"
        >
          <div className="px-3.5 py-2.5 border-b border-stone-100">
            <p className="text-sm font-semibold text-stone-900 truncate">{displayName}</p>
            {user?.email && (
              <p className="text-xs text-stone-500 truncate mt-0.5">{user.email}</p>
            )}
          </div>
          <div className="p-1.5 space-y-0.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                openSettings();
              }}
              className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-stone-700 hover:bg-stone-100 hover:text-stone-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4 text-stone-500 shrink-0" aria-hidden="true" />
              <span>Reminder alerts</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={handleLogout}
              disabled={loggingOut}
              className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-stone-700 hover:bg-stone-100 hover:text-stone-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-stone-500 shrink-0" aria-hidden="true" />
              <span>{loggingOut ? 'Logging out...' : 'Log out'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
