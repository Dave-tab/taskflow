import React, { forwardRef, useEffect, useState } from 'react';
import { AlertCircle, ChevronDown, ChevronUp, Plus, SlidersHorizontal, X } from 'lucide-react';
import type { TaskColor, TaskDraftMeta, TaskPriority } from '../../types/task';
import { getFriendlyDatabaseError } from '../../utils/errorMessages';
import { getTaskColorOption, PRIORITY_OPTIONS, TASK_COLOR_OPTIONS } from '../../utils/taskStyles';
import {
  validateDueDate,
  validateTaskNotes,
  validateTaskText,
  VALIDATION_LIMITS,
} from '../../utils/validation';
import { Button } from '../common/Button';

export interface AddTaskFormProps {
  onAdd: (text: string, meta?: TaskDraftMeta) => Promise<void>;
}

export const AddTaskForm = forwardRef<HTMLInputElement, AddTaskFormProps>(
  function AddTaskForm({ onAdd }, ref) {
    const [text, setText] = useState('');
    const [showOptions, setShowOptions] = useState(false);
    const [color, setColor] = useState<TaskColor>('default');
    const [dueDate, setDueDate] = useState('');
    const [includeTime, setIncludeTime] = useState(false);
    const [priority, setPriority] = useState<TaskPriority>('low');
    const [notes, setNotes] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [showShortcutHint, setShowShortcutHint] = useState(false);

    useEffect(() => {
      if (typeof window === 'undefined' || !window.matchMedia) return;
      const mq = window.matchMedia('(min-width: 640px) and (pointer: fine)');
      const update = () => setShowShortcutHint(mq.matches);
      update();
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }, []);

    const hasCustomOptions =
      color !== 'default' || Boolean(dueDate) || priority !== 'low' || Boolean(notes.trim());

    const activeColorOption = getTaskColorOption(color);

    const resetOptions = () => {
      setColor('default');
      setDueDate('');
      setIncludeTime(false);
      setPriority('low');
      setNotes('');
    };

    const handleToggleIncludeTime = (checked: boolean) => {
      setIncludeTime(checked);
      if (!dueDate) return;
      if (checked && !dueDate.includes('T')) {
        setDueDate(`${dueDate.slice(0, 10)}T09:00`);
      } else if (!checked && dueDate.includes('T')) {
        setDueDate(dueDate.slice(0, 10));
      }
    };

    const handleSubmit = async (event: React.FormEvent) => {
      event.preventDefault();
      if (submitting) return;

      const textError = validateTaskText(text);
      if (textError) {
        setError(textError);
        return;
      }

      const trimmedDue = dueDate.trim();
      if (trimmedDue) {
        const dueError = validateDueDate(trimmedDue);
        if (dueError) {
          setError(dueError);
          setShowOptions(true);
          return;
        }
      }

      const trimmedNotes = notes.trim();
      if (trimmedNotes) {
        const notesError = validateTaskNotes(trimmedNotes);
        if (notesError) {
          setError(notesError);
          setShowOptions(true);
          return;
        }
      }

      const meta: TaskDraftMeta = {};
      if (color !== 'default') meta.color = color;
      if (trimmedDue) meta.dueDate = trimmedDue;
      if (priority !== 'low') meta.priority = priority;
      if (trimmedNotes) meta.notes = trimmedNotes;

      setSubmitting(true);
      setError(null);
      try {
        await onAdd(text, Object.keys(meta).length > 0 ? meta : undefined);
        setText('');
        resetOptions();
      } catch (err) {
        setError(getFriendlyDatabaseError(err, 'Unable to add task. Please try again.'));
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <form onSubmit={handleSubmit} noValidate className="space-y-2.5">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="flex-1">
            <label htmlFor="new-task-input" className="sr-only">
              New task description
            </label>
            <input
              ref={ref}
              id="new-task-input"
              type="text"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (error) setError(null);
              }}
              placeholder={showShortcutHint ? 'Add a new task... (press n to focus)' : 'Add a new task...'}
              maxLength={VALIDATION_LIMITS.TASK_TEXT_MAX_LENGTH}
              disabled={submitting}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'new-task-error' : undefined}
              className={[
                'block w-full h-11 rounded-lg px-4 text-sm text-stone-900 placeholder:text-stone-400',
                'border transition-colors duration-150 focus:outline-none focus:ring-2',
                color === 'default' ? 'bg-white' : activeColorOption.rowBg.split(' ')[0],
                error
                  ? 'border-red-500 focus:border-red-600 focus:ring-red-200'
                  : 'border-stone-200 hover:border-stone-300 focus:border-blue-700 focus:ring-blue-100',
                'disabled:bg-stone-100 disabled:text-stone-500',
              ].join(' ')}
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowOptions((prev) => !prev)}
              aria-expanded={showOptions}
              aria-controls="new-task-options"
              className={[
                'inline-flex items-center gap-1.5 h-11 px-3 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700',
                showOptions || hasCustomOptions
                  ? 'border-blue-200 bg-blue-50/60 text-blue-800 hover:bg-blue-50'
                  : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50',
              ].join(' ')}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Details</span>
              {showOptions ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>

            <Button
              type="submit"
              size="lg"
              loading={submitting}
              leftIcon={<Plus className="w-4 h-4" aria-hidden="true" />}
            >
              Add Task
            </Button>
          </div>
        </div>

        {/* Compact summary of active options when collapsed */}
        {!showOptions && hasCustomOptions && (
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-stone-600 px-1">
            {color !== 'default' && (
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={`inline-block h-2.5 w-2.5 rounded-full ${activeColorOption.dot}`}
                  aria-hidden="true"
                />
                <span>{activeColorOption.label}</span>
              </span>
            )}
            {dueDate && (
              <span className="font-mono-tabular">Due {dueDate.replace('T', ' ')}</span>
            )}
            {priority !== 'low' && (
              <span>{priority === 'high' ? 'High priority' : 'Normal priority'}</span>
            )}
            {notes.trim() && <span>Note attached</span>}
            <button
              type="button"
              onClick={resetOptions}
              className="text-stone-500 hover:text-stone-800 underline underline-offset-2 cursor-pointer"
            >
              Clear
            </button>
          </div>
        )}

        {showOptions && (
          <div
            id="new-task-options"
            className="rounded-xl border border-stone-200 bg-white p-4 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Due date/time */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="new-task-due"
                    className="block text-xs font-medium text-stone-700"
                  >
                    Due date {includeTime ? '& time' : '(optional)'}
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs text-stone-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeTime}
                      onChange={(e) => handleToggleIncludeTime(e.target.checked)}
                      disabled={submitting}
                      className="rounded border-stone-300 text-blue-700 focus:ring-blue-700"
                    />
                    <span>Add time</span>
                  </label>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    id="new-task-due"
                    type={includeTime ? 'datetime-local' : 'date'}
                    value={dueDate}
                    onChange={(e) => {
                      setDueDate(e.target.value);
                      if (error) setError(null);
                    }}
                    disabled={submitting}
                    className="flex-1 h-9 rounded-lg border border-stone-200 bg-white px-2.5 text-xs font-mono-tabular text-stone-900 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                  />
                  {dueDate && (
                    <button
                      type="button"
                      onClick={() => setDueDate('')}
                      aria-label="Clear due date"
                      className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-stone-200 text-stone-500 hover:text-stone-900 hover:bg-stone-50 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              {/* Priority */}
              <div className="space-y-1.5">
                <label
                  htmlFor="new-task-priority"
                  className="block text-xs font-medium text-stone-700"
                >
                  Priority
                </label>
                <select
                  id="new-task-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                  disabled={submitting}
                  className="block w-full h-9 rounded-lg border border-stone-200 bg-white px-2.5 text-xs text-stone-900 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                >
                  {PRIORITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Color picker */}
            <div className="space-y-2">
              <span className="block text-xs font-medium text-stone-700">Task color</span>
              <div
                role="radiogroup"
                aria-label="Task color"
                className="flex flex-wrap items-center gap-2"
              >
                {TASK_COLOR_OPTIONS.map((option) => {
                  const selected = color === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      aria-label={`${option.label} color`}
                      title={option.label}
                      onClick={() => setColor(option.value)}
                      disabled={submitting}
                      className={[
                        'inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border text-xs transition-colors cursor-pointer',
                        'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700',
                        selected
                          ? `border-stone-800 bg-stone-50 font-medium text-stone-900 ring-1 ${option.ring}`
                          : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300',
                      ].join(' ')}
                    >
                      <span
                        className={`h-3.5 w-3.5 rounded-full border ${option.swatch}`}
                        aria-hidden="true"
                      />
                      <span>{option.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="new-task-notes"
                  className="block text-xs font-medium text-stone-700"
                >
                  Quick note (optional)
                </label>
                <span className="text-[11px] font-mono-tabular text-stone-400">
                  {notes.length}/{VALIDATION_LIMITS.TASK_NOTES_MAX_LENGTH}
                </span>
              </div>
              <textarea
                id="new-task-notes"
                rows={2}
                value={notes}
                onChange={(e) => {
                  setNotes(e.target.value);
                  if (error) setError(null);
                }}
                maxLength={VALIDATION_LIMITS.TASK_NOTES_MAX_LENGTH}
                disabled={submitting}
                placeholder="Booking confirmation, address, link, or reminder details..."
                className="block w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100 resize-y"
              />
            </div>
          </div>
        )}

        {error && (
          <p
            id="new-task-error"
            role="alert"
            className="flex items-center gap-1.5 text-xs text-red-700"
          >
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </p>
        )}
      </form>
    );
  }
);
