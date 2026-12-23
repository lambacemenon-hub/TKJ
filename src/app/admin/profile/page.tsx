import type { Metadata } from "next";
import { ProfileManagement } from "./ProfileManagement";

export const metadata: Metadata = {
  title: "Input Profil — TKJ SMKN 2 Kolaka",
  description:
    "Kelola konten halaman profil Jurusan TKJ SMKN 2 Kolaka.",
};

export default function AdminProfilePage() {
  return <ProfileManagement />;
}
