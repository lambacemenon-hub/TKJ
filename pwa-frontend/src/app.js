import {
  enqueueSubmission,
  flushPendingSubmissions,
  getPendingSubmissions,
  retryFailedSubmissions,
} from "./utils/offlineQueue.js";

const byId = (id) => document.getElementById(id);

function updateConnectionStatus() {
  const label = byId("connection-status");
  const indicator = document.querySelector(".connection-dot");
  if (!label || !indicator) return;
  const online = navigator.onLine;
  label.textContent = online ? "Terhubung ke internet." : "Offline — aktivitas baru masuk ke antrean lokal.";
  indicator.classList.toggle("is-online", online);
  indicator.classList.toggle("is-offline", !online);
}

async function updateQueueStatus(message) {
  const queueStatus = byId("queue-status");
  if (!queueStatus) return;
  const pending = await getPendingSubmissions();
  const failed = pending.filter((entry) => entry.status === "failed").length;
  const queued = pending.length - failed;
  const retry = byId("retry-queue");
  if (retry) retry.disabled = failed === 0;
  queueStatus.textContent = message
    ?? `${queued} kiriman menunggu sinkronisasi${failed ? `; ${failed} perlu diperiksa` : ""}.`;
}

async function sendQueuedSubmission(entry) {
  return fetch("/api/offline-sync", {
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
  });
}

async function synchronizeQueue() {
  if (!navigator.onLine) {
    await updateQueueStatus("Perangkat offline; kiriman tetap tersimpan di perangkat ini.");
    return;
  }
  try {
    const result = await flushPendingSubmissions(sendQueuedSubmission);
    await updateQueueStatus(
      result.sent
        ? `${result.sent} kiriman berhasil disinkronkan.`
        : result.blocked
          ? "Antrean tertahan. Periksa koneksi atau minta pengelola mengaktifkan layanan sinkronisasi."
          : undefined,
    );
  } catch (error) {
    await updateQueueStatus(
      error instanceof Error
        ? `Antrean tidak dapat diproses: ${error.message}`
        : "Antrean tidak dapat diproses. Coba kembali.",
    );
  }
}

async function saveOfflineActivity(type, message, payload) {
  const output = byId("activity-message");
  try {
    const { entry, backgroundSyncRequested, backgroundSyncError } =
      await enqueueSubmission(type, payload);
    if (output) output.textContent = `${message} disimpan untuk sinkronisasi (ID ${entry.id.slice(0, 8)}).`;
    if (output && !backgroundSyncRequested) {
      output.textContent += backgroundSyncError
        ? ` Pendaftaran sinkronisasi otomatis gagal: ${backgroundSyncError}.`
        : " Sinkronisasi otomatis tidak tersedia; gunakan tombol sinkronisasi.";
    }
    await updateQueueStatus();
  } catch (error) {
    if (output) output.textContent = error instanceof Error ? error.message : "Kiriman tidak dapat disimpan.";
  }
}

function configureLoginMockup() {
  const form = byId("login-form");
  if (!form) return;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const message = byId("login-message");
    if (message) {
      message.textContent = "Ini mockup. Autentikasi Google OIDC belum dihubungkan dan data masuk tidak dikirim atau disimpan.";
    }
    form.reset();
  });
}

function configureConnectionExercise() {
  const form = byId("connection-form");
  if (!form) return;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const output = byId("connection-result");
    if (!output) return;
    const sameEndpoint = data.get("portA") === data.get("portB");
    output.textContent = sameEndpoint
      ? "Pilih dua port yang berbeda untuk menguji koneksi."
      : "Simulasi selesai. Periksa kesesuaian VLAN pada materi sebelum menghubungkan perangkat.";
  });
}

function configureServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("./sw.js", { type: "module" })
    .then(() => updateQueueStatus())
    .catch(() => {
      const status = byId("activity-message");
      if (status) status.textContent = "Penyimpanan offline tidak tersedia. Periksa pengaturan browser.";
    });
}

configureLoginMockup();
configureConnectionExercise();
updateConnectionStatus();
window.addEventListener("online", () => {
  updateConnectionStatus();
  void synchronizeQueue();
});
window.addEventListener("offline", updateConnectionStatus);
byId("save-quiz")?.addEventListener("click", () => {
  void saveOfflineActivity("formative-quiz", "Jawaban kuis", {
    activityId: "demo-quiz-vlan-01",
    answers: ["vlan-10"],
  });
});
byId("save-logbook")?.addEventListener("click", () => {
  void saveOfflineActivity("pkl-logbook", "Catatan logbook", {
    activityId: "demo-logbook-01",
    note: "Latihan konfigurasi VLAN pada topologi dasar.",
    recordedAt: new Date().toISOString(),
  });
});
byId("sync-now")?.addEventListener("click", () => {
  void synchronizeQueue();
});
byId("retry-queue")?.addEventListener("click", async () => {
  const output = byId("activity-message");
  try {
    const count = await retryFailedSubmissions();
    if (output) output.textContent = count
      ? `${count} kiriman dimasukkan kembali ke antrean.`
      : "Tidak ada kiriman gagal untuk dicoba ulang.";
    await updateQueueStatus();
  } catch (error) {
    if (output) output.textContent = error instanceof Error
      ? `Kiriman gagal tidak dapat dicoba ulang: ${error.message}`
      : "Kiriman gagal tidak dapat dicoba ulang.";
  }
});
configureServiceWorker();
