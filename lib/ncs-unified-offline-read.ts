"use client";

/** V270: strictly desktop-only read snapshots. Never queue or replay payments. */
const DB_NAME = "ncs-v270-unified-read-cache";
const STORE = "verified-reads";
const MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;
const LOCAL_ORIGIN = "http://127.0.0.1:32145";

export type NcsReadMode = "live" | "offline_snapshot";
export function ncsDesktop(): boolean {
  return typeof window !== "undefined" && window.location.origin === LOCAL_ORIGIN;
}

type Entry = { id: string; data: string; savedAt: number };
function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB_NAME, 1);
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE, { keyPath: "id" });
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error || new Error("INDEXEDDB_OPEN_FAILED"));
  });
}
async function put(id: string, data: string): Promise<void> {
  const db = await database();
  try {
    await new Promise<void>((resolve, reject) => {
      const t = db.transaction(STORE, "readwrite");
      t.objectStore(STORE).put({ id, data, savedAt: Date.now() } satisfies Entry);
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error || new Error("CACHE_WRITE_FAILED"));
      t.onabort = () => reject(t.error || new Error("CACHE_WRITE_ABORTED"));
    });
  } finally { db.close(); }
}
async function get(id: string): Promise<Entry | null> {
  const db = await database();
  try {
    return await new Promise((resolve, reject) => {
      const t = db.transaction(STORE, "readonly");
      const r = t.objectStore(STORE).get(id);
      r.onsuccess = () => resolve((r.result as Entry | undefined) || null);
      r.onerror = () => reject(r.error || new Error("CACHE_READ_FAILED"));
    });
  } finally { db.close(); }
}

/** Cache only validated, authenticated GET JSON; never cache unauthorized responses. */
export async function ncsReadWithOfflineSnapshot(
  key: string,
  fetchLive: () => Promise<Response>,
  validate: (json: unknown) => boolean,
): Promise<{ response: Response; mode: NcsReadMode; savedAt?: number }> {
  const permitted = ncsDesktop() && /^[a-z0-9:_?=\-]{3,180}$/i.test(key);
  try {
    const response = await fetchLive();
    if (response.status === 401 || response.status === 403) return { response, mode: "live" };
    if (response.ok) {
      const raw = await response.clone().text();
      let json: unknown;
      try { json = JSON.parse(raw); } catch { json = null; }
      if (validate(json)) {
        if (permitted) {
          try { await put(key, raw); } catch (error) { console.warn("V270_READ_CACHE_SAVE_FAILED", error); }
        }
        return { response, mode: "live" };
      }
      // Never replace a malformed 2xx response with old financial figures.
      return { response, mode: "live" };
    }
    if (![502,503,504].includes(response.status)) return { response, mode: "live" };
  } catch (error) {
    if (!permitted) throw error;
    if (error instanceof Error && error.name === "AbortError" && navigator.onLine) {
      // Timeouts when the cloud endpoint is unreachable may use a clearly marked snapshot.
    }
  }
  if (!permitted) throw new Error("LIVE_READ_UNAVAILABLE");
  const cached = await get(key);
  if (!cached || Date.now() - cached.savedAt > MAX_AGE_MS) throw new Error("NO_RECENT_OFFLINE_SNAPSHOT");
  let json: unknown;
  try { json = JSON.parse(cached.data); } catch { throw new Error("OFFLINE_SNAPSHOT_CORRUPT"); }
  if (!validate(json)) throw new Error("OFFLINE_SNAPSHOT_SCHEMA_INVALID");
  const response = new Response(cached.data, { status: 200, headers: { "content-type": "application/json", "x-ncs-snapshot": "offline" } });
  return { response, mode: "offline_snapshot", savedAt: cached.savedAt };
}

export async function ncsStoreCustomerDirectory(rows: unknown[]): Promise<void> {
  if (!ncsDesktop()) return;
  if (!Array.isArray(rows) || !rows.every(x => x != null && typeof x === "object" && Number.isSafeInteger((x as {id?:number}).id))) return;
  await put("customers:directory", JSON.stringify(rows));
}
export async function ncsLoadCustomerDirectory<T>(): Promise<{ rows: T[]; savedAt: number } | null> {
  if (!ncsDesktop()) return null;
  const cached = await get("customers:directory");
  if (!cached || Date.now() - cached.savedAt > MAX_AGE_MS) return null;
  const rows: unknown = JSON.parse(cached.data);
  if (!Array.isArray(rows)) return null;
  return { rows: rows as T[], savedAt: cached.savedAt };
}
