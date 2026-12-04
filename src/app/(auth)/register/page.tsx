"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, Lock, User, ArrowRight, AlertCircle, Loader2 } from "lucide-react";
import VaultEmblem3D from "@/components/3d/VaultEmblem3D";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || "Failed to create account.");
        setLoading(false);
        return;
      }

      router.push("/connect-telegram");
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
            Create your vault
          </h2>
          <p className="text-xs text-[#7d7d85] mt-1">
            Store, search, and manage files using your own Telegram Saved Messages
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
                Full Name (optional)
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#7d7d85] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="e.g. Alex Morgan"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-[#0e0e10] border border-[#222226] rounded-xl pl-10 pr-4 py-3 text-sm text-[#f2f0ee] placeholder-[#7d7d85] focus:outline-none focus:border-[#ff4d1c] transition"
                />
              </div>
            </div>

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
              <label className="block font-mono text-[10px] uppercase tracking-[0.06em] text-[#7d7d85] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#7d7d85] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="•••••••• (min 8 characters)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#0e0e10] border border-[#222226] rounded-xl pl-10 pr-4 py-3 text-sm text-[#f2f0ee] placeholder-[#7d7d85] focus:outline-none focus:border-[#ff4d1c] transition"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.06em] text-[#7d7d85] mb-1.5">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#7d7d85] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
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
                  <span>Create Account</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-[#222226] text-center text-xs text-[#7d7d85]">
            Already have an account?{" "}
            <Link href="/login" className="text-[#ff4d1c] font-medium hover:underline">
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
