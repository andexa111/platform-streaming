export interface FestivalBannerConfig {
  enabled: boolean;
  desktop: string;
  mobile: string;
  ctaText: string;
  updatedAt?: string;
}

export const FESTIVAL_BANNER_STORAGE_KEY = "sinea_festival_banner_config_v1";
export const FESTIVAL_BANNER_EVENT = "sinea-festival-banner-updated";
export const FESTIVAL_BANNER_CTA_HREF = "/deskripsi";

export const DEFAULT_FESTIVAL_BANNER: FestivalBannerConfig = {
  enabled: true,
  desktop: "/banners/desktop.png",
  mobile: "",
  ctaText: "Pelajari & Daftar",
};

export function loadFestivalBannerConfig(): FestivalBannerConfig {
  if (typeof window === "undefined") return DEFAULT_FESTIVAL_BANNER;
  try {
    const raw = window.localStorage.getItem(FESTIVAL_BANNER_STORAGE_KEY);
    if (!raw) return DEFAULT_FESTIVAL_BANNER;
    const parsed = JSON.parse(raw) as Partial<FestivalBannerConfig>;
    return {
      ...DEFAULT_FESTIVAL_BANNER,
      ...parsed,
    };
  } catch {
    return DEFAULT_FESTIVAL_BANNER;
  }
}

export function saveFestivalBannerConfig(config: FestivalBannerConfig) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      FESTIVAL_BANNER_STORAGE_KEY,
      JSON.stringify({
        ...config,
        updatedAt:
          new Date().toLocaleString("id-ID", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          }) + " WIB",
      })
    );
    window.dispatchEvent(new Event(FESTIVAL_BANNER_EVENT));
  } catch {
    // ignore storage quota errors
  }
}

export function resetFestivalBannerConfig() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(FESTIVAL_BANNER_STORAGE_KEY);
  window.dispatchEvent(new Event(FESTIVAL_BANNER_EVENT));
}
