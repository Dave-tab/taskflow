import React, { useEffect, useRef, useState } from 'react';
import { LIST_TEMPLATES, type ListTemplate } from '../../data/listTemplates';
import type { ListRecurrence } from '../../types/list';
import { getFriendlyDatabaseError } from '../../utils/errorMessages';
import { RECURRENCE_OPTIONS } from '../../utils/taskStyles';
import { validateListName, VALIDATION_LIMITS } from '../../utils/validation';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';

export interface CreateListModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (
    name: string,
    starterTasks: string[],
    options?: { recurrence?: ListRecurrence }
  ) => Promise<string>;
}

export function CreateListModal({ isOpen, onClose, onCreate }: CreateListModalProps) {
  const [name, setName] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('blank');
  const [recurrence, setRecurrence] = useState<ListRecurrence>('none');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedTemplate: ListTemplate =
    LIST_TEMPLATES.find((template) => template.id === selectedTemplateId) ?? LIST_TEMPLATES[0];

  useEffect(() => {
    if (isOpen) {
      setName('');
      setSelectedTemplateId('blank');
      setRecurrence('none');
      setError(null);
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [isOpen]);

  const handleSelectTemplate = (template: ListTemplate) => {
    const previousDefault = selectedTemplate.defaultName;
    setSelectedTemplateId(template.id);
    if (!name.trim() || name === previousDefault) {
      setName(template.defaultName);
    }
    if (template.id === 'daily') {
      setRecurrence('daily');
    } else if (template.id === 'weekly') {
      setRecurrence('weekly');
    } else if (recurrence === 'daily' || recurrence === 'weekly') {
      setRecurrence('none');
    }
    if (error) setError(null);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;

    const validationError = validateListName(name);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onCreate(name, selectedTemplate.starterTasks, { recurrence });
      onClose();
    } catch (err) {
      setError(getFriendlyDatabaseError(err, 'Unable to create list. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create New List"
      description="Start fresh or pick a reusable checklist template."
      preventClose={submitting}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div className="space-y-2">
          <p className="text-sm font-medium text-stone-800">Starter template</p>
          <div
            role="radiogroup"
            aria-label="Starter template"
            className="grid grid-cols-1 gap-1.5 max-h-44 overflow-y-auto pr-0.5"
          >
            {LIST_TEMPLATES.map((template) => {
              const active = template.id === selectedTemplateId;
              return (
                <button
                  key={template.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => handleSelectTemplate(template)}
                  disabled={submitting}
                  className={[
                    'w-full text-left rounded-lg border px-3 py-2.5 transition-colors cursor-pointer',
                    'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700',
                    active
                      ? 'border-blue-700 bg-blue-50/50 text-stone-900'
                      : 'border-stone-200 bg-white hover:bg-stone-50 text-stone-800',
                  ].join(' ')}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">{template.label}</span>
                    {template.starterTasks.length > 0 && (
                      <span className="text-xs font-mono-tabular text-stone-500">
                        {template.starterTasks.length} items
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-stone-500 mt-0.5">{template.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        <Input
          ref={inputRef}
          label="List name"
          placeholder="e.g., Weekly Priorities, Trip Packing, Study Plan"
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
          <label htmlFor="create-list-recurrence" className="block text-sm font-medium text-stone-800">
            Checklist cadence
          </label>
          <select
            id="create-list-recurrence"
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
            Mark daily or weekly for routines you reset and reuse.
          </p>
        </div>

        <div className="flex items-center justify-end gap-3">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Create List
          </Button>
        </div>
      </form>
    </Modal>
  );
}
