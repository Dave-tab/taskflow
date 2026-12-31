import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { db } from '../services/firebase';
import {
  fetchScheduledTasksForUser,
  toggleTaskCompletion,
  type ScheduledTaskEntry,
} from '../services/taskService';
import type { TaskList } from '../types/list';
import {
  clearTaskSnooze,
  getDueTimestampMs,
  getNotificationPermission,
  loadAlertedKeys,
  loadAlertPrefs,
  loadSnoozedMap,
  markAlertKeyTriggered,
  playReminderSound,
  requestSystemNotificationPermission,
  saveAlertPrefs,
  setTaskSnooze,
  showSystemNotification,
  stopActiveSound,
  unlockAlertAudio,
  type BrowserNotificationPermission,
  type ReminderAlertPrefs,
  type ReminderLeadMinutes,
  type ReminderRepeatMode,
  type ReminderSoundTone,
} from '../utils/alerts';
import { downloadScheduleIcs, formatDueDateLabel } from '../utils/calendar';
import { deleteCustomSound, saveCustomSound } from '../utils/customSoundStore';

export interface ActiveAlertItem {
  alertKey: string;
  listId: string;
  listName: string;
  taskId: string;
  text: string;
  dueLabel: string;
  isTest?: boolean;
}

export interface ReminderAlertContextValue {
  prefs: ReminderAlertPrefs;
  permission: BrowserNotificationPermission;
  activeAlerts: ActiveAlertItem[];
  scheduledCount: number;
  settingsOpen: boolean;
  openSettings: () => void;
  closeSettings: () => void;
  setSoundEnabled: (enabled: boolean) => void;
  setReminderMinutes: (minutes: ReminderLeadMinutes) => void;
  setSoundTone: (tone: ReminderSoundTone) => void;
  setVolume: (volume: number) => void;
  setRepeatMode: (mode: ReminderRepeatMode) => void;
  uploadCustomSound: (file: File) => Promise<void>;
  removeCustomSound: () => Promise<void>;
  toggleSystemNotifications: (enabled: boolean) => Promise<void>;
  testSound: () => Promise<boolean>;
  stopSound: () => void;
  testFullAlert: () => Promise<void>;
  exportCurrentSchedule: () => void;
  dismissAlert: (alertKey: string) => void;
  snoozeAlert: (alertKey: string, minutes?: number) => void;
  completeAlertTask: (item: ActiveAlertItem) => Promise<void>;
  syncScheduledEntries: (entries: ScheduledTaskEntry[]) => void;
}

const ReminderAlertContext = createContext<ReminderAlertContextValue | null>(null);

const CHECK_INTERVAL_MS = 15 * 1000;
const REFRESH_INTERVAL_MS = 2 * 60 * 1000;
const ALERT_WINDOW_MS = 15 * 60 * 1000;

function makeAlertKey(taskId: string, dueDate: string | null | undefined, leadMinutes: number) {
  return `${taskId}|${dueDate ?? ''}|${leadMinutes}`;
}

