import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarPlus,
  Check,
  Loader2,
  Pencil,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import { useReminderAlerts } from '../../contexts/ReminderAlertContext';
import type { TaskColor, TaskDraftMeta, TaskItem as TaskItemType, TaskPriority } from '../../types/task';
import { downloadTaskIcs, formatDueDateLabel, getDueBucket } from '../../utils/calendar';
import {
  getPriorityMeta,
  getTaskColorOption,
  PRIORITY_OPTIONS,
  TASK_COLOR_OPTIONS,
} from '../../utils/taskStyles';
import {
  validateDueDate,
  validateTaskNotes,
  validateTaskText,
  VALIDATION_LIMITS,
} from '../../utils/validation';

export interface TaskItemProps {
  task: TaskItemType;
  listName?: string;
  listLink?: { id: string; name: string };
  onToggle: (task: TaskItemType) => Promise<void>;
  onUpdateText: (taskId: string, nextText: string) => Promise<void>;
  onUpdateDetails?: (taskId: string, nextText: string, meta: TaskDraftMeta) => Promise<void>;
  onDelete: (task: TaskItemType) => Promise<void>;
}

export function TaskItem({
  task,
  listName,
  listLink,
  onToggle,
  onUpdateText,
  onUpdateDetails,
  onDelete,
}: TaskItemProps) {
  const { prefs } = useReminderAlerts();
  const [editing, setEditing] = useState(false);
  const [notesExpanded, setNotesExpanded] = useState(false);

  const [draftText, setDraftText] = useState(task.text);
  const [draftDueDate, setDraftDueDate] = useState(task.dueDate ?? '');
  const [draftIncludeTime, setDraftIncludeTime] = useState(Boolean(task.dueDate?.includes('T')));
  const [draftPriority, setDraftPriority] = useState<TaskPriority>(task.priority ?? 'low');
  const [draftNotes, setDraftNotes] = useState(task.notes ?? '');
  const [draftColor, setDraftColor] = useState<TaskColor>(task.color ?? 'default');

  const [editError, setEditError] = useState<string | null>(null);
  const [toggling, setToggling] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const editInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!editing) {
      setDraftText(task.text);
      setDraftDueDate(task.dueDate ?? '');
      setDraftIncludeTime(Boolean(task.dueDate?.includes('T')));
      setDraftPriority(task.priority ?? 'low');
      setDraftNotes(task.notes ?? '');
      setDraftColor(task.color ?? 'default');
      setEditError(null);
    }
  }, [task, editing]);

  useEffect(() => {
    if (editing) {
      editInputRef.current?.focus();
      editInputRef.current?.select();
    }
  }, [editing]);

  const colorOption = getTaskColorOption(task.color);
  const priorityMeta = getPriorityMeta(task.priority);
  const dueBucket = task.completed ? 'none' : getDueBucket(task.dueDate);
  const dueLabel = formatDueDateLabel(task.dueDate);
  const hasNotes = Boolean(task.notes?.trim());

  const handleToggle = async () => {
    if (toggling || deleting || savingEdit) return;
    setToggling(true);
    try {
      await onToggle(task);
    } finally {
      setToggling(false);
    }
  };

  const handleDraftIncludeTime = (checked: boolean) => {
    setDraftIncludeTime(checked);
    if (!draftDueDate) return;
    if (checked && !draftDueDate.includes('T')) {
      setDraftDueDate(`${draftDueDate.slice(0, 10)}T09:00`);
    } else if (!checked && draftDueDate.includes('T')) {
      setDraftDueDate(draftDueDate.slice(0, 10));
    }
  };

  const cancelEdit = () => {
    setEditing(false);
    setDraftText(task.text);
    setDraftDueDate(task.dueDate ?? '');
    setDraftIncludeTime(Boolean(task.dueDate?.includes('T')));
    setDraftPriority(task.priority ?? 'low');
    setDraftNotes(task.notes ?? '');
    setDraftColor(task.color ?? 'default');
    setEditError(null);
  };

  const handleSaveEdit = async (event?: React.FormEvent) => {
    event?.preventDefault();
    if (savingEdit) return;

    const textError = validateTaskText(draftText);
    if (textError) {
      setEditError(textError);
      return;
    }

    const trimmedDue = draftDueDate.trim();
    if (trimmedDue) {
      const dueError = validateDueDate(trimmedDue);
      if (dueError) {
        setEditError(dueError);
        return;
      }
    }

    const trimmedNotes = draftNotes.trim();
    if (trimmedNotes) {
      const notesError = validateTaskNotes(trimmedNotes);
      if (notesError) {
        setEditError(notesError);
        return;
      }
    }

    const unchanged =
      draftText.trim() === task.text &&
      (trimmedDue || '') === (task.dueDate ?? '') &&
      draftPriority === (task.priority ?? 'low') &&
      trimmedNotes === (task.notes ?? '') &&
      draftColor === (task.color ?? 'default');

    if (unchanged) {
      setEditing(false);
      return;
    }

    setSavingEdit(true);
    setEditError(null);
    try {
      if (onUpdateDetails) {
        await onUpdateDetails(task.id, draftText, {
          dueDate: trimmedDue || null,
          priority: draftPriority,
          notes: trimmedNotes,
          color: draftColor,
        });
      } else {
        await onUpdateText(task.id, draftText);
      }
      setEditing(false);
    } catch {
      // Error toast is handled by parent handler; keep edit open for retry
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async () => {
    if (deleting || toggling || savingEdit) return;
    setDeleting(true);
    try {
      await onDelete(task);
    } finally {
      setDeleting(false);
    }
  };

  const handleExportIcs = () => {
    downloadTaskIcs(task, listName, { reminderMinutes: prefs.reminderMinutes });
  };

  return (
    <li
      className={[
        'group flex items-start gap-3 px-4 py-3.5 transition-colors duration-150',
        task.completed ? colorOption.rowBgCompleted : colorOption.rowBg,
      ].join(' ')}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={task.completed}
        aria-label={
          task.completed
            ? `Mark "${task.text}" as open`
            : `Mark "${task.text}" as completed`
        }
        onClick={handleToggle}
        disabled={toggling || deleting || editing}
        className={[
          '-m-2 p-2 sm:-m-1 sm:p-1 flex h-11 w-11 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-lg',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700',
          'disabled:opacity-60 cursor-pointer',
        ].join(' ')}
      >
        <span
          className={[
            'flex h-5 w-5 items-center justify-center rounded-md border transition-colors duration-150',
            task.completed
              ? 'bg-emerald-700 border-emerald-700 text-white'
              : 'bg-white border-stone-400 hover:border-blue-700 text-transparent',
          ].join(' ')}
        >
          {toggling ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-current" aria-hidden="true" />
          ) : (
            <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
          )}
        </span>
      </button>

      <div className="flex-1 min-w-0">
        {editing ? (
          <form onSubmit={handleSaveEdit} className="space-y-3">
            <div className="space-y-1.5">
              <label htmlFor={`edit-task-${task.id}`} className="sr-only">
                Edit task description
              </label>
              <input
                ref={editInputRef}
                id={`edit-task-${task.id}`}
                type="text"
                value={draftText}
                onChange={(e) => {
                  setDraftText(e.target.value);
                  if (editError) setEditError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') cancelEdit();
                }}
                maxLength={VALIDATION_LIMITS.TASK_TEXT_MAX_LENGTH}
                disabled={savingEdit}
                className="block w-full h-10 rounded-lg border border-blue-700 bg-white px-3 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              />
            </div>

            {onUpdateDetails && (
              <div className="rounded-lg border border-stone-200 bg-white/95 p-3 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor={`edit-due-${task.id}`}
                        className="text-xs font-medium text-stone-700"
                      >
                        Due date
                      </label>
                      <label className="inline-flex items-center gap-1 text-[11px] text-stone-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={draftIncludeTime}
                          onChange={(e) => handleDraftIncludeTime(e.target.checked)}
                          disabled={savingEdit}
                          className="rounded border-stone-300 text-blue-700 focus:ring-blue-700"
                        />
                        <span>Time</span>
                      </label>
                    </div>
                    <div className="flex items-center gap-1">
                      <input
                        id={`edit-due-${task.id}`}
                        type={draftIncludeTime ? 'datetime-local' : 'date'}
                        value={draftDueDate}
                        onChange={(e) => {
                          setDraftDueDate(e.target.value);
                          if (editError) setEditError(null);
                        }}
                        disabled={savingEdit}
                        className="flex-1 h-8 rounded-md border border-stone-200 bg-white px-2 text-xs font-mono-tabular text-stone-900 focus:outline-none focus:border-blue-700"
                      />
                      {draftDueDate && (
                        <button
                          type="button"
                          onClick={() => setDraftDueDate('')}
                          aria-label="Clear due date"
                          className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-stone-200 text-stone-500 hover:text-stone-900 hover:bg-stone-50 cursor-pointer"
                        >
                          <X className="w-3 h-3" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor={`edit-priority-${task.id}`}
                      className="block text-xs font-medium text-stone-700"
                    >
                      Priority
                    </label>
                    <select
                      id={`edit-priority-${task.id}`}
                      value={draftPriority}
                      onChange={(e) => setDraftPriority(e.target.value as TaskPriority)}
                      disabled={savingEdit}
                      className="block w-full h-8 rounded-md border border-stone-200 bg-white px-2 text-xs text-stone-900 focus:outline-none focus:border-blue-700"
                    >
                      {PRIORITY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-stone-700">Color</span>
                  <div
                    role="radiogroup"
                    aria-label="Task color"
                    className="flex flex-wrap items-center gap-1.5"
                  >
                    {TASK_COLOR_OPTIONS.map((opt) => {
                      const selected = draftColor === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          aria-label={`${opt.label} color`}
                          title={opt.label}
                          onClick={() => setDraftColor(opt.value)}
                          disabled={savingEdit}
                          className={[
                            'inline-flex items-center gap-1 h-7 px-2 rounded-md border text-[11px] cursor-pointer',
                            'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700',
                            selected
                              ? `border-stone-800 bg-stone-50 font-medium text-stone-900 ring-1 ${opt.ring}`
                              : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300',
                          ].join(' ')}
                        >
                          <span
                            className={`h-3 w-3 rounded-full border ${opt.swatch}`}
                            aria-hidden="true"
                          />
                          <span className="hidden sm:inline">{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor={`edit-notes-${task.id}`}
                    className="block text-xs font-medium text-stone-700"
                  >
                    Notes
                  </label>
                  <textarea
                    id={`edit-notes-${task.id}`}
                    rows={2}
                    value={draftNotes}
                    onChange={(e) => {
                      setDraftNotes(e.target.value);
                      if (editError) setEditError(null);
                    }}
                    maxLength={VALIDATION_LIMITS.TASK_NOTES_MAX_LENGTH}
                    disabled={savingEdit}
                    placeholder="Optional details, links, or booking numbers..."
                    className="block w-full rounded-md border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-blue-700 resize-y"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center gap-1.5">
              <button
                type="submit"
                disabled={savingEdit}
                className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-blue-700 text-white text-xs font-medium hover:bg-blue-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 disabled:opacity-60 cursor-pointer"
              >
                {savingEdit ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>Save</span>
              </button>
              <button
                type="button"
                onClick={cancelEdit}
                disabled={savingEdit}
                className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-stone-200 bg-white text-stone-700 text-xs font-medium hover:bg-stone-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Cancel</span>
              </button>
            </div>

            {editError && (
              <p role="alert" className="text-xs text-red-700">
                {editError}
              </p>
            )}
          </form>
        ) : (
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0 space-y-1">
              <button
                type="button"
                onClick={handleToggle}
                disabled={toggling || deleting}
                className="text-left w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-sm cursor-pointer"
              >
                <span
                  className={[
                    'block text-sm leading-relaxed break-words',
                    task.completed ? 'line-through text-stone-500' : 'text-stone-900',
                  ].join(' ')}
                >
                  {task.text}
                </span>
                <span className="sr-only">
                  {task.completed ? ' (Completed)' : ' (Open)'}
                </span>
              </button>

              {(listLink || dueLabel || priorityMeta || hasNotes || (task.color && task.color !== 'default')) && (
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-stone-600">
                  {task.color && task.color !== 'default' && (
                    <span className="inline-flex items-center gap-1 text-stone-600">
                      <span
                        className={`inline-block h-2 w-2 rounded-full ${colorOption.dot}`}
                        aria-hidden="true"
                      />
                      <span className="sr-only">{colorOption.label}</span>
                    </span>
                  )}

                  {listLink && (
                    <Link
                      to={`/lists/${listLink.id}`}
                      className="font-medium text-stone-700 hover:text-blue-700 hover:underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-xs"
                    >
                      {listLink.name}
                    </Link>
                  )}

                  {dueLabel && (
                    <>
                      {listLink && (
                        <span aria-hidden="true" className="text-stone-300">
                          ·
                        </span>
                      )}
                      <span
                        className={[
                          'font-mono-tabular',
                          dueBucket === 'overdue'
                            ? 'text-red-700 font-medium'
                            : dueBucket === 'today'
                              ? 'text-blue-700 font-medium'
                              : 'text-stone-600',
                        ].join(' ')}
                      >
                        {dueBucket === 'overdue' ? `Overdue · ${dueLabel}` : `Due ${dueLabel}`}
                      </span>
                    </>
                  )}

                  {priorityMeta && (
                    <>
                      {(listLink || dueLabel) && (
                        <span aria-hidden="true" className="text-stone-300">
                          ·
                        </span>
                      )}
                      <span className={task.completed ? 'text-stone-500' : priorityMeta.textClass}>
                        {priorityMeta.label}
                      </span>
                    </>
                  )}

                  {hasNotes && (
                    <>
                      {(listLink || dueLabel || priorityMeta) && (
                        <span aria-hidden="true" className="text-stone-300">
                          ·
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setNotesExpanded((prev) => !prev)}
                        aria-expanded={notesExpanded}
                        className="inline-flex items-center gap-1 text-stone-600 hover:text-stone-900 underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-xs cursor-pointer"
                      >
                        <StickyNote className="w-3 h-3" aria-hidden="true" />
                        <span>{notesExpanded ? 'Hide note' : 'View note'}</span>
                      </button>
                    </>
                  )}
                </div>
              )}

              {hasNotes && notesExpanded && (
                <p className="mt-1.5 rounded-lg bg-white/80 border border-stone-200/80 px-3 py-2 text-xs text-stone-700 whitespace-pre-wrap break-words leading-relaxed">
                  {task.notes}
                </p>
              )}
            </div>

            <div className="flex items-center gap-0.5 shrink-0 -mr-1">
              {task.dueDate && (
                <button
                  type="button"
                  onClick={handleExportIcs}
                  title="Export to calendar (.ics)"
                  aria-label={`Export "${task.text}" to calendar`}
                  className="h-10 w-10 sm:h-8 sm:w-8 inline-flex items-center justify-center rounded-lg text-stone-600 hover:text-blue-700 hover:bg-blue-50/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 transition-colors cursor-pointer"
                >
                  <CalendarPlus className="w-4 h-4 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setEditing(true)}
                disabled={deleting || toggling}
                aria-label={`Edit "${task.text}"`}
                className="h-10 w-10 sm:h-8 sm:w-8 inline-flex items-center justify-center rounded-lg text-stone-600 hover:text-stone-900 hover:bg-stone-100/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 transition-colors cursor-pointer"
              >
                <Pencil className="w-4 h-4 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting || toggling}
                aria-label={`Delete "${task.text}"`}
                className="h-10 w-10 sm:h-8 sm:w-8 inline-flex items-center justify-center rounded-lg text-stone-600 hover:text-red-700 hover:bg-red-50/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-700 transition-colors cursor-pointer"
              >
                {deleting ? (
                  <Loader2 className="w-4 h-4 sm:w-3.5 sm:h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </li>
  );
}
