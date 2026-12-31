import { getDueDatePart, getDueTimePart } from './calendar';
import { loadCustomSound } from './customSoundStore';

export type ReminderLeadMinutes = 0 | 5 | 15 | 30;
export type ReminderSoundTone = 'chime' | 'bell' | 'alarm' | 'pulse' | 'custom';
export type ReminderRepeatMode = 'once' | 'repeat3';

export interface ReminderAlertPrefs {
  soundEnabled: boolean;
  notificationsEnabled: boolean;
  reminderMinutes: ReminderLeadMinutes;
  soundTone: ReminderSoundTone;
  customSoundName: string | null;
  volume: number; // 0.2 to 1.0
  repeatMode: ReminderRepeatMode;
}

const PREFS_KEY_BASE = 'taskflow_alert_prefs_v1';
const ALERTED_KEY_BASE = 'taskflow_alerted_keys_v1';
const SNOOZE_KEY_BASE = 'taskflow_snoozed_until_v1';

function scopedKey(base: string, uid?: string | null): string | null {
  const safeUid = uid?.trim();
  return safeUid ? `${base}_${safeUid}` : null;
}

export const DEFAULT_ALERT_PREFS: ReminderAlertPrefs = {
  soundEnabled: true,
  notificationsEnabled: false,
  reminderMinutes: 0,
  soundTone: 'chime',
  customSoundName: null,
  volume: 0.75,
  repeatMode: 'once',
};

export const LEAD_TIME_OPTIONS: { value: ReminderLeadMinutes; label: string }[] = [
  { value: 0, label: 'At exact due time' },
  { value: 5, label: '5 minutes before' },
  { value: 15, label: '15 minutes before' },
  { value: 30, label: '30 minutes before' },
];

export const SOUND_TONE_OPTIONS: { value: Exclude<ReminderSoundTone, 'custom'>; label: string }[] = [
  { value: 'chime', label: 'Gentle chime' },
  { value: 'bell', label: 'Crisp bell' },
  { value: 'alarm', label: 'Clear alarm' },
  { value: 'pulse', label: 'Soft pulse' },
];

export const REPEAT_MODE_OPTIONS: { value: ReminderRepeatMode; label: string }[] = [
  { value: 'once', label: 'Play once' },
  { value: 'repeat3', label: 'Repeat 3 times' },
];

export function loadAlertPrefs(uid?: string | null): ReminderAlertPrefs {
  const key = scopedKey(PREFS_KEY_BASE, uid);
  if (!key) return DEFAULT_ALERT_PREFS;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return DEFAULT_ALERT_PREFS;
    const parsed = JSON.parse(raw) as Partial<ReminderAlertPrefs>;
    const validLead: ReminderLeadMinutes[] = [0, 5, 15, 30];
    const validTones: ReminderSoundTone[] = ['chime', 'bell', 'alarm', 'pulse', 'custom'];
    const validRepeat: ReminderRepeatMode[] = ['once', 'repeat3'];
    const parsedVolume =
      typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
        ? Math.min(1, Math.max(0.2, parsed.volume))
        : 0.75;

    return {
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      notificationsEnabled:
        typeof parsed.notificationsEnabled === 'boolean' ? parsed.notificationsEnabled : false,
      reminderMinutes: validLead.includes(parsed.reminderMinutes as ReminderLeadMinutes)
        ? (parsed.reminderMinutes as ReminderLeadMinutes)
        : 0,
      soundTone: validTones.includes(parsed.soundTone as ReminderSoundTone)
        ? (parsed.soundTone as ReminderSoundTone)
        : 'chime',
      customSoundName:
        typeof parsed.customSoundName === 'string' && parsed.customSoundName.trim()
          ? parsed.customSoundName.trim()
          : null,
      volume: parsedVolume,
      repeatMode: validRepeat.includes(parsed.repeatMode as ReminderRepeatMode)
        ? (parsed.repeatMode as ReminderRepeatMode)
        : 'once',
    };
  } catch {
    return DEFAULT_ALERT_PREFS;
  }
}

export function saveAlertPrefs(prefs: ReminderAlertPrefs, uid?: string | null): void {
  const key = scopedKey(PREFS_KEY_BASE, uid);
  if (!key) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or privacy-mode failures
  }
}

