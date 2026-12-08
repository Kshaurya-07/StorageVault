import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Reset Password — StorageVault",
  description: "Reset your StorageVault account password.",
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
