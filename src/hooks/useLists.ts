import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import {
  createListWithTasks,
  deleteListWithItems,
  duplicateList,
  fetchListTaskCounts,
  renameList,
  resetChecklist,
  subscribeToLists,
  toggleListPinned,
} from '../services/listService';
import type { ListRecurrence, TaskCounts, TaskList } from '../types/list';
import { getFriendlyDatabaseError } from '../utils/errorMessages';
import { useAuth } from './useAuth';

export function useLists(enabled = true) {
  const { user, authReady } = useAuth();
  const uid = user?.uid ?? null;

  const [rawLists, setRawLists] = useState<TaskList[]>([]);
  const listsRef = useRef<TaskList[]>([]);
  const countsRequestIdRef = useRef(0);
  const [countsByListId, setCountsByListId] = useState<Record<string, TaskCounts>>({});
  const [loading, setLoading] = useState(enabled);
  const [countsLoading, setCountsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lists = useMemo(() => {
    return [...rawLists].sort((a, b) => {
      const aPinned = a.pinned ? 1 : 0;
      const bPinned = b.pinned ? 1 : 0;
      if (aPinned !== bPinned) return bPinned - aPinned;
      const aTime = a.updatedAt?.toMillis?.() ?? 0;
      const bTime = b.updatedAt?.toMillis?.() ?? 0;
      return bTime - aTime;
    });
  }, [rawLists]);

  const refreshCounts = useCallback(
    async (targetUid: string, targetLists: TaskList[]) => {
      const requestId = ++countsRequestIdRef.current;

      if (targetLists.length === 0) {
        setCountsByListId({});
        setCountsLoading(false);
        return;
      }

      setCountsLoading(true);
      try {
        const entries = await Promise.all(
          targetLists.map(async (list) => {
            const counts = await fetchListTaskCounts(targetUid, list.id);
            return [list.id, counts] as const;
          })
        );
        if (requestId !== countsRequestIdRef.current) return;
        setCountsByListId(Object.fromEntries(entries));
      } catch {
        // Non-fatal: keep existing counts if a transient count query fails
      } finally {
        if (requestId === countsRequestIdRef.current) {
          setCountsLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    if (!authReady) return;

    if (!uid) {
      listsRef.current = [];
      setRawLists([]);
      setCountsByListId({});
      setLoading(false);
      setError(null);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    const unsubscribe = subscribeToLists(
      uid,
      (nextLists) => {
        if (!active) return;
        listsRef.current = nextLists;
        setRawLists(nextLists);
        setLoading(false);
        setError(null);
        void refreshCounts(uid, nextLists);
      },
      (err) => {
        if (!active) return;
        setError(getFriendlyDatabaseError(err, 'Unable to load your lists right now.'));
        setLoading(false);
      }
    );

    const handleFocus = () => {
      if (listsRef.current.length > 0) {
        void refreshCounts(uid, listsRef.current);
      }
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      active = false;
      window.removeEventListener('focus', handleFocus);
      unsubscribe();
    };
  }, [enabled, authReady, uid, refreshCounts]);

  const handleCreateList = useCallback(
    async (
      name: string,
      starterTasks: string[] = [],
      options?: { recurrence?: ListRecurrence; pinned?: boolean }
    ): Promise<string> => {
      if (!uid) {
        throw new Error('You must be signed in to create a list.');
      }
      return createListWithTasks(uid, name, starterTasks, options);
    },
    [uid]
  );

  const handleRenameList = useCallback(
    async (listId: string, newName: string, recurrence?: ListRecurrence): Promise<void> => {
      if (!uid) {
        throw new Error('You must be signed in to rename a list.');
      }
      return renameList(uid, listId, newName, recurrence);
    },
    [uid]
  );

  const handleTogglePin = useCallback(
    async (listId: string, pinned: boolean): Promise<void> => {
      if (!uid) {
        throw new Error('You must be signed in to pin a list.');
      }
      return toggleListPinned(uid, listId, pinned);
    },
    [uid]
  );

  const handleDuplicateList = useCallback(
    async (sourceList: TaskList): Promise<string> => {
      if (!uid) {
        throw new Error('You must be signed in to duplicate a list.');
      }
      return duplicateList(uid, sourceList);
    },
    [uid]
  );

  const handleResetList = useCallback(
    async (listId: string): Promise<number> => {
      if (!uid) {
        throw new Error('You must be signed in to reset a checklist.');
      }
      const itemsCol = collection(db, 'users', uid, 'lists', listId, 'items');
      const snap = await getDocs(query(itemsCol, where('completed', '==', true), limit(500)));
      const completedIds = snap.docs.map((docSnap) => docSnap.id);
      if (completedIds.length === 0) return 0;
      await resetChecklist(uid, listId, completedIds);
      return completedIds.length;
    },
    [uid]
  );

  const handleDeleteList = useCallback(
    async (listId: string): Promise<void> => {
      if (!uid) {
        throw new Error('You must be signed in to delete a list.');
      }
      return deleteListWithItems(uid, listId);
    },
    [uid]
  );

  return {
    lists,
    countsByListId,
    loading,
    countsLoading,
    error,
    createList: handleCreateList,
    renameList: handleRenameList,
    togglePin: handleTogglePin,
    duplicateList: handleDuplicateList,
    resetList: handleResetList,
    deleteList: handleDeleteList,
  };
}
