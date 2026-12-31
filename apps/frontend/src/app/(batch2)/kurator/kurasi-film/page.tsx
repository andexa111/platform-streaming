"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Eye, Film, Lock, Receipt, Search, Star } from "lucide-react";
import {
  INITIAL_KURATOR_FILMS,
  KURATOR_ACCOUNTS,
  KURATOR_STATE_EVENT,
  getActiveKuratorId,
  getFilmAverageStars,
  isFilmVotingComplete,
  loadKuratorFilms,
  type KuratorFilmItem,
  type PesertaTrack,
} from "@/lib/kurator-store";
import { TablePagination } from "@/components/portal/TablePagination";
import { api, getMediaUrl } from "@/lib/api";
import { openProtectedDocument } from "@/lib/pdf-viewer";

type RatingFilter = "all" | "unrated" | "rated" | "complete";

export default function KuratorKurasiFilmPage() {
  const [activeKuratorId, setActiveKuratorId] = useState(KURATOR_ACCOUNTS[0].id);
  const [films, setFilms] = useState<KuratorFilmItem[]>(INITIAL_KURATOR_FILMS);
  const [searchQuery, setSearchQuery] = useState("");
  const [trackFilter, setTrackFilter] = useState<"all" | PesertaTrack>("all");
  const [ratingFilter, setRatingFilter] = useState<RatingFilter>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    const sync = () => {
      setActiveKuratorId(getActiveKuratorId());
      setFilms(loadKuratorFilms());
    };

    api
      .get("/curator/submissions")
      .then((res) => {
        if (!Array.isArray(res.data) || res.data.length === 0) {
          sync();
          return;
        }
        const activeId = getActiveKuratorId();
        setActiveKuratorId(activeId);
        const mapped: KuratorFilmItem[] = res.data.map((s: any) => {
          const assessments: any[] = Array.isArray(s.assessments) ? s.assessments : [];
          return {
            id: String(s.id),
            code: `PST-${new Date(s.submittedAt || Date.now()).getFullYear()}-${String(s.id).padStart(3, "0")}`,
            title: s.title,
            genre: s.genre || "Fiksi",
            year: s.releaseYear || 2026,
            durationMinutes: s.durationMinutes || 15,
            language: "Bahasa Indonesia",
            track: s.ownerRole === "peserta_pelajar" ? "pelajar" : "umum",
            synopsis: s.synopsis || "",
            director: s.director || s.creator?.fullName || "-",
            productionHouse: s.creator?.phName || s.creator?.schoolName || "-",
            actors: [],
            pesertaName: s.creator?.fullName || s.creator?.user?.name || "-",
            pesertaWhatsapp: s.creator?.phone || "-",
            posterUrl: s.posterUrl ? getMediaUrl(s.posterUrl) : "",
            posterFileName: s.posterUrl ? String(s.posterUrl).split("/").pop() || "Poster" : "Belum diunggah",
            gdriveLink: s.gdriveUrl || "",
            originalityDocUrl: s.originalityDocUrl || undefined,
            paymentProofUrl: s.paymentProofUrl || undefined,
            submittedAt:
              new Date(s.submittedAt || Date.now()).toLocaleString("id-ID", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              }) + " WIB",
            ratings: assessments.map((a: any, idx: number) => ({
              kuratorId: KURATOR_ACCOUNTS[idx % KURATOR_ACCOUNTS.length]?.id || `kurator-${idx + 1}`,
              stars: Math.max(1, Math.min(5, Math.round((a.score ?? 80) / 20))) as 1 | 2 | 3 | 4 | 5,
              note: a.notes || "",
              ratedAt: new Date(a.createdAt || Date.now()).toLocaleDateString("id-ID"),
            })),
            adminPassed: Boolean(s.adminPassed),
            curationPassed: Boolean(s.curationPassed),
            finalDecision: s.curationPassed ? "lolos" : "pending",
          };
        });
        setFilms(mapped);
      })
      .catch(() => {
        sync();
      });

    window.addEventListener(KURATOR_STATE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(KURATOR_STATE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const stats = useMemo(() => {
    const unrated = films.filter(
      (f) => !f.ratings.some((r) => r.kuratorId === activeKuratorId)
    ).length;
    const complete = films.filter((f) => isFilmVotingComplete(f)).length;
    const lolos = films.filter((f) => f.finalDecision === "lolos").length;
    return { total: films.length, unrated, complete, lolos };
  }, [films, activeKuratorId]);

  const filteredFilms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return films.filter((film) => {
      const myRating = film.ratings.find(
        (r) => r.kuratorId === activeKuratorId
      );
      const complete = isFilmVotingComplete(film);

      const matchTrack = trackFilter === "all" || film.track === trackFilter;
      const matchRating =
        ratingFilter === "all" ||
        (ratingFilter === "unrated" && !myRating) ||
        (ratingFilter === "rated" && Boolean(myRating)) ||
        (ratingFilter === "complete" && complete);
      const matchQuery =
        !q ||
        film.title.toLowerCase().includes(q) ||
        film.code.toLowerCase().includes(q) ||
        film.genre.toLowerCase().includes(q) ||
        film.director.toLowerCase().includes(q);

      return matchTrack && matchRating && matchQuery;
    });
  }, [films, activeKuratorId, searchQuery, trackFilter, ratingFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredFilms.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedFilms = filteredFilms.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-foreground">
          Kurasi Film
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Tonton karya peserta dan berikan penilaian bintang 1 sampai 5. Hasil nilai 4 kurator per film baru terbuka setelah seluruh 4 kurator selesai menilai film tersebut.
        </p>
      </div>

      {/* Minimalist Summary Strip */}
      <section
        aria-label="Ringkasan kurasi film"
        className="bg-card border border-border rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-border"
      >
        {[
          { label: "Total Film", value: stats.total },
          { label: "Belum Saya Nilai", value: stats.unrated },
          { label: "Selesai 4/4 Kurator", value: stats.complete },
          { label: "Lolos Seleksi", value: stats.lolos },
        ].map((item) => (
          <div key={item.label} className="p-4 sm:p-5">
            <p className="text-xs font-medium text-muted-foreground">
              {item.label}
            </p>
            <p className="text-2xl font-bold text-foreground mt-1 tabular-nums">
              {item.value}
            </p>
          </div>
        ))}
      </section>

      {/* Table Card */}
      <section className="bg-card border border-border rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-foreground">
            Daftar Film Peserta
          </h2>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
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
                aria-label="Cari judul film, kode, genre, atau sutradara"
                placeholder="Cari judul, kode, genre..."
                className="w-full sm:w-56 pl-9 pr-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-peserta/30 focus:border-peserta"
              />
            </div>

            <select
              aria-label="Filter jalur film"
              value={trackFilter}
              onChange={(e) => {
                setTrackFilter(e.target.value as "all" | PesertaTrack);
                setPage(1);
              }}
              className="px-3 py-2 rounded-xl border border-border bg-background text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-peserta/30 focus:border-peserta"
            >
              <option value="all">Semua Jalur</option>
              <option value="umum">Umum</option>
              <option value="pelajar">Pelajar</option>
            </select>

            <select
              aria-label="Filter status penilaian"
              value={ratingFilter}
              onChange={(e) => {
                setRatingFilter(e.target.value as RatingFilter);
                setPage(1);
              }}
              className="px-3 py-2 rounded-xl border border-border bg-background text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-peserta/30 focus:border-peserta"
            >
              <option value="all">Semua Penilaian</option>
              <option value="unrated">Belum Saya Nilai</option>
              <option value="rated">Sudah Saya Nilai</option>
              <option value="complete">Selesai 4/4 Kurator</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/30 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="py-3.5 px-5">Film</th>
                <th className="py-3.5 px-4">Jalur</th>
                <th className="py-3.5 px-4">Progres Kurator</th>
                <th className="py-3.5 px-4">Nilai Saya</th>
                <th className="py-3.5 px-4">Hasil Akhir</th>
                <th className="py-3.5 px-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {paginatedFilms.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 px-5 text-center text-sm text-muted-foreground"
                  >
                    Tidak ada film yang cocok dengan filter saat ini. Ubah pencarian atau pilih semua status penilaian.
                  </td>
                </tr>
              ) : (
                paginatedFilms.map((film) => {
                  const myRating = film.ratings.find(
                    (r) => r.kuratorId === activeKuratorId
                  );
                  const complete = isFilmVotingComplete(film);
                  const avg = getFilmAverageStars(film);
                  const progressPct = Math.round(
                    (film.ratings.length / KURATOR_ACCOUNTS.length) * 100
                  );

                  return (
                    <tr
                      key={film.id}
                      className="hover:bg-muted/25 transition-colors"
                    >
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-14 rounded-lg overflow-hidden border border-border bg-muted shrink-0 flex items-center justify-center">
                            {film.posterUrl ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={film.posterUrl}
                                alt={`Poster ${film.title}`}
                                width={40}
                                height={56}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Film className="w-4 h-4 text-muted-foreground/60" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-foreground truncate">
                              {film.title}
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {film.code} · {film.genre} · {film.durationMinutes} mnt
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4 text-xs font-semibold text-foreground whitespace-nowrap">
                        {film.track === "pelajar" ? "Pelajar" : "Umum"}
                      </td>

                      <td className="py-4 px-4">
                        <div className="w-32 space-y-1.5">
                          <p className="text-xs font-semibold text-foreground tabular-nums">
                            {film.ratings.length} / {KURATOR_ACCOUNTS.length} Kurator
                          </p>
                          <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full rounded-full bg-peserta transition-all duration-200"
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        {myRating ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60 tabular-nums whitespace-nowrap">
                            <Star
                              className="w-3.5 h-3.5 fill-amber-500 text-amber-500"
                              aria-hidden="true"
                            />
                            <span>{myRating.stars} / 5</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-muted text-muted-foreground border border-border whitespace-nowrap">
                            Belum Dinilai
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-4">
                        {!film.adminPassed ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60 whitespace-nowrap">
                            Cek Administrasi
                          </span>
                        ) : film.curationPassed || film.finalDecision === "lolos" ? (
                          <div className="flex flex-wrap items-center gap-2">
                            {avg !== null && (
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-foreground tabular-nums">
                                <Star
                                  className="w-3.5 h-3.5 fill-amber-500 text-amber-500"
                                  aria-hidden="true"
                                />
                                <span>{avg.toFixed(1)}</span>
                              </span>
                            )}
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60 whitespace-nowrap">
                              Lolos Kurasi
                            </span>
                          </div>
                        ) : complete && avg !== null ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-foreground tabular-nums">
                              <Star
                                className="w-3.5 h-3.5 fill-amber-500 text-amber-500"
                                aria-hidden="true"
                              />
                              <span>{avg.toFixed(1)}</span>
                            </span>
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-sky-50 text-peserta border border-sky-200 dark:bg-peserta/20 dark:text-sky-200 dark:border-peserta/40 whitespace-nowrap">
                              Siap Disetujui PIC
                            </span>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground whitespace-nowrap">
                            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Lolos Adm · Menunggu 4/4</span>
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-5 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {film.paymentProofUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                openProtectedDocument(
                                  `/admin/creator/submissions/${film.id}/payment-proof`,
                                  film.paymentProofUrl
                                )
                              }
                              title={`Lihat bukti pembayaran ${film.title}`}
                              aria-label={`Lihat bukti pembayaran ${film.title}`}
                              className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                            >
                              <Receipt className="w-4 h-4" aria-hidden="true" />
                            </button>
                          )}
                          <Link
                            href={`/kurator/kurasi-film/${film.id}`}
                            title={`Buka dan nilai ${film.title}`}
                            aria-label={`Buka dan nilai ${film.title}`}
                            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-peserta hover:bg-peserta-dark text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-peserta"
                          >
                            <Eye className="w-4 h-4" aria-hidden="true" />
                          </Link>
                        </div>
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
          totalItems={filteredFilms.length}
          pageSize={pageSize}
          pageSizeOptions={[10, 15, 30, 50]}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
          onPageChange={setPage}
          accent="peserta"
          itemLabel="film"
        />
      </section>
    </div>
  );
}
