import type { Metadata } from "next";
import { SettingsManagement } from "./SettingsManagement";

export const metadata: Metadata = {
  title: "Pengaturan Admin | TKJ SMKN 2 Kolaka",
  description: "Kelola pengaturan kop sekolah untuk dokumen administrasi TKJ.",
};

export default function AdminSettingsPage() {
  return <SettingsManagement />;
}
