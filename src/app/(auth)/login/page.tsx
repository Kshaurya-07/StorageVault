"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, Lock, ArrowRight, AlertCircle, Loader2 } from "lucide-react";
import VaultEmblem3D from "@/components/3d/VaultEmblem3D";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || "Invalid email or password.");
        setLoading(false);
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0b] text-[#f2f0ee] flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[380px] bg-[#ff4d1c]/[0.05] blur-[140px] rounded-full pointer-events-none" />
      <div className="w-full max-w-md relative z-10">
        {/* Brand with 3D Vault Emblem */}
        <div className="text-center mb-8 flex flex-col items-center">
          <Link href="/" className="inline-flex flex-col items-center gap-1 mb-2 group">
            <VaultEmblem3D size={68} className="mb-2 group-hover:scale-105 transition-transform" />
            <span className="font-mono text-xs uppercase tracking-[0.06em] text-[#f2f0ee] flex items-center gap-1.5">
              <span className="text-[#ff4d1c]" aria-hidden="true">▚</span>
              <span>StorageVault</span>
            </span>
          </Link>
          <h2 className="text-2xl font-medium tracking-[-0.04em] text-[#f2f0ee] mt-2">
            Sign in to your vault
          </h2>
          <p className="text-xs text-[#7d7d85] mt-1">
            Access your personal Telegram-backed sovereign cloud
          </p>
        </div>

        {/* Card */}
        <div className="glass-panel p-7 sm:p-8 rounded-[14px] shadow-2xl">
          {error && (
            <div className="mb-6 p-3.5 rounded-xl bg-[#0e0e10] border border-[#7a2a15] flex items-center gap-2 text-[#f2f0ee] text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 text-[#ff4d1c]" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.06em] text-[#7d7d85] mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#7d7d85] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  placeholder="alex@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#0e0e10] border border-[#222226] rounded-xl pl-10 pr-4 py-3 text-sm text-[#f2f0ee] placeholder-[#7d7d85] focus:outline-none focus:border-[#ff4d1c] transition"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block font-mono text-[10px] uppercase tracking-[0.06em] text-[#7d7d85]">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs text-[#7d7d85] hover:text-[#ff4d1c] transition"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#7d7d85] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#0e0e10] border border-[#222226] rounded-xl pl-10 pr-4 py-3 text-sm text-[#f2f0ee] placeholder-[#7d7d85] focus:outline-none focus:border-[#ff4d1c] transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 flex items-center justify-center gap-2 bg-[#ff4d1c] hover:bg-[#ff6a3d] disabled:opacity-50 text-white font-medium py-3.5 rounded-full transition text-sm min-h-[48px]"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin text-white" />
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-[#222226] text-center text-xs text-[#7d7d85]">
            Don&apos;t have an account yet?{" "}
            <Link href="/register" className="text-[#ff4d1c] font-medium hover:underline">
              Create StorageVault account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
