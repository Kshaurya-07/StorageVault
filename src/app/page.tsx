import type { Metadata } from "next";
import LandingPage from "@/components/landing/LandingPage";

export const metadata: Metadata = {
  title: {
    absolute: "StorageVault — Telegram Cloud Storage & Search",
  },
  description:
    "StorageVault turns your Telegram Saved Messages into a private, searchable cloud drive. Files stay in your Telegram — we keep the index, not a copy.",
  openGraph: {
    title: "StorageVault — Telegram Cloud Storage & Search",
    description:
      "StorageVault turns your Telegram Saved Messages into a private, searchable cloud drive. Files stay in your Telegram — we keep the index, not a copy.",
    url: "/",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "StorageVault — Telegram Cloud Storage & Search",
    description:
      "StorageVault turns your Telegram Saved Messages into a private, searchable cloud drive. Files stay in your Telegram — we keep the index, not a copy.",
  },
};

export default function HomePage() {
  return <LandingPage />;
}
