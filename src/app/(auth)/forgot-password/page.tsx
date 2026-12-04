"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Mail, Lock, ArrowLeft, CheckCircle2, AlertCircle, Loader2, KeyRound } from "lucide-react";
import VaultEmblem3D from "@/components/3d/VaultEmblem3D";

function ForgotPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<{ success?: boolean; message?: string } | null>(null);

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    setDevResetUrl(null);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = await res.json();
      if (res.ok) {
        setStatus({
          success: true,
          message: data.message || "Password reset instructions have been processed.",
        });
        if (data.resetUrl) {
          setDevResetUrl(data.resetUrl);
        }
      } else {
        setStatus({ success: false, message: data.error || "Failed to process request." });
      }
    } catch {
      setStatus({ success: false, message: "Network error occurred. Please try again." });
    } finally {
      setLoading(false);
    }
  };

  const handleExecuteReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);

    if (newPassword.length < 8) {
      setStatus({ success: false, message: "Password must be at least 8 characters long." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setStatus({ success: false, message: "Passwords do not match." });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
      });

      const data = await res.json();
      if (res.ok) {
        setStatus({
          success: true,
          message: data.message || "Your password has been successfully reset. You may now log in.",
        });
        setNewPassword("");
        setConfirmPassword("");
      } else {
        setStatus({ success: false, message: data.error || "Failed to reset password." });
      }
    } catch {
      setStatus({ success: false, message: "Network error occurred. Please try again." });
    } finally {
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
            {token ? "Set New Password" : "Reset Vault Password"}
          </h2>
          <p className="text-xs text-[#7d7d85] mt-1">
            {token
              ? "Create a strong new password for your account"
              : "Enter your account email to receive reset instructions"}
          </p>
        </div>

        <div className="glass-panel p-7 sm:p-8 rounded-[14px] shadow-2xl">
          {status && (
            <div
              className={`mb-6 p-3.5 rounded-xl border flex items-center gap-2 text-xs ${
                status.success
                  ? "bg-[#0e0e10] border-[#222226] text-[#f2f0ee]"
                  : "bg-[#0e0e10] border-[#7a2a15] text-[#f2f0ee]"
              }`}
            >
              {status.success ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#ff4d1c]" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-[#ff4d1c]" />
              )}
              <span>{status.message}</span>
            </div>
          )}

          {devResetUrl && (
            <div className="mb-6 p-3.5 rounded-xl bg-[#0e0e10] border border-[#222226] text-xs text-[#cfcfd4] space-y-2 font-mono">
              <div className="flex items-center gap-1.5 font-medium text-[#f2f0ee]">
                <KeyRound className="w-3.5 h-3.5 text-[#ff4d1c]" />
                <span>Local Dev Reset Link:</span>
              </div>
              <p className="text-xs text-[#7d7d85]">
                Because no SMTP server is configured in dev, click below:
              </p>
              <Link
                href={devResetUrl}
                className="inline-block text-[#ff4d1c] hover:underline text-xs break-all"
              >
                {devResetUrl}
              </Link>
            </div>
          )}

          {!token ? (
            /* Request Reset Link Form */
            <form onSubmit={handleRequestReset} className="space-y-4">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.06em] text-[#7d7d85] mb-1.5">
                  Account Email Address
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

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 flex items-center justify-center gap-2 bg-[#ff4d1c] hover:bg-[#ff6a3d] disabled:opacity-50 text-white font-medium py-3.5 rounded-full transition text-sm min-h-[48px]"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                ) : (
                  <span>Send Reset Link</span>
                )}
              </button>
            </form>
          ) : (
            /* Execute Reset Form */
            <form onSubmit={handleExecuteReset} className="space-y-4">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.06em] text-[#7d7d85] mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#7d7d85] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder="•••••••• (min 8 characters)"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full bg-[#0e0e10] border border-[#222226] rounded-xl pl-10 pr-4 py-3 text-sm text-[#f2f0ee] placeholder-[#7d7d85] focus:outline-none focus:border-[#ff4d1c] transition"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.06em] text-[#7d7d85] mb-1.5">
                  Confirm New Password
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
                  <span>Update Password</span>
                )}
              </button>
            </form>
          )}

          <div className="mt-6 pt-6 border-t border-[#222226] text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs text-[#7d7d85] hover:text-[#ff4d1c] transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Sign In</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0a0a0b]" />}>
      <ForgotPasswordContent />
    </Suspense>
  );
}
