import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In — StorageVault",
  description: "Sign in to your StorageVault account to access your private cloud drive.",
};

export default function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
