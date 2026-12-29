import {
  collection,
  doc,
  getCountFromServer,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { ListRecurrence, TaskCounts, TaskList } from '../types/list';
import type { TaskItem } from '../types/task';
import { isValidFirestoreId, sanitizeText, VALIDATION_LIMITS } from '../utils/validation';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreError';

export function subscribeToLists(
  uid: string,
  onData: (lists: TaskList[]) => void,
  onError: (error: unknown) => void
): Unsubscribe {
  const path = `users/${uid}/lists`;
  const q = query(
    collection(db, 'users', uid, 'lists'),
    orderBy('updatedAt', 'desc'),
    limit(100)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const lists: TaskList[] = snapshot.docs.map((docSnap) => ({
        ...(docSnap.data() as Omit<TaskList, 'id'>),
        id: docSnap.id,
      }));
      onData(lists);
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

export function subscribeToList(
  uid: string,
  listId: string,
  onData: (list: TaskList | null) => void,
  onError: (error: unknown) => void
): Unsubscribe {
  const path = `users/${uid}/lists/${listId}`;
  if (!isValidFirestoreId(uid) || !isValidFirestoreId(listId)) {
    onData(null);
    return () => {};
  }

  return onSnapshot(
    doc(db, 'users', uid, 'lists', listId),
    (docSnap) => {
      if (!docSnap.exists()) {
        onData(null);
        return;
      }
      onData({
        ...(docSnap.data() as Omit<TaskList, 'id'>),
        id: docSnap.id,
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrappedError) {
        onError(wrappedError);
      }
    }
  );
}

export async function fetchListTaskCounts(uid: string, listId: string): Promise<TaskCounts> {
  const path = `users/${uid}/lists/${listId}/items`;
  try {
    const itemsCol = collection(db, 'users', uid, 'lists', listId, 'items');
    const [totalSnap, completedSnap] = await Promise.all([
      getCountFromServer(itemsCol),
      getCountFromServer(query(itemsCol, where('completed', '==', true))),
    ]);

    const total = totalSnap.data().count;
    const completed = completedSnap.data().count;
    return {
      total,
      completed,
      open: Math.max(0, total - completed),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createList(
  uid: string,
  name: string,
  options?: { recurrence?: ListRecurrence; pinned?: boolean }
): Promise<string> {
  const cleanName = sanitizeText(name, VALIDATION_LIMITS.LIST_NAME_MAX_LENGTH);
  if (!cleanName) {
    throw new Error('List name cannot be empty.');
  }

  const listRef = doc(collection(db, 'users', uid, 'lists'));
  const path = `users/${uid}/lists/${listRef.id}`;
  const payload: Record<string, unknown> = {
    id: listRef.id,
    name: cleanName,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (options?.recurrence && options.recurrence !== 'none') {
    payload.recurrence = options.recurrence;
  }
  if (options?.pinned) {
    payload.pinned = true;
  }

  try {
    await setDoc(listRef, payload);
    return listRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createListWithTasks(
  uid: string,
  name: string,
  starterTasks: string[] = [],
  options?: { recurrence?: ListRecurrence; pinned?: boolean }
): Promise<string> {
  const listId = await createList(uid, name, options);
  const cleanedTasks = starterTasks
    .map((task) => sanitizeText(task, VALIDATION_LIMITS.TASK_TEXT_MAX_LENGTH))
    .filter(Boolean)
    .slice(0, 50);

  if (cleanedTasks.length === 0) {
    return listId;
  }

  // Commit starter items in a follow-up batch so firestore.rules exists() sees the created parent list
  const path = `users/${uid}/lists/${listId}/items`;
  try {
    const batch = writeBatch(db);
    const itemsCol = collection(db, 'users', uid, 'lists', listId, 'items');
    cleanedTasks.forEach((text) => {
      const itemRef = doc(itemsCol);
      batch.set(itemRef, {
        id: itemRef.id,
        text,
        completed: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    batch.update(doc(db, 'users', uid, 'lists', listId), {
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return listId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function duplicateList(uid: string, sourceList: TaskList): Promise<string> {
  const suffix = ' (Copy)';
  const baseName = sourceList.name
    .trim()
    .slice(0, VALIDATION_LIMITS.LIST_NAME_MAX_LENGTH - suffix.length)
    .trimEnd();
  const copyName = `${baseName || 'Untitled list'}${suffix}`;

  const sourceItemsCol = collection(db, 'users', uid, 'lists', sourceList.id, 'items');
  let sourceItems: TaskItem[] = [];
  try {
    const snap = await getDocs(query(sourceItemsCol, orderBy('createdAt', 'asc'), limit(450)));
    sourceItems = snap.docs.map((docSnap) => ({
      ...(docSnap.data() as Omit<TaskItem, 'id'>),
      id: docSnap.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/lists/${sourceList.id}/items`);
  }

  const newListId = await createList(uid, copyName, {
    recurrence: sourceList.recurrence && sourceList.recurrence !== 'none' ? sourceList.recurrence : undefined,
  });

  if (sourceItems.length === 0) {
    return newListId;
  }

  const targetPath = `users/${uid}/lists/${newListId}/items`;
  try {
    const batch = writeBatch(db);
    const targetItemsCol = collection(db, 'users', uid, 'lists', newListId, 'items');

    sourceItems.forEach((item) => {
      const newRef = doc(targetItemsCol);
      const itemPayload: Record<string, unknown> = {
        id: newRef.id,
        text: sanitizeText(item.text, VALIDATION_LIMITS.TASK_TEXT_MAX_LENGTH),
        completed: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (item.dueDate) itemPayload.dueDate = item.dueDate;
      if (item.priority && item.priority !== 'low') itemPayload.priority = item.priority;
      if (item.notes?.trim()) {
        itemPayload.notes = sanitizeText(item.notes, VALIDATION_LIMITS.TASK_NOTES_MAX_LENGTH);
      }
      if (item.color && item.color !== 'default') itemPayload.color = item.color;
      batch.set(newRef, itemPayload);
    });

    batch.update(doc(db, 'users', uid, 'lists', newListId), {
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return newListId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, targetPath);
  }
}

export async function renameList(
  uid: string,
  listId: string,
  newName: string,
  recurrence?: ListRecurrence
): Promise<void> {
  const cleanName = sanitizeText(newName, VALIDATION_LIMITS.LIST_NAME_MAX_LENGTH);
  if (!cleanName) {
    throw new Error('List name cannot be empty.');
  }

  const path = `users/${uid}/lists/${listId}`;
  const payload: Record<string, unknown> = {
    name: cleanName,
    updatedAt: serverTimestamp(),
  };
  if (recurrence) {
    payload.recurrence = recurrence;
  }

  try {
    await updateDoc(doc(db, 'users', uid, 'lists', listId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleListPinned(
  uid: string,
  listId: string,
  pinned: boolean
): Promise<void> {
  const path = `users/${uid}/lists/${listId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'lists', listId), {
      pinned,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function resetChecklist(uid: string, listId: string, taskIds: string[]): Promise<void> {
  if (taskIds.length === 0) return;

  const listRef = doc(db, 'users', uid, 'lists', listId);
  const path = `users/${uid}/lists/${listId}/items`;
  const chunkSize = 450;

  try {
    for (let i = 0; i < taskIds.length; i += chunkSize) {
      const chunk = taskIds.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      chunk.forEach((taskId) => {
        batch.update(doc(db, 'users', uid, 'lists', listId, 'items', taskId), {
          completed: false,
          updatedAt: serverTimestamp(),
        });
      });
      if (i + chunkSize >= taskIds.length) {
        batch.update(listRef, { updatedAt: serverTimestamp() });
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteListWithItems(uid: string, listId: string): Promise<void> {
  const path = `users/${uid}/lists/${listId}`;
  try {
    const itemsCol = collection(db, 'users', uid, 'lists', listId, 'items');

    // Delete nested items in batches of <= 450 so large lists never leave orphaned documents
    while (true) {
      const snap = await getDocs(query(itemsCol, limit(450)));
      if (snap.empty) {
        break;
      }

      const batch = writeBatch(db);
      snap.docs.forEach((itemDoc) => {
        batch.delete(itemDoc.ref);
      });

      // If fewer than 450 items remain, delete the parent list document in the same final batch
      if (snap.size < 450) {
        batch.delete(doc(db, 'users', uid, 'lists', listId));
        await batch.commit();
        return;
      }

      await batch.commit();
    }

    // List had zero items: delete the list document directly
    const batch = writeBatch(db);
    batch.delete(doc(db, 'users', uid, 'lists', listId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
