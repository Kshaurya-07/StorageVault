import type { Metadata } from "next";
import FilesView from "@/components/FilesView";

export const metadata: Metadata = {
  title: "Recent Uploads — StorageVault",
  description: "Your most recently uploaded files, stored in your Telegram Saved Messages.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function RecentUploadsPage() {
  return <FilesView title="Recent Uploads" isRecent={true} />;
}
