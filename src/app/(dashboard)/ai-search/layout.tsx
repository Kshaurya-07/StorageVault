import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI Search — StorageVault",
  description: "Search your files in plain language with privacy-first AI search.",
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
