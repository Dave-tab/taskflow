import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  Check,
  CheckSquare,
  ListTodo,
  Pin,
  Plus,
  RotateCcw,
  StickyNote,
  Trash2,
} from 'lucide-react';
import type { TaskColor, TaskPriority } from '../../types/task';
import { getPriorityMeta, getTaskColorOption, TASK_COLOR_OPTIONS } from '../../utils/taskStyles';

interface PreviewTask {
  id: string;
  text: string;
  completed: boolean;
  color: TaskColor;
  dueLabel?: string;
  dueBucket?: 'overdue' | 'today' | 'upcoming';
  priority?: TaskPriority;
  notes?: string;
}

interface PreviewList {
  id: string;
  name: string;
  pinned?: boolean;
  recurrence?: string;
  tasks: PreviewTask[];
}

type PreviewView = 'list' | 'schedule';
type PreviewFilter = 'all' | 'open' | 'completed';

const INITIAL_LISTS: PreviewList[] = [
  {
    id: 'weekly',
    name: 'Weekly Priorities',
    pinned: true,
    recurrence: 'Weekly checklist',
    tasks: [
      {
        id: 'w1',
        text: 'Send revised project timeline before lunch',
        completed: true,
        color: 'default',
        dueLabel: 'Yesterday',
      },
      {
        id: 'w2',
        text: 'Confirm dentist appointment and parking',
        completed: false,
        color: 'blue',
        dueLabel: 'Today, 2:30 PM',
        dueBucket: 'today',
        priority: 'high',
        notes: 'Suite 402 · Bring dental insurance card',
      },
      {
        id: 'w3',
        text: 'Pay home internet renewal invoice',
        completed: false,
        color: 'rose',
        dueLabel: 'Overdue · Yesterday',
        dueBucket: 'overdue',
        priority: 'high',
      },
      {
        id: 'w4',
        text: 'Review groceries and plan weekend meals',
        completed: false,
        color: 'emerald',
        dueLabel: 'Tomorrow',
        dueBucket: 'upcoming',
      },
    ],
  },
  {
    id: 'packing',
    name: 'Bag & Travel',
    pinned: true,
    recurrence: 'Reusable checklist',
    tasks: [
      {
        id: 'p1',
        text: 'Passport, ID, and boarding confirmation',
        completed: true,
        color: 'default',
        notes: 'Confirmation #TF-4829 · Terminal B',
      },
      {
        id: 'p2',
        text: 'Phone charger, adapter, and power bank',
        completed: false,
        color: 'amber',
        dueLabel: 'Tomorrow',
        dueBucket: 'upcoming',
      },
      {
        id: 'p3',
        text: 'Toiletries pouch and daily essentials',
        completed: false,
        color: 'default',
      },
      {
        id: 'p4',
        text: 'Earbuds, light jacket, and water bottle',
        completed: false,
        color: 'emerald',
      },
    ],
  },
  {
    id: 'events',
    name: 'Upcoming Events',
    tasks: [
      {
        id: 'e1',
        text: 'Renew vehicle registration online',
        completed: false,
        color: 'violet',
        dueLabel: 'Fri, 10:00 AM',
        dueBucket: 'upcoming',
        priority: 'medium',
      },
      {
        id: 'e2',
        text: 'Pick up anniversary gift on the way home',
        completed: false,
        color: 'rose',
        dueLabel: 'Today, 6:00 PM',
        dueBucket: 'today',
      },
      {
        id: 'e3',
        text: 'Confirm Saturday dinner reservation',
        completed: true,
        color: 'default',
        notes: 'Table for 2 at 7:30 PM under Maya',
      },
    ],
  },
];

const QUICK_COLORS: TaskColor[] = ['default', 'blue', 'emerald', 'amber', 'rose', 'violet'];

