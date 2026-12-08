import type { Metadata } from "next";
import FilesView from "@/components/FilesView";

export const metadata: Metadata = {
  title: "All Files — StorageVault",
  description: "Browse all your files stored in your Telegram Saved Messages.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AllFilesPage() {
  return <FilesView title="All Files" />;
}
