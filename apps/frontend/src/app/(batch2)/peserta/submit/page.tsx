"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Film,
  Package,
  Send,
  Ticket,
  X,
} from "lucide-react";
import { FilmFormWizard } from "@/components/kontributor/FilmFormWizard";
import { PaymentProofUploadField } from "@/components/portal/PaymentProofUploadField";
import type { MyFilmItem } from "@/app/(batch2)/kontributor/my-film/page";
import { api } from "@/lib/api";
import { usePortalAuthStore } from "@/lib/portal-auth-store";
import { isMidtransTestAccount } from "@/lib/midtrans-snap";

type SubmitPageViewMode = "available" | "full";
type SubmitSourceTab = "myfilm" | "manual";

interface SubmittedSlotFilm {
  id: string;
  slotNumber: number;
  title: string;
  year: number;
  durationMinutes: number;
  genres: string[];
  submittedAt: string;
  statusLabel: "Submitted";
}

const MY_FILMS_STORAGE_KEY = "sinea_peserta_my_films_v1";

function getSlotStatusBadgeClass(_status: SubmittedSlotFilm["statusLabel"]): string {
  return "bg-[#E6F0FA] text-peserta border-sky-200 dark:bg-peserta/25 dark:text-[#9AC0FF] dark:border-peserta/40";
}

