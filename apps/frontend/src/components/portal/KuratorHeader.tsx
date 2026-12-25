"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronUp,
  Compass,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { usePortalAuthStore } from "@/lib/portal-auth-store";
import {
  KURATOR_ACCOUNTS,
  KURATOR_STATE_EVENT,
  getActiveKuratorId,
} from "@/lib/kurator-store";

interface KuratorHeaderProps {
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  mobileMenuOpen: boolean;
  onToggleMobileMenu: () => void;
}

export function KuratorHeader({
  sidebarCollapsed,
  onToggleSidebar,
  mobileMenuOpen,
  onToggleMobileMenu,
}: KuratorHeaderProps) {
  const router = useRouter();
  const { logoutPortal } = usePortalAuthStore();
  const [activeKuratorId, setActiveId] = useState<string>(KURATOR_ACCOUNTS[0].id);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sync = () => setActiveId(getActiveKuratorId());
    sync();
    window.addEventListener(KURATOR_STATE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(KURATOR_STATE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDropdownOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const currentKurator =
    KURATOR_ACCOUNTS.find((k) => k.id === activeKuratorId) ||
    KURATOR_ACCOUNTS[0];

  const handleLogout = () => {
    setDropdownOpen(false);
    logoutPortal();
    router.replace("/kurator/login");
  };

  return (
    <header className="sticky top-0 z-40 w-full flex items-center justify-between gap-4 h-[72px] px-5 sm:px-6 bg-peserta text-white lg:h-16 lg:px-7 lg:bg-card lg:text-foreground lg:border-b lg:border-border">
      {/* Left: Mobile Hamburger + Desktop Sidebar Toggle */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleMobileMenu}
          aria-label={mobileMenuOpen ? "Tutup menu" : "Buka menu"}
          aria-expanded={mobileMenuOpen}
          className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          {mobileMenuOpen ? (
            <X className="w-5 h-5" aria-hidden="true" />
          ) : (
            <Menu className="w-5 h-5" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label={sidebarCollapsed ? "Perluas sidebar" : "Kecilkan sidebar"}
          aria-expanded={!sidebarCollapsed}
          title={sidebarCollapsed ? "Perluas sidebar" : "Kecilkan sidebar"}
          className="hidden lg:inline-flex items-center justify-center w-10 h-10 rounded-xl border border-border bg-background hover:bg-muted text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-peserta"
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Right: Theme Toggle + Kurator Profile & Account Switcher */}
      <div className="flex items-center gap-3 ml-auto">
        <ThemeToggle />

        <div ref={dropdownRef} className="relative">
          <button
            type="button"
            onClick={() => setDropdownOpen((v) => !v)}
            aria-expanded={dropdownOpen}
            aria-haspopup="menu"
            aria-label="Menu akun kurator"
            className="inline-flex items-center justify-center w-11 h-11 p-1 sm:w-auto sm:h-10 sm:gap-2.5 sm:pl-1.5 sm:pr-3 sm:py-1 bg-card border border-border rounded-full hover:border-peserta/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-peserta"
          >
            <span className="w-full h-full sm:w-7 sm:h-7 rounded-full bg-peserta text-white text-xs font-bold flex items-center justify-center shrink-0">
              {currentKurator.initials}
            </span>
            <span className="hidden sm:flex flex-col items-start text-left leading-tight">
              <span className="text-xs font-semibold text-foreground">
                {currentKurator.name}
              </span>
              <span className="text-[11px] text-muted-foreground">
                {currentKurator.roleLabel}
              </span>
            </span>
            {dropdownOpen ? (
              <ChevronUp
                className="w-4 h-4 text-peserta dark:text-sky-300 hidden sm:block"
                aria-hidden="true"
              />
            ) : (
              <ChevronDown
                className="w-4 h-4 text-muted-foreground hidden sm:block"
                aria-hidden="true"
              />
            )}
          </button>

          {dropdownOpen && (
            <div
              role="menu"
              aria-label="Menu Kurator"
              className="absolute right-0 top-full mt-2 w-56 bg-card border border-border rounded-2xl p-2 shadow-lg flex flex-col gap-1 z-50"
            >
              <div className="px-3 py-2 border-b border-border">
                <p className="text-xs font-bold text-foreground">
                  {currentKurator.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {currentKurator.roleLabel}
                </p>
              </div>

              <Link
                href="/home"
                role="menuitem"
                onClick={() => setDropdownOpen(false)}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-foreground hover:bg-muted transition-colors text-left"
              >
                <Compass className="w-4 h-4 shrink-0 text-peserta" aria-hidden="true" />
                <span>Halaman User</span>
              </Link>

              <button
                type="button"
                role="menuitem"
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
              >
                <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Keluar</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
