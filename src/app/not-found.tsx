"use client";

import Link from "next/link";
import VaultEmblem3D from "@/components/3d/VaultEmblem3D";
import { ArrowLeft, Home, LayoutDashboard } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#0a0a0b] text-[#f2f0ee] flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Subtle ambient warm light */}
      <div className="absolute w-[500px] h-[500px] bg-[#ff4d1c]/[0.06] blur-[140px] rounded-full pointer-events-none" />

      <div className="max-w-md w-full text-center space-y-6 relative z-10 glass-panel p-8 rounded-[14px]">
        <div className="w-32 h-32 mx-auto flex items-center justify-center">
          <VaultEmblem3D className="w-full h-full" />
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1b1b1f] border border-[#222226] text-[11px] font-mono uppercase tracking-[0.06em] text-[#cfcfd4]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#ff4d1c]" />
            <span>Sector 404</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.04em] text-[#f2f0ee]">
            Sector Not Found
          </h1>
          <p className="text-xs text-[#7d7d85] leading-relaxed">
            The requested cryptographic coordinate or page does not exist in StorageVault.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2 text-xs">
          <Link
            href="/dashboard"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#ff4d1c] hover:bg-[#ff6a3d] text-white font-medium px-6 py-2.5 rounded-full transition"
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Dashboard</span>
          </Link>
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#1b1b1f] hover:bg-[#2a2a30] text-[#f2f0ee] border border-[#222226] font-medium px-6 py-2.5 rounded-full transition"
          >
            <Home className="w-4 h-4" />
            <span>Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
