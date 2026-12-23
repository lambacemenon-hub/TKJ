import type { Metadata } from "next";
import { siteData } from "@/data/site";
import { ProfilePage } from "./ProfilePage";

export const metadata: Metadata = {
  title: "TKJ SMKN 2 Kolaka",
  description: siteData.profilePage.metadata.description,
};

export default function ProfilPage() {
  return <ProfilePage />;
}
