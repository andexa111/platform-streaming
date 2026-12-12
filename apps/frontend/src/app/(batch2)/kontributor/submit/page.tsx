"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Film,
  Lock,
  Package,
  Plus,
  Send,
  Ticket,
  X,
} from "lucide-react";
import { TambahSlotModal } from "@/components/kontributor/TambahSlotModal";
import { FilmFormWizard } from "@/components/kontributor/FilmFormWizard";
import type { MyFilmItem } from "../my-film/page";

type SubmitPageViewMode = "available" | "full" | "locked";
type SubmitSourceTab = "myfilm" | "manual";

interface SubmittedSlotFilm {
  id: string;
  slotNumber: number;
  title: string;
  year: number;
  durationMinutes: number;
  genres: string[];
  submittedAt: string;
  statusLabel: "Diverifikasi" | "Tayang" | "Sedang Dikurasi";
}

const MY_FILMS_STORAGE_KEY = "sinea_kontributor_my_films_v1";

const DEFAULT_MY_FILMS: MyFilmItem[] = [
  {
    id: "film-1",
    title: "Layar di Ujung Senja",
    genre: "Drama",
    genres: ["Drama", "Fiksi"],
    year: 2026,
    durationMinutes: 18,
    completeness: 100,
    status: "Lengkap",
  },
  {
    id: "film-3",
    title: "Kabut Pagi di Lereng Merapi",
    genre: "Horror",
    genres: ["Horror", "Mystery"],
    year: 2025,
    durationMinutes: 15,
    completeness: 70,
    status: "Draft",
  },
];

const INITIAL_SLOT_1: SubmittedSlotFilm = {
  id: "sub-1",
  slotNumber: 1,
  title: "Langkah Kecil di Pelabuhan",
  year: 2026,
  durationMinutes: 24,
  genres: ["Dokumenter"],
  submittedAt: "09 Okt 2026",
  statusLabel: "Diverifikasi",
};

const SAMPLE_SLOT_2_FULL: SubmittedSlotFilm = {
  id: "sub-2",
  slotNumber: 2,
  title: "Layar di Ujung Senja",
  year: 2026,
  durationMinutes: 18,
  genres: ["Drama", "Fiksi"],
  submittedAt: "14 Okt 2026",
  statusLabel: "Tayang",
};

function getSlotStatusBadgeClass(status: SubmittedSlotFilm["statusLabel"]): string {
  switch (status) {
    case "Diverifikasi":
      return "bg-sky-50 text-brand border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/60";
    case "Tayang":
      return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60";
    case "Sedang Dikurasi":
      return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60";
  }
}

