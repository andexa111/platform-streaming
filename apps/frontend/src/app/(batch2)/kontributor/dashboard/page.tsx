"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  LockOpen,
  Lock,
  Clock,
  Ticket,
  Film,
  Tv,
  ArrowRight,
  HelpCircle,
  CalendarCheck,
  PlusCircle,
} from "lucide-react";
import { usePortalAuthStore } from "@/lib/portal-auth-store";
import { PortalAccountStatus } from "@/types/portal";
import { AccountStatusBanner } from "@/components/kontributor/AccountStatusBanner";
import { TambahSlotModal } from "@/components/kontributor/TambahSlotModal";
import { cn } from "@/lib/utils";

type SubmissionRowStatus = "Tayang" | "Diverifikasi" | "Ditolak";

interface SubmissionRow {
  id: string;
  title: string;
  date: string;
  status: SubmissionRowStatus;
  actionLabel: string;
}

const MOCK_SUBMISSIONS: SubmissionRow[] = [
  {
    id: "1",
    title: "Layar di Ujung Senja",
    date: "14 Okt 2026",
    status: "Tayang",
    actionLabel: "Lihat Detail",
  },
  {
    id: "2",
    title: "Langkah Kecil di Pelabuhan",
    date: "09 Okt 2026",
    status: "Diverifikasi",
    actionLabel: "Lihat Detail",
  },
  {
    id: "3",
    title: "Suara dari Balik Panggung",
    date: "02 Okt 2026",
    status: "Tayang",
    actionLabel: "Lihat Detail",
  },
  {
    id: "4",
    title: "Kabut Pagi di Lereng Merapi",
    date: "25 Sep 2026",
    status: "Ditolak",
    actionLabel: "Perbaiki",
  },
  {
    id: "5",
    title: "Jejak Cahaya Nusantara",
    date: "18 Sep 2026",
    status: "Diverifikasi",
    actionLabel: "Lihat Detail",
  },
];

const STATUS_BADGE_MAP: Record<
  SubmissionRowStatus,
  { dot: string; pill: string }
> = {
  Tayang: {
    dot: "bg-[#00A572]",
    pill: "bg-[#BEFFDB] text-[#005236] dark:bg-[#005236]/40 dark:text-[#BEFFDB]",
  },
  Diverifikasi: {
    dot: "bg-brand",
    pill: "bg-[#ECF1FF] text-brand dark:bg-brand/25 dark:text-[#9AC0FF]",
  },
  Ditolak: {
    dot: "bg-[#E02F51]",
    pill: "bg-[#FFECEC] text-[#92002A] dark:bg-[#92002A]/40 dark:text-[#FFB2B7]",
  },
};

