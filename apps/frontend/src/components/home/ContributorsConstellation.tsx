"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Building2 } from "lucide-react";
import { api, getMediaUrl } from "@/lib/api";
import { Icon } from "@/components/ui/Icon";
import {
  SAMPLE_PUBLIC_CONTRIBUTORS,
  type PublicContributor,
} from "@/lib/contributors-data";

const MAX_BG_SLOTS = 8;
const SWAP_INTERVAL_MS = 2000;
const SWAP_FADE_MS = 450;

// 12 titik konstelasi tersebar merata dari ujung kiri sampai ujung kanan
const BG_SPOTS = [
  { pos: "top-[12%] left-[5%]", duration: "6.4s", delay: "0s" },
  { pos: "top-[16%] left-[74%]", duration: "6.9s", delay: "0.7s" },
  { pos: "top-[66%] left-[44%]", duration: "7.3s", delay: "1.2s" },
  { pos: "top-[62%] left-[16%]", duration: "5.9s", delay: "0.4s" },
  { pos: "top-[68%] left-[78%]", duration: "6.6s", delay: "1.6s" },
  { pos: "top-[14%] left-[42%]", duration: "7.1s", delay: "0.9s" },
  { pos: "top-[38%] left-[60%]", duration: "6.2s", delay: "1.9s" },
  { pos: "top-[36%] left-[26%]", duration: "6.8s", delay: "0.2s" },
  { pos: "top-[12%] left-[22%]", duration: "5.8s", delay: "1.4s" },
  { pos: "top-[72%] left-[60%]", duration: "7.4s", delay: "0.6s" },
  { pos: "top-[18%] left-[58%]", duration: "6.1s", delay: "1.1s" },
  { pos: "top-[68%] left-[3%]", duration: "6.7s", delay: "1.8s" },
];

interface StarSlot {
  contributor: PublicContributor;
  spotIndex: number;
}

function shuffleArray<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildInitialSlots(items: PublicContributor[]): StarSlot[] {
  const count = Math.min(MAX_BG_SLOTS, items.length);
  const spotIndices = shuffleArray(BG_SPOTS.map((_, idx) => idx));
  return items.slice(0, count).map((contributor, idx) => ({
    contributor,
    spotIndex: spotIndices[idx],
  }));
}

