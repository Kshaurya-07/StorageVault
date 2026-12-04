"use client";

import { useEffect, useRef, useState } from "react";
import Header from "@/components/Header";
import Bridge3DConduit from "@/components/3d/Bridge3DConduit";
import { COUNTRY_DIAL_CODES, DEFAULT_COUNTRY, toE164, type CountryDialCode } from "@/lib/countryDialCodes";
import {
  Send,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Phone,
  KeyRound,
  Lock,
  Loader2,
  LogOut,
  ChevronDown,
  Search,
} from "lucide-react";

// Bounded request timeouts so no Telegram request can hang forever
// (Fix 7: the status fetch previously had no timeout, leaving the user
// stuck on "Verifying Telegram MTProto session..." indefinitely).
const STATUS_TIMEOUT_MS = 30_000;
const ACTION_TIMEOUT_MS = 60_000;
const SLOW_HINT_MS = 10_000;

const TIMEOUT_ERROR =
  "Taking too long to reach the server — please check your connection and try again.";

export default function ConnectTelegramPage() {
  const [loading, setLoading] = useState(true);
  const [slowHint, setSlowHint] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Connection status from server
  const [status, setStatus] = useState<{
    connected: boolean;
    status: string;
    userId?: string;
    username?: string;
    firstName?: string;
    phoneNumber?: string;
    connectedAt?: string;
    pendingVerification?: boolean;
  }>({
    connected: false,
    status: "DISCONNECTED",
  });

  // Flow steps: "phone" | "code" | "2fa" | "connected"
  const [step, setStep] = useState<"phone" | "code" | "2fa" | "connected">("phone");

  // Form states
  const [country, setCountry] = useState<CountryDialCode>(DEFAULT_COUNTRY);
  const [countryPickerOpen, setCountryPickerOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState("");
  const countryPickerRef = useRef<HTMLDivElement | null>(null);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [phoneCode, setPhoneCode] = useState("");
  const [cloudPassword, setCloudPassword] = useState("");

  const notifyStatusChanged = () => {
    window.dispatchEvent(new CustomEvent("vault:telegram-status-changed"));
  };

  const fetchStatus = async () => {
    setLoading(true);
    setError(null);
    setSlowHint(false);
    const slowTimer = setTimeout(() => setSlowHint(true), SLOW_HINT_MS);
    try {
      const res = await fetch("/api/telegram/status", {
        signal: AbortSignal.timeout(STATUS_TIMEOUT_MS),
      });
      if (res.ok) {
        const data = await res.json();
        setStatus(data);
        // A pending code wins over the connected state: the user asked
        // for a fresh code (re-link), so show the code step even though
        // the previous session is still linked.
        if (data.pendingVerification) {
          setStep("code");
        } else if (data.connected) {
          setStep("connected");
        } else if (data.status === "PENDING_CODE") {
          setStep("code");
        } else if (data.status === "PENDING_2FA") {
          setStep("2fa");
        } else {
          setStep("phone");
        }
      } else {
        setError("Could not check your Telegram connection status. Please try again.");
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setError(TIMEOUT_ERROR);
      } else {
        setError("Failed to fetch Telegram connection status.");
      }
    } finally {
      clearTimeout(slowTimer);
      setSlowHint(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    // Re-check when the user comes back to this tab, so the step never
    // stays stuck on "phone" after linking elsewhere.
    const onFocus = () => fetchStatus();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  // Close the country picker on outside click / Escape.
  useEffect(() => {
    if (!countryPickerOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (
        countryPickerRef.current &&
        !countryPickerRef.current.contains(e.target as Node)
      ) {
        setCountryPickerOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCountryPickerOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [countryPickerOpen]);

  // Step 1: Send verification code
  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    // Combine the picked country code with the national number into E.164.
    const fullNumber = toE164(country.dial, phoneNumber);
    if (!/^\+[1-9]\d{7,14}$/.test(fullNumber)) {
      setError("Please enter a valid phone number for the selected country.");
      return;
    }
    setSubmitting(true);

    try {
      const res = await fetch("/api/telegram/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber: fullNumber }),
        signal: AbortSignal.timeout(ACTION_TIMEOUT_MS),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to send confirmation code.");
      } else {
        setSuccessMsg("Confirmation code sent! Please check your Telegram app.");
        setStep("code");
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setError(TIMEOUT_ERROR);
      } else {
        setError("Network error sending confirmation code.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Step 2: Verify code
  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/telegram/verify-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneCode }),
        signal: AbortSignal.timeout(ACTION_TIMEOUT_MS),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Verification failed.");
      } else if (data.needs2FA) {
        setStep("2fa");
        setSuccessMsg("Two-step verification cloud password required.");
      } else {
        setSuccessMsg("Telegram account connected successfully!");
        notifyStatusChanged();
        fetchStatus();
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setError(TIMEOUT_ERROR);
      } else {
        setError("Network error verifying confirmation code.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Step 3: Verify 2FA
  const handleVerify2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/telegram/verify-2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: cloudPassword }),
        signal: AbortSignal.timeout(ACTION_TIMEOUT_MS),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "2FA verification failed.");
      } else {
        setSuccessMsg("2FA verified and account connected!");
        notifyStatusChanged();
        fetchStatus();
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setError(TIMEOUT_ERROR);
      } else {
        setError("Network error during 2FA verification.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Disconnect Telegram
  const handleDisconnect = async () => {
    if (
      !confirm(
        "Are you sure you want to disconnect your Telegram account? Files in your Telegram Saved Messages will remain safe, but you won't be able to upload or download through StorageVault until reconnected."
      )
    ) {
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/telegram/disconnect", {
        method: "POST",
        signal: AbortSignal.timeout(ACTION_TIMEOUT_MS),
      });
      if (res.ok) {
        setSuccessMsg("Telegram account disconnected.");
        setStep("phone");
        notifyStatusChanged();
        fetchStatus();
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setError(TIMEOUT_ERROR);
      } else {
        setError("Failed to disconnect account.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Header title="Connect Telegram Account" />

      <main className="p-6 md:p-8 max-w-4xl mx-auto w-full space-y-8">
        {/* 3D Conduit Visualizer Header */}
        <div className="p-6 rounded-[14px] glass-panel relative overflow-hidden">
          <div className="flex items-start gap-4 mb-4">
            <div className="w-10 h-10 rounded-xl bg-[#1b1b1f] border border-[#222226] text-[#ff4d1c] flex items-center justify-center shrink-0">
              <Send className="w-5 h-5" />
            </div>
            <div className="space-y-1 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-medium tracking-[-0.02em] text-[#f2f0ee]">
                  Personal Saved Messages Integration
                </h2>
                <span className="inline-flex items-center gap-1.5 text-[10px] font-mono px-2.5 py-0.5 rounded-[5px] bg-[#17171a] text-[#cfcfd4] border border-[#222226]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#ff4d1c]" />
                  <span>MTPROTO LAYER</span>
                </span>
              </div>
              <p className="text-xs text-[#7d7d85] leading-relaxed">
                StorageVault connects to your personal Telegram account using official MTProto protocols.
                Every file you upload is dispatched directly to your <strong className="text-[#f2f0ee]">Saved Messages</strong> chat.
                Your session string is sealed at rest using AES-256-GCM.
              </p>
            </div>
          </div>

          <Bridge3DConduit connected={status.connected} />
        </div>

        {/* Status Feedback Alerts */}
        {error && (
          <div className="p-3.5 rounded-xl bg-[#121214] border border-[#7a2a15] flex items-center gap-2.5 text-xs text-[#f2f0ee]">
            <AlertCircle className="w-4 h-4 shrink-0 text-[#ff4d1c]" />
            <span className="flex-1">{error}</span>
            <button
              type="button"
              onClick={() => fetchStatus()}
              className="shrink-0 px-3 py-1.5 rounded-full bg-[#1b1b1f] border border-[#222226] text-xs font-medium text-[#f2f0ee] hover:bg-[#2a2a30] transition"
            >
              Try again
            </button>
          </div>
        )}
        {successMsg && (
          <div className="p-3.5 rounded-xl bg-[#121214] border border-[#222226] flex items-center gap-2.5 text-xs text-[#f2f0ee]">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#ff4d1c]" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Main Connection Flow Card */}
        <div className="glass-panel rounded-[14px] p-6 sm:p-8 shadow-2xl">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="w-8 h-8 text-[#ff4d1c] animate-spin mb-3" />
              <p className="text-xs text-[#7d7d85]">Verifying Telegram MTProto session...</p>
              {slowHint && (
                <p className="text-xs text-[#7d7d85] mt-2 font-mono">
                  Still checking — this is taking longer than usual...
                </p>
              )}
            </div>
          ) : step === "connected" ? (
            /* Connected State */
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-6 border-b border-[#222226] gap-3 flex-wrap">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#ff4d1c]/15 border border-[#7a2a15] text-[#ff4d1c] flex items-center justify-center">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-medium tracking-[-0.02em] text-[#f2f0ee] flex items-center gap-2">
                      Telegram Connected
                      <span className="w-2 h-2 rounded-full bg-[#ff4d1c] animate-pulse" />
                    </h3>
                    <p className="text-xs text-[#7d7d85]">
                      Files are securely routed to your personal Saved Messages
                    </p>
                  </div>
                </div>

                <button
                  onClick={handleDisconnect}
                  disabled={submitting}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium text-[#cfcfd4] bg-[#1b1b1f] border border-[#222226] hover:border-[#ff4d1c] hover:text-[#f2f0ee] transition"
                >
                  <LogOut className="w-3.5 h-3.5 text-[#ff4d1c]" />
                  <span>Disconnect</span>
                </button>
              </div>

              {/* Active Account Info Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono">
                <div className="p-4 rounded-[12px] bg-[#0e0e10] border border-[#222226]">
                  <span className="text-[10px] text-[#7d7d85] uppercase font-medium block mb-1 tracking-[0.06em]">
                    Telegram User
                  </span>
                  <span className="text-[#f2f0ee] font-medium">
                    {status.firstName || "StorageVault User"} (
                    {status.username ? `@${status.username}` : "No username"}
                    )
                  </span>
                </div>

                <div className="p-4 rounded-[12px] bg-[#0e0e10] border border-[#222226]">
                  <span className="text-[10px] text-[#7d7d85] uppercase font-medium block mb-1 tracking-[0.06em]">
                    Phone Number
                  </span>
                  <span className="text-[#f2f0ee] font-mono">
                    {status.phoneNumber || "Masked"}
                  </span>
                </div>

                <div className="p-4 rounded-[12px] bg-[#0e0e10] border border-[#222226]">
                  <span className="text-[10px] text-[#7d7d85] uppercase font-medium block mb-1 tracking-[0.06em]">
                    Connected Since
                  </span>
                  <span className="text-[#f2f0ee] font-medium">
                    {status.connectedAt
                      ? new Date(status.connectedAt).toLocaleDateString()
                      : "Active"}
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-[12px] bg-[#0e0e10] border border-[#222226] flex items-center gap-3 text-xs text-[#cfcfd4]">
                <ShieldCheck className="w-5 h-5 text-[#ff4d1c] shrink-0" />
                <span>
                  Your MTProto StringSession is sealed at rest using AES-256-GCM.
                  Your credentials are never logged or shared across users.
                </span>
              </div>
            </div>
          ) : step === "phone" ? (
            /* Step 1: Phone Number */
            <div className="max-w-md mx-auto space-y-6">
              <div className="text-center">
                <h3 className="text-lg font-medium tracking-[-0.03em] text-[#f2f0ee] mb-1">
                  Step 1: Enter your Telegram Phone Number
                </h3>
                <p className="text-xs text-[#7d7d85]">
                  Telegram will send an official confirmation code to your Telegram app.
                </p>
              </div>

              <form onSubmit={handleSendCode} className="space-y-4">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.06em] text-[#7d7d85] mb-1.5">
                    Phone Number
                  </label>
                  <div className="flex gap-2">
                    {/* Country-code picker */}
                    <div className="relative shrink-0" ref={countryPickerRef}>
                      <button
                        type="button"
                        onClick={() => {
                          setCountrySearch("");
                          setCountryPickerOpen((v) => !v);
                        }}
                        aria-haspopup="listbox"
                        aria-expanded={countryPickerOpen}
                        className="flex items-center gap-1.5 bg-[#0e0e10] border border-[#222226] rounded-xl px-3 py-2.5 text-xs text-[#f2f0ee] font-medium hover:border-[#34343b] focus:outline-none focus:border-[#ff4d1c] transition min-h-[42px]"
                      >
                        <span className="font-mono text-[#ff4d1c]">+{country.dial}</span>
                        <span className="text-[#7d7d85] text-[10px] font-mono">{country.iso}</span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 text-[#7d7d85] transition-transform ${
                            countryPickerOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {countryPickerOpen && (
                        <div className="absolute left-0 top-full mt-2 w-72 max-w-[80vw] rounded-[12px] border border-[#222226] bg-[#121214] shadow-2xl z-40 overflow-hidden">
                          <div className="relative border-b border-[#222226]">
                            <Search className="w-4 h-4 text-[#7d7d85] absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              autoFocus
                              placeholder="Search country or code…"
                              value={countrySearch}
                              onChange={(e) => setCountrySearch(e.target.value)}
                              className="w-full bg-[#0e0e10] pl-9 pr-3 py-2.5 text-xs text-[#f2f0ee] placeholder-[#7d7d85] focus:outline-none"
                            />
                          </div>
                          <ul
                            role="listbox"
                            className="max-h-64 overflow-y-auto py-1"
                          >
                            {COUNTRY_DIAL_CODES.filter((c) => {
                              const q = countrySearch.trim().toLowerCase();
                              if (!q) return true;
                              return (
                                c.name.toLowerCase().includes(q) ||
                                c.dial.includes(q.replace(/^\+/, "")) ||
                                c.iso.toLowerCase().includes(q)
                              );
                            }).map((c) => (
                              <li key={c.iso + c.dial}>
                                <button
                                  type="button"
                                  role="option"
                                  aria-selected={c.iso === country.iso && c.dial === country.dial}
                                  onClick={() => {
                                    setCountry(c);
                                    setCountryPickerOpen(false);
                                  }}
                                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-xs text-left hover:bg-[#1b1b1f] transition ${
                                    c.iso === country.iso && c.dial === country.dial
                                      ? "text-[#f2f0ee] font-medium bg-[#1b1b1f]"
                                      : "text-[#cfcfd4]"
                                  }`}
                                >
                                  <span className="truncate">{c.name}</span>
                                  <span className="font-mono text-[#ff4d1c] shrink-0">
                                    +{c.dial}
                                  </span>
                                </button>
                              </li>
                            ))}
                            {COUNTRY_DIAL_CODES.filter((c) => {
                              const q = countrySearch.trim().toLowerCase();
                              if (!q) return true;
                              return (
                                c.name.toLowerCase().includes(q) ||
                                c.dial.includes(q.replace(/^\+/, "")) ||
                                c.iso.toLowerCase().includes(q)
                              );
                            }).length === 0 && (
                              <li className="px-3 py-3 text-xs text-[#7d7d85]">
                                No country matches “{countrySearch}”.
                              </li>
                            )}
                          </ul>
                        </div>
                      )}
                    </div>
                    <div className="relative flex-1 min-w-0">
                      <Phone className="w-4 h-4 text-[#7d7d85] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        required
                        inputMode="tel"
                        placeholder="98765 43210"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        className="w-full bg-[#0e0e10] border border-[#222226] rounded-xl pl-10 pr-4 py-2.5 text-xs text-[#f2f0ee] placeholder-[#7d7d85] focus:outline-none focus:border-[#ff4d1c] transition"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-[#7d7d85] mt-1.5">
                    Pick your country code, then enter your number — it will be
                    sent as +{country.dial} {phoneNumber.trim() || "…"}.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full flex items-center justify-center gap-2 bg-[#ff4d1c] hover:bg-[#ff6a3d] disabled:opacity-50 text-white font-medium py-3.5 rounded-full transition text-sm min-h-[48px]"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                  ) : (
                    <span>Send Verification Code</span>
                  )}
                </button>
              </form>
            </div>
          ) : step === "code" ? (
            /* Step 2: Verification Code */
            <div className="max-w-md mx-auto space-y-6">
              <div className="text-center">
                <h3 className="text-lg font-medium tracking-[-0.03em] text-[#f2f0ee] mb-1">
                  Step 2: Enter Telegram Confirmation Code
                </h3>
                <p className="text-xs text-[#7d7d85]">
                  Check your Telegram app for the official login code.
                </p>
                {status.connected && (
                  <p className="text-xs text-[#cfcfd4] mt-2 p-2.5 rounded-lg bg-[#0e0e10] border border-[#222226]">
                    You are already connected
                    {status.username ? ` as @${status.username}` : ""} — entering
                    this code will switch to the new number.
                  </p>
                )}
              </div>

              <form onSubmit={handleVerifyCode} className="space-y-4">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.06em] text-[#7d7d85] mb-1.5">
                    Confirmation Code
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-[#7d7d85] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. 12345"
                      value={phoneCode}
                      onChange={(e) => setPhoneCode(e.target.value)}
                      className="w-full bg-[#0e0e10] border border-[#222226] rounded-xl pl-10 pr-4 py-3 text-xs text-[#f2f0ee] placeholder-[#7d7d85] focus:outline-none focus:border-[#ff4d1c] tracking-widest text-center font-mono font-bold transition"
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setStep("phone")}
                    className="w-1/3 py-3 rounded-full bg-[#1b1b1f] hover:bg-[#2a2a30] border border-[#222226] text-xs font-medium text-[#cfcfd4] transition"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 flex items-center justify-center gap-2 bg-[#ff4d1c] hover:bg-[#ff6a3d] disabled:opacity-50 text-white font-medium py-3 rounded-full transition text-xs min-h-[48px]"
                  >
                    {submitting ? (
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                    ) : (
                      <span>Verify & Connect</span>
                    )}
                  </button>
                </div>
              </form>
            </div>
          ) : (
            /* Step 3: Two-step password (2FA) */
            <div className="max-w-md mx-auto space-y-6">
              <div className="text-center">
                <h3 className="text-lg font-medium tracking-[-0.03em] text-[#f2f0ee] mb-1">
                  Step 3: Two-Step Verification
                </h3>
                <p className="text-xs text-[#7d7d85]">
                  Your Telegram account has 2FA enabled. Enter your Telegram cloud password.
                </p>
              </div>

              <form onSubmit={handleVerify2FA} className="space-y-4">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.06em] text-[#7d7d85] mb-1.5">
                    Telegram Cloud Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#7d7d85] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      placeholder="••••••••"
                      value={cloudPassword}
                      onChange={(e) => setCloudPassword(e.target.value)}
                      className="w-full bg-[#0e0e10] border border-[#222226] rounded-xl pl-10 pr-4 py-3 text-xs text-[#f2f0ee] placeholder-[#7d7d85] focus:outline-none focus:border-[#ff4d1c] transition"
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setStep("code")}
                    className="w-1/3 py-3 rounded-full bg-[#1b1b1f] hover:bg-[#2a2a30] border border-[#222226] text-xs font-medium text-[#cfcfd4] transition"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 flex items-center justify-center gap-2 bg-[#ff4d1c] hover:bg-[#ff6a3d] disabled:opacity-50 text-white font-medium py-3 rounded-full transition text-xs min-h-[48px]"
                  >
                    {submitting ? (
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                    ) : (
                      <span>Authorize 2FA</span>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
