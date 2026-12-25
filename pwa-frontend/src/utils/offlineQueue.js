const DATABASE_NAME = "tkj-lms-offline";
const DATABASE_VERSION = 1;
const STORE_NAME = "submissions";
const MAX_PAYLOAD_BYTES = 128 * 1024;
const MAX_ATTEMPTS = 8;
const BASE_BACKOFF_MS = 1_000;
const MAX_BACKOFF_MS = 30 * 60 * 1_000;

let activeFlush = null;

function openQueueDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        const store = database.createObjectStore(STORE_NAME, { keyPath: "id" });
        store.createIndex("timestamp", "timestamp", { unique: false });
        store.createIndex("status", "status", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Basis data offline gagal dibuka."));
    request.onblocked = () => reject(new Error("Pembaruan basis data offline tertunda oleh tab lain."));
  });
}

function transact(mode, operation) {
  return openQueueDatabase().then((database) => new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, mode);
    const store = transaction.objectStore(STORE_NAME);
    let result;
    try {
      result = operation(store);
    } catch (error) {
      database.close();
      reject(error);
      return;
    }
    transaction.oncomplete = () => {
      database.close();
      resolve(result);
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error ?? new Error("Transaksi antrean offline gagal."));
    };
    transaction.onabort = () => {
      database.close();
      reject(transaction.error ?? new Error("Transaksi antrean offline dibatalkan."));
    };
  }));
}

export async function enqueueSubmission(type, payload) {
  if (!["formative-quiz", "pkl-logbook", "ukk-logbook"].includes(type)) {
    throw new TypeError("Jenis kiriman offline tidak didukung.");
  }
  if (payload === null || typeof payload !== "object" || Array.isArray(payload)) {
    throw new TypeError("Isi kiriman harus berupa objek.");
  }
  const serialized = JSON.stringify(payload);
  if (new TextEncoder().encode(serialized).byteLength > MAX_PAYLOAD_BYTES) {
    throw new RangeError("Kiriman terlalu besar untuk antrean offline.");
  }
  if (!globalThis.crypto?.randomUUID) {
    throw new Error("Peramban ini belum menyediakan generator ID aman.");
  }

  const entry = {
    id: crypto.randomUUID(),
    timestamp: Date.now(),
    type,
    payload: JSON.parse(serialized),
    status: "pending",
    attempts: 0,
    nextAttemptAt: 0,
  };
  await transact("readwrite", (store) => store.add(entry));
  try {
    return {
      entry,
      backgroundSyncRequested: await requestBackgroundSync(),
      backgroundSyncError: "",
    };
  } catch (error) {
    return {
      entry,
      backgroundSyncRequested: false,
      backgroundSyncError: error instanceof Error ? error.message : "Background Sync gagal didaftarkan.",
    };
  }
}

export async function getPendingSubmissions() {
  const entries = await transact("readonly", (store) => new Promise((resolve, reject) => {
    const request = store.index("timestamp").getAll();
    request.onsuccess = () => resolve(request.result
      .filter((entry) => entry.status === "pending" || entry.status === "failed")
      .sort((left, right) => left.timestamp - right.timestamp || left.id.localeCompare(right.id)));
    request.onerror = () => reject(request.error ?? new Error("Antrean offline gagal dibaca."));
  }));
  return entries;
}

function updateEntry(id, change) {
  return transact("readwrite", (store) => new Promise((resolve, reject) => {
    const request = store.get(id);
    request.onsuccess = () => {
      if (!request.result) {
        resolve();
        return;
      }
      store.put({ ...request.result, ...change });
      resolve();
    };
    request.onerror = () => reject(request.error ?? new Error("Status kiriman offline gagal diperbarui."));
  }));
}

function deleteEntry(id) {
  return transact("readwrite", (store) => store.delete(id));
}

function retryDelay(attempts) {
  const cap = Math.min(MAX_BACKOFF_MS, BASE_BACKOFF_MS * (2 ** Math.max(0, attempts - 1)));
  return Math.floor(cap * (0.75 + Math.random() * 0.5));
}

function isRetryableTransportError(error) {
  return error instanceof TypeError
    || (typeof DOMException !== "undefined"
      && error instanceof DOMException
      && ["AbortError", "NetworkError", "TimeoutError"].includes(error.name));
}

function withQueueLock(operation) {
  const lockManager = globalThis.navigator?.locks;
  return lockManager
    ? lockManager.request("tkj-offline-queue-sync", { mode: "exclusive" }, operation)
    : operation();
}

export async function flushPendingSubmissions(send, { now = Date.now() } = {}) {
  if (activeFlush) return activeFlush;
  if (typeof send !== "function") throw new TypeError("Fungsi pengiriman wajib disediakan.");

  activeFlush = withQueueLock(async () => {
    let sent = 0;
    let blocked = false;
    const pending = await getPendingSubmissions();

    for (const entry of pending) {
      if (entry.status === "failed") {
        blocked = true;
        break;
      }
      if (entry.nextAttemptAt > now) {
        blocked = true;
        break;
      }
      try {
        const response = await send(entry);
        if (response.ok) {
          await deleteEntry(entry.id);
          sent += 1;
          continue;
        }
        if (response.status === 408 || response.status === 429 || response.status >= 500) {
          const attempts = entry.attempts + 1;
          await updateEntry(entry.id, {
            status: attempts >= MAX_ATTEMPTS ? "failed" : "pending",
            attempts,
            nextAttemptAt: now + retryDelay(attempts),
            lastError: `HTTP ${response.status}`,
          });
          blocked = true;
          break;
        }
        await updateEntry(entry.id, {
          status: "failed",
          attempts: entry.attempts + 1,
          lastError: `HTTP ${response.status}`,
        });
        blocked = true;
        break;
      } catch (error) {
        if (!isRetryableTransportError(error)) throw error;
        const attempts = entry.attempts + 1;
        await updateEntry(entry.id, {
          status: attempts >= MAX_ATTEMPTS ? "failed" : "pending",
          attempts,
          nextAttemptAt: now + retryDelay(attempts),
          lastError: "Koneksi tidak tersedia",
        });
        blocked = true;
        break;
      }
    }
    return { sent, blocked };
  }).finally(() => {
    activeFlush = null;
  });

  return activeFlush;
}

export async function retryFailedSubmissions() {
  const entries = await getPendingSubmissions();
  const failed = entries.filter((entry) => entry.status === "failed");
  for (const entry of failed) {
    await updateEntry(entry.id, {
      status: "pending",
      attempts: 0,
      nextAttemptAt: 0,
      lastError: "",
    });
  }
  return failed.length;
}

export async function requestBackgroundSync() {
  if (!("serviceWorker" in navigator)) return false;
  const registration = await navigator.serviceWorker.ready;
  if (!("sync" in registration)) return false;
  await registration.sync.register("tkj-offline-submissions");
  return true;
}
