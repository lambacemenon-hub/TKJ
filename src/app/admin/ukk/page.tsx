import type { Metadata } from "next";
import { AdminModulePlaceholder } from "../AdminModulePlaceholder";

export const metadata: Metadata = {
  title: "UKK Admin | TKJ SMKN 2 Kolaka",
  description: "Modul UKK untuk pengelolaan admin TKJ SMKN 2 Kolaka.",
};

export default function AdminUkkPage() {
  return <AdminModulePlaceholder module="UKK" />;
}
