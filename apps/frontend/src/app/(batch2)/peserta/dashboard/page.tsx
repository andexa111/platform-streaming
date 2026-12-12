"use client";

import React, { useState } from "react";
import Link from "next/link";
import { LockOpen, Lock, Clock, Ticket, Film, ClipboardCheck, ArrowRight, HelpCircle, CalendarCheck, PlusCircle } from "lucide-react";
import { usePortalAuthStore } from "@/lib/portal-auth-store";
import type { PortalAccountStatus } from "@/types/portal";
import { cn } from "@/lib/utils";

type SubmissionRowStatus = "Accepted" | "Diverifikasi" | "Ditolak";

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
    title: "Senja di Pelabuhan Sunda",
    date: "14 Okt 2026",
    status: "Accepted",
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
    title: "Senandung Kota Tua",
    date: "02 Okt 2026",
    status: "Diverifikasi",
    actionLabel: "Lihat Detail",
  },
  {
    id: "4",
    title: "Kabut Pagi di Lereng Merapi",
    date: "25 Sep 2026",
    status: "Ditolak",
    actionLabel: "Perbaiki",
  },
];

const STATUS_BADGE_MAP: Record<SubmissionRowStatus, { dot: string; pill: string }> = {
  Accepted: {
    dot: "bg-[#00A572]",
    pill: "bg-[#BEFFDB] text-[#005236] dark:bg-[#005236]/40 dark:text-[#BEFFDB]",
  },
  Diverifikasi: {
    dot: "bg-peserta",
    pill: "bg-[#ECF1FF] text-peserta dark:bg-peserta/25 dark:text-[#9AC0FF]",
  },
  Ditolak: {
    dot: "bg-[#E02F51]",
    pill: "bg-[#FFECEC] text-[#92002A] dark:bg-[#92002A]/40 dark:text-[#FFB2B7]",
  },
};