export function InteractivePreview() {
  const [lists, setLists] = useState<PreviewList[]>(INITIAL_LISTS);
  const [view, setView] = useState<PreviewView>('list');
  const [activeListId, setActiveListId] = useState<string>('weekly');
  const [filter, setFilter] = useState<PreviewFilter>('all');
  const [draft, setDraft] = useState('');
  const [draftColor, setDraftColor] = useState<TaskColor>('default');
  const [expandedNotes, setExpandedNotes] = useState<Record<string, boolean>>({});

  const activeList = useMemo(
    () => lists.find((list) => list.id === activeListId) ?? lists[0],
    [lists, activeListId]
  );

  const counts = useMemo(() => {
    const total = activeList.tasks.length;
    const completed = activeList.tasks.filter((t) => t.completed).length;
    const open = total - completed;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, open, percent };
  }, [activeList]);

  const scheduledEntries = useMemo(() => {
    const entries: { listId: string; listName: string; task: PreviewTask }[] = [];
    lists.forEach((list) => {
      list.tasks.forEach((task) => {
        if (!task.completed && task.dueBucket) {
          entries.push({ listId: list.id, listName: list.name, task });
        }
      });
    });
    const order = { overdue: 0, today: 1, upcoming: 2 };
    return entries.sort((a, b) => {
      const ao = a.task.dueBucket ? order[a.task.dueBucket] : 3;
      const bo = b.task.dueBucket ? order[b.task.dueBucket] : 3;
      return ao - bo;
    });
  }, [lists]);

  const visibleTasks = useMemo(() => {
    if (filter === 'open') return activeList.tasks.filter((t) => !t.completed);
    if (filter === 'completed') return activeList.tasks.filter((t) => t.completed);
    return activeList.tasks;
  }, [activeList, filter]);

  const toggleTask = (listId: string, taskId: string) => {
    setLists((prev) =>
      prev.map((list) =>
        list.id === listId
          ? {
              ...list,
              tasks: list.tasks.map((task) =>
                task.id === taskId ? { ...task, completed: !task.completed } : task
              ),
            }
          : list
      )
    );
  };

  const deleteTask = (listId: string, taskId: string) => {
    setLists((prev) =>
      prev.map((list) =>
        list.id === listId
          ? {
              ...list,
              tasks: list.tasks.filter((task) => task.id !== taskId),
            }
          : list
      )
    );
  };

  const resetActiveChecklist = () => {
    setLists((prev) =>
      prev.map((list) =>
        list.id === activeList.id
          ? { ...list, tasks: list.tasks.map((t) => ({ ...t, completed: false })) }
          : list
      )
    );
    if (filter === 'completed') setFilter('all');
  };

  const addTask = (event: React.FormEvent) => {
    event.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned) return;

    setLists((prev) =>
      prev.map((list) =>
        list.id === activeList.id
          ? {
              ...list,
              tasks: [
                ...list.tasks,
                {
                  id: `preview-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  text: cleaned.slice(0, 120),
                  completed: false,
                  color: draftColor,
                  dueLabel: 'Today',
                  dueBucket: 'today',
                },
              ],
            }
          : list
      )
    );
    setDraft('');
    setDraftColor('default');
    if (filter === 'completed') setFilter('all');
  };

  const toggleNote = (id: string) => {
    setExpandedNotes((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const pinnedLists = lists.filter((l) => l.pinned);
  const otherLists = lists.filter((l) => !l.pinned);

  return (
    <div
      id="preview"
      aria-label="Interactive TaskFlow workspace preview"
      className="rounded-2xl border border-stone-200/90 bg-white shadow-[0_24px_60px_-20px_rgba(25,25,24,0.14)] overflow-hidden"
    >
      {/* Clean Workspace Window Header */}
      <div className="px-4 sm:px-5 h-11 border-b border-stone-200/80 bg-[#FBFBFB] flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs font-display font-semibold text-stone-800 whitespace-nowrap">
          <CheckSquare className="w-3.5 h-3.5 text-blue-700 shrink-0" aria-hidden="true" />
          <span>TaskFlow</span>
          <span aria-hidden="true" className="text-stone-300 font-normal">
            /
          </span>
          <span className="font-sans font-normal text-stone-500">
            {view === 'schedule' ? 'Upcoming Schedule' : activeList.name}
          </span>
        </div>
        <span className="text-xs text-stone-500 hidden sm:inline whitespace-nowrap">
          Interactive preview · Try clicking around
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 min-h-[400px]">
        {/* Desktop Mini Sidebar */}
        <aside
          aria-label="Sample workspace navigation"
          className="hidden md:flex md:col-span-4 lg:col-span-3 flex-col justify-between border-r border-stone-200/80 bg-[#F6F5F4] p-3.5 gap-6"
        >
          <div className="space-y-5">
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => setView('schedule')}
                className={[
                  'w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
                  'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700',
                  view === 'schedule'
                    ? 'bg-white text-stone-900 shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                    : 'text-stone-600 hover:bg-stone-200/50 hover:text-stone-900',
                ].join(' ')}
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <CalendarClock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Upcoming</span>
                </span>
                <span className="font-mono-tabular text-[11px] text-stone-500">
                  {scheduledEntries.length}
                </span>
              </button>
            </div>

            <div className="space-y-1">
              <p className="px-2.5 text-[11px] font-medium text-stone-500 flex items-center gap-1.5">
                <Pin className="w-3 h-3" aria-hidden="true" />
                <span>Pinned lists</span>
              </p>
              {pinnedLists.map((list) => {
                const isActive = view === 'list' && activeList.id === list.id;
                const openCount = list.tasks.filter((t) => !t.completed).length;
                return (
                  <button
                    key={list.id}
                    type="button"
                    onClick={() => {
                      setView('list');
                      setActiveListId(list.id);
                      setFilter('all');
                    }}
                    className={[
                      'w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
                      'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700',
                      isActive
                        ? 'bg-white text-stone-900 shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                        : 'text-stone-600 hover:bg-stone-200/50 hover:text-stone-900',
                    ].join(' ')}
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      <ListTodo className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{list.name}</span>
                    </span>
                    <span className="font-mono-tabular text-[11px] text-stone-500">
                      {openCount}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-1">
              <p className="px-2.5 text-[11px] font-medium text-stone-500">Other lists</p>
              {otherLists.map((list) => {
                const isActive = view === 'list' && activeList.id === list.id;
                const openCount = list.tasks.filter((t) => !t.completed).length;
                return (
                  <button
                    key={list.id}
                    type="button"
                    onClick={() => {
                      setView('list');
                      setActiveListId(list.id);
                      setFilter('all');
                    }}
                    className={[
                      'w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
                      'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700',
                      isActive
                        ? 'bg-white text-stone-900 shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                        : 'text-stone-600 hover:bg-stone-200/50 hover:text-stone-900',
                    ].join(' ')}
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      <ListTodo className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{list.name}</span>
                    </span>
                    <span className="font-mono-tabular text-[11px] text-stone-500">
                      {openCount}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="px-2.5 text-[11px] leading-relaxed text-stone-500">
            Press <kbd className="font-mono-tabular px-1 py-0.5 rounded bg-white border border-stone-200 text-stone-700">n</kbd> to add a task or{' '}
            <kbd className="font-mono-tabular px-1 py-0.5 rounded bg-white border border-stone-200 text-stone-700">/</kbd> to filter in your account.
          </p>
        </aside>

        {/* Main Preview Panel */}
        <div className="md:col-span-8 lg:col-span-9 flex flex-col bg-white min-w-0">
          {/* Mobile Tab Switcher */}
          <div className="flex md:hidden items-center gap-1 px-3 pt-2.5 border-b border-stone-200 bg-[#F6F5F4] overflow-x-auto">
            {lists.map((list) => {
              const isActive = view === 'list' && activeList.id === list.id;
              return (
                <button
                  key={list.id}
                  type="button"
                  onClick={() => {
                    setView('list');
                    setActiveListId(list.id);
                    setFilter('all');
                  }}
                  className={[
                    'px-3 py-2 text-xs font-medium border-b-2 whitespace-nowrap shrink-0 cursor-pointer',
                    isActive
                      ? 'border-blue-700 text-stone-900 bg-white rounded-t-md'
                      : 'border-transparent text-stone-600',
                  ].join(' ')}
                >
                  {list.name}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setView('schedule')}
              className={[
                'px-3 py-2 text-xs font-medium border-b-2 whitespace-nowrap shrink-0 cursor-pointer',
                view === 'schedule'
                  ? 'border-blue-700 text-stone-900 bg-white rounded-t-md'
                  : 'border-transparent text-stone-600',
              ].join(' ')}
            >
              Upcoming
            </button>
          </div>

          {view === 'schedule' ? (
            <div key="schedule" className="flex-1 flex flex-col animate-panel-in">
              <div className="px-5 sm:px-7 pt-6 pb-4 border-b border-stone-100 flex items-end justify-between gap-4">
                <div>
                  <h3 className="font-display text-xl font-bold tracking-tight text-stone-900">
                    Upcoming Schedule
                  </h3>
                  <p className="text-xs text-stone-500 mt-1 font-mono-tabular">
                    {scheduledEntries.length} open scheduled items across all lists
                  </p>
                </div>
              </div>

              <ul className="divide-y divide-stone-100 flex-1">
                {scheduledEntries.length === 0 ? (
                  <li className="px-6 py-16 text-center text-sm text-stone-500">
                    All scheduled items are checked off.
                  </li>
                ) : (
                  scheduledEntries.map(({ listId, listName, task }) => {
                    const colorOption = getTaskColorOption(task.color);
                    return (
                      <li
                        key={`${listId}-${task.id}`}
                        className={`flex items-start gap-3 px-5 sm:px-7 py-3.5 ${colorOption.rowBg}`}
                      >
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={task.completed}
                          aria-label={`Complete "${task.text}"`}
                          onClick={() => toggleTask(listId, task.id)}
                          className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-stone-300 bg-white hover:border-blue-700 cursor-pointer"
                        >
                          <Check className="w-3 h-3 text-transparent" aria-hidden="true" />
                        </button>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-stone-900 truncate">{task.text}</p>
                          <p className="text-xs mt-0.5 flex flex-wrap items-center gap-x-2 text-stone-600">
                            <span className="font-medium">{listName}</span>
                            <span aria-hidden="true" className="text-stone-300">
                              ·
                            </span>
                            <span
                              className={[
                                'font-mono-tabular',
                                task.dueBucket === 'overdue'
                                  ? 'text-red-700 font-medium'
                                  : task.dueBucket === 'today'
                                    ? 'text-blue-700 font-medium'
                                    : 'text-stone-600',
                              ].join(' ')}
                            >
                              {task.dueLabel}
                            </span>
                          </p>
                        </div>
                      </li>
                    );
                  })
                )}
              </ul>
            </div>
          ) : (
            <div key={activeList.id} className="flex-1 flex flex-col animate-panel-in">
              {/* List Header */}
              <div className="px-5 sm:px-7 pt-6 pb-4 border-b border-stone-100 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-xl font-bold tracking-tight text-stone-900">
                      {activeList.name}
                    </h3>
                    <p className="text-xs text-stone-500 mt-1 flex flex-wrap items-center gap-x-2">
                      <span className="font-mono-tabular text-stone-700 font-medium">
                        {counts.open} open
                      </span>
                      <span aria-hidden="true" className="text-stone-300">
                        ·
                      </span>
                      <span className="font-mono-tabular">{counts.completed} done</span>
                      {activeList.recurrence && (
                        <>
                          <span aria-hidden="true" className="text-stone-300">
                            ·
                          </span>
                          <span className="text-blue-700 font-medium">
                            {activeList.recurrence}
                          </span>
                        </>
                      )}
                    </p>
                  </div>

                  {counts.completed > 0 && (
                    <button
                      type="button"
                      onClick={resetActiveChecklist}
                      className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-stone-200 bg-white text-xs font-medium text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      <span>Reset checklist</span>
                    </button>
                  )}
                </div>

                {/* Progress Bar */}
                <div className="h-1 w-full rounded-full bg-stone-100 overflow-hidden" aria-hidden="true">
                  <div
                    className="h-full bg-emerald-700 transition-[width] duration-200"
                    style={{ width: `${counts.percent}%` }}
                  />
                </div>
              </div>

              {/* Quick Add Form with Color Selector */}
              <form
                onSubmit={addTask}
                className="px-5 sm:px-7 py-3.5 border-b border-stone-100 bg-stone-50/40 flex flex-col sm:flex-row sm:items-center gap-2.5"
              >
                <div className="flex-1 flex items-center gap-2 min-w-0">
                  <label htmlFor="hero-preview-add" className="sr-only">
                    Add a preview task
                  </label>
                  <input
                    id="hero-preview-add"
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={`Add a task to ${activeList.name}...`}
                    maxLength={120}
                    className="flex-1 min-w-0 h-9 rounded-lg border border-stone-200 bg-white px-3 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                  <div
                    role="radiogroup"
                    aria-label="Preview task color"
                    className="inline-flex items-center gap-1"
                  >
                    {QUICK_COLORS.map((colorKey) => {
                      const opt = TASK_COLOR_OPTIONS.find((o) => o.value === colorKey)!;
                      const selected = draftColor === colorKey;
                      return (
                        <button
                          key={colorKey}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          aria-label={`${opt.label} color`}
                          title={opt.label}
                          onClick={() => setDraftColor(colorKey)}
                          className={[
                            'h-5 w-5 rounded-full border transition-transform cursor-pointer',
                            opt.swatch,
                            selected ? 'scale-110 ring-2 ring-offset-1 ring-stone-700' : 'opacity-80 hover:opacity-100',
                          ].join(' ')}
                        />
                      );
                    })}
                  </div>

                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 h-9 px-3 rounded-lg bg-blue-700 text-white text-xs font-medium hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add</span>
                  </button>
                </div>
              </form>

              {/* Task Rows */}
              <ul className="divide-y divide-stone-100 flex-1 min-h-[210px]">
                {visibleTasks.length === 0 ? (
                  <li className="px-6 py-12 text-center text-sm text-stone-500">
                    {filter === 'open'
                      ? 'Everything in this list is checked off.'
                      : filter === 'completed'
                        ? 'Check off a task to see it here.'
                        : 'Add a task above to try it out.'}
                  </li>
                ) : (
                  visibleTasks.map((task) => {
                    const colorOption = getTaskColorOption(task.color);
                    const priorityMeta = getPriorityMeta(task.priority);
                    const noteOpen = Boolean(expandedNotes[task.id]);

                    return (
                      <li
                        key={task.id}
                        className={[
                          'group flex items-start gap-3 px-5 sm:px-7 py-3 transition-colors duration-150',
                          task.completed ? colorOption.rowBgCompleted : colorOption.rowBg,
                        ].join(' ')}
                      >
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={task.completed}
                          aria-label={
                            task.completed
                              ? `Reopen "${task.text}"`
                              : `Complete "${task.text}"`
                          }
                          onClick={() => toggleTask(activeList.id, task.id)}
                          className={[
                            'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer',
                            'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-1',
                            task.completed
                              ? 'bg-emerald-700 border-emerald-700 text-white'
                              : 'bg-white border-stone-300 hover:border-blue-700 text-transparent',
                          ].join(' ')}
                        >
                          <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                        </button>

                        <div className="flex-1 min-w-0 space-y-0.5">
                          <button
                            type="button"
                            onClick={() => toggleTask(activeList.id, task.id)}
                            className="text-left w-full focus:outline-none cursor-pointer"
                          >
                            <span
                              className={[
                                'block text-sm leading-snug break-words',
                                task.completed
                                  ? 'line-through text-stone-500'
                                  : 'text-stone-900',
                              ].join(' ')}
                            >
                              {task.text}
                            </span>
                          </button>

                          {(task.dueLabel || priorityMeta || task.notes) && (
                            <div className="flex flex-wrap items-center gap-x-2 text-xs text-stone-600">
                              {task.dueLabel && (
                                <span
                                  className={[
                                    'font-mono-tabular',
                                    task.completed
                                      ? 'text-stone-600'
                                      : task.dueBucket === 'overdue'
                                        ? 'text-red-700 font-medium'
                                        : task.dueBucket === 'today'
                                          ? 'text-blue-700 font-medium'
                                          : 'text-stone-600',
                                  ].join(' ')}
                                >
                                  {task.dueLabel}
                                </span>
                              )}
                              {priorityMeta && !task.completed && (
                                <>
                                  {task.dueLabel && (
                                    <span aria-hidden="true" className="text-stone-300">
                                      ·
                                    </span>
                                  )}
                                  <span className={priorityMeta.textClass}>
                                    {priorityMeta.label}
                                  </span>
                                </>
                              )}
                              {task.notes && (
                                <>
                                  {(task.dueLabel || (priorityMeta && !task.completed)) && (
                                    <span aria-hidden="true" className="text-stone-300">
                                      ·
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => toggleNote(task.id)}
                                    className="inline-flex items-center gap-1 text-stone-600 hover:text-stone-900 underline underline-offset-2 cursor-pointer"
                                  >
                                    <StickyNote className="w-3 h-3" aria-hidden="true" />
                                    <span>{noteOpen ? 'Hide note' : 'Note'}</span>
                                  </button>
                                </>
                              )}
                            </div>
                          )}

                          {task.notes && noteOpen && (
                            <p className="mt-1 rounded-md bg-white/90 border border-stone-200 px-2.5 py-1.5 text-xs text-stone-700">
                              {task.notes}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => deleteTask(activeList.id, task.id)}
                          aria-label={`Remove "${task.text}"`}
                          className="h-9 w-9 sm:h-8 sm:w-8 inline-flex items-center justify-center rounded-md text-stone-600 hover:text-red-700 hover:bg-red-50/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-700 transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>

              {/* Footer Filter Bar */}
              <div className="px-5 sm:px-7 py-2.5 border-t border-stone-100 bg-[#FBFBFB] flex flex-wrap items-center justify-between gap-2">
                <div role="group" aria-label="Filter preview tasks" className="inline-flex items-center gap-1">
                  {(['all', 'open', 'completed'] as const).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setFilter(key)}
                      aria-pressed={filter === key}
                      className={[
                        'px-2.5 py-1 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700',
                        filter === key
                          ? 'bg-white text-stone-900 border border-stone-200'
                          : 'text-stone-600 hover:text-stone-900 border border-transparent',
                      ].join(' ')}
                    >
                      {key}
                    </button>
                  ))}
                </div>
                <span className="text-xs text-stone-500">
                  Demo workspace · Sign up to save to your private account
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