export function ReminderAlertProvider({ children }: { children: React.ReactNode }) {
  const { user, displayName, authReady } = useAuth();
  const { showToast } = useToast();
  const uid = user?.uid ?? null;

  const [prefs, setPrefs] = useState<ReminderAlertPrefs>(() => loadAlertPrefs(uid));
  const [permission, setPermission] = useState<BrowserNotificationPermission>(() =>
    getNotificationPermission()
  );
  const [activeAlerts, setActiveAlerts] = useState<ActiveAlertItem[]>([]);
  const [scheduledCount, setScheduledCount] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const scheduledRef = useRef<ScheduledTaskEntry[]>([]);
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  const uidRef = useRef<string | null>(uid);
  uidRef.current = uid;

  const snoozeDueRef = useRef<Record<string, { item: ActiveAlertItem; until: number }>>({});

  // Clear previous user's banners/audio/snoozes and load the signed-in user's own alert preferences
  useEffect(() => {
    stopActiveSound();
    snoozeDueRef.current = {};
    scheduledRef.current = [];
    setActiveAlerts([]);
    setScheduledCount(0);
    setSettingsOpen(false);
    setPrefs(loadAlertPrefs(uid));
  }, [uid]);

  // Unlock Web Audio cleanly on the first user gesture so due chimes are allowed
  useEffect(() => {
    const handleUnlock = () => unlockAlertAudio();
    window.addEventListener('pointerdown', handleUnlock, { once: true, passive: true });
    window.addEventListener('keydown', handleUnlock, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleUnlock);
      window.removeEventListener('keydown', handleUnlock);
    };
  }, []);

  const updatePrefs = useCallback((next: ReminderAlertPrefs) => {
    setPrefs(next);
    saveAlertPrefs(next, uidRef.current);
  }, []);

  const setSoundEnabled = useCallback(
    (enabled: boolean) => {
      if (enabled) unlockAlertAudio();
      else stopActiveSound();
      updatePrefs({ ...prefsRef.current, soundEnabled: enabled });
    },
    [updatePrefs]
  );

  const setReminderMinutes = useCallback(
    (minutes: ReminderLeadMinutes) => {
      updatePrefs({ ...prefsRef.current, reminderMinutes: minutes });
    },
    [updatePrefs]
  );

  const setSoundTone = useCallback(
    (tone: ReminderSoundTone) => {
      unlockAlertAudio();
      updatePrefs({ ...prefsRef.current, soundTone: tone });
    },
    [updatePrefs]
  );

  const setVolume = useCallback(
    (volume: number) => {
      const clamped = Math.min(1, Math.max(0.2, volume));
      updatePrefs({ ...prefsRef.current, volume: clamped });
    },
    [updatePrefs]
  );

  const setRepeatMode = useCallback(
    (repeatMode: ReminderRepeatMode) => {
      updatePrefs({ ...prefsRef.current, repeatMode });
    },
    [updatePrefs]
  );

  const uploadCustomSound = useCallback(
    async (file: File) => {
      unlockAlertAudio();
      const stored = await saveCustomSound(file, uidRef.current);
      updatePrefs({
        ...prefsRef.current,
        soundEnabled: true,
        soundTone: 'custom',
        customSoundName: stored.name,
      });
      showToast(`Saved custom alert sound "${stored.name}".`, 'success');
      void playReminderSound({
        tone: 'custom',
        volume: prefsRef.current.volume,
        repeatMode: 'once',
        uid: uidRef.current,
      });
    },
    [updatePrefs, showToast]
  );

  const removeCustomSound = useCallback(async () => {
    stopActiveSound();
    await deleteCustomSound(uidRef.current);
    const current = prefsRef.current;
    updatePrefs({
      ...current,
      soundTone: current.soundTone === 'custom' ? 'chime' : current.soundTone,
      customSoundName: null,
    });
    showToast('Custom sound removed. Using built-in tone.', 'info');
  }, [updatePrefs, showToast]);

  const toggleSystemNotifications = useCallback(
    async (enabled: boolean) => {
      if (!enabled) {
        updatePrefs({ ...prefsRef.current, notificationsEnabled: false });
        return;
      }
      const current = getNotificationPermission();
      if (current === 'unsupported') {
        setPermission('unsupported');
        showToast(
          'Browser notifications are not supported here. Sound and in-app alerts still work.',
          'info'
        );
        return;
      }
      if (current === 'denied') {
        setPermission('denied');
        showToast(
          'Notifications are blocked in your browser settings. Sound and in-app alerts still work.',
          'info'
        );
        return;
      }
      const result =
        current === 'granted' ? 'granted' : await requestSystemNotificationPermission();
      setPermission(result);
      if (result === 'granted') {
        updatePrefs({ ...prefsRef.current, notificationsEnabled: true });
        showToast('System notifications enabled for due reminders.', 'success');
      } else {
        updatePrefs({ ...prefsRef.current, notificationsEnabled: false });
        showToast(
          'Notification permission was not granted. Sound and in-app alerts stay active.',
          'info'
        );
      }
    },
    [updatePrefs, showToast]
  );

  const playConfiguredSound = useCallback(
    (forceOnce = false) => {
      const current = prefsRef.current;
      return playReminderSound({
        tone: current.soundTone,
        volume: current.volume,
        repeatMode: forceOnce ? 'once' : current.repeatMode,
        uid: uidRef.current,
      });
    },
    []
  );

  const checkDueTasks = useCallback(() => {
    const currentUid = uidRef.current;
    if (!currentUid) return;
    const currentPrefs = prefsRef.current;
    if (!currentPrefs.soundEnabled && !currentPrefs.notificationsEnabled) return;

    const now = Date.now();
    const alertedKeys = loadAlertedKeys(currentUid);
    const snoozedMap = loadSnoozedMap(currentUid);
    const newAlerts: ActiveAlertItem[] = [];

    // Re-fire any snoozed reminder whose snooze just expired
    Object.entries(snoozeDueRef.current).forEach(([key, entry]) => {
      if (now >= entry.until && now <= entry.until + ALERT_WINDOW_MS) {
        clearTaskSnooze(key, currentUid);
        delete snoozeDueRef.current[key];
        newAlerts.push(entry.item);
      } else if (now > entry.until + ALERT_WINDOW_MS) {
        delete snoozeDueRef.current[key];
      }
    });

    scheduledRef.current.forEach((entry) => {
      if (entry.task.completed || !entry.task.dueDate) return;
      const dueMs = getDueTimestampMs(entry.task.dueDate);
      if (dueMs === null) return;

      const triggerMs = dueMs - currentPrefs.reminderMinutes * 60 * 1000;
      const alertKey = makeAlertKey(entry.task.id, entry.task.dueDate, currentPrefs.reminderMinutes);

      if (alertedKeys.has(alertKey)) return;
      if (snoozedMap[alertKey] && snoozedMap[alertKey] > now) return;

      if (now >= triggerMs && now <= triggerMs + ALERT_WINDOW_MS) {
        markAlertKeyTriggered(alertKey, currentUid);
        newAlerts.push({
          alertKey,
          listId: entry.listId,
          listName: entry.listName,
          taskId: entry.task.id,
          text: entry.task.text,
          dueLabel: formatDueDateLabel(entry.task.dueDate) ?? 'Due now',
        });
      }
    });

    if (newAlerts.length > 0) {
      setActiveAlerts((prev) => {
        const existingKeys = new Set(prev.map((a) => a.alertKey));
        const unique = newAlerts.filter((a) => !existingKeys.has(a.alertKey));
        return [...prev, ...unique].slice(-3);
      });
      if (currentPrefs.soundEnabled) {
        void playConfiguredSound(false);
      }
      if (currentPrefs.notificationsEnabled) {
        newAlerts.forEach((item) => {
          void showSystemNotification(
            `Reminder: ${item.text}`,
            `${item.listName} · ${item.dueLabel}`,
            item.alertKey
          );
        });
      }
    }
  }, [playConfiguredSound]);

  const syncScheduledEntries = useCallback(
    (entries: ScheduledTaskEntry[]) => {
      const openOnly = entries.filter((e) => !e.task.completed && Boolean(e.task.dueDate));
      scheduledRef.current = openOnly;
      setScheduledCount(openOnly.length);
      checkDueTasks();
    },
    [checkDueTasks]
  );

  // Periodically check scheduled tasks in the background while alerts are enabled
  useEffect(() => {
    if (!authReady || !uid) {
      scheduledRef.current = [];
      setScheduledCount(0);
      return;
    }
    if (!prefs.soundEnabled && !prefs.notificationsEnabled) return;

    let active = true;

    const fetchLatest = async () => {
      if (document.visibilityState === 'hidden') return;
      try {
        const listsSnap = await getDocs(
          query(collection(db, 'users', uid, 'lists'), orderBy('updatedAt', 'desc'), limit(100))
        );
        if (!active) return;
        const userLists: TaskList[] = listsSnap.docs.map((docSnap) => ({
          ...(docSnap.data() as Omit<TaskList, 'id'>),
          id: docSnap.id,
        }));
        const entries = await fetchScheduledTasksForUser(uid, userLists);
        if (!active) return;
        const openOnly = entries.filter((e) => !e.task.completed && Boolean(e.task.dueDate));
        scheduledRef.current = openOnly;
        setScheduledCount(openOnly.length);
        checkDueTasks();
      } catch {
        // Keep existing cached entries silently if a transient read fails
      }
    };

    void fetchLatest();
    const checkTimer = window.setInterval(checkDueTasks, CHECK_INTERVAL_MS);
    const refreshTimer = window.setInterval(() => void fetchLatest(), REFRESH_INTERVAL_MS);

    return () => {
      active = false;
      window.clearInterval(checkTimer);
      window.clearInterval(refreshTimer);
    };
  }, [authReady, uid, prefs.soundEnabled, prefs.notificationsEnabled, checkDueTasks]);

  const testSound = useCallback(async (): Promise<boolean> => {
    unlockAlertAudio();
    const played = await playConfiguredSound(true);
    if (!played) {
      showToast('Unable to play sound in this browser tab.', 'info');
    }
    return played;
  }, [playConfiguredSound, showToast]);

  const stopSound = useCallback(() => {
    stopActiveSound();
  }, []);

  const testFullAlert = useCallback(async () => {
    unlockAlertAudio();
    const testItem: ActiveAlertItem = {
      alertKey: `test-${Date.now()}`,
      listId: '',
      listName: 'TaskFlow Alerts',
      taskId: '',
      text: 'Sample reminder — your alert chime is working',
      dueLabel: 'Right now',
      isTest: true,
    };
    setActiveAlerts((prev) => [...prev.slice(-2), testItem]);
    void playConfiguredSound(false);
    if (prefsRef.current.notificationsEnabled) {
      void showSystemNotification(
        'TaskFlow Test Reminder',
        'Your alerts and sound are working properly.',
        testItem.alertKey
      );
    }
  }, [playConfiguredSound]);

  const exportCurrentSchedule = useCallback(() => {
    const entries = scheduledRef.current;
    if (entries.length === 0) {
      showToast('Add a due date to any task first to export your schedule.', 'info');
      return;
    }
    const exported = downloadScheduleIcs(entries, {
      calendarName: `${displayName}'s TaskFlow Schedule`,
      reminderMinutes: prefsRef.current.reminderMinutes,
    });
    if (exported) {
      showToast(
        `Exported ${entries.length} ${entries.length === 1 ? 'reminder' : 'reminders'} to your personal .ics schedule.`,
        'success'
      );
    }
  }, [displayName, showToast]);

  const dismissAlert = useCallback((alertKey: string) => {
    stopActiveSound();
    setActiveAlerts((prev) => prev.filter((item) => item.alertKey !== alertKey));
    delete snoozeDueRef.current[alertKey];
  }, []);

  const snoozeAlert = useCallback(
    (alertKey: string, minutes = 10) => {
      stopActiveSound();
      setActiveAlerts((prev) => {
        const target = prev.find((item) => item.alertKey === alertKey);
        if (target && !target.isTest) {
          const until = setTaskSnooze(alertKey, minutes, uidRef.current);
          snoozeDueRef.current[alertKey] = { item: target, until };
        }
        return prev.filter((item) => item.alertKey !== alertKey);
      });
      showToast(`Snoozed reminder for ${minutes} minutes.`, 'info');
    },
    [showToast]
  );

  const completeAlertTask = useCallback(
    async (item: ActiveAlertItem) => {
      stopActiveSound();
      if (!uid || item.isTest || !item.listId || !item.taskId) {
        dismissAlert(item.alertKey);
        return;
      }
      try {
        await toggleTaskCompletion(uid, item.listId, item.taskId, true);
        dismissAlert(item.alertKey);
        showToast(`Completed "${item.text}".`, 'success');
      } catch {
        showToast('Unable to mark reminder complete right now.', 'error');
      }
    },
    [uid, dismissAlert, showToast]
  );

  const value = useMemo<ReminderAlertContextValue>(
    () => ({
      prefs,
      permission,
      activeAlerts,
      scheduledCount,
      settingsOpen,
      openSettings: () => {
        setPermission(getNotificationPermission());
        setSettingsOpen(true);
      },
      closeSettings: () => {
        stopActiveSound();
        setSettingsOpen(false);
      },
      setSoundEnabled,
      setReminderMinutes,
      setSoundTone,
      setVolume,
      setRepeatMode,
      uploadCustomSound,
      removeCustomSound,
      toggleSystemNotifications,
      testSound,
      stopSound,
      testFullAlert,
      exportCurrentSchedule,
      dismissAlert,
      snoozeAlert,
      completeAlertTask,
      syncScheduledEntries,
    }),
    [
      prefs,
      permission,
      activeAlerts,
      scheduledCount,
      settingsOpen,
      setSoundEnabled,
      setReminderMinutes,
      setSoundTone,
      setVolume,
      setRepeatMode,
      uploadCustomSound,
      removeCustomSound,
      toggleSystemNotifications,
      testSound,
      stopSound,
      testFullAlert,
      exportCurrentSchedule,
      dismissAlert,
      snoozeAlert,
      completeAlertTask,
      syncScheduledEntries,
    ]
  );

  return <ReminderAlertContext.Provider value={value}>{children}</ReminderAlertContext.Provider>;
}

export function useReminderAlerts(): ReminderAlertContextValue {
  const ctx = useContext(ReminderAlertContext);
  if (!ctx) {
    throw new Error('useReminderAlerts must be used within a ReminderAlertProvider');
  }
  return ctx;
}
