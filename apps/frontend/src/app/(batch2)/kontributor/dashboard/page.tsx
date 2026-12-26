'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { LockOpen, Lock, Clock, Ticket, Film, Tv, ArrowRight } from 'lucide-react';
import { usePortalAuthStore } from '@/lib/portal-auth-store';
import { PortalAccountStatus } from '@/types/portal';
import { TambahKuotaModal } from '@/components/portal/TambahKuotaModal';
import { TablePagination } from '@/components/portal/TablePagination';
import { PortalOfficialDocsCard } from '@/components/portal/PortalOfficialDocsCard';
import { cn } from '@/lib/utils';

type SubmissionRowStatus = 'Diterima' | 'Submitted' | 'Revisi';

interface SubmissionRow {
  id: string;
  title: string;
  date: string;
  status: SubmissionRowStatus;
  actionLabel: string;
}

const STATUS_BADGE_MAP: Record<SubmissionRowStatus, { dot: string; pill: string }> = {
  Diterima: {
    dot: 'bg-[#00A572]',
    pill: 'bg-[#BEFFDB] text-[#005236] dark:bg-[#005236]/40 dark:text-[#BEFFDB]',
  },
  Submitted: {
    dot: 'bg-brand',
    pill: 'bg-[#ECF1FF] text-brand dark:bg-brand/25 dark:text-[#9AC0FF]',
  },
  Revisi: {
    dot: 'bg-amber-500',
    pill: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
  },
};

