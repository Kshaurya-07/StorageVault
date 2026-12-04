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
      <header className="h-16 border-b border-[#222226] bg-[#0a0a0b]/90 backdrop-blur-md sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6 gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={toggle}
            className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-[#121214] hover:bg-[#1b1b1f] text-[#cfcfd4] hover:text-[#f2f0ee] border border-[#222226] transition shrink-0"
            aria-label="Toggle navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <h1 className="text-base sm:text-lg font-medium tracking-[-0.03em] text-[#f2f0ee] capitalize truncate">
            {title || "StorageVault Dashboard"}
          </h1>
        </div>

        {/* Global Search bar */}
        <form
          onSubmit={handleSearchSubmit}
          className="relative max-w-md w-full mx-6 hidden sm:block"
        >
          <Search className="w-4 h-4 text-[#7d7d85] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, tag, or AI query (e.g. 'Show PDFs > 50MB')..."
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            className="w-full bg-[#121214] border border-[#222226] rounded-full pl-10 pr-4 py-2 text-xs text-[#f2f0ee] placeholder-[#7d7d85] focus:outline-none focus:border-[#ff4d1c] transition"
          />
        </form>

        {/* Action Controls & User Profile */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Telegram Status Pill */}
          <Link
            href="/connect-telegram"
            className={`hidden md:flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-medium border transition min-h-[40px] ${
              tgStatus.connected
                ? "bg-[#121214] border-[#222226] text-[#f2f0ee] hover:border-[#34343b]"
                : "bg-[#121214] border-[#222226] text-[#7d7d85] hover:text-[#f2f0ee] hover:border-[#34343b]"
            }`}
          >
            <Send className={`w-3.5 h-3.5 ${tgStatus.connected ? "text-[#ff4d1c]" : "text-[#7d7d85]"}`} />
            <span>
              {tgStatus.connected
                ? `@${tgStatus.username || "Saved Messages"}`
                : "Connect Telegram"}
            </span>
            <div
              className={`w-2 h-2 rounded-full ${
                tgStatus.connected ? "bg-[#ff4d1c] animate-pulse" : "bg-[#3b3b41]"
              }`}
            />
          </Link>

          {/* Upload Button — landing vermilion pill CTA */}
          <button
            onClick={openModal}
            className="flex items-center justify-center gap-2 bg-[#ff4d1c] hover:bg-[#ff6a3d] active:scale-[0.98] text-white text-xs font-medium min-w-[44px] min-h-[40px] px-3.5 sm:px-5 rounded-full transition"
          >
            <Upload className="w-3.5 h-3.5" strokeWidth={2.2} />
            <span className="hidden sm:inline">Upload File</span>
          </button>

          {/* User profile / avatar */}
          <Link
            href="/settings"
            className="min-w-[40px] min-h-[40px] w-10 h-10 rounded-full bg-[#121214] border border-[#222226] flex items-center justify-center text-xs font-medium text-[#f2f0ee] hover:border-[#ff4d1c] transition"
            title={user?.email || "Account"}
          >
            {user?.name ? user.name[0].toUpperCase() : user?.email ? user.email[0].toUpperCase() : <UserIcon className="w-4 h-4" />}
          </Link>
        </div>
      </header>
    </>
  );
}
