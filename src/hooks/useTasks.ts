import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  deleteListWithItems,
  duplicateList,
  renameList,
  resetChecklist,
  subscribeToList,
  toggleListPinned,
} from '../services/listService';
import {
  createTask,
  deleteTask,
  deleteTasks,
  subscribeToTasks,
  toggleTaskCompletion,
  updateTaskDetails,
  updateTaskText,
} from '../services/taskService';
import type { ListRecurrence, TaskCounts, TaskList } from '../types/list';
import type { TaskDraftMeta, TaskItem } from '../types/task';
import { getFriendlyDatabaseError } from '../utils/errorMessages';
import { useAuth } from './useAuth';

export function useTasks(listId: string | undefined) {
  const { user, authReady } = useAuth();
  const uid = user?.uid ?? null;

  const [list, setList] = useState<TaskList | null>(null);
  const [listLoading, setListLoading] = useState(true);
  const [listNotFound, setListNotFound] = useState(false);

  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [tasksError, setTasksError] = useState<string | null>(null);

  useEffect(() => {
    if (!authReady) return;

    if (!uid || !listId) {
      setList(null);
      setTasks([]);
      setListLoading(false);
      setTasksLoading(false);
      setListNotFound(Boolean(uid && !listId));
      return;
    }

    let active = true;
    setListLoading(true);
    setTasksLoading(true);
    setListNotFound(false);
    setListError(null);
    setTasksError(null);

    const unsubscribeList = subscribeToList(
      uid,
      listId,
      (nextList) => {
        if (!active) return;
        setList(nextList);
        setListNotFound(nextList === null);
        setListError(null);
        setListLoading(false);
      },
      (err) => {
        if (!active) return;
        setListError(getFriendlyDatabaseError(err, 'Unable to load this list.'));
        setListLoading(false);
      }
    );

    const unsubscribeTasks = subscribeToTasks(
      uid,
      listId,
      (nextTasks) => {
        if (!active) return;
        setTasks(nextTasks);
        setTasksError(null);
        setTasksLoading(false);
      },
      (err) => {
        if (!active) return;
        setTasksError(getFriendlyDatabaseError(err, 'Unable to load tasks for this list.'));
        setTasksLoading(false);
      }
    );

    return () => {
      active = false;
      unsubscribeList();
      unsubscribeTasks();
    };
  }, [authReady, uid, listId]);

  const counts = useMemo<TaskCounts>(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.completed).length;
    return {
      total,
      completed,
      open: total - completed,
    };
  }, [tasks]);

  const handleRenameList = useCallback(
    async (newName: string, recurrence?: ListRecurrence) => {
      if (!uid || !listId) throw new Error('List not found.');
      return renameList(uid, listId, newName, recurrence);
    },
    [uid, listId]
  );

  const handleTogglePin = useCallback(
    async (pinned: boolean) => {
      if (!uid || !listId) throw new Error('List not found.');
      return toggleListPinned(uid, listId, pinned);
    },
    [uid, listId]
  );

  const handleDuplicateList = useCallback(async () => {
    if (!uid || !list) throw new Error('List not found.');
    return duplicateList(uid, list);
  }, [uid, list]);

  const handleResetChecklist = useCallback(async () => {
    if (!uid || !listId) throw new Error('List not found.');
    const completedIds = tasks.filter((t) => t.completed).map((t) => t.id);
    if (completedIds.length === 0) return;
    return resetChecklist(uid, listId, completedIds);
  }, [uid, listId, tasks]);

  const handleDeleteList = useCallback(async () => {
    if (!uid || !listId) throw new Error('List not found.');
    return deleteListWithItems(uid, listId);
  }, [uid, listId]);

  const handleCreateTask = useCallback(
    async (text: string, meta?: TaskDraftMeta) => {
      if (!uid || !listId) throw new Error('List not found.');
      return createTask(uid, listId, text, meta);
    },
    [uid, listId]
  );

  const handleUpdateTaskText = useCallback(
    async (taskId: string, text: string) => {
      if (!uid || !listId) throw new Error('List not found.');
      return updateTaskText(uid, listId, taskId, text);
    },
    [uid, listId]
  );

  const handleUpdateTaskDetails = useCallback(
    async (taskId: string, text: string, meta: TaskDraftMeta) => {
      if (!uid || !listId) throw new Error('List not found.');
      return updateTaskDetails(uid, listId, taskId, text, meta);
    },
    [uid, listId]
  );

  const handleToggleTask = useCallback(
    async (taskId: string, completed: boolean) => {
      if (!uid || !listId) throw new Error('List not found.');
      return toggleTaskCompletion(uid, listId, taskId, completed);
    },
    [uid, listId]
  );

  const handleDeleteTask = useCallback(
    async (taskId: string) => {
      if (!uid || !listId) throw new Error('List not found.');
      return deleteTask(uid, listId, taskId);
    },
    [uid, listId]
  );

  const handleDeleteTasks = useCallback(
    async (taskIds: string[]) => {
      if (!uid || !listId) throw new Error('List not found.');
      return deleteTasks(uid, listId, taskIds);
    },
    [uid, listId]
  );

  return {
    list,
    tasks,
    counts,
    loading: listLoading || tasksLoading,
    listNotFound,
    error: listError || tasksError,
    renameList: handleRenameList,
    togglePin: handleTogglePin,
    duplicateList: handleDuplicateList,
    resetChecklist: handleResetChecklist,
    deleteList: handleDeleteList,
    createTask: handleCreateTask,
    updateTaskText: handleUpdateTaskText,
    updateTaskDetails: handleUpdateTaskDetails,
    toggleTask: handleToggleTask,
    deleteTask: handleDeleteTask,
    deleteTasks: handleDeleteTasks,
  };
}
