import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy & Security — StorageVault",
  description:
    "How StorageVault handles your files and your Telegram session: files stay in your own Telegram Saved Messages and are not stored on our disk.",
};

export default function PrivacyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
