import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    absolute: "Privacy & Security — StorageVault",
  },
  description:
    "How StorageVault handles your files and your Telegram session: files stay in your own Telegram Saved Messages and are not stored on our disk.",
  alternates: {
    canonical: "/privacy",
  },
  openGraph: {
    title: "Privacy & Security — StorageVault",
    description:
      "How StorageVault handles your files and your Telegram session: files stay in your own Telegram Saved Messages and are not stored on our disk.",
    url: "/privacy",
    siteName: "StorageVault",
    locale: "en_US",
    type: "website",
  },
};

const privacyJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": "https://storagevault-jl2g.onrender.com/privacy#webpage",
  "url": "https://storagevault-jl2g.onrender.com/privacy",
  "name": "Privacy & Security — StorageVault",
  "description": "How StorageVault handles your files and your Telegram session: files stay in your own Telegram Saved Messages and are not stored on our disk.",
  "inLanguage": "en",
  "isPartOf": { "@id": "https://storagevault-jl2g.onrender.com/#website" },
  "about": { "@id": "https://storagevault-jl2g.onrender.com/#webapp" }
}
;

export default function PrivacyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(privacyJsonLd) }}
      />
      {children}
    </>
  );
}
