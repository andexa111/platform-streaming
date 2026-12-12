"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Check,
  ClipboardCheck,
  ExternalLink,
  Film,
  Headset,
  PlayCircle,
  X,
} from "lucide-react";
import {
  PESERTA_SUBMISSION_ITEMS,
  type PesertaTimelineStepKey,
} from "@/lib/peserta-submissions";

export default function PesertaHistoryDetailPage() {
  const params = useParams<{ id: string }>();
  const submission = useMemo(
    () =>
      PESERTA_SUBMISSION_ITEMS.find((item) => item.id === params?.id) ||
      PESERTA_SUBMISSION_ITEMS[0],
    [params?.id]
  );

  const [selectedStep, setSelectedStep] = useState<PesertaTimelineStepKey>(
    submission.defaultNoteKey
  );

  const activeNote = submission.notes[selectedStep];
  const isAccepted = submission.status === "accepted";
  const isVerifikasi = submission.status === "diverifikasi";
  const isDitolak = submission.status === "ditolak";

  return (
    <div className="flex flex-col gap-6">
      {/* Back Link */}
      <div>
        <Link
          href="/peserta/history"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-peserta hover:text-peserta-dark transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Kembali ke History</span>
        </Link>
      </div>

      {/* Header Card */}
      <section className="bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-16 h-20 rounded-xl bg-gradient-to-br from-peserta/15 to-sky-500/20 border border-border flex items-center justify-center shrink-0 text-peserta">
            <Film className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-foreground">
                {submission.title}
              </h1>
              <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground border border-border tabular-nums shrink-0">
                {submission.code}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground tabular-nums">
              {submission.genre} • {submission.durationMinutes} menit •{" "}
              {submission.submittedDate}
            </p>
          </div>
        </div>

        <div className="shrink-0">
          <span
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
              isAccepted
                ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60"
                : isVerifikasi
                ? "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800/60"
                : "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60"
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isAccepted
                  ? "bg-emerald-500"
                  : isVerifikasi
                  ? "bg-violet-500"
                  : "bg-rose-500"
              }`}
              aria-hidden="true"
            />
            {submission.statusLabel}
          </span>
        </div>
      </section>

      {/* Horizontal 3-Step Timeline Card */}
      <section
        aria-label="Progres Submission"
        className="bg-card border border-border rounded-2xl p-6 shadow-sm"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-0 items-start relative">
          {/* Step 1: Submit */}
          <div className="flex flex-col items-center text-center relative">
            <div
              className="hidden md:block absolute top-6 left-1/2 w-full h-1 bg-peserta z-0"
              aria-hidden="true"
            />
            <button
              type="button"
              onClick={() => setSelectedStep("submit")}
              className={`relative z-10 w-12 h-12 rounded-full bg-peserta text-white flex items-center justify-center shadow-sm hover:bg-peserta-dark transition-transform ${
                selectedStep === "submit"
                  ? "ring-4 ring-peserta/25 scale-105"
                  : ""
              }`}
              aria-label="Lihat catatan tahap Submit"
            >
              <Check className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="mt-3 flex flex-col items-center gap-0.5">
              <span className="text-sm font-bold text-foreground">Submit</span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {submission.steps.submit.date}
              </span>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-sky-50 text-peserta dark:bg-sky-950/50 dark:text-sky-300 mt-1">
                {submission.steps.submit.stateLabel}
              </span>
            </div>
          </div>

          {/* Step 2: Verifikasi */}
          <div className="flex flex-col items-center text-center relative">
            {isVerifikasi ? (
              <div
                className="hidden md:block absolute top-6 left-1/2 w-full border-t-2 border-dashed border-border z-0"
                aria-hidden="true"
              />
            ) : (
              <div
                className={`hidden md:block absolute top-6 left-1/2 w-full h-1 z-0 ${
                  isDitolak ? "bg-rose-500" : "bg-peserta"
                }`}
                aria-hidden="true"
              />
            )}

            <button
              type="button"
              onClick={() => setSelectedStep("verifikasi")}
              aria-current={isVerifikasi ? "step" : undefined}
              className={`relative z-10 rounded-full bg-peserta text-white flex items-center justify-center shadow-sm hover:bg-peserta-dark transition-transform ${
                isVerifikasi
                  ? "w-14 h-14 -mt-1 ring-4 ring-peserta/20 shadow-[0_0_0_8px_rgba(2,77,148,0.12)]"
                  : "w-12 h-12"
              } ${selectedStep === "verifikasi" ? "scale-105" : ""}`}
              aria-label="Lihat catatan tahap Verifikasi"
            >
              {isVerifikasi ? (
                <ClipboardCheck className="w-6 h-6" aria-hidden="true" />
              ) : (
                <Check className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
            <div className="mt-3 flex flex-col items-center gap-0.5">
              <span
                className={`text-sm font-bold ${
                  isVerifikasi ? "text-peserta" : "text-foreground"
                }`}
              >
                Verifikasi
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {submission.steps.verifikasi.date}
              </span>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-sky-50 text-peserta dark:bg-sky-950/50 dark:text-sky-300 mt-1">
                {submission.steps.verifikasi.stateLabel}
              </span>
            </div>
          </div>

          {/* Step 3: Hasil Seleksi / Ditolak */}
          <div className="flex flex-col items-center text-center relative">
            <button
              type="button"
              onClick={() => setSelectedStep("hasil")}
              aria-current={!isVerifikasi ? "step" : undefined}
              className={`relative z-10 rounded-full flex items-center justify-center transition-transform ${
                isAccepted
                  ? "w-14 h-14 -mt-1 bg-peserta text-white ring-4 ring-peserta/20 shadow-[0_0_0_8px_rgba(2,77,148,0.12)] hover:bg-peserta-dark"
                  : isDitolak
                  ? "w-14 h-14 -mt-1 bg-rose-600 text-white ring-4 ring-rose-500/20 shadow-[0_0_0_8px_rgba(225,29,72,0.12)] hover:bg-rose-700"
                  : "w-12 h-12 bg-muted text-muted-foreground hover:bg-muted/80"
              } ${selectedStep === "hasil" ? "scale-105" : ""}`}
              aria-label="Lihat catatan tahap akhir"
            >
              {isDitolak ? (
                <X className="w-6 h-6" aria-hidden="true" />
              ) : (
                <PlayCircle className="w-6 h-6" aria-hidden="true" />
              )}
            </button>
            <div className="mt-3 flex flex-col items-center gap-0.5">
              <span
                className={`text-sm font-bold ${
                  isAccepted
                    ? "text-peserta"
                    : isDitolak
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-muted-foreground"
                }`}
              >
                Hasil Seleksi
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {submission.steps.hasil.date}
              </span>
              <span
                className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full mt-1 ${
                  isAccepted
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                    : isDitolak
                    ? "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {submission.steps.hasil.stateLabel}
              </span>
            </div>
          </div>
        </div>
        <p className="text-[11px] text-muted-foreground text-center mt-5">
          Klik salah satu tahap di atas untuk melihat catatan admin pada tahap
          tersebut.
        </p>
      </section>

      {/* Catatan Admin Card */}
      <section
        aria-live="polite"
        className="bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col gap-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                isDitolak && selectedStep === "hasil"
                  ? "bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400"
                  : "bg-sky-50 text-peserta dark:bg-sky-950/50 dark:text-sky-300"
              }`}
            >
              {isDitolak && selectedStep === "hasil" ? (
                <AlertTriangle className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Headset className="w-4 h-4" aria-hidden="true" />
              )}
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-foreground">
                Catatan Admin
              </h2>
              <p className="text-xs text-muted-foreground">
                {activeNote.author}
              </p>
            </div>
          </div>
          <span className="text-xs font-medium text-muted-foreground tabular-nums">
            {activeNote.date}
          </span>
        </div>

        <p
          className={`text-sm leading-relaxed rounded-xl p-4 ${
            isDitolak && selectedStep === "hasil"
              ? "bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-950/35 dark:text-rose-200 dark:border-rose-800/60"
              : "bg-muted/50 text-foreground border border-border/60"
          }`}
        >
          {activeNote.body}
        </p>
      </section>

      {/* Penghargaan Card */}
      {submission.hasAward && (
        <section className="bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-sm flex items-start gap-4">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-foreground">
                Penghargaan
              </h2>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60 text-xs font-semibold">
                <Award className="w-3.5 h-3.5" aria-hidden="true" />
                Lolos Seleksi Festival
              </span>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Selamat! Film Anda terpilih masuk seleksi resmi festival dan
              berpeluang diputar pada sesi screening khusus.
            </p>
          </div>
        </section>
      )}

      {/* Detail Film Card */}
      <section className="bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col gap-4">
        <h2 className="text-base sm:text-lg font-bold text-foreground">
          Detail Film
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {submission.synopsis}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-muted/50 border border-border/60 rounded-xl p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Sutradara
            </p>
            <p className="text-sm font-bold text-foreground mt-1">
              {submission.director}
            </p>
          </div>

          <div className="bg-muted/50 border border-border/60 rounded-xl p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">
                Berkas Film
              </p>
              <p className="text-sm font-semibold text-peserta truncate mt-1">
                {submission.fileName}
              </p>
            </div>
            <span
              title="Berkas terlampir"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-sky-50 text-peserta dark:bg-sky-950/50 dark:text-sky-300 shrink-0"
            >
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
