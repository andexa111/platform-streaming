"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { TablePagination } from "@/components/portal/TablePagination";
import {
  AlertTriangle,
  Film,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";

type FilmDataStatus = "Lengkap" | "Sudah Disubmit" | "Draft";

export interface MyFilmItem {
  id: string;
  title: string;
  genre: string;
  genres?: string[];
  year: number;
  durationMinutes: number;
  completeness: number;
  status: FilmDataStatus;
  language?: string;
  synopsis?: string;
  director?: string;
  productionHouse?: string;
  driveUrl?: string;
  posterUrl?: string;
  updatedAt?: string;
}

const STORAGE_KEY = "sinea_kontributor_my_films_v1";

const INITIAL_FILMS: MyFilmItem[] = [
  {
    id: "film-1",
    title: "Layar di Ujung Senja",
    genre: "Drama",
    genres: ["Drama", "Fiksi"],
    year: 2025,
    durationMinutes: 16,
    completeness: 100,
    status: "Lengkap",
    language: "Bahasa Indonesia",
    director: "Raka Pratama",
    productionHouse: "Sinema Senja Pictures",
    updatedAt: "2 hari lalu",
  },
  {
    id: "film-2",
    title: "Langkah Kecil di Pelabuhan",
    genre: "Drama",
    genres: ["Drama", "Documentary"],
    year: 2025,
    durationMinutes: 14,
    completeness: 100,
    status: "Sudah Disubmit",
    language: "Bahasa Indonesia",
    director: "Dina Kartika",
    productionHouse: "Pelabuhan Indie Film",
    updatedAt: "5 hari lalu",
  },
  {
    id: "film-3",
    title: "Kabut Pagi di Lereng Merapi",
    genre: "Horror",
    genres: ["Horror", "Mystery"],
    year: 2026,
    durationMinutes: 18,
    completeness: 70,
    status: "Draft",
    language: "Bahasa Jawa",
    director: "Bagus Santoso",
    productionHouse: "Merapi Visual Lab",
    updatedAt: "1 minggu lalu",
  },
  {
    id: "film-4",
    title: "Senandung Kota Tua",
    genre: "Drama",
    genres: ["Drama"],
    year: 2025,
    durationMinutes: 12,
    completeness: 45,
    status: "Draft",
    language: "Bahasa Indonesia",
    director: "Nadia Putri",
    productionHouse: "Kota Tua Collective",
    updatedAt: "2 minggu lalu",
  },
];

function getStatusBadgeClass(status: FilmDataStatus): string {
  switch (status) {
    case "Lengkap":
      return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60";
    case "Sudah Disubmit":
      return "bg-sky-50 text-brand border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/60";
    case "Draft":
      return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60";
  }
}

function getCompletenessBarClass(completeness: number): string {
  if (completeness >= 100) return "bg-emerald-500";
  if (completeness >= 65) return "bg-amber-500";
  return "bg-rose-500";
}

export default function KontributorMyFilmPage() {
  const [films, setFilms] = useState<MyFilmItem[]>(INITIAL_FILMS);
  const [hydrated, setHydrated] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 5;
  const [filmToDelete, setFilmToDelete] = useState<MyFilmItem | null>(null);
  const [previewEmpty, setPreviewEmpty] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as MyFilmItem[];
        if (Array.isArray(parsed)) {
          setFilms(parsed);
        }
      } else {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_FILMS));
      }
    } catch {
      // Ignore storage errors and keep initial films
    }
    api
      .get("/creator/my-films")
      .then((res) => {
        if (Array.isArray(res.data)) {
          const mapped: MyFilmItem[] = res.data.map((item: any) => ({
            id: String(item.id),
            title: item.title,
            genre: item.genre || "Fiksi",
            genres: item.genre ? [item.genre] : ["Fiksi"],
            year: item.releaseYear || 2026,
            durationMinutes: item.durationMinutes || 15,
            completeness: 100,
            status: item.status === "SUBMITTED" ? "Sudah Disubmit" : "Lengkap",
            language: "Indonesia",
            synopsis: item.synopsis || "",
            driveUrl: item.gdriveUrl,
            posterUrl: item.posterUrl || undefined,
            updatedAt: new Date(item.updatedAt).toLocaleDateString("id-ID"),
          }));
          setFilms(mapped);
        }
      })
      .catch(() => {
        // fallback to localStorage preview
      })
      .finally(() => {
        setHydrated(true);
      });
  }, []);

  useEffect(() => {
    if (!filmToDelete) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFilmToDelete(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [filmToDelete]);

  const persistFilms = (next: MyFilmItem[]) => {
    setFilms(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const filteredFilms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return films.filter((film) => {
      const genreText = (film.genres?.length ? film.genres : [film.genre])
        .join(" ")
        .toLowerCase();
      return (
        !q ||
        film.title.toLowerCase().includes(q) ||
        genreText.includes(q) ||
        String(film.year).includes(q)
      );
    });
  }, [films, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredFilms.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedFilms = filteredFilms.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const handleConfirmDelete = async () => {
    if (!filmToDelete) return;
    if (/^\d+$/.test(String(filmToDelete.id))) {
      try {
        await api.delete(`/creator/my-films/${filmToDelete.id}`);
      } catch {
        // ignore if offline
      }
    }
    const next = films.filter((f) => f.id !== filmToDelete.id);
    persistFilms(next);
    setFilmToDelete(null);
  };

  const handleResetSample = () => {
    persistFilms(INITIAL_FILMS);
    setPreviewEmpty(false);
    setSearchQuery("");
  };

  const showEmptyState = previewEmpty || (hydrated && films.length === 0);

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-foreground">
            My Film
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Bank data film pribadi Anda. Menyimpan draft di sini tidak
            mengurangi kuota slot.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          {films.length > 0 && (
            <button
              type="button"
              onClick={() => setPreviewEmpty((v) => !v)}
              className="px-3.5 py-2.5 rounded-xl border border-border bg-card text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
            >
              {previewEmpty ? "Lihat Katalog" : "Preview Empty State"}
            </button>
          )}
          <Link
            href="/kontributor/my-film/tambah"
            className="inline-flex items-center gap-2 bg-brand hover:bg-brand-dark text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            Tambah Film
          </Link>
        </div>
      </div>

      {/* Empty State or Katalog Table */}
      {showEmptyState ? (
        <div className="bg-card border border-border rounded-2xl p-10 sm:p-14 flex flex-col items-center justify-center text-center shadow-sm min-h-[380px]">
          <div className="w-16 h-16 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200/80 dark:border-sky-800/60 flex items-center justify-center text-brand mb-5">
            <Film className="w-8 h-8" />
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-foreground">
            Belum ada film. Tambahkan film pertama Anda.
          </h2>
          <p className="text-sm text-muted-foreground max-w-md mt-2 leading-relaxed">
            Simpan informasi film, daftar kru &amp; aktor, berkas video, hingga
            pernyataan hak cipta dalam bank data My Film sebelum melakukan
            submit.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/kontributor/my-film/tambah"
              className="inline-flex items-center gap-2 bg-brand hover:bg-brand-dark text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              Tambah Film
            </Link>
            {films.length === 0 && (
              <button
                type="button"
                onClick={handleResetSample}
                className="px-4 py-2.5 rounded-xl border border-border bg-card text-sm font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
              >
                Muat Data Contoh
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
          {/* Table Toolbar */}
          <div className="px-5 py-4 border-b border-border flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-bold text-foreground">
                Katalog Karya
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-muted text-muted-foreground">
                {filteredFilms.length} film
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              {/* Search input */}
              <div className="relative">
                <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari judul film..."
                  className="w-full sm:w-56 pl-9 pr-3 py-1.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition-colors"
                />
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-muted/35 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="py-3.5 px-5">Film</th>
                  <th className="py-3.5 px-4">Tahun</th>
                  <th className="py-3.5 px-4 min-w-[180px]">
                    Kelengkapan Data
                  </th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {filteredFilms.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-10 px-5 text-center text-sm text-muted-foreground"
                    >
                      Tidak ada film yang cocok dengan pencarian atau filter.
                    </td>
                  </tr>
                ) : (
                  paginatedFilms.map((film) => (
                    <tr
                      key={film.id}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3.5">
                          <div className="w-10 h-14 rounded-lg bg-gradient-to-br from-brand/15 to-sky-500/15 border border-border flex items-center justify-center shrink-0 text-brand">
                            <Film className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-foreground truncate">
                              {film.title}
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {(film.genres?.length
                                ? film.genres
                                : [film.genre]
                              ).join(", ")}
                              {film.director ? ` • ${film.director}` : ""}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap text-muted-foreground">
                        <span className="font-medium text-foreground">
                          {film.year}
                        </span>
                      </td>

                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${getCompletenessBarClass(
                                film.completeness
                              )}`}
                              style={{ width: `${film.completeness}%` }}
                            />
                          </div>
                          <span className="text-xs font-semibold text-foreground w-9 text-right">
                            {film.completeness}%
                          </span>
                        </div>
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${getStatusBadgeClass(
                            film.status
                          )}`}
                        >
                          {film.status}
                        </span>
                      </td>

                      <td className="py-4 px-5 whitespace-nowrap text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Link
                            href={`/kontributor/my-film/tambah?edit=${encodeURIComponent(
                              film.id
                            )}`}
                            title="Edit film"
                            aria-label={`Edit ${film.title}`}
                            className="p-2 rounded-lg bg-brand hover:bg-brand-dark text-white shadow-sm transition-colors"
                          >
                            <Pencil className="w-4 h-4" aria-hidden="true" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setFilmToDelete(film)}
                            title="Hapus film"
                            aria-label={`Hapus ${film.title}`}
                            className="p-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white shadow-sm transition-colors"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <TablePagination
            currentPage={safePage}
            totalItems={filteredFilms.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
            accent="brand"
            itemLabel="film"
          />
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {filmToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="hapus-film-title"
        >
          <div className="w-full max-w-md bg-card border border-border rounded-2xl shadow-xl p-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between gap-4">
              <div className="w-11 h-11 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 flex items-center justify-center text-rose-600 dark:text-rose-400 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <button
                type="button"
                onClick={() => setFilmToDelete(null)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                aria-label="Tutup modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <h3
              id="hapus-film-title"
              className="text-lg font-bold text-foreground mt-4"
            >
              Hapus Film?
            </h3>
            <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">
              Apakah Anda yakin ingin menghapus{" "}
              <span className="font-semibold text-foreground">
                &ldquo;{filmToDelete.title}&rdquo;
              </span>{" "}
              dari bank data My Film? Tindakan ini tidak dapat dibatalkan.
            </p>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setFilmToDelete(null)}
                className="px-4 py-2 rounded-xl border border-border bg-background hover:bg-muted text-sm font-semibold text-foreground transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold shadow-sm transition-colors"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
