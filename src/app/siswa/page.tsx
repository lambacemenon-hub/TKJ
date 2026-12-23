import type { Metadata } from "next";
import { StudentDashboard } from "./StudentDashboard";

export const metadata: Metadata = {
  title: "TKJ SMKN 2 Kolaka",
  description: "Portal siswa Jurusan TKJ SMKN 2 Kolaka.",
};

export default function StudentPage() {
  return <StudentDashboard />;
}
