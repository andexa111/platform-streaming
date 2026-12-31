"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  Film,
  FolderOpen,
  Phone,
  Receipt,
  Users,
  X,
} from "lucide-react";
import {
  loadKontributorFilms,
  saveKontributorFilms,
  type AdminFilmReviewStatus,
  type KontributorFilmReviewItem,
} from "@/lib/admin-kontributor-store";
import { api, getMediaUrl } from "@/lib/api";
import { openProtectedDocument, openProtectedPdf } from "@/lib/pdf-viewer";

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

const COPYRIGHT_STATEMENTS = [
  "Karya film adalah karya orisinal dan tidak melanggar hak cipta pihak mana pun.",
  "Seluruh musik, efek suara, dan aset visual telah memiliki izin resmi atau lisensi yang sah.",
  "Film tidak mengandung unsur SARA, pornografi, ujaran kebencian, maupun konten melanggar hukum.",
  "Kontributor menyetujui Form Agreement penayangan non-eksklusif di platform Sinea.id.",
];

export default function AdminVerifikasiFilmDetailPage() {
  const params = useParams();
  const filmId = typeof params?.id === "string" ? params.id : "";

  const [allItems, setAllItems] = useState<KontributorFilmReviewItem[]>([]);
  const [film, setFilm] = useState<KontributorFilmReviewItem | null>(null);
  const [loaded, setLoaded] = useState(false);

  const [posterLightboxOpen, setPosterLightboxOpen] = useState(false);
  const [showRevisionBox, setShowRevisionBox] = useState(false);
  const [revisionNote, setRevisionNote] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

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
            director:
              Array.isArray(s.crewData?.directors) && s.crewData.directors.length > 0
                ? s.crewData.directors.map((d: any) => d.name).filter(Boolean).join(", ")
                : s.director || s.creator?.fullName || "-",
            directors: Array.isArray(s.crewData?.directors) ? s.crewData.directors : undefined,
            producers: Array.isArray(s.crewData?.producers) ? s.crewData.producers : undefined,
            productionHouse: s.creator?.phName || "-",
            actors: Array.isArray(s.crewData?.actors) ? s.crewData.actors : [],
            others: Array.isArray(s.crewData?.others) ? s.crewData.others : [],
            kontributorName: s.creator?.fullName || s.creator?.user?.name || "-",
            kontributorWhatsapp: s.creator?.phone || "-",
            posterUrl: s.posterUrl ? getMediaUrl(s.posterUrl) : "",
            posterFileName: s.posterUrl ? String(s.posterUrl).split("/").pop() || "Poster" : "Belum diunggah",
            gdriveLink: s.gdriveUrl || "",
            originalityDocUrl: s.originalityDocUrl || undefined,
            paymentProofUrl: s.paymentProofUrl || undefined,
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
          const foundApi = mapped.find((item) => item.id === filmId);
          if (foundApi) {
            setAllItems(mapped);
            setFilm(foundApi);
            setRevisionNote(foundApi.revisionNote || "");
            setLoaded(true);
            return;
          }
        }
        const list = loadKontributorFilms();
        setAllItems(list);
        const found = list.find((item) => item.id === filmId) || null;
        setFilm(found);
        setRevisionNote(found?.revisionNote || "");
        setLoaded(true);
      })
      .catch(() => {
        const list = loadKontributorFilms();
        setAllItems(list);
        const found = list.find((item) => item.id === filmId) || null;
        setFilm(found);
        setRevisionNote(found?.revisionNote || "");
        setLoaded(true);
      });
  }, [filmId]);

  useEffect(() => {
    if (!posterLightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPosterLightboxOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [posterLightboxOpen]);

  const nowWib = () =>
    new Date().toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }) + " WIB";

  const handleAcceptFilm = async () => {
    if (!film) return;
    if (/^\d+$/.test(film.id)) {
      try {
        await api.patch(`/admin/creator/submissions/${film.id}/review`, {
          action: "ACCEPT",
        });
      } catch (err: any) {
        const msg = Array.isArray(err?.response?.data?.message)
          ? err.response.data.message[0]
          : err?.response?.data?.message;
        alert(msg || "Gagal menerima film ke server. Silakan coba lagi.");
        return;
      }
    }
    const updatedItem: KontributorFilmReviewItem = {
      ...film,
      status: "diterima",
      revisionNote: undefined,
      reviewedAt: nowWib(),
    };
    const updatedList = allItems.map((i) =>
      i.id === film.id ? updatedItem : i
    );
    setAllItems(updatedList);
    setFilm(updatedItem);
    saveKontributorFilms(updatedList);
    setShowRevisionBox(false);
    setFeedback(
      `Film "${film.title}" telah diterima dan siap masuk antrean tayang di Sinea.id.`
    );
  };

  const handleRequestRevision = async () => {
    if (!film || !revisionNote.trim()) return;
    if (/^\d+$/.test(film.id)) {
      try {
        await api.patch(`/admin/creator/submissions/${film.id}/review`, {
          action: "REVISION_REQUIRED",
          note: revisionNote.trim(),
        });
      } catch (err: any) {
        const msg = Array.isArray(err?.response?.data?.message)
          ? err.response.data.message[0]
          : err?.response?.data?.message;
        alert(msg || "Gagal mengirim permintaan revisi ke server. Silakan coba lagi.");
        return;
      }
    }
    const updatedItem: KontributorFilmReviewItem = {
      ...film,
      status: "revisi",
      revisionNote: revisionNote.trim(),
      reviewedAt: nowWib(),
    };
    const updatedList = allItems.map((i) =>
      i.id === film.id ? updatedItem : i
    );
    setAllItems(updatedList);
    setFilm(updatedItem);
    saveKontributorFilms(updatedList);
    setShowRevisionBox(false);
    setFeedback(
      `Permintaan revisi untuk "${film.title}" berhasil dikirim ke kontributor.`
    );
  };

  if (!loaded) {
    return (
      <div className="py-20 flex justify-center">
        <div className="w-9 h-9 border-4 border-brand border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!film) {
    return (
      <div className="bg-card border border-border rounded-2xl p-8 text-center space-y-4">
        <p className="text-base font-bold text-foreground">
          Data film tidak ditemukan.
        </p>
        <Link
          href="/admin/verifikasi-film"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Daftar Film</span>
        </Link>
      </div>
    );
  }

  const meta = STATUS_META[film.status];

  return (
    <div className="flex flex-col gap-6 pb-10">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <Link
            href="/admin/verifikasi-film"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-brand transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Verifikasi Film</span>
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-foreground">
              {film.title}
            </h1>
            <span
              className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${meta.badgeClass}`}
            >
              {meta.label}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {film.code} · Dikirim {film.submittedAt}
            {film.reviewedAt ? ` · Terakhir ditinjau ${film.reviewedAt}` : ""}
          </p>
        </div>

        {/* Quick Decision Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-center">
          {film.status === "diterima" ? (
            <Link
              href={`/admin/movies/add?submissionId=${encodeURIComponent(film.id)}`}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-semibold shadow-sm transition-colors"
            >
              <span>Upload Video &amp; Tayangkan ke Katalog</span>
              <ExternalLink className="w-4 h-4" />
            </Link>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setShowRevisionBox((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold shadow-sm transition-colors"
              >
                <AlertTriangle className="w-4 h-4" />
                <span>Minta Revisi</span>
              </button>
              <button
                type="button"
                onClick={handleAcceptFilm}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Terima Film</span>
              </button>
            </>
          )}
        </div>
      </div>

      {feedback && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-sm font-medium">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 rounded-lg hover:bg-emerald-500/15"
            aria-label="Tutup notifikasi"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Form Catatan Revisi (muncul saat klik Minta Revisi) */}
      {showRevisionBox && film.status !== "diterima" && (
        <section className="rounded-2xl border border-amber-300 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/25 p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="detail-revision-note"
              className="text-sm font-bold text-foreground"
            >
              Catatan Revisi untuk Kontributor (Wajib Diisi)
            </label>
            <button
              type="button"
              onClick={() => setShowRevisionBox(false)}
              className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
              aria-label="Tutup form revisi"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <textarea
            id="detail-revision-note"
            rows={3}
            value={revisionNote}
            onChange={(e) => setRevisionNote(e.target.value)}
            placeholder="Jelaskan data atau berkas yang kurang agar kontributor bisa segera memperbaiki..."
            className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-amber-500/25 focus:border-amber-500"
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={!revisionNote.trim()}
              onClick={handleRequestRevision}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <AlertTriangle className="w-4 h-4" />
              <span>Kirim Permintaan Revisi</span>
            </button>
          </div>
        </section>
      )}

      {/* Catatan Revisi Aktif */}
      {film.status === "revisi" && film.revisionNote && !showRevisionBox && (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/30 p-4 text-xs sm:text-sm text-amber-800 dark:text-amber-300">
          <p className="font-bold">Catatan Revisi Terakhir:</p>
          <p className="mt-1 leading-relaxed">{film.revisionNote}</p>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Poster + Berkas Drive */}
        <div className="lg:col-span-4 flex flex-col gap-5">
          {/* Poster Card */}
          <section className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-foreground">Poster Film</h2>
              <span className="text-[11px] text-muted-foreground truncate max-w-[160px]">
                {film.posterFileName}
              </span>
            </div>

            {film.posterUrl ? (
              <button
                type="button"
                onClick={() => setPosterLightboxOpen(true)}
                aria-label={`Lihat poster ${film.title}`}
                className="group block w-full rounded-2xl overflow-hidden border border-border bg-muted/40 aspect-[2/3] cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-brand/40"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={film.posterUrl}
                  alt={`Poster ${film.title}`}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </button>
            ) : (
              <div className="w-full rounded-2xl border border-dashed border-border bg-muted/30 aspect-[2/3] flex flex-col items-center justify-center gap-2 text-center p-4">
                <Film className="w-10 h-10 text-muted-foreground/50" />
                <p className="text-xs font-semibold text-muted-foreground">
                  Poster belum diunggah
                </p>
              </div>
            )}
          </section>

          {/* Tautan Google Drive */}
          <section className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#E6F0FA] dark:bg-brand/25 text-brand dark:text-[#9AC0FF] flex items-center justify-center shrink-0">
                <FolderOpen className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-foreground">
                  Berkas Google Drive
                </h2>
                <p className="text-[11px] text-muted-foreground">
                  Berisi Film Full &amp; Trailer
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-muted/40 border border-border p-3 text-xs text-muted-foreground break-all">
              {film.gdriveLink}
            </div>

            <a
              href={film.gdriveLink}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-semibold shadow-sm transition-colors"
            >
              <span>Buka Google Drive</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </section>

          {/* Surat Orisinalitas (PDF) */}
          <section className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#E6F0FA] dark:bg-brand/25 text-brand dark:text-[#9AC0FF] flex items-center justify-center shrink-0">
                <FileCheck2 className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-foreground">
                  Surat Orisinalitas Karya
                </h2>
                <p className="text-[11px] text-muted-foreground">
                  Dokumen Pernyataan Orisinalitas (PDF)
                </p>
              </div>
            </div>

            {film.originalityDocUrl ? (
              <button
                type="button"
                onClick={() =>
                  openProtectedPdf(
                    `/admin/creator/submissions/${film.id}/originality-doc`,
                    film.originalityDocUrl
                  )
                }
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-semibold shadow-sm transition-colors"
              >
                <span>Buka Surat Orisinalitas (PDF)</span>
                <ExternalLink className="w-4 h-4" />
              </button>
            ) : (
              <div className="rounded-xl bg-muted/40 border border-border p-3 text-xs text-muted-foreground">
                Kontributor belum mengunggah surat orisinalitas.
              </div>
            )}
          </section>

          {/* Bukti Pembayaran */}
          <section className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Receipt className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-foreground">
                  Bukti Pembayaran
                </h2>
                <p className="text-[11px] text-muted-foreground">
                  Bukti transfer pembayaran submission
                </p>
              </div>
            </div>

            {film.paymentProofUrl ? (
              <button
                type="button"
                onClick={() =>
                  openProtectedDocument(
                    `/admin/creator/submissions/${film.id}/payment-proof`,
                    film.paymentProofUrl
                  )
                }
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition-colors"
              >
                <span>Buka Bukti Pembayaran</span>
                <ExternalLink className="w-4 h-4" />
              </button>
            ) : (
              <div className="rounded-xl bg-muted/40 border border-border p-3 text-xs text-muted-foreground">
                Kontributor belum mengunggah bukti pembayaran.
              </div>
            )}
          </section>
        </div>

        {/* Right Column: 3 Form-Synced Sections */}
        <div className="lg:col-span-8 flex flex-col gap-5">
          {/* 1. Informasi Film */}
          <section className="bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-border">
              <Film className="w-4 h-4 text-brand" />
              <h2 className="text-base font-bold text-foreground">
                1. Informasi Film
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Judul Film
                </p>
                <p className="font-bold text-foreground mt-1">{film.title}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Genre Film
                </p>
                <p className="font-semibold text-foreground mt-1">
                  {film.genre}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Durasi
                </p>
                <p className="font-semibold text-foreground mt-1 tabular-nums">
                  {film.durationMinutes} menit
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Tahun Produksi
                </p>
                <p className="font-semibold text-foreground mt-1 tabular-nums">
                  {film.year}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Bahasa Utama
                </p>
                <p className="font-semibold text-foreground mt-1">
                  {film.language}
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-border/70">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Sinopsis
              </p>
              <p className="text-sm text-foreground/90 leading-relaxed mt-1.5 whitespace-pre-line">
                {film.synopsis}
              </p>
            </div>
          </section>

          {/* 2. Tim Produksi & Kontributor */}
          <section className="bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-border">
              <Users className="w-4 h-4 text-brand" />
              <h2 className="text-base font-bold text-foreground">
                2. Tim Produksi &amp; Kontributor
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Sutradara
                </p>
                <p className="font-semibold text-foreground mt-1">
                  {film.director}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Rumah Produksi / Komunitas
                </p>
                <p className="font-semibold text-foreground mt-1">
                  {film.productionHouse}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Nama Kontributor
                </p>
                <p className="font-semibold text-foreground mt-1">
                  {film.kontributorName}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  WhatsApp Kontributor
                </p>
                <a
                  href={`https://wa.me/${film.kontributorWhatsapp.replace(
                    /^0/,
                    "62"
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-semibold text-brand hover:underline mt-1 tabular-nums"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>{film.kontributorWhatsapp}</span>
                </a>
              </div>
            </div>

            <div className="pt-3 border-t border-border/70 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Daftar Pemeran &amp; Peran
              </p>
              {film.actors && film.actors.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {film.actors.map((actor, idx) => (
                    <div
                      key={`${actor.name}-${idx}`}
                      className="rounded-xl border border-border bg-muted/30 px-3.5 py-2.5"
                    >
                      <p className="text-sm font-semibold text-foreground">
                        {actor.name}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {actor.role}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Tidak ada data pemeran yang dicantumkan.
                </p>
              )}
            </div>

            {film.producers && film.producers.length > 0 && (
              <div className="pt-3 border-t border-border/70 space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Produser ({film.producers.length})
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {film.producers.map((p, idx) => (
                    <div
                      key={`${p.name}-${idx}`}
                      className="rounded-xl bg-muted/40 border border-border/70 px-3.5 py-2.5 text-sm font-semibold text-foreground"
                    >
                      {p.name}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {film.others && film.others.length > 0 && (
              <div className="pt-3 border-t border-border/70 space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Tim / Crew Lainnya ({film.others.length})
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {film.others.map((o, idx) => (
                    <div
                      key={`${o.name}-${idx}`}
                      className="rounded-xl bg-muted/40 border border-border/70 px-3.5 py-2.5"
                    >
                      <p className="text-sm font-semibold text-foreground">
                        {o.name}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {o.role || "Crew"}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* 3. Pernyataan & Agreement */}
          <section className="bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-brand" />
                <h2 className="text-base font-bold text-foreground">
                  3. Pernyataan Hak Cipta &amp; Persetujuan
                </h2>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60">
                {film.agreementAccepted ? "Disetujui" : "Belum Disetujui"}
              </span>
            </div>

            <ul className="space-y-2">
              {COPYRIGHT_STATEMENTS.map((stmt) => (
                <li
                  key={stmt}
                  className="flex items-start gap-2.5 text-xs sm:text-sm text-muted-foreground"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>{stmt}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      {/* Lightbox Floating Full Preview Poster */}
      {posterLightboxOpen && film.posterUrl && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 sm:p-8 animate-in fade-in duration-200"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview penuh poster ${film.title}`}
          onClick={() => setPosterLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setPosterLightboxOpen(false)}
            aria-label="Tutup preview poster"
            className="fixed top-4 right-4 sm:top-6 sm:right-6 inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/20 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div
            className="relative max-w-4xl w-full max-h-[88vh] flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={film.posterUrl}
              alt={`Poster ${film.title}`}
              className="max-h-[82vh] w-auto max-w-full rounded-2xl object-contain shadow-2xl border border-white/15 bg-black/40"
            />
            <p className="text-xs sm:text-sm text-white/85 font-medium">
              {film.title} · {film.posterFileName}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
