"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Building2, Film } from "lucide-react";
import { api, getMediaUrl } from "@/lib/api";
import { VideoCard } from "@/components/video/VideoCard";
import {
  SAMPLE_PUBLIC_CONTRIBUTORS,
  type PublicContributor,
} from "@/lib/contributors-data";

export default function ContributorDetailPage() {
  const params = useParams<{ id: string }>();
  const contributorId = decodeURIComponent(String(params?.id || ""));

  const fallback =
    SAMPLE_PUBLIC_CONTRIBUTORS.find((item) => item.id === contributorId) ||
    null;

  const [contributor, setContributor] = useState<PublicContributor | null>(
    fallback
  );
  const [loading, setLoading] = useState(!fallback);

  useEffect(() => {
    if (!contributorId) {
      setLoading(false);
      return;
    }

    api
      .get(`/contributors/${encodeURIComponent(contributorId)}`)
      .then((res) => {
        if (res.data) setContributor(res.data);
      })
      .catch(() => {
        // Fallback data sample sampai endpoint publik /contributors/:id tersedia di backend
      })
      .finally(() => setLoading(false));
  }, [contributorId]);

  if (loading) {
    return (
      <main className="min-h-screen bg-background pt-32 pb-20 flex justify-center">
        <div className="w-10 h-10 border-4 border-brand border-t-transparent rounded-full animate-spin" />
      </main>
    );
  }

  if (!contributor) {
    return (
      <main className="min-h-screen bg-background text-foreground pt-32 pb-20 px-6">
        <div className="max-w-xl mx-auto text-center space-y-4">
          <h1 className="text-2xl font-bold">Kontributor tidak ditemukan</h1>
          <p className="text-sm text-muted-foreground">
            Data kontributor yang Anda cari tidak tersedia atau sudah dipindahkan.
          </p>
          <Link
            href="/contributors"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-brand hover:bg-brand-dark text-white text-sm font-semibold transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Kembali ke Daftar Kontributor</span>
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background text-foreground pt-28 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-12">
        {/* Back Link */}
        <Link
          href="/contributors"
          className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Kembali ke Daftar Kontributor</span>
        </Link>

        {/* Profil Publik Kontributor */}
        <section className="bg-card border border-border rounded-3xl p-6 sm:p-8 lg:p-10 shadow-sm flex flex-col sm:flex-row items-start sm:items-center gap-6 sm:gap-8">
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl border border-border bg-secondary/50 overflow-hidden shrink-0 flex items-center justify-center">
            {contributor.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={getMediaUrl(contributor.logoUrl)}
                alt={contributor.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <Building2
                className="w-10 h-10 text-muted-foreground"
                aria-hidden="true"
              />
            )}
          </div>

          <div className="flex-1 min-w-0 space-y-2">
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-foreground">
              {contributor.name}
            </h1>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Film className="w-4 h-4 text-brand" aria-hidden="true" />
                <span>{contributor.films.length} Film</span>
              </span>
            </div>
          </div>
        </section>

        {/* Daftar Film Kontributor (menggunakan VideoCard yang sama dengan Home) */}
        <section className="space-y-6">
          <div className="flex items-end justify-between gap-4 border-b border-border pb-4">
            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                Film Karya {contributor.name}
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Klik film untuk melihat deskripsi lengkap dan mulai menonton.
              </p>
            </div>
          </div>

          {contributor.films.length === 0 ? (
            <div className="py-16 text-center rounded-2xl border border-dashed border-border bg-card/40">
              <p className="text-sm text-muted-foreground">
                Belum ada film yang ditayangkan dari kontributor ini.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-3 md:grid-cols-5 xl:grid-cols-6 gap-3 md:gap-4">
              {contributor.films.map((film, idx) => (
                <VideoCard
                  key={film.id}
                  video={film}
                  basePath="/movies"
                  isFirst={idx === 0}
                  isLast={idx === contributor.films.length - 1}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
