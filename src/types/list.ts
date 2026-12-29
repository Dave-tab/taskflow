import type { Timestamp } from 'firebase/firestore';

export type ListRecurrence = 'none' | 'daily' | 'weekly';

export interface TaskList {
  id: string;
  name: string;
  pinned?: boolean;
  recurrence?: ListRecurrence;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface TaskCounts {
  total: number;
  completed: number;
  open: number;
}
