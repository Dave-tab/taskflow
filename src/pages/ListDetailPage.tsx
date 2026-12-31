import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Copy,
  Download,
  Pencil,
  Pin,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { Button } from '../components/common/Button';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import { EmptyState } from '../components/common/EmptyState';
import { TaskRowSkeletonList } from '../components/common/SkeletonLoader';
import { AppLayout } from '../components/layout/AppLayout';
import { RenameListModal } from '../components/lists/RenameListModal';
import { AddTaskForm } from '../components/tasks/AddTaskForm';
import { TaskItem } from '../components/tasks/TaskItem';
import { useReminderAlerts } from '../contexts/ReminderAlertContext';
import { usePageSeo } from '../hooks/usePageSeo';
import { useTasks } from '../hooks/useTasks';
import { useToast } from '../hooks/useToast';
import type { ListRecurrence } from '../types/list';
import type { TaskDraftMeta, TaskItem as TaskItemType } from '../types/task';
import { downloadScheduleIcs } from '../utils/calendar';
import { formatRelativeOrDate } from '../utils/date';
import { getFriendlyDatabaseError } from '../utils/errorMessages';
import { getRecurrenceLabel } from '../utils/taskStyles';

type TaskFilter = 'all' | 'open' | 'completed';

export function ListDetailPage() {
  const { listId } = useParams<{ listId: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { prefs } = useReminderAlerts();

  const {
    list,
    tasks,
    counts,
    loading,
    listNotFound,
    error,
    renameList,
    togglePin,
    duplicateList,
    resetChecklist,
    deleteList,
    createTask,
    updateTaskText,
    updateTaskDetails,
    toggleTask,
    deleteTask,
    deleteTasks,
  } = useTasks(listId);

  usePageSeo({
    title: list ? `${list.name} — TaskFlow` : 'List — TaskFlow',
    description: 'View and manage tasks inside your private TaskFlow list.',
    noIndex: true,
  });

  const [filter, setFilter] = useState<TaskFilter>('all');
  const [renameOpen, setRenameOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingList, setDeletingList] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [clearCompletedOpen, setClearCompletedOpen] = useState(false);
  const [clearingCompleted, setClearingCompleted] = useState(false);

  const addTaskInputRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcut: `n` focuses the new task input when not typing in a field
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        !event.key ||
        event.key.toLowerCase() !== 'n' ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      ) {
        return;
      }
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
      if (addTaskInputRef.current) {
        event.preventDefault();
        addTaskInputRef.current.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const completionPercent = useMemo(
    () => (counts.total > 0 ? Math.round((counts.completed / counts.total) * 100) : 0),
    [counts.total, counts.completed]
  );

  const recurrenceLabel = getRecurrenceLabel(list?.recurrence);

  const datedOpenTasks = useMemo(
    () => tasks.filter((t) => !t.completed && Boolean(t.dueDate)),
    [tasks]
  );

  const filteredTasks = useMemo(() => {
    if (filter === 'open') return tasks.filter((t) => !t.completed);
    if (filter === 'completed') return tasks.filter((t) => t.completed);
    return tasks;
  }, [tasks, filter]);

  const handleExportListIcs = () => {
    if (!list || datedOpenTasks.length === 0) return;
    const exported = downloadScheduleIcs(
      datedOpenTasks.map((task) => ({ task, listName: list.name })),
      {
        calendarName: `${list.name} — TaskFlow`,
        reminderMinutes: prefs.reminderMinutes,
      }
    );
    if (exported) {
      showToast(
        `Exported ${datedOpenTasks.length} dated ${
          datedOpenTasks.length === 1 ? 'task' : 'tasks'
        } from "${list.name}".`,
        'success'
      );
    }
  };

  const handleRename = async (
    _id: string,
    newName: string,
    recurrence?: ListRecurrence
  ) => {
    await renameList(newName, recurrence);
    showToast(`Saved changes to "${newName.trim()}".`, 'success');
  };

  const handleTogglePin = async () => {
    if (!list) return;
    try {
      const next = !list.pinned;
      await togglePin(next);
      showToast(next ? `Pinned "${list.name}".` : `Unpinned "${list.name}".`, 'info');
    } catch (err) {
      showToast(getFriendlyDatabaseError(err, 'Unable to update pin status.'), 'error');
    }
  };

  const handleDuplicate = async () => {
    if (!list || duplicating) return;
    setDuplicating(true);
    try {
      const newListId = await duplicateList();
      showToast(`Duplicated "${list.name}" into a fresh unchecked list.`, 'success');
      navigate(`/lists/${newListId}`);
    } catch (err) {
      showToast(getFriendlyDatabaseError(err, 'Unable to duplicate list.'), 'error');
    } finally {
      setDuplicating(false);
    }
  };

  const handleConfirmReset = async () => {
    if (!list || resetting) return;
    setResetting(true);
    try {
      await resetChecklist();
      setResetOpen(false);
      if (filter === 'completed') setFilter('all');
      showToast(`Reset "${list.name}" — all items are open again.`, 'success');
    } catch (err) {
      showToast(getFriendlyDatabaseError(err, 'Unable to reset checklist.'), 'error');
    } finally {
      setResetting(false);
    }
  };

  const handleConfirmDeleteList = async () => {
    if (!list || deletingList) return;
    setDeletingList(true);
    try {
      await deleteList();
      showToast(`Deleted "${list.name}".`, 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      showToast(getFriendlyDatabaseError(err, 'Unable to delete list. Please try again.'), 'error');
      setDeletingList(false);
    }
  };

  const handleAddTask = async (text: string, meta?: TaskDraftMeta) => {
    await createTask(text, meta);
  };

  const handleToggleTask = async (task: TaskItemType) => {
    try {
      await toggleTask(task.id, !task.completed);
    } catch (err) {
      showToast(getFriendlyDatabaseError(err, 'Unable to update task status.'), 'error');
    }
  };

  const handleUpdateTaskText = async (taskId: string, nextText: string) => {
    try {
      await updateTaskText(taskId, nextText);
      showToast('Task updated.', 'success');
    } catch (err) {
      showToast(getFriendlyDatabaseError(err, 'Unable to update task.'), 'error');
      throw err;
    }
  };

  const handleUpdateTaskDetails = async (
    taskId: string,
    nextText: string,
    meta: TaskDraftMeta
  ) => {
    try {
      await updateTaskDetails(taskId, nextText, meta);
      showToast('Task updated.', 'success');
    } catch (err) {
      showToast(getFriendlyDatabaseError(err, 'Unable to update task.'), 'error');
      throw err;
    }
  };

  const handleDeleteTask = async (task: TaskItemType) => {
    try {
      await deleteTask(task.id);
      showToast('Task deleted.', 'info');
    } catch (err) {
      showToast(getFriendlyDatabaseError(err, 'Unable to delete task.'), 'error');
    }
  };

  const handleClearCompleted = async () => {
    const completedIds = tasks.filter((t) => t.completed).map((t) => t.id);
    if (completedIds.length === 0 || clearingCompleted) return;
    setClearingCompleted(true);
    try {
      await deleteTasks(completedIds);
      setClearCompletedOpen(false);
      showToast(
        `Cleared ${completedIds.length} completed ${
          completedIds.length === 1 ? 'task' : 'tasks'
        }.`,
        'success'
      );
      if (filter === 'completed') {
        setFilter('all');
      }
    } catch (err) {
      showToast(
        getFriendlyDatabaseError(err, 'Unable to clear completed tasks. Please try again.'),
        'error'
      );
    } finally {
      setClearingCompleted(false);
    }
  };

  if (!loading && listNotFound) {
    return (
      <AppLayout>
        <div className="space-y-6">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to lists</span>
          </Link>

          <EmptyState
            icon={<ClipboardList className="w-5 h-5" aria-hidden="true" />}
            title="List not found"
            description="This list does not exist, may have been deleted, or belongs to another account."
            action={
              <Link to="/dashboard">
                <Button>Return to Dashboard</Button>
              </Link>
            }
          />
        </div>
      </AppLayout>
    );
  }

  if (!loading && !list && error) {
    return (
      <AppLayout>
        <div className="space-y-6">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to lists</span>
          </Link>

          <EmptyState
            icon={<AlertCircle className="w-5 h-5 text-red-700" aria-hidden="true" />}
            title="Unable to load list"
            description={error}
            action={
              <Link to="/dashboard">
                <Button>Return to Dashboard</Button>
              </Link>
            }
          />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-md"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to lists</span>
          </Link>
        </div>

        {/* List Header */}
        <div className="space-y-4 border-b border-stone-200 pb-6">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-stone-900 break-words">
                {list ? list.name : 'Loading list...'}
              </h1>
              {list && (
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-stone-600">
                  <span className="font-mono-tabular font-medium text-stone-800">
                    {counts.open} open {counts.open === 1 ? 'task' : 'tasks'}
                  </span>
                  <span aria-hidden="true" className="text-stone-300">
                    ·
                  </span>
                  <span className="font-mono-tabular">{counts.completed} completed</span>
                  {recurrenceLabel && (
                    <>
                      <span aria-hidden="true" className="text-stone-300">
                        ·
                      </span>
                      <span className="text-blue-700 font-medium">{recurrenceLabel}</span>
                    </>
                  )}
                  {list.pinned && (
                    <>
                      <span aria-hidden="true" className="text-stone-300">
                        ·
                      </span>
                      <span className="text-stone-700 font-medium">Pinned</span>
                    </>
                  )}
                  <span aria-hidden="true" className="text-stone-300">
                    ·
                  </span>
                  <span className="text-stone-500">{formatRelativeOrDate(list.updatedAt)}</span>
                </div>
              )}
            </div>

            {list && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleTogglePin}
                  aria-pressed={Boolean(list.pinned)}
                  leftIcon={<Pin className={`w-3.5 h-3.5 ${list.pinned ? 'text-blue-700' : ''}`} aria-hidden="true" />}
                >
                  {list.pinned ? 'Pinned' : 'Pin'}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleDuplicate}
                  loading={duplicating}
                  leftIcon={<Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                >
                  Duplicate
                </Button>
                {datedOpenTasks.length > 0 && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleExportListIcs}
                    leftIcon={<Download className="w-3.5 h-3.5" aria-hidden="true" />}
                  >
                    Export (.ics)
                  </Button>
                )}
                {counts.completed > 0 && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setResetOpen(true)}
                    leftIcon={<RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />}
                  >
                    Reset checklist
                  </Button>
                )}
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setRenameOpen(true)}
                  leftIcon={<Pencil className="w-3.5 h-3.5" aria-hidden="true" />}
                >
                  Settings
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setDeleteOpen(true)}
                  className="text-red-700 hover:bg-red-50 hover:border-red-200"
                  leftIcon={<Trash2 className="w-3.5 h-3.5" aria-hidden="true" />}
                >
                  Delete
                </Button>
              </div>
            )}
          </div>

          {list && counts.total > 0 && (
            <div className="space-y-1.5" aria-label={`Completion progress: ${completionPercent}%`}>
              <div className="flex items-center justify-between text-xs text-stone-500">
                <span>Progress</span>
                <span className="font-mono-tabular">{completionPercent}% complete</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-stone-200/80 overflow-hidden">
                <div
                  className="h-full bg-emerald-700 transition-[width] duration-200"
                  style={{ width: `${completionPercent}%` }}
                />
              </div>
            </div>
          )}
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

        {/* Add Task Form */}
        {list && <AddTaskForm ref={addTaskInputRef} onAdd={handleAddTask} />}

        {/* Filter Bar & Clear Completed */}
        {!loading && tasks.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Filter tasks"
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-stone-100 border border-stone-200/80"
            >
              {(
                [
                  { key: 'all', label: `All (${counts.total})` },
                  { key: 'open', label: `Open (${counts.open})` },
                  { key: 'completed', label: `Completed (${counts.completed})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  aria-pressed={filter === tab.key}
                  className={[
                    'px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                    'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700',
                    filter === tab.key
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900',
                  ].join(' ')}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {counts.completed > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setClearCompletedOpen(true)}
                className="text-stone-600 hover:text-red-700 hover:bg-red-50"
              >
                Clear completed ({counts.completed})
              </Button>
            )}
          </div>
        )}

        {/* Task Collection */}
        {loading ? (
          <TaskRowSkeletonList />
        ) : tasks.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 className="w-5 h-5" aria-hidden="true" />}
            title="No tasks yet"
            description="Add your first task above. Use Details to pick a color, due date, priority, or quick note."
          />
        ) : filteredTasks.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 className="w-5 h-5" aria-hidden="true" />}
            title={filter === 'open' ? 'All tasks completed' : 'No completed tasks yet'}
            description={
              filter === 'open'
                ? 'Everything in this list is checked off.'
                : 'Mark a task complete to see it listed here.'
            }
            action={
              <Button variant="secondary" size="sm" onClick={() => setFilter('all')}>
                Show all tasks
              </Button>
            }
          />
        ) : (
          <ul
            aria-label="Tasks"
            className="rounded-xl border border-stone-200 bg-white divide-y divide-stone-100 overflow-hidden"
          >
            {filteredTasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                listName={list?.name}
                onToggle={handleToggleTask}
                onUpdateText={handleUpdateTaskText}
                onUpdateDetails={handleUpdateTaskDetails}
                onDelete={handleDeleteTask}
              />
            ))}
          </ul>
        )}
      </div>

      <RenameListModal
        list={renameOpen ? list : null}
        onClose={() => setRenameOpen(false)}
        onRename={handleRename}
      />

      <ConfirmationDialog
        isOpen={resetOpen}
        onClose={() => {
          if (!resetting) setResetOpen(false);
        }}
        onConfirm={handleConfirmReset}
        loading={resetting}
        title="Reset checklist?"
        message={`This will uncheck all ${counts.completed} completed ${
          counts.completed === 1 ? 'item' : 'items'
        } in "${list?.name ?? 'this list'}" so you can reuse it from the start.`}
        confirmLabel="Reset Checklist"
      />

      <ConfirmationDialog
        isOpen={deleteOpen}
        onClose={() => {
          if (!deletingList) setDeleteOpen(false);
        }}
        onConfirm={handleConfirmDeleteList}
        loading={deletingList}
        title="Delete list?"
        message={
          list
            ? `Deleting "${list.name}" will permanently remove this list and all ${counts.total} ${
                counts.total === 1 ? 'task' : 'tasks'
              } inside it. This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete List"
      />

      <ConfirmationDialog
        isOpen={clearCompletedOpen}
        onClose={() => {
          if (!clearingCompleted) setClearCompletedOpen(false);
        }}
        onConfirm={handleClearCompleted}
        loading={clearingCompleted}
        title="Clear completed tasks?"
        message={`This will permanently remove ${counts.completed} completed ${
          counts.completed === 1 ? 'task' : 'tasks'
        } from "${list?.name ?? 'this list'}". Open tasks will remain untouched.`}
        confirmLabel="Clear Completed"
      />
    </AppLayout>
  );
}
