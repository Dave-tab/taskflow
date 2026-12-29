import type { Timestamp } from 'firebase/firestore';

export type TaskPriority = 'low' | 'medium' | 'high';

export type TaskColor =
  | 'default'
  | 'blue'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'violet'
  | 'slate';

export interface TaskItem {
  id: string;
  text: string;
  completed: boolean;
  dueDate?: string | null;
  priority?: TaskPriority;
  notes?: string;
  color?: TaskColor;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface TaskDraftMeta {
  dueDate?: string | null;
  priority?: TaskPriority;
  notes?: string;
  color?: TaskColor;
}
