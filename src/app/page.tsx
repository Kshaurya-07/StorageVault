import type { Metadata } from "next";
import LandingPage from "@/components/landing/LandingPage";

export const metadata: Metadata = {
  title: "StorageVault — Storage with real gravity",
  description:
    "Your Telegram Saved Messages, turned into a private drive you can search in plain English. We keep the index, not a copy.",
};

export default function HomePage() {
  return <LandingPage />;
}
