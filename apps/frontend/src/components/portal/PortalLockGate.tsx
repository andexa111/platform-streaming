"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Clock, Lock } from "lucide-react";
import { usePortalAuthStore } from "@/lib/portal-auth-store";
import { PortalAccountStatus } from "@/types/portal";
import { cn } from "@/lib/utils";

interface PortalLockGateProps {
  portal: "peserta" | "kontributor";
  sidebarCollapsed?: boolean;
  children: React.ReactNode;
}

export function PortalLockGate({
  portal,
  sidebarCollapsed = false,
  children,
}: PortalLockGateProps) {
  const pathname = usePathname();
  const { user, previewStatus, setPreviewStatus } = usePortalAuthStore();

  const isAktivasiPage =
    pathname === `/${portal}/aktivasi` ||
    pathname.startsWith(`/${portal}/aktivasi/`);

  if (isAktivasiPage) {
    return <>{children}</>;
  }

  const accountStatus: PortalAccountStatus = user?.status ?? previewStatus;
  const isLocked = accountStatus !== "unlocked";
  const isWaitingPayment = accountStatus === "waiting_payment";
  const isPeserta = portal === "peserta";
  const accentBtnClass = isPeserta
    ? "bg-peserta hover:bg-peserta-dark"
    : "bg-brand hover:bg-brand-dark";
  const activeTabClass = isPeserta
    ? "bg-peserta text-white"
    : "bg-brand text-white";

  return (
    <div className="flex flex-col gap-5">
      {/* Status switcher untuk tim frontend/backend mengetes 3 kondisi di semua halaman */}
      {!user && (
        <div className="relative z-40 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-card border border-border/70 text-xs">
          <span className="text-muted-foreground font-medium">
            Simulasi status akun ({isPeserta ? "Peserta" : "Kontributor"}):
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "waiting_payment", label: "Locked" },
                { id: "locked", label: "Menunggu Verifikasi" },
                { id: "unlocked", label: "Unlocked" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPreviewStatus(opt.id)}
                className={cn(
                  "px-2.5 py-1 rounded-lg font-semibold transition-colors",
                  previewStatus === opt.id
                    ? activeTabClass
                    : "bg-muted text-muted-foreground hover:text-foreground"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="relative">
        {isLocked && (
          <div
            role="region"
            aria-label="Halaman Terkunci"
            className={cn(
              "fixed inset-0 z-30 pointer-events-none flex items-center justify-center p-4 pt-20",
              sidebarCollapsed ? "lg:pl-20" : "lg:pl-64"
            )}
          >
            <div className="pointer-events-auto w-full max-w-md bg-card/95 backdrop-blur-md border border-border rounded-3xl p-6 sm:p-8 shadow-[0_20px_50px_-12px_rgba(11,28,48,0.28)] flex flex-col items-center text-center gap-4">
              <div
                className={cn(
                  "w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm",
                  isWaitingPayment
                    ? "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    : "bg-[#E6F0FA] text-brand dark:bg-brand/25 dark:text-[#9AC0FF]"
                )}
              >
                {isWaitingPayment ? (
                  <Lock className="w-7 h-7" aria-hidden="true" />
                ) : (
                  <Clock className="w-7 h-7" aria-hidden="true" />
                )}
              </div>

              <span
                className={cn(
                  "inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold",
                  isWaitingPayment
                    ? "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    : "bg-[#E6F0FA] text-brand dark:bg-brand/25 dark:text-[#9AC0FF]"
                )}
              >
                {isWaitingPayment ? "Locked" : "Menunggu Verifikasi"}
              </span>

              <div>
                <h2 className="text-lg sm:text-xl font-bold text-foreground">
                  {isWaitingPayment
                    ? "Halaman Masih Terkunci"
                    : isPeserta
                    ? "Menunggu Verifikasi Panitia"
                    : "Menunggu Verifikasi Admin"}
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1.5 leading-relaxed">
                  {isWaitingPayment
                    ? isPeserta
                      ? "Silakan daftar dan selesaikan verifikasi data serta pembayaran untuk membuka seluruh akses portal peserta."
                      : "Silakan daftar dan selesaikan pembayaran paket aktivasi untuk membuka seluruh akses portal kontributor."
                    : "Dokumen dan bukti pembayaran Anda sedang diperiksa. Seluruh halaman akan terbuka otomatis setelah disetujui."}
                </p>
              </div>

              <Link
                href={`/${portal}/aktivasi`}
                className={cn(
                  "mt-1 inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-white text-sm font-semibold shadow-sm transition-colors",
                  accentBtnClass
                )}
              >
                <span>{isWaitingPayment ? "Daftar" : "Cek Dokumen"}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}

        <div
          aria-hidden={isLocked}
          className={cn(
            "transition-all duration-200",
            isLocked && "blur-[5px] opacity-75 pointer-events-none select-none"
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