export default function KontributorDashboardPage() {
  const { user, previewStatus, updatePortalUser } = usePortalAuthStore();
  const [showTambahKuota, setShowTambahKuota] = useState(false);
  const [extraQuota, setExtraQuota] = useState(0);
  const [submissions, setSubmissions] = useState<SubmissionRow[]>([]);
  const [myFilmCount, setMyFilmCount] = useState(0);
  const [publishedCount, setPublishedCount] = useState(0);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 5;

  useEffect(() => {
    Promise.all([
      api.get('/creator/profile').catch(() => null),
      api.get('/creator/submissions/history').catch(() => null),
      api.get('/creator/my-films').catch(() => null),
    ]).then(([profRes, histRes, myFilmsRes]) => {
      if (profRes?.data) {
        updatePortalUser({
          status: 'unlocked',
          submissionQuota: profRes.data.totalQuota ?? 2,
          usedQuota: profRes.data.usedQuota ?? 0,
        });
      }
      if (myFilmsRes?.data && Array.isArray(myFilmsRes.data)) {
        setMyFilmCount(myFilmsRes.data.length);
      }
      if (histRes?.data && Array.isArray(histRes.data)) {
        const mapped: SubmissionRow[] = histRes.data.map((s: any) => ({
          id: String(s.id),
          title: s.title,
          date: new Date(s.submittedAt).toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          }),
          status: s.status === 'ACCEPTED' || s.status === 'PUBLISHED' ? 'Diterima' : s.status === 'REVISION_REQUIRED' ? 'Revisi' : 'Submitted',
          actionLabel: s.status === 'REVISION_REQUIRED' ? 'Perbaiki' : 'Lihat Detail',
        }));
        setSubmissions(mapped);
        setPublishedCount(histRes.data.filter((s: any) => s.status === 'PUBLISHED').length);
      }
    });
  }, []);

  const paginatedSubmissions = submissions.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const accountStatus: PortalAccountStatus = user?.status ?? previewStatus;
  const totalQuota = (user?.submissionQuota ?? 2) + extraQuota;
  const usedQuota = user?.usedQuota ?? 0;

  const statusCardMeta = {
    unlocked: {
      gradient: 'from-[#006C49] to-[#005236]',
      shadow: 'shadow-[0_14px_28px_-8px_rgba(0,108,73,0.38)]',
      label: 'Unlocked',
      sub: 'Akun aktif terverifikasi',
      Icon: LockOpen,
    },
    locked: {
      gradient: 'from-brand to-brand-dark',
      shadow: 'shadow-[0_14px_28px_-8px_rgba(2,77,148,0.38)]',
      label: 'Menunggu Verifikasi',
      sub: 'Menunggu verifikasi admin',
      Icon: Clock,
    },
    waiting_payment: {
      gradient: 'from-slate-600 to-slate-700',
      shadow: 'shadow-[0_14px_28px_-8px_rgba(71,85,105,0.35)]',
      label: 'Locked',
      sub: 'Belum melakukan aktivasi',
      Icon: Lock,
    },
  }[accountStatus];

  const StatusIcon = statusCardMeta.Icon;

  return (
    <div className="flex flex-col gap-6">
      {/* Section Heading */}
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-foreground tracking-tight">Ringkasan Kontributor</h1>
      </div>

      {/* Row of 4 Gradient Stat Cards */}
      <section aria-label="Statistik Kontributor" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6 relative z-0">
        {/* Card 1: Status Akun */}
        <article className={cn('relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br text-white flex flex-col justify-between min-h-[140px]', statusCardMeta.gradient, statusCardMeta.shadow)}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wider text-white/90">Status Akun</span>
            <StatusIcon className="w-5 h-5 text-white/85" />
          </div>
          <div className="mt-2">
            <p className="text-2xl font-semibold text-white">{statusCardMeta.label}</p>
            <p className="text-[11px] font-semibold text-white/90 mt-1">{statusCardMeta.sub}</p>
          </div>
          <svg className="absolute -bottom-2 -right-2 w-28 h-16 opacity-20 pointer-events-none" viewBox="0 0 120 60" fill="none" aria-hidden="true">
            <path d="M5 48 C 25 20, 45 50, 65 25 C 85 5, 100 35, 118 12" stroke="white" strokeWidth="4" strokeLinecap="round" />
          </svg>
        </article>

        {/* Card 2: Kuota Film */}
        <article className="relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br from-brand to-brand-dark text-white shadow-[0_14px_28px_-8px_rgba(2,77,148,0.38)] flex flex-col justify-between min-h-[140px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wider text-white/90">Kuota Film</span>
            <Ticket className="w-5 h-5 text-white/85" />
          </div>
          <div className="flex flex-wrap items-end justify-between gap-2 mt-2 relative z-10">
            <div>
              <p className="text-4xl font-bold text-white tabular-nums leading-none">{`${usedQuota}/${totalQuota}`}</p>
              <p className="text-[11px] font-semibold text-white/90 mt-1">{`${Math.max(0, totalQuota - usedQuota)} kuota tersisa`}</p>
            </div>
            <button type="button" onClick={() => setShowTambahKuota(true)} className="px-3 py-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white text-[11px] font-semibold border border-white/25 transition-colors">
              + Tambah Kuota
            </button>
          </div>
          <svg className="absolute -bottom-2 -right-2 w-28 h-16 opacity-15 pointer-events-none" viewBox="0 0 120 60" fill="none" aria-hidden="true">
            <path d="M5 42 C 30 48, 50 15, 75 30 C 95 42, 105 15, 118 18" stroke="white" strokeWidth="4" strokeLinecap="round" />
          </svg>
        </article>

        {/* Card 3: Total Film di My Film */}
        <article className="relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br from-[#46009E] to-[#5A00C6] text-white shadow-[0_14px_28px_-8px_rgba(70,0,158,0.34)] flex flex-col justify-between min-h-[140px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wider text-white/90">Total Film di My Film</span>
            <Film className="w-5 h-5 text-white/85" />
          </div>
          <div className="mt-2">
            <p className="text-4xl font-bold text-white tabular-nums leading-none">{myFilmCount}</p>
            <p className="text-[11px] font-semibold text-white/90 mt-1">Tersimpan di bank data My Film</p>
          </div>
          <svg className="absolute -bottom-2 -right-2 w-28 h-16 opacity-20 pointer-events-none" viewBox="0 0 120 60" fill="none" aria-hidden="true">
            <path d="M5 35 C 25 10, 45 45, 70 28 C 90 15, 105 32, 118 10" stroke="white" strokeWidth="4" strokeLinecap="round" />
          </svg>
        </article>

        {/* Card 4: Film Tayang di Sinea */}
        <article className="relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br from-[#BC0B3B] to-[#92002A] text-white shadow-[0_14px_28px_-8px_rgba(188,11,59,0.34)] flex flex-col justify-between min-h-[140px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wider text-white/90">Film Tayang di Sinea</span>
            <Tv className="w-5 h-5 text-white/85" />
          </div>
          <div className="mt-2">
            <p className="text-4xl font-bold text-white tabular-nums leading-none">{publishedCount}</p>
            <p className="text-[11px] font-semibold text-white/90 mt-1">Tayang di katalog Sinea</p>
          </div>
          <svg className="absolute -bottom-2 -right-2 w-28 h-16 opacity-20 pointer-events-none" viewBox="0 0 120 60" fill="none" aria-hidden="true">
            <path d="M5 48 C 30 35, 50 18, 72 28 C 92 38, 104 12, 118 16" stroke="white" strokeWidth="4" strokeLinecap="round" />
          </svg>
        </article>
      </section>

      {/* Bottom Content: Submission Terbaru Table */}
      <section className="bg-card border border-border/50 rounded-3xl p-6 shadow-[0_12px_32px_-8px_rgba(11,28,48,0.08)]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Submission Terbaru</h2>
            <p className="text-xs sm:text-sm text-muted-foreground">Pantau perkembangan kurasi dan status penayangan film Anda.</p>
          </div>
          <Link href="/kontributor/history" className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-[#EFF4FF] dark:bg-brand/15 text-brand dark:text-[#9AC0FF] hover:bg-[#E5EEFF] transition-colors text-xs font-semibold">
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
              {paginatedSubmissions.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-sm text-muted-foreground">
                    Belum ada submission film.
                  </td>
                </tr>
              ) : (
                paginatedSubmissions.map((row) => {
                  const badge = STATUS_BADGE_MAP[row.status];
                  return (
                    <tr key={row.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3.5 pr-4">
                        <span className="text-sm font-semibold text-foreground">{row.title}</span>
                      </td>
                      <td className="py-3.5 pr-4 text-xs sm:text-sm text-muted-foreground tabular-nums">{row.date}</td>
                      <td className="py-3.5 pr-4">
                        <span className={cn('inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold', badge.pill)}>{row.status}</span>
                      </td>
                      <td className="py-3.5 text-right">
                        <Link href={`/kontributor/history/${row.id}`} className="text-xs font-semibold text-brand dark:text-[#9AC0FF] hover:underline">
                          {row.actionLabel}
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-4 -mx-6 -mb-6 rounded-b-3xl overflow-hidden">
          <TablePagination currentPage={page} totalItems={submissions.length} pageSize={PAGE_SIZE} onPageChange={setPage} accent="brand" itemLabel="submission" />
        </div>
      </section>

      <PortalOfficialDocsCard portal="kontributor" />

      <TambahKuotaModal
        isOpen={showTambahKuota}
        onClose={() => setShowTambahKuota(false)}
        portal="kontributor"
        currentQuota={totalQuota}
        onSuccessAddQuota={() => {
          setExtraQuota(0);
          api.get('/creator/profile').then((profRes) => {
            if (profRes?.data) {
              updatePortalUser({
                submissionQuota: profRes.data.totalQuota ?? totalQuota,
                usedQuota: profRes.data.usedQuota ?? usedQuota,
              });
            }
          }).catch(() => undefined);
        }}
      />
    </div>
  );
}
