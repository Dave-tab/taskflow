import React, { useEffect, useRef, useState } from 'react';
import type { TaskList } from '../../types/list';
import type { TaskColor, TaskDraftMeta, TaskPriority } from '../../types/task';
import { getTodayDateKey } from '../../utils/calendar';
import { getFriendlyDatabaseError } from '../../utils/errorMessages';
import { PRIORITY_OPTIONS, TASK_COLOR_OPTIONS } from '../../utils/taskStyles';
import {
  validateDueDate,
  validateTaskNotes,
  validateTaskText,
  VALIDATION_LIMITS,
} from '../../utils/validation';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';

export interface AddReminderModalProps {
  isOpen: boolean;
  onClose: () => void;
  lists: TaskList[];
  onSave: (targetListId: string | null, text: string, meta: TaskDraftMeta) => Promise<void>;
}

export function AddReminderModal({ isOpen, onClose, lists, onSave }: AddReminderModalProps) {
  const [text, setText] = useState('');
  const [selectedListId, setSelectedListId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [includeTime, setIncludeTime] = useState(true);
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [color, setColor] = useState<TaskColor>('blue');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const textInputRef = useRef<HTMLInputElement>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setText('');
      setSelectedListId(lists[0]?.id ?? '');
      setDueDate(`${getTodayDateKey()}T09:00`);
      setIncludeTime(true);
      setPriority('medium');
      setColor('blue');
      setNotes('');
      setError(null);
      window.setTimeout(() => textInputRef.current?.focus(), 30);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, lists]);

  useEffect(() => {
    if (!isOpen || lists.length === 0) return;
    setSelectedListId((prev) =>
      prev && lists.some((list) => list.id === prev) ? prev : lists[0].id
    );
  }, [isOpen, lists]);

  const handleToggleTime = (checked: boolean) => {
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

    const textErr = validateTaskText(text);
    if (textErr) {
      setError(textErr);
      return;
    }

    const trimmedDue = dueDate.trim();
    if (!trimmedDue) {
      setError('Pick a due date so this reminder appears in your schedule.');
      return;
    }
    const dueErr = validateDueDate(trimmedDue);
    if (dueErr) {
      setError(dueErr);
      return;
    }

    const trimmedNotes = notes.trim();
    if (trimmedNotes) {
      const notesErr = validateTaskNotes(trimmedNotes);
      if (notesErr) {
        setError(notesErr);
        return;
      }
    }

    const meta: TaskDraftMeta = {
      dueDate: trimmedDue,
      priority,
      color,
    };
    if (trimmedNotes) meta.notes = trimmedNotes;

    setSubmitting(true);
    setError(null);
    try {
      await onSave(selectedListId || null, text, meta);
      onClose();
    } catch (err) {
      setError(getFriendlyDatabaseError(err, 'Unable to save reminder. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Reminder"
      description="Create a dated task or appointment directly in your schedule."
      preventClose={submitting}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          ref={textInputRef}
          label="Reminder"
          placeholder="e.g., Renew passport, Dentist appointment, Flight check-in"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (error) setError(null);
          }}
          maxLength={VALIDATION_LIMITS.TASK_TEXT_MAX_LENGTH}
          disabled={submitting}
          autoComplete="off"
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="reminder-due" className="block text-sm font-medium text-stone-800">
                Due {includeTime ? 'date & time' : 'date'}
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs text-stone-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeTime}
                  onChange={(e) => handleToggleTime(e.target.checked)}
                  disabled={submitting}
                  className="rounded border-stone-300 text-blue-700 focus:ring-blue-700"
                />
                <span>Time</span>
              </label>
            </div>
            <input
              id="reminder-due"
              type={includeTime ? 'datetime-local' : 'date'}
              value={dueDate}
              onChange={(e) => {
                setDueDate(e.target.value);
                if (error) setError(null);
              }}
              disabled={submitting}
              className="block w-full h-10 rounded-lg border border-stone-200 bg-white px-3 text-xs font-mono-tabular text-stone-900 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reminder-priority" className="block text-sm font-medium text-stone-800">
              Priority
            </label>
            <select
              id="reminder-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              disabled={submitting}
              className="block w-full h-10 rounded-lg border border-stone-200 bg-white px-3 text-sm text-stone-900 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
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
          <label htmlFor="reminder-list" className="block text-sm font-medium text-stone-800">
            Save to list
          </label>
          {lists.length > 0 ? (
            <select
              id="reminder-list"
              value={selectedListId}
              onChange={(e) => setSelectedListId(e.target.value)}
              disabled={submitting}
              className="block w-full h-10 rounded-lg border border-stone-200 bg-white px-3 text-sm text-stone-900 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
            >
              {lists.map((list) => (
                <option key={list.id} value={list.id}>
                  {list.name}
                </option>
              ))}
            </select>
          ) : (
            <p className="text-xs text-stone-600 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2.5">
              A new <span className="font-medium text-stone-900">Upcoming Events</span> list will be
              created automatically for this reminder.
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <span className="block text-sm font-medium text-stone-800">Color</span>
          <div role="radiogroup" aria-label="Reminder color" className="flex flex-wrap gap-1.5">
            {TASK_COLOR_OPTIONS.map((opt) => {
              const selected = color === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={`${opt.label} color`}
                  onClick={() => setColor(opt.value)}
                  disabled={submitting}
                  className={[
                    'inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border text-xs transition-colors cursor-pointer',
                    selected
                      ? `border-stone-800 bg-stone-50 font-medium text-stone-900 ring-1 ${opt.ring}`
                      : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300',
                  ].join(' ')}
                >
                  <span
                    className={`h-3 w-3 rounded-full border ${opt.swatch}`}
                    aria-hidden="true"
                  />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="reminder-notes" className="block text-sm font-medium text-stone-800">
              Quick note (optional)
            </label>
            <span className="text-[11px] font-mono-tabular text-stone-400">
              {notes.length}/{VALIDATION_LIMITS.TASK_NOTES_MAX_LENGTH}
            </span>
          </div>
          <textarea
            id="reminder-notes"
            rows={2}
            value={notes}
            onChange={(e) => {
              setNotes(e.target.value);
              if (error) setError(null);
            }}
            maxLength={VALIDATION_LIMITS.TASK_NOTES_MAX_LENGTH}
            disabled={submitting}
            placeholder="Booking confirmation, address, or details..."
            className="block w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100 resize-y"
          />
        </div>

        {error && (
          <p role="alert" className="text-xs text-red-700">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-3 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Save Reminder
          </Button>
        </div>
      </form>
    </Modal>
  );
}
