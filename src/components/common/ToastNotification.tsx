import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useToast } from '../../hooks/useToast';
import type { ToastType } from '../../contexts/ToastContext';

const styleMap: Record<ToastType, { border: string; iconColor: string }> = {
  success: {
    border: 'border-emerald-200 bg-white text-stone-900',
    iconColor: 'text-emerald-700',
  },
  error: {
    border: 'border-red-200 bg-white text-stone-900',
    iconColor: 'text-red-700',
  },
  info: {
    border: 'border-stone-200 bg-white text-stone-900',
    iconColor: 'text-blue-700',
  },
};

function ToastIcon({ type }: { type: ToastType }) {
  const color = styleMap[type].iconColor;
  if (type === 'success') {
    return <CheckCircle2 className={`w-4 h-4 shrink-0 ${color}`} aria-hidden="true" />;
  }
  if (type === 'error') {
    return <AlertCircle className={`w-4 h-4 shrink-0 ${color}`} aria-hidden="true" />;
  }
  return <Info className={`w-4 h-4 shrink-0 ${color}`} aria-hidden="true" />;
}

export function ToastNotification() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-full max-w-sm pointer-events-none px-4 sm:px-0"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role={toast.type === 'error' ? 'alert' : 'status'}
          className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-md ${styleMap[toast.type].border}`}
        >
          <div className="mt-0.5">
            <ToastIcon type={toast.type} />
          </div>
          <p className="flex-1 text-sm leading-snug">{toast.message}</p>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="p-1 rounded-md text-stone-400 hover:text-stone-700 hover:bg-stone-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
