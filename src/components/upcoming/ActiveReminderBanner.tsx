import { BellRing, Check, Clock, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useReminderAlerts } from '../../contexts/ReminderAlertContext';

export function ActiveReminderBanner() {
  const { activeAlerts, dismissAlert, snoozeAlert, completeAlertTask } = useReminderAlerts();

  if (activeAlerts.length === 0) return null;

  return (
    <div
      aria-live="assertive"
      aria-label="Due reminders"
      className="fixed top-20 right-4 z-50 flex flex-col gap-2 w-[calc(100%-2rem)] max-w-sm pointer-events-none"
    >
      {activeAlerts.map((item) => (
        <div
          key={item.alertKey}
          role="alert"
          className="pointer-events-auto rounded-xl border border-blue-200 bg-white p-4 shadow-lg space-y-3"
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-start gap-2.5 min-w-0">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                <BellRing className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-stone-900 break-words">{item.text}</p>
                <p className="text-xs text-stone-600 mt-0.5 flex flex-wrap items-center gap-x-1.5">
                  {item.listId && !item.isTest ? (
                    <Link
                      to={`/lists/${item.listId}`}
                      onClick={() => dismissAlert(item.alertKey)}
                      className="font-medium text-blue-700 hover:underline underline-offset-2"
                    >
                      {item.listName}
                    </Link>
                  ) : (
                    <span>{item.listName}</span>
                  )}
                  <span aria-hidden="true" className="text-stone-300">
                    ·
                  </span>
                  <span className="font-mono-tabular">{item.dueLabel}</span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => dismissAlert(item.alertKey)}
              aria-label="Dismiss reminder"
              className="p-1 rounded-md text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            {!item.isTest && (
              <>
                <button
                  type="button"
                  onClick={() => void completeAlertTask(item)}
                  className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-emerald-700 text-white text-xs font-medium hover:bg-emerald-800 cursor-pointer transition-colors"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Mark done</span>
                </button>
                <button
                  type="button"
                  onClick={() => snoozeAlert(item.alertKey, 10)}
                  className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-stone-200 bg-white text-stone-700 text-xs font-medium hover:bg-stone-50 cursor-pointer transition-colors"
                >
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Snooze 10m</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => dismissAlert(item.alertKey)}
              className="inline-flex items-center h-8 px-2.5 rounded-lg text-xs font-medium text-stone-600 hover:text-stone-900 hover:bg-stone-100 cursor-pointer transition-colors"
            >
              Dismiss
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
