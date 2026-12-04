import type { Metadata } from "next";
import FilesView from "@/components/FilesView";

export const metadata: Metadata = {
  title: "Videos — StorageVault",
  description: "Your videos stored in your Telegram Saved Messages.",
};

export default function VideosPage() {
  return <FilesView title="Videos" category="VIDEO" />;
}
