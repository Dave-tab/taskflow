import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { TaskList } from '../types/list';
import type { TaskDraftMeta, TaskItem } from '../types/task';
import { isValidFirestoreId, sanitizeText, VALIDATION_LIMITS } from '../utils/validation';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreError';

export interface ScheduledTaskEntry {
  task: TaskItem;
  listId: string;
  listName: string;
}

export function subscribeToTasks(
  uid: string,
  listId: string,
  onData: (tasks: TaskItem[]) => void,
  onError: (error: unknown) => void
): Unsubscribe {
  const path = `users/${uid}/lists/${listId}/items`;
  if (!isValidFirestoreId(uid) || !isValidFirestoreId(listId)) {
    onData([]);
    return () => {};
  }

  const q = query(
    collection(db, 'users', uid, 'lists', listId, 'items'),
    orderBy('createdAt', 'asc'),
    limit(500)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const tasks: TaskItem[] = snapshot.docs.map((docSnap) => ({
        ...(docSnap.data() as Omit<TaskItem, 'id'>),
        id: docSnap.id,
      }));
      onData(tasks);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrappedError) {
        onError(wrappedError);
      }
    }
  );
}

export async function fetchScheduledTasksForUser(
  uid: string,
  lists: TaskList[]
): Promise<ScheduledTaskEntry[]> {
  if (lists.length === 0) return [];

  const results = await Promise.all(
    lists.map(async (list) => {
      const path = `users/${uid}/lists/${list.id}/items`;
      try {
        const snap = await getDocs(
          query(collection(db, 'users', uid, 'lists', list.id, 'items'), limit(250))
        );
        const entries: ScheduledTaskEntry[] = [];
        snap.docs.forEach((docSnap) => {
          const task: TaskItem = {
            ...(docSnap.data() as Omit<TaskItem, 'id'>),
            id: docSnap.id,
          };
          if (task.dueDate) {
            entries.push({ task, listId: list.id, listName: list.name });
          }
        });
        return entries;
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    })
  );

  return results
    .flat()
    .sort((a, b) => (a.task.dueDate ?? '').localeCompare(b.task.dueDate ?? ''));
}

export async function createTask(
  uid: string,
  listId: string,
  text: string,
  meta?: TaskDraftMeta
): Promise<string> {
  const cleanText = sanitizeText(text, VALIDATION_LIMITS.TASK_TEXT_MAX_LENGTH);
  if (!cleanText) {
    throw new Error('Task description cannot be empty.');
  }

  const itemRef = doc(collection(db, 'users', uid, 'lists', listId, 'items'));
  const listRef = doc(db, 'users', uid, 'lists', listId);
  const path = `users/${uid}/lists/${listId}/items/${itemRef.id}`;

  const payload: Record<string, unknown> = {
    id: itemRef.id,
    text: cleanText,
    completed: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (meta?.dueDate) payload.dueDate = meta.dueDate;
  if (meta?.priority && meta.priority !== 'low') payload.priority = meta.priority;
  if (meta?.notes?.trim()) {
    payload.notes = sanitizeText(meta.notes, VALIDATION_LIMITS.TASK_NOTES_MAX_LENGTH);
  }
  if (meta?.color && meta.color !== 'default') payload.color = meta.color;

  try {
    const batch = writeBatch(db);
    batch.set(itemRef, payload);
    batch.update(listRef, {
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return itemRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTaskDetails(
  uid: string,
  listId: string,
  taskId: string,
  text: string,
  meta: TaskDraftMeta
): Promise<void> {
  const cleanText = sanitizeText(text, VALIDATION_LIMITS.TASK_TEXT_MAX_LENGTH);
  if (!cleanText) {
    throw new Error('Task description cannot be empty.');
  }

  const itemRef = doc(db, 'users', uid, 'lists', listId, 'items', taskId);
  const listRef = doc(db, 'users', uid, 'lists', listId);
  const path = `users/${uid}/lists/${listId}/items/${taskId}`;

  const payload: Record<string, unknown> = {
    text: cleanText,
    updatedAt: serverTimestamp(),
  };

  if (meta.dueDate !== undefined) {
    payload.dueDate = meta.dueDate ? meta.dueDate : null;
  }
  if (meta.priority !== undefined) {
    payload.priority = meta.priority;
  }
  if (meta.notes !== undefined) {
    payload.notes = sanitizeText(meta.notes, VALIDATION_LIMITS.TASK_NOTES_MAX_LENGTH);
  }
  if (meta.color !== undefined) {
    payload.color = meta.color;
  }

  try {
    const batch = writeBatch(db);
    batch.update(itemRef, payload);
    batch.update(listRef, {
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateTaskText(
  uid: string,
  listId: string,
  taskId: string,
  text: string
): Promise<void> {
  return updateTaskDetails(uid, listId, taskId, text, {});
}

export async function toggleTaskCompletion(
  uid: string,
  listId: string,
  taskId: string,
  completed: boolean
): Promise<void> {
  const itemRef = doc(db, 'users', uid, 'lists', listId, 'items', taskId);
  const listRef = doc(db, 'users', uid, 'lists', listId);
  const path = `users/${uid}/lists/${listId}/items/${taskId}`;

  try {
    const batch = writeBatch(db);
    batch.update(itemRef, {
      completed,
      updatedAt: serverTimestamp(),
    });
    batch.update(listRef, {
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTask(uid: string, listId: string, taskId: string): Promise<void> {
  const itemRef = doc(db, 'users', uid, 'lists', listId, 'items', taskId);
  const listRef = doc(db, 'users', uid, 'lists', listId);
  const path = `users/${uid}/lists/${listId}/items/${taskId}`;

  try {
    const batch = writeBatch(db);
    batch.delete(itemRef);
    batch.update(listRef, {
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteTasks(
  uid: string,
  listId: string,
  taskIds: string[]
): Promise<void> {
  if (taskIds.length === 0) return;

  const listRef = doc(db, 'users', uid, 'lists', listId);
  const path = `users/${uid}/lists/${listId}/items`;
  const chunkSize = 450;

  try {
    for (let i = 0; i < taskIds.length; i += chunkSize) {
      const chunk = taskIds.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      chunk.forEach((taskId) => {
        batch.delete(doc(db, 'users', uid, 'lists', listId, 'items', taskId));
      });
      if (i + chunkSize >= taskIds.length) {
        batch.update(listRef, {
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
