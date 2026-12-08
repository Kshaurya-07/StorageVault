import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Analytics — StorageVault",
  description: "Storage analytics by category and timeline for your files.",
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
