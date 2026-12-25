"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
} from "firebase/firestore";
import {
  AlertCircle,
  Award,
  Bell,
  BookOpen,
  BriefcaseBusiness,
  CheckCircle2,
  Database,
  FilePenLine,
  LayoutDashboard,
  LogOut,
  Menu,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { auth, db } from "@/lib/firebase";
import {
  canAccessAdminWorkspace,
  canManageInventory,
  getAccountRole,
  type UserRole,
} from "@/lib/userRoles";
import { AdminAccountMenu } from "../AdminAccountMenu";
import shell from "../AdminDashboard.module.css";
import styles from "./InventoryManagement.module.css";

const assetConditions = ["Baik", "Cukup", "Rusak"] as const;
const assetStatuses = ["Tersedia", "Dipinjam", "Rusak", "Perbaikan"] as const;
const assetCategories = [
  "Perangkat Jaringan",
  "Kelengkapan Pembelajaran",
  "Perangkat Administrasi",
  "Mobiler",
  "Kategori Lain",
] as const;
const inventoryRoles: UserRole[] = [
  "Admin",
  "Guru",
  "Kepala Program",
  "Kepala Sekolah",
  "Kepala Bengkel",
];

type AssetCondition = (typeof assetConditions)[number];
type AssetStatus = (typeof assetStatuses)[number];
type StatusKind = "success" | "error" | "info";
type AccessStatus = "checking" | "authorized" | "denied";

type AssetItem = {
  id: string;
  code: string;
  name: string;
  category: string;
  categoryDetail: string;
  location: string;
  quantity: number;
  condition: AssetCondition;
  status: AssetStatus;
  description: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
};

type AssetForm = {
  code: string;
  name: string;
  category: string;
  categoryDetail: string;
  location: string;
  quantity: string;
  condition: AssetCondition;
  status: AssetStatus;
  description: string;
};

const initialForm: AssetForm = {
  code: "",
  name: "",
  category: "",
  categoryDetail: "",
  location: "",
  quantity: "1",
  condition: "Baik",
  status: "Tersedia",
  description: "",
};

function normalizeCondition(value: unknown): AssetCondition {
  return (
    assetConditions.find(
      (condition) => condition.toLowerCase() === String(value).toLowerCase(),
    ) ?? "Baik"
  );
}

function normalizeStatus(value: unknown): AssetStatus {
  return (
    assetStatuses.find(
      (status) => status.toLowerCase() === String(value).toLowerCase(),
    ) ?? "Tersedia"
  );
}

async function fetchAssets(): Promise<AssetItem[]> {
  const snapshot = await getDocs(
    query(collection(db, "assets"), orderBy("createdAt", "desc")),
  );

  return snapshot.docs.map((document) => {
    const data = document.data();
    const storedCategory =
      typeof data.category === "string" ? data.category : "";
    const isStandardCategory = assetCategories.some(
      (category) => category === storedCategory,
    );
    return {
      id: document.id,
      code: typeof data.code === "string" ? data.code : "",
      name: typeof data.name === "string" ? data.name : "Aset tanpa nama",
      category: isStandardCategory
        ? storedCategory
        : storedCategory
          ? "Kategori Lain"
          : "Kategori Lain",
      categoryDetail:
        typeof data.categoryDetail === "string"
          ? data.categoryDetail
          : isStandardCategory
            ? ""
            : storedCategory || "Tidak dikategorikan",
      location:
        typeof data.location === "string" ? data.location : "Belum ditentukan",
      quantity:
        typeof data.quantity === "number" && data.quantity > 0
          ? data.quantity
          : 1,
      condition: normalizeCondition(data.condition),
      status: normalizeStatus(data.status),
      description:
        typeof data.description === "string" ? data.description : "",
      createdAt:
        data.createdAt instanceof Timestamp ? data.createdAt : null,
      updatedAt:
        data.updatedAt instanceof Timestamp ? data.updatedAt : null,
    };
  });
}

function getStatusClass(status: AssetStatus) {
  if (status === "Tersedia") {
    return styles.badgeAvailable;
  }
  if (status === "Dipinjam") {
    return styles.badgeBorrowed;
  }
  if (status === "Rusak") {
    return styles.badgeDamaged;
  }
  return styles.badgeRepair;
}

export function InventoryManagement() {
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [accessStatus, setAccessStatus] =
    useState<AccessStatus>("checking");
  const [accountRole, setAccountRole] = useState<UserRole | null>(null);
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [form, setForm] = useState<AssetForm>(initialForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [queryText, setQueryText] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [listError, setListError] = useState("");
  const [status, setStatus] = useState("");
  const [statusKind, setStatusKind] = useState<StatusKind>("info");
  const canEditInventory = canManageInventory(accountRole);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.replace("/login");
    } catch {
      setStatusKind("error");
      setStatus("Gagal keluar. Periksa koneksi dan coba kembali.");
    }
  };

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace("/login");
        return;
      }

      const role = await getAccountRole(user);
      if (!active) {
        return;
      }
      setAccountRole(role);
      if (role && inventoryRoles.includes(role)) {
        setAccessStatus("authorized");
      } else {
        setAccessStatus("denied");
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [router]);

  const loadAssets = useCallback(async () => {
    try {
      const items = await fetchAssets();
      setAssets(items);
      setListError("");
    } catch {
      setListError(
        "Daftar aset gagal dimuat. Periksa izin Firestore dan koneksi.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (accessStatus !== "authorized") {
      return;
    }

    let active = true;
    const load = async () => {
      try {
        const items = await fetchAssets();
        if (active) {
          setAssets(items);
          setListError("");
        }
      } catch {
        if (active) {
          setListError(
            "Daftar aset gagal dimuat. Periksa izin Firestore dan koneksi.",
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [accessStatus]);

  const filteredAssets = useMemo(() => {
    const keyword = queryText.trim().toLowerCase();
    if (!keyword) {
      return assets;
    }

    return assets.filter((asset) =>
      [
        asset.code,
        asset.name,
        asset.category,
        asset.categoryDetail,
        asset.location,
        asset.status,
        asset.condition,
      ].some((value) => value.toLowerCase().includes(keyword)),
    );
  }, [assets, queryText]);

  const summary = useMemo(
    () => ({
      total: assets.reduce((sum, asset) => sum + asset.quantity, 0),
      available: assets
        .filter((asset) => asset.status === "Tersedia")
        .reduce((sum, asset) => sum + asset.quantity, 0),
      borrowed: assets
        .filter((asset) => asset.status === "Dipinjam")
        .reduce((sum, asset) => sum + asset.quantity, 0),
      attention: assets
        .filter(
          (asset) =>
            asset.status === "Rusak" || asset.status === "Perbaikan",
        )
        .reduce((sum, asset) => sum + asset.quantity, 0),
    }),
    [assets],
  );

  const updateForm = (field: keyof AssetForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(initialForm);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canEditInventory) {
      setStatusKind("error");
      setStatus(
        "Inventaris hanya dapat diubah oleh Admin, Kepala Program, atau Kepala Bengkel.",
      );
      return;
    }
    setStatus("");

    const code = form.code.trim().toUpperCase();
    const name = form.name.trim();
    const category = form.category.trim();
    const categoryDetail = form.categoryDetail.trim();
    const location = form.location.trim();
    const quantity = Number(form.quantity);
    const description = form.description.trim();

    if (
      !code ||
      !name ||
      !category ||
      (category === "Kategori Lain" && !categoryDetail) ||
      !location ||
      !Number.isInteger(quantity) ||
      quantity < 1
    ) {
      setStatusKind("error");
      setStatus(
        category === "Kategori Lain" && !categoryDetail
          ? "Keterangan kategori lain wajib diisi."
          : "Kode, nama aset, kategori, lokasi, dan jumlah valid wajib diisi.",
      );
      return;
    }

    setIsSaving(true);
    const payload = {
      code,
      name,
      category,
      categoryDetail:
        category === "Kategori Lain" ? categoryDetail : "",
      location,
      quantity,
      condition: form.condition,
      status: form.status,
      description,
      updatedAt: serverTimestamp(),
    };

    try {
      if (editingId) {
        await updateDoc(doc(db, "assets", editingId), payload);
        setStatusKind("success");
        setStatus(`Aset ${name} berhasil diperbarui.`);
      } else {
        await addDoc(collection(db, "assets"), {
          ...payload,
          createdAt: serverTimestamp(),
        });
        setStatusKind("success");
        setStatus(`Aset ${name} berhasil ditambahkan.`);
      }
      resetForm();
      await loadAssets();
    } catch {
      setStatusKind("error");
      setStatus(
        "Aset gagal disimpan. Periksa izin Firestore dan koneksi internet.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleEdit = (asset: AssetItem) => {
    if (!canEditInventory) return;
    setEditingId(asset.id);
    setForm({
      code: asset.code,
      name: asset.name,
      category: asset.category,
      categoryDetail: asset.categoryDetail,
      location: asset.location,
      quantity: String(asset.quantity),
      condition: asset.condition,
      status: asset.status,
      description: asset.description,
    });
    setStatusKind("info");
    setStatus(`Mengubah aset ${asset.name}.`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (asset: AssetItem) => {
    if (!canEditInventory) return;
    const confirmed = window.confirm(
      `Hapus aset ${asset.name} dari inventaris?`,
    );
    if (!confirmed) {
      return;
    }

    try {
      await deleteDoc(doc(db, "assets", asset.id));
      setStatusKind("success");
      setStatus(`Aset ${asset.name} berhasil dihapus.`);
      await loadAssets();
    } catch {
      setStatusKind("error");
      setStatus(
        "Aset gagal dihapus. Periksa izin Firestore dan koneksi internet.",
      );
    }
  };

  if (accessStatus === "checking") {
    return (
      <div className={shell.loading}>
        <span className={shell.loadingSpinner} />
        Memeriksa akses admin...
      </div>
    );
  }

  if (accessStatus === "denied") {
    return (
      <main className={styles.accessPage}>
        <section className={styles.accessCard} role="alert">
          <span className={styles.accessIcon}>
            <ShieldAlert aria-hidden="true" size={34} />
          </span>
          <p className={styles.accessEyebrow}>Akses dibatasi</p>
          <h1>Otoritas inventaris belum tersedia</h1>
          <p>
            Role <strong>{accountRole ?? "akun ini"}</strong> belum memiliki
            akses ke halaman Inventaris Aset.
          </p>
          <p>
            Hubungi administrator untuk mendapatkan otoritas sebelum membuka
            halaman ini.
          </p>
          <Link href="/login" className={styles.accessButton}>
            Kembali ke halaman login
          </Link>
        </section>
      </main>
    );
  }

  return (
    <div className={shell.page}>
      <aside
        className={`${shell.sidebar} ${isMenuOpen ? shell.sidebarOpen : ""}`}
      >
        <div className={shell.sidebarHeader}>
          <Link href="/" className={shell.brand}>
            <Image
              src="/tkj-logo.png"
              alt="Logo TKJ SMKN 2 Kolaka"
              width={46}
              height={46}
              className={shell.logo}
              priority
            />
            <span>
              <strong>TKJ SMKN 2</strong>
              <small>Portal Admin</small>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setIsMenuOpen(false)}
            aria-label="Tutup menu"
            className={shell.closeMenu}
          >
            <X aria-hidden="true" size={20} />
          </button>
        </div>

        <nav className={shell.navigation} aria-label="Navigasi admin">
          <p className={shell.navigationLabel}>Menu Utama</p>
          {canAccessAdminWorkspace(accountRole) ? (
            <>
              <Link href="/admin" className={shell.navigationItem}>
                <LayoutDashboard aria-hidden="true" size={19} />
                <span>Dashboard</span>
              </Link>
              <Link href="/admin/users" className={shell.navigationItem}>
                <Users aria-hidden="true" size={19} />
                <span>Pengguna</span>
              </Link>
              <Link href="/admin/profile" className={shell.navigationItem}>
                <FilePenLine aria-hidden="true" size={19} />
                <span>Input Profil</span>
              </Link>
            </>
          ) : null}
          <Link
            href="/admin/inventory"
            className={`${shell.navigationItem} ${shell.active}`}
          >
            <Database aria-hidden="true" size={19} />
            <span>Inventaris Aset</span>
            <span className={shell.activeDot} />
          </Link>
          {canAccessAdminWorkspace(accountRole) ? (
            <>
              <Link href="/admin/lms" className={shell.navigationItem}>
                <BookOpen aria-hidden="true" size={19} />
                <span>LMS</span>
              </Link>
              <Link href="/admin/ukk" className={shell.navigationItem}>
                <Award aria-hidden="true" size={19} />
                <span>UKK</span>
              </Link>
            </>
          ) : null}
          {accountRole && inventoryRoles.includes(accountRole) ? (
            <Link href="/admin/pkl" className={shell.navigationItem}>
              <BriefcaseBusiness aria-hidden="true" size={19} />
              <span>PKL</span>
            </Link>
          ) : null}
        </nav>

        <div className={shell.sidebarFooter}>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className={shell.navigationItem}
          >
            <LogOut aria-hidden="true" size={19} />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {isMenuOpen ? (
        <button
          type="button"
          aria-label="Tutup menu"
          onClick={() => setIsMenuOpen(false)}
          className={shell.overlay}
        />
      ) : null}

      <main className={shell.main}>
        <header className={shell.topbar}>
          <div className={shell.topbarLeft}>
            <button
              type="button"
              onClick={() => setIsMenuOpen(true)}
              aria-label="Buka menu"
              className={shell.menuButton}
            >
              <Menu aria-hidden="true" size={21} />
            </button>
            <div>
              <p className={shell.greeting}>Panel Administrasi</p>
              <h1 className={shell.pageTitle}>Inventaris Aset</h1>
            </div>
          </div>

          <div className={shell.topbarActions}>
            <label className={shell.search}>
              <Search aria-hidden="true" size={18} />
              <input
                type="search"
                placeholder="Cari aset..."
                aria-label="Cari aset"
                value={queryText}
                onChange={(event) => setQueryText(event.target.value)}
              />
            </label>
            <button
              type="button"
              aria-label="Notifikasi"
              className={shell.iconButton}
            >
              <Bell aria-hidden="true" size={20} />
              <span className={shell.notificationDot} />
            </button>
            <AdminAccountMenu onLogout={() => void handleLogout()} />
          </div>
        </header>

        <div className={shell.content}>
          <section className={shell.sectionHeading}>
            <div>
              <p className={shell.sectionEyebrow}>Manajemen Perangkat</p>
              <h2>Kelola aset Jurusan TKJ</h2>
            </div>
          </section>

          {!canEditInventory ? (
            <p className={styles.fieldHint} role="status">
              Mode baca: hanya Admin, Kepala Program, atau Kepala Bengkel yang
              dapat mengubah inventaris.
            </p>
          ) : null}

          <div className={styles.statsGrid}>
            <article className={styles.statCard}>
              <p>Total aset</p>
              <strong>{summary.total}</strong>
            </article>
            <article className={styles.statCard}>
              <p>Tersedia</p>
              <strong>{summary.available}</strong>
            </article>
            <article className={styles.statCard}>
              <p>Dipinjam</p>
              <strong>{summary.borrowed}</strong>
            </article>
            <article className={styles.statCard}>
              <p>Perlu perhatian</p>
              <strong>{summary.attention}</strong>
            </article>
          </div>

          <div
            className={`${styles.layout} ${
              canEditInventory ? "" : styles.readOnlyLayout
            }`}
          >
            {canEditInventory ? (
            <section className={styles.panel}>
              <div className={styles.panelHeading}>
                <div>
                  <h2>{editingId ? "Ubah Aset" : "Tambah Aset"}</h2>
                  <p>
                    Data disimpan ke koleksi <strong>assets</strong> Firestore.
                  </p>
                </div>
              </div>

              <form className={styles.form} onSubmit={handleSubmit}>
                <div className={styles.fieldGrid}>
                  <div className={styles.field}>
                    <label htmlFor="asset-code">Kode aset</label>
                    <input
                      id="asset-code"
                      type="text"
                      value={form.code}
                      onChange={(event) => updateForm("code", event.target.value)}
                      placeholder="TKJ-SWT-001"
                      required
                      className={styles.input}
                    />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="asset-quantity">Jumlah</label>
                    <input
                      id="asset-quantity"
                      type="number"
                      min="1"
                      step="1"
                      value={form.quantity}
                      onChange={(event) =>
                        updateForm("quantity", event.target.value)
                      }
                      required
                      className={styles.input}
                    />
                  </div>
                </div>

                <div className={styles.field}>
                  <label htmlFor="asset-name">Nama aset</label>
                  <input
                    id="asset-name"
                    type="text"
                    value={form.name}
                    onChange={(event) => updateForm("name", event.target.value)}
                    placeholder="Switch Managed 24 Port"
                    required
                    className={styles.input}
                  />
                </div>

                <div className={styles.fieldGrid}>
                  <div className={styles.field}>
                    <label htmlFor="asset-category">Kategori</label>
                    <select
                      id="asset-category"
                      value={form.category}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          category: event.target.value,
                          categoryDetail:
                            event.target.value === "Kategori Lain"
                              ? current.categoryDetail
                              : "",
                        }))
                      }
                      required
                      className={styles.input}
                    >
                      <option value="" disabled>
                        Pilih kategori
                      </option>
                      {assetCategories.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>

                    {form.category === "Kategori Lain" ? (
                      <div className={styles.field}>
                        <label htmlFor="asset-category-detail">
                          Keterangan kategori lain
                        </label>
                        <input
                          id="asset-category-detail"
                          type="text"
                          value={form.categoryDetail}
                          onChange={(event) =>
                            updateForm("categoryDetail", event.target.value)
                          }
                          placeholder="Contoh: Perangkat Keamanan"
                          required
                          className={styles.input}
                        />
                      </div>
                    ) : null}
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="asset-location">Lokasi</label>
                    <input
                      id="asset-location"
                      type="text"
                      value={form.location}
                      onChange={(event) =>
                        updateForm("location", event.target.value)
                      }
                      placeholder="Lab TKJ 1"
                      required
                      className={styles.input}
                    />
                  </div>

                </div>

                <div className={styles.fieldGrid}>
                  <div className={styles.field}>
                    <label htmlFor="asset-condition">Kondisi</label>
                    <select
                      id="asset-condition"
                      value={form.condition}
                      onChange={(event) =>
                        updateForm(
                          "condition",
                          event.target.value as AssetCondition,
                        )
                      }
                      className={styles.input}
                    >
                      {assetConditions.map((condition) => (
                        <option key={condition} value={condition}>
                          {condition}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="asset-status">Status</label>
                    <select
                      id="asset-status"
                      value={form.status}
                      onChange={(event) =>
                        updateForm("status", event.target.value as AssetStatus)
                      }
                      className={styles.input}
                    >
                      {assetStatuses.map((assetStatus) => (
                        <option key={assetStatus} value={assetStatus}>
                          {assetStatus}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className={styles.field}>
                  <label htmlFor="asset-description">Keterangan</label>
                  <textarea
                    id="asset-description"
                    value={form.description}
                    onChange={(event) =>
                      updateForm("description", event.target.value)
                    }
                    placeholder="Spesifikasi atau catatan aset"
                    className={`${styles.input} ${styles.textarea}`}
                  />
                </div>

                <div className={styles.formActions}>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className={styles.submitButton}
                  >
                    {editingId ? (
                      <CheckCircle2 aria-hidden="true" size={18} />
                    ) : (
                      <Plus aria-hidden="true" size={18} />
                    )}
                    {isSaving
                      ? "Menyimpan..."
                      : editingId
                        ? "Simpan perubahan"
                        : "Tambah aset"}
                  </button>
                  {editingId ? (
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={resetForm}
                      className={styles.secondaryButton}
                    >
                      Batal
                    </button>
                  ) : null}
                </div>

                {status ? (
                  <p
                    aria-live="polite"
                    className={`${styles.status} ${
                      statusKind === "success"
                        ? styles.statusSuccess
                        : statusKind === "error"
                          ? styles.statusError
                          : styles.statusInfo
                    }`}
                  >
                    {statusKind === "success" ? (
                      <CheckCircle2 aria-hidden="true" size={18} />
                    ) : statusKind === "error" ? (
                      <AlertCircle aria-hidden="true" size={18} />
                    ) : null}
                    <span>{status}</span>
                  </p>
                ) : null}
              </form>
            </section>
            ) : null}

            <section className={styles.panel}>
              <div className={styles.panelHeading}>
                <div>
                  <h2>Daftar Aset</h2>
                  <p>
                    {filteredAssets.length} dari {assets.length} aset ditampilkan.
                  </p>
                </div>
              </div>

              {listError ? (
                <p className={styles.listError}>{listError}</p>
              ) : isLoading ? (
                <p className={styles.empty}>Memuat aset...</p>
              ) : filteredAssets.length === 0 ? (
                <p className={styles.empty}>
                  {queryText
                    ? "Aset yang dicari tidak ditemukan."
                    : "Belum ada aset terdaftar."}
                </p>
              ) : (
                <div className={styles.tableWrap}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Aset</th>
                        <th>Lokasi</th>
                        <th>Kondisi</th>
                        <th>Status</th>
                        {canEditInventory ? <th>Aksi</th> : null}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredAssets.map((asset) => (
                        <tr key={asset.id}>
                          <td>
                            <span className={styles.assetName}>{asset.name}</span>
                            <span className={styles.assetMeta}>
                              {asset.code} ·{" "}
                              {asset.category === "Kategori Lain"
                                ? asset.categoryDetail
                                : asset.category}{" "}
                              · {asset.quantity} unit
                            </span>
                          </td>
                          <td>{asset.location}</td>
                          <td>{asset.condition}</td>
                          <td>
                            <span
                              className={`${styles.badge} ${getStatusClass(asset.status)}`}
                            >
                              {asset.status}
                            </span>
                          </td>
                          {canEditInventory ? (
                            <td>
                              <div className={styles.actionButtons}>
                                <button
                                  type="button"
                                  onClick={() => handleEdit(asset)}
                                  aria-label={`Ubah ${asset.name}`}
                                  className={styles.editButton}
                                >
                                  <Pencil aria-hidden="true" size={16} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDelete(asset)}
                                  aria-label={`Hapus ${asset.name}`}
                                  className={styles.deleteButton}
                                >
                                  <Trash2 aria-hidden="true" size={16} />
                                </button>
                              </div>
                            </td>
                          ) : null}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
