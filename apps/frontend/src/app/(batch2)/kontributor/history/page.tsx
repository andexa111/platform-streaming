"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Eye, Film, Search } from "lucide-react";
import {
  SUBMISSION_HISTORY_ITEMS,
  type SubmissionHistoryItem,
  type SubmissionStatus,
} from "@/lib/kontributor-submissions";
import { TablePagination } from "@/components/portal/TablePagination";
import { api } from "@/lib/api";

function getStatusPillClass(status: SubmissionStatus): string {
  switch (status) {
    case "diterima":
      return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60";
    case "submitted":
      return "bg-[#E6F0FA] text-brand border-sky-200 dark:bg-brand/25 dark:text-[#9AC0FF] dark:border-brand/40";
    case "revisi":
      return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60";
    case "ditolak":
      return "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60";
  }
}

export default function KontributorHistoryPage() {
  const [items, setItems] = useState<SubmissionHistoryItem[]>(SUBMISSION_HISTORY_ITEMS);
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 5;

  useEffect(() => {
    api
      .get("/creator/submissions/history")
      .then((res) => {
        if (!Array.isArray(res.data)) return;
        const mapped: SubmissionHistoryItem[] = res.data.map((s: any) => {
          const formattedDate = new Date(s.submittedAt).toLocaleDateString("id-ID", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          });
          const status: SubmissionStatus =
            s.status === "ACCEPTED" || s.status === "PUBLISHED"
              ? "diterima"
              : s.status === "REVISION_REQUIRED"
              ? "revisi"
              : s.status === "REJECTED"
              ? "ditolak"
              : "submitted";
          const statusLabel =
            status === "diterima"
              ? "Diterima"
              : status === "revisi"
              ? "Revisi"
              : status === "ditolak"
              ? "Ditolak"
              : "Submitted";
          const logs = Array.isArray(s.logs) && s.logs.length > 0
            ? s.logs
            : [
                {
                  id: `log-${s.id}-sub`,
                  type: "submitted" as const,
                  label: "Submitted",
                  date: formattedDate,
                  description: "Film berhasil dikirim ke sistem untuk ditinjau admin.",
                },
                ...(status !== "submitted"
                  ? [
                      {
                        id: `log-${s.id}-${status}`,
                        type: status,
                        label: statusLabel,
                        date: formattedDate,
                        description:
                          status === "diterima"
                            ? "Lolos verifikasi dan menunggu jadwal tayang di Sinea."
                            : status === "revisi"
                            ? "Admin meminta perbaikan data atau berkas film."
                            : "Submission ditolak oleh admin. Jatah slot film Anda tidak berkurang.",
                        ...(s.revisionNote ? { note: s.revisionNote } : {}),
                        ...(s.rejectionNote ? { note: s.rejectionNote } : {}),
                      },
                    ]
                  : []),
              ];
          return {
            id: String(s.id),
            code: `SUB-${new Date(s.submittedAt).getFullYear()}-${String(s.id).padStart(4, "0")}`,
            title: s.title,
            genre: s.genre || "Fiksi",
            durationMinutes: s.durationMinutes || 0,
            submittedDate: formattedDate,
            status,
            statusLabel,
            synopsis: s.synopsis || "",
            director: s.director || "-",
            fileName: s.gdriveUrl || "-",
            logs,
            ...(s.revisionNote
              ? {
                  revisionNote: {
                    round: 1,
                    date: formattedDate,
                    reason: s.revisionNote,
                  },
                }
              : {}),
            ...(s.rejectionNote
              ? {
                  rejectionNote: {
                    date: formattedDate,
                    reason: s.rejectionNote,
                  },
                }
              : {}),
          };
        });
        setItems(mapped);
      })
      .catch(() => {
        // Fallback to mock items in preview mode
      });
  }, []);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      return (
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.genre.toLowerCase().includes(q)
      );
    });
  }, [items, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = filteredItems.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-foreground">
          History Submission
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Daftar film yang pernah Anda submit
        </p>
      </div>

      <section
        aria-label="Daftar Riwayat Submission"
        className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden"
      >
        {/* Table Toolbar */}
        <div className="px-5 py-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-bold text-foreground">
              Daftar Submission
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-muted text-muted-foreground tabular-nums">
              {filteredItems.length} submission
            </span>
          </div>

          <div className="relative">
            <Search
              className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              aria-label="Cari judul film atau ID submission"
              placeholder="Cari judul film atau ID..."
              className="w-full sm:w-60 pl-9 pr-3 py-1.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition-colors"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/35 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="py-3.5 px-5">Film</th>
                <th className="py-3.5 px-4">Tanggal Submit</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {paginatedItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="py-10 px-5 text-center text-sm text-muted-foreground"
                  >
                    Tidak ada riwayat submission yang sesuai dengan pencarian.
                  </td>
                </tr>
              ) : (
                paginatedItems.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-muted/30 transition-colors"
                  >
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3.5">
                        <div className="w-10 h-14 rounded-lg bg-gradient-to-br from-brand/15 to-sky-500/15 border border-border flex items-center justify-center shrink-0 text-brand">
                          <Film className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-foreground truncate">
                              {item.title}
                            </p>
                            <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
                              {item.code}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {item.genre}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap text-xs sm:text-sm text-muted-foreground tabular-nums">
                      {item.submittedDate}
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${getStatusPillClass(
                          item.status
                        )}`}
                      >
                        {item.statusLabel}
                      </span>
                    </td>

                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <Link
                        href={`/kontributor/history/${item.id}`}
                        title="Lihat detail"
                        aria-label={`Lihat detail ${item.title}`}
                        className="inline-flex items-center justify-center p-2 rounded-lg bg-brand hover:bg-brand-dark text-white shadow-sm transition-colors"
                      >
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <TablePagination
          currentPage={safePage}
          totalItems={filteredItems.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
          accent="brand"
          itemLabel="submission"
        />
      </section>
    </div>
  );
}
