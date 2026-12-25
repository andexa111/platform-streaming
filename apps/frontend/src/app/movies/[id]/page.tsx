"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useAuthStore } from "@/lib/auth-store";
import { Icon } from "@/components/ui/Icon";
import { ShareFilmButton } from "@/components/video/ShareFilmButton";
import { VideoCard } from "@/components/video/VideoCard";
import { cn, slugifyFilmTitle } from "@/lib/utils";
import { Video } from "@/types/video";
import { api, getMediaUrl } from "@/lib/api";
import { Player } from "@/components/video/Player";
import { VideoRow } from "@/components/video/VideoRow";
import { PurchaseModal } from "@/components/ui/PurchaseModal";
import { useCoinStore, getFilmRemainingTime } from "@/lib/coin-store";
import { useReportStore } from "@/lib/report-store";
import { CaptchaWidget } from "@/components/ui/CaptchaWidget";

export default function MovieDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const rawId = typeof id === "string" ? decodeURIComponent(id).trim() : "";
  const isNumericId = /^\d+$/.test(rawId);
  const movieId = isNumericId ? parseInt(rawId, 10) : NaN;
  const { isAuthenticated, user } = useAuthStore();

  const [movie, setMovie] = useState<any>(null);
  const [relatedMovies, setRelatedMovies] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // States to handle In-Place Player & Access
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSynopsisExpanded, setIsSynopsisExpanded] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  // States for Like & Bug Reporting
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(128);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportText, setReportText] = useState("");
  const [reportSuccess, setReportSuccess] = useState(false);
  const [isCaptchaVerified, setIsCaptchaVerified] = useState(false);

  const addReport = useReportStore((s) => s.addReport);

  // States for Purchase Modal
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [hasBackendAccess, setHasBackendAccess] = useState(false);
  const hasUnlocked = useCoinStore((s) => s.hasUnlocked);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError(null);

    const isMock = typeof id === "string" && id.startsWith("mock");
    const fetchFilmPromise = isMock
      ? Promise.resolve({
          data: {
            id: id,
            title: id === "mock-3" ? "Tragedi 1998" : id === "mock-4" ? "Mimpi Sang Sutradara" : id === "mock-1" ? "Lakon Cinta Pertama" : "Jalur Sutra Nusantara",
            genres: [{ id: 1, name: id === "mock-1" ? "Romance" : id === "mock-2" ? "Documentary" : id === "mock-3" ? "Historical" : "Drama" }],
            quality: "4K UHD",
            poster_url: id === "mock-1" || id === "mock-3" ? "/login_bg.png" : "/production-house-placeholder.png",
            description: "Ini adalah deskripsi film mockup untuk preview layout. Sinopsis film menceritakan kisah yang mendalam dan penuh perjuangan dalam meraih impian.",
            is_deleted: id === "mock-3" ? true : false,
            published_start: "2024-01-01T00:00:00Z",
            published_end: id === "mock-3" ? "2024-06-01T00:00:00Z" : id === "mock-4" ? "2025-05-01T00:00:00Z" : null,
            trailer_url: "",
            duration: 120,
            release_year: 2025,
            director: "Sineas Terkenal",
            producer: "Produser Handal",
            actors: [
              { id: 1, name: "Aktor Utama" },
              { id: 2, name: "Aktris Utama" },
            ],
          },
        })
      : (async () => {
          try {
            if (isNumericId) {
              return await api.get(`/films/${movieId}`);
            }
            try {
              return await api.get(`/films/slug/${encodeURIComponent(rawId)}`);
            } catch (slugErr: any) {
              if (slugErr?.response) {
                const targetSlug = slugifyFilmTitle(rawId);
                if (targetSlug) {
                  const listRes = await api.get("/films?limit=100");
                  const list = listRes.data?.data || [];
                  const matched = list.find((f: any) => {
                    const base = slugifyFilmTitle(f.title || "");
                    return base === targetSlug || `${base}-${f.id}` === targetSlug;
                  });
                  if (matched?.id) {
                    return await api.get(`/films/${matched.id}`);
                  }
                }
              }
              throw slugErr;
            }
          } catch (err: any) {
            if (err?.response) {
              throw new Error("Film tidak ditemukan");
            }
            // Database offline fallback for other details preview
            return {
              data: {
                id: isNumericId ? movieId : 0,
                title: "Lakon Film (Preview Offline)",
                genres: [{ id: 1, name: "Drama" }],
                quality: "4K UHD",
                poster_url: "/login_bg.png",
                description: "Database offline. Ini adalah detail film mockup otomatis agar halaman tetap tampil untuk keperluan preview layout.",
                is_deleted: false,
                published_start: "2024-01-01T00:00:00Z",
                published_end: null,
                duration: 120,
                release_year: 2026,
              },
            };
          }
        })();

    const fetchPromise = fetchFilmPromise;

    const relatedPromise = isMock ? Promise.resolve({ data: { data: [] } }) : api.get("/films?limit=10").catch(() => ({ data: { data: [] } }));

    Promise.all([fetchPromise, relatedPromise])
      .then(async ([movieRes, relatedRes]) => {
        const fetchedMovie = movieRes.data;
        const resolvedId = typeof fetchedMovie?.id === "number" ? fetchedMovie.id : movieId;
        setMovie(fetchedMovie);

        if (isAuthenticated && !isMock && typeof resolvedId === "number" && !isNaN(resolvedId) && resolvedId > 0) {
          const [accessRes, likeRes] = await Promise.all([
            api.get(`/films/${resolvedId}/access`).catch(() => ({ data: { has_access: false } })),
            api.get(`/films/${resolvedId}/like-status`).catch(() => ({ data: { liked: false } })),
          ]);
          setIsLiked(!!likeRes.data?.liked);

          if (accessRes.data?.has_access) {
            setHasBackendAccess(true);
            useCoinStore.setState((state) => ({
              unlockedFilmIds: Array.from(new Set([...state.unlockedFilmIds, String(resolvedId)])),
            }));
          } else {
            setHasBackendAccess(false);
          }
        } else {
          setIsLiked(false);
          setHasBackendAccess(false);
        }

        const all = relatedRes.data?.data || [];
        const mapped = all
          .filter((m: any) => m.id !== resolvedId)
          .slice(0, 6)
          .map(
            (film: any): Video => ({
              id: film.id,
              title: film.title,
              genre: film.genres && film.genres.length > 0 ? film.genres[0].name : "Other",
              rating: "4.8",
              quality: "4K UHD",
              thumbnail: film.poster_url ? getMediaUrl(film.poster_url) : "",
              backdrop: film.poster_url ? getMediaUrl(film.poster_url) : "",
              description: film.description || "",
              trailerUrl: film.trailer_url ? getMediaUrl(film.trailer_url) : "",
              productionHouse: film.production_house || "",
              productionHouseLogo: film.production_house_logo ? getMediaUrl(film.production_house_logo) : "",
            }),
          );
        setRelatedMovies(mapped);
      })
      .catch((err) => {
        setError(err.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [id, rawId, isNumericId, movieId, isAuthenticated]);

  const isMock = rawId.startsWith("mock");
  const resolvedMovieId = typeof movie?.id === "number" ? movie.id : movieId;
  const filmPrice = movie?.coin_price || 15;
  const filmUnlocked = isMock ? hasUnlocked(String(resolvedMovieId)) : (isAuthenticated ? hasBackendAccess : false);

  const handleWatchNow = () => {
    if (!isAuthenticated) {
      setShowAuthModal(true);
      return;
    }
    if (!resolvedMovieId || isNaN(resolvedMovieId)) return;
    router.push(`/watch/${resolvedMovieId}`);
  };

  const handleToggleLike = async () => {
    if (!isAuthenticated) {
      setShowAuthModal(true);
      return;
    }
    if (!resolvedMovieId || isNaN(resolvedMovieId)) return;
    const prev = isLiked;
    setIsLiked(!prev);
    try {
      const res = await api.post(`/films/${resolvedMovieId}/like`);
      setIsLiked(!!res.data?.liked);
    } catch {
      setIsLiked(prev);
    }
  };

  const handleWatchTrailer = () => {
    setIsPlaying(true);
  };

  if (loading) {
    return (
      <div className="bg-background min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-brand border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !movie) {
    return (
      <div className="bg-background min-h-screen flex flex-col items-center justify-center text-center p-6 space-y-4">
        <div className="w-16 h-16 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center justify-center text-red-500">
          <Icon name="x" className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-black">{error || "Film tidak ditemukan"}</h2>
        <button onClick={() => router.push("/movies")} className="px-6 py-3 bg-neutral-900 hover:bg-neutral-800 rounded-xl font-bold text-sm transition-all border border-neutral-850">
          Kembali ke Katalog
        </button>
      </div>
    );
  }

  const mappedMovie: Video = {
    id: movie.id,
    title: movie.title,
    genre: movie.genres && movie.genres.length > 0 ? movie.genres[0].name : "Other",
    rating: "4.8",
    quality: movie.quality || "4K UHD",
    thumbnail: movie.poster_url ? getMediaUrl(movie.poster_url) : "",
    backdrop: movie.poster_url ? getMediaUrl(movie.poster_url) : "",
    description: movie.description || "",
    trailerUrl: movie.trailer_url ? getMediaUrl(movie.trailer_url) : "",
    productionHouse: movie.production_house || "",
    productionHouseLogo: movie.production_house_logo ? getMediaUrl(movie.production_house_logo) : "",
  };

  const isTrailerLocal = movie.trailer_url?.startsWith("http") || movie.trailer_url?.includes("uploads/") || movie.trailer_url?.includes("/uploads");
  const isReleased = !movie.published_start || new Date(movie.published_start) <= new Date();
  const isPast = movie.is_deleted || (movie.published_end && new Date(movie.published_end) < new Date());

  return (
    <main className="min-h-screen bg-background text-foreground selection:bg-brand/30">
      {/* Auth Modal Overlay */}
      {showAuthModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 animate-in fade-in duration-300">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={() => setShowAuthModal(false)} />

          {/* Modal Card */}
          <div className="relative w-full max-w-md bg-card border border-border rounded-[2.5rem] p-8 md:p-10 shadow-2xl animate-in zoom-in-95 duration-300 flex flex-col items-center text-center space-y-8">
            {/* Icon Group */}
            <div className="relative">
              <div className="w-20 h-20 rounded-3xl bg-brand/10 flex items-center justify-center border border-brand/20">
                <Icon name="lock" className="w-10 h-10 text-brand" />
              </div>
              <div className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center border-4 border-card">
                <div className="w-1.5 h-1.5 bg-white rounded-full animate-ping" />
              </div>
            </div>

            {/* Text Content */}
            <div className="space-y-3">
              <h2 className="text-2xl md:text-3xl font-black tracking-tight text-foreground">Join SINEA</h2>
              <p className="text-muted-foreground text-sm md:text-base leading-relaxed">Silakan masuk ke akun Anda atau daftar sekarang untuk menikmati film berkualitas di platform kami secara gratis selama periode launching.</p>
            </div>

            {/* Action Buttons */}
            <div className="w-full space-y-4">
              <Link
                href="/login"
                className="flex items-center justify-center w-full py-4 bg-brand hover:bg-brand-dark text-white rounded-2xl font-black transition-all hover:scale-[1.02] active:scale-[0.98] shadow-[0_10px_30px_rgba(2,77,148,0.3)]"
              >
                Login Sekarang
              </Link>
              <button onClick={() => setShowAuthModal(false)} className="flex items-center justify-center w-full py-4 bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground rounded-2xl font-bold transition-all">
                Mungkin Nanti
              </button>
            </div>

            {/* Footer Text */}
            <p className="text-[10px] text-muted-foreground/50 uppercase tracking-widest font-bold">Premium Cinema Experience</p>
          </div>
        </div>
      )}

      {/* Bug Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 animate-in fade-in duration-300">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={() => setShowReportModal(false)} />

          {/* Modal Card */}
          <div className="relative w-full max-w-lg bg-card border border-border rounded-[2.5rem] p-6 md:p-8 shadow-2xl animate-in zoom-in-95 duration-300 flex flex-col space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-red-500/10 flex items-center justify-center border border-red-500/20 text-red-500">
                  <Icon name="flag" className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-foreground">Laporkan Masalah / Bug</h3>
                </div>
              </div>
              <button onClick={() => setShowReportModal(false)} className="p-2 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
                <Icon name="x" className="w-5 h-5" />
              </button>
            </div>

            {reportSuccess ? (
              <div className="py-6 flex flex-col items-center text-center space-y-5">
                <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500">
                  <Icon name="check" className="w-8 h-8" />
                </div>
                <div className="space-y-2 max-w-md">
                  <h4 className="text-xl font-bold text-foreground">✅ Laporan Anda Berhasil Terkirim.</h4>
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">Terima kasih atas masukan Anda!</p>
                  <p className="text-xs text-muted-foreground pt-2">Jika ada keluhan lebih lanjut silahkan click button dibawah ini</p>
                </div>

                {/* Direct WhatsApp Button */}
                <a
                  href={`https://wa.me/6281234567890?text=${encodeURIComponent(`Halo Admin Lalakon, saya butuh bantuan terkait keluhan pada film "${mappedMovie.title}".`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2.5 w-full py-3.5 px-6 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl font-black text-xs uppercase tracking-wider transition-all shadow-[0_4px_20px_rgba(16,185,129,0.3)] hover:scale-[1.02] active:scale-[0.98]"
                >
                  <Icon name="bell" className="w-4 h-4" />
                  Hubungi via WhatsApp
                </a>

                <button onClick={() => setShowReportModal(false)} className="w-full py-3 bg-muted hover:bg-muted/80 text-foreground font-bold text-xs rounded-xl transition-all">
                  Tutup
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!reportText.trim() || !isCaptchaVerified) return;

                  // Save report to report-store for admin page
                  addReport({
                    name: user?.name || "Tamu / User",
                    email: user?.email || "user@example.com",
                    movieId: String(resolvedMovieId),
                    movieTitle: mappedMovie.title,
                    message: reportText,
                  });

                  setReportSuccess(true);
                  setReportText("");
                  setIsCaptchaVerified(false);
                }}
                className="space-y-4"
              >
                {/* Auto-filled read-only user & movie data */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Nama Pelapor</label>
                    <input type="text" value={user?.name || "Tamu / User"} readOnly disabled className="w-full px-3 py-2 rounded-xl bg-muted/60 border border-border text-xs text-muted-foreground font-medium cursor-not-allowed" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Email Pelapor</label>
                    <input type="text" value={user?.email || "user@example.com"} readOnly disabled className="w-full px-3 py-2 rounded-xl bg-muted/60 border border-border text-xs text-muted-foreground font-medium cursor-not-allowed" />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Judul Film</label>
                  <input type="text" value={mappedMovie.title} readOnly disabled className="w-full px-3 py-2 rounded-xl bg-muted/60 border border-border text-xs text-brand font-bold cursor-not-allowed" />
                </div>

                {/* Editable message textarea */}
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                    Pesan / Detail Kendala <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={reportText}
                    onChange={(e) => setReportText(e.target.value)}
                    placeholder="Jelaskan masalah yang Anda temui (misal: pemutar video error, audio tidak sinkron, dll)..."
                    rows={3}
                    required
                    className="w-full p-3 rounded-xl bg-muted/40 border border-border focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none text-xs text-foreground placeholder:text-muted-foreground/60 resize-none transition-all"
                  />
                </div>

                {/* Anti-Spam CAPTCHA Widget */}
                <CaptchaWidget onVerify={(isValid) => setIsCaptchaVerified(isValid)} />

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button type="button" onClick={() => setShowReportModal(false)} className="px-4 py-2.5 rounded-xl bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground font-bold text-xs transition-all">
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={!isCaptchaVerified || !reportText.trim()}
                    className={cn(
                      "px-5 py-2.5 rounded-xl text-white font-bold text-xs transition-all shadow-md",
                      isCaptchaVerified && reportText.trim() ? "bg-red-600 hover:bg-red-500 shadow-[0_4px_14px_rgba(220,38,38,0.4)] cursor-pointer" : "bg-neutral-600 opacity-60 cursor-not-allowed",
                    )}
                  >
                    Kirim Laporan
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Media & Content Wrapper */}
      <div className="relative">
        {/* Hero Media Section */}
        <section className={cn("relative w-full overflow-hidden bg-black transition-all duration-700", isPlaying ? "aspect-video h-auto" : "aspect-[4/3] md:aspect-auto md:h-[85vh] bg-background")}>
          {/* Conditional Content: Backdrop OR Video Player */}
          {!isPlaying ? (
            <>
              {/* Backdrop Image with mask */}
              <div className="absolute inset-0 z-0 animate-in fade-in zoom-in-105 duration-1000">
                <div className="absolute inset-0 bg-gradient-to-r from-background via-background/40 to-transparent z-10" />
                <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent z-10" />
                <div className="absolute inset-0 bg-background/20 z-10" />

                {mappedMovie.thumbnail ? (
                  <Image src={mappedMovie.thumbnail} alt={mappedMovie.title} fill priority className="object-cover object-center" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-muted via-background to-brand/10" />
                )}
              </div>
            </>
          ) : (
            /* Video Player Overlay */
            <div className="absolute inset-0 z-[60] bg-black animate-in fade-in zoom-in-95 duration-500">
              {/* Back Button */}
              <button
                onClick={() => setIsPlaying(false)}
                className="absolute top-4 left-4 md:top-6 md:left-6 z-50 flex items-center gap-1.5 md:gap-2 px-3 py-1.5 md:px-4 md:py-2 bg-white/10 hover:bg-white/20 text-white rounded-full backdrop-blur-md text-xs md:text-sm font-semibold transition-all active:scale-95"
              >
                <Icon name="chevron-left" className="w-3.5 h-3.5 md:w-4 md:h-4" />
                Kembali
              </button>

              {/* Close Button */}
              <button onClick={() => setIsPlaying(false)} className="absolute top-4 right-4 md:top-6 md:right-6 z-50 p-1.5 md:p-2 bg-white/10 hover:bg-white/20 text-white rounded-full backdrop-blur-md transition-all group active:scale-95">
                <Icon name="x" className="w-4 h-4 md:w-6 h-6 group-hover:rotate-90 transition-transform duration-300" />
              </button>

              {/* Player Interface */}
              <div className="w-full h-full flex flex-col items-center justify-center">
                {movie.trailer_url ? (
                  isTrailerLocal ? (
                    <Player
                      variant="trailer"
                      src={getMediaUrl(movie.trailer_url)}
                      className="w-full h-full object-contain absolute inset-0 bg-black"
                      onEnded={() => {
                        setIsPlaying(false);
                      }}
                    />
                  ) : (
                    <iframe
                      src={`https://iframe.mediadelivery.net/embed/245642/${movie.trailer_url}?autoplay=true`}
                      loading="lazy"
                      allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture; fullscreen"
                      className="w-full h-full border-none absolute inset-0"
                    />
                  )
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-center p-6 bg-neutral-900">
                    <p className="text-neutral-400">Trailer tidak tersedia untuk film ini.</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Content Overlay - Moves dynamically */}
        <div
          className={cn(
            "max-w-7xl mx-auto px-6 flex flex-col space-y-3 md:space-y-8 animate-in fade-in transition-all duration-700",
            isPlaying ? "relative pt-5 pb-4" : "absolute bottom-0 left-0 right-0 z-20 h-full justify-end pt-28 pb-8 md:pb-32 bg-gradient-to-t from-background via-transparent to-transparent",
          )}
        >
          <div className="space-y-2 md:space-y-4">
            {/* Metadata Tags */}
            <div className="flex flex-wrap items-center gap-1.5 md:gap-4">
              {/* Commented out rating since the logic is not implemented yet
              <div className="flex items-center gap-1 md:gap-1.5 text-[10px] md:text-sm font-bold text-yellow-500">
                <Icon
                  name="star"
                  className="w-3 h-3 md:w-4 md:h-4 fill-current"
                />
                <span>{mappedMovie.rating}</span>
              </div>
              */}
              {movie.release_year && <span className="text-muted-foreground text-[10px] md:text-sm font-medium">{movie.release_year}</span>}
              {movie.duration && <span className="text-muted-foreground text-[10px] md:text-sm font-medium">{movie.duration} Menit</span>}
              <div className="w-0.5 h-0.5 md:w-1 md:h-1 rounded-full bg-muted mx-1 md:mx-2" />
              {movie.categories && movie.categories.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 items-center">
                  {movie.categories.map((c: any) => (
                    <span key={c.id} className="px-2 py-0.5 md:px-3 md:py-1 bg-brand/10 border border-brand/20 text-brand rounded-full text-[9px] md:text-xs font-bold uppercase tracking-wider">
                      {c.name}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-brand text-[10px] md:text-sm font-bold uppercase tracking-wider">Tanpa Kategori</span>
              )}
            </div>

            {/* Title */}
            <h1 className="text-xl sm:text-4xl md:text-7xl lg:text-8xl font-black tracking-tight leading-tight max-w-4xl">
              <span className="text-transparent bg-clip-text bg-gradient-to-b from-foreground to-muted-foreground">{mappedMovie.title}</span>
            </h1>
          </div>

          {/* Action Buttons / Notice Banner */}
          {isPast ? (
            <div className="hidden md:flex flex-col sm:flex-row sm:items-center gap-3 p-4 md:p-6 bg-amber-500/10 border border-amber-500/20 rounded-[2rem] max-w-2xl w-fit text-amber-500 backdrop-blur-md animate-in fade-in slide-in-from-bottom-2 duration-500">
              <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center flex-shrink-0">
                <Icon name="clock" className="w-5 h-5 text-amber-500" />
              </div>
              <div className="space-y-0.5">
                <h4 className="text-xs md:text-sm font-black uppercase tracking-wider">Masa Tayang Berakhir</h4>
                <p className="text-[10px] md:text-xs text-amber-500/80 leading-relaxed">
                  {movie.published_end && <span> Terakhir tayang pada tanggal {new Date(movie.published_end).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}.</span>}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-row items-center gap-2 md:gap-4 pt-2 md:pt-4">
              {isReleased ? (
                <button
                  onClick={handleWatchNow}
                  className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 md:gap-3 px-3 py-2 md:px-8 md:py-4 bg-brand hover:bg-brand-dark text-white rounded-full text-[10px] md:text-base font-bold transition-all hover:scale-105 active:scale-95 shadow-[0_0_30px_rgba(2,77,148,0.3)] group"
                >
                  <Icon name="play" className="w-2.5 h-2.5 md:w-5 md:h-5 fill-current transition-transform group-hover:scale-110" />
                  Tonton Sekarang
                </button>
              ) : (
                <button
                  disabled
                  className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 md:gap-3 px-3 py-2 md:px-8 md:py-4 bg-neutral-800 text-neutral-500 border border-neutral-700 rounded-full text-[10px] md:text-base font-bold cursor-not-allowed"
                >
                  <Icon name="lock" className="w-2.5 h-2.5 md:w-5 md:h-5 fill-current" />
                  Segera Hadir
                </button>
              )}
              {movie.trailer_url && (
                <button
                  onClick={handleWatchTrailer}
                  className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 md:gap-3 px-3 py-2 md:px-8 md:py-4 bg-card/50 hover:bg-card/80 backdrop-blur-md border border-border text-foreground rounded-full text-[10px] md:text-base font-bold transition-all hover:scale-105 active:scale-95"
                >
                  <Icon name="film" className="w-2.5 h-2.5 md:w-5 md:h-5" />
                  Trailer
                </button>
              )}
              <ShareFilmButton movieId={movie.id} title={mappedMovie.title} />
            </div>
          )}
        </div>
      </div>

      {/* Notice Banner for Mobile/Tablet (< md) */}
      {isPast && (
        <div className="max-w-7xl mx-auto px-6 pt-6 md:hidden">
          <div className="flex flex-row items-center gap-3.5 p-5 bg-amber-500/10 border border-amber-500/20 rounded-[2rem] w-fit text-amber-500 animate-in fade-in slide-in-from-bottom-2 duration-500">
            <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center flex-shrink-0">
              <Icon name="clock" className="w-5 h-5 text-amber-500" />
            </div>
            <div className="space-y-0.5">
              <h4 className="text-xs font-black uppercase tracking-wider">Masa Tayang Berakhir</h4>
              <p className="text-[10px] text-amber-500/85 leading-relaxed">
                {movie.published_end && <span> Terakhir tayang pada tanggal {new Date(movie.published_end).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}.</span>}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Detail Section */}
      <section className={cn("relative z-30 px-6 pb-24 max-w-7xl mx-auto transition-all duration-700", isPlaying ? "pt-10" : "-mt-6 md:-mt-20")}>
        {/* Separator Line */}
        <div className="w-full h-px bg-gradient-to-r from-transparent via-border to-transparent mb-10 md:mb-16 opacity-70" />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 md:gap-12 lg:gap-20">
          {/* Left: Synopsis & Info */}
          <div className="lg:col-span-2 space-y-6 md:space-y-10">
            {/* Action Bar: Fitur Like, Harga Coin, dan Laporkan Bug (Hanya untuk User/Member terautentikasi) */}
            {isAuthenticated && (
              <div className="flex items-center justify-between gap-2 md:gap-4 p-3 md:p-5 rounded-[2rem] bg-muted/20 border border-border backdrop-blur-sm shadow-sm text-foreground">
                <div className="flex items-center gap-1.5 md:gap-3">
                  {/* Fitur Like (Tanpa Angka Counter) */}
                  <button
                    onClick={handleToggleLike}
                    className={cn(
                      "flex items-center gap-1.5 md:gap-2 px-2.5 md:px-4 py-2 md:py-2.5 rounded-xl font-bold text-[10px] md:text-sm transition-all duration-300 border active:scale-95 whitespace-nowrap",
                      isLiked ? "bg-rose-500/15 border-rose-500/30 text-rose-500 dark:text-rose-400 hover:bg-rose-500/25" : "bg-background/60 border-border text-muted-foreground hover:text-foreground hover:bg-background",
                    )}
                  >
                    <Icon name="heart" className={cn("w-3.5 h-3.5 md:w-5 md:h-5 transition-transform duration-300", isLiked && "fill-current scale-110 text-rose-500")} />
                    <span>{isLiked ? "Menyukai" : "Suka"}</span>
                  </button>
                </div>

                {/* Tombol Reporting Bug (Warna Merah ternotice) */}
                <button
                  onClick={() => {
                    setShowReportModal(true);
                    setReportSuccess(false);
                  }}
                  className="flex items-center gap-1.5 md:gap-2 px-2.5 md:px-4 py-2 md:py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-[10px] md:text-sm transition-all duration-300 shadow-[0_4px_14px_rgba(220,38,38,0.4)] hover:shadow-[0_6px_20px_rgba(220,38,38,0.6)] active:scale-95 border border-red-400/30 whitespace-nowrap flex-shrink-0"
                >
                  <Icon name="flag" className="w-3.5 h-3.5 md:w-5 md:h-5" />
                  <span>Laporkan Bug</span>
                </button>
              </div>
            )}

            <div className="space-y-4 md:space-y-6">
              <h2 className="text-lg md:text-3xl font-bold flex items-center gap-2 md:gap-3">
                <div className="w-1 h-5 md:h-8 bg-brand rounded-full" />
                Sinopsis
              </h2>
              <div className="space-y-2 relative">
                <p className={cn("text-neutral-700 dark:text-muted-foreground text-xs md:text-xl leading-relaxed font-normal transition-all duration-300", !isSynopsisExpanded && "line-clamp-3 md:line-clamp-4")}>
                  {mappedMovie.description || `Temukan kisah epik dari ${mappedMovie.title}, di mana takdir bertemu dengan ketidaktahuan. Mahakarya sinematik ini membawa Anda dalam perjalanan melalui visual yang tak tertandingi.`}
                </p>
                <button onClick={() => setIsSynopsisExpanded(!isSynopsisExpanded)} className="text-brand font-bold text-xs md:text-sm hover:underline transition-colors focus:outline-none flex items-center gap-1">
                  {isSynopsisExpanded ? "Sembunyikan" : "Baca Selengkapnya"}
                  <Icon name={isSynopsisExpanded ? "chevron-up" : "chevron-down"} className="w-3 h-3 md:w-4 md:h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 md:gap-8 pt-4 md:pt-6 border-t border-border">
              <div className="space-y-1 md:space-y-2">
                <span className="text-[8px] md:text-xs font-black uppercase tracking-widest text-muted-foreground">Sutradara</span>
                <div className="font-bold text-[10px] md:text-base text-foreground flex flex-wrap gap-x-1">
                  {movie.directors && movie.directors.length > 0 ? (
                    movie.directors.map((d: any, idx: number) => (
                      <React.Fragment key={d.id || idx}>
                        {idx > 0 && ", "}
                        <Link href={`/movies?search=${encodeURIComponent(d.name)}`} className="hover:text-brand hover:underline transition-colors inline">
                          {d.name}
                        </Link>
                      </React.Fragment>
                    ))
                  ) : movie.director ? (
                    <Link href={`/movies?search=${encodeURIComponent(movie.director)}`} className="hover:text-brand hover:underline transition-colors inline">
                      {movie.director}
                    </Link>
                  ) : (
                    <span>—</span>
                  )}
                </div>
              </div>
              <div className="space-y-1 md:space-y-2">
                <span className="text-[8px] md:text-xs font-black uppercase tracking-widest text-muted-foreground">Produser</span>
                {movie.producer ? (
                  <Link href={`/movies?search=${encodeURIComponent(movie.producer)}`} className="block font-bold text-[10px] md:text-base text-foreground hover:text-brand hover:underline transition-colors cursor-pointer">
                    {movie.producer}
                  </Link>
                ) : (
                  <p className="font-bold text-[10px] md:text-base">—</p>
                )}
              </div>
              <div className="space-y-1 md:space-y-2">
                <span className="text-[8px] md:text-xs font-black uppercase tracking-widest text-muted-foreground">Rumah Produksi</span>
                <div className="flex flex-col gap-2">
                  {movie.production_houses && movie.production_houses.length > 0 ? (
                    movie.production_houses.map((ph: any, idx: number) => (
                      <div key={ph.id || idx} className="flex items-center gap-2 md:gap-4">
                        {ph.logo_url && ph.logo_url !== "" && (
                          <Link href={`/movies?search=${encodeURIComponent(ph.name || "")}`} className="w-8 h-8 md:w-14 md:h-14 flex items-center justify-center overflow-hidden flex-shrink-0">
                            <img
                              src={getMediaUrl(ph.logo_url)}
                              alt={`${ph.name} Logo`}
                              className="w-full h-full object-contain"
                              style={{ filter: "drop-shadow(0px 0px 3px rgba(255, 255, 255, 0.95)) drop-shadow(0px 0px 3px rgba(0, 0, 0, 0.95))" }}
                            />
                          </Link>
                        )}
                        <Link href={`/movies?search=${encodeURIComponent(ph.name || "")}`} className="font-bold text-[10px] md:text-base leading-tight text-foreground hover:text-brand hover:underline transition-colors cursor-pointer">
                          {ph.name || ""}
                        </Link>
                      </div>
                    ))
                  ) : movie.production_house ? (
                    <div className="flex items-center gap-2 md:gap-4">
                      {movie.production_house_logo && movie.production_house_logo !== "" && (
                        <Link href={`/movies?search=${encodeURIComponent(movie.production_house || "")}`} className="w-8 h-8 md:w-14 md:h-14 flex items-center justify-center overflow-hidden flex-shrink-0">
                          <img
                            src={getMediaUrl(movie.production_house_logo)}
                            alt="Studio Logo"
                            className="w-full h-full object-contain"
                            style={{ filter: "drop-shadow(0px 0px 3px rgba(255, 255, 255, 0.95)) drop-shadow(0px 0px 3px rgba(0, 0, 0, 0.95))" }}
                          />
                        </Link>
                      )}
                      <Link
                        href={`/movies?search=${encodeURIComponent(movie.production_house || "")}`}
                        className="font-bold text-[10px] md:text-base leading-tight text-foreground hover:text-brand hover:underline transition-colors cursor-pointer"
                      >
                        {movie.production_house || ""}
                      </Link>
                    </div>
                  ) : (
                    <p className="font-bold text-[10px] md:text-base">—</p>
                  )}
                </div>
              </div>
              <div className="space-y-1 md:space-y-2">
                <span className="text-[8px] md:text-xs font-black uppercase tracking-widest text-muted-foreground">Genre</span>
                <div className="font-bold text-[10px] md:text-base text-foreground flex flex-wrap gap-x-1">
                  {movie.genres && movie.genres.length > 0 ? (
                    movie.genres.map((g: any, idx: number) => (
                      <React.Fragment key={g.id}>
                        {idx > 0 && ", "}
                        <Link href={`/movies?search=${encodeURIComponent(g.name)}`} className="hover:text-brand hover:underline transition-colors inline">
                          {g.name}
                        </Link>
                      </React.Fragment>
                    ))
                  ) : (
                    <span>—</span>
                  )}
                </div>
              </div>
              <div className="space-y-1 md:space-y-2">
                <span className="text-[8px] md:text-xs font-black uppercase tracking-widest text-muted-foreground">Tahun Rilis</span>
                <p className="font-bold text-[10px] md:text-base">{movie.release_year || "—"}</p>
              </div>
            </div>
          </div>

          {/* Right: Cast & Crew / Sidebar Details */}
          <div className="space-y-8 bg-muted/20 p-6 md:p-8 rounded-[2rem] border border-border backdrop-blur-sm h-fit">
            {/* Directors Group */}
            <div className="space-y-4">
              <h3 className="text-xs md:text-sm font-black uppercase tracking-wider text-muted-foreground border-b border-border/50 pb-2">Sutradara</h3>
              <div className="grid grid-cols-1 gap-4">
                {movie.directors && movie.directors.length > 0 ? (
                  movie.directors.map((director: any, i: number) => (
                    <Link key={director.id || i} href={`/movies?search=${encodeURIComponent(director.name)}`} className="flex items-center gap-3 group cursor-pointer">
                      <div className="w-12 h-12 rounded-full overflow-hidden border border-border bg-muted flex-shrink-0 relative group-hover:scale-105 transition-transform duration-300">
                        {director.photo_url ? (
                          <img src={getMediaUrl(director.photo_url)} alt={director.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-brand/10 text-brand font-black text-sm uppercase">{director.name.slice(0, 2)}</div>
                        )}
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-xs md:text-sm font-bold text-foreground group-hover:text-brand group-hover:underline transition-all">{director.name}</p>
                        <p className="text-[9px] text-muted-foreground uppercase tracking-widest font-black">Sutradara</p>
                      </div>
                    </Link>
                  ))
                ) : movie.director ? (
                  // Fallback to legacy director text
                  <Link href={`/movies?search=${encodeURIComponent(movie.director)}`} className="flex items-center gap-3 group cursor-pointer">
                    <div className="w-12 h-12 rounded-full overflow-hidden border border-border bg-muted flex-shrink-0 flex items-center justify-center bg-brand/10 text-brand font-black text-sm uppercase group-hover:scale-105 transition-transform duration-300">
                      {movie.director.slice(0, 2)}
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-xs md:text-sm font-bold text-foreground group-hover:text-brand group-hover:underline transition-all">{movie.director}</p>
                      <p className="text-[9px] text-muted-foreground uppercase tracking-widest font-black">Sutradara</p>
                    </div>
                  </Link>
                ) : (
                  <p className="text-xs text-muted-foreground italic">Informasi sutradara tidak tersedia.</p>
                )}
              </div>
            </div>

            {/* Actors Group */}
            <div className="space-y-4">
              <h3 className="text-xs md:text-sm font-black uppercase tracking-wider text-muted-foreground border-b border-border/50 pb-2">Pemeran / Aktor</h3>
              <div className="grid grid-cols-1 gap-4 max-h-[350px] overflow-y-auto pr-2 [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-brand/35 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-brand transition-colors">
                {movie.actors && movie.actors.length > 0 ? (
                  movie.actors.map((actor: any, i: number) => (
                    <Link key={actor.id || i} href={`/movies?search=${encodeURIComponent(actor.name)}`} className="flex items-center gap-3 group cursor-pointer">
                      <div className="w-12 h-12 rounded-full overflow-hidden border border-border bg-muted flex-shrink-0 relative group-hover:scale-105 transition-transform duration-300">
                        {actor.photo_url ? (
                          <img src={getMediaUrl(actor.photo_url)} alt={actor.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-brand/10 text-brand font-black text-sm uppercase">{actor.name.slice(0, 2)}</div>
                        )}
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-xs md:text-sm font-bold text-foreground group-hover:text-brand group-hover:underline transition-all">{actor.name}</p>
                        <p className="text-[9px] text-muted-foreground uppercase tracking-widest font-black">Aktor</p>
                      </div>
                    </Link>
                  ))
                ) : (
                  <p className="text-xs text-muted-foreground italic">Tidak ada daftar pemeran.</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Related Content Section */}
        {relatedMovies.length > 0 && (
          <div className="space-y-6 md:space-y-10 pt-4 md:pt-10">
            {/* Separator Line */}
            <div className="w-full h-px bg-gradient-to-r from-transparent via-border to-transparent opacity-70 mb-6 md:mb-10" />

            <div className="flex items-end justify-between">
              <div className="space-y-1 md:space-y-3">
                <h2 className="text-xl md:text-5xl font-bold tracking-tight">Film Serupa</h2>
                <p className="text-[10px] md:text-base text-muted-foreground">Film pilihan yang mungkin Anda sukai berdasarkan minat Anda.</p>
              </div>
            </div>

            <VideoRow videos={relatedMovies} viewAllHref="/movies" />
          </div>
        )}
      </section>

      {/* Purchase Modal */}
      {movie && (
        <PurchaseModal
          isOpen={showPurchaseModal}
          onClose={() => setShowPurchaseModal(false)}
          filmId={resolvedMovieId}
          filmTitle={mappedMovie.title}
          filmPrice={filmPrice}
          filmPoster={mappedMovie.thumbnail}
          onPurchaseSuccess={() => {
            setHasBackendAccess(true);
            useCoinStore.setState((state) => ({
              unlockedFilmIds: Array.from(new Set([...state.unlockedFilmIds, String(resolvedMovieId)])),
            }));
            router.push(`/watch/${resolvedMovieId}`);
          }}
        />
      )}
    </main>
  );
}
