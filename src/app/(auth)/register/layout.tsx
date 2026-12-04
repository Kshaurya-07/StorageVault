import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create Account — StorageVault",
  description: "Create your StorageVault account and set up your private cloud drive.",
};

export default function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
