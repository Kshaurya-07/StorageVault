import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Connect Telegram — StorageVault",
  description: "Connect your personal Telegram account to use it as your private cloud drive.",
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
