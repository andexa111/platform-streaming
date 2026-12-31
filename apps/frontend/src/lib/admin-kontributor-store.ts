export type KontributorVerifyStatus = "pending" | "approved" | "rejected";

export interface KontributorRegistrationItem {
  id: string;
  code: string;
  fullName: string;
  email: string;
  whatsapp: string;
  ktpFileName: string;
  ktpPreviewUrl: string;
  submittedAt: string;
  status: KontributorVerifyStatus;
  rejectionNote?: string;
  reviewedAt?: string;
}

export type AdminFilmReviewStatus = "submitted" | "revisi" | "diterima";

export interface FilmActorItem {
  name: string;
  role: string;
  photo_url?: string;
}

export interface KontributorFilmReviewItem {
  id: string;
  code: string;
  title: string;
  genre: string;
  year: number;
  durationMinutes: number;
  language: string;
  synopsis: string;
  director: string;
  directors?: { name: string; photo_url?: string }[];
  producers?: { name: string; photo_url?: string }[];
  productionHouse: string;
  actors: FilmActorItem[];
  others?: FilmActorItem[];
  kontributorName: string;
  kontributorWhatsapp: string;
  posterUrl: string;
  posterFileName: string;
  gdriveLink: string;
  originalityDocUrl?: string;
  paymentProofUrl?: string;
  agreementAccepted: boolean;
  submittedAt: string;
  status: AdminFilmReviewStatus;
  revisionNote?: string;
  reviewedAt?: string;
}

const REG_STORAGE_KEY = "sinea_admin_kontributor_registrations_v1";
const FILM_STORAGE_KEY = "sinea_admin_kontributor_films_v1";

export const INITIAL_KONTRIBUTOR_REGISTRATIONS: KontributorRegistrationItem[] = [];

export const INITIAL_KONTRIBUTOR_FILMS: KontributorFilmReviewItem[] = [];

export function loadKontributorRegistrations(): KontributorRegistrationItem[] {
  if (typeof window === "undefined") return INITIAL_KONTRIBUTOR_REGISTRATIONS;
  try {
    const raw = window.localStorage.getItem(REG_STORAGE_KEY);
    if (!raw) return INITIAL_KONTRIBUTOR_REGISTRATIONS;
    const parsed = JSON.parse(raw) as KontributorRegistrationItem[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : INITIAL_KONTRIBUTOR_REGISTRATIONS;
  } catch {
    return INITIAL_KONTRIBUTOR_REGISTRATIONS;
  }
}

export function saveKontributorRegistrations(items: KontributorRegistrationItem[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(REG_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore quota errors
  }
}

export function loadKontributorFilms(): KontributorFilmReviewItem[] {
  if (typeof window === "undefined") return INITIAL_KONTRIBUTOR_FILMS;
  try {
    const raw = window.localStorage.getItem(FILM_STORAGE_KEY);
    if (!raw) return INITIAL_KONTRIBUTOR_FILMS;
    const parsed = JSON.parse(raw) as Partial<KontributorFilmReviewItem>[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return INITIAL_KONTRIBUTOR_FILMS;
    }
    return parsed.map((item) => {
      const fallback = INITIAL_KONTRIBUTOR_FILMS.find((f) => f.id === item.id);
      return {
        language: "Bahasa Indonesia",
        actors: [],
        posterFileName: "poster.jpg",
        agreementAccepted: true,
        ...fallback,
        ...item,
      } as KontributorFilmReviewItem;
    });
  } catch {
    return INITIAL_KONTRIBUTOR_FILMS;
  }
}

export function saveKontributorFilms(items: KontributorFilmReviewItem[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(FILM_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore quota errors
  }
}