export default function PesertaSubmitPage() {
  const { user } = usePortalAuthStore();
  const isMidtransTester = isMidtransTestAccount(user?.email);
  const [viewMode, setViewMode] = useState<SubmitPageViewMode>("available");
  const [sourceTab, setSourceTab] = useState<SubmitSourceTab>("myfilm");
  const [submitModalOpen, setSubmitModalOpen] = useState(false);

  const [myFilms, setMyFilms] = useState<MyFilmItem[]>([]);
  const [selectedFilmId, setSelectedFilmId] = useState<string>("");

  const [existingSubmissions, setExistingSubmissions] = useState<SubmittedSlotFilm[]>([]);
  const [submittedSlot1, setSubmittedSlot1] =
    useState<SubmittedSlotFilm | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);
  const [myFilmPaymentProofName, setMyFilmPaymentProofName] = useState("");
  const [myFilmPaymentProofUrl, setMyFilmPaymentProofUrl] = useState("");
  const [uploadingMyFilmPaymentProof, setUploadingMyFilmPaymentProof] = useState(false);

  useEffect(() => {
    api
      .get("/creator/submissions/history")
      .then((res) => {
        if (!Array.isArray(res.data) || res.data.length === 0) return;
        const s = res.data[0];
        setExistingSubmissions([
          {
            id: String(s.id),
            slotNumber: 1,
            title: s.title,
            year: s.releaseYear || 2026,
            durationMinutes: s.durationMinutes || 0,
            genres: s.genre
              ? String(s.genre).split(",").map((g: string) => g.trim()).filter(Boolean)
              : ["Fiksi"],
            submittedAt: new Date(s.submittedAt).toLocaleDateString("id-ID", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            }),
            statusLabel: "Submitted",
          },
        ]);
      })
      .catch(() => {
        // ignore
      });
  }, []);

  useEffect(() => {
    api
      .get("/creator/my-films")
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          const mapped: MyFilmItem[] = res.data.map((f: any) => ({
            id: String(f.id),
            title: f.title,
            synopsis: f.synopsis || "",
            durationMinutes: f.durationMinutes || 0,
            genre: f.genre || "Fiksi",
            genres: f.genre ? String(f.genre).split(",").map((g: string) => g.trim()).filter(Boolean) : ["Fiksi"],
            year: f.releaseYear || 2026,
            completeness: 100,
            driveUrl: f.gdriveUrl || "",
            posterUrl: f.posterUrl || undefined,
            originalityDocUrl: f.originalityDocUrl || undefined,
            status: f.status === "SUBMITTED" ? "Sudah Disubmit" : "Draft",
          }));
          const submittable = mapped.filter((f) => f.status !== "Sudah Disubmit");
          const list = submittable.length > 0 ? submittable : mapped;
          setMyFilms(list);
          setSelectedFilmId(list[0].id);
          return;
        }
      })
      .catch(() => {
        // Fallback to localStorage below
      });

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

  const effectiveSlot1 = submittedSlot1 || existingSubmissions[0] || null;
  const isFullState = Boolean(effectiveSlot1);

  const handleModeSwitch = (mode: SubmitPageViewMode) => {
    setFeedbackError(null);
    setFeedbackSuccess(null);
    if (mode === "available") {
      setSubmittedSlot1(null);
    }
    setViewMode(mode);
  };

  const handleSubmitFromMyFilm = async () => {
    setFeedbackError(null);
    setFeedbackSuccess(null);

    if (!selectedFilm) {
      setFeedbackError("Pilih film dari bank data My Film terlebih dahulu.");
      return;
    }
    if (!isMidtransTester) {
      if (uploadingMyFilmPaymentProof) {
        setFeedbackError("Tunggu hingga unggahan bukti pembayaran selesai terlebih dahulu.");
        return;
      }
      if (!myFilmPaymentProofUrl || myFilmPaymentProofUrl.startsWith("blob:")) {
        setFeedbackError("Harap unggah bukti pembayaran terlebih dahulu sebelum mengirim submission.");
        return;
      }
    }

    const numericId = Number(selectedFilm.id);
    const resolvedProofUrl =
      myFilmPaymentProofUrl && !myFilmPaymentProofUrl.startsWith("blob:")
        ? myFilmPaymentProofUrl
        : undefined;
    const payload = Number.isFinite(numericId)
      ? {
          myFilmId: numericId,
          ...(resolvedProofUrl ? { paymentProofUrl: resolvedProofUrl } : {}),
        }
      : {
          title: selectedFilm.title,
          synopsis: selectedFilm.synopsis || "",
          durationMinutes: selectedFilm.durationMinutes,
          genre:
            selectedFilm.genres && selectedFilm.genres.length > 0
              ? selectedFilm.genres.join(", ")
              : selectedFilm.genre || "Fiksi",
          releaseYear: selectedFilm.year,
          gdriveUrl: selectedFilm.driveUrl || (selectedFilm as any).gdriveUrl || "",
          posterUrl: selectedFilm.posterUrl || undefined,
          originalityDocUrl: selectedFilm.originalityDocUrl || undefined,
          ...(resolvedProofUrl ? { paymentProofUrl: resolvedProofUrl } : {}),
          crewData: {
            directors: selectedFilm.directors || [],
            producers: selectedFilm.producers || [],
            actors: selectedFilm.actors || [],
            others: selectedFilm.others || [],
          },
        };

    try {
      await api.post("/creator/submissions", payload);
    } catch (err: any) {
      const msg = Array.isArray(err?.response?.data?.message)
        ? err.response.data.message[0]
        : err?.response?.data?.message;
      setFeedbackError(msg || "Gagal mengirim pengajuan film ke server. Pastikan Anda masih login dan coba lagi.");
      return;
    }

    const genres =
      selectedFilm.genres && selectedFilm.genres.length > 0
        ? selectedFilm.genres
        : [selectedFilm.genre || "Fiksi"];
    setSubmittedSlot1({
      id: `psub-${Date.now()}`,
      slotNumber: 1,
      title: selectedFilm.title,
      year: selectedFilm.year,
      durationMinutes: selectedFilm.durationMinutes,
      genres,
      submittedAt: "Baru saja",
      statusLabel: "Submitted",
    });
    setSubmitModalOpen(false);
    setMyFilmPaymentProofName("");
    setMyFilmPaymentProofUrl("");
    setViewMode("full");
    setFeedbackSuccess(
      `Film "${selectedFilm.title}" berhasil disubmit dan masuk antrean peninjauan.`
    );
  };

  const handleSubmitFromWizard = async (film: MyFilmItem) => {
    setFeedbackError(null);
    setFeedbackSuccess(null);
    const genres =
      film.genres && film.genres.length > 0
        ? film.genres
        : [film.genre || "Fiksi"];

    try {
      await api.post("/creator/submissions", {
        title: film.title,
        synopsis: film.synopsis || "",
        durationMinutes: film.durationMinutes,
        genre: genres.join(", "),
        releaseYear: film.year,
        gdriveUrl: film.driveUrl || (film as any).gdriveUrl || "",
        posterUrl: film.posterUrl || undefined,
        originalityDocUrl: film.originalityDocUrl || undefined,
        paymentProofUrl: film.paymentProofUrl || undefined,
        crewData: {
          directors: film.directors || [],
          producers: film.producers || [],
          actors: film.actors || [],
          others: film.others || [],
        },
      });
    } catch (err: any) {
      const msg = Array.isArray(err?.response?.data?.message)
        ? err.response.data.message[0]
        : err?.response?.data?.message;
      setFeedbackError(msg || "Gagal mengirim pengajuan film ke server. Pastikan Anda masih login dan coba lagi.");
      return;
    }

    setSubmittedSlot1({
      id: `psub-${Date.now()}`,
      slotNumber: 1,
      title: film.title,
      year: film.year,
      durationMinutes: film.durationMinutes,
      genres,
      submittedAt: "Baru saja",
      statusLabel: "Submitted",
    });
    setSubmitModalOpen(false);
    setMyFilmPaymentProofName("");
    setMyFilmPaymentProofUrl("");
    setViewMode("full");
    setFeedbackSuccess(
      `Film "${film.title}" berhasil disubmit dan masuk antrean peninjauan.`
    );
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-foreground">
            Submit Film
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Ajukan 1 karya film terbaik Anda untuk mengikuti seleksi festival.
          </p>
        </div>
      </div>

      {/* Feedback alerts */}
      {feedbackSuccess && (
        <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-sm font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{feedbackSuccess}</span>
        </div>
      )}

      {feedbackError && (
        <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-sm font-medium">
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{feedbackError}</span>
        </div>
      )}

      {/* Top "Kuota Film" Summary Card */}
          <section
            aria-label="Ringkasan Kuota Film"
            className="rounded-2xl p-6 bg-gradient-to-r from-peserta to-peserta-dark text-white shadow-[0_14px_28px_-8px_rgba(2,77,148,0.35)] flex flex-wrap items-center justify-between gap-6"
          >
            <div className="flex-1 min-w-[240px] flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <Ticket className="w-5 h-5" aria-hidden="true" />
                <h2 className="text-lg font-bold">Kuota Film Festival</h2>
              </div>
              <p className="text-sm sm:text-base text-white/95 tabular-nums">
                Kuota terpakai{" "}
                <strong>{isFullState ? "1 dari 1" : "0 dari 1"}</strong>
              </p>
              <div className="w-full max-w-md h-2.5 rounded-full bg-white/25 overflow-hidden mt-1">
                <div
                  className={`h-full rounded-full bg-white transition-all duration-300 ${
                    isFullState ? "w-full" : "w-0"
                  }`}
                />
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/15 text-white text-xs font-semibold border border-white/20 shrink-0">
              1 Film per Akun Peserta
            </span>
          </section>

          {/* STATE 2: SUDAH SUBMIT (1 dari 1 terpakai) */}
          {isFullState && effectiveSlot1 ? (
            <div className="flex flex-col gap-6">
              <article className="bg-card border border-border rounded-2xl p-6 shadow-sm flex flex-col gap-4 max-w-2xl">
                <div className="flex items-center justify-between pb-3 border-b border-border">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Slot 1 · Terisi
                  </span>
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${getSlotStatusBadgeClass(
                      effectiveSlot1.statusLabel
                    )}`}
                  >
                    {effectiveSlot1.statusLabel}
                  </span>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-16 h-24 rounded-xl bg-gradient-to-br from-peserta/15 to-sky-500/20 border border-border flex items-center justify-center shrink-0 text-peserta">
                    <Film className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-foreground truncate">
                      {effectiveSlot1.title}
                    </h3>
                    <p className="text-sm text-muted-foreground mt-1 tabular-nums">
                      {effectiveSlot1.year} · {effectiveSlot1.durationMinutes}{" "}
                      menit · {effectiveSlot1.genres.join(", ")}
                    </p>
                    <p className="text-xs text-muted-foreground mt-2">
                      Dikirim {effectiveSlot1.submittedAt}
                    </p>
                  </div>
                </div>
              </article>

              <section
                aria-label="Kuota Terpakai Penuh"
                className="bg-card border border-border rounded-2xl p-8 sm:p-10 shadow-sm flex flex-col items-center justify-center text-center gap-4"
              >
                <div className="w-14 h-14 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/60 text-peserta flex items-center justify-center">
                  <Package className="w-7 h-7" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-foreground">
                    Film Anda Sudah Diajukan
                  </h2>
                  <p className="text-sm text-muted-foreground max-w-md mt-1.5 leading-relaxed">
                    Kuota pengajuan peserta (1 dari 1) telah digunakan. Pantau
                    status verifikasi dan hasil seleksi melalui halaman History.
                  </p>
                </div>
                <Link
                  href="/peserta/history"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-peserta hover:bg-peserta-dark text-white text-sm font-semibold shadow-sm transition-colors"
                >
                  <span>Lihat History Submission</span>
                </Link>
              </section>
            </div>
          ) : (
            /* STATE 1: SLOT TERSEDIA (0 dari 1) */
            <article
              aria-label="Slot 1 Tersedia"
              className="bg-card border border-dashed border-peserta/40 rounded-2xl p-6 shadow-sm flex flex-col gap-4 max-w-2xl"
            >
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <span className="text-xs font-bold uppercase tracking-wider text-peserta">
                  Slot 1 · Tersedia
                </span>
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-muted text-muted-foreground border border-border">
                  Kosong
                </span>
              </div>

              <div className="min-h-[96px] flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-16 h-24 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-dashed border-peserta/35 flex items-center justify-center shrink-0 text-peserta">
                    <Film className="w-6 h-6" aria-hidden="true" />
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
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-peserta hover:bg-peserta-dark text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors shrink-0"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>Submit Film</span>
                </button>
              </div>
            </article>
          )}

      {/* Modal Submit Film (Ambil dari My Film / Isi Manual) */}
      {submitModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-film-peserta-modal-title"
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
                  id="submit-film-peserta-modal-title"
                  className="text-lg font-bold text-foreground"
                >
                  Submit Film Peserta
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
                <X className="w-4 h-4" aria-hidden="true" />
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
                      ? "bg-peserta text-white shadow-sm"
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
                      ? "bg-peserta text-white shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Isi Manual
                </button>
              </div>

              {feedbackError && (
                <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs sm:text-sm font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{feedbackError}</span>
                </div>
              )}

              {/* Tab Panel 1: Ambil dari My Film */}
              {sourceTab === "myfilm" ? (
                <div role="tabpanel" className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="select-my-film-peserta"
                      className="text-sm font-semibold text-foreground"
                    >
                      Pilih Film dari My Film
                    </label>
                    <select
                      id="select-my-film-peserta"
                      value={selectedFilmId}
                      onChange={(e) => setSelectedFilmId(e.target.value)}
                      className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-peserta/25 focus:border-peserta"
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
                        <div className="w-14 h-20 rounded-xl bg-gradient-to-br from-peserta/15 to-sky-500/20 border border-border flex items-center justify-center shrink-0 text-peserta">
                          <Film className="w-6 h-6" aria-hidden="true" />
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
                            <CheckCircle2
                              className="w-4 h-4 shrink-0"
                              aria-hidden="true"
                            />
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

                  {!isMidtransTester && (
                    <div className="rounded-xl border border-border bg-background/60 p-4 flex flex-col gap-3">
                      <div>
                        <h4 className="text-sm font-bold text-foreground">
                          Upload Bukti Pembayaran <span className="text-rose-500">*</span>
                        </h4>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Unggah bukti transfer pembayaran (JPG, PNG, WebP, atau PDF) sebelum mengirim submission.
                        </p>
                      </div>
                      <PaymentProofUploadField
                        variant="peserta"
                        fileName={myFilmPaymentProofName}
                        fileUrl={myFilmPaymentProofUrl}
                        uploading={uploadingMyFilmPaymentProof}
                        onUploadingChange={setUploadingMyFilmPaymentProof}
                        onChange={({ fileName, fileUrl }) => {
                          setMyFilmPaymentProofName(fileName);
                          setMyFilmPaymentProofUrl(fileUrl);
                        }}
                        onError={(msg) => setFeedbackError(msg)}
                      />
                    </div>
                  )}
                </div>
              ) : (
                /* Tab Panel 2: Isi Manual - 4-step form identik dengan My Film -> Tambah Film */
                <div role="tabpanel">
                  <FilmFormWizard
                    mode="submit"
                    variant="peserta"
                    storageKey={MY_FILMS_STORAGE_KEY}
                    agreementTitle="Form Agreement Peserta Festival Sinea"
                    onSaveComplete={(film) => handleSubmitFromWizard(film)}
                    onCancel={() => {
                      setSubmitModalOpen(false);
                      setFeedbackError(null);
                    }}
                  />
                </div>
              )}
            </div>

            {/* Modal Footer */}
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
                  disabled={uploadingMyFilmPaymentProof}
                  onClick={handleSubmitFromMyFilm}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-peserta hover:bg-peserta-dark text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-50"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>Kirim Submission</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
