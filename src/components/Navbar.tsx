"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, X } from "lucide-react";

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 px-4 pt-[calc(env(safe-area-inset-top,0px)+14px)] pointer-events-none">
      <div className="max-w-3xl mx-auto pointer-events-auto">
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-[14px] bg-[#121214]/85 backdrop-blur-md border border-[#222226] shadow-2xl shadow-black/50">
          <Link
            href="/"
            className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.06em] text-[#f2f0ee] font-medium shrink-0"
          >
            <span className="text-[#ff4d1c] leading-none" aria-hidden="true">
              ▚
            </span>
            <span>StorageVault</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 font-mono text-[11px] uppercase tracking-[0.06em] text-[#7d7d85]">
            <Link href="/#services" className="hover:text-[#f2f0ee] transition-colors">
              Features
            </Link>
            <Link href="/#how-it-works" className="hover:text-[#f2f0ee] transition-colors">
              How It Works
            </Link>
            <Link href="/#security" className="hover:text-[#f2f0ee] transition-colors">
              Security
            </Link>
            <Link href="/#faq" className="hover:text-[#f2f0ee] transition-colors">
              FAQ
            </Link>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center px-3.5 py-2 rounded-full bg-[#1b1b1f] hover:bg-[#2a2a30] text-[#f2f0ee] text-xs font-medium transition min-h-[36px]"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#ff4d1c] hover:bg-[#ff6a3d] text-white text-xs font-medium transition min-h-[36px] whitespace-nowrap"
            >
              <span>Create your vault</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? "Close menu" : "Menu"}
              aria-expanded={menuOpen}
              className="md:hidden w-9 h-9 rounded-lg bg-[#1b1b1f] hover:bg-[#2a2a30] text-[#f2f0ee] flex items-center justify-center transition"
            >
              {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="md:hidden mt-2 rounded-[14px] bg-[#121214]/95 backdrop-blur-md border border-[#222226] p-2.5 shadow-2xl space-y-1">
            <Link
              href="/#services"
              onClick={() => setMenuOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm text-[#f2f0ee] hover:bg-[#1b1b1f] transition"
            >
              Features
            </Link>
            <Link
              href="/#how-it-works"
              onClick={() => setMenuOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm text-[#f2f0ee] hover:bg-[#1b1b1f] transition"
            >
              How It Works
            </Link>
            <Link
              href="/#security"
              onClick={() => setMenuOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm text-[#f2f0ee] hover:bg-[#1b1b1f] transition"
            >
              Security
            </Link>
            <Link
              href="/#faq"
              onClick={() => setMenuOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm text-[#f2f0ee] hover:bg-[#1b1b1f] transition"
            >
              FAQ
            </Link>
            <Link
              href="/login"
              onClick={() => setMenuOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm text-[#f2f0ee] hover:bg-[#1b1b1f] transition"
            >
              Sign in
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
