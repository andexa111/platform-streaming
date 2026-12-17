"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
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
import { TambahKuotaModal } from "@/components/portal/TambahKuotaModal";
import { TablePagination } from "@/components/portal/TablePagination";
import { PortalOfficialDocsCard } from "@/components/portal/PortalOfficialDocsCard";
import { cn } from "@/lib/utils";

type SubmissionRowStatus = "Diterima" | "Submitted" | "Revisi";

interface SubmissionRow {
  id: string;
  title: string;
  date: string;
  status: SubmissionRowStatus;
  actionLabel: string;
}

const MOCK_SUBMISSIONS: SubmissionRow[] = [
  {
    id: "sub-1",
    title: "Layar di Ujung Senja",
    date: "14 Okt 2026",
    status: "Diterima",
    actionLabel: "Lihat Detail",
  },
  {
    id: "sub-2",
    title: "Langkah Kecil di Pelabuhan",
    date: "09 Okt 2026",
    status: "Submitted",
    actionLabel: "Lihat Detail",
  },
  {
    id: "sub-3",
    title: "Senandung Kota Tua",
    date: "02 Okt 2026",
    status: "Diterima",
    actionLabel: "Lihat Detail",
  },
  {
    id: "sub-4",
    title: "Kabut Pagi di Lereng Merapi",
    date: "25 Sep 2026",
    status: "Revisi",
    actionLabel: "Perbaiki",
  },
];

const STATUS_BADGE_MAP: Record<
  SubmissionRowStatus,
  { dot: string; pill: string }
> = {
  Diterima: {
    dot: "bg-[#00A572]",
    pill: "bg-[#BEFFDB] text-[#005236] dark:bg-[#005236]/40 dark:text-[#BEFFDB]",
  },
  Submitted: {
    dot: "bg-brand",
    pill: "bg-[#ECF1FF] text-brand dark:bg-brand/25 dark:text-[#9AC0FF]",
  },
  Revisi: {
    dot: "bg-amber-500",
    pill: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
  },
};

export default function KontributorDashboardPage() {
  const { user, previewStatus, updatePortalUser } = usePortalAuthStore();
  const [showTambahKuota, setShowTambahKuota] = useState(false);
  const [extraQuota, setExtraQuota] = useState(0);
  const [submissions, setSubmissions] = useState<SubmissionRow[]>(MOCK_SUBMISSIONS);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 5;

  useEffect(() => {
    Promise.all([
      api.get("/creator/profile").catch(() => null),
      api.get("/creator/submissions/history").catch(() => null),
    ]).then(([profRes, histRes]) => {
      if (profRes?.data) {
        updatePortalUser({
          status: "unlocked",
          submissionQuota: profRes.data.totalQuota ?? 2,
          usedQuota: profRes.data.usedQuota ?? 0,
        });
      }
      if (histRes?.data && Array.isArray(histRes.data)) {
        const mapped: SubmissionRow[] = histRes.data.map((s: any) => ({
          id: String(s.id),
          title: s.title,
          date: new Date(s.submittedAt).toLocaleDateString("id-ID", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          }),
          status:
            s.status === "ACCEPTED" || s.status === "PUBLISHED"
              ? "Diterima"
              : s.status === "REVISION_REQUIRED"
              ? "Revisi"
              : "Submitted",
          actionLabel: s.status === "REVISION_REQUIRED" ? "Perbaiki" : "Lihat Detail",
        }));
        setSubmissions(mapped);
      }
    });
  }, []);

  const paginatedSubmissions = submissions.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  const accountStatus: PortalAccountStatus = user?.status ?? previewStatus;
  const totalQuota = (user?.submissionQuota ?? 2) + extraQuota;
  const usedQuota = user?.usedQuota ?? 1;

  const statusCardMeta = {
    unlocked: {
      gradient: "from-[#006C49] to-[#005236]",
      shadow: "shadow-[0_14px_28px_-8px_rgba(0,108,73,0.38)]",
      label: "Unlocked",
      sub: "Akun aktif terverifikasi",
      Icon: LockOpen,
    },
    locked: {
      gradient: "from-brand to-brand-dark",
      shadow: "shadow-[0_14px_28px_-8px_rgba(2,77,148,0.38)]",
      label: "Menunggu Verifikasi",
      sub: "Menunggu verifikasi admin",
      Icon: Clock,
    },
    waiting_payment: {
      gradient: "from-slate-600 to-slate-700",
      shadow: "shadow-[0_14px_28px_-8px_rgba(71,85,105,0.35)]",
      label: "Locked",
      sub: "Belum melakukan aktivasi",
      Icon: Lock,
    },
  }[accountStatus];

  const StatusIcon = statusCardMeta.Icon;

  return (
    <div className="flex flex-col gap-6">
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

        {/* Card 2: Kuota Film */}
        <article className="relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br from-brand to-brand-dark text-white shadow-[0_14px_28px_-8px_rgba(2,77,148,0.38)] flex flex-col justify-between min-h-[140px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wider text-white/90">
              Kuota Film
            </span>
            <Ticket className="w-5 h-5 text-white/85" />
          </div>
          <div className="flex flex-wrap items-end justify-between gap-2 mt-2 relative z-10">
            <div>
              <p className="text-4xl font-bold text-white tabular-nums leading-none">
                {`${usedQuota}/${totalQuota}`}
              </p>
              <p className="text-[11px] font-semibold text-white/90 mt-1">
                {`${Math.max(0, totalQuota - usedQuota)} kuota tersisa`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowTambahKuota(true)}
              className="px-3 py-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white text-[11px] font-semibold border border-white/25 transition-colors"
            >
              + Tambah Kuota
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
                {paginatedSubmissions.map((row) => {
                  const badge = STATUS_BADGE_MAP[row.status];
                  return (
                    <tr
                      key={row.id}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      <td className="py-3.5 pr-4">
                        <span className="text-sm font-semibold text-foreground">
                          {row.title}
                        </span>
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

          <div className="mt-4 -mx-6 -mb-6 rounded-b-3xl overflow-hidden">
            <TablePagination
              currentPage={page}
              totalItems={submissions.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
              accent="brand"
              itemLabel="submission"
            />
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

      <PortalOfficialDocsCard portal="kontributor" />

      <TambahKuotaModal
        isOpen={showTambahKuota}
        onClose={() => setShowTambahKuota(false)}
        portal="kontributor"
        currentQuota={totalQuota}
        onSuccessAddQuota={(added) => setExtraQuota((prev) => prev + added)}
      />
    </div>
  );
}
