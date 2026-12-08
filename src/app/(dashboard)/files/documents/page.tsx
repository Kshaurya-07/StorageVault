import type { Metadata } from "next";
import FilesView from "@/components/FilesView";

export const metadata: Metadata = {
  title: "Documents — StorageVault",
  description: "Your documents stored in your Telegram Saved Messages.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DocumentsPage() {
  return <FilesView title="Documents" category="DOCUMENT" />;
}
