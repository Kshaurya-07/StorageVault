import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { WakeUpProvider, WakeUpGate } from "@/components/WakeUpOverlay";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-serif",
  display: "swap",
});

const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL ?? "https://storagevault-jl2g.onrender.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "StorageVault — Private Cloud Storage on Your Telegram",
    template: "%s — StorageVault",
  },
  description:
    "StorageVault turns your Telegram Saved Messages into a private cloud drive. Files stay in your Telegram account — we never store them on our disk.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "StorageVault — Private Cloud Storage on Your Telegram",
    description:
      "StorageVault turns your Telegram Saved Messages into a private cloud drive. Files stay in your Telegram account — we never store them on our disk.",
    url: "/",
    siteName: "StorageVault",
    locale: "en_US",
    type: "website",
    images: [
      {
        url: "/opengraph-image.png",
        width: 1200,
        height: 630,
        alt: "StorageVault — your Telegram Saved Messages, turned into a private cloud drive",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "StorageVault — Private Cloud Storage on Your Telegram",
    description:
      "StorageVault turns your Telegram Saved Messages into a private cloud drive. Files stay in your Telegram account — we never store them on our disk.",
    images: ["/opengraph-image.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: "/icon.svg",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://storagevault-jl2g.onrender.com/#organization",
      "name": "StorageVault",
      "url": "https://storagevault-jl2g.onrender.com/",
      "description": "Your Telegram Saved Messages, turned into a private drive you can search in any language. We keep the index, not a copy.",
      "sameAs": ["https://github.com/Kshaurya-07/StorageVault"]
    },
    {
      "@type": "WebSite",
      "@id": "https://storagevault-jl2g.onrender.com/#website",
      "name": "StorageVault",
      "alternateName": "storagevault-jl2g.onrender.com",
      "url": "https://storagevault-jl2g.onrender.com/",
      "inLanguage": "en",
      "publisher": { "@id": "https://storagevault-jl2g.onrender.com/#organization" }
    },
    {
      "@type": "WebApplication",
      "@id": "https://storagevault-jl2g.onrender.com/#webapp",
      "name": "StorageVault",
      "url": "https://storagevault-jl2g.onrender.com/",
      "description": "Your Telegram Saved Messages, turned into a private drive you can search in any language. We keep the index, not a copy.",
      "applicationCategory": "UtilitiesApplication",
      "operatingSystem": "Web",
      "author": { "@id": "https://storagevault-jl2g.onrender.com/#organization" },
      "featureList": "Documents, Images, Videos, Audio, Archives, Favorites, Tags, Analytics, AI search, Instant previews"
    },
    {
      "@type": ["WebPage", "FAQPage"],
      "@id": "https://storagevault-jl2g.onrender.com/#webpage",
      "url": "https://storagevault-jl2g.onrender.com/",
      "name": "StorageVault — Storage with real gravity",
      "inLanguage": "en",
      "isPartOf": { "@id": "https://storagevault-jl2g.onrender.com/#website" },
      "about": { "@id": "https://storagevault-jl2g.onrender.com/#webapp" },
      "mainEntity": [
        { "@type": "Question", "name": "Where are my files stored?", "acceptedAnswer": { "@type": "Answer", "text": "In your own Telegram Saved Messages. StorageVault keeps names, sizes, tags and message IDs so it can search and sort." } },
        { "@type": "Question", "name": "Is there a size limit?", "acceptedAnswer": { "@type": "Answer", "text": "Up to 2 GB directly, or up to 50 GB via resumable split uploads. Telegram’s own limits and policies still apply to your account." } },
        { "@type": "Question", "name": "Can you read my files?", "acceptedAnswer": { "@type": "Answer", "text": "Files pass through server memory between your browser and Telegram and are not saved to disk. They are not end-to-end encrypted." } },
        { "@type": "Question", "name": "Can I delete my account?", "acceptedAnswer": { "@type": "Answer", "text": "Yes, from Settings. Your records and sessions are wiped; files stay in Telegram." } }
      ]
    }
  ]
}
;


export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`dark ${inter.variable} ${jetbrainsMono.variable} ${instrumentSerif.variable}`}
    >
      <body className="min-h-screen bg-[#0a0a0b] text-[#f2f0ee] antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {/* Cold-start UX: shows "StorageVault is waking up for you" only
            when the server is slow to answer (Render free-plan cold start),
            and re-appears if a later API call is slow. Never gets stuck. */}
        <WakeUpProvider>
          <WakeUpGate />
          {children}
        </WakeUpProvider>
      </body>
    </html>
  );
}