export function loadAlertedKeys(uid?: string | null): Set<string> {
  const key = scopedKey(ALERTED_KEY_BASE, uid);
  if (!key) return new Set();
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((k) => typeof k === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

export function markAlertKeyTriggered(alertKey: string, uid?: string | null): void {
  const key = scopedKey(ALERTED_KEY_BASE, uid);
  if (!key) return;
  try {
    const current = Array.from(loadAlertedKeys(uid));
    if (current.includes(alertKey)) return;
    current.push(alertKey);
    const trimmed = current.slice(-200);
    window.localStorage.setItem(key, JSON.stringify(trimmed));
  } catch {
    // Ignore storage errors
  }
}

export function loadSnoozedMap(uid?: string | null): Record<string, number> {
  const key = scopedKey(SNOOZE_KEY_BASE, uid);
  if (!key) return {};
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const now = Date.now();
    const cleaned: Record<string, number> = {};
    Object.entries(parsed).forEach(([entryKey, val]) => {
      if (typeof val === 'number' && val > now) {
        cleaned[entryKey] = val;
      }
    });
    return cleaned;
  } catch {
    return {};
  }
}

export function setTaskSnooze(
  alertKey: string,
  minutesFromNow: number,
  uid?: string | null
): number {
  const until = Date.now() + minutesFromNow * 60 * 1000;
  const key = scopedKey(SNOOZE_KEY_BASE, uid);
  if (!key) return until;
  try {
    const current = loadSnoozedMap(uid);
    current[alertKey] = until;
    window.localStorage.setItem(key, JSON.stringify(current));
  } catch {
    // Ignore storage errors
  }
  return until;
}

export function clearTaskSnooze(alertKey: string, uid?: string | null): void {
  const key = scopedKey(SNOOZE_KEY_BASE, uid);
  if (!key) return;
  try {
    const current = loadSnoozedMap(uid);
    if (alertKey in current) {
      delete current[alertKey];
      window.localStorage.setItem(key, JSON.stringify(current));
    }
  } catch {
    // Ignore storage errors
  }
}

/**
 * Returns local epoch timestamp (ms) when a task is due.
 * Timed tasks use their exact local time; all-day tasks default to 9:00 AM local time.
 */
export function getDueTimestampMs(dueDate?: string | null): number | null {
  const datePart = getDueDatePart(dueDate);
  if (!datePart) return null;
  const [y, m, d] = datePart.split('-').map(Number);
  if (!y || !m || !d) return null;

  const timePart = getDueTimePart(dueDate);
  if (timePart) {
    const [hh, mm] = timePart.split(':').map(Number);
    return new Date(y, m - 1, d, hh, mm, 0, 0).getTime();
  }
  return new Date(y, m - 1, d, 9, 0, 0, 0).getTime();
}

export type BrowserNotificationPermission = 'granted' | 'denied' | 'default' | 'unsupported';

export function getNotificationPermission(): BrowserNotificationPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return window.Notification.permission;
}

export async function requestSystemNotificationPermission(): Promise<BrowserNotificationPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await window.Notification.requestPermission();
  } catch {
    return getNotificationPermission();
  }
}

/**
 * Prefers ServiceWorkerRegistration.showNotification() so Android Chrome and
 * installed desktop/mobile PWAs display native notifications reliably.
 */
export async function showSystemNotification(
  title: string,
  body: string,
  tag?: string
): Promise<boolean> {
  if (getNotificationPermission() !== 'granted') return false;

  const options: NotificationOptions = {
    body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag,
    requireInteraction: false,
  };

  if ('serviceWorker' in navigator) {
    try {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration && typeof registration.showNotification === 'function') {
        await registration.showNotification(title, options);
        return true;
      }
    } catch {
      // Fall through to window.Notification
    }
  }

  try {
    const notification = new window.Notification(title, options);
    notification.onclick = () => {
      window.focus();
      notification.close();
    };
    return true;
  } catch {
    return false;
  }
}

let sharedAudioCtx: AudioContext | null = null;
let activeHtmlAudio: HTMLAudioElement | null = null;
let activeHtmlAudioUrl: string | null = null;
let repeatStopToken = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  return sharedAudioCtx;
}

export function unlockAlertAudio(): void {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
}

export function stopActiveSound(): void {
  repeatStopToken += 1;
  if (activeHtmlAudio) {
    try {
      activeHtmlAudio.pause();
      activeHtmlAudio.currentTime = 0;
    } catch {
      // Ignore audio pause errors
    }
    activeHtmlAudio = null;
  }
  if (activeHtmlAudioUrl) {
    URL.revokeObjectURL(activeHtmlAudioUrl);
    activeHtmlAudioUrl = null;
  }
}

interface SynthNote {
  freq: number;
  start: number;
  duration: number;
  gain: number;
  wave?: OscillatorType;
}

