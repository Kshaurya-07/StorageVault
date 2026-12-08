import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Create your StorageVault account and set up your private cloud drive.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
