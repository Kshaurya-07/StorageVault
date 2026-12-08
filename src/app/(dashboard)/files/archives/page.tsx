import type { Metadata } from "next";
import FilesView from "@/components/FilesView";

export const metadata: Metadata = {
  title: "Archives",
  description: "Your archives stored in your Telegram Saved Messages.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function ArchivesPage() {
  return <FilesView title="Archives & Zips" category="ARCHIVE" />;
}
