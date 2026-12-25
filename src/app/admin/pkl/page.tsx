import type { Metadata } from "next";
import { AdminPkl } from "./AdminPkl";

export const metadata: Metadata = {
  title: "Manajemen PKL | TKJ SMKN 2 Kolaka",
  description:
    "Kelola mitra, pengajuan, jurnal, monitoring, dan penilaian PKL.",
};

export default function AdminPklPage() {
  return <AdminPkl />;
}
