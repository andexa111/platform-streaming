export interface KuratorAccount {
  id: string;
  name: string;
  roleLabel: string;
  initials: string;
}

export const KURATOR_ACCOUNTS: KuratorAccount[] = [
  { id: "kurator-1", name: "Rizky Mahendra", roleLabel: "Kurator 1", initials: "RM" },
  { id: "kurator-2", name: "Larasati Putri", roleLabel: "Kurator 2", initials: "LP" },
  { id: "kurator-3", name: "Bagus Prakoso", roleLabel: "Kurator 3", initials: "BP" },
  { id: "kurator-4", name: "Sinta Dewi", roleLabel: "Kurator 4", initials: "SD" },
];

export const STAR_LABELS: Record<number, string> = {
  1: "Sangat Kurang",
  2: "Kurang",
  3: "Cukup",
  4: "Baik",
  5: "Sangat Baik",
};

export type PesertaTrack = "umum" | "pelajar";
export type PesertaVerifyStatus = "pending" | "approved" | "rejected";

export interface PesertaRegistrationItem {
  id: string;
  code: string;
  fullName: string;
  email: string;
  whatsapp: string;
  track: PesertaTrack;
  institution?: string;
  documentLabel: "KTP" | "Surat Kepala Sekolah";
  documentFileName: string;
  documentPreviewUrl: string;
  submittedAt: string;
  status: PesertaVerifyStatus;
  rejectionNote?: string;
  reviewedAt?: string;
}

export interface KuratorFilmRating {
  kuratorId: string;
  stars: 1 | 2 | 3 | 4 | 5;
  note: string;
  ratedAt: string;
}

export interface KuratorFilmActor {
  name: string;
  role: string;
}

export type KurasiDecisionStatus = "pending" | "lolos";

export interface KuratorFilmItem {
  id: string;
  code: string;
  title: string;
  genre: string;
  year: number;
  durationMinutes: number;
  language: string;
  track: PesertaTrack;
  synopsis: string;
  director: string;
  productionHouse: string;
  actors: KuratorFilmActor[];
  pesertaName: string;
  pesertaWhatsapp: string;
  posterUrl: string;
  posterFileName: string;
  gdriveLink: string;
  originalityDocUrl?: string;
  paymentProofUrl?: string;
  submittedAt: string;
  ratings: KuratorFilmRating[];
  finalDecision: KurasiDecisionStatus;
  adminPassed?: boolean;
  curationPassed?: boolean;
}

export const ACTIVE_KURATOR_STORAGE_KEY = "sinea_active_kurator_id_v1";
export const KURATOR_PESERTA_REG_STORAGE_KEY = "sinea_kurator_peserta_regs_v1";
export const KURATOR_FILMS_STORAGE_KEY = "sinea_kurator_films_v1";
export const KURATOR_STATE_EVENT = "sinea-kurator-state-updated";

export const INITIAL_PESERTA_REGISTRATIONS: PesertaRegistrationItem[] = [];

export const INITIAL_KURATOR_FILMS: KuratorFilmItem[] = [];

export function getActiveKuratorId(): string {
  if (typeof window === "undefined") return KURATOR_ACCOUNTS[0].id;
  const saved = window.localStorage.getItem(ACTIVE_KURATOR_STORAGE_KEY);
  return KURATOR_ACCOUNTS.some((k) => k.id === saved)
    ? (saved as string)
    : KURATOR_ACCOUNTS[0].id;
}

export function setActiveKuratorId(id: string) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(ACTIVE_KURATOR_STORAGE_KEY, id);
  window.dispatchEvent(new Event(KURATOR_STATE_EVENT));
}

export function loadPesertaRegistrations(): PesertaRegistrationItem[] {
  if (typeof window === "undefined") return INITIAL_PESERTA_REGISTRATIONS;
  try {
    const raw = window.localStorage.getItem(KURATOR_PESERTA_REG_STORAGE_KEY);
    if (!raw) return INITIAL_PESERTA_REGISTRATIONS;
    const parsed = JSON.parse(raw) as PesertaRegistrationItem[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : INITIAL_PESERTA_REGISTRATIONS;
  } catch {
    return INITIAL_PESERTA_REGISTRATIONS;
  }
}

export function savePesertaRegistrations(items: PesertaRegistrationItem[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      KURATOR_PESERTA_REG_STORAGE_KEY,
      JSON.stringify(items)
    );
    window.dispatchEvent(new Event(KURATOR_STATE_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function loadKuratorFilms(): KuratorFilmItem[] {
  if (typeof window === "undefined") return INITIAL_KURATOR_FILMS;
  try {
    const raw = window.localStorage.getItem(KURATOR_FILMS_STORAGE_KEY);
    if (!raw) return INITIAL_KURATOR_FILMS;
    const parsed = JSON.parse(raw) as KuratorFilmItem[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : INITIAL_KURATOR_FILMS;
  } catch {
    return INITIAL_KURATOR_FILMS;
  }
}

export function saveKuratorFilms(items: KuratorFilmItem[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KURATOR_FILMS_STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event(KURATOR_STATE_EVENT));
  } catch {
    // ignore storage errors
  }
}

/**
 * Menghitung rata-rata bintang film. Hanya dikembalikan ketika seluruh 4 kurator telah menilai (blind voting per film).
 */
export function getFilmAverageStars(film: KuratorFilmItem): number | null {
  if (film.ratings.length < KURATOR_ACCOUNTS.length) return null;
  const total = film.ratings.reduce((sum, r) => sum + r.stars, 0);
  return Math.round((total / film.ratings.length) * 10) / 10;
}

export function isFilmVotingComplete(film: KuratorFilmItem): boolean {
  return film.ratings.length >= KURATOR_ACCOUNTS.length;
}
