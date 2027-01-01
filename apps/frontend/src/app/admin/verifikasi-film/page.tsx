"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  Film,
  Search,
} from "lucide-react";
import {
  INITIAL_KONTRIBUTOR_FILMS,
  loadKontributorFilms,
  type AdminFilmReviewStatus,
  type KontributorFilmReviewItem,
} from "@/lib/admin-kontributor-store";
import { TablePagination } from "@/components/portal/TablePagination";
import { api, getMediaUrl } from "@/lib/api";

const STATUS_META: Record<
  AdminFilmReviewStatus,
  { label: string; badgeClass: string }
> = {
  submitted: {
    label: "Submitted",
    badgeClass:
      "bg-[#E6F0FA] text-brand border-sky-200 dark:bg-brand/25 dark:text-[#9AC0FF] dark:border-brand/40",
  },
  revisi: {
    label: "Revisi",
    badgeClass:
      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60",
  },
  diterima: {
    label: "Diterima",
    badgeClass:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60",
  },
};

export default function AdminVerifikasiFilmPage() {
  const [items, setItems] = useState<KontributorFilmReviewItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | AdminFilmReviewStatus
  >("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    api
      .get("/admin/creator/submissions")
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          const mapped: KontributorFilmReviewItem[] = res.data.map((s: any) => ({
            id: String(s.id),
            code: `SUB-${new Date(s.submittedAt || Date.now()).getFullYear()}-${String(s.id).padStart(3, "0")}`,
            title: s.title,
            genre: s.genre || "Fiksi",
            year: s.releaseYear || 2026,
            durationMinutes: s.durationMinutes || 15,
            language: "Bahasa Indonesia",
            synopsis: s.synopsis || "",
            director: s.director || s.creator?.fullName || "-",
            productionHouse: s.creator?.phName || "-",
            actors: [],
            kontributorName: s.creator?.fullName || s.creator?.user?.name || "-",
            kontributorWhatsapp: s.creator?.phone || "-",
            posterUrl: s.posterUrl ? getMediaUrl(s.posterUrl) : "",
            posterFileName: s.posterUrl ? String(s.posterUrl).split("/").pop() || "Poster" : "Belum diunggah",
            gdriveLink: s.gdriveUrl || "",
            agreementAccepted: true,
            submittedAt:
              new Date(s.submittedAt || Date.now()).toLocaleString("id-ID", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              }) + " WIB",
            status:
              s.status === "ACCEPTED" || s.status === "PUBLISHED"
                ? "diterima"
                : s.status === "REVISION_REQUIRED"
                ? "revisi"
                : "submitted",
            revisionNote: s.revisionNote || undefined,
          }));
          setItems(mapped);
          return;
        }
        setItems([]);
      })
      .catch(() => {
        setItems([]);
      });
  }, []);

  const stats = useMemo(
    () => ({
      total: items.length,
      submitted: items.filter((i) => i.status === "submitted").length,
      revisi: items.filter((i) => i.status === "revisi").length,
      diterima: items.filter((i) => i.status === "diterima").length,
    }),
    [items]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchStatus =
        statusFilter === "all" || item.status === statusFilter;
      const matchQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.kontributorName.toLowerCase().includes(q) ||
        item.genre.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [items, searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = filteredItems.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-foreground">
          Verifikasi Film Kontributor
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Periksa kelengkapan metadata, tim produksi, poster, dan tautan Google Drive (Film Full &amp; Trailer) dari kontributor.
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Total Submission",
            value: stats.total,
            icon: Film,
            tone: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
          },
          {
            label: "Submitted (Perlu Cek)",
            value: stats.submitted,
            icon: Clock,
            tone: "bg-[#E6F0FA] text-brand dark:bg-brand/25 dark:text-[#9AC0FF]",
          },
          {
            label: "Dalam Revisi",
            value: stats.revisi,
            icon: AlertTriangle,
            tone: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
          },
          {
            label: "Diterima",
            value: stats.diterima,
            icon: CheckCircle2,
            tone: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
          },
        ].map((card) => {
          const IconComp = card.icon;
          return (
            <div
              key={card.label}
              className="bg-card border border-border rounded-2xl p-4 sm:p-5 shadow-sm flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  {card.label}
                </p>
                <p className="text-2xl font-bold text-foreground mt-1 tabular-nums">
                  {card.value}
                </p>
              </div>
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.tone}`}
              >
                <IconComp className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Table Section */}
      <section className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-foreground">
            Daftar Film Kontributor
          </h2>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari judul film, kontributor, kode..."
                className="w-full sm:w-64 pl-9 pr-3 py-1.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>

            <select
              aria-label="Filter status film"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as "all" | AdminFilmReviewStatus);
                setPage(1);
              }}
              className="px-3 py-1.5 rounded-xl border border-border bg-background text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
            >
              <option value="all">Semua Status</option>
              <option value="submitted">Submitted</option>
              <option value="revisi">Revisi</option>
              <option value="diterima">Diterima</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/35 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="py-3.5 pl-5 pr-2 w-12 text-center">No</th>
                <th className="py-3.5 px-5">Film</th>
                <th className="py-3.5 px-4">Kontributor</th>
                <th className="py-3.5 px-4">Tanggal Submit</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {paginatedItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 px-5 text-center text-sm text-muted-foreground"
                  >
                    Tidak ada film kontributor yang cocok dengan pencarian.
                  </td>
                </tr>
              ) : (
                paginatedItems.map((item, idx) => {
                  const meta = STATUS_META[item.status];
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      <td className="py-4 pl-5 pr-2 text-center text-xs font-semibold text-muted-foreground tabular-nums">
                        {(safePage - 1) * pageSize + idx + 1}
                      </td>
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-14 rounded-lg overflow-hidden border border-border bg-muted shrink-0 flex items-center justify-center">
                            {item.posterUrl ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={item.posterUrl}
                                alt={item.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Film className="w-4 h-4 text-muted-foreground/60" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-foreground truncate">
                              {item.title}
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {item.code} · {item.genre} · {item.year}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <p className="text-xs sm:text-sm font-semibold text-foreground">
                          {item.kontributorName}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5 tabular-nums">
                          {item.kontributorWhatsapp}
                        </p>
                      </td>
                      <td className="py-4 px-4 text-xs text-muted-foreground whitespace-nowrap">
                        {item.submittedAt}
                      </td>
                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-right">
                        <Link
                          href={`/admin/verifikasi-film/${item.id}`}
                          title="Periksa Kelengkapan Film"
                          aria-label={`Periksa ${item.title}`}
                          className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-brand hover:bg-brand-dark text-white shadow-sm transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <TablePagination
          currentPage={safePage}
          totalItems={filteredItems.length}
          pageSize={pageSize}
          pageSizeOptions={[10, 15, 30, 50]}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
          onPageChange={setPage}
          itemLabel="film"
        />
      </section>
    </div>
  );
}
