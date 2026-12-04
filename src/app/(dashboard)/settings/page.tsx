"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import Shield3DVault from "@/components/3d/Shield3DVault";
import {
  Settings,
  User,
  Shield,
  Send,
  Trash2,
  KeyRound,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  LogOut,
} from "lucide-react";
import Link from "next/link";

export default function SettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ id: string; email: string; name?: string } | null>(null);
  const [tgStatus, setTgStatus] = useState<{
    connected: boolean;
    username?: string;
    phoneNumber?: string;
  }>({ connected: false });

  const [loading, setLoading] = useState(true);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    Promise.all([fetch("/api/auth/me"), fetch("/api/telegram/status")])
      .then(async ([resMe, resTg]) => {
        if (resMe.ok) {
          const d = await resMe.json();
          if (d.authenticated) setUser(d.user);
        }
        if (resTg.ok) {
          const t = await resTg.json();
          setTgStatus(t);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (!currentPassword) {
      setMsg({ type: "error", text: "Please enter your current password." });
      return;
    }
    if (newPassword.length < 8) {
      setMsg({ type: "error", text: "New password must be at least 8 characters long." });
      return;
    }
    if (newPassword.length > 72) {
      setMsg({ type: "error", text: "New password must not exceed 72 characters." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setMsg({ type: "error", text: "Passwords do not match." });
      return;
    }

    setUpdatingPassword(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: currentPassword || undefined, newPassword }),
      });
      const d = await res.json();
      if (res.ok) {
        setMsg({ type: "success", text: "Password updated successfully." });
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        setMsg({ type: "error", text: d.error || "Failed to update password." });
      }
    } catch {
      setMsg({ type: "error", text: "Network error occurred." });
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleDeleteAccount = async () => {
    const confirmation = prompt(
      "CAUTION: Deleting your account will remove your metadata, indexes, and session credentials. Type 'DELETE' to confirm:"
    );
    if (confirmation !== "DELETE") return;
    // Password re-confirmation is required by the API for this destructive action.
    const password = prompt("Enter your current password to permanently delete your account:");
    if (!password) return;

    setDeletingAccount(true);
    try {
      const res = await fetch("/api/auth/delete-account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: password }),
      });
      if (res.ok) {
        alert("Your account and all associated data have been permanently deleted.");
        router.push("/register");
      } else {
        const d = await res.json().catch(() => ({}));
        alert(d.error || "Failed to delete account.");
      }
    } catch {
      alert("Error deleting account.");
    } finally {
      setDeletingAccount(false);
    }
  };

  const handleDisconnectTelegram = async () => {
    if (
      !confirm(
        "Disconnect your Telegram account? This revokes your Telegram session on Telegram's servers and removes the stored session from StorageVault. Your files stay safe in your Telegram Saved Messages."
      )
    ) {
      return;
    }

    setDisconnecting(true);
    setMsg(null);
    try {
      const res = await fetch("/api/telegram/disconnect", { method: "POST" });
      if (res.ok) {
        setTgStatus({ connected: false });
        setMsg({
          type: "success",
          text: "Telegram account disconnected. Your files remain in your Telegram Saved Messages.",
        });
      } else {
        setMsg({ type: "error", text: "Failed to disconnect Telegram account." });
      }
    } catch {
      setMsg({ type: "error", text: "Network error disconnecting Telegram account." });
    } finally {
      setDisconnecting(false);
    }
  };

  return (
    <>
      <Header title="Account Settings" />

      <main className="p-6 md:p-8 max-w-4xl mx-auto w-full space-y-8">
        {msg && (
          <div
            className={`p-4 rounded-[12px] border flex items-center gap-2.5 text-xs ${
              msg.type === "success"
                ? "bg-[#121214] border-[#222226] text-[#f2f0ee]"
                : "bg-[#121214] border-[#7a2a15] text-[#f2f0ee]"
            }`}
          >
            {msg.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#ff4d1c]" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 text-[#ff4d1c]" />
            )}
            <span>{msg.text}</span>
          </div>
        )}

        {/* 3D Security Posture Card */}
        <div className="glass-panel rounded-[14px] p-6 sm:p-8 shadow-xl">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-8 space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#17171a] border border-[#222226] text-[#cfcfd4] text-[11px] font-mono uppercase tracking-[0.06em]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#ff4d1c]" />
                <span>Cryptographic Key Management</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-medium text-[#f2f0ee] tracking-[-0.04em]">
                Your Vault, Protected
              </h2>
              <p className="text-xs text-[#7d7d85] leading-relaxed">
                Your StorageVault session and file metadata are protected with encrypted storage.
                Files are streamed directly into your Telegram account without being kept on our servers&apos; disks.
              </p>
            </div>
            <div className="md:col-span-4 h-[160px] flex items-center justify-center">
              <Shield3DVault className="w-full h-full" />
            </div>
          </div>
        </div>

        {/* Profile Card */}
        <div className="glass-panel rounded-[14px] p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#1b1b1f] border border-[#222226] text-[#ff4d1c] flex items-center justify-center">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-medium tracking-[-0.02em] text-[#f2f0ee]">
                Profile Details
              </h3>
              <p className="text-xs text-[#7d7d85]">Your account identity</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-xs font-mono">
            <div className="p-3.5 rounded-xl bg-[#0e0e10] border border-[#222226]">
              <span className="text-[10px] text-[#7d7d85] uppercase font-medium block mb-1 tracking-[0.06em]">
                Full Name
              </span>
              <span className="text-[#f2f0ee] font-medium">
                {user?.name || "Not set"}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-[#0e0e10] border border-[#222226]">
              <span className="text-[10px] text-[#7d7d85] uppercase font-medium block mb-1 tracking-[0.06em]">
                Email Address
              </span>
              <span className="text-[#f2f0ee] font-medium">{user?.email || "..."}</span>
            </div>
          </div>
        </div>

        {/* Telegram Connection Management Card */}
        <div className="glass-panel rounded-[14px] p-6 space-y-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#1b1b1f] border border-[#222226] text-[#ff4d1c] flex items-center justify-center">
                <Send className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-medium tracking-[-0.02em] text-[#f2f0ee]">
                  Telegram Cloud Connection
                </h3>
                <p className="text-xs text-[#7d7d85]">
                  {tgStatus.connected
                    ? `Linked to personal Telegram account (@${tgStatus.username || "Saved Messages"})`
                    : "No Telegram account currently linked"}
                </p>
              </div>
            </div>

            {tgStatus.connected ? (
              <button
                onClick={handleDisconnectTelegram}
                disabled={disconnecting}
                className="shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1b1b1f] hover:bg-[#2a2a30] disabled:opacity-50 text-[#f2f0ee] border border-[#7a2a15] text-xs font-medium transition"
              >
                {disconnecting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#ff4d1c]" />
                ) : (
                  <LogOut className="w-3.5 h-3.5 text-[#ff4d1c]" />
                )}
                <span>{disconnecting ? "Disconnecting..." : "Disconnect Telegram"}</span>
              </button>
            ) : (
              <Link
                href="/connect-telegram"
                className="px-5 py-2.5 rounded-full bg-[#ff4d1c] hover:bg-[#ff6a3d] text-white text-xs font-medium transition"
              >
                Connect Now
              </Link>
            )}
          </div>

          {tgStatus.connected && (
            <p className="text-xs text-[#7d7d85] leading-relaxed border-t border-[#222226] pt-4">
              Disconnecting revokes your Telegram session on Telegram&apos;s servers and deletes
              the stored session from StorageVault, so the session can no longer be used. Your
              files stay safe in your Telegram Saved Messages — only the link between
              StorageVault and Telegram is removed. You can reconnect anytime from the{" "}
              <Link href="/connect-telegram" className="text-[#ff4d1c] underline underline-offset-2">
                Connect Telegram
              </Link>{" "}
              page.
            </p>
          )}
        </div>

        {/* Change Password Card */}
        <div className="glass-panel rounded-[14px] p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#1b1b1f] border border-[#222226] text-[#ff4d1c] flex items-center justify-center">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-medium tracking-[-0.02em] text-[#f2f0ee]">
                Change Password
              </h3>
              <p className="text-xs text-[#7d7d85]">
                Update your vault authentication password
              </p>
            </div>
          </div>

          <form onSubmit={handleUpdatePassword} className="space-y-4 max-w-md pt-2">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.06em] text-[#7d7d85] mb-1.5">
                Current Password
              </label>
              <input
                type="password"
                placeholder="•••••••• (if previously set)"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full bg-[#0e0e10] border border-[#222226] rounded-xl px-3.5 py-2.5 text-xs text-[#f2f0ee] placeholder-[#7d7d85] focus:outline-none focus:border-[#ff4d1c] transition"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.06em] text-[#7d7d85] mb-1.5">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                placeholder="•••••••• (min 8 characters)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full bg-[#0e0e10] border border-[#222226] rounded-xl px-3.5 py-2.5 text-xs text-[#f2f0ee] placeholder-[#7d7d85] focus:outline-none focus:border-[#ff4d1c] transition"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.06em] text-[#7d7d85] mb-1.5">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full bg-[#0e0e10] border border-[#222226] rounded-xl px-3.5 py-2.5 text-xs text-[#f2f0ee] placeholder-[#7d7d85] focus:outline-none focus:border-[#ff4d1c] transition"
              />
            </div>

            <button
              type="submit"
              disabled={updatingPassword}
              className="bg-[#ff4d1c] hover:bg-[#ff6a3d] disabled:opacity-50 text-white font-medium text-xs px-6 py-3 rounded-full transition flex items-center justify-center gap-2 min-h-[44px]"
            >
              {updatingPassword && <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />}
              <span>Update Password</span>
            </button>
          </form>
        </div>

        {/* Danger Zone: Account Deletion */}
        <div className="rounded-[14px] p-6 bg-[#121214] border border-[#7a2a15] space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#ff4d1c]/10 border border-[#7a2a15] text-[#ff4d1c] flex items-center justify-center">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-medium tracking-[-0.02em] text-[#f2f0ee]">
                Danger Zone: Delete Account
              </h3>
              <p className="text-xs text-[#7d7d85]">
                Permanently purge your account, database records, and active sessions.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <p className="text-xs text-[#7d7d85] max-w-lg">
              Files already existing in your Telegram Saved Messages will remain intact in your
              Telegram app, but all indexed metadata and sessions in StorageVault will be wiped permanently.
            </p>
            <button
              onClick={handleDeleteAccount}
              disabled={deletingAccount}
              className="bg-[#1b1b1f] hover:bg-[#ff4d1c] text-[#f2f0ee] border border-[#7a2a15] hover:border-[#ff4d1c] font-medium text-xs px-5 py-2.5 rounded-full transition shrink-0"
            >
              {deletingAccount ? "Deleting..." : "Delete Account"}
            </button>
          </div>
        </div>
      </main>
    </>
  );
}
