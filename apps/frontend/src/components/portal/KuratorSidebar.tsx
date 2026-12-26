"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  UserCheck,
  Film,
  KeyRound,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { usePortalAuthStore } from "@/lib/portal-auth-store";

interface KuratorSidebarProps {
  collapsed?: boolean;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

const NAV_ITEMS = [
  { label: "Ringkasan", href: "/kurator/dashboard", icon: LayoutDashboard },
  { label: "Verifikasi Peserta", href: "/kurator/verifikasi-peserta", icon: UserCheck },
  { label: "Kurasi Film", href: "/kurator/kurasi-film", icon: Film },
  { label: "Akses Manual (Temp)", href: "/kurator/akses-manual", icon: KeyRound },
] as const;

export function KuratorSidebar({
  collapsed = false,
  mobileOpen = false,
  onCloseMobile,
}: KuratorSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { logoutPortal } = usePortalAuthStore();

  useEffect(() => {
    if (!mobileOpen || !onCloseMobile) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseMobile();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const handleLogout = () => {
    onCloseMobile?.();
    logoutPortal();
    router.replace("/kurator/login");
  };

  return (
    <>
      {/* Mobile Dropdown Panel (flush under mobile navbar) */}
      {mobileOpen && (
        <div
          className="fixed inset-0 top-[72px] z-30 bg-black/45 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <nav
        aria-label="Navigasi Kurator Mobile"
        className={cn(
          "lg:hidden fixed left-0 right-0 top-[72px] z-40 bg-peserta text-white border-b border-white/15 px-4 transition-all duration-200 overflow-hidden",
          mobileOpen
            ? "max-h-96 py-3 opacity-100 pointer-events-auto"
            : "max-h-0 py-0 opacity-0 pointer-events-none"
        )}
      >
        <div className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onCloseMobile}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
                  isActive
                    ? "bg-white text-peserta"
                    : "text-white/90 hover:bg-white/10"
                )}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-3 min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold text-white/90 hover:bg-white/10 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </div>
      </nav>

      {/* Desktop Minimalist Sidebar */}
      <aside
        aria-label="Navigasi Utama Kurator"
        className={cn(
          "hidden lg:flex flex-col justify-between shrink-0 sticky top-0 h-screen bg-card border-r border-border transition-all duration-200",
          collapsed ? "w-[76px] px-3 py-5" : "w-60 px-4 py-5"
        )}
      >
        <div className="flex flex-col gap-6">
          {/* Brand Header (identik style dengan /admin) */}
          <div
            className={cn(
              "flex items-center border-b border-border pb-4",
              collapsed ? "justify-center" : "px-2"
            )}
          >
            {!collapsed ? (
              <Link
                href="/kurator/dashboard"
                className="flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-peserta rounded-lg"
                aria-label="Beranda Kurator SINEA"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/SINEA - Logo Horisontal.webp?v=3"
                  alt="SINEA"
                  width={120}
                  height={36}
                  className="h-9 w-auto object-contain brightness-[1.6] contrast-[1.2] group-hover:scale-105 transition-transform"
                />
                <span className="px-2 py-0.5 rounded-md bg-peserta/10 border border-peserta/20 text-[10px] font-bold text-peserta dark:text-sky-300 uppercase tracking-widest">
                  Kurator
                </span>
              </Link>
            ) : (
              <Link
                href="/kurator/dashboard"
                className="flex items-center justify-center w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-peserta rounded-lg"
                aria-label="Beranda Kurator SINEA"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/SINEA - Logo Vertikal.webp?v=3"
                  alt="SINEA"
                  width={44}
                  height={44}
                  className="h-11 w-auto object-contain brightness-[1.6] contrast-[1.2] hover:scale-110 transition-transform"
                />
              </Link>
            )}
          </div>

          {/* Nav Group */}
          <div className="space-y-1.5">
            {!collapsed && (
              <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Menu Kurasi
              </p>
            )}
            <nav aria-label="Menu Kurator" className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed ? item.label : undefined}
                    aria-label={collapsed ? item.label : undefined}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex items-center min-h-[44px] rounded-xl text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-peserta",
                      collapsed
                        ? "justify-center w-11 mx-auto px-0"
                        : "gap-3 px-3",
                      isActive
                        ? "bg-peserta text-white"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted"
                    )}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    {!collapsed && <span>{item.label}</span>}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Footer Logout */}
        <div className="pt-4 border-t border-border">
          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? "Keluar" : undefined}
            aria-label={collapsed ? "Keluar" : undefined}
            className={cn(
              "w-full flex items-center min-h-[44px] rounded-xl text-sm font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500",
              collapsed ? "justify-center w-11 mx-auto px-0" : "gap-3 px-3"
            )}
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            {!collapsed && <span>Keluar</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
