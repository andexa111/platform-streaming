import type { Metadata } from "next";
import { slugifyFilmTitle } from "./utils";

async function fetchJsonWithFallback(path: string): Promise<any | null> {
  const candidates = Array.from(
    new Set(
      [
        process.env.INTERNAL_API_URL,
        process.env.NODE_ENV === "production" ? "http://127.0.0.1:3001" : undefined,
        process.env.NEXT_PUBLIC_API_URL,
        process.env.NODE_ENV === "production" ? "https://api.sinea.id" : "http://localhost:3001",
      ].filter((u): u is string => Boolean(u))
    )
  );

  for (const base of candidates) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 2500);
      const res = await fetch(`${base.replace(/\/+$/, "")}${path}`, {
        next: { revalidate: 60 },
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (res.ok) {
        return await res.json();
      }
      if (res.status === 404) {
        return null;
      }
    } catch {
      // Try next candidate backend URL
    }
  }
  return null;
}

async function resolveFilmForMetadata(identifier: string): Promise<any | null> {
  const raw = decodeURIComponent(identifier || "").trim();
  if (!raw || raw.startsWith("mock")) return null;

  if (/^\d+$/.test(raw)) {
    return fetchJsonWithFallback(`/films/${raw}`);
  }

  const bySlug = await fetchJsonWithFallback(`/films/slug/${encodeURIComponent(raw)}`);
  if (bySlug) return bySlug;

  const targetSlug = slugifyFilmTitle(raw);
  if (!targetSlug) return null;

  const listData = await fetchJsonWithFallback("/films?limit=100");
  const items = Array.isArray(listData?.data) ? listData.data : [];
  const matched = items.find((film: any) => {
    const base = slugifyFilmTitle(film?.title || "");
    return base === targetSlug || `${base}-${film?.id}` === targetSlug;
  });

  if (matched?.id) {
    return fetchJsonWithFallback(`/films/${matched.id}`);
  }
  return null;
}

export async function buildFilmMetadata(
  rawIdentifier: string,
  pathPrefix: "movies" | "watch"
): Promise<Metadata> {
  const siteOrigin = (process.env.NEXT_PUBLIC_SITE_URL || "https://sinea.id").replace(/\/+$/, "");

  if (rawIdentifier === "0") {
    const imageUrl = `${siteOrigin}/SINEA%20-%20Logo%20Horisontal.webp`;
    return {
      metadataBase: new URL(siteOrigin),
      title: "Sinea Rekap Acara | Sinea.id",
      description: "Tonton rangkuman keseruan acara Sinea Rekap di Sinea.id.",
      openGraph: {
        title: "Sinea Rekap Acara",
        description: "Tonton rangkuman keseruan acara Sinea Rekap di Sinea.id.",
        url: `${siteOrigin}/${pathPrefix}/0`,
        siteName: "Sinea.id",
        images: [{ url: imageUrl, alt: "Sinea Rekap Acara" }],
      },
      twitter: {
        card: "summary_large_image",
        title: "Sinea Rekap Acara",
        description: "Tonton rangkuman keseruan acara Sinea Rekap di Sinea.id.",
        images: [imageUrl],
      },
    };
  }

  const film = await resolveFilmForMetadata(rawIdentifier);
  if (!film?.id) {
    return {
      metadataBase: new URL(siteOrigin),
      title: "Sinea.id | Storyteller of Vision",
      description:
        "Tonton Film karya sineas independen di Sinea.id. Pembuat film dapat menayangkan karya lewat Festival atau program Kontributor.",
    };
  }

  const rawDescription = String(film.description || "")
    .trim()
    .replace(/\s+/g, " ");
  const description = rawDescription
    ? rawDescription.length > 200
      ? `${rawDescription.slice(0, 197)}...`
      : rawDescription
    : `Tonton film "${film.title}" di Sinea.id.`;

  const versionTag = film.updatedAt ? new Date(film.updatedAt).getTime() : 1;
  let posterUrl = "";
  let isOptimizedPoster = false;
  if (film.poster_url) {
    const rawPoster = String(film.poster_url).trim();
    if (rawPoster.startsWith("/") && !rawPoster.startsWith("/uploads/")) {
      posterUrl = `${siteOrigin}${rawPoster}`;
    } else {
      posterUrl = `${siteOrigin}/api/films/${film.id}/poster.jpg?v=${versionTag}`;
      isOptimizedPoster = true;
    }
  }

  const slug = slugifyFilmTitle(film.title || "");
  const sharePath = pathPrefix === "movies" ? slug || film.id : film.id;
  const canonicalUrl = `${siteOrigin}/${pathPrefix}/${sharePath}`;

  return {
    metadataBase: new URL(siteOrigin),
    title: `${film.title} | Sinea.id`,
    description,
    openGraph: {
      title: film.title,
      description,
      url: canonicalUrl,
      siteName: "Sinea.id",
      type: "video.movie",
      images: posterUrl
        ? [
            isOptimizedPoster
              ? { url: posterUrl, alt: film.title, type: "image/jpeg", width: 600, height: 900 }
              : { url: posterUrl, alt: film.title },
          ]
        : [],
    },
    twitter: {
      card: "summary_large_image",
      title: film.title,
      description,
      images: posterUrl ? [posterUrl] : [],
    },
  };
}

