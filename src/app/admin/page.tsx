import type { Metadata } from "next";
import { AdminDashboard } from "./AdminDashboard";

export const metadata: Metadata = {
  title: "Dashboard Admin — TKJ SMKN 2 Kolaka",
  description:
    "Dashboard administrasi portal terpadu Jurusan Teknik Komputer dan Jaringan SMKN 2 Kolaka.",
};

export default function AdminPage() {
  return <AdminDashboard />;
}
