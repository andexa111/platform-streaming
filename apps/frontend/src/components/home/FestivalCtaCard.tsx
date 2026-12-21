"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  DEFAULT_FESTIVAL_BANNER,
  FESTIVAL_BANNER_CTA_HREF,
  FESTIVAL_BANNER_EVENT,
  loadFestivalBannerConfig,
  type FestivalBannerConfig,
} from "@/lib/festival-banner-store";
import { api } from "@/lib/api";

export function FestivalCtaCard() {
  const [config, setConfig] = useState<FestivalBannerConfig>(
    DEFAULT_FESTIVAL_BANNER
  );

  useEffect(() => {
    const fetchFromServer = () => {
      api
        .get("/banner-ad/festival")
        .then((res) => {
          if (res.data) {
            setConfig({ ...DEFAULT_FESTIVAL_BANNER, ...res.data });
          }
        })
        .catch(() => {
          setConfig(loadFestivalBannerConfig());
        });
    };
    fetchFromServer();
    const sync = () => fetchFromServer();
    window.addEventListener(FESTIVAL_BANNER_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(FESTIVAL_BANNER_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  if (!config.enabled) return null;

  const desktopSrc = config.desktop || DEFAULT_FESTIVAL_BANNER.desktop;
  const mobileSrc = config.mobile || desktopSrc;
  const hasBannerImage = Boolean(desktopSrc || mobileSrc);

  return (
    <section className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 pb-8 md:pb-12">
      <div className="relative overflow-hidden rounded-2xl md:rounded-[2rem] border border-border/70 bg-black/60 shadow-xl aspect-[5/2] sm:aspect-[6/1]">
        {/* Rasio 5:2 di mobile (<640px) dan 6:1 di layar >=640px */}
        {hasBannerImage && (
          <picture className="block w-full h-full">
            <source media="(min-width: 640px)" srcSet={desktopSrc} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={mobileSrc}
              alt="Banner Festival Film dan Kontributor SINEA"
              loading="lazy"
              decoding="async"
              className="block w-full h-full object-cover select-none"
            />
          </picture>
        )}

        {/* Satu-satunya komponen di atas banner: tombol CTA di pojok kanan bawah */}
        <div className="absolute bottom-2.5 right-2.5 sm:bottom-4 sm:right-4 md:bottom-5 md:right-5 z-10">
          <Link
            href={FESTIVAL_BANNER_CTA_HREF}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 md:px-5 md:py-2.5 rounded-full bg-brand hover:bg-brand-dark text-white text-[11px] sm:text-xs md:text-sm font-semibold border border-white/20 shadow-[0_6px_20px_rgba(0,0,0,0.4)] transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <span>{config.ctaText || "Pelajari & Daftar"}</span>
            <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
