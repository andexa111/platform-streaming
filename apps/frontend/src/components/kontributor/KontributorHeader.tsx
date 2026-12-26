"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCircle2, ChevronDown, ChevronUp, Compass, User, Receipt, LogOut, PanelLeftClose, PanelLeftOpen, Menu, X } from "lucide-react";
import { usePortalAuthStore } from "@/lib/portal-auth-store";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

const SAMPLE_NOTIFICATIONS = [
  {
    id: "n-1",
    title: "Film tayang di SINEA",
    detail: "Layar di Ujung Senja resmi tayang dan masuk kurasi FFAB.",
    time: "2 hari lalu",
  },
  {
    id: "n-2",
    title: "Verifikasi teknis selesai",
    detail: "Langkah Kecil di Pelabuhan lolos pemeriksaan teknis.",
    time: "5 hari lalu",
  },
];

interface KontributorHeaderProps {
  sidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
  mobileMenuOpen?: boolean;
  onToggleMobileMenu?: () => void;
}

export function KontributorHeader({
  sidebarCollapsed = false,
  onToggleSidebar,
  mobileMenuOpen = false,
  onToggleMobileMenu,
}: KontributorHeaderProps) {
  const router = useRouter();
  const { user, logoutPortal } = usePortalAuthStore();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const displayName = user?.name || "Kontributor Sinea";
  const displayRole = "Kontributor";
  const initials = displayName
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDropdownOpen(false);
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleLogout = () => {
    setDropdownOpen(false);
    logoutPortal();
    router.replace("/kontributor/login");
  };

  return (
    <header className="sticky top-0 z-40 flex items-center justify-between gap-4 -mx-5 px-5 -mt-5 h-[72px] bg-[#024D94] text-white sm:-mx-6 sm:px-6 sm:-mt-6 lg:h-auto lg:pt-6 lg:pb-3 lg:-mx-7 lg:px-7 lg:-mt-7 lg:bg-[#F2F6FC]/90 lg:dark:bg-background/90 lg:text-foreground lg:backdrop-blur-md lg:border-b lg:border-border/40">
      {/* Left: Mobile Hamburger + Desktop Sidebar Collapse Toggle */}
      <div className="flex items-center gap-2">
        {onToggleMobileMenu && (
          <button
            type="button"
            onClick={onToggleMobileMenu}
            aria-label={mobileMenuOpen ? "Tutup menu" : "Buka menu"}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/20 transition-colors"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        )}

        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={sidebarCollapsed ? "Perluas sidebar" : "Kecilkan sidebar"}
            aria-expanded={!sidebarCollapsed}
            title={sidebarCollapsed ? "Perluas sidebar" : "Kecilkan sidebar"}
            className="hidden lg:inline-flex items-center justify-center w-11 h-11 rounded-full bg-brand hover:bg-brand-dark text-white shadow-[0_8px_24px_-8px_rgba(2,77,148,0.45)] transition-colors"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-5 h-5" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {/* Right Actions: ThemeToggle, Bell, Avatar Dropdown */}
      <div className="flex items-center gap-3 ml-auto">
        <ThemeToggle />

        {/* Fitur notifikasi belum dibutuhkan sementara
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((v) => !v);
              setDropdownOpen(false);
            }}
            aria-label="Notifikasi"
            aria-expanded={notifOpen}
            aria-haspopup="menu"
            className="relative inline-flex items-center justify-center w-11 h-11 rounded-full bg-card border border-border/50 text-muted-foreground hover:text-brand shadow-[0_8px_24px_-8px_rgba(11,28,48,0.08)] transition-colors"
          >
            <Bell className="w-5 h-5" aria-hidden="true" />
            <span className="w-2 h-2 rounded-full bg-[#E02F51] absolute top-2.5 right-2.5" aria-hidden="true" />
          </button>

          {notifOpen && (
            <div
              role="menu"
              aria-label="Daftar Notifikasi"
              className="absolute right-0 top-full mt-2 w-72 sm:w-80 bg-card border border-border rounded-2xl p-2 shadow-[0_16px_36px_-8px_rgba(11,28,48,0.18)] flex flex-col gap-1 z-50"
            >
              <div className="px-3 py-2 border-b border-border flex items-center justify-between">
                <p className="text-xs font-bold text-foreground">Notifikasi</p>
                <span className="text-[11px] font-medium text-muted-foreground">
                  {SAMPLE_NOTIFICATIONS.length} terbaru
                </span>
              </div>
              {SAMPLE_NOTIFICATIONS.map((item) => (
                <Link
                  key={item.id}
                  href="/kontributor/history"
                  onClick={() => setNotifOpen(false)}
                  className="flex items-start gap-2.5 px-3 py-2.5 rounded-xl hover:bg-muted/70 transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4 text-brand shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground">{item.title}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">{item.detail}</p>
                    <p className="text-[10px] text-muted-foreground/80 mt-1">{item.time}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
        */}

        {/* Avatar Dropdown */}
        <div ref={dropdownRef} className="relative">
          <button
            type="button"
            onClick={() => setDropdownOpen(!dropdownOpen)}
            aria-expanded={dropdownOpen}
            aria-haspopup="menu"
            className="inline-flex items-center justify-center w-11 h-11 p-1 sm:w-auto sm:h-auto sm:gap-2.5 sm:pl-1.5 sm:pr-3.5 sm:py-1.5 bg-card border border-border/50 rounded-full shadow-[0_8px_24px_-8px_rgba(11,28,48,0.10)] hover:border-brand/40 transition-colors"
          >
            <div className="w-full h-full sm:w-8 sm:h-8 rounded-full bg-brand text-white text-xs font-bold flex items-center justify-center shrink-0">{initials}</div>
            <span className="hidden sm:block text-xs font-semibold text-foreground leading-tight">{displayName}</span>
            {dropdownOpen ? <ChevronUp className="w-4 h-4 text-brand hidden sm:block" /> : <ChevronDown className="w-4 h-4 text-muted-foreground hidden sm:block" />}
          </button>

          {dropdownOpen && (
            <div role="menu" aria-label="Menu Akun" className="absolute right-0 top-full mt-2 w-60 bg-card border border-border rounded-2xl p-2 shadow-[0_16px_36px_-8px_rgba(11,28,48,0.18)] flex flex-col gap-1 z-50">
              <div className="px-3 py-2.5 border-b border-border">
                <p className="text-xs font-semibold text-foreground">{displayName}</p>
                <p className="text-xs text-muted-foreground truncate">{displayRole}</p>
              </div>

              <Link
                href="/home"
                role="menuitem"
                onClick={() => setDropdownOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-foreground hover:bg-brand/10 hover:text-brand transition-colors"
              >
                <Compass className="w-4 h-4 text-brand" />
                <span>Halaman User</span>
              </Link>

              <Link
                href="/kontributor/profile"
                role="menuitem"
                onClick={() => setDropdownOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-foreground hover:bg-brand/10 hover:text-brand transition-colors"
              >
                <User className="w-4 h-4 text-brand" />
                <span>Profil Saya</span>
              </Link>

              <Link
                href="/kontributor/transaksi"
                role="menuitem"
                onClick={() => setDropdownOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-foreground hover:bg-brand/10 hover:text-brand transition-colors"
              >
                <Receipt className="w-4 h-4 text-brand" />
                <span>Riwayat Transaksi</span>
              </Link>

              <button
                type="button"
                role="menuitem"
                onClick={handleLogout}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-[#92002A] dark:text-[#FFB2B7] hover:bg-[#FFECEC] dark:hover:bg-red-500/10 transition-colors text-left"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
