import type { Metadata } from "next";
import FilesView from "@/components/FilesView";

export const metadata: Metadata = {
  title: "Favorites — StorageVault",
  description: "Your starred and favorite files, stored in your Telegram Saved Messages.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function FavoritesPage() {
  return <FilesView title="Starred & Favorites" isFavorite={true} />;
}
