export interface StoredCustomSound {
  name: string;
  type: string;
  size: number;
  blob: Blob;
  updatedAt: number;
}

const DB_NAME = 'taskflow_media_v1';
const DB_VERSION = 1;
const STORE_NAME = 'custom_sounds';
const SOUND_KEY_PREFIX = 'reminder_alarm_';

function getSoundKey(uid?: string | null): string {
  const safeUid = uid?.trim();
  return safeUid ? `${SOUND_KEY_PREFIX}${safeUid}` : `${SOUND_KEY_PREFIX}default`;
}

export const CUSTOM_SOUND_MAX_BYTES = 5 * 1024 * 1024; // 5 MB
export const CUSTOM_SOUND_ACCEPT = 'audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/x-m4a,audio/webm,.mp3,.wav,.ogg,.m4a,.webm';

function openSoundDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('Your browser does not support saving custom audio files.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Unable to open local sound storage.'));
  });
}

export function validateCustomSoundFile(file: File): string | null {
  if (!file) return 'Please choose an audio file.';
  const looksLikeAudio =
    file.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|webm)$/i.test(file.name);
  if (!looksLikeAudio) {
    return 'Please choose an audio file (MP3, WAV, OGG, M4A, or WebM).';
  }
  if (file.size === 0) {
    return 'This audio file appears to be empty.';
  }
  if (file.size > CUSTOM_SOUND_MAX_BYTES) {
    return 'Audio file must be 5 MB or smaller.';
  }
  return null;
}

export async function saveCustomSound(file: File, uid?: string | null): Promise<StoredCustomSound> {
  const error = validateCustomSoundFile(file);
  if (error) {
    throw new Error(error);
  }

  const record: StoredCustomSound = {
    name: file.name.slice(0, 120),
    type: file.type || 'audio/mpeg',
    size: file.size,
    blob: file,
    updatedAt: Date.now(),
  };

  const db = await openSoundDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record, getSoundKey(uid));
    tx.oncomplete = () => {
      db.close();
      resolve(record);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Unable to save custom sound.'));
    };
  });
}

export async function loadCustomSound(uid?: string | null): Promise<StoredCustomSound | null> {
  try {
    const db = await openSoundDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const request = tx.objectStore(STORE_NAME).get(getSoundKey(uid));
      request.onsuccess = () => {
        db.close();
        const result = request.result as StoredCustomSound | undefined;
        resolve(result && result.blob instanceof Blob ? result : null);
      };
      request.onerror = () => {
        db.close();
        resolve(null);
      };
    });
  } catch {
    return null;
  }
}

export async function deleteCustomSound(uid?: string | null): Promise<void> {
  try {
    const db = await openSoundDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(getSoundKey(uid));
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    // Ignore delete failures in restricted storage contexts
  }
}
