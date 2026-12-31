import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  deleteTask,
  fetchScheduledTasksForUser,
  toggleTaskCompletion,
  updateTaskDetails,
  type ScheduledTaskEntry,
} from '../services/taskService';
import type { TaskList } from '../types/list';
import type { TaskDraftMeta } from '../types/task';
import { getDueBucket } from '../utils/calendar';
import { getFriendlyDatabaseError } from '../utils/errorMessages';
import { useAuth } from './useAuth';
import { useLists } from './useLists';

export interface UseUpcomingTasksOptions {
  lists?: TaskList[];
  listsLoading?: boolean;
  listsError?: string | null;
}

export function useUpcomingTasks(options?: UseUpcomingTasksOptions) {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const useExternal = options?.lists !== undefined;
  const internal = useLists(!useExternal);
  const lists = useExternal ? options.lists! : internal.lists;
  const listsLoading = useExternal ? Boolean(options?.listsLoading) : internal.loading;
  const listsError = useExternal ? (options?.listsError ?? null) : internal.error;

  const [entries, setEntries] = useState<ScheduledTaskEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasLoadedRef = useRef(false);
  const requestIdRef = useRef(0);
  const prevUidRef = useRef<string | null>(uid);
  const listsRef = useRef(lists);
  listsRef.current = lists;

  if (prevUidRef.current !== uid) {
    prevUidRef.current = uid;
    hasLoadedRef.current = false;
    requestIdRef.current += 1;
  }

  const listsSignature = useMemo(
    () =>
      lists
        .map((list) => `${list.id}:${list.name}:${list.updatedAt?.toMillis?.() ?? 0}`)
        .join('|'),
    [lists]
  );

  const loadScheduled = useCallback(
    async (showSpinner = false) => {
      const requestId = ++requestIdRef.current;

      if (!uid) {
        setEntries([]);
        setLoading(false);
        setRefreshing(false);
        hasLoadedRef.current = false;
        return;
      }
      if (listsLoading) return;

      const shouldShowSkeleton = !hasLoadedRef.current;
      if (shouldShowSkeleton) {
        setLoading(true);
      } else if (showSpinner) {
        setRefreshing(true);
      }
      setError(null);
      try {
        const next = await fetchScheduledTasksForUser(uid, listsRef.current);
        if (requestId !== requestIdRef.current) return;
        setEntries(next);
        hasLoadedRef.current = true;
      } catch (err) {
        if (requestId !== requestIdRef.current) return;
        setError(getFriendlyDatabaseError(err, 'Unable to load upcoming tasks right now.'));
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [uid, listsLoading, listsSignature]
  );

  useEffect(() => {
    void loadScheduled(false);
  }, [loadScheduled]);

  const grouped = useMemo(() => {
    const overdue: ScheduledTaskEntry[] = [];
    const today: ScheduledTaskEntry[] = [];
    const upcoming: ScheduledTaskEntry[] = [];
    const completed: ScheduledTaskEntry[] = [];

    entries.forEach((entry) => {
      if (entry.task.completed) {
        completed.push(entry);
        return;
      }
      const bucket = getDueBucket(entry.task.dueDate);
      if (bucket === 'overdue') overdue.push(entry);
      else if (bucket === 'today') today.push(entry);
      else if (bucket === 'upcoming') upcoming.push(entry);
    });

    return { overdue, today, upcoming, completed };
  }, [entries]);

  const handleToggle = useCallback(
    async (listId: string, taskId: string, completed: boolean) => {
      if (!uid) return;
      setEntries((prev) =>
        prev.map((entry) =>
          entry.listId === listId && entry.task.id === taskId
            ? { ...entry, task: { ...entry.task, completed } }
            : entry
        )
      );
      try {
        await toggleTaskCompletion(uid, listId, taskId, completed);
      } catch (err) {
        setEntries((prev) =>
          prev.map((entry) =>
            entry.listId === listId && entry.task.id === taskId
              ? { ...entry, task: { ...entry.task, completed: !completed } }
              : entry
          )
        );
        throw err;
      }
    },
    [uid]
  );

  const handleUpdateDetails = useCallback(
    async (listId: string, taskId: string, text: string, meta: TaskDraftMeta) => {
      if (!uid) return;
      let previousSnapshot: ScheduledTaskEntry[] | null = null;
      const trimmedText = text.trim();

      setEntries((prev) => {
        previousSnapshot = prev;
        return prev
          .map((entry) => {
            if (entry.listId !== listId || entry.task.id !== taskId) return entry;
            return {
              ...entry,
              task: {
                ...entry.task,
                text: trimmedText,
                dueDate: meta.dueDate !== undefined ? meta.dueDate : entry.task.dueDate,
                priority: meta.priority !== undefined ? meta.priority : entry.task.priority,
                notes: meta.notes !== undefined ? meta.notes : entry.task.notes,
                color: meta.color !== undefined ? meta.color : entry.task.color,
              },
            };
          })
          .filter((entry) => Boolean(entry.task.dueDate))
          .sort((a, b) => (a.task.dueDate ?? '').localeCompare(b.task.dueDate ?? ''));
      });

      try {
        await updateTaskDetails(uid, listId, taskId, text, meta);
      } catch (err) {
        if (previousSnapshot) {
          setEntries(previousSnapshot);
        }
        throw err;
      }
    },
    [uid]
  );

  const handleDelete = useCallback(
    async (listId: string, taskId: string) => {
      if (!uid) return;
      let previousSnapshot: ScheduledTaskEntry[] | null = null;
      setEntries((prev) => {
        previousSnapshot = prev;
        return prev.filter((entry) => !(entry.listId === listId && entry.task.id === taskId));
      });
      try {
        await deleteTask(uid, listId, taskId);
      } catch (err) {
        if (previousSnapshot) {
          setEntries(previousSnapshot);
        }
        throw err;
      }
    },
    [uid]
  );

  const refresh = useCallback(() => loadScheduled(true), [loadScheduled]);

  return {
    overdue: grouped.overdue,
    today: grouped.today,
    upcoming: grouped.upcoming,
    completed: grouped.completed,
    totalOpenScheduled: grouped.overdue.length + grouped.today.length + grouped.upcoming.length,
    loading: listsLoading || loading,
    refreshing,
    error: listsError || error,
    refresh,
    toggleTask: handleToggle,
    updateTaskDetails: handleUpdateDetails,
    deleteTask: handleDelete,
  };
}
