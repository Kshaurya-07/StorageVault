import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Settings — StorageVault",
  description: "Manage your StorageVault account, Telegram connection, and password.",
};

export default function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