export default function KontributorSubmitPage() {
  const [viewMode, setViewMode] = useState<SubmitPageViewMode>("available");
  const [sourceTab, setSourceTab] = useState<SubmitSourceTab>("myfilm");
  const [slotModalOpen, setSlotModalOpen] = useState(false);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);

  const [myFilms, setMyFilms] = useState<MyFilmItem[]>(DEFAULT_MY_FILMS);
  const [selectedFilmId, setSelectedFilmId] = useState<string>(
    DEFAULT_MY_FILMS[0].id
  );

  // Submission state
  const [submittedSlot2, setSubmittedSlot2] =
    useState<SubmittedSlotFilm | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(MY_FILMS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as MyFilmItem[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        const submittable = parsed.filter((f) => f.status !== "Sudah Disubmit");
        const list = submittable.length > 0 ? submittable : parsed;
        setMyFilms(list);
        setSelectedFilmId(list[0].id);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (!submitModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSubmitModalOpen(false);
        setFeedbackError(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [submitModalOpen]);

  const selectedFilm = useMemo(
    () => myFilms.find((f) => f.id === selectedFilmId) || myFilms[0],
    [myFilms, selectedFilmId]
  );

  const effectiveSlot2 =
    viewMode === "full" ? submittedSlot2 || SAMPLE_SLOT_2_FULL : submittedSlot2;
  const isFullState = viewMode === "full" || Boolean(submittedSlot2);

  const handleModeSwitch = (mode: SubmitPageViewMode) => {
    setFeedbackError(null);
    setFeedbackSuccess(null);
    if (mode === "available") {
      setSubmittedSlot2(null);
    }
    setViewMode(mode);
  };

  const handleSubmitFromMyFilm = () => {
    setFeedbackError(null);
    setFeedbackSuccess(null);

    if (!selectedFilm) {
      setFeedbackError("Pilih film dari bank data My Film terlebih dahulu.");
      return;
    }
    const genres =
      selectedFilm.genres && selectedFilm.genres.length > 0
        ? selectedFilm.genres
        : [selectedFilm.genre || "Fiksi"];
    setSubmittedSlot2({
      id: `sub-${Date.now()}`,
      slotNumber: 2,
      title: selectedFilm.title,
      year: selectedFilm.year,
      durationMinutes: selectedFilm.durationMinutes,
      genres,
      submittedAt: "Baru saja",
      statusLabel: "Sedang Dikurasi",
    });
    setSubmitModalOpen(false);
    setViewMode("full");
    setFeedbackSuccess(
      `Film "${selectedFilm.title}" berhasil diajukan ke Slot 2 dan sedang menunggu kurasi.`
    );
  };

  const handleSubmitFromWizard = (film: MyFilmItem) => {
    const genres =
      film.genres && film.genres.length > 0
        ? film.genres
        : [film.genre || "Fiksi"];
    setSubmittedSlot2({
      id: `sub-${Date.now()}`,
      slotNumber: 2,
      title: film.title,
      year: film.year,
      durationMinutes: film.durationMinutes,
      genres,
      submittedAt: "Baru saja",
      statusLabel: "Sedang Dikurasi",
    });
    setSubmitModalOpen(false);
    setViewMode("full");
    setFeedbackSuccess(
      `Film "${film.title}" berhasil diajukan ke Slot 2 dan sedang menunggu kurasi.`
    );
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header + State Preview Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-foreground">
            Submit Film
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Ajukan film Anda ke slot tayang resmi Sinea FFAB 2027.
          </p>
        </div>

        {/* Interactive State Switcher for testing all 3 Stitch variants */}
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-muted/70 border border-border self-start sm:self-auto">
          {(
            [
              { id: "available", label: "Slot Tersedia" },
              { id: "full", label: "Slot Penuh" },
              { id: "locked", label: "Akun Belum Aktif" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleModeSwitch(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                viewMode === item.id
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Feedback alerts */}
      {feedbackSuccess && (
        <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-sm font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedbackSuccess}</span>
        </div>
      )}

      {feedbackError && (
        <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-sm font-medium">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{feedbackError}</span>
        </div>
      )}

      {/* STATE 3: AKUN BELUM AKTIF */}
      {viewMode === "locked" ? (
        <div className="flex flex-col gap-6">
          {/* Active Warning Banner */}
          <section
            aria-label="Akun Belum Aktif"
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 px-5 py-4 text-amber-950 dark:text-amber-100 shadow-sm"
          >
            <div className="flex items-center gap-4 min-w-0 flex-1">
              <div className="w-10 h-10 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-bold">
                  Akun belum aktif, selesaikan pembayaran untuk mengirim film
                </h2>
                <p className="text-xs sm:text-sm text-amber-800 dark:text-amber-200/85 mt-0.5">
                  Fitur pengajuan film akan terbuka secara otomatis setelah
                  pembayaran aktivasi Kontributor Sinea terverifikasi.
                </p>
              </div>
            </div>
            <Link
              href="/kontributor/aktivasi"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors shrink-0"
            >
              <CreditCard className="w-4 h-4" />
              Bayar Rp500.000
            </Link>
          </section>

          {/* Greyed-Out / Disabled Page Content */}
          <div
            className="opacity-60 grayscale pointer-events-none select-none flex flex-col gap-6"
            aria-disabled="true"
          >
            <section className="rounded-2xl p-6 bg-muted border border-border flex flex-wrap items-center justify-between gap-4">
              <div className="flex-1 min-w-[240px] flex flex-col gap-1.5">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Lock className="w-5 h-5" />
                  <h2 className="text-lg font-bold">Slot Film (Terkunci)</h2>
                </div>
                <p className="text-sm text-muted-foreground tabular-nums">
                  Slot terpakai 0 dari 0
                </p>
                <div className="w-full max-w-md h-2.5 rounded-full bg-background/70 overflow-hidden mt-1" />
              </div>

              <button
                type="button"
                disabled
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-background/80 text-muted-foreground text-sm font-semibold cursor-not-allowed shrink-0"
              >
                <Plus className="w-4 h-4" />
                Tambah Slot
              </button>
            </section>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[1, 2].map((slotNum) => (
                <article
                  key={slotNum}
                  aria-label={`Slot ${slotNum} Terkunci`}
                  className="bg-card border border-border rounded-2xl p-6 shadow-sm flex flex-col gap-4"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-border">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Slot {slotNum} · Terkunci
                    </span>
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-muted text-muted-foreground text-xs font-semibold">
                      Belum Aktif
                    </span>
                  </div>

                  <div className="min-h-[96px] flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-16 h-24 rounded-xl bg-muted border border-border flex items-center justify-center shrink-0 text-muted-foreground">
                        <Lock className="w-6 h-6" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm sm:text-base font-bold text-muted-foreground">
                          Slot Terkunci
                        </h3>
                        <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                          Selesaikan aktivasi akun untuk membuka slot ini.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-muted text-muted-foreground text-xs sm:text-sm font-semibold cursor-not-allowed shrink-0"
                    >
                      <Lock className="w-4 h-4" />
                      Terkunci
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Top "Slot Film" Summary Card */}
          <section
            aria-label="Ringkasan Slot Film"
            className="rounded-2xl p-6 bg-gradient-to-r from-brand to-brand-dark text-white shadow-[0_14px_28px_-8px_rgba(2,77,148,0.35)] flex flex-wrap items-center justify-between gap-6"
          >
            <div className="flex-1 min-w-[240px] flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <Ticket className="w-5 h-5" />
                <h2 className="text-lg font-bold">Slot Film</h2>
              </div>
              <p className="text-sm sm:text-base text-white/95 tabular-nums">
                Slot terpakai{" "}
                <strong>{isFullState ? "2 dari 2" : "1 dari 2"}</strong>
              </p>
              <div className="w-full max-w-md h-2.5 rounded-full bg-white/25 overflow-hidden mt-1">
                <div
                  className={`h-full rounded-full bg-white transition-all duration-300 ${
                    isFullState ? "w-full" : "w-1/2"
                  }`}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSlotModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white hover:bg-white/90 text-brand text-sm font-semibold transition-colors shadow-sm shrink-0"
            >
              <Plus className="w-4 h-4" />
              Tambah Slot
            </button>
          </section>

          {/* STATE 2: SLOT PENUH */}
          {isFullState && effectiveSlot2 ? (
            <div className="flex flex-col gap-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[INITIAL_SLOT_1, effectiveSlot2].map((slot) => (
                  <article
                    key={slot.id}
                    className="bg-card border border-border rounded-2xl p-6 shadow-sm flex flex-col gap-4"
                  >
                    <div className="flex items-center justify-between pb-3 border-b border-border">
                      <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Slot {slot.slotNumber} · Terisi
                      </span>
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${getSlotStatusBadgeClass(
                          slot.statusLabel
                        )}`}
                      >
                        {slot.statusLabel}
                      </span>
                    </div>

                    <div className="flex items-start gap-4">
                      <div className="w-16 h-24 rounded-xl bg-gradient-to-br from-brand/15 to-sky-500/20 border border-border flex items-center justify-center shrink-0 text-brand">
                        <Film className="w-6 h-6" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-foreground truncate">
                          {slot.title}
                        </h3>
                        <p className="text-sm text-muted-foreground mt-1 tabular-nums">
                          {slot.year} · {slot.durationMinutes} menit ·{" "}
                          {slot.genres.join(", ")}
                        </p>
                        <p className="text-xs text-muted-foreground mt-2">
                          Dikirim {slot.submittedAt}
                        </p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {/* "Slot penuh" Card */}
              <section
                aria-label="Slot Penuh"
                className="bg-card border border-border rounded-2xl p-8 sm:p-10 shadow-sm flex flex-col items-center justify-center text-center gap-4"
              >
                <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Package className="w-7 h-7" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-foreground">
                    Slot penuh
                  </h2>
                  <p className="text-sm text-muted-foreground max-w-md mt-1.5 leading-relaxed">
                    Seluruh kuota slot pengajuan Anda (2 dari 2) telah terpakai.
                    Tambahkan slot baru untuk mengajukan film lainnya.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSlotModalOpen(true)}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-semibold shadow-sm transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Tambah Slot
                </button>
              </section>
            </div>
          ) : (
            /* STATE 1: SLOT TERSEDIA (1 dari 2) - clone layout & ukuran card Slot Penuh */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Slot 1: Cloned from Slot Penuh */}
              <article
                aria-label="Slot 1 Terisi"
                className="bg-card border border-border rounded-2xl p-6 shadow-sm flex flex-col gap-4"
              >
                <div className="flex items-center justify-between pb-3 border-b border-border">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Slot {INITIAL_SLOT_1.slotNumber} · Terisi
                  </span>
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${getSlotStatusBadgeClass(
                      INITIAL_SLOT_1.statusLabel
                    )}`}
                  >
                    {INITIAL_SLOT_1.statusLabel}
                  </span>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-16 h-24 rounded-xl bg-gradient-to-br from-brand/15 to-sky-500/20 border border-border flex items-center justify-center shrink-0 text-brand">
                    <Film className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-foreground truncate">
                      {INITIAL_SLOT_1.title}
                    </h3>
                    <p className="text-sm text-muted-foreground mt-1 tabular-nums">
                      {INITIAL_SLOT_1.year} · {INITIAL_SLOT_1.durationMinutes}{" "}
                      menit · {INITIAL_SLOT_1.genres.join(", ")}
                    </p>
                    <p className="text-xs text-muted-foreground mt-2">
                      Dikirim {INITIAL_SLOT_1.submittedAt}
                    </p>
                  </div>
                </div>
              </article>

              {/* Slot 2: Same card size, empty body with Submit Film button */}
              <article
                aria-label="Slot 2 Tersedia"
                className="bg-card border border-dashed border-brand/40 rounded-2xl p-6 shadow-sm flex flex-col gap-4"
              >
                <div className="flex items-center justify-between pb-3 border-b border-border">
                  <span className="text-xs font-bold uppercase tracking-wider text-brand">
                    Slot 2 · Tersedia
                  </span>
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-sky-50 text-brand border border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/60">
                    Kosong
                  </span>
                </div>

                <div className="min-h-[96px] flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-16 h-24 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-dashed border-brand/35 flex items-center justify-center shrink-0 text-brand">
                      <Film className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm sm:text-base font-bold text-foreground">
                        Slot Kosong
                      </h3>
                      <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                        Pilih dari My Film atau isi manual.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setFeedbackError(null);
                      setSubmitModalOpen(true);
                    }}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-dark text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors shrink-0"
                  >
                    <Send className="w-4 h-4" />
                    Submit Film
                  </button>
                </div>
              </article>
            </div>
          )}
        </>
      )}

      {/* Modal Submit Film (Ambil dari My Film / Isi Manual) */}
      {submitModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-film-modal-title"
        >
          <div
            className={`w-full bg-card border border-border rounded-2xl shadow-xl flex flex-col max-h-[90vh] overflow-hidden transition-all ${
              sourceTab === "manual" ? "max-w-3xl" : "max-w-2xl"
            }`}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-border flex items-center justify-between gap-4">
              <div>
                <h3
                  id="submit-film-modal-title"
                  className="text-lg font-bold text-foreground"
                >
                  Submit Film ke Slot 2
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Pilih film dari bank data My Film atau lengkapi data film
                  secara manual.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSubmitModalOpen(false);
                  setFeedbackError(null);
                }}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                aria-label="Tutup modal submit"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex flex-col gap-5">
              {/* Source Tabs */}
              <div
                className="inline-flex p-1 rounded-xl bg-muted/70 border border-border self-start"
                role="tablist"
                aria-label="Cara Pengajuan Film"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={sourceTab === "myfilm"}
                  onClick={() => {
                    setSourceTab("myfilm");
                    setFeedbackError(null);
                  }}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    sourceTab === "myfilm"
                      ? "bg-brand text-white shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Ambil dari My Film
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={sourceTab === "manual"}
                  onClick={() => {
                    setSourceTab("manual");
                    setFeedbackError(null);
                  }}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    sourceTab === "manual"
                      ? "bg-brand text-white shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Isi Manual
                </button>
              </div>

              {feedbackError && (
                <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs sm:text-sm font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{feedbackError}</span>
                </div>
              )}

              {/* Tab Panel 1: Ambil dari My Film */}
              {sourceTab === "myfilm" ? (
                <div role="tabpanel" className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="select-my-film"
                      className="text-sm font-semibold text-foreground"
                    >
                      Pilih Film dari My Film
                    </label>
                    <select
                      id="select-my-film"
                      value={selectedFilmId}
                      onChange={(e) => setSelectedFilmId(e.target.value)}
                      className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
                    >
                      {myFilms.map((film) => (
                        <option key={film.id} value={film.id}>
                          {film.title} ({film.year} · {film.durationMinutes}{" "}
                          menit)
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedFilm && (
                    <div className="rounded-xl bg-muted/45 border border-border p-4 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-14 h-20 rounded-xl bg-gradient-to-br from-brand/15 to-sky-500/20 border border-border flex items-center justify-center shrink-0 text-brand">
                          <Film className="w-6 h-6" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-sm sm:text-base font-bold text-foreground truncate">
                            {selectedFilm.title}
                          </h4>
                          <p className="text-xs sm:text-sm text-muted-foreground tabular-nums mt-0.5">
                            {selectedFilm.year} · {selectedFilm.durationMinutes}{" "}
                            menit ·{" "}
                            {(selectedFilm.genres?.length
                              ? selectedFilm.genres
                              : [selectedFilm.genre]
                            ).join(", ")}
                          </p>
                          <div
                            className={`flex items-center gap-1.5 mt-2 text-xs font-semibold ${
                              selectedFilm.completeness >= 100
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-amber-600 dark:text-amber-400"
                            }`}
                          >
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>
                              Kelengkapan data {selectedFilm.completeness}% ·{" "}
                              {selectedFilm.completeness >= 100
                                ? "Siap disubmit"
                                : "Lengkapi data di My Film disarankan"}
                            </span>
                          </div>
                        </div>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold border shrink-0 ${
                          selectedFilm.completeness >= 100
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60"
                            : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60"
                        }`}
                      >
                        {selectedFilm.status}
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                /* Tab Panel 2: Isi Manual - 4-step form identik dengan My Film -> Tambah Film */
                <div role="tabpanel">
                  <FilmFormWizard
                    mode="submit"
                    onSaveComplete={(film) => handleSubmitFromWizard(film)}
                    onCancel={() => {
                      setSubmitModalOpen(false);
                      setFeedbackError(null);
                    }}
                  />
                </div>
              )}
            </div>

            {/* Modal Footer (hanya untuk tab Ambil dari My Film; Isi Manual sudah punya action bar sendiri) */}
            {sourceTab === "myfilm" && (
              <div className="px-6 py-4 border-t border-border flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setSubmitModalOpen(false);
                    setFeedbackError(null);
                  }}
                  className="px-4 py-2 rounded-xl border border-border bg-background hover:bg-muted text-sm font-semibold text-foreground transition-colors"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSubmitFromMyFilm}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-semibold shadow-sm transition-colors"
                >
                  <Send className="w-4 h-4" />
                  Kirim Submission
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Tambah Slot */}
      <TambahSlotModal
        isOpen={slotModalOpen}
        onClose={() => setSlotModalOpen(false)}
        currentTotalSlots={2}
      />
    </div>
  );
}
