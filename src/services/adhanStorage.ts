/**
 * IndexedDB storage for the user's custom local Adhan audio file.
 * Keeps audio binary strictly on the user's device — never uploaded, no external URLs needed.
 */

const DB_NAME = 'redora-adhan-db-v1';
const STORE_NAME = 'files';
const CUSTOM_KEY = 'custom-adhan';

/**
 * Verified HTTPS Adhan recording (HTTP 200, audio/mpeg, direct CDN without redirect).
 * Used automatically whenever the user has not uploaded a custom local Adhan file.
 * Note: played on the untainted direct <audio> element because this CDN omits CORS headers.
 */
export const DEFAULT_ADHAN_URL = 'https://cdn.aladhan.com/audio/adhans/a1.mp3';

export interface StoredAdhanMeta {
  name: string;
  size: number;
  type: string;
  updatedAt: number;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this environment.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open Adhan storage.'));
  });
}

export async function saveCustomAdhanFile(file: File): Promise<StoredAdhanMeta> {
  const db = await openDb();
  const meta: StoredAdhanMeta = {
    name: file.name,
    size: file.size,
    type: file.type || 'audio/mpeg',
    updatedAt: Date.now(),
  };
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put({ blob: file, meta }, CUSTOM_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save Adhan audio.'));
  });
  db.close();
  return meta;
}

export async function loadCustomAdhanBlob(): Promise<Blob | null> {
  try {
    const db = await openDb();
    const record = await new Promise<{ blob: Blob; meta: StoredAdhanMeta } | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(CUSTOM_KEY);
      req.onsuccess = () => resolve(req.result as { blob: Blob; meta: StoredAdhanMeta } | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return record?.blob ?? null;
  } catch {
    return null;
  }
}

export async function deleteCustomAdhanFile(): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(CUSTOM_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to remove Adhan audio.'));
  });
  db.close();
}