export default function KontributorDashboardPage() {
  const { user } = usePortalAuthStore();
  const [previewStatus, setPreviewStatus] =
    useState<PortalAccountStatus>("unlocked");
  const [showTambahSlot, setShowTambahSlot] = useState(false);

  const accountStatus: PortalAccountStatus = user?.status ?? previewStatus;

  const statusCardMeta = {
    unlocked: {
      gradient: "from-[#006C49] to-[#005236]",
      shadow: "shadow-[0_14px_28px_-8px_rgba(0,108,73,0.38)]",
      label: "Unlocked",
      sub: "Akun aktif terverifikasi",
      Icon: LockOpen,
    },
    locked: {
      gradient: "from-[#46009E] to-[#5A00C6]",
      shadow: "shadow-[0_14px_28px_-8px_rgba(70,0,158,0.34)]",
      label: "Locked",
      sub: "Menunggu verifikasi admin",
      Icon: Lock,
    },
    waiting_payment: {
      gradient: "from-[#904D00] to-[#6E3900]",
      shadow: "shadow-[0_14px_28px_-8px_rgba(144,77,0,0.35)]",
      label: "Menunggu",
      sub: "Selesaikan pembayaran",
      Icon: Clock,
    },
  }[accountStatus];

  const StatusIcon = statusCardMeta.Icon;

  return (
    <div className="flex flex-col gap-6">
      {/* Preview switcher sementara (hanya muncul jika belum ada user login dari backend) */}
      {!user && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 rounded-xl bg-card/70 border border-border/60 text-xs">
          <span className="text-muted-foreground font-medium">
            Preview Status Akun:
          </span>
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: "waiting_payment", label: "Menunggu Pembayaran" },
                { id: "locked", label: "Locked" },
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
                    ? "bg-brand text-white"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Banner Status Akun */}
      <AccountStatusBanner status={accountStatus} />

      {/* Section Heading */}
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-foreground tracking-tight">
          Ringkasan Kontributor
        </h1>
        <span className="text-xs font-medium text-muted-foreground bg-card border border-border/50 px-4 py-1.5 rounded-full shadow-sm">
          Periode 2026–2027
        </span>
      </div>

      {/* Row of 4 Gradient Stat Cards */}
      <section
        aria-label="Statistik Kontributor"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6 relative z-0"
      >
        {/* Card 1: Status Akun */}
        <article
          className={cn(
            "relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br text-white flex flex-col justify-between min-h-[140px]",
            statusCardMeta.gradient,
            statusCardMeta.shadow
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wider text-white/90">
              Status Akun
            </span>
            <StatusIcon className="w-5 h-5 text-white/85" />
          </div>
          <div className="mt-2">
            <p className="text-2xl font-semibold text-white">
              {statusCardMeta.label}
            </p>
            <p className="text-[11px] font-semibold text-white/90 mt-1">
              {statusCardMeta.sub}
            </p>
          </div>
          <svg
            className="absolute -bottom-2 -right-2 w-28 h-16 opacity-20 pointer-events-none"
            viewBox="0 0 120 60"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M5 48 C 25 20, 45 50, 65 25 C 85 5, 100 35, 118 12"
              stroke="white"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </svg>
        </article>

        {/* Card 2: Slot Terpakai */}
        <article className="relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br from-brand to-brand-dark text-white shadow-[0_14px_28px_-8px_rgba(2,77,148,0.38)] flex flex-col justify-between min-h-[140px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wider text-white/90">
              Slot Terpakai
            </span>
            <Ticket className="w-5 h-5 text-white/85" />
          </div>
          <div className="flex flex-wrap items-end justify-between gap-2 mt-2 relative z-10">
            <div>
              <p className="text-4xl font-bold text-white tabular-nums leading-none">
                {user ? `${user.usedQuota}/${user.submissionQuota}` : "1/2"}
              </p>
              <p className="text-[11px] font-semibold text-white/90 mt-1">
                {user
                  ? `${Math.max(0, user.submissionQuota - user.usedQuota)} slot tersisa`
                  : "1 slot tersisa"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowTambahSlot(true)}
              className="px-3 py-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white text-[11px] font-semibold border border-white/25 transition-colors"
            >
              + Tambah Slot
            </button>
          </div>
          <svg
            className="absolute -bottom-2 -right-2 w-28 h-16 opacity-15 pointer-events-none"
            viewBox="0 0 120 60"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M5 42 C 30 48, 50 15, 75 30 C 95 42, 105 15, 118 18"
              stroke="white"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </svg>
        </article>

        {/* Card 3: Total Film di My Film */}
        <article className="relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br from-[#46009E] to-[#5A00C6] text-white shadow-[0_14px_28px_-8px_rgba(70,0,158,0.34)] flex flex-col justify-between min-h-[140px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wider text-white/90">
              Total Film di My Film
            </span>
            <Film className="w-5 h-5 text-white/85" />
          </div>
          <div className="mt-2">
            <p className="text-4xl font-bold text-white tabular-nums leading-none">
              6
            </p>
            <p className="text-[11px] font-semibold text-white/90 mt-1">
              +2 karya baru bulan ini
            </p>
          </div>
          <svg
            className="absolute -bottom-2 -right-2 w-28 h-16 opacity-20 pointer-events-none"
            viewBox="0 0 120 60"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M5 35 C 25 10, 45 45, 70 28 C 90 15, 105 32, 118 10"
              stroke="white"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </svg>
        </article>

        {/* Card 4: Film Tayang di Sinea */}
        <article className="relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br from-[#BC0B3B] to-[#92002A] text-white shadow-[0_14px_28px_-8px_rgba(188,11,59,0.34)] flex flex-col justify-between min-h-[140px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wider text-white/90">
              Film Tayang di Sinea
            </span>
            <Tv className="w-5 h-5 text-white/85" />
          </div>
          <div className="mt-2">
            <p className="text-4xl font-bold text-white tabular-nums leading-none">
              3
            </p>
            <p className="text-[11px] font-semibold text-white/90 mt-1">
              Tayang di katalog Sinea
            </p>
          </div>
          <svg
            className="absolute -bottom-2 -right-2 w-28 h-16 opacity-20 pointer-events-none"
            viewBox="0 0 120 60"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M5 48 C 30 35, 50 18, 72 28 C 92 38, 104 12, 118 16"
              stroke="white"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </svg>
        </article>
      </section>

      {/* Bottom Content Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left (8 cols): Submission Terbaru Table */}
        <div className="lg:col-span-8 bg-card border border-border/50 rounded-3xl p-6 shadow-[0_12px_32px_-8px_rgba(11,28,48,0.08)]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                Submission Terbaru
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Pantau perkembangan kurasi dan status penayangan film Anda.
              </p>
            </div>
            <Link
              href="/kontributor/history"
              className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-[#EFF4FF] dark:bg-brand/15 text-brand dark:text-[#9AC0FF] hover:bg-[#E5EEFF] transition-colors text-xs font-semibold"
            >
              <span>Lihat Semua</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <th scope="col" className="pb-3 pr-4">
                    Film
                  </th>
                  <th scope="col" className="pb-3 pr-4">
                    Tanggal
                  </th>
                  <th scope="col" className="pb-3 pr-4">
                    Status
                  </th>
                  <th scope="col" className="pb-3 text-right">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {MOCK_SUBMISSIONS.map((row) => {
                  const badge = STATUS_BADGE_MAP[row.status];
                  return (
                    <tr
                      key={row.id}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={cn(
                              "w-2 h-2 rounded-full shrink-0",
                              badge.dot
                            )}
                          />
                          <span className="text-sm font-semibold text-foreground">
                            {row.title}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 text-xs sm:text-sm text-muted-foreground tabular-nums">
                        {row.date}
                      </td>
                      <td className="py-3.5 pr-4">
                        <span
                          className={cn(
                            "inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold",
                            badge.pill
                          )}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td className="py-3.5 text-right">
                        <Link
                          href="/kontributor/history"
                          className="text-xs font-semibold text-brand dark:text-[#9AC0FF] hover:underline"
                        >
                          {row.actionLabel}
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right (4 cols): Overlapping Status Submission Donut Card + Underlying Kuota Card */}
        <div className="lg:col-span-4 flex flex-col gap-4 relative">
          <article className="relative z-10 lg:-mt-8 bg-card border border-border/50 rounded-3xl p-6 shadow-[0_20px_44px_-10px_rgba(11,28,48,0.14)]">
            <header className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-1.5">
                <h2 className="text-lg font-semibold text-foreground">
                  Status Submission
                </h2>
                <HelpCircle className="w-4 h-4 text-muted-foreground" />
              </div>
              <span className="text-[11px] font-semibold text-muted-foreground bg-muted px-3 py-1 rounded-full">
                Total 6
              </span>
            </header>

            {/* Donut Chart SVG */}
            <div className="flex flex-col items-center justify-center my-4">
              <div className="relative w-40 h-40 flex items-center justify-center">
                <svg
                  className="w-40 h-40 -rotate-90"
                  viewBox="0 0 120 120"
                  role="img"
                  aria-label="Komposisi Status Submission: 3 Tayang, 2 Diverifikasi, 1 Ditolak"
                >
                  <circle
                    cx="60"
                    cy="60"
                    r="44"
                    fill="none"
                    stroke="currentColor"
                    className="text-muted/60"
                    strokeWidth="14"
                  />
                  {/* Tayang: 50% (3/6) */}
                  <circle
                    cx="60"
                    cy="60"
                    r="44"
                    fill="none"
                    stroke="#00A572"
                    strokeWidth="16"
                    strokeDasharray="138.23 276.46"
                    strokeDashoffset="0"
                    strokeLinecap="round"
                  />
                  {/* Diverifikasi: 33.3% (2/6) */}
                  <circle
                    cx="60"
                    cy="60"
                    r="44"
                    fill="none"
                    stroke="#024D94"
                    strokeWidth="14"
                    strokeDasharray="92.15 276.46"
                    strokeDashoffset="-142"
                    strokeLinecap="round"
                  />
                  {/* Ditolak: 16.7% (1/6) */}
                  <circle
                    cx="60"
                    cy="60"
                    r="44"
                    fill="none"
                    stroke="#E02F51"
                    strokeWidth="14"
                    strokeDasharray="40 276.46"
                    strokeDashoffset="-236"
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-2xl font-semibold text-[#006C49] dark:text-[#4EDEA3] tabular-nums">
                    50%
                  </span>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Tayang
                  </span>
                </div>
              </div>
            </div>

            {/* 3-Column Breakdown */}
            <div className="grid grid-cols-3 gap-2 pt-4 border-t border-border text-center">
              <div>
                <p className="text-lg font-semibold text-foreground tabular-nums">
                  2
                </p>
                <p className="text-[11px] font-semibold text-brand dark:text-[#9AC0FF] uppercase">
                  Diverifikasi
                </p>
              </div>
              <div className="border-x border-border">
                <p className="text-lg font-semibold text-foreground tabular-nums">
                  3
                </p>
                <p className="text-[11px] font-semibold text-[#006C49] dark:text-[#4EDEA3] uppercase">
                  Tayang
                </p>
              </div>
              <div>
                <p className="text-lg font-semibold text-foreground tabular-nums">
                  1
                </p>
                <p className="text-[11px] font-semibold text-[#BC0B3B] dark:text-[#FFB2B7] uppercase">
                  Ditolak
                </p>
              </div>
            </div>
          </article>

          {/* Underlying Secondary Card */}
          <article className="bg-card border border-border/50 rounded-3xl p-6 pt-8 -mt-6 shadow-[0_12px_32px_-8px_rgba(11,28,48,0.06)]">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-foreground">
                Kuota &amp; Kurasi FFAB 2027
              </h3>
              <CalendarCheck className="w-4 h-4 text-brand" />
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mb-4">
              Anda memiliki 1 slot tayang tersisa untuk periode kurasi tema
              &ldquo;Melompat dari Gelap&rdquo;.
            </p>
            <Link
              href="/kontributor/submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand text-white hover:bg-brand-dark transition-colors text-xs sm:text-sm font-semibold"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Ajukan Film Baru</span>
            </Link>
          </article>
        </div>
      </section>

      <TambahSlotModal
        isOpen={showTambahSlot}
        onClose={() => setShowTambahSlot(false)}
        currentTotalSlots={user?.submissionQuota ?? 2}
      />
    </div>
  );
}
