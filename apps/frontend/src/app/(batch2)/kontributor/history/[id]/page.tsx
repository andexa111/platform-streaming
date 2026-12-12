"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ClipboardCheck,
  ExternalLink,
  Film,
  Link2,
  Lock,
  Pencil,
  PlayCircle,
  Send,
  UploadCloud,
} from "lucide-react";
import {
  SUBMISSION_HISTORY_ITEMS,
  type SubmissionStatus,
} from "@/lib/kontributor-submissions";
import { usePortalAuthStore } from "@/lib/portal-auth-store";
import { cn } from "@/lib/utils";

export default function KontributorSubmissionDetailPage() {
  const params = useParams<{ id: string }>();
  const { user } = usePortalAuthStore();
  const kontributorName = user?.name || "Dimas Pratama";
  const kontributorWhatsapp = "+62 812-3456-7890";

  const submission = useMemo(
    () =>
      SUBMISSION_HISTORY_ITEMS.find((item) => item.id === params?.id) ||
      SUBMISSION_HISTORY_ITEMS[0],
    [params?.id]
  );

  // Status lokal agar frontend/backend bisa simulasi: Verifikasi -> Perlu Revisi -> Ajukan Ulang -> Tayang
  const [status, setStatus] = useState<SubmissionStatus>(submission.status);
  const [resubmitNotice, setResubmitNotice] = useState<string | null>(null);

  // Semua informasi film (read-only saat Verifikasi/Tayang, langsung terbuka untuk edit saat Perlu Revisi)
  const [formData, setFormData] = useState({
    title: submission.title,
    genre: submission.genre,
    year: "2026",
    durationMinutes: String(submission.durationMinutes),
    language: "Bahasa Indonesia",
    synopsis: submission.synopsis,
    director: submission.director,
    productionHouse: "Sinea Indie Studio",
    actors: "Raka Pratama (Pemeran Utama), Nadia Putri (Pemeran Pendukung)",
    driveUrl: "https://drive.google.com/drive/folders/1sineaFilmFullAndTrailerDemo",
    posterFileName: "poster_resmi_film.jpg",
    posterPreviewUrl: "/production-house-placeholder.png",
  });
  const posterInputRef = useRef<HTMLInputElement | null>(null);

  const handlePosterChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setFormData((p) => ({
      ...p,
      posterFileName: file.name,
      posterPreviewUrl: objectUrl,
    }));
  };

  const isDiterima = status === "diterima";
  const isSubmitted = status === "submitted";
  const isRevisi = status === "revisi";
  const isEditable = isRevisi;

  const statusLabel = isDiterima
    ? "Diterima"
    : isRevisi
      ? "Revisi"
      : "Submitted";

  const revisionReason =
    submission.revisionNote?.reason ||
    "Audio dialog pada menit 04:12-05:30 mengalami distorsi dan folder Google Drive belum menyertakan file trailer. Silakan perbaiki lalu ajukan ulang.";

  const handleResubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEditable) return;
    setStatus("submitted");
    setResubmitNotice(
      "Revisi berhasil diajukan ulang. Status kembali ke Submitted untuk ditinjau admin dan data kembali terkunci."
    );
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Top Bar: Back + Simulasi Status untuk tim frontend/backend */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/kontributor/history"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:text-brand-dark transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Kembali ke History</span>
        </Link>

        <div className="flex flex-wrap items-center gap-1.5 px-3 py-1.5 rounded-xl bg-card border border-border/70 text-xs">
          <span className="text-muted-foreground font-medium mr-1">
            Simulasi Status:
          </span>
          {(
            [
              { id: "submitted", label: "Submitted" },
              { id: "revisi", label: "Revisi" },
              { id: "diterima", label: "Diterima" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setStatus(opt.id);
                setResubmitNotice(null);
              }}
              className={cn(
                "px-2.5 py-1 rounded-lg font-semibold transition-colors",
                status === opt.id
                  ? opt.id === "revisi"
                    ? "bg-amber-500 text-white"
                    : "bg-brand text-white"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Header Card */}
      <section className="bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-16 h-20 rounded-xl bg-gradient-to-br from-brand/15 to-sky-500/20 border border-border flex items-center justify-center shrink-0 text-brand">
            <Film className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-foreground">
                {formData.title}
              </h1>
              <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground border border-border tabular-nums shrink-0">
                {submission.code}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground tabular-nums">
              {formData.genre} • {submission.submittedDate}
            </p>
          </div>
        </div>

        <div className="shrink-0">
          <span
            className={cn(
              "inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-semibold border",
              isDiterima
                ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60"
                : isRevisi
                  ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60"
                  : "bg-[#E6F0FA] text-brand border-sky-200 dark:bg-brand/20 dark:text-[#9AC0FF] dark:border-brand/40"
            )}
          >
            {statusLabel}
          </span>
        </div>
      </section>

      {/* Non-Clickable 2-Step Horizontal Timeline: Submitted (+ Cabang Revisi) -> Diterima */}
      <section
        aria-label="Progres Submission"
        className="bg-card border border-border rounded-2xl p-6 shadow-sm"
      >
        <div className="max-w-2xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-0 items-start relative">
          {/* Step 1: Submitted (+ Cabang Revisi ke bawah saat status Revisi) */}
          <div className="flex flex-col items-center text-center relative">
            {isDiterima ? (
              <div
                className="hidden md:block absolute top-6 left-1/2 w-full h-1 bg-brand z-0"
                aria-hidden="true"
              />
            ) : (
              <div
                className="hidden md:block absolute top-6 left-1/2 w-full border-t-2 border-dashed border-border z-0"
                aria-hidden="true"
              />
            )}

            <div
              aria-current={isSubmitted || isRevisi ? "step" : undefined}
              className={cn(
                "relative z-10 rounded-full text-white flex items-center justify-center shadow-sm",
                isRevisi
                  ? "w-14 h-14 -mt-1 bg-amber-500 ring-4 ring-amber-500/20 shadow-[0_0_0_8px_rgba(245,158,11,0.12)]"
                  : isSubmitted
                    ? "w-14 h-14 -mt-1 bg-brand ring-4 ring-brand/20 shadow-[0_0_0_8px_rgba(2,77,148,0.12)]"
                    : "w-12 h-12 bg-brand"
              )}
            >
              {isRevisi ? (
                <AlertTriangle className="w-6 h-6" aria-hidden="true" />
              ) : isSubmitted ? (
                <ClipboardCheck className="w-6 h-6" aria-hidden="true" />
              ) : (
                <Check className="w-5 h-5" aria-hidden="true" />
              )}
            </div>
            <div className="mt-3 flex flex-col items-center gap-0.5">
              <span
                className={cn(
                  "text-sm font-bold",
                  isRevisi
                    ? "text-amber-600 dark:text-amber-400"
                    : isSubmitted
                      ? "text-brand"
                      : "text-foreground"
                )}
              >
                Submitted
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {submission.steps.submitted.date}
              </span>
              <span
                className={cn(
                  "text-[11px] font-semibold px-2.5 py-0.5 rounded-full mt-1",
                  isRevisi
                    ? "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
                    : "bg-sky-50 text-brand dark:bg-sky-950/50 dark:text-sky-300"
                )}
              >
                {isRevisi
                  ? "Diminta Revisi"
                  : isDiterima
                    ? "Selesai"
                    : "Ditinjau Admin"}
              </span>
            </div>

            {/* Cabang vertikal ke bawah saat status Revisi */}
            {isRevisi && (
              <div className="flex flex-col items-center mt-2">
                <div
                  className="w-0.5 h-6 bg-amber-400 dark:bg-amber-500/70"
                  aria-hidden="true"
                />
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-[11px] font-bold">
                  <Pencil className="w-3 h-3" aria-hidden="true" />
                  <span>Revisi Diminta Admin</span>
                </span>
              </div>
            )}
          </div>

          {/* Step 2: Diterima */}
          <div className="flex flex-col items-center text-center relative">
            <div
              aria-current={isDiterima ? "step" : undefined}
              className={cn(
                "relative z-10 rounded-full flex items-center justify-center",
                isDiterima
                  ? "w-14 h-14 -mt-1 bg-emerald-600 text-white ring-4 ring-emerald-500/20 shadow-[0_0_0_8px_rgba(16,185,129,0.12)]"
                  : "w-12 h-12 bg-muted text-muted-foreground"
              )}
            >
              <PlayCircle className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="mt-3 flex flex-col items-center gap-0.5">
              <span
                className={cn(
                  "text-sm font-bold",
                  isDiterima
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-muted-foreground"
                )}
              >
                Diterima
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {isDiterima ? submission.steps.diterima.date : "Menunggu Tinjauan"}
              </span>
              <span
                className={cn(
                  "text-[11px] font-semibold px-2.5 py-0.5 rounded-full mt-1",
                  isDiterima
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {isDiterima ? "Menunggu Tayang di Sinea" : "Menunggu"}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Catatan Admin (HANYA muncul saat status Perlu Revisi) */}
      {isRevisi && (
        <section
          aria-live="polite"
          className="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-300/80 dark:border-amber-700/70 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col gap-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-amber-900 dark:text-amber-100">
                  Catatan Revisi Admin
                </h2>
                <p className="text-xs text-amber-800/80 dark:text-amber-200/80">
                  Tim Verifikasi Sinea.id
                </p>
              </div>
            </div>
            <span className="text-xs font-medium text-amber-800/80 dark:text-amber-200/80 tabular-nums">
              {submission.revisionNote?.date || submission.steps.submitted.date}
            </span>
          </div>
          <p className="text-sm text-amber-950 dark:text-amber-100 leading-relaxed">
            {revisionReason}
          </p>
        </section>
      )}

      {resubmitNotice && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-5 py-3.5 text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2.5">
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{resubmitNotice}</span>
        </div>
      )}

      {/* Detail Lengkap Informasi Film (Terkunci saat Verifikasi/Tayang, Terbuka saat Revisi) */}
      <form
        onSubmit={handleResubmit}
        className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-foreground">
              Detail Informasi Film
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {isEditable
                ? "Seluruh form terbuka untuk diperbaiki sesuai catatan revisi admin."
                : "Seluruh data film terkunci selama proses verifikasi dan penayangan."}
            </p>
          </div>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border",
              isEditable
                ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60"
                : "bg-muted text-muted-foreground border-border"
            )}
          >
            {isEditable ? (
              <>
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Dapat Diedit</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Terkunci</span>
              </>
            )}
          </span>
        </div>

        {/* Bagian 1: Informasi Film */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            1. Informasi Film
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5 md:col-span-2">
              <label htmlFor="detail-title" className="text-xs font-semibold text-foreground">
                Judul Film
              </label>
              <input
                id="detail-title"
                type="text"
                disabled={!isEditable}
                value={formData.title}
                onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground disabled:bg-muted/50 disabled:text-muted-foreground disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="detail-genre" className="text-xs font-semibold text-foreground">
                Genre
              </label>
              <input
                id="detail-genre"
                type="text"
                disabled={!isEditable}
                value={formData.genre}
                onChange={(e) => setFormData((p) => ({ ...p, genre: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground disabled:bg-muted/50 disabled:text-muted-foreground disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="detail-year" className="text-xs font-semibold text-foreground">
                  Tahun Produksi
                </label>
                <input
                  id="detail-year"
                  type="text"
                  inputMode="numeric"
                  disabled={!isEditable}
                  value={formData.year}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, year: e.target.value.replace(/\D/g, "").slice(0, 4) }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground disabled:bg-muted/50 disabled:text-muted-foreground disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="detail-duration" className="text-xs font-semibold text-foreground">
                  Durasi (Menit)
                </label>
                <input
                  id="detail-duration"
                  type="text"
                  inputMode="numeric"
                  disabled={!isEditable}
                  value={formData.durationMinutes}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, durationMinutes: e.target.value.replace(/\D/g, "") }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground disabled:bg-muted/50 disabled:text-muted-foreground disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                />
              </div>
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label htmlFor="detail-language" className="text-xs font-semibold text-foreground">
                Bahasa
              </label>
              <input
                id="detail-language"
                type="text"
                disabled={!isEditable}
                value={formData.language}
                onChange={(e) => setFormData((p) => ({ ...p, language: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground disabled:bg-muted/50 disabled:text-muted-foreground disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label htmlFor="detail-synopsis" className="text-xs font-semibold text-foreground">
                Sinopsis
              </label>
              <textarea
                id="detail-synopsis"
                rows={3}
                disabled={!isEditable}
                value={formData.synopsis}
                onChange={(e) => setFormData((p) => ({ ...p, synopsis: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground disabled:bg-muted/50 disabled:text-muted-foreground disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand resize-y"
              />
            </div>
          </div>
        </div>

        {/* Bagian 2: Tim Produksi & Kontak Kontributor */}
        <div className="space-y-4 border-t border-border pt-5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            2. Tim Produksi &amp; Data Kontributor
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="detail-director" className="text-xs font-semibold text-foreground">
                Sutradara
              </label>
              <input
                id="detail-director"
                type="text"
                disabled={!isEditable}
                value={formData.director}
                onChange={(e) => setFormData((p) => ({ ...p, director: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground disabled:bg-muted/50 disabled:text-muted-foreground disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="detail-ph" className="text-xs font-semibold text-foreground">
                Production House / Komunitas
              </label>
              <input
                id="detail-ph"
                type="text"
                disabled={!isEditable}
                value={formData.productionHouse}
                onChange={(e) => setFormData((p) => ({ ...p, productionHouse: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground disabled:bg-muted/50 disabled:text-muted-foreground disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label htmlFor="detail-actors" className="text-xs font-semibold text-foreground">
                Daftar Pemeran / Aktor
              </label>
              <input
                id="detail-actors"
                type="text"
                disabled={!isEditable}
                value={formData.actors}
                onChange={(e) => setFormData((p) => ({ ...p, actors: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground disabled:bg-muted/50 disabled:text-muted-foreground disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="detail-kontributor-name" className="text-xs font-semibold text-foreground">
                Nama Kontributor <span className="text-muted-foreground font-normal">(dari Profil)</span>
              </label>
              <input
                id="detail-kontributor-name"
                type="text"
                disabled
                value={kontributorName}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-muted/50 text-sm text-muted-foreground cursor-not-allowed"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="detail-kontributor-wa" className="text-xs font-semibold text-foreground">
                WhatsApp Kontributor <span className="text-muted-foreground font-normal">(dari Profil)</span>
              </label>
              <input
                id="detail-kontributor-wa"
                type="tel"
                disabled
                value={kontributorWhatsapp}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-muted/50 text-sm text-muted-foreground cursor-not-allowed"
              />
            </div>
          </div>
        </div>

        {/* Bagian 3: Berkas (Link Google Drive Film Full & Trailer + Poster) */}
        <div className="space-y-4 border-t border-border pt-5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            3. Berkas Film &amp; Poster
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5 md:col-span-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="detail-drive" className="text-xs font-semibold text-foreground">
                  Tautan Google Drive (Film Full &amp; Trailer)
                </label>
                {formData.driveUrl && (
                  <a
                    href={formData.driveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                  >
                    <span>Buka Drive</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
              <div className="relative">
                <Link2 className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input
                  id="detail-drive"
                  type="url"
                  disabled={!isEditable}
                  value={formData.driveUrl}
                  onChange={(e) => setFormData((p) => ({ ...p, driveUrl: e.target.value }))}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground disabled:bg-muted/50 disabled:text-muted-foreground disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                />
              </div>
            </div>

            <div className="space-y-2 md:col-span-2">
              <label className="text-xs font-semibold text-foreground block">
                Poster Film
              </label>

              <div className="flex flex-col sm:flex-row items-start gap-4 rounded-2xl border border-border bg-muted/25 p-4">
                {/* Preview Poster */}
                <div className="w-28 sm:w-32 aspect-[2/3] rounded-xl overflow-hidden border border-border bg-muted shrink-0 shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={formData.posterPreviewUrl}
                    alt={`Poster ${formData.title}`}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Info & Upload Ganti Poster saat Revisi */}
                <div className="flex-1 min-w-0 flex flex-col justify-between gap-3 w-full">
                  <div>
                    <p className="text-sm font-semibold text-foreground truncate">
                      {formData.posterFileName}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Format JPG / PNG · Rasio portrait 2:3 (maks. 5 MB)
                    </p>
                  </div>

                  {isEditable && (
                    <>
                      <input
                        ref={posterInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handlePosterChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => posterInputRef.current?.click()}
                        className="border-2 border-dashed border-border hover:border-brand/60 rounded-xl p-4 bg-background hover:bg-sky-50/40 dark:hover:bg-sky-950/20 flex flex-col items-center justify-center text-center gap-1.5 transition-colors w-full"
                      >
                        <UploadCloud className="w-5 h-5 text-brand" aria-hidden="true" />
                        <span className="text-xs font-semibold text-foreground">
                          Klik untuk mengganti gambar poster
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          JPG atau PNG, maks. 5 MB
                        </span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tombol Ajukan Ulang (HANYA muncul saat status Perlu Revisi) */}
        {isEditable && (
          <div className="pt-4 border-t border-border flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-semibold shadow-sm transition-colors"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>Ajukan Ulang</span>
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
