import React, { useEffect, useRef, useState } from 'react';
import type { ListRecurrence, TaskList } from '../../types/list';
import { getFriendlyDatabaseError } from '../../utils/errorMessages';
import { RECURRENCE_OPTIONS } from '../../utils/taskStyles';
import { validateListName, VALIDATION_LIMITS } from '../../utils/validation';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';

export interface RenameListModalProps {
  list: TaskList | null;
  onClose: () => void;
  onRename: (listId: string, newName: string, recurrence?: ListRecurrence) => Promise<void>;
}

export function RenameListModal({ list, onClose, onRename }: RenameListModalProps) {
  const [name, setName] = useState('');
  const [recurrence, setRecurrence] = useState<ListRecurrence>('none');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (list) {
      setName(list.name);
      setRecurrence(list.recurrence ?? 'none');
      setError(null);
      window.setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 30);
    }
  }, [list]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!list || submitting) return;

    const validationError = validateListName(name);
    if (validationError) {
      setError(validationError);
      return;
    }

    const currentRecurrence: ListRecurrence = list.recurrence ?? 'none';
    if (name.trim() === list.name && recurrence === currentRecurrence) {
      onClose();
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onRename(list.id, name, recurrence);
      onClose();
    } catch (err) {
      setError(getFriendlyDatabaseError(err, 'Unable to update list. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={Boolean(list)}
      onClose={onClose}
      title="Edit List Settings"
      description="Rename this list or set how often you reuse it as a checklist."
      preventClose={submitting}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <Input
          ref={inputRef}
          label="List name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (error) setError(null);
          }}
          error={error}
          maxLength={VALIDATION_LIMITS.LIST_NAME_MAX_LENGTH}
          disabled={submitting}
          autoComplete="off"
        />

        <div className="space-y-1.5">
          <label
            htmlFor="rename-list-recurrence"
            className="block text-sm font-medium text-stone-800"
          >
            Checklist cadence
          </label>
          <select
            id="rename-list-recurrence"
            value={recurrence}
            onChange={(e) => setRecurrence(e.target.value as ListRecurrence)}
            disabled={submitting}
            className="block w-full h-10 rounded-lg border border-stone-200 bg-white px-3 text-sm text-stone-900 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
          >
            {RECURRENCE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <p className="text-xs text-stone-500">
            Daily or weekly lists can be reset in one tap when you start a new cycle.
          </p>
        </div>

        <div className="flex items-center justify-end gap-3">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Save Changes
          </Button>
        </div>
      </form>
    </Modal>
  );
}
