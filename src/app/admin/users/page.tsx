import type { Metadata } from "next";
import { UserManagement } from "./UserManagement";

export const metadata: Metadata = {
  title: "Manajemen Pengguna — TKJ SMKN 2 Kolaka",
  description: "Kelola akun pengguna portal Jurusan TKJ SMKN 2 Kolaka.",
};

export default function AdminUsersPage() {
  return <UserManagement />;
}
