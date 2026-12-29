import type { TaskItem } from '../types/task';

export type DueBucket = 'overdue' | 'today' | 'upcoming' | 'none';

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export function getTodayDateKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function getDueDatePart(dueDate?: string | null): string | null {
  if (!dueDate) return null;
  return dueDate.slice(0, 10);
}

export function getDueTimePart(dueDate?: string | null): string | null {
  if (!dueDate || !dueDate.includes('T')) return null;
  return dueDate.slice(11, 16);
}

export function getDueBucket(dueDate?: string | null): DueBucket {
  const datePart = getDueDatePart(dueDate);
  if (!datePart) return 'none';

  const today = getTodayDateKey();
  if (datePart < today) return 'overdue';
  if (datePart === today) {
    const timePart = getDueTimePart(dueDate);
    if (timePart) {
      const [h, m] = timePart.split(':').map(Number);
      const dueTime = new Date();
      dueTime.setHours(h, m, 0, 0);
      if (dueTime.getTime() < Date.now()) {
        return 'overdue';
      }
    }
    return 'today';
  }
  return 'upcoming';
}

export function formatDueDateLabel(dueDate?: string | null): string | null {
  const datePart = getDueDatePart(dueDate);
  if (!datePart) return null;

  const [y, m, d] = datePart.split('-').map(Number);
  if (!y || !m || !d) return null;

  const target = new Date(y, m - 1, d);
  const todayStr = getTodayDateKey();
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = `${tomorrow.getFullYear()}-${pad(tomorrow.getMonth() + 1)}-${pad(
    tomorrow.getDate()
  )}`;
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = `${yesterday.getFullYear()}-${pad(yesterday.getMonth() + 1)}-${pad(
    yesterday.getDate()
  )}`;

  let dayText: string;
  if (datePart === todayStr) {
    dayText = 'Today';
  } else if (datePart === tomorrowStr) {
    dayText = 'Tomorrow';
  } else if (datePart === yesterdayStr) {
    dayText = 'Yesterday';
  } else {
    dayText = target.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: y !== new Date().getFullYear() ? 'numeric' : undefined,
    });
  }

  const timePart = getDueTimePart(dueDate);
  if (!timePart) return dayText;

  const [hh, mm] = timePart.split(':').map(Number);
  const timeDate = new Date(y, m - 1, d, hh, mm);
  const timeText = timeDate.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${dayText}, ${timeText}`;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function formatUtcStamp(date: Date): string {
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T${pad(
    date.getUTCHours()
  )}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;
}

export interface IcsExportOptions {
  calendarName?: string;
  filename?: string;
  reminderMinutes?: number;
}

function buildVEventLines(
  task: TaskItem,
  listName?: string,
  reminderMinutes = 15
): string[] | null {
  const datePart = getDueDatePart(task.dueDate);
  if (!datePart) return null;

  const [y, m, d] = datePart.split('-').map(Number);
  if (!y || !m || !d) return null;

  const timePart = getDueTimePart(task.dueDate);
  const lines = [
    'BEGIN:VEVENT',
    `UID:${task.id}@taskflow.app`,
    `DTSTAMP:${formatUtcStamp(new Date())}`,
    `SUMMARY:${escapeIcsText(task.text)}`,
  ];

  const descParts: string[] = [];
  if (listName) descParts.push(`List: ${listName}`);
  if (task.priority && task.priority !== 'low') descParts.push(`Priority: ${task.priority}`);
  if (task.notes?.trim()) descParts.push(task.notes.trim());
  if (descParts.length > 0) {
    lines.push(`DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`);
  }

  if (timePart) {
    const [hh, mm] = timePart.split(':').map(Number);
    const start = new Date(y, m - 1, d, hh, mm, 0);
    const end = new Date(start.getTime() + 30 * 60 * 1000);
    lines.push(`DTSTART:${formatUtcStamp(start)}`);
    lines.push(`DTEND:${formatUtcStamp(end)}`);
  } else {
    const startStr = `${y}${pad(m)}${pad(d)}`;
    const nextDay = new Date(y, m - 1, d + 1);
    const endStr = `${nextDay.getFullYear()}${pad(nextDay.getMonth() + 1)}${pad(nextDay.getDate())}`;
    lines.push(`DTSTART;VALUE=DATE:${startStr}`);
    lines.push(`DTEND;VALUE=DATE:${endStr}`);
  }

  const clampedMinutes = Math.max(0, Math.min(24 * 60, Math.round(reminderMinutes)));
  const timedTrigger = clampedMinutes === 0 ? 'TRIGGER;RELATED=START:PT0M' : `TRIGGER:-PT${clampedMinutes}M`;

  lines.push('BEGIN:VALARM');
  lines.push('ACTION:DISPLAY');
  lines.push(`DESCRIPTION:${escapeIcsText(task.text)}`);
  // All-day events start at 00:00; +PT9H fires at 9:00 AM on the event day rather than the day before
  lines.push(timePart ? timedTrigger : 'TRIGGER;RELATED=START:PT9H');
  lines.push('END:VALARM');
  lines.push('END:VEVENT');

  return lines;
}

function triggerIcsDownload(ics: string, filename: string): void {
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildTaskIcsContent(
  task: TaskItem,
  listName?: string,
  options?: Pick<IcsExportOptions, 'reminderMinutes'>
): string | null {
  const eventLines = buildVEventLines(task, listName, options?.reminderMinutes);
  if (!eventLines) return null;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TaskFlow//Personal Task Manager//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...eventLines,
    'END:VCALENDAR',
  ].join('\r\n');
}

export function downloadTaskIcs(
  task: TaskItem,
  listName?: string,
  options?: Pick<IcsExportOptions, 'reminderMinutes'>
): boolean {
  const ics = buildTaskIcsContent(task, listName, options);
  if (!ics) return false;

  const safeSlug = task.text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);

  triggerIcsDownload(ics, `${safeSlug || 'taskflow-reminder'}.ics`);
  return true;
}

export function buildScheduleIcsContent(
  entries: { task: TaskItem; listName?: string }[],
  options?: Omit<IcsExportOptions, 'filename'>
): string | null {
  const events: string[] = [];
  entries.forEach(({ task, listName }) => {
    const lines = buildVEventLines(task, listName, options?.reminderMinutes);
    if (lines) events.push(...lines);
  });

  if (events.length === 0) return null;

  const calendarName = (options?.calendarName?.trim() || 'TaskFlow Personal Schedule').slice(0, 80);

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TaskFlow//Personal Task Manager//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(calendarName)}`,
    ...events,
    'END:VCALENDAR',
  ].join('\r\n');
}

export function downloadScheduleIcs(
  entries: { task: TaskItem; listName?: string }[],
  options?: IcsExportOptions
): boolean {
  const ics = buildScheduleIcsContent(entries, options);
  if (!ics) return false;

  const filename = options?.filename?.trim() || `taskflow-schedule-${getTodayDateKey()}.ics`;
  triggerIcsDownload(ics, filename.endsWith('.ics') ? filename : `${filename}.ics`);
  return true;
}
