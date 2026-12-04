"use client";

import { useEffect } from "react";
import Link from "next/link";
import Shield3DVault from "@/components/3d/Shield3DVault";
import { AlertCircle, RefreshCw, LayoutDashboard } from "lucide-react";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("StorageVault runtime error:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[#0a0a0b] text-[#f2f0ee] flex flex-col items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute w-[500px] h-[500px] bg-[#ff4d1c]/[0.06] blur-[140px] rounded-full pointer-events-none" />

      <div className="max-w-md w-full text-center space-y-6 relative z-10 glass-panel p-8 rounded-[14px]">
        <div className="w-32 h-32 mx-auto flex items-center justify-center">
          <Shield3DVault className="w-full h-full" />
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1b1b1f] border border-[#222226] text-[11px] font-mono uppercase tracking-[0.06em] text-[#cfcfd4]">
            <AlertCircle className="w-3.5 h-3.5 text-[#ff4d1c]" />
            <span>Cryptographic Exception</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.04em] text-[#f2f0ee]">
            System Interruption
          </h1>
          <p className="text-xs text-[#7d7d85] leading-relaxed">
            An unexpected error occurred while processing your request. All cryptographic boundaries remain intact.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2 text-xs">
          <button
            onClick={() => reset()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#ff4d1c] hover:bg-[#ff6a3d] text-white font-medium px-6 py-2.5 rounded-full transition"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Retry Action</span>
          </button>
          <Link
            href="/dashboard"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#1b1b1f] hover:bg-[#2a2a30] text-[#f2f0ee] border border-[#222226] font-medium px-6 py-2.5 rounded-full transition"
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Dashboard</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
