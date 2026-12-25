import type { Metadata } from "next";
import { AdminModulePlaceholder } from "../AdminModulePlaceholder";

export const metadata: Metadata = {
  title: "LMS Admin | TKJ SMKN 2 Kolaka",
  description: "Modul LMS untuk pengelolaan admin TKJ SMKN 2 Kolaka.",
};

export default function AdminLmsPage() {
  return <AdminModulePlaceholder module="LMS" />;
}
