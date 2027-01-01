"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Film, Star, UserCheck } from "lucide-react";
import {
  INITIAL_KURATOR_FILMS,
  INITIAL_PESERTA_REGISTRATIONS,
  KURATOR_ACCOUNTS,
  KURATOR_FILMS_STORAGE_KEY,
  KURATOR_STATE_EVENT,
  canKuratorVerifyAdmin,
  getActiveKuratorId,
  isFilmVotingComplete,
  loadKuratorFilms,
  loadPesertaRegistrations,
  mapApiSubmissionToKuratorFilm,
  resolveKuratorAccount,
  type KuratorFilmItem,
  type PesertaRegistrationItem,
  type PesertaTrack,
  type PesertaVerifyStatus,
} from "@/lib/kurator-store";
import { usePortalAuthStore } from "@/lib/portal-auth-store";
import { api, getMediaUrl } from "@/lib/api";

export default function KuratorDashboardPage() {
  const { user } = usePortalAuthStore();
  const [activeKuratorId, setActiveKuratorId] = useState(KURATOR_ACCOUNTS[0].id);
  const [films, setFilms] = useState<KuratorFilmItem[]>(INITIAL_KURATOR_FILMS);
  const [registrations, setRegistrations] = useState<PesertaRegistrationItem[]>(
    INITIAL_PESERTA_REGISTRATIONS
  );

  useEffect(() => {
    let active = true;
    const resolveCurrentId = () =>
      resolveKuratorAccount(user?.email, getActiveKuratorId()).id;

    const syncLocal = () => {
      if (!active) return;
      const currentId = resolveCurrentId();
      setActiveKuratorId(currentId);
      const localFilms = loadKuratorFilms();
      const allowUnpassed = canKuratorVerifyAdmin(
        user?.email,
        currentId,
        user?.role
      );
      setFilms(
        allowUnpassed ? localFilms : localFilms.filter((f) => Boolean(f.adminPassed))
      );
      setRegistrations(loadPesertaRegistrations());
    };

    const currentId = resolveCurrentId();
    setActiveKuratorId(currentId);

    api
      .get("/curator/submissions")
      .then((res) => {
        if (!active) return;
        if (!Array.isArray(res.data)) {
          syncLocal();
          return;
        }
        const mapped = res.data.map((s: any) =>
          mapApiSubmissionToKuratorFilm(s, getMediaUrl)
        );
        try {
          window.localStorage.setItem(
            KURATOR_FILMS_STORAGE_KEY,
            JSON.stringify(mapped)
          );
        } catch {
          // ignore storage errors
        }
        const allowUnpassed = canKuratorVerifyAdmin(
          user?.email,
          resolveCurrentId(),
          user?.role
        );
        setFilms(
          allowUnpassed ? mapped : mapped.filter((f) => Boolean(f.adminPassed))
        );
      })
      .catch(() => {
        syncLocal();
      });

    api
      .get("/admin/creator/registrations")
      .then((res) => {
        if (!active) return;
        if (!Array.isArray(res.data)) return;
        const pesertaRows: PesertaRegistrationItem[] = res.data
          .filter(
            (r: any) =>
              r.roleTarget === "peserta_umum" || r.roleTarget === "peserta_pelajar"
          )
          .map((r: any) => {
            const track: PesertaTrack =
              r.roleTarget === "peserta_pelajar" ? "pelajar" : "umum";
            const status: PesertaVerifyStatus =
              r.onboardingStatus === "REJECTED"
                ? "rejected"
                : r.onboardingStatus === "APPROVED_FOR_PAYMENT" ||
                  r.onboardingStatus === "PAID_FILLING_FORM" ||
                  r.onboardingStatus === "PENDING_FINAL_ACC" ||
                  r.onboardingStatus === "ACTIVE_UNLOCKED"
                ? "approved"
                : "pending";
            return {
              id: String(r.id),
              code: `PST-${new Date(r.createdAt || Date.now()).getFullYear()}-${String(r.id).padStart(3, "0")}`,
              fullName: r.fullName || r.user?.name || "Peserta",
              email: r.user?.email || "-",
              whatsapp: r.phone || "-",
              track,
              institution: r.schoolName || undefined,
              documentLabel: track === "pelajar" ? "Surat Kepala Sekolah" : "KTP",
              documentFileName: r.supportingDocKey || r.ktpDocKey || "Belum diunggah",
              documentPreviewUrl: "/banners/desktop.png",
              submittedAt:
                new Date(r.updatedAt || r.createdAt || Date.now()).toLocaleString(
                  "id-ID",
                  {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  }
                ) + " WIB",
              status,
            };
          });
        setRegistrations(pesertaRows);
      })
      .catch(() => {
        if (active) setRegistrations(loadPesertaRegistrations());
      });

    window.addEventListener(KURATOR_STATE_EVENT, syncLocal);
    window.addEventListener("storage", syncLocal);
    return () => {
      active = false;
      window.removeEventListener(KURATOR_STATE_EVENT, syncLocal);
      window.removeEventListener("storage", syncLocal);
    };
  }, [user?.email, user?.role]);

  const unratedByMe = useMemo(
    () =>
      films.filter(
        (film) => !film.ratings.some((r) => r.kuratorId === activeKuratorId)
      ),
    [films, activeKuratorId]
  );

  const completedFilms = useMemo(
    () => films.filter((film) => isFilmVotingComplete(film)),
    [films]
  );

  const pendingRegistrations = useMemo(
    () => registrations.filter((reg) => reg.status === "pending"),
    [registrations]
  );

  return (
    <div className="flex flex-col gap-7">
      {/* Page Heading */}
      <div>
        <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-foreground">
          Ringkasan Kurasi
        </h1>
      </div>

      {/* Compact Single Progress Strip (3 Real Computed Metrics) */}
      <section
        aria-label="Ringkasan progres kurasi"
        className="bg-card border border-border rounded-2xl grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border"
      >
        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Film belum saya nilai
            </p>
            <p className="text-2xl font-bold text-foreground mt-1 tabular-nums">
              {unratedByMe.length}
              <span className="text-sm font-medium text-muted-foreground">
                {" "}
                / {films.length}
              </span>
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-peserta/10 text-peserta dark:text-sky-300 flex items-center justify-center shrink-0">
            <Film className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Selesai {KURATOR_ACCOUNTS.length}/{KURATOR_ACCOUNTS.length} kurator
            </p>
            <p className="text-2xl font-bold text-foreground mt-1 tabular-nums">
              {completedFilms.length}
              <span className="text-sm font-medium text-muted-foreground">
                {" "}
                / {films.length}
              </span>
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
            <Star className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Peserta menunggu verifikasi
            </p>
            <p className="text-2xl font-bold text-foreground mt-1 tabular-nums">
              {pendingRegistrations.length}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-peserta/10 text-peserta dark:text-sky-300 flex items-center justify-center shrink-0">
            <UserCheck className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>
      </section>

      {/* Asymmetric 2-Column Actionable Queues (RHYTHM 2) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Focal Queue: Films Awaiting My Rating (7 cols) */}
        <section
          aria-labelledby="queue-films-heading"
          className="lg:col-span-7 bg-card border border-border rounded-2xl overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-3">
            <div>
              <h2
                id="queue-films-heading"
                className="text-base font-bold text-foreground"
              >
                Antrean Penilaian Saya
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Nilai kurator lain tetap tersembunyi sampai {KURATOR_ACCOUNTS.length}/{KURATOR_ACCOUNTS.length} kurator menilai film.
              </p>
            </div>
            <Link
              href="/kurator/kurasi-film"
              className="text-xs font-semibold text-peserta dark:text-sky-300 hover:underline shrink-0"
            >
              Lihat semua film
            </Link>
          </div>

          {unratedByMe.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-foreground">
                Semua film sudah Anda nilai
              </p>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                Anda telah memberikan rating untuk seluruh film yang masuk. Pantau status keputusan kurasi di halaman Kurasi Film.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {unratedByMe.map((film) => {
                return (
                  <li
                    key={film.id}
                    className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-muted/25 transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-11 h-16 rounded-lg overflow-hidden border border-border bg-muted shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={film.posterUrl}
                          alt={`Poster ${film.title}`}
                          width={44}
                          height={64}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-foreground truncate">
                          {film.title}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {film.genre} · {film.durationMinutes} menit · Jalur{" "}
                          {film.track === "pelajar" ? "Pelajar" : "Umum"}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1 tabular-nums">
                          Progres: {film.ratings.length}/{KURATOR_ACCOUNTS.length} kurator
                        </p>
                      </div>
                    </div>

                    <Link
                      href={`/kurator/kurasi-film/${film.id}`}
                      className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-xl bg-peserta hover:bg-peserta-dark text-white text-xs font-semibold shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-peserta"
                    >
                      Nilai Film
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Right Supporting Queue: Pending Peserta Verification (5 cols) */}
        <section
          aria-labelledby="queue-peserta-heading"
          className="lg:col-span-5 bg-card border border-border rounded-2xl overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-3">
            <div>
              <h2
                id="queue-peserta-heading"
                className="text-base font-bold text-foreground"
              >
                Menunggu Verifikasi Peserta
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Cek KTP (Umum) atau Surat Sekolah (Pelajar).
              </p>
            </div>
            <Link
              href="/kurator/verifikasi-peserta"
              className="text-xs font-semibold text-peserta dark:text-sky-300 hover:underline shrink-0"
            >
              Kelola
            </Link>
          </div>

          {pendingRegistrations.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-foreground">
                Tidak ada antrean verifikasi
              </p>
              <p className="text-xs text-muted-foreground">
                Seluruh pendaftar peserta saat ini sudah ditinjau.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {pendingRegistrations.slice(0, 5).map((reg) => (
                <li
                  key={reg.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-muted/25 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {reg.fullName}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">
                      {reg.track === "pelajar"
                        ? `Pelajar · ${reg.institution || "Surat Sekolah"}`
                        : "Umum · KTP"}
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {reg.submittedAt}
                    </p>
                  </div>

                  <Link
                    href="/kurator/verifikasi-peserta"
                    className="inline-flex items-center justify-center min-h-[36px] px-3 py-1.5 rounded-lg border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-peserta"
                  >
                    Periksa
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
