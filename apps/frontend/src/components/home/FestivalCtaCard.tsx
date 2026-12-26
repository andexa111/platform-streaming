"use client";

import React, { useEffect, useRef, useState } from "react";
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
  const [isDesktop, setIsDesktop] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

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

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const syncBp = () => {
      setIsDesktop(mq.matches);
      if (!mq.matches && imgRef.current) {
        imgRef.current.style.transform = "";
      }
    };
    syncBp();
    mq.addEventListener("change", syncBp);
    return () => mq.removeEventListener("change", syncBp);
  }, []);

  useEffect(() => {
    if (!isDesktop) return;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    let rafId = 0;

    const updateOnScroll = () => {
      rafId = 0;
      const y = window.scrollY;
      setRevealed((prev) => (prev ? y > 12 : y > 24));

      if (reducedMotion || !cardRef.current || !imgRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const progress = Math.max(
        -1,
        Math.min(1, (rect.top + rect.height / 2 - vh / 2) / vh)
      );
      const offsetY = Math.round(progress * -22 * 10) / 10;
      imgRef.current.style.transform = `translate3d(0, ${offsetY}px, 0) scale(1.12)`;
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateOnScroll);
    };

    updateOnScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isDesktop]);

  if (!config.enabled) return null;

  const isVisible = !isDesktop || revealed;
  const desktopSrc = config.desktop || DEFAULT_FESTIVAL_BANNER.desktop;
  const mobileSrc = config.mobile || desktopSrc;
  const hasBannerImage = Boolean(desktopSrc || mobileSrc);

  return (
    <section
      aria-hidden={!isVisible}
      className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 pb-8 md:pb-12"
    >
      <div
        ref={cardRef}
        style={{ transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)" }}
        className={`relative overflow-hidden rounded-2xl md:rounded-[2rem] border border-border/70 bg-black/60 shadow-xl aspect-[5/2] sm:aspect-[6/1] transition-all duration-700 motion-reduce:transition-none ${
          isVisible
            ? "opacity-100 translate-y-0 scale-100"
            : "opacity-0 translate-y-10 scale-95 pointer-events-none"
        }`}
      >
        {/* Rasio 5:2 di mobile (<640px) dan 6:1 di layar >=640px */}
        {hasBannerImage && (
          <picture className="block w-full h-full">
            <source media="(min-width: 640px)" srcSet={desktopSrc} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              src={mobileSrc}
              alt="Banner Festival Film dan Kontributor SINEA"
              loading="lazy"
              decoding="async"
              className="block w-full h-full object-cover select-none will-change-transform motion-reduce:transform-none"
            />
          </picture>
        )}

        {/* Satu-satunya komponen di atas banner: tombol CTA di pojok kanan bawah */}
        <div
          className={`absolute bottom-2.5 right-2.5 sm:bottom-4 sm:right-4 md:bottom-5 md:right-5 z-10 transition-all duration-500 ease-out motion-reduce:transition-none ${
            isVisible
              ? "opacity-100 translate-y-0 delay-150"
              : "opacity-0 translate-y-2"
          }`}
        >
          <Link
            href={FESTIVAL_BANNER_CTA_HREF}
            tabIndex={isVisible ? 0 : -1}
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
