import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { siteData } from "@/data/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: siteData.metadata.title,
  description: siteData.metadata.description,
  icons: {
    icon: "/tkj-logo.png",
    shortcut: "/tkj-logo.png",
    apple: "/tkj-logo.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
