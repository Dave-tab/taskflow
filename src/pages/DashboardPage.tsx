import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  Download,
  FolderPlus,
  ListTodo,
  Pin,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { Button } from '../components/common/Button';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import { EmptyState } from '../components/common/EmptyState';
import { ListCardSkeletonGrid } from '../components/common/SkeletonLoader';
import { AppLayout } from '../components/layout/AppLayout';
import { CreateListModal } from '../components/lists/CreateListModal';
import { ListCard } from '../components/lists/ListCard';
import { RenameListModal } from '../components/lists/RenameListModal';
import { useReminderAlerts } from '../contexts/ReminderAlertContext';
import { useAuth } from '../hooks/useAuth';
import { useLists } from '../hooks/useLists';
import { usePageSeo } from '../hooks/usePageSeo';
import { useToast } from '../hooks/useToast';
import { useUpcomingTasks } from '../hooks/useUpcomingTasks';
import type { ListRecurrence, TaskList } from '../types/list';
import { downloadScheduleIcs } from '../utils/calendar';
import { getFriendlyDatabaseError } from '../utils/errorMessages';

export function DashboardPage() {
  usePageSeo({
    title: 'Your Lists — TaskFlow',
    description: 'Manage your private personal task lists, pinned favorites, and reusable checklists.',
    noIndex: true,
  });
  const { displayName } = useAuth();
  const { showToast } = useToast();
  const { prefs, syncScheduledEntries } = useReminderAlerts();
  const {
    lists,
    countsByListId,
    loading,
    countsLoading,
    error,
    createList,
    renameList,
    togglePin,
    duplicateList,
    resetList,
    deleteList,
  } = useLists();

  const upcoming = useUpcomingTasks({
    lists,
    listsLoading: loading,
    listsError: error,
  });

  useEffect(() => {
    if (!loading && !upcoming.loading) {
      syncScheduledEntries([...upcoming.overdue, ...upcoming.today, ...upcoming.upcoming]);
    }
  }, [loading, upcoming.loading, upcoming.overdue, upcoming.today, upcoming.upcoming, syncScheduledEntries]);

  const handleExportSchedule = () => {
    const openEntries = [...upcoming.overdue, ...upcoming.today, ...upcoming.upcoming];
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

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [listToRename, setListToRename] = useState<TaskList | null>(null);
  const [listToReset, setListToReset] = useState<TaskList | null>(null);
  const [resetting, setResetting] = useState(false);
  const [listToDelete, setListToDelete] = useState<TaskList | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcut: `/` focuses list filter when not typing in a field
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        target?.isContentEditable
      ) {
        return;
      }
      if (searchInputRef.current) {
        event.preventDefault();
        searchInputRef.current.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const totals = useMemo(() => {
    return lists.reduce(
      (acc, list) => {
        const counts = countsByListId[list.id];
        if (!counts) return acc;
        acc.open += counts.open;
        acc.completed += counts.completed;
        acc.total += counts.total;
        return acc;
      },
      { open: 0, completed: 0, total: 0 }
    );
  }, [lists, countsByListId]);

  const filteredLists = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return lists;
    return lists.filter((list) => list.name.toLowerCase().includes(q));
  }, [lists, searchQuery]);

  const pinnedLists = useMemo(
    () => filteredLists.filter((list) => Boolean(list.pinned)),
    [filteredLists]
  );

  const regularLists = useMemo(
    () => filteredLists.filter((list) => !list.pinned),
    [filteredLists]
  );

  const handleCreate = async (
    name: string,
    starterTasks: string[],
    options?: { recurrence?: ListRecurrence }
  ): Promise<string> => {
    const listId = await createList(name, starterTasks, options);
    const suffix =
      starterTasks.length > 0 ? ` with ${starterTasks.length} starter items` : '';
    showToast(`Created "${name.trim()}"${suffix}.`, 'success');
    return listId;
  };

  const handleRename = async (
    listId: string,
    newName: string,
    recurrence?: ListRecurrence
  ): Promise<void> => {
    await renameList(listId, newName, recurrence);
    showToast(`Saved changes to "${newName.trim()}".`, 'success');
  };

  const handleTogglePin = async (list: TaskList) => {
    try {
      const nextPinned = !list.pinned;
      await togglePin(list.id, nextPinned);
      showToast(
        nextPinned ? `Pinned "${list.name}".` : `Unpinned "${list.name}".`,
        'info'
      );
    } catch (err) {
      showToast(getFriendlyDatabaseError(err, 'Unable to update pin status.'), 'error');
    }
  };

  const handleDuplicate = async (list: TaskList) => {
    try {
      await duplicateList(list);
      showToast(`Duplicated "${list.name}" as a fresh unchecked list.`, 'success');
    } catch (err) {
      showToast(getFriendlyDatabaseError(err, 'Unable to duplicate list.'), 'error');
    }
  };

  const handleConfirmReset = async () => {
    if (!listToReset || resetting) return;
    const target = listToReset;
    setResetting(true);
    try {
      const count = await resetList(target.id);
      setListToReset(null);
      showToast(
        count > 0
          ? `Reset "${target.name}" — ${count} ${count === 1 ? 'item' : 'items'} open again.`
          : `"${target.name}" is already reset.`,
        'success'
      );
    } catch (err) {
      showToast(getFriendlyDatabaseError(err, 'Unable to reset checklist.'), 'error');
    } finally {
      setResetting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!listToDelete || deleting) return;
    const target = listToDelete;
    setDeleting(true);
    try {
      await deleteList(target.id);
      setListToDelete(null);
      showToast(`Deleted "${target.name}".`, 'success');
    } catch (err) {
      showToast(getFriendlyDatabaseError(err, 'Unable to delete list. Please try again.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 pb-6">
          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-stone-900">
              Welcome back, {displayName}
            </h1>
            <p className="text-sm text-stone-600 flex flex-wrap items-center gap-x-2">
              <span className="font-mono-tabular">
                {lists.length} {lists.length === 1 ? 'list' : 'lists'}
              </span>
              <span aria-hidden="true" className="text-stone-300">
                ·
              </span>
              <span className="font-mono-tabular">
                {totals.open} open {totals.open === 1 ? 'task' : 'tasks'}
              </span>
              {totals.completed > 0 && (
                <>
                  <span aria-hidden="true" className="text-stone-300">
                    ·
                  </span>
                  <span className="font-mono-tabular">{totals.completed} completed</span>
                </>
              )}
            </p>
          </div>

          <Button
            onClick={() => setCreateModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" aria-hidden="true" />}
          >
            New List
          </Button>
        </div>

        {/* Upcoming schedule summary bar when due dates exist */}
        {!loading && !upcoming.loading && upcoming.totalOpenScheduled > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3 hover:border-blue-300 transition-colors">
            <Link
              to="/upcoming"
              className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-sm"
            >
              <CalendarClock className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
              <span className="font-medium text-stone-900">Schedule</span>
              {upcoming.overdue.length > 0 && (
                <>
                  <span aria-hidden="true" className="text-stone-300">
                    ·
                  </span>
                  <span className="font-mono-tabular text-red-700 font-medium">
                    {upcoming.overdue.length} overdue
                  </span>
                </>
              )}
              {upcoming.today.length > 0 && (
                <>
                  <span aria-hidden="true" className="text-stone-300">
                    ·
                  </span>
                  <span className="font-mono-tabular text-blue-700 font-medium">
                    {upcoming.today.length} today
                  </span>
                </>
              )}
              {upcoming.upcoming.length > 0 && (
                <>
                  <span aria-hidden="true" className="text-stone-300">
                    ·
                  </span>
                  <span className="font-mono-tabular text-stone-600">
                    {upcoming.upcoming.length} upcoming
                  </span>
                </>
              )}
            </Link>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleExportSchedule}
                className="inline-flex items-center gap-1 text-xs font-medium text-stone-600 hover:text-stone-900 transition-colors whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-xs"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Export (.ics)</span>
              </button>
              <Link
                to="/upcoming"
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-xs"
              >
                <span>View schedule</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}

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
          <ListCardSkeletonGrid />
        ) : lists.length === 0 ? (
          <EmptyState
            icon={<FolderPlus className="w-5 h-5" aria-hidden="true" />}
            title="No lists yet"
            description="Create a blank list or launch a reusable template for daily priorities, weekly reviews, travel packing, or upcoming events."
            action={
              <Button
                onClick={() => setCreateModalOpen(true)}
                leftIcon={<Plus className="w-4 h-4" aria-hidden="true" />}
              >
                Create New List
              </Button>
            }
          />
        ) : (
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-medium text-stone-500">
                <ListTodo className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Your lists</span>
              </div>

              {lists.length >= 2 && (
                <div className="relative w-full sm:w-64">
                  <label htmlFor="dashboard-list-search" className="sr-only">
                    Search lists (press / to focus)
                  </label>
                  <Search
                    className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    ref={searchInputRef}
                    id="dashboard-list-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        if (searchQuery) {
                          setSearchQuery('');
                        } else {
                          searchInputRef.current?.blur();
                        }
                      }
                    }}
                    placeholder="Filter lists... ( / )"
                    className="w-full h-9 rounded-lg border border-stone-200 bg-white pl-8 pr-8 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100 transition-colors"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded text-stone-400 hover:text-stone-700 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {filteredLists.length === 0 ? (
              <EmptyState
                icon={<Search className="w-5 h-5" aria-hidden="true" />}
                title="No matching lists"
                description={`No lists matched "${searchQuery.trim()}". Try a different term or clear the filter.`}
                action={
                  <Button variant="secondary" size="sm" onClick={() => setSearchQuery('')}>
                    Clear filter
                  </Button>
                }
              />
            ) : (
              <div className="space-y-8">
                {pinnedLists.length > 0 && (
                  <section aria-label="Pinned lists" className="space-y-3">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-blue-700">
                      <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Pinned</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {pinnedLists.map((list) => (
                        <ListCard
                          key={list.id}
                          list={list}
                          counts={countsByListId[list.id]}
                          countsLoading={countsLoading}
                          onTogglePin={handleTogglePin}
                          onDuplicate={handleDuplicate}
                          onReset={setListToReset}
                          onRename={setListToRename}
                          onDelete={setListToDelete}
                        />
                      ))}
                    </div>
                  </section>
                )}

                {regularLists.length > 0 && (
                  <section aria-label="All lists" className="space-y-3">
                    {pinnedLists.length > 0 && (
                      <h2 className="text-xs font-medium text-stone-500">Other lists</h2>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {regularLists.map((list) => (
                        <ListCard
                          key={list.id}
                          list={list}
                          counts={countsByListId[list.id]}
                          countsLoading={countsLoading}
                          onTogglePin={handleTogglePin}
                          onDuplicate={handleDuplicate}
                          onReset={setListToReset}
                          onRename={setListToRename}
                          onDelete={setListToDelete}
                        />
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <CreateListModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onCreate={handleCreate}
      />

      <RenameListModal
        list={listToRename}
        onClose={() => setListToRename(null)}
        onRename={handleRename}
      />

      <ConfirmationDialog
        isOpen={Boolean(listToReset)}
        onClose={() => {
          if (!resetting) setListToReset(null);
        }}
        onConfirm={handleConfirmReset}
        loading={resetting}
        title="Reset checklist?"
        message={
          listToReset
            ? `This will uncheck all completed items in "${listToReset.name}" so you can reuse it from the start.`
            : ''
        }
        confirmLabel="Reset Checklist"
      />

      <ConfirmationDialog
        isOpen={Boolean(listToDelete)}
        onClose={() => {
          if (!deleting) setListToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Delete list?"
        message={
          listToDelete
            ? `Deleting "${listToDelete.name}" will permanently remove this list and all tasks inside it. This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete List"
      />
    </AppLayout>
  );
}
