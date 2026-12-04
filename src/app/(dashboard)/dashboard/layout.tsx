import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dashboard — StorageVault",
  description: "Your storage overview, recent uploads, and Telegram connection status.",
};

export default function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
