import type { CategoryId } from "./categories";

/** Metadata + the actual audio bytes, stored together in IndexedDB. */
export type SoundRecord = {
  id: string;
  name: string;
  fileName: string;
  category: CategoryId;
  mimeType: string;
  size: number;
  duration: number | null;
  createdAt: number;
  blob: Blob;
};

const DB_NAME = "matchsound";
const DB_VERSION = 1;
const STORE = "sounds";

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("This browser does not support local storage for sounds (IndexedDB)."));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: "id" });
        store.createIndex("category", "category", { unique: false });
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };
    req.onerror = () => reject(req.error ?? new Error("Could not open local sound storage."));
    req.onblocked = () => reject(new Error("Local sound storage is blocked by another open tab."));
  });
  dbPromise.catch(() => {
    dbPromise = null;
  });
  return dbPromise;
}

function run<T>(
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T> | void,
): Promise<T | undefined> {
  return openDb().then(
    (db) =>
      new Promise<T | undefined>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const store = tx.objectStore(STORE);
        let result: T | undefined;
        const req = fn(store);
        if (req) req.onsuccess = () => (result = req.result);
        tx.oncomplete = () => resolve(result);
        tx.onerror = () => reject(tx.error ?? new Error("Storage error"));
        tx.onabort = () => reject(tx.error ?? new Error("Storage operation was aborted"));
      }),
  );
}

export async function getAllSounds(): Promise<SoundRecord[]> {
  const all = (await run<SoundRecord[]>("readonly", (s) => s.getAll())) ?? [];
  return all.sort((a, b) => a.createdAt - b.createdAt);
}

export async function putSound(record: SoundRecord): Promise<void> {
  await run("readwrite", (s) => s.put(record));
}

export async function deleteSound(id: string): Promise<void> {
  await run("readwrite", (s) => s.delete(id));
}

export async function setSoundCategory(id: string, category: CategoryId): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    const get = store.get(id);
    get.onsuccess = () => {
      const rec = get.result as SoundRecord | undefined;
      if (rec) store.put({ ...rec, category });
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Storage error"));
  });
}

/**
 * Commit a validated restore in one transaction. If clear or any put fails,
 * IndexedDB aborts the whole transaction, leaving the previous library intact.
 */
export async function writeRestoredSounds(
  records: SoundRecord[],
  mode: "add" | "replace",
): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    try {
      if (mode === "replace") store.clear();
      for (const record of records) store.put(record);
    } catch (err) {
      tx.abort();
      reject(err);
      return;
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Could not restore the sound library."));
    tx.onabort = () =>
      reject(
        tx.error ?? new Error("The restore was cancelled. Your previous library is unchanged."),
      );
  });
}

export function isQuotaError(err: unknown): boolean {
  return (
    err instanceof DOMException &&
    (err.name === "QuotaExceededError" || err.name === "NS_ERROR_DOM_QUOTA_REACHED")
  );
}