function getTonePattern(tone: Exclude<ReminderSoundTone, 'custom'>): {
  notes: SynthNote[];
  lengthMs: number;
} {
  switch (tone) {
    case 'bell':
      return {
        notes: [
          { freq: 1046.5, start: 0, duration: 0.45, gain: 0.2, wave: 'sine' },
          { freq: 1318.5, start: 0.02, duration: 0.35, gain: 0.08, wave: 'triangle' },
          { freq: 1567.98, start: 0.18, duration: 0.55, gain: 0.15, wave: 'sine' },
        ],
        lengthMs: 760,
      };
    case 'alarm':
      return {
        notes: [
          { freq: 880, start: 0, duration: 0.14, gain: 0.22, wave: 'square' },
          { freq: 880, start: 0.2, duration: 0.14, gain: 0.22, wave: 'square' },
          { freq: 1174.66, start: 0.4, duration: 0.24, gain: 0.2, wave: 'square' },
        ],
        lengthMs: 700,
      };
    case 'pulse':
      return {
        notes: [
          { freq: 440, start: 0, duration: 0.25, gain: 0.2, wave: 'triangle' },
          { freq: 554.37, start: 0.28, duration: 0.25, gain: 0.2, wave: 'triangle' },
          { freq: 659.25, start: 0.56, duration: 0.38, gain: 0.22, wave: 'triangle' },
        ],
        lengthMs: 960,
      };
    case 'chime':
    default:
      return {
        notes: [
          { freq: 587.33, start: 0, duration: 0.28, gain: 0.2, wave: 'sine' },
          { freq: 880.0, start: 0.14, duration: 0.5, gain: 0.18, wave: 'sine' },
        ],
        lengthMs: 700,
      };
  }
}

async function playSynthesizedOnce(
  tone: Exclude<ReminderSoundTone, 'custom'>,
  volume: number
): Promise<boolean> {
  const ctx = getAudioContext();
  if (!ctx) return false;

  try {
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    const { notes } = getTonePattern(tone);
    const now = ctx.currentTime;
    const safeVol = Math.min(1, Math.max(0.1, volume));

    notes.forEach(({ freq, start, duration, gain, wave = 'sine' }) => {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + start);

      const peak = gain * safeVol;
      amp.gain.setValueAtTime(0.0001, now + start);
      amp.gain.exponentialRampToValueAtTime(peak, now + start + 0.015);
      amp.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);

      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + duration + 0.03);
    });

    return true;
  } catch {
    return false;
  }
}

async function playCustomOnce(volume: number, uid?: string | null): Promise<boolean> {
  const stored = await loadCustomSound(uid);
  if (!stored) return false;

  stopActiveSound();

  const url = URL.createObjectURL(stored.blob);
  const audio = new Audio(url);
  audio.volume = Math.min(1, Math.max(0.1, volume));
  activeHtmlAudio = audio;
  activeHtmlAudioUrl = url;

  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      if (activeHtmlAudio === audio) {
        activeHtmlAudio = null;
      }
      if (activeHtmlAudioUrl === url) {
        URL.revokeObjectURL(url);
        activeHtmlAudioUrl = null;
      }
      resolve(ok);
    };

    audio.onended = () => finish(true);
    audio.onerror = () => finish(false);

    // Safety cap: stop very long audio tracks after 15 seconds so alerts stay calm
    const capTimer = window.setTimeout(() => {
      try {
        audio.pause();
      } catch {
        // Ignore
      }
      finish(true);
    }, 15000);

    audio.play().catch(() => {
      window.clearTimeout(capTimer);
      finish(false);
    });

    audio.addEventListener(
      'ended',
      () => {
        window.clearTimeout(capTimer);
      },
      { once: true }
    );
  });
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export async function playReminderSound(options?: {
  tone?: ReminderSoundTone;
  volume?: number;
  repeatMode?: ReminderRepeatMode;
  uid?: string | null;
}): Promise<boolean> {
  const tone = options?.tone ?? 'chime';
  const volume = options?.volume ?? 0.75;
  const repeatMode = options?.repeatMode ?? 'once';
  const maxPlays = repeatMode === 'repeat3' ? 3 : 1;

  stopActiveSound();
  const token = repeatStopToken;

  let playedAny = false;
  for (let i = 0; i < maxPlays; i++) {
    if (token !== repeatStopToken) break;

    let ok = false;
    if (tone === 'custom') {
      ok = await playCustomOnce(volume, options?.uid);
      if (!ok) {
        ok = await playSynthesizedOnce('chime', volume);
      }
    } else {
      ok = await playSynthesizedOnce(tone, volume);
      if (i < maxPlays - 1) {
        await waitMs(getTonePattern(tone).lengthMs + 220);
      }
    }

    if (ok) playedAny = true;
    if (tone === 'custom' && i < maxPlays - 1 && token === repeatStopToken) {
      await waitMs(350);
    }
  }

  return playedAny;
}

/** Backwards-compatible helper for simple chime calls */
export async function playReminderChime(): Promise<boolean> {
  return playReminderSound({ tone: 'chime', volume: 0.75, repeatMode: 'once' });
}
