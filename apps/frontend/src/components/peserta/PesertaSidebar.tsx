"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Home, Video, FileUp, History, LogOut, ShieldCheck, CreditCard, Lock, Compass } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePortalAuthStore } from "@/lib/portal-auth-store";
import { PortalPatternBg } from "@/components/portal/PortalPatternBg";

const NAV_ITEMS = [
  { label: "Home", href: "/peserta/dashboard", icon: Home },
  { label: "My Film", href: "/peserta/my-film", icon: Video },
  { label: "Submit Film", href: "/peserta/submit", icon: FileUp },
  { label: "History", href: "/peserta/history", icon: History },
];

const ONBOARDING_ITEMS = [
  { id: "verifikasi", label: "Verifikasi Dokumen", href: "/peserta/aktivasi", icon: ShieldCheck },
  { id: "pembayaran", label: "Pembayaran & Invoice", href: "/peserta/aktivasi?tab=pembayaran", icon: CreditCard },
];

interface PesertaSidebarProps {
  collapsed?: boolean;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function PesertaSidebar({
  collapsed = false,
  mobileOpen = false,
  onCloseMobile,
}: PesertaSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, previewStatus, logoutPortal } = usePortalAuthStore();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [isPaymentTab, setIsPaymentTab] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      setIsPaymentTab(params.get("tab") === "pembayaran");
    }
  }, [pathname]);

  const accountStatus = user?.status ?? previewStatus;
  const isUnlocked = accountStatus === "unlocked";
  const canAccessPayment = accountStatus === "waiting_payment" || isUnlocked;

  const visibleItems = isUnlocked
    ? NAV_ITEMS
    : ONBOARDING_ITEMS.map((item) => ({
        ...item,
        locked: item.id === "pembayaran" && !canAccessPayment,
      }));

  const activeIdx = isUnlocked
    ? NAV_ITEMS.findIndex(
        (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
      )
    : pathname.startsWith("/peserta/aktivasi")
    ? isPaymentTab && canAccessPayment
      ? 1
      : 0
    : 0;
  const indicatorIdx = hoveredIdx !== null ? hoveredIdx : activeIdx;

  const handleLogout = () => {
    onCloseMobile?.();
    logoutPortal();
    router.replace("/peserta/login");
  };

  return (
    <>
      {/* Mobile Collapsible Drawer (menyambung rapat di bawah navbar h-[72px]) */}
      <div
        className={cn(
          "lg:hidden fixed inset-x-0 top-[71px] z-30 bg-gradient-to-b from-peserta to-peserta-dark text-white shadow-xl transition-all duration-200 ease-out",
          mobileOpen
            ? "opacity-100 translate-y-0 pointer-events-auto"
            : "opacity-0 -translate-y-2 pointer-events-none"
        )}
      >
        <nav
          aria-label="Menu Peserta Mobile"
          className="px-4 py-3.5 flex flex-col gap-1.5"
        >
          {visibleItems.map((item, idx) => {
            const Icon = item.icon;
            const isLocked = "locked" in item && item.locked;
            const isActive = idx === activeIdx;
            if (isLocked) {
              return (
                <div
                  key={item.href}
                  title="Selesaikan verifikasi dokumen terlebih dahulu"
                  className="flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white/45 cursor-not-allowed"
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                  <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </div>
              );
            }
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  if (!isUnlocked) {
                    setIsPaymentTab(item.href.includes("tab=pembayaran"));
                  }
                  onCloseMobile?.();
                }}
                className={cn(
                  "flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors duration-200",
                  isActive
                    ? "bg-white text-peserta shadow-sm"
                    : "text-white/90 hover:bg-white/10"
                )}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <Link
            href="/home"
            onClick={() => onCloseMobile?.()}
            className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold text-white/90 hover:bg-white/10 transition-colors duration-200 mt-1"
          >
            <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Halaman User</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold text-white/90 hover:bg-white/10 transition-colors duration-200 text-left mt-1"
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </nav>
      </div>

      {/* Desktop Sticky Sidebar */}
      <aside
        aria-label="Navigasi Utama Peserta"
        className={cn(
          "hidden lg:flex shrink-0 bg-gradient-to-b from-peserta to-peserta-dark text-white flex-col justify-between sticky top-0 h-screen py-6 pl-5 pr-0 transition-[width] duration-300 ease-out select-none z-20",
          collapsed ? "w-[84px]" : "w-64"
        )}
      >
        {/* Pattern tipis di background sidebar */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden z-0"
        >
          <PortalPatternBg className="opacity-[0.06] dark:opacity-[0.06]" />
        </div>

        <div className="relative z-10">
          {/* Sidebar Header */}
          <div
            className={cn(
              "mb-8 flex items-center",
              collapsed ? "justify-center" : "pr-4"
            )}
          >
            <Link
              href="/peserta/dashboard"
              className={cn(
                "inline-flex items-center justify-center rounded-full bg-white/95 shadow-sm transition-all duration-300 ease-out",
                collapsed ? "w-11 h-11 p-2" : "px-5 py-2.5"
              )}
              aria-label="SINEA Peserta Dashboard"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={
                  collapsed
                    ? "/sinea-logo-mark.png"
                    : "/sinea-logo-horizontal.png"
                }
                alt="SINEA"
                className={cn(
                  "object-contain shrink-0",
                  collapsed ? "w-7 h-7" : "h-8 w-auto"
                )}
              />
            </Link>
          </div>

          {/* Navigation with liquid sliding indicator */}
          <nav
            aria-label="Menu Peserta"
            onMouseLeave={() => setHoveredIdx(null)}
            className="relative flex flex-col gap-1.5"
          >
            {/* Single Liquid Pill Indicator (meluncur seperti air menetes mengikuti hover & active) */}
            {indicatorIdx >= 0 && (
              <span
                aria-hidden="true"
                style={{ transform: `translateY(${indicatorIdx * 54}px)` }}
                className="pointer-events-none absolute top-0 left-0 right-0 h-12 rounded-l-full bg-[#F2F6FC] dark:bg-background shadow-sm transition-transform duration-500 ease-[cubic-bezier(0.34,1.3,0.64,1)] will-change-transform"
              >
                <svg
                  viewBox="0 0 20 20"
                  className="absolute -top-5 right-0 w-5 h-5 text-[#F2F6FC] dark:text-background"
                  fill="currentColor"
                >
                  <path d="M0 20 L20 20 L20 0 A20 20 0 0 1 0 20 Z" />
                </svg>
                <svg
                  viewBox="0 0 20 20"
                  className="absolute -bottom-5 right-0 w-5 h-5 text-[#F2F6FC] dark:text-background scale-y-[-1]"
                  fill="currentColor"
                >
                  <path d="M0 20 L20 20 L20 0 A20 20 0 0 1 0 20 Z" />
                </svg>
              </span>
            )}

            {visibleItems.map((item, idx) => {
              const Icon = item.icon;
              const isLocked = "locked" in item && item.locked;
              const isActive = idx === activeIdx;
              const isHighlighted = !isLocked && idx === indicatorIdx;

              if (isLocked) {
                return (
                  <div
                    key={item.href}
                    title="Selesaikan verifikasi dokumen terlebih dahulu"
                    className="relative flex items-center justify-between gap-2 h-12 pl-4 pr-5 text-[13px] font-semibold text-white/40 cursor-not-allowed"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-5 h-5 shrink-0" />
                      <span
                        className={cn(
                          "overflow-hidden whitespace-nowrap transition-[max-width,opacity] duration-300 ease-out",
                          collapsed
                            ? "max-w-0 opacity-0"
                            : "max-w-[140px] opacity-100"
                        )}
                      >
                        {item.label}
                      </span>
                    </span>
                    {!collapsed && <Lock className="w-3.5 h-3.5 shrink-0" />}
                  </div>
                );
              }

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onClick={() => {
                    if (!isUnlocked) {
                      setIsPaymentTab(item.href.includes("tab=pembayaran"));
                    }
                  }}
                  aria-current={isActive ? "page" : undefined}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    "group relative flex items-center gap-2.5 h-12 pl-4 pr-5 text-[13px] font-semibold transition-colors duration-300",
                    isHighlighted ? "text-peserta" : "text-white/90 hover:text-peserta"
                  )}
                >
                  <Icon
                    className={cn(
                      "relative z-10 w-5 h-5 shrink-0 transition-colors duration-300",
                      isHighlighted ? "text-peserta" : "text-current"
                    )}
                  />
                  <span
                    className={cn(
                      "relative z-10 overflow-hidden whitespace-nowrap transition-[max-width,opacity] duration-300 ease-out",
                      collapsed
                        ? "max-w-0 opacity-0"
                        : "max-w-[140px] opacity-100"
                    )}
                  >
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Halaman User & Logout */}
        <div className="relative z-10 pt-8 pr-5 space-y-1">
          <Link
            href="/home"
            title={collapsed ? "Halaman User" : undefined}
            className="w-full flex items-center gap-2.5 pl-4 pr-3 py-3 rounded-xl text-[13px] font-semibold text-white/90 hover:text-white hover:bg-white/10 transition-colors duration-200"
          >
            <Compass className="w-5 h-5 shrink-0" />
            <span
              className={cn(
                "overflow-hidden whitespace-nowrap transition-[max-width,opacity] duration-300 ease-out",
                collapsed ? "max-w-0 opacity-0" : "max-w-[140px] opacity-100"
              )}
            >
              Halaman User
            </span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? "Keluar" : undefined}
            className="w-full flex items-center gap-2.5 pl-4 pr-3 py-3 rounded-xl text-[13px] font-semibold text-white/90 hover:text-white hover:bg-white/10 transition-colors duration-200"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            <span
              className={cn(
                "overflow-hidden whitespace-nowrap transition-[max-width,opacity] duration-300 ease-out",
                collapsed ? "max-w-0 opacity-0" : "max-w-[140px] opacity-100"
              )}
            >
              Keluar
            </span>
          </button>
        </div>
      </aside>
    </>
  );
}