export default function PesertaDashboardPage() {
  const { user } = usePortalAuthStore();
  const [previewStatus, setPreviewStatus] = useState<PortalAccountStatus>("unlocked");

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
      label: "Menunggu Verifikasi",
      sub: "Sedang diperiksa panitia",
      Icon: Clock,
    },
    waiting_payment: {
      gradient: "from-[#904D00] to-[#6E3900]",
      shadow: "shadow-[0_14px_28px_-8px_rgba(144,77,0,0.35)]",
      label: "Locked",
      sub: "Belum melakukan aktivasi",
      Icon: Lock,
    },
  }[accountStatus];

  const StatusIcon = statusCardMeta.Icon;

  return (
    <div className="flex flex-col gap-6">
      {/* Preview switcher sementara (hanya muncul jika belum ada user login dari backend) */}
      {!user && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 rounded-xl bg-card/70 border border-border/60 text-xs">
          <span className="text-muted-foreground font-medium">Preview Status Akun:</span>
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
                className={cn("px-2.5 py-1 rounded-lg font-semibold transition-colors", previewStatus === opt.id ? "bg-peserta text-white" : "bg-muted text-muted-foreground hover:text-foreground")}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Area Dashboard (tetap dirender penuh; saat Locked / Menunggu Verifikasi diberi blur + overlay gembok) */}
      <div className="relative">
        {accountStatus !== "unlocked" && (
          <div role="region" aria-label="Dashboard Terkunci" className="fixed inset-0 z-30 pointer-events-none flex items-center justify-center p-4 pt-20 lg:pl-64">
            <div className="pointer-events-auto w-full max-w-md bg-card/95 backdrop-blur-md border border-border rounded-3xl p-6 sm:p-8 shadow-[0_20px_50px_-12px_rgba(11,28,48,0.28)] flex flex-col items-center text-center gap-4">
              <div
                className={cn(
                  "w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm",
                  accountStatus === "waiting_payment" ? "bg-[#FFF4E5] text-[#B45309] dark:bg-[#4A2800]/60 dark:text-[#FFD8A8]" : "bg-[#F3EEFF] text-[#5B21B6] dark:bg-[#2E1065]/60 dark:text-[#DDD6FE]",
                )}
              >
                {accountStatus === "waiting_payment" ? <Lock className="w-7 h-7" aria-hidden="true" /> : <Clock className="w-7 h-7" aria-hidden="true" />}
              </div>

              <span
                className={cn(
                  "inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold",
                  accountStatus === "waiting_payment" ? "bg-[#FFF4E5] text-[#7C3F00] dark:bg-[#4A2800]/60 dark:text-[#FFD8A8]" : "bg-[#F3EEFF] text-[#4C1D95] dark:bg-[#2E1065]/60 dark:text-[#DDD6FE]",
                )}
              >
                {accountStatus === "waiting_payment" ? "Locked" : "Menunggu Verifikasi"}
              </span>

              <div>
                <h2 className="text-lg sm:text-xl font-bold text-foreground">{accountStatus === "waiting_payment" ? "Dashboard Masih Terkunci" : "Menunggu Verifikasi Panitia"}</h2>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1.5 leading-relaxed">
                  {accountStatus === "waiting_payment"
                    ? "Silakan daftar dan selesaikan verifikasi data serta pembayaran untuk membuka akses dashboard peserta."
                    : "Dokumen dan bukti pembayaran Anda sedang diperiksa panitia. Dashboard akan terbuka otomatis setelah disetujui."}
                </p>
              </div>

              <Link href="/peserta/aktivasi" className="mt-1 inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-peserta hover:bg-peserta-dark text-white text-sm font-semibold shadow-sm transition-colors">
                <span>{accountStatus === "waiting_payment" ? "Daftar" : "Cek Dokumen"}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}

        <div aria-hidden={accountStatus !== "unlocked"} className={cn("flex flex-col gap-6 transition-all duration-200", accountStatus !== "unlocked" && "blur-[5px] opacity-75 pointer-events-none select-none")}>
          {/* Section Heading */}
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-xl font-semibold text-foreground tracking-tight">Ringkasan Peserta</h1>
            <span className="text-xs font-medium text-muted-foreground bg-card border border-border/50 px-4 py-1.5 rounded-full shadow-sm">Periode 2026-2027</span>
          </div>

          {/* Row of 4 Gradient Stat Cards */}
          <section aria-label="Statistik Peserta" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6 relative z-0">
            {/* Card 1: Status Akun */}
            <article className={cn("relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br text-white flex flex-col justify-between min-h-[140px]", statusCardMeta.gradient, statusCardMeta.shadow)}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium uppercase tracking-wider text-white/90">Status Akun</span>
                <StatusIcon className="w-5 h-5 text-white/85" aria-hidden="true" />
              </div>
              <div className="mt-2">
                <p className="text-2xl font-semibold text-white">{statusCardMeta.label}</p>
                <p className="text-[11px] font-semibold text-white/90 mt-1">{statusCardMeta.sub}</p>
              </div>
              <svg className="absolute -bottom-2 -right-2 w-28 h-16 opacity-20 pointer-events-none" viewBox="0 0 120 60" fill="none" aria-hidden="true">
                <path d="M5 48 C 25 20, 45 50, 65 25 C 85 5, 100 35, 118 12" stroke="white" strokeWidth="4" strokeLinecap="round" />
              </svg>
            </article>

            {/* Card 2: Kuota Film Festival (1 Film per Akun) */}
            <article className="relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br from-peserta to-peserta-dark text-white shadow-[0_14px_28px_-8px_rgba(2,77,148,0.38)] flex flex-col justify-between min-h-[140px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium uppercase tracking-wider text-white/90">Kuota Film Festival</span>
                <Ticket className="w-5 h-5 text-white/85" aria-hidden="true" />
              </div>
              <div className="mt-2 relative z-10">
                <p className="text-4xl font-bold text-white tabular-nums leading-none">{user ? `${user.usedQuota}/${user.submissionQuota || 1}` : "1/1"}</p>
                <p className="text-[11px] font-semibold text-white/90 mt-1">Maksimal 1 film per akun peserta</p>
              </div>
              <svg className="absolute -bottom-2 -right-2 w-28 h-16 opacity-15 pointer-events-none" viewBox="0 0 120 60" fill="none" aria-hidden="true">
                <path d="M5 42 C 30 48, 50 15, 75 30 C 95 42, 105 15, 118 18" stroke="white" strokeWidth="4" strokeLinecap="round" />
              </svg>
            </article>

            {/* Card 3: Total Film di My Film */}
            <article className="relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br from-[#46009E] to-[#5A00C6] text-white shadow-[0_14px_28px_-8px_rgba(70,0,158,0.34)] flex flex-col justify-between min-h-[140px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium uppercase tracking-wider text-white/90">Total Film di My Film</span>
                <Film className="w-5 h-5 text-white/85" aria-hidden="true" />
              </div>
              <div className="mt-2">
                <p className="text-4xl font-bold text-white tabular-nums leading-none">3</p>
                <p className="text-[11px] font-semibold text-white/90 mt-1">Siap diajukan ke festival</p>
              </div>
              <svg className="absolute -bottom-2 -right-2 w-28 h-16 opacity-20 pointer-events-none" viewBox="0 0 120 60" fill="none" aria-hidden="true">
                <path d="M5 35 C 25 10, 45 45, 70 28 C 90 15, 105 32, 118 10" stroke="white" strokeWidth="4" strokeLinecap="round" />
              </svg>
            </article>

            {/* Card 4: Film Lolos Seleksi */}
            <article className="relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br from-[#B45309] to-[#92400E] text-white shadow-[0_14px_28px_-8px_rgba(180,83,9,0.34)] flex flex-col justify-between min-h-[140px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium uppercase tracking-wider text-white/90">Lolos Seleksi</span>
                <ClipboardCheck className="w-5 h-5 text-white/85" aria-hidden="true" />
              </div>
              <div className="mt-2">
                <p className="text-4xl font-bold text-white tabular-nums leading-none">1</p>
                <p className="text-[11px] font-semibold text-white/90 mt-1">Diterima dalam seleksi festival</p>
              </div>
              <svg className="absolute -bottom-2 -right-2 w-28 h-16 opacity-20 pointer-events-none" viewBox="0 0 120 60" fill="none" aria-hidden="true">
                <path d="M5 48 C 30 35, 50 18, 72 28 C 92 38, 104 12, 118 16" stroke="white" strokeWidth="4" strokeLinecap="round" />
              </svg>
            </article>
          </section>

          {/* Bottom Content Grid */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left (8 cols): Submission Terbaru Table */}
            <div className="lg:col-span-8 bg-card border border-border/50 rounded-3xl p-6 shadow-[0_12px_32px_-8px_rgba(11,28,48,0.08)]">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-lg font-semibold text-foreground">Submission Terbaru</h2>
                  <p className="text-xs sm:text-sm text-muted-foreground">Pantau perkembangan verifikasi dan kurasi film festival Anda.</p>
                </div>
                <Link href="/peserta/history" className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-[#EFF4FF] dark:bg-peserta/15 text-peserta dark:text-[#9AC0FF] hover:bg-[#E5EEFF] transition-colors text-xs font-semibold">
                  <span>Lihat Semua</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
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
                        <tr key={row.id} className="hover:bg-muted/30 transition-colors">
                          <td className="py-3.5 pr-4">
                            <div className="flex items-center gap-2.5">
                              <span className={cn("w-2 h-2 rounded-full shrink-0", badge.dot)} aria-hidden="true" />
                              <span className="text-sm font-semibold text-foreground">{row.title}</span>
                            </div>
                          </td>
                          <td className="py-3.5 pr-4 text-xs sm:text-sm text-muted-foreground tabular-nums">{row.date}</td>
                          <td className="py-3.5 pr-4">
                            <span className={cn("inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold", badge.pill)}>{row.status}</span>
                          </td>
                          <td className="py-3.5 text-right">
                            <Link href="/peserta/history" className="text-xs font-semibold text-peserta dark:text-[#9AC0FF] hover:underline">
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
                    <h2 className="text-lg font-semibold text-foreground">Status Submission</h2>
                    <HelpCircle className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
                  </div>
                  <span className="text-[11px] font-semibold text-muted-foreground bg-muted px-3 py-1 rounded-full">Total 4</span>
                </header>

                {/* Donut Chart SVG */}
                <div className="flex flex-col items-center justify-center my-4">
                  <div className="relative w-40 h-40 flex items-center justify-center">
                    <svg className="w-40 h-40 -rotate-90" viewBox="0 0 120 120" role="img" aria-label="Komposisi Status Submission: 1 Accepted, 2 Diverifikasi, 1 Ditolak">
                      <circle cx="60" cy="60" r="44" fill="none" stroke="currentColor" className="text-muted/60" strokeWidth="14" />
                      {/* Accepted: 25% (1/4) */}
                      <circle cx="60" cy="60" r="44" fill="none" stroke="#00A572" strokeWidth="16" strokeDasharray="69.11 276.46" strokeDashoffset="0" strokeLinecap="round" />
                      {/* Diverifikasi: 50% (2/4) */}
                      <circle cx="60" cy="60" r="44" fill="none" stroke="#024D94" strokeWidth="14" strokeDasharray="138.23 276.46" strokeDashoffset="-72" strokeLinecap="round" />
                      {/* Ditolak: 25% (1/4) */}
                      <circle cx="60" cy="60" r="44" fill="none" stroke="#E02F51" strokeWidth="14" strokeDasharray="60 276.46" strokeDashoffset="-214" strokeLinecap="round" />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-2xl font-semibold text-peserta dark:text-[#9AC0FF] tabular-nums">67%</span>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Kurasi</span>
                    </div>
                  </div>
                </div>

                {/* 3-Column Breakdown */}
                <div className="grid grid-cols-3 gap-2 pt-4 border-t border-border text-center">
                  <div>
                    <p className="text-lg font-semibold text-foreground tabular-nums">2</p>
                    <p className="text-[11px] font-semibold text-peserta dark:text-[#9AC0FF] uppercase">Diverifikasi</p>
                  </div>
                  <div className="border-x border-border">
                    <p className="text-lg font-semibold text-foreground tabular-nums">1</p>
                    <p className="text-[11px] font-semibold text-[#006C49] dark:text-[#4EDEA3] uppercase">Accepted</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-foreground tabular-nums">1</p>
                    <p className="text-[11px] font-semibold text-[#BC0B3B] dark:text-[#FFB2B7] uppercase">Ditolak</p>
                  </div>
                </div>
              </article>

              {/* Underlying Secondary Card */}
              <article className="bg-card border border-border/50 rounded-3xl p-6 pt-8 -mt-6 shadow-[0_12px_32px_-8px_rgba(11,28,48,0.06)]">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold text-foreground">Kuota &amp; Seleksi Festival</h3>
                  <CalendarCheck className="w-4 h-4 text-peserta" aria-hidden="true" />
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground mb-4">Setiap akun peserta memiliki kuota 1 film untuk diajukan ke seleksi festival.</p>
                <Link href="/peserta/submit" className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-peserta text-white hover:bg-peserta-dark transition-colors text-xs sm:text-sm font-semibold">
                  <PlusCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Ajukan Film Baru</span>
                </Link>
              </article>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
