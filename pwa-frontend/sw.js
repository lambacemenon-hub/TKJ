import { flushPendingSubmissions } from "./src/utils/offlineQueue.js";

const CACHE_VERSION = "tkj-pwa-v1";
const APP_SHELL = [
  "./",
  "./index.html",
  "./dashboard.html",
  "./styles.css",
  "./manifest.json",
  "./assets/icon.svg",
  "./src/app.js",
  "./src/utils/offlineQueue.js",
];
const PUBLIC_API_CACHE = "tkj-public-api-v1";
const OFFLINE_API_RESPONSE = JSON.stringify({
  offline: true,
  message: "Layanan belum dapat dijangkau. Coba lagi setelah koneksi pulih.",
});
const OFFLINE_CACHE_TIMESTAMP = "X-TKJ-Offline-Cached-At";

function isCacheablePublicResponse(response) {
  const cacheControl = response.headers.get("Cache-Control") ?? "";
  const maxAge = cacheControl.match(/(?:^|,)\s*max-age=(\d+)/i);
  const maxAgeSeconds = maxAge ? Number(maxAge[1]) : 0;
  return response.ok
    && /\bpublic\b/i.test(cacheControl)
    && !/\b(private|no-store|no-cache)\b/i.test(cacheControl)
    && !/\bcookie\b/i.test(response.headers.get("Vary") ?? "")
    && !response.headers.has("Set-Cookie")
    && Number.isFinite(maxAgeSeconds)
    && maxAgeSeconds > 0;
}

function getFreshCachedResponse(response) {
  const cachedAt = Number(response.headers.get(OFFLINE_CACHE_TIMESTAMP));
  const cacheControl = response.headers.get("Cache-Control") ?? "";
  const maxAge = cacheControl.match(/(?:^|,)\s*max-age=(\d+)/i);
  const maxAgeSeconds = maxAge ? Number(maxAge[1]) : 0;
  const age = Date.now() - cachedAt;
  if (
    !Number.isFinite(cachedAt)
    || !Number.isFinite(maxAgeSeconds)
    || maxAgeSeconds <= 0
    || age < 0
    || age > maxAgeSeconds * 1_000
  ) return null;

  const headers = new Headers(response.headers);
  headers.delete(OFFLINE_CACHE_TIMESTAMP);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(
        names
          .filter((name) => name.startsWith("tkj-") && name !== CACHE_VERSION && name !== PUBLIC_API_CACHE)
          .map((name) => caches.delete(name)),
      ))
      .then(() => self.clients.claim()),
  );
});

async function networkFirstApi(request) {
  const url = new URL(request.url);
  const cacheablePublicCatalog = request.method === "GET" && url.pathname === "/api/public-course-catalog";
  let response;
  try {
    response = await fetch(request);
  } catch {
    if (cacheablePublicCatalog) {
      const cached = await caches.match(request);
      if (cached) {
        const freshResponse = getFreshCachedResponse(cached);
        if (freshResponse) return freshResponse;
      }
    }
    return new Response(OFFLINE_API_RESPONSE, {
      status: 503,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }

  if (cacheablePublicCatalog && isCacheablePublicResponse(response)) {
    try {
      const cache = await caches.open(PUBLIC_API_CACHE);
      const headers = new Headers(response.headers);
      headers.set(OFFLINE_CACHE_TIMESTAMP, String(Date.now()));
      await cache.put(request, new Response(response.clone().body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      }));
    } catch (error) {
      console.warn("Katalog publik tidak dapat disimpan untuk akses offline.", error);
    }
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith("/api/")) {
    event.respondWith(networkFirstApi(request));
    return;
  }

  if (request.method !== "GET") return;
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => (
        await caches.match(request)
        ?? await caches.match("./dashboard.html")
        ?? await caches.match("./index.html")
      )),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => cached ?? fetch(request)),
  );
});

self.addEventListener("sync", (event) => {
  if (event.tag !== "tkj-offline-submissions") return;
  event.waitUntil(
    flushPendingSubmissions(async (entry) => fetch("/api/offline-sync", {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": entry.id,
      },
      body: JSON.stringify({
        id: entry.id,
        timestamp: entry.timestamp,
        type: entry.type,
        payload: entry.payload,
      }),
    })),
  );
});
