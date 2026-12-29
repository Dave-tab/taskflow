import type { TaskColor, TaskPriority } from '../types/task';
import type { ListRecurrence } from '../types/list';

export interface TaskColorOption {
  value: TaskColor;
  label: string;
  swatch: string;
  rowBg: string;
  rowBgCompleted: string;
  ring: string;
  dot: string;
}

export const TASK_COLOR_OPTIONS: TaskColorOption[] = [
  {
    value: 'default',
    label: 'Default',
    swatch: 'bg-white border-stone-300',
    rowBg: 'bg-white hover:bg-stone-50/50',
    rowBgCompleted: 'bg-stone-50/70',
    ring: 'ring-stone-400',
    dot: 'bg-stone-300',
  },
  {
    value: 'blue',
    label: 'Blue',
    swatch: 'bg-blue-600 border-blue-700',
    rowBg: 'bg-blue-50/55 hover:bg-blue-50/85',
    rowBgCompleted: 'bg-blue-50/25',
    ring: 'ring-blue-600',
    dot: 'bg-blue-600',
  },
  {
    value: 'emerald',
    label: 'Green',
    swatch: 'bg-emerald-600 border-emerald-700',
    rowBg: 'bg-emerald-50/55 hover:bg-emerald-50/85',
    rowBgCompleted: 'bg-emerald-50/25',
    ring: 'ring-emerald-600',
    dot: 'bg-emerald-600',
  },
  {
    value: 'amber',
    label: 'Amber',
    swatch: 'bg-amber-500 border-amber-600',
    rowBg: 'bg-amber-50/60 hover:bg-amber-50/90',
    rowBgCompleted: 'bg-amber-50/25',
    ring: 'ring-amber-600',
    dot: 'bg-amber-500',
  },
  {
    value: 'rose',
    label: 'Rose',
    swatch: 'bg-rose-500 border-rose-600',
    rowBg: 'bg-rose-50/55 hover:bg-rose-50/85',
    rowBgCompleted: 'bg-rose-50/25',
    ring: 'ring-rose-600',
    dot: 'bg-rose-500',
  },
  {
    value: 'violet',
    label: 'Violet',
    swatch: 'bg-violet-600 border-violet-700',
    rowBg: 'bg-violet-50/55 hover:bg-violet-50/85',
    rowBgCompleted: 'bg-violet-50/25',
    ring: 'ring-violet-600',
    dot: 'bg-violet-600',
  },
  {
    value: 'slate',
    label: 'Slate',
    swatch: 'bg-slate-600 border-slate-700',
    rowBg: 'bg-slate-100/70 hover:bg-slate-100',
    rowBgCompleted: 'bg-slate-50/60',
    ring: 'ring-slate-600',
    dot: 'bg-slate-500',
  },
];

export function getTaskColorOption(color?: TaskColor): TaskColorOption {
  return (
    TASK_COLOR_OPTIONS.find((option) => option.value === color) ?? TASK_COLOR_OPTIONS[0]
  );
}

export const PRIORITY_OPTIONS: { value: TaskPriority; label: string; textClass: string }[] = [
  { value: 'low', label: 'Low', textClass: 'text-stone-500' },
  { value: 'medium', label: 'Normal', textClass: 'text-amber-700' },
  { value: 'high', label: 'High priority', textClass: 'text-red-700 font-medium' },
];

export function getPriorityMeta(priority?: TaskPriority) {
  if (!priority || priority === 'low') return null;
  return PRIORITY_OPTIONS.find((p) => p.value === priority) ?? null;
}

export const RECURRENCE_OPTIONS: { value: ListRecurrence; label: string }[] = [
  { value: 'none', label: 'One-time list' },
  { value: 'daily', label: 'Daily checklist' },
  { value: 'weekly', label: 'Weekly checklist' },
];

export function getRecurrenceLabel(recurrence?: ListRecurrence): string | null {
  if (recurrence === 'daily') return 'Daily checklist';
  if (recurrence === 'weekly') return 'Weekly checklist';
  return null;
}
