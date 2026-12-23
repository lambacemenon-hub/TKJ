import type { Metadata } from "next";
import { InventoryManagement } from "./InventoryManagement";

export const metadata: Metadata = {
  title: "Inventaris Aset — TKJ SMKN 2 Kolaka",
  description:
    "Kelola perangkat, lokasi, kondisi, dan status aset Jurusan TKJ SMKN 2 Kolaka.",
};

export default function InventoryPage() {
  return <InventoryManagement />;
}
