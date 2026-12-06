import type { StateStorage } from "zustand/middleware";

/**
 * Tiny IndexedDB adapter for zustand/persist.
 * localStorage only holds ~5 MB; product photos uploaded from the admin
 * (WebP data URLs) need more room. This keeps everything in the browser
 * until the project is connected to Supabase.
 */
const DB = "el-closet-de-cata";
const STORE = "kv";

let dbPromise: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const req = fn(tx.objectStore(STORE));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }),
  );
}

export const idbStorage: StateStorage = {
  getItem: async (name) => {
    if (typeof indexedDB === "undefined") return null;
    try {
      return ((await run("readonly", (s) => s.get(name))) as string | undefined) ?? null;
    } catch {
      return localStorage.getItem(name);
    }
  },
  setItem: async (name, value) => {
    if (typeof indexedDB === "undefined") return;
    try {
      await run("readwrite", (s) => s.put(value, name));
    } catch {
      try {
        localStorage.setItem(name, value);
      } catch {
        /* storage full: ignore in demo mode */
      }
    }
  },
  removeItem: async (name) => {
    if (typeof indexedDB === "undefined") return;
    await run("readwrite", (s) => s.delete(name));
  },
};