export function ContributorsConstellation() {
  const [pool, setPool] = useState<PublicContributor[]>(
    SAMPLE_PUBLIC_CONTRIBUTORS
  );
  const [slots, setSlots] = useState<StarSlot[]>(() =>
    SAMPLE_PUBLIC_CONTRIBUTORS.slice(0, MAX_BG_SLOTS).map((contributor, idx) => ({
      contributor,
      spotIndex: idx,
    }))
  );
  const [fadingSlot, setFadingSlot] = useState<number | null>(null);
  const slotsRef = useRef<StarSlot[]>(slots);
  slotsRef.current = slots;

  useEffect(() => {
    let active = true;
    api
      .get("/contributors", { params: { random: true, limit: 24 } })
      .then((res) => {
        if (!active) return;
        if (Array.isArray(res.data) && res.data.length > 0) {
          const shuffled = shuffleArray<PublicContributor>(res.data);
          setPool(shuffled);
          setSlots(buildInitialSlots(shuffled));
        }
      })
      .catch(() => {
        if (!active) return;
        const shuffled = shuffleArray(SAMPLE_PUBLIC_CONTRIBUTORS);
        setPool(shuffled);
        setSlots(buildInitialSlots(shuffled));
      });
    return () => {
      active = false;
    };
  }, []);

  // Setiap 2 detik, 1 bintang acak fade-out lalu muncul di posisi acak baru dengan kontributor acak
  useEffect(() => {
    if (pool.length === 0) return;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reducedMotion) return;

    let timeoutId: number | undefined;

    const intervalId = window.setInterval(() => {
      const current = slotsRef.current;
      if (current.length === 0) return;

      const slotIndex = Math.floor(Math.random() * current.length);
      const shownIds = new Set(current.map((s) => s.contributor.id));
      const unseen = pool.filter((c) => !shownIds.has(c.id));
      const nextContributor =
        unseen.length > 0
          ? unseen[Math.floor(Math.random() * unseen.length)]
          : current[slotIndex].contributor;

      const usedSpots = new Set(current.map((s) => s.spotIndex));
      const freeSpots = BG_SPOTS.map((_, idx) => idx).filter(
        (idx) => !usedSpots.has(idx)
      );
      const nextSpotIndex =
        freeSpots.length > 0
          ? freeSpots[Math.floor(Math.random() * freeSpots.length)]
          : current[slotIndex].spotIndex;

      setFadingSlot(slotIndex);

      timeoutId = window.setTimeout(() => {
        setSlots((prev) => {
          const next = [...prev];
          if (next[slotIndex]) {
            next[slotIndex] = {
              contributor: nextContributor,
              spotIndex: nextSpotIndex,
            };
          }
          return next;
        });
        setFadingSlot(null);
      }, SWAP_FADE_MS);
    }, SWAP_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
      if (timeoutId) window.clearTimeout(timeoutId);
    };
  }, [pool]);

  return (
    <section className="py-16 md:py-20 px-6 bg-background relative border-t border-foreground/10 dark:border-border overflow-hidden">
      {/* Background: konstelasi logo + nama kontributor (non-clickable) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none select-none overflow-hidden"
      >
        {/* Subtle ambient glow yang menyatu rata tanpa terpotong di tepi */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(2,77,148,0.12)_0%,transparent_70%)]" />

        {slots.map(({ contributor, spotIndex }, idx) => {
          const spot = BG_SPOTS[spotIndex % BG_SPOTS.length];
          const isFading = fadingSlot === idx;

          return (
            <div
              key={`bg-slot-${idx}`}
              className={`absolute ${spot.pos} ${idx >= 4 ? "hidden sm:block" : ""}`}
            >
              <div
                style={
                  {
                    "--float-duration": spot.duration,
                    "--float-delay": spot.delay,
                  } as React.CSSProperties
                }
                className="animate-contributor-float"
              >
                <div
                  className={`flex items-center gap-2 transition-all duration-500 ${
                    isFading
                      ? "opacity-0 scale-90"
                      : "opacity-35 dark:opacity-30 scale-100"
                  }`}
                >
                  <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-md overflow-hidden shrink-0 flex items-center justify-center bg-secondary/40">
                    {contributor.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={getMediaUrl(contributor.logoUrl)}
                        alt=""
                        className="w-full h-full object-cover grayscale"
                      />
                    ) : (
                      <Building2 className="w-3.5 h-3.5 text-muted-foreground" />
                    )}
                  </div>
                  <span className="text-xs sm:text-sm font-semibold tracking-wide text-foreground whitespace-nowrap">
                    {contributor.name}
                  </span>
                </div>
              </div>
            </div>
          );
        })}

        {/* Soft fade mask supaya teks foreground tetap kontras dan nyaman dibaca */}
        <div className="absolute inset-0 bg-gradient-to-r from-background/55 via-transparent to-background/55" />
      </div>

      {/* Foreground: 1 Row (Heading kiri + Lihat Semua kanan) */}
      <div className="max-w-7xl mx-auto relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <h2 className="text-2xl md:text-4xl font-bold tracking-tight">
            Kontributor Kami
          </h2>
          <p className="text-muted-foreground text-sm md:text-base">
            Kenali rumah produksi dan kolektif film yang berkontribusi di SINEA.
          </p>
        </div>

        <Link
          href="/contributors"
          className="group flex items-center gap-1.5 self-start sm:self-auto text-xs md:text-sm font-bold text-foreground/70 hover:text-brand transition-all duration-300"
        >
          Lihat Semua
          <div className="w-6 h-6 md:w-8 md:h-8 rounded-full border border-border bg-card/50 flex items-center justify-center group-hover:bg-brand group-hover:border-brand transition-all shadow-sm">
            <Icon
              name="arrow-right"
              className="w-3 h-3 md:w-4 md:h-4 text-foreground group-hover:text-white transform group-hover:translate-x-1 transition-all"
            />
          </div>
        </Link>
      </div>
    </section>
  );
}
