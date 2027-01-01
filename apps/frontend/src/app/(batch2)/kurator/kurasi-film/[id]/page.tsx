"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FileText,
  Film,
  FolderOpen,
  Lock,
  Phone,
  Receipt,
  ShieldCheck,
  Star,
  Users,
  X,
  XCircle,
} from "lucide-react";
import {
  KURATOR_ACCOUNTS,
  KURATOR_STATE_EVENT,
  STAR_LABELS,
  canKuratorVerifyAdmin,
  getActiveKuratorId,
  isFilmVotingComplete,
  loadKuratorFilms,
  mapAssessmentsToRatings,
  resolveKuratorAccount,
  saveKuratorFilms,
  type KuratorFilmItem,
} from "@/lib/kurator-store";
import { usePortalAuthStore } from "@/lib/portal-auth-store";
import { api, getMediaUrl } from "@/lib/api";
import { openProtectedDocument, openProtectedPdf } from "@/lib/pdf-viewer";

export default function KuratorFilmDetailPage() {
  const params = useParams();
  const filmId = typeof params?.id === "string" ? params.id : "";
  const { user } = usePortalAuthStore();

  const [activeKuratorId, setActiveKuratorId] = useState(KURATOR_ACCOUNTS[0].id);
  const [allFilms, setAllFilms] = useState<KuratorFilmItem[]>([]);
  const [film, setFilm] = useState<KuratorFilmItem | null>(null);
  const [loaded, setLoaded] = useState(false);

  // Rating Form State (for active curator)
  const [selectedStars, setSelectedStars] = useState<number>(0);
  const [hoverStars, setHoverStars] = useState<number>(0);
  const [note, setNote] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [posterLightboxOpen, setPosterLightboxOpen] = useState(false);
  const [submittingAction, setSubmittingAction] = useState(false);
  const [decisionNote, setDecisionNote] = useState("");

  useEffect(() => {
    const resolveCurrentId = () =>
      resolveKuratorAccount(user?.email, getActiveKuratorId()).id;

    const sync = () => {
      const activeId = resolveCurrentId();
      const list = loadKuratorFilms();
      const found = list.find((item) => item.id === filmId) || null;
      setActiveKuratorId(activeId);
      setAllFilms(list);
      setFilm(found);

      const myExisting = found?.ratings.find((r) => r.kuratorId === activeId);
      setSelectedStars(myExisting?.stars || 0);
      setNote(myExisting?.note || "");
      setLoaded(true);
    };

    api
      .get("/curator/submissions")
      .then((res) => {
        if (!Array.isArray(res.data) || res.data.length === 0) {
          sync();
          return;
        }
        const activeId = resolveCurrentId();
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
            director:
              Array.isArray(s.crewData?.directors) && s.crewData.directors.length > 0
                ? s.crewData.directors.map((d: any) => d.name).filter(Boolean).join(", ")
                : s.director || s.creator?.fullName || "-",
            productionHouse: s.creator?.phName || s.creator?.schoolName || "-",
            actors: [
              ...(Array.isArray(s.crewData?.actors) ? s.crewData.actors : []),
              ...(Array.isArray(s.crewData?.others) ? s.crewData.others : []),
            ],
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
            ratings: mapAssessmentsToRatings(assessments),
            adminPassed: Boolean(s.adminPassed),
            curationPassed: Boolean(s.curationPassed),
            finalDecision: s.curationPassed
              ? "lolos"
              : s.status === "REJECTED"
                ? "tidak_lolos"
                : "pending",
          };
        });
        const foundApi = mapped.find((item) => item.id === filmId);
        if (foundApi) {
          setActiveKuratorId(activeId);
          setAllFilms(mapped);
          setFilm(foundApi);
          const myExisting = foundApi.ratings.find((r) => r.kuratorId === activeId);
          setSelectedStars(myExisting?.stars || 0);
          setNote(myExisting?.note || "");
          setLoaded(true);
          return;
        }
        sync();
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
  }, [filmId, user?.email]);

  useEffect(() => {
    if (!posterLightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPosterLightboxOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [posterLightboxOpen]);

  const currentKurator = resolveKuratorAccount(user?.email, activeKuratorId);
  const canVerifyAdmin = canKuratorVerifyAdmin(
    user?.email,
    activeKuratorId,
    user?.role
  );

  const nowWib = () =>
    new Date().toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }) + " WIB";

  const handleSaveRating = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!film || selectedStars < 1 || selectedStars > 5) return;

    if (/^\d+$/.test(film.id)) {
      const predicate =
        selectedStars >= 5
          ? "baik_sekali"
          : selectedStars === 4
            ? "baik"
            : selectedStars === 3
              ? "cukup"
              : "kurang_baik";
      try {
        await api.post(`/curator/submissions/${film.id}/assess`, {
          predicate,
          score: selectedStars * 20,
          notes: note.trim() || undefined,
        });
      } catch {
        // Fallback to local preview state
      }
    }

    const newRating = {
      kuratorId: activeKuratorId,
      stars: selectedStars as 1 | 2 | 3 | 4 | 5,
      note: note.trim(),
      ratedAt: nowWib(),
    };

    const existingIndex = film.ratings.findIndex(
      (r) => r.kuratorId === activeKuratorId
    );
    const updatedRatings =
      existingIndex >= 0
        ? film.ratings.map((r, idx) => (idx === existingIndex ? newRating : r))
        : [...film.ratings, newRating];

    const updatedFilm: KuratorFilmItem = {
      ...film,
      ratings: updatedRatings,
    };

    const updatedList = allFilms.map((item) =>
      item.id === film.id ? updatedFilm : item
    );

    setAllFilms(updatedList);
    setFilm(updatedFilm);
    saveKuratorFilms(updatedList);

    const completeNow = isFilmVotingComplete(updatedFilm);
    setFeedback(
      completeNow
        ? `Penilaian ${selectedStars} bintang (${STAR_LABELS[selectedStars]}) disimpan. Seluruh ${KURATOR_ACCOUNTS.length}/${KURATOR_ACCOUNTS.length} kurator telah menilai sehingga keputusan akhir Kurator 1 (Melly) kini terbuka.`
        : `Penilaian ${selectedStars} bintang (${STAR_LABELS[selectedStars]}) berhasil disimpan untuk ${currentKurator.roleLabel}.`
    );
  };

  const handlePassAdministration = async () => {
    if (!film || film.adminPassed) return;
    setSubmittingAction(true);
    try {
      if (/^\d+$/.test(film.id)) {
        await api.post(`/curator/submissions/${film.id}/pass-admin`);
      }
      const updatedFilm: KuratorFilmItem = {
        ...film,
        adminPassed: true,
      };
      const updatedList = allFilms.map((item) =>
        item.id === film.id ? updatedFilm : item
      );
      setAllFilms(updatedList);
      setFilm(updatedFilm);
      saveKuratorFilms(updatedList);
      setFeedback(
        `Film "${film.title}" dinyatakan Lolos Administrasi dan siap dinilai pada tahap kurasi (serta siap diupload Admin Sinea ke section Film dalam Masa Kurasi).`
      );
    } catch (err: any) {
      setFeedback(
        err?.response?.data?.message || "Gagal menetapkan Lolos Administrasi."
      );
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleApproveCuration = async () => {
    if (!film || !film.adminPassed || !isFilmVotingComplete(film)) return;
    if (film.curationPassed || film.finalDecision !== "pending") return;

    setSubmittingAction(true);
    try {
      if (/^\d+$/.test(film.id)) {
        await api.post(`/curator/submissions/${film.id}/approve-curation`);
      }
      const updatedFilm: KuratorFilmItem = {
        ...film,
        curationPassed: true,
        finalDecision: "lolos",
      };
      const updatedList = allFilms.map((item) =>
        item.id === film.id ? updatedFilm : item
      );
      setAllFilms(updatedList);
      setFilm(updatedList.find((item) => item.id === film.id) || updatedFilm);
      saveKuratorFilms(updatedList);
      setFeedback(
        `Film "${film.title}" resmi dipastikan Lolos Kurasi oleh Kurator 1 (Melly).`
      );
    } catch (err: any) {
      setFeedback(
        err?.response?.data?.message || "Gagal menyetujui kelolosan kurasi."
      );
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleRejectCuration = async () => {
    if (!film || !film.adminPassed || !isFilmVotingComplete(film)) return;
    if (film.curationPassed || film.finalDecision !== "pending") return;

    setSubmittingAction(true);
    try {
      if (/^\d+$/.test(film.id)) {
        await api.post(`/curator/submissions/${film.id}/reject-curation`, {
          note: decisionNote.trim() || undefined,
        });
      }
      const updatedFilm: KuratorFilmItem = {
        ...film,
        curationPassed: false,
        finalDecision: "tidak_lolos",
      };
      const updatedList = allFilms.map((item) =>
        item.id === film.id ? updatedFilm : item
      );
      setAllFilms(updatedList);
      setFilm(updatedList.find((item) => item.id === film.id) || updatedFilm);
      saveKuratorFilms(updatedList);
      setFeedback(
        `Film "${film.title}" ditetapkan Tidak Lolos Kurasi oleh Kurator 1 (Melly).`
      );
    } catch (err: any) {
      setFeedback(
        err?.response?.data?.message || "Gagal menetapkan penolakan kurasi."
      );
    } finally {
      setSubmittingAction(false);
    }
  };

  if (!loaded) {
    return (
      <div className="py-20 flex justify-center">
        <div
          aria-label="Memuat detail film"
          className="w-9 h-9 border-4 border-peserta border-t-transparent rounded-full animate-spin"
        />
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
          href="/kurator/kurasi-film"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-peserta hover:bg-peserta-dark text-white text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Kembali ke Kurasi Film</span>
        </Link>
      </div>
    );
  }

  const myRating = film.ratings.find((r) => r.kuratorId === activeKuratorId);
  const votingComplete = isFilmVotingComplete(film);
  const activeStarDisplay = hoverStars || selectedStars;

  return (
    <div className="flex flex-col gap-6 pb-10">
      {/* Header */}
      <div className="space-y-2">
        <Link
          href="/kurator/kurasi-film"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-peserta dark:hover:text-sky-300 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Kembali ke Kurasi Film</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-foreground">
            {film.title}
          </h1>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-peserta/10 text-peserta dark:text-sky-200 border border-peserta/25">
            Jalur {film.track === "pelajar" ? "Pelajar" : "Umum"}
          </span>
          {!film.adminPassed ? (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60">
              Tahap 1: Cek Administrasi
            </span>
          ) : film.curationPassed || film.finalDecision === "lolos" ? (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60">
              Lolos Kurasi
            </span>
          ) : film.finalDecision === "tidak_lolos" ? (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60">
              Tidak Lolos Kurasi
            </span>
          ) : (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-50 text-peserta border border-sky-200 dark:bg-peserta/20 dark:text-sky-200 dark:border-peserta/40">
              Lolos Administrasi · Kurasi On Progress
            </span>
          )}
        </div>

        <p className="text-xs sm:text-sm text-muted-foreground">
          {film.code} · {film.genre} · {film.durationMinutes} menit · Dikirim{" "}
          {film.submittedAt}
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-sm font-medium"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{feedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 rounded-lg hover:bg-emerald-500/15"
            aria-label="Tutup notifikasi"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Main 2-Column Editorial Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Film Content & Drive Link (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Poster + Drive Link Card */}
          <section className="bg-card border border-border rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row gap-5 items-start">
            {film.posterUrl ? (
              <button
                type="button"
                onClick={() => setPosterLightboxOpen(true)}
                aria-label={`Lihat poster penuh ${film.title}`}
                className="group w-36 sm:w-40 shrink-0 rounded-xl overflow-hidden border border-border bg-muted aspect-[2/3] cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-peserta"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={film.posterUrl}
                  alt={`Poster ${film.title}`}
                  className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                />
              </button>
            ) : (
              <div className="w-36 sm:w-40 shrink-0 rounded-xl border border-dashed border-border bg-muted/30 aspect-[2/3] flex flex-col items-center justify-center gap-1.5 text-center p-3">
                <Film className="w-7 h-7 text-muted-foreground/50" />
                <p className="text-[11px] font-semibold text-muted-foreground">
                  Poster belum diunggah
                </p>
              </div>
            )}

            <div className="flex-1 min-w-0 space-y-4 w-full">
              <div>
                <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <Film className="w-4 h-4 text-peserta dark:text-sky-300" aria-hidden="true" />
                  <span>Sinopsis</span>
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed mt-1.5 whitespace-pre-line">
                  {film.synopsis}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-muted/30 p-3.5 space-y-2.5">
                <div className="flex items-center gap-2">
                  <FolderOpen
                    className="w-4 h-4 text-peserta dark:text-sky-300 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="text-xs font-bold text-foreground">
                    Google Drive (Film Full &amp; Trailer)
                  </span>
                </div>
                <p className="text-xs text-muted-foreground break-all">
                  {film.gdriveLink}
                </p>
                <a
                  href={film.gdriveLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-peserta hover:bg-peserta-dark text-white text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-peserta"
                >
                  <span>Tonton di Google Drive</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>

              {film.originalityDocUrl && (
                <div className="rounded-xl border border-border bg-muted/30 p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-4 h-4 text-rose-500 shrink-0" aria-hidden="true" />
                    <span className="text-xs font-bold text-foreground truncate">
                      Surat Originalitas Karya (PDF)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      openProtectedPdf(
                        `/admin/creator/submissions/${film.id}/originality-doc`,
                        film.originalityDocUrl
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-background hover:bg-muted text-xs font-semibold text-peserta shrink-0"
                  >
                    <span>Lihat PDF</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}

              {film.paymentProofUrl && (
                <div className="rounded-xl border border-border bg-muted/30 p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <Receipt className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                    <span className="text-xs font-bold text-foreground truncate">
                      Bukti Pembayaran Submission
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      openProtectedDocument(
                        `/admin/creator/submissions/${film.id}/payment-proof`,
                        film.paymentProofUrl
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-background hover:bg-muted text-xs font-semibold text-peserta shrink-0"
                  >
                    <span>Lihat Bukti</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Metadata & Production Team */}
          <section className="bg-card border border-border rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="text-sm font-bold text-foreground flex items-center gap-2 pb-3 border-b border-border">
              <Users className="w-4 h-4 text-peserta dark:text-sky-300" aria-hidden="true" />
              <span>Informasi &amp; Tim Produksi</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Sutradara
                </p>
                <p className="font-semibold text-foreground mt-0.5">
                  {film.director}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Rumah Produksi / Komunitas
                </p>
                <p className="font-semibold text-foreground mt-0.5">
                  {film.productionHouse}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Tahun &amp; Bahasa
                </p>
                <p className="font-semibold text-foreground mt-0.5 tabular-nums">
                  {film.year} · {film.language}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Peserta Pendaftar
                </p>
                <p className="font-semibold text-foreground mt-0.5">
                  {film.pesertaName}
                </p>
                <a
                  href={`https://wa.me/${film.pesertaWhatsapp.replace(
                    /^0/,
                    "62"
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-peserta dark:text-sky-300 hover:underline mt-0.5 tabular-nums"
                >
                  <Phone className="w-3 h-3" aria-hidden="true" />
                  <span>{film.pesertaWhatsapp}</span>
                </a>
              </div>
            </div>

            {film.actors.length > 0 && (
              <div className="pt-3 border-t border-border/70 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Pemeran
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {film.actors.map((actor, idx) => (
                    <div
                      key={`${actor.name}-${idx}`}
                      className="rounded-xl border border-border bg-muted/25 px-3.5 py-2"
                    >
                      <p className="text-sm font-semibold text-foreground">
                        {actor.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {actor.role}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Stage 1 (Cek Administrasi) OR Stage 2 (Rating & PIC Kurator Approval) */}
        <div className="lg:col-span-5 flex flex-col gap-5 lg:sticky lg:top-20">
          {!film.adminPassed ? (
            canVerifyAdmin ? (
              /* HALAMAN / TAHAP 1: CEK ADMINISTRASI (KHUSUS KURATOR 1 - MELLY) */
              <section className="bg-card border border-border rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-foreground">
                      Tahap 1: Cek Administrasi Film
                    </h2>
                    <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                      Periksa kelengkapan berkas, tautan Google Drive, Surat Originalitas, Bukti Pembayaran, serta data peserta di sebelah kiri. Klik <strong>Lolos Administrasi</strong> untuk membuka tahap penilaian kurasi bagi 3 kurator.
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-muted/30 p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <Receipt
                      className={`w-4 h-4 shrink-0 ${film.paymentProofUrl ? "text-emerald-600 dark:text-emerald-400" : "text-amber-500"}`}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-semibold text-foreground truncate">
                      {film.paymentProofUrl ? "Bukti Pembayaran Terunggah" : "Bukti Pembayaran Belum Diunggah"}
                    </span>
                  </div>
                  {film.paymentProofUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        openProtectedDocument(
                          `/admin/creator/submissions/${film.id}/payment-proof`,
                          film.paymentProofUrl
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shrink-0 transition-colors"
                    >
                      <span>Lihat Bukti</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="rounded-xl border border-amber-200/80 dark:border-amber-800/60 bg-amber-50/60 dark:bg-amber-950/25 p-3.5 text-xs text-muted-foreground leading-relaxed">
                  Setelah dinyatakan <strong className="text-foreground">Lolos Administrasi</strong>, Admin Sinea sudah dapat mengunggah film ini ke section <strong className="text-foreground">Film dalam Masa Kurasi</strong> sembari menunggu penilaian {KURATOR_ACCOUNTS.length}/{KURATOR_ACCOUNTS.length} kurator.
                </div>

                <button
                  type="button"
                  onClick={handlePassAdministration}
                  disabled={submittingAction}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>{submittingAction ? "Memproses..." : "Lolos Administrasi"}</span>
                </button>
              </section>
            ) : (
              /* FILM BELUM DIVERIFIKASI OLEH MELLY — TERKUNCI UNTUK KURATOR 2 & 3 */
              <section className="bg-card border border-border rounded-2xl p-5 sm:p-6 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-muted text-muted-foreground flex items-center justify-center shrink-0">
                    <Lock className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-foreground">
                      Menunggu Verifikasi Administrasi
                    </h2>
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                      Film ini belum lolos verifikasi administrasi dari Kurator 1 (Melly), sehingga belum dapat dinilai oleh kurator lainnya.
                    </p>
                  </div>
                </div>
              </section>
            )
          ) : (
            /* HALAMAN / TAHAP 2: KURASI & PENILAIAN */
            <>
          {/* Card 1: Form Penilaian Bintang 1-5 */}
          <form
            onSubmit={handleSaveRating}
            className="bg-card border border-border rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <div>
              <h2 className="text-base font-bold text-foreground">
                Penilaian Saya
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {currentKurator.roleLabel} · {currentKurator.name}
              </p>
            </div>

            {/* Interactive 1-5 Star Selector */}
            <div className="rounded-2xl border border-border bg-muted/25 p-4 space-y-3">
              <div
                role="radiogroup"
                aria-label="Pilih bintang penilaian dari 1 sampai 5"
                className="flex items-center justify-between gap-2"
              >
                {[1, 2, 3, 4, 5].map((starValue) => {
                  const isFilled = starValue <= activeStarDisplay;
                  const isChecked = selectedStars === starValue;
                  return (
                    <button
                      key={starValue}
                      type="button"
                      role="radio"
                      aria-checked={isChecked}
                      aria-label={`${starValue} bintang - ${STAR_LABELS[starValue]}`}
                      onMouseEnter={() => setHoverStars(starValue)}
                      onMouseLeave={() => setHoverStars(0)}
                      onClick={() => setSelectedStars(starValue)}
                      className="flex-1 min-h-[48px] rounded-xl border border-border bg-card hover:border-amber-400 flex flex-col items-center justify-center gap-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-peserta"
                    >
                      <Star
                        className={`w-5 h-5 transition-colors ${isFilled
                            ? "fill-amber-500 text-amber-500"
                            : "text-muted-foreground/40"
                          }`}
                        aria-hidden="true"
                      />
                      <span className="text-[11px] font-bold text-foreground tabular-nums">
                        {starValue}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between text-xs pt-1 border-t border-border/70">
                <span className="text-muted-foreground">Skala penilaian:</span>
                <span className="font-bold text-foreground">
                  {activeStarDisplay > 0
                    ? `${activeStarDisplay} Bintang (${STAR_LABELS[activeStarDisplay]})`
                    : "Belum dipilih"}
                </span>
              </div>
            </div>

            {/* Optional Curator Note */}
            <div className="space-y-1.5">
              <label
                htmlFor="kurator-note-input"
                className="block text-xs font-semibold text-foreground"
              >
                Catatan Kurator (Opsional)
              </label>
              <textarea
                id="kurator-note-input"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Tuliskan pertimbangan singkat mengenai karya ini..."
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-peserta/30 focus:border-peserta resize-y"
              />
            </div>

            <button
              type="submit"
              disabled={selectedStars < 1}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-peserta hover:bg-peserta-dark text-white text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-peserta"
            >
              {myRating ? "Perbarui Penilaian" : "Simpan Penilaian"}
            </button>
          </form>

          {/* Card 2: Blind Voting Progress & Reveal (Per Film) */}
          <section
            aria-label={`Status dan hasil penilaian ${KURATOR_ACCOUNTS.length} kurator`}
            className="bg-card border border-border rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-foreground">
                Rekap {KURATOR_ACCOUNTS.length} Kurator
              </h2>
              <span className="text-xs font-semibold text-muted-foreground tabular-nums">
                {film.ratings.length} / {KURATOR_ACCOUNTS.length} selesai
              </span>
            </div>

            {votingComplete ? (
              /* REVEALED STATE (All 3 curators have rated this film) */
              <div className="space-y-4">
                <div className="rounded-2xl border border-sky-200/80 dark:border-peserta/40 bg-sky-50/70 dark:bg-peserta/15 p-3.5 text-xs text-muted-foreground leading-relaxed">
                  <p className="font-bold text-foreground">
                    3/3 Kurator Selesai Menilai
                  </p>
                  <p className="mt-0.5">
                    Penilaian bintang bersifat simbolis sebagai catatan masing-masing kurator. Keputusan kelolosan film ditetapkan langsung oleh Kurator 1 (Melly).
                  </p>
                </div>

                <ul className="space-y-2.5">
                  {KURATOR_ACCOUNTS.map((account) => {
                    const rating = film.ratings.find(
                      (r) => r.kuratorId === account.id
                    );
                    return (
                      <li
                        key={account.id}
                        className="rounded-xl border border-border bg-muted/25 p-3 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-foreground">
                            {account.roleLabel} · {account.name}
                          </span>
                          {rating && (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 dark:text-amber-300 tabular-nums">
                              <Star
                                className="w-3.5 h-3.5 fill-amber-500 text-amber-500"
                                aria-hidden="true"
                              />
                              <span>
                                {rating.stars} ({STAR_LABELS[rating.stars]})
                              </span>
                            </span>
                          )}
                        </div>
                        {rating?.note && (
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {rating.note}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>

                {film.curationPassed || film.finalDecision === "lolos" ? (
                  <button
                    type="button"
                    disabled
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60 cursor-default flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>Dipastikan Lolos Kurasi</span>
                  </button>
                ) : film.finalDecision === "tidak_lolos" ? (
                  <button
                    type="button"
                    disabled
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60 cursor-default flex items-center justify-center gap-2"
                  >
                    <XCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Ditetapkan Tidak Lolos Kurasi</span>
                  </button>
                ) : canVerifyAdmin ? (
                  <div className="space-y-3 pt-1">
                    <textarea
                      rows={2}
                      value={decisionNote}
                      onChange={(e) => setDecisionNote(e.target.value)}
                      placeholder="Catatan keputusan kurasi (opsional, tampil jika ditolak)..."
                      className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-peserta/30 focus:border-peserta"
                    />
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={handleApproveCuration}
                        disabled={submittingAction}
                        className="min-h-[44px] px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 bg-emerald-600 hover:bg-emerald-700 text-white focus-visible:ring-emerald-600 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{submittingAction ? "Memproses..." : "Lolos Kurasi"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleRejectCuration}
                        disabled={submittingAction}
                        className="min-h-[44px] px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 bg-rose-600 hover:bg-rose-700 text-white focus-visible:ring-rose-600 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                      >
                        <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{submittingAction ? "Memproses..." : "Tolak Kurasi"}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-muted text-muted-foreground border border-border text-sm font-semibold cursor-not-allowed opacity-80"
                  >
                    Menunggu Keputusan Akhir Kurator 1 (Melly)
                  </button>
                )}
              </div>
            ) : (
              /* BLIND STATE (Less than 3/3 curators have rated this film) */
              <div className="space-y-3.5">
                <div className="rounded-xl border border-border bg-muted/35 p-3.5 flex items-start gap-2.5 text-xs text-muted-foreground">
                  <Lock
                    className="w-4 h-4 text-peserta dark:text-sky-300 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <p className="leading-relaxed">
                    Nilai simbolis dan catatan kurator lain disembunyikan sampai seluruh{" "}
                    <strong className="text-foreground">{KURATOR_ACCOUNTS.length} kurator</strong> selesai menilai film ini. Tombol keputusan{" "}
                    <strong>Lolos / Tolak Kurasi</strong> milik Kurator 1 baru muncul setelah {KURATOR_ACCOUNTS.length}/{KURATOR_ACCOUNTS.length} kurator selesai menilai.
                  </p>
                </div>

                <ul className="divide-y divide-border rounded-xl border border-border overflow-hidden">
                  {KURATOR_ACCOUNTS.map((account) => {
                    const rating = film.ratings.find(
                      (r) => r.kuratorId === account.id
                    );
                    const isMe = account.id === activeKuratorId;
                    return (
                      <li
                        key={account.id}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-2 bg-card text-xs"
                      >
                        <span className="font-semibold text-foreground">
                          {account.roleLabel}
                          {isMe ? " (Anda)" : ""}
                        </span>
                        {rating ? (
                          isMe ? (
                            <span className="inline-flex items-center gap-1 font-bold text-amber-800 dark:text-amber-300 tabular-nums">
                              <Star
                                className="w-3.5 h-3.5 fill-amber-500 text-amber-500"
                                aria-hidden="true"
                              />
                              <span>{rating.stars} / 5</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60">
                              Sudah Menilai
                            </span>
                          )
                        ) : (
                          <span className="text-muted-foreground">
                            Belum Menilai
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>

                <div className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-muted text-muted-foreground border border-border text-xs sm:text-sm font-semibold text-center opacity-80">
                  Menunggu {film.ratings.length}/{KURATOR_ACCOUNTS.length} Kurator Selesai Menilai
                </div>
              </div>
            )}
          </section>
            </>
          )}
        </div>
      </div>

      {/* Lightbox Floating Full Preview Poster */}
      {posterLightboxOpen && film.posterUrl && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview penuh poster ${film.title}`}
          onClick={() => setPosterLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setPosterLightboxOpen(false)}
            aria-label="Tutup preview poster"
            className="fixed top-4 right-4 sm:top-6 sm:right-6 inline-flex items-center justify-center w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>

          <div
            className="relative max-w-4xl w-full max-h-[88vh] flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={film.posterUrl}
              alt={`Poster ${film.title}`}
              className="max-h-[82vh] w-auto max-w-full rounded-2xl object-contain border border-white/15 bg-black/40"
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
