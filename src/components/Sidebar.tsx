"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  HardDrive,
  LayoutDashboard,
  FolderOpen,
  Sparkles,
  Star,
  Clock,
  BarChart3,
  FileText,
  Image as ImageIcon,
  Video,
  Music,
  Archive,
  Send,
  Settings,
  Shield,
  LogOut,
  ChevronRight,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useSidebar } from "./SidebarContext";
import { FileCategory } from "@/lib/types";

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { isOpen, close } = useSidebar();
  const [tgStatus, setTgStatus] = useState<{
    connected: boolean;
    status: string;
    username?: string;
  }>({ connected: false, status: "DISCONNECTED" });

  useEffect(() => {
    fetch("/api/telegram/status")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setTgStatus(data);
      })
      .catch(() => {});
  }, [pathname]);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } catch (e) {
      console.error(e);
    }
  };

  const navItems = [
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { label: "All Files", href: "/files", icon: FolderOpen },
    { label: "AI Search", href: "/ai-search", icon: Sparkles, badge: "AI" },
    { label: "Favorites", href: "/favorites", icon: Star },
    { label: "Recent Uploads", href: "/recent", icon: Clock },
    { label: "Storage Analytics", href: "/analytics", icon: BarChart3 },
  ];

  const categoryItems: {
    label: string;
    href: string;
    icon: typeof FileText;
    category: FileCategory;
  }[] = [
    { label: "Documents", href: "/files/documents", icon: FileText, category: "DOCUMENT" },
    { label: "Images", href: "/files/images", icon: ImageIcon, category: "IMAGE" },
    { label: "Videos", href: "/files/videos", icon: Video, category: "VIDEO" },
    { label: "Audio", href: "/files/audio", icon: Music, category: "AUDIO" },
    { label: "Archives", href: "/files/archives", icon: Archive, category: "ARCHIVE" },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={close}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40 lg:hidden animate-fade-in"
        />
      )}

      <aside
        className={`w-64 bg-[#0a0a0b] border-r border-[#222226] flex flex-col h-screen fixed left-0 top-0 z-50 select-none transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 px-5 border-b border-[#222226] flex items-center justify-between">
          <Link
            href="/dashboard"
            onClick={close}
            className="flex items-center gap-2.5"
          >
            <div className="w-8 h-8 rounded-[10px] bg-[#121214] border border-[#222226] flex items-center justify-center">
              <span className="text-[#ff4d1c] text-sm leading-none" aria-hidden="true">
                ▚
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-mono text-[11px] uppercase tracking-[0.06em] font-medium text-[#f2f0ee] flex items-center gap-1">
                StorageVault
              </span>
              <span className="font-mono text-[9px] text-[#7d7d85] tracking-[0.06em] uppercase">
                Sovereign Cloud
              </span>
            </div>
          </Link>

          <button
            onClick={close}
            className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#7d7d85] hover:text-[#f2f0ee] hover:bg-[#1b1b1f] transition"
            title="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

      {/* Navigation Scroll Area */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6 pb-24 lg:pb-4">
        {/* Main Section */}
        <div>
          <div className="font-mono text-[10px] font-medium text-[#7d7d85] px-3 mb-2 tracking-[0.06em] uppercase">
            Platform
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={close}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-[10px] text-xs font-medium transition-all min-h-[44px] ${
                    active
                      ? "bg-[#121214] text-[#f2f0ee] border border-[#222226] shadow-sm"
                      : "text-[#b4b4bb] hover:text-[#f2f0ee] hover:bg-[#121214]/70 border border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${active ? "text-[#ff4d1c]" : "text-[#7d7d85]"}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span
                      className={`font-mono text-[10px] px-1.5 py-0.5 rounded-[5px] uppercase tracking-[0.06em] ${
                        active
                          ? "bg-[#ff4d1c] text-white"
                          : "bg-[#1b1b1f] text-[#cfcfd4] border border-[#222226]"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Categories Section */}
        <div>
          <div className="font-mono text-[10px] font-medium text-[#7d7d85] px-3 mb-2 tracking-[0.06em] uppercase">
            Categories
          </div>
          <nav className="space-y-1">
            {categoryItems.map((cat) => {
              const active = pathname === cat.href;
              const Icon = cat.icon;
              return (
                <Link
                  key={cat.href}
                  href={cat.href}
                  onClick={close}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-xs font-medium transition-all min-h-[44px] ${
                    active
                      ? "bg-[#121214] text-[#f2f0ee] border border-[#222226]"
                      : "text-[#b4b4bb] hover:text-[#f2f0ee] hover:bg-[#121214]/70 border border-transparent"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? "text-[#ff4d1c]" : "text-[#7d7d85]"}`} />
                  <span>{cat.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Telegram Saved Messages Connection Card */}
        <div className="p-3.5 rounded-[12px] bg-[#121214] border border-[#222226]">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-[#1b1b1f] flex items-center justify-center border border-[#222226]">
                <Send className={`w-3.5 h-3.5 ${tgStatus.connected ? "text-[#ff4d1c]" : "text-[#f2f0ee]"}`} />
              </div>
              <span className="text-xs font-medium text-[#f2f0ee]">Saved Messages</span>
            </div>
            <div
              className={`w-2 h-2 rounded-full ${
                tgStatus.connected ? "bg-[#ff4d1c] animate-pulse" : "bg-[#3b3b41]"
              }`}
            />
          </div>

          <p className="text-xs text-[#7d7d85] leading-relaxed mb-3">
            {tgStatus.connected
              ? `Linked to @${tgStatus.username || "personal"}`
              : "Connect personal Telegram account to activate sovereign cloud storage."}
          </p>

          <Link
            href="/connect-telegram"
            onClick={close}
            className="w-full flex items-center justify-center gap-1.5 text-xs font-medium py-2.5 px-3 rounded-full bg-[#1b1b1f] hover:bg-[#2a2a30] text-[#f2f0ee] border border-[#222226] transition min-h-[40px]"
          >
            <span>{tgStatus.connected ? "Connection Status" : "Connect Telegram"}</span>
            <ChevronRight className="w-3 h-3 text-[#ff4d1c]" />
          </Link>
        </div>
      </div>

      {/* Footer Navigation */}
      <div className="p-3 border-t border-[#222226] space-y-1">
        <Link
          href="/privacy"
          onClick={close}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-xs font-medium transition min-h-[44px] ${
            pathname === "/privacy"
              ? "bg-[#121214] text-[#f2f0ee] border border-[#222226]"
              : "text-[#7d7d85] hover:text-[#f2f0ee] hover:bg-[#121214]/70 border border-transparent"
          }`}
        >
          <Shield className={`w-4 h-4 ${pathname === "/privacy" ? "text-[#ff4d1c]" : "text-[#7d7d85]"}`} />
          <span>Privacy & Security</span>
        </Link>
        <Link
          href="/settings"
          onClick={close}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-xs font-medium transition min-h-[44px] ${
            pathname === "/settings"
              ? "bg-[#121214] text-[#f2f0ee] border border-[#222226]"
              : "text-[#7d7d85] hover:text-[#f2f0ee] hover:bg-[#121214]/70 border border-transparent"
          }`}
        >
          <Settings className={`w-4 h-4 ${pathname === "/settings" ? "text-[#ff4d1c]" : "text-[#7d7d85]"}`} />
          <span>Settings</span>
        </Link>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-xs font-medium text-[#7d7d85] hover:text-[#f2f0ee] hover:bg-[#121214]/70 transition text-left min-h-[44px]"
        >
          <LogOut className="w-4 h-4" />
          <span>Log Out</span>
        </button>
      </div>
    </aside>
    </>
  );
}
