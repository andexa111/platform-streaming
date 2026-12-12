"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Award, ChevronDown, ChevronRight, Film, Search } from "lucide-react";
import {
  PESERTA_SUBMISSION_ITEMS,
  type PesertaSubmissionStatus,
} from "@/lib/peserta-submissions";

type FilterOption = "all" | PesertaSubmissionStatus;

const FILTER_TABS: { id: FilterOption; label: string }[] = [
  { id: "all", label: "Semua" },
  { id: "accepted", label: "Accepted" },
  { id: "diverifikasi", label: "Diverifikasi" },
  { id: "ditolak", label: "Ditolak" },
];

function getStatusPillClass(status: PesertaSubmissionStatus): string {
  switch (status) {
    case "accepted":
      return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60";
    case "diverifikasi":
      return "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800/60";
    case "ditolak":
      return "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60";
  }
}

export default function PesertaHistoryPage() {
  const [activeFilter, setActiveFilter] = useState<FilterOption>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loadedAllMessage, setLoadedAllMessage] = useState(false);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PESERTA_SUBMISSION_ITEMS.filter((item) => {
      const matchesFilter =
        activeFilter === "all" || item.status === activeFilter;
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.genre.toLowerCase().includes(q);
      return matchesFilter && matchesQuery;
    });
  }, [activeFilter, searchQuery]);

  return (
    <div className="flex flex-col gap-6">
      {/* Title & Filter Pills */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-foreground">
            History Submission
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Daftar film yang pernah Anda submit
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search
              className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Cari judul film atau ID submission"
              placeholder="Cari judul film atau ID..."
              className="w-full sm:w-64 pl-9 pr-3.5 py-2 rounded-full border border-border bg-card text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-peserta/25 focus:border-peserta"
            />
          </div>

          {/* Filter Pills */}
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filter status submission"
          >
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id)}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-colors shadow-sm ${
                  activeFilter === tab.id
                    ? "bg-peserta text-white"
                    : "bg-card border border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* List of Past Submissions */}
      <section
        aria-label="Daftar Riwayat Submission"
        className="flex flex-col gap-3.5"
      >
        {filteredItems.length === 0 ? (
          <div className="bg-card border border-border rounded-2xl p-10 text-center text-sm text-muted-foreground shadow-sm">
            Tidak ada riwayat submission yang sesuai dengan filter atau
            pencarian.
          </div>
        ) : (
          filteredItems.map((item) => (
            <Link
              key={item.id}
              href={`/peserta/history/${item.id}`}
              className="bg-card border border-border rounded-2xl p-4 sm:px-6 shadow-sm hover:border-peserta/40 hover:-translate-y-0.5 transition-all flex flex-wrap items-center justify-between gap-4 group"
            >
              <div className="flex items-center gap-4 min-w-0 flex-1">
                <div className="w-14 h-20 rounded-xl bg-gradient-to-br from-peserta/15 to-sky-500/20 border border-border flex items-center justify-center shrink-0 text-peserta">
                  <Film className="w-5 h-5" aria-hidden="true" />
                </div>

                <div className="min-w-0 flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm sm:text-base font-bold text-foreground truncate group-hover:text-peserta transition-colors">
                      {item.title}
                    </h2>
                    <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground border border-border/70">
                      {item.code}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-muted-foreground tabular-nums">
                    {item.genre} • {item.durationMinutes} menit •{" "}
                    {item.submittedDate}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {item.hasAward && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60 text-xs font-semibold">
                    <Award className="w-3.5 h-3.5" aria-hidden="true" />
                    Lolos Seleksi
                  </span>
                )}
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${getStatusPillClass(
                    item.status
                  )}`}
                >
                  {item.statusLabel}
                </span>
                <ChevronRight
                  className="w-5 h-5 text-muted-foreground group-hover:text-peserta transition-colors"
                  aria-hidden="true"
                />
              </div>
            </Link>
          ))
        )}
      </section>

      {/* Bottom "Muat lebih banyak" Button */}
      <div className="flex flex-col items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => setLoadedAllMessage(true)}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-card hover:bg-muted text-peserta border border-peserta/25 text-xs sm:text-sm font-semibold shadow-sm transition-colors"
        >
          <ChevronDown className="w-4 h-4" aria-hidden="true" />
          <span>Muat lebih banyak</span>
        </button>
        {loadedAllMessage && (
          <p className="text-xs text-muted-foreground">
            Semua riwayat submission sudah ditampilkan.
          </p>
        )}
      </div>
    </div>
  );
}
