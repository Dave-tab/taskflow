import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Bell,
  BellOff,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  Download,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { TaskRowSkeletonList } from '../components/common/SkeletonLoader';
import { AppLayout } from '../components/layout/AppLayout';
import { TaskItem } from '../components/tasks/TaskItem';
import { AddReminderModal } from '../components/upcoming/AddReminderModal';
import { useReminderAlerts } from '../contexts/ReminderAlertContext';
import { useAuth } from '../hooks/useAuth';
import { useLists } from '../hooks/useLists';
import { usePageSeo } from '../hooks/usePageSeo';
import { useToast } from '../hooks/useToast';
import { useUpcomingTasks } from '../hooks/useUpcomingTasks';
import { createList } from '../services/listService';
import { createTask, type ScheduledTaskEntry } from '../services/taskService';
import type { TaskDraftMeta } from '../types/task';
import { downloadScheduleIcs } from '../utils/calendar';
import { getFriendlyDatabaseError } from '../utils/errorMessages';

export function UpcomingPage() {
  usePageSeo({
    title: 'Upcoming Schedule — TaskFlow',
    description: 'Review overdue, today, and upcoming reminders across your TaskFlow lists.',
    noIndex: true,
  });

  const { user, displayName } = useAuth();
  const { showToast } = useToast();
  const { prefs, openSettings, syncScheduledEntries } = useReminderAlerts();
  const { lists, loading: listsLoading, error: listsError } = useLists();
  const {
    overdue,
    today,
    upcoming,
    completed,
    totalOpenScheduled,
    loading,
    refreshing,
    error,
    refresh,
    toggleTask,
    updateTaskDetails,
    deleteTask,
  } = useUpcomingTasks({
    lists,
    listsLoading,
    listsError,
  });

  const [showCompleted, setShowCompleted] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);

  const alertsActive = prefs.soundEnabled || prefs.notificationsEnabled;

  useEffect(() => {
    if (!loading) {
      syncScheduledEntries([...overdue, ...today, ...upcoming]);
    }
  }, [loading, overdue, today, upcoming, syncScheduledEntries]);

  const handleToggle = async (entry: ScheduledTaskEntry) => {
    try {
      await toggleTask(entry.listId, entry.task.id, !entry.task.completed);
    } catch (err) {
      showToast(getFriendlyDatabaseError(err, 'Unable to update task status.'), 'error');
    }
  };

  const handleUpdateDetails = async (
    entry: ScheduledTaskEntry,
    nextText: string,
    meta: TaskDraftMeta
  ) => {
    try {
      await updateTaskDetails(entry.listId, entry.task.id, nextText, meta);
      if (meta.dueDate === null) {
        showToast('Removed due date from task.', 'info');
      } else {
        showToast('Reminder updated.', 'success');
      }
    } catch (err) {
      showToast(getFriendlyDatabaseError(err, 'Unable to update reminder.'), 'error');
      throw err;
    }
  };

  const handleUpdateText = async (entry: ScheduledTaskEntry, nextText: string) => {
    await handleUpdateDetails(entry, nextText, {});
  };

  const handleDelete = async (entry: ScheduledTaskEntry) => {
    try {
      await deleteTask(entry.listId, entry.task.id);
      showToast('Task deleted.', 'info');
    } catch (err) {
      showToast(getFriendlyDatabaseError(err, 'Unable to delete task.'), 'error');
    }
  };

  const handleAddReminder = async (
    targetListId: string | null,
    text: string,
    meta: TaskDraftMeta
  ) => {
    if (!user?.uid) {
      throw new Error('You must be signed in to add a reminder.');
    }
    const listId = targetListId || (await createList(user.uid, 'Upcoming Events'));
    await createTask(user.uid, listId, text, meta);
    // If we created a brand-new list, the live lists snapshot will trigger loadScheduled automatically
    if (targetListId) {
      await refresh();
    }
    showToast('Reminder added to your schedule.', 'success');
  };

  const handleExportAll = () => {
    const openEntries = [...overdue, ...today, ...upcoming];
    if (openEntries.length === 0) return;
    const exported = downloadScheduleIcs(openEntries, {
      calendarName: `${displayName}'s TaskFlow Schedule`,
      reminderMinutes: prefs.reminderMinutes,
    });
    if (exported) {
      showToast(
        `Exported ${openEntries.length} ${openEntries.length === 1 ? 'reminder' : 'reminders'} to your personal .ics schedule.`,
        'success'
      );
    }
  };

  const sections = [
    { key: 'overdue' as const, title: 'Overdue', items: overdue, accent: 'text-red-700' },
    { key: 'today' as const, title: 'Today', items: today, accent: 'text-blue-700' },
    { key: 'upcoming' as const, title: 'Upcoming', items: upcoming, accent: 'text-stone-900' },
  ].filter((section) => section.items.length > 0);

  return (
    <AppLayout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 pb-6">
          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-stone-900">
              Upcoming Schedule
            </h1>
            <p className="text-sm text-stone-600 flex flex-wrap items-center gap-x-2">
              <span className="font-mono-tabular">{overdue.length} overdue</span>
              <span aria-hidden="true" className="text-stone-300">
                ·
              </span>
              <span className="font-mono-tabular">{today.length} today</span>
              <span aria-hidden="true" className="text-stone-300">
                ·
              </span>
              <span className="font-mono-tabular">{upcoming.length} upcoming</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={openSettings}
              leftIcon={
                alertsActive ? (
                  <Bell className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                ) : (
                  <BellOff className="w-3.5 h-3.5 text-stone-500" aria-hidden="true" />
                )
              }
            >
              {alertsActive ? 'Alerts on' : 'Alerts'}
            </Button>
            {totalOpenScheduled > 0 && (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleExportAll}
                leftIcon={<Download className="w-3.5 h-3.5" aria-hidden="true" />}
              >
                Export schedule (.ics)
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void refresh()}
              disabled={loading || refreshing}
              leftIcon={
                <RefreshCw
                  className={`w-3.5 h-3.5 ${loading || refreshing ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
              }
            >
              Refresh
            </Button>
            <Button
              size="sm"
              onClick={() => setAddModalOpen(true)}
              leftIcon={<Plus className="w-3.5 h-3.5" aria-hidden="true" />}
            >
              Add reminder
            </Button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-700" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <TaskRowSkeletonList />
        ) : totalOpenScheduled === 0 && completed.length === 0 ? (
          <EmptyState
            icon={<CalendarClock className="w-5 h-5" aria-hidden="true" />}
            title="No scheduled tasks yet"
            description="Add a reminder right here or set a due date inside any list to track deadlines, bookings, and appointments."
            action={
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <Button
                  onClick={() => setAddModalOpen(true)}
                  leftIcon={<Plus className="w-4 h-4" aria-hidden="true" />}
                >
                  Add Reminder
                </Button>
                <Link to="/dashboard">
                  <Button variant="secondary">Browse Lists</Button>
                </Link>
              </div>
            }
          />
        ) : (
          <div className="space-y-8">
            {totalOpenScheduled === 0 && (
              <div className="rounded-xl border border-stone-200 bg-white px-5 py-6 text-center text-sm text-stone-600">
                You have no open scheduled tasks right now. Everything with a due date is checked off.
              </div>
            )}

            {sections.map((section) => (
              <section key={section.key} aria-label={section.title} className="space-y-3">
                <div className="flex items-center gap-2 text-sm">
                  <h2 className={`font-semibold ${section.accent}`}>{section.title}</h2>
                  <span className="font-mono-tabular text-xs text-stone-500">
                    {section.items.length}
                  </span>
                </div>
                <ul className="rounded-xl border border-stone-200 bg-white divide-y divide-stone-100 overflow-hidden">
                  {section.items.map((entry) => (
                    <TaskItem
                      key={`${entry.listId}-${entry.task.id}`}
                      task={entry.task}
                      listName={entry.listName}
                      listLink={{ id: entry.listId, name: entry.listName }}
                      onToggle={() => handleToggle(entry)}
                      onUpdateText={(_id, nextText) => handleUpdateText(entry, nextText)}
                      onUpdateDetails={(_id, nextText, meta) =>
                        handleUpdateDetails(entry, nextText, meta)
                      }
                      onDelete={() => handleDelete(entry)}
                    />
                  ))}
                </ul>
              </section>
            ))}

            {completed.length > 0 && (
              <section aria-label="Completed scheduled tasks" className="space-y-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCompleted((prev) => !prev)}
                  aria-expanded={showCompleted}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
                >
                  {showCompleted ? (
                    <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span className="font-mono-tabular">
                    Completed scheduled ({completed.length})
                  </span>
                </button>

                {showCompleted && (
                  <ul className="rounded-xl border border-stone-200 bg-white divide-y divide-stone-100 overflow-hidden">
                    {completed.map((entry) => (
                      <TaskItem
                        key={`${entry.listId}-${entry.task.id}`}
                        task={entry.task}
                        listName={entry.listName}
                        listLink={{ id: entry.listId, name: entry.listName }}
                        onToggle={() => handleToggle(entry)}
                        onUpdateText={(_id, nextText) => handleUpdateText(entry, nextText)}
                        onUpdateDetails={(_id, nextText, meta) =>
                          handleUpdateDetails(entry, nextText, meta)
                        }
                        onDelete={() => handleDelete(entry)}
                      />
                    ))}
                  </ul>
                )}
              </section>
            )}
          </div>
        )}
      </div>

      <AddReminderModal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        lists={lists}
        onSave={handleAddReminder}
      />
    </AppLayout>
  );
}
