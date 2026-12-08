import type { Metadata } from "next";
import FilesView from "@/components/FilesView";

export const metadata: Metadata = {
  title: "Images — StorageVault",
  description: "Your images stored in your Telegram Saved Messages.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function ImagesPage() {
  return <FilesView title="Images" category="IMAGE" />;
}
