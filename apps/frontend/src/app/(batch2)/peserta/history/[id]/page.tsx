"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import {
  ArrowLeft,
  Building2,
  ClipboardCheck,
  ExternalLink,
  Film,
  Link2,
  Lock,
  Sparkles,
} from "lucide-react";
import {
  type PesertaSubmissionItem,
  type PesertaSubmissionLogEntry,
} from "@/lib/peserta-submissions";
import { usePortalAuthStore } from "@/lib/portal-auth-store";
import { cn } from "@/lib/utils";

export default function PesertaSubmissionDetailPage() {
  const params = useParams<{ id: string }>();
  const { user } = usePortalAuthStore();
  const pesertaName = user?.name || "-";
  const pesertaWhatsapp = user?.phone || "-";

  const [submission, setSubmission] = useState<PesertaSubmissionItem | null>(null);
  const [driveUrl, setDriveUrl] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/creator/submissions/history")
      .then((res) => {
        if (!Array.isArray(res.data)) return;
        const found = res.data.find((s: any) => String(s.id) === String(params?.id));
        if (!found) return;

        const formattedDate = new Date(found.submittedAt).toLocaleDateString("id-ID", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        });
        const statusLabel =
          found.curationPassed || found.status === "ACCEPTED" || found.status === "PUBLISHED"
            ? "Lolos Kurasi"
            : found.adminPassed
              ? "Lolos Administrasi"
              : found.status === "REJECTED"
                ? "Ditolak"
                : "Submitted";

        const logs: PesertaSubmissionLogEntry[] = Array.isArray(found.history) && found.history.length > 0
          ? found.history.map((h: any) => ({
              id: String(h.id),
              type: "submitted" as const,
              label: h.status,
              date: new Date(h.createdAt).toLocaleDateString("id-ID", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              }),
              description: h.note || "Pembaruan status pengajuan.",
            }))
          : [
              {
                id: `plog-${found.id}-sub`,
                type: "submitted" as const,
                label: "Submitted",
                date: formattedDate,
                description:
                  "Film berhasil disubmit dan otomatis masuk tahap penilaian kurasi festival.",
              },
            ];

        setSubmission({
          id: String(found.id),
          code: `PES-${new Date(found.submittedAt).getFullYear()}-${String(found.id).padStart(4, "0")}`,
          title: found.title,
          genre: found.genre || "Fiksi",
          durationMinutes: found.durationMinutes || 0,
          submittedDate: formattedDate,
          status: "submitted",
          statusLabel,
          completeness: 100,
          synopsis: found.synopsis || "",
          director: found.director || "-",
          fileName: found.gdriveUrl || "-",
          logs,
        });
        setDriveUrl(found.gdriveUrl || "");
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [params?.id]);

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <div className="w-9 h-9 border-4 border-peserta border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!submission) {
    return (
      <div className="bg-card border border-border rounded-2xl p-8 text-center space-y-4">
        <p className="text-base font-bold text-foreground">Data submission tidak ditemukan.</p>
        <Link
          href="/peserta/history"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-peserta hover:bg-peserta-dark text-white text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Kembali ke History</span>
        </Link>
      </div>
    );
  }

  const logs = submission.logs;
  const completeness = submission.completeness;

  const productionHouseName = user?.productionHouseName || "-";
  const productionHouseLogoUrl =
    user?.productionHouseLogoUrl || "/production-house-placeholder.png";

  const directors = submission.director && submission.director !== "-"
    ? [{ id: "dir-1", name: submission.director, photoUrl: "/production-house-placeholder.png" }]
    : [];

  const producers: { id: string; name: string; photoUrl: string }[] = [];
  const actors: { id: string; name: string; role: string; photoUrl: string }[] = [];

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
              {submission.genre} • {submission.submittedDate}
            </p>
          </div>
        </div>

        <div className="shrink-0">
          <span className="inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-semibold border bg-[#E6F0FA] text-peserta border-sky-200 dark:bg-peserta/20 dark:text-[#9AC0FF] dark:border-peserta/40">
            {submission.statusLabel}
          </span>
        </div>
      </section>

      {/* Kelengkapan Data & Peluang Penilaian */}
      <section
        aria-label="Kelengkapan Data Film"
        className="bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-sm space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-peserta" aria-hidden="true" />
            <h2 className="text-sm sm:text-base font-bold text-foreground">
              Kelengkapan Data Film
            </h2>
          </div>
          <span className="text-sm font-bold text-peserta tabular-nums">
            {completeness}%
          </span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-muted overflow-hidden">
          <div
            className="h-full rounded-full bg-peserta transition-all duration-300"
            style={{ width: `${Math.min(100, Math.max(0, completeness))}%` }}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Setiap film yang disubmit langsung masuk ke tahap penilaian kurasi. Semakin lengkap data yang Anda lengkapi, semakin besar peluang karya Anda memenangkan festival.
        </p>
      </section>

      {/* Dynamic Activity Log Timeline */}
      <section
        aria-label="Riwayat Status Submission"
        className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-5"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-foreground">
              Log Status Submission
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Riwayat tahapan kurasi film berjalan secara dinamis sesuai proses yang dilalui.
            </p>
          </div>
          <span className="text-xs font-semibold text-muted-foreground tabular-nums">
            {logs.length} tahap
          </span>
        </div>

        <ol className="relative space-y-0">
          {logs.map((entry, idx) => {
            const isLast = idx === logs.length - 1;
            return (
              <li key={entry.id} className="relative flex gap-4 pb-6 last:pb-0">
                {!isLast && (
                  <span
                    className="absolute left-[17px] top-9 bottom-0 w-0.5 bg-border"
                    aria-hidden="true"
                  />
                )}
                <div
                  className={cn(
                    "relative z-10 w-9 h-9 rounded-full flex items-center justify-center shrink-0 shadow-sm bg-peserta text-white",
                    isLast && "ring-4 ring-peserta/20"
                  )}
                >
                  <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
                </div>

                <div className="flex-1 min-w-0 pt-0.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-foreground">
                        {entry.label}
                      </span>
                      {isLast && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-muted text-foreground">
                          Status Saat Ini
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {entry.date}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                    {entry.description}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Detail Lengkap Informasi Film (Read-Only / Terkunci) */}
      <section className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-foreground">
              Detail Informasi Film
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Seluruh data film yang telah disubmit berstatus terkunci.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border bg-muted text-muted-foreground border-border">
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Terkunci</span>
          </span>
        </div>

        {/* Bagian 1: Informasi Film */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            1. Informasi Film
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-semibold text-foreground">Judul Film</label>
              <input
                type="text"
                disabled
                value={submission.title}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-muted/50 text-sm text-muted-foreground cursor-not-allowed"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Genre</label>
              <input
                type="text"
                disabled
                value={submission.genre}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-muted/50 text-sm text-muted-foreground cursor-not-allowed"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Tahun Produksi</label>
                <input
                  type="text"
                  disabled
                  value="2026"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-muted/50 text-sm text-muted-foreground cursor-not-allowed"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Durasi (Menit)</label>
                <input
                  type="text"
                  disabled
                  value={String(submission.durationMinutes)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-muted/50 text-sm text-muted-foreground cursor-not-allowed"
                />
              </div>
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-semibold text-foreground">Sinopsis</label>
              <textarea
                rows={3}
                disabled
                value={submission.synopsis}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-muted/50 text-sm text-muted-foreground cursor-not-allowed resize-none"
              />
            </div>
          </div>
        </div>

        {/* Bagian 2: Tim Produksi & Data Peserta */}
        <div className="space-y-5 border-t border-border pt-5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            2. Tim Produksi &amp; Data Peserta
          </h3>

          {/* Rumah Produksi */}
          <div className="rounded-xl border border-border bg-muted/30 p-4 flex items-center gap-3.5">
            {productionHouseLogoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={productionHouseLogoUrl}
                alt={productionHouseName}
                className="w-12 h-12 rounded-xl object-cover border border-border bg-background shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-xl border border-border bg-background flex items-center justify-center text-muted-foreground shrink-0">
                <Building2 className="w-5 h-5" aria-hidden="true" />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Rumah Produksi (dari Profil)
              </p>
              <p className="text-sm font-bold text-foreground truncate">
                {productionHouseName}
              </p>
            </div>
          </div>

          {/* Sutradara */}
          <div className="space-y-2.5">
            <span className="text-xs font-semibold text-foreground">Sutradara</span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {directors.map((dir) => (
                <div
                  key={dir.id}
                  className="flex items-center gap-3 p-3 rounded-xl border border-border bg-muted/20"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={dir.photoUrl}
                    alt={dir.name}
                    className="w-11 h-11 rounded-full object-cover border border-border shrink-0"
                  />
                  <span className="text-sm font-medium text-foreground truncate">
                    {dir.name}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Produser */}
          <div className="space-y-2.5">
            <span className="text-xs font-semibold text-foreground">Produser</span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {producers.map((prod) => (
                <div
                  key={prod.id}
                  className="flex items-center gap-3 p-3 rounded-xl border border-border bg-muted/20"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={prod.photoUrl}
                    alt={prod.name}
                    className="w-11 h-11 rounded-full object-cover border border-border shrink-0"
                  />
                  <span className="text-sm font-medium text-foreground truncate">
                    {prod.name}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Aktor / Pemeran */}
          <div className="space-y-2.5">
            <span className="text-xs font-semibold text-foreground">Aktor / Pemeran</span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {actors.map((actor) => (
                <div
                  key={actor.id}
                  className="flex items-center gap-3 p-3 rounded-xl border border-border bg-muted/20"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={actor.photoUrl}
                    alt={actor.name}
                    className="w-11 h-11 rounded-full object-cover border border-border shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {actor.name}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {actor.role}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Nama Peserta <span className="text-muted-foreground font-normal">(dari Profil)</span>
              </label>
              <input
                type="text"
                disabled
                value={pesertaName}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-muted/50 text-sm text-muted-foreground cursor-not-allowed"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                WhatsApp Peserta <span className="text-muted-foreground font-normal">(dari Profil)</span>
              </label>
              <input
                type="tel"
                disabled
                value={pesertaWhatsapp}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-muted/50 text-sm text-muted-foreground cursor-not-allowed"
              />
            </div>
          </div>
        </div>

        {/* Bagian 3: Berkas */}
        <div className="space-y-4 border-t border-border pt-5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            3. Berkas Film &amp; Poster
          </h3>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-foreground">
                  Tautan Google Drive (Film Full &amp; Trailer)
                </label>
                <a
                  href={driveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-peserta hover:underline"
                >
                  <span>Buka Drive</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
              <div className="relative">
                <Link2 className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input
                  type="url"
                  disabled
                  value={driveUrl}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-muted/50 text-sm text-muted-foreground cursor-not-allowed"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-foreground block">
                Poster Film
              </label>
              <div className="flex flex-col sm:flex-row items-start gap-4 rounded-2xl border border-border bg-muted/25 p-4">
                <div className="w-28 sm:w-32 aspect-[2/3] rounded-xl overflow-hidden border border-border bg-muted shrink-0 shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/production-house-placeholder.png"
                    alt={`Poster ${submission.title}`}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">
                    poster_resmi_film.jpg
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Format JPG / PNG · Rasio portrait 2:3
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
