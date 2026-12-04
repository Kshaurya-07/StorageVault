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

export const metadata: Metadata = {
  title: "StorageVault — Private Cloud Storage on Your Telegram",
  description:
    "StorageVault turns your personal Telegram account's Saved Messages into a private cloud drive. Files stay in your Telegram account — we don't store them on our disk. Fast, encrypted, and privacy-first AI search.",
  keywords: [
    "storagevault",
    "cloud storage",
    "telegram saved messages",
    "encrypted storage",
    "private cloud drive",
    "ai file search",
  ],
};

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
      <body className="min-h-screen bg-[#0a0a0a] text-neutral-100 antialiased">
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
