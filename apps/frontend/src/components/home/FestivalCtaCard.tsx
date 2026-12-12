import Link from "next/link";
import { ArrowRight } from "lucide-react";

// Konfigurasi statis sementara (nanti bisa diganti fetch dari Admin/API).
// Rekomendasi ukuran: Desktop 1920x320 (6:1), Mobile 800x320 (5:2).
// Jika tablet atau mobile dikosongkan (""), otomatis fallback ke desktop.
const FESTIVAL_CTA_BANNER = {
  desktop: "/banners/desktop.png",
  tablet: "", // contoh: "/banners/festival-tablet.jpg"
  mobile: "", // contoh: "/banners/mobile.png"
  ctaText: "Pelajari & Daftar",
  ctaHref: "/deskripsi",
};

export function FestivalCtaCard() {
  const desktopSrc = FESTIVAL_CTA_BANNER.desktop;
  const tabletSrc = FESTIVAL_CTA_BANNER.tablet || desktopSrc;
  const mobileSrc = FESTIVAL_CTA_BANNER.mobile || tabletSrc;

  return (
    <section className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 pb-8 md:pb-12">
      <div className="relative overflow-hidden rounded-2xl md:rounded-[2rem] border border-border bg-card shadow-xl aspect-[5/2] sm:aspect-[6/1]">
        {/* Rasio 5:2 di mobile (<640px) dan 6:1 di tablet/desktop (>=640px) */}
        <picture className="block w-full h-full">
          <source media="(min-width: 1024px)" srcSet={desktopSrc} />
          <source media="(min-width: 640px)" srcSet={tabletSrc} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={mobileSrc}
            alt="Banner Festival Film dan Kontributor SINEA"
            loading="lazy"
            decoding="async"
            className="block w-full h-full object-cover select-none"
          />
        </picture>

        {/* Satu-satunya komponen di atas banner: tombol CTA di pojok kanan bawah */}
        <div className="absolute bottom-2.5 right-2.5 sm:bottom-4 sm:right-4 md:bottom-5 md:right-5 z-10">
          <Link
            href={FESTIVAL_CTA_BANNER.ctaHref}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 md:px-5 md:py-2.5 rounded-full bg-brand hover:bg-brand-dark text-white text-[11px] sm:text-xs md:text-sm font-semibold border border-white/20 shadow-[0_6px_20px_rgba(0,0,0,0.4)] transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <span>{FESTIVAL_CTA_BANNER.ctaText}</span>
            <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
