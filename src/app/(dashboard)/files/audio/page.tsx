import type { Metadata } from "next";
import FilesView from "@/components/FilesView";

export const metadata: Metadata = {
  title: "Audio — StorageVault",
  description: "Your audio files stored in your Telegram Saved Messages.",
};

export default function AudioPage() {
  return <FilesView title="Audio Files" category="AUDIO" />;
}
