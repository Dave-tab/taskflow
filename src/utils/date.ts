import type { Timestamp } from 'firebase/firestore';

export function formatRelativeOrDate(timestamp: Timestamp | null | undefined): string {
  if (!timestamp || typeof timestamp.toDate !== 'function') {
    return 'Just now';
  }

  const date = timestamp.toDate();
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMinutes = Math.floor(diffMs / 60_000);
  const diffHours = Math.floor(diffMs / 3_600_000);
  const diffDays = Math.floor(diffMs / 86_400_000);

  if (diffMinutes < 1) {
    return 'Updated just now';
  }
  if (diffMinutes < 60) {
    return `Updated ${diffMinutes}m ago`;
  }
  if (diffHours < 24) {
    return `Updated ${diffHours}h ago`;
  }
  if (diffDays === 1) {
    return 'Updated yesterday';
  }
  if (diffDays < 7) {
    return `Updated ${diffDays}d ago`;
  }

  return `Updated ${date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  })}`;
}
