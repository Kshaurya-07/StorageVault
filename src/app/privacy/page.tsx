"use client";

import Navbar from "@/components/Navbar";
import Shield3DVault from "@/components/3d/Shield3DVault";
import {
  ShieldCheck,
  Lock,
  Cpu,
  EyeOff,
  ServerOff,
  KeyRound,
  CheckCircle2,
} from "lucide-react";

export default function PrivacyPage() {
  const securityPillars = [
    {
      icon: EyeOff,
      title: "No AI Training on User Files or Queries",
      description:
        "Neither your search prompts nor your file metadata are ever used to train or fine-tune machine learning models.",
    },
    {
      icon: ServerOff,
      title: "No Files Stored on Our Disk",
      description:
        "Our servers never keep permanent copies of your files. During uploads and downloads, files pass through server memory on their way between your browser and Telegram, and are freed afterwards.",
    },
    {
      icon: Lock,
      title: "Encrypted Telegram Sessions at Rest",
      description:
        "Your Telegram session is encrypted at rest using AES-256-GCM. The server decrypts it when it needs to talk to Telegram on your behalf, so files do pass through server memory. Telegram Saved Messages are not end-to-end encrypted.",
    },
    {
      icon: KeyRound,
      title: "Strict Per-User Isolation",
      description:
        "Every database query and file operation is filtered by the authenticated user, so one user cannot read, download, search, or delete another user's files.",
    },
    {
      icon: Cpu,
      title: "Ephemeral AI Processing",
      description:
        "AI queries are processed on demand into database filters. Non-English search queries may be sent to Google Gemini for translation only. There is no persistent cross-session conversational memory, no persistent user profiling, and no autonomous background scanning.",
    },
    {
      icon: ShieldCheck,
      title: "Personal Saved Messages Routing",
      description:
        "Unlike bot-based apps that put all user files into a shared channel, StorageVault connects to each user's personal Telegram account and works only within their private Saved Messages.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0b] text-[#f2f0ee]">
      <Navbar />

      <main className="pt-28 md:pt-32 pb-16 p-6 md:p-8 max-w-5xl mx-auto w-full space-y-8">
        {/* Hero Banner with 3D Shield */}
        <div className="glass-panel rounded-[14px] p-6 sm:p-8 relative overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-8 space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#17171a] border border-[#222226] text-[#cfcfd4] text-[11px] font-mono uppercase tracking-[0.06em]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#ff4d1c]" />
                <span>Private by Design</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-medium text-[#f2f0ee] tracking-[-0.04em]">
                Privacy &amp; Security
              </h1>
              <p className="text-xs sm:text-sm text-[#7d7d85] leading-relaxed max-w-2xl">
                Your files stay in your own Telegram account — we do not store them on our disk.
                To upload and download, the server decrypts your Telegram session and files pass
                through server memory on the way to Telegram. Telegram Saved Messages are not
                end-to-end encrypted.
              </p>
            </div>
            <div className="md:col-span-4 h-[160px] flex items-center justify-center">
              <Shield3DVault className="w-full h-full" />
            </div>
          </div>
        </div>

        {/* Pillars Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {securityPillars.map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <div
                key={idx}
                className="glass-card rounded-[12px] p-6 space-y-3"
              >
                <div className="w-10 h-10 rounded-xl bg-[#1b1b1f] border border-[#222226] text-[#ff4d1c] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-medium tracking-[-0.02em] text-[#f2f0ee]">
                  {pillar.title}
                </h3>
                <p className="text-xs text-[#7d7d85] leading-relaxed">
                  {pillar.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Privacy Practices Checklist */}
        <div className="glass-panel rounded-[14px] p-6 sm:p-7 space-y-4">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.06em] text-[#7d7d85]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#ff4d1c]" />
            <span>How We Handle Your Data</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {[
              "Owner checks on protected API endpoints",
              "HttpOnly, SameSite=Lax, Secure session cookies",
              "No shared bot channels — your own Telegram account only",
              "Encryption keys kept server-side, never in client bundles",
              "Delete your account to purge your metadata and sessions",
              "Owner filtering applied before AI search results are returned",
            ].map((item, idx) => (
              <div key={idx} className="flex items-center gap-2.5 text-[#cfcfd4]">
                <span className="text-[#ff4d1c] text-xs shrink-0" aria-hidden="true">
                  ▚
                </span>
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
