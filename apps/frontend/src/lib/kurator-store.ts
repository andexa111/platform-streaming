export interface KuratorAccount {
  id: string;
  email: string;
  name: string;
  roleLabel: string;
  initials: string;
  canVerifyAdmin: boolean;
}

export const KURATOR_ACCOUNTS: KuratorAccount[] = [
  {
    id: "kurator-1",
    email: "melly@sinea.id",
    name: "Melly",
    roleLabel: "Kurator 1 (Verifikator Adm.)",
    initials: "ML",
    canVerifyAdmin: true,
  },
  {
    id: "kurator-2",
    email: "elang@sinea.id",
    name: "Elang",
    roleLabel: "Kurator 2",
    initials: "EL",
    canVerifyAdmin: false,
  },
  {
    id: "kurator-3",
    email: "agam@sinea.id",
    name: "Agam",
    roleLabel: "Kurator 3",
    initials: "AG",
    canVerifyAdmin: false,
  },
];

export function resolveKuratorAccount(
  email?: string | null,
  fallbackId?: string | null
): KuratorAccount {
  const normalized = (email || "").trim().toLowerCase();
  if (normalized) {
    const byEmail = KURATOR_ACCOUNTS.find((k) => k.email === normalized);
    if (byEmail) return byEmail;
  }
  if (fallbackId) {
    const byId = KURATOR_ACCOUNTS.find((k) => k.id === fallbackId);
    if (byId) return byId;
  }
  return KURATOR_ACCOUNTS[0];
}

export function canKuratorVerifyAdmin(
  email?: string | null,
  activeKuratorId?: string | null,
  role?: string | null
): boolean {
  if (role === "admin" || role === "superadmin") return true;
  if ((email || "").trim().toLowerCase() === "melly@sinea.id") return true;
  return resolveKuratorAccount(email, activeKuratorId).canVerifyAdmin;
}

export function mapAssessmentsToRatings(assessments: any[]): KuratorFilmRating[] {
  const usedIds = new Set<string>();
  return (Array.isArray(assessments) ? assessments : []).map((a: any, idx: number) => {
    const email = (a?.curator?.email || "").trim().toLowerCase();
    let account = KURATOR_ACCOUNTS.find((k) => k.email === email);
    if (!account) {
      account =
        KURATOR_ACCOUNTS.find((k) => !usedIds.has(k.id)) ||
        KURATOR_ACCOUNTS[idx % KURATOR_ACCOUNTS.length];
    }
    usedIds.add(account.id);
    return {
      kuratorId: account.id,
      stars: Math.max(
        1,
        Math.min(5, Math.round((a?.score ?? 80) / 20))
      ) as 1 | 2 | 3 | 4 | 5,
      note: a?.notes || "",
      ratedAt: new Date(a?.createdAt || Date.now()).toLocaleDateString("id-ID"),
    };
  });
}

export function mapApiSubmissionToKuratorFilm(
  s: any,
  resolvePosterUrl: (raw: string) => string
): KuratorFilmItem {
  const assessments: any[] = Array.isArray(s.assessments) ? s.assessments : [];
  return {
    id: String(s.id),
    code: `PST-${new Date(s.submittedAt || Date.now()).getFullYear()}-${String(s.id).padStart(3, "0")}`,
    title: s.title,
    genre: s.genre || "Fiksi",
    year: s.releaseYear || 2026,
    durationMinutes: s.durationMinutes || 15,
    language: "Bahasa Indonesia",
    track: s.ownerRole === "peserta_pelajar" ? "pelajar" : "umum",
    synopsis: s.synopsis || "",
    director:
      Array.isArray(s.crewData?.directors) && s.crewData.directors.length > 0
        ? s.crewData.directors.map((d: any) => d.name).filter(Boolean).join(", ")
        : s.director || s.creator?.fullName || "-",
    productionHouse: s.creator?.phName || s.creator?.schoolName || "-",
    actors: [
      ...(Array.isArray(s.crewData?.actors) ? s.crewData.actors : []),
      ...(Array.isArray(s.crewData?.others) ? s.crewData.others : []),
    ],
    pesertaName: s.creator?.fullName || s.creator?.user?.name || "-",
    pesertaWhatsapp: s.creator?.phone || "-",
    posterUrl: s.posterUrl ? resolvePosterUrl(s.posterUrl) : "",
    posterFileName: s.posterUrl
      ? String(s.posterUrl).split("/").pop() || "Poster"
      : "Belum diunggah",
    gdriveLink: s.gdriveUrl || "",
    originalityDocUrl: s.originalityDocUrl || undefined,
    paymentProofUrl: s.paymentProofUrl || undefined,
    submittedAt:
      new Date(s.submittedAt || Date.now()).toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }) + " WIB",
    ratings: mapAssessmentsToRatings(assessments),
    adminPassed: Boolean(s.adminPassed),
    curationPassed: Boolean(s.curationPassed),
    finalDecision: s.curationPassed
      ? "lolos"
      : s.status === "REJECTED"
        ? "tidak_lolos"
        : "pending",
  };
}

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

export type KurasiDecisionStatus = "pending" | "lolos" | "tidak_lolos";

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
 * Menghitung rata-rata bintang film. Hanya dikembalikan ketika seluruh kurator telah menilai (blind voting per film).
 */
export function getFilmAverageStars(film: KuratorFilmItem): number | null {
  if (film.ratings.length < KURATOR_ACCOUNTS.length) return null;
  const total = film.ratings.reduce((sum, r) => sum + r.stars, 0);
  return Math.round((total / film.ratings.length) * 10) / 10;
}

export function isFilmVotingComplete(film: KuratorFilmItem): boolean {
  return film.ratings.length >= KURATOR_ACCOUNTS.length;
}
