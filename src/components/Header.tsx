"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Upload,
  Send,
  User as UserIcon,
  Menu,
} from "lucide-react";
import { useSidebar } from "./SidebarContext";
import { useUploadQueue } from "./UploadQueueContext";

export default function Header({
  onSearch,
  onUploadSuccess,
  title,
}: {
  onSearch?: (query: string) => void;
  onUploadSuccess?: () => void;
  title?: string;
}) {
  const router = useRouter();
  const { toggle } = useSidebar();
  const { openModal } = useUploadQueue();
  const [searchVal, setSearchVal] = useState("");
  const [user, setUser] = useState<{ name?: string; email: string } | null>(null);
  const [tgStatus, setTgStatus] = useState<{
    connected: boolean;
    username?: string;
  }>({ connected: false });

  useEffect(() => {
    const fetchMe = () => {
      fetch("/api/auth/me")
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.authenticated) {
            setUser(data.user);
            setTgStatus(data.telegram || { connected: false });
          }
        })
        .catch(() => {});
    };
    fetchMe();
    // Re-check when the tab becomes visible or regains focus, and when
    // Telegram is linked/unlinked anywhere in the app — the pill must
    // never stay stuck on "Connect Telegram" after linking.
    const onVisible = () => {
      if (document.visibilityState === "visible") fetchMe();
    };
    const onFocus = () => fetchMe();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onFocus);
    window.addEventListener("vault:telegram-status-changed", fetchMe);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("vault:telegram-status-changed", fetchMe);
    };
  }, []);

  // Mobile bottom tab bar dispatches this to open the shared upload modal.
  useEffect(() => {
    window.addEventListener("vault:open-upload", openModal);
    return () => window.removeEventListener("vault:open-upload", openModal);
  }, [openModal]);

  // The app-level queue fires this when uploads settle — refresh the list.
  useEffect(() => {
    if (!onUploadSuccess) return;
    const refresh = () => onUploadSuccess();
    window.addEventListener("vault:uploads-complete", refresh);
    return () => window.removeEventListener("vault:uploads-complete", refresh);
  }, [onUploadSuccess]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSearch) {
      onSearch(searchVal);
    } else if (searchVal.trim()) {
      router.push(`/ai-search?q=${encodeURIComponent(searchVal.trim())}`);
    }
  };

  return (
    <>
      <header className="h-16 border-b border-neutral-800 bg-[#0a0a0a]/90 backdrop-blur-md sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6 gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={toggle}
            className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white border border-neutral-800 transition shrink-0"
            aria-label="Toggle navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <h1 className="text-base sm:text-lg font-bold text-white capitalize truncate">
            {title || "StorageVault Dashboard"}
          </h1>
        </div>

        {/* Global Search bar */}
        <form
          onSubmit={handleSearchSubmit}
          className="relative max-w-md w-full mx-6 hidden sm:block"
        >
          <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, tag, or AI query (e.g. 'Show PDFs > 50MB')..."
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            className="w-full bg-neutral-900 border border-neutral-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-neutral-500 focus:ring-1 focus:ring-neutral-500 transition"
          />
        </form>

        {/* Action Controls & User Profile */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Telegram Status Pill */}
          <Link
            href="/connect-telegram"
            className={`hidden md:flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-medium border transition min-h-[40px] ${
              tgStatus.connected
                ? "bg-neutral-900 border-neutral-700 text-white hover:bg-neutral-850"
                : "bg-neutral-900/60 border-neutral-800 text-neutral-400 hover:bg-neutral-850"
            }`}
          >
            <Send className={`w-3.5 h-3.5 ${tgStatus.connected ? "text-white" : "text-neutral-400"}`} />
            <span>
              {tgStatus.connected
                ? `@${tgStatus.username || "Saved Messages"}`
                : "Connect Telegram"}
            </span>
            <div
              className={`w-2 h-2 rounded-full ${
                tgStatus.connected ? "bg-white animate-pulse" : "bg-neutral-600"
              }`}
            />
          </Link>

          {/* Upload Button — icon-only on phones, labeled on sm+ */}
          <button
            onClick={openModal}
            className="flex items-center justify-center gap-2 bg-white hover:bg-neutral-200 active:scale-[0.98] text-black text-xs font-bold min-w-[44px] min-h-[44px] px-3 sm:px-4 rounded-xl shadow-lg shadow-black/40 transition"
          >
            <Upload className="w-4 h-4" strokeWidth={2.5} />
            <span className="hidden sm:inline">Upload File</span>
          </button>

          {/* User profile / avatar */}
          <Link
            href="/settings"
            className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-neutral-900 border border-neutral-800 flex items-center justify-center text-xs font-bold text-white hover:border-neutral-600 transition"
            title={user?.email || "Account"}
          >
            {user?.name ? user.name[0].toUpperCase() : user?.email ? user.email[0].toUpperCase() : <UserIcon className="w-4 h-4" />}
          </Link>
        </div>
      </header>
    </>
  );
}
