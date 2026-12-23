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

export const INITIAL_PESERTA_REGISTRATIONS: PesertaRegistrationItem[] = [
  {
    id: "preg-1",
    code: "PST-2026-108",
    fullName: "Naufal Ramadhan",
    email: "naufal.ramadhan@gmail.com",
    whatsapp: "081288990011",
    track: "pelajar",
    institution: "SMK Negeri 2 Kudus",
    documentLabel: "Surat Kepala Sekolah",
    documentFileName: "Surat_Kepsek_Naufal_SMKN2.jpg",
    documentPreviewUrl: "/banners/desktop.png",
    submittedAt: "13 Des 2026, 09:40 WIB",
    status: "pending",
  },
  {
    id: "preg-2",
    code: "PST-2026-107",
    fullName: "Aulia Rahma",
    email: "aulia.rahma@sinema.id",
    whatsapp: "085722334455",
    track: "umum",
    documentLabel: "KTP",
    documentFileName: "KTP_Aulia_Rahma.jpg",
    documentPreviewUrl: "/banners/desktop.png",
    submittedAt: "12 Des 2026, 17:15 WIB",
    status: "pending",
  },
  {
    id: "preg-3",
    code: "PST-2026-106",
    fullName: "Gilang Permana",
    email: "gilang.permana@gmail.com",
    whatsapp: "082133445566",
    track: "pelajar",
    institution: "SMA Negeri 1 Semarang",
    documentLabel: "Surat Kepala Sekolah",
    documentFileName: "Surat_Pengantar_SMAN1_Gilang.jpg",
    documentPreviewUrl: "/banners/desktop.png",
    submittedAt: "12 Des 2026, 11:05 WIB",
    status: "approved",
    reviewedAt: "12 Des 2026, 14:20 WIB",
  },
  {
    id: "preg-4",
    code: "PST-2026-105",
    fullName: "Dewi Lestari",
    email: "dewi.lestari@karya.id",
    whatsapp: "087855667788",
    track: "umum",
    documentLabel: "KTP",
    documentFileName: "KTP_Dewi_Lestari.png",
    documentPreviewUrl: "/banners/desktop.png",
    submittedAt: "11 Des 2026, 16:30 WIB",
    status: "approved",
    reviewedAt: "11 Des 2026, 18:10 WIB",
  },
  {
    id: "preg-5",
    code: "PST-2026-104",
    fullName: "Reza Mahendra",
    email: "reza.m@pelajar.sch.id",
    whatsapp: "089511223344",
    track: "pelajar",
    institution: "SMK Multimedia Nusantara",
    documentLabel: "Surat Kepala Sekolah",
    documentFileName: "Surat_Reza_Tanpa_Stempel.jpg",
    documentPreviewUrl: "/banners/desktop.png",
    submittedAt: "10 Des 2026, 13:50 WIB",
    status: "rejected",
    rejectionNote:
      "Surat pengantar belum memiliki tanda tangan dan stempel resmi sekolah. Mohon unggah ulang dokumen yang sudah ditandatangani kepala sekolah.",
    reviewedAt: "10 Des 2026, 17:00 WIB",
  },
  {
    id: "preg-6",
    code: "PST-2026-103",
    fullName: "Indah Puspita",
    email: "indah.puspita@gmail.com",
    whatsapp: "081366778899",
    track: "umum",
    documentLabel: "KTP",
    documentFileName: "KTP_Indah_Puspita.jpg",
    documentPreviewUrl: "/banners/desktop.png",
    submittedAt: "09 Des 2026, 10:25 WIB",
    status: "pending",
  },
];

export const INITIAL_KURATOR_FILMS: KuratorFilmItem[] = [
  {
    id: "kuri-1",
    code: "FEST-2026-021",
    title: "Senja di Pelabuhan Sunda",
    genre: "Drama, Fiksi",
    year: 2026,
    durationMinutes: 18,
    language: "Bahasa Indonesia",
    track: "umum",
    synopsis:
      "Dua remaja yang tumbuh di sekitar pelabuhan tua menemukan kaset rekaman lama yang mempertemukan kembali keluarga mereka setelah sepuluh tahun terpisah.",
    director: "Dewi Lestari",
    productionHouse: "Pesisir Muda",
    actors: [
      { name: "Arga Putra", role: "Raka" },
      { name: "Nadia Salsabila", role: "Sari" },
    ],
    pesertaName: "Dewi Lestari",
    pesertaWhatsapp: "087855667788",
    posterUrl: "/banners/desktop.png",
    posterFileName: "Poster_Senja_Pelabuhan.jpg",
    gdriveLink: "https://drive.google.com/drive/folders/1SenjaPelabuhanSunda",
    submittedAt: "12 Des 2026, 15:20 WIB",
    ratings: [
      {
        kuratorId: "kurator-2",
        stars: 5,
        note: "Penuturan visual kuat, ritme editing rapi, dan performa aktor utama sangat natural.",
        ratedAt: "12 Des 2026, 19:10 WIB",
      },
      {
        kuratorId: "kurator-3",
        stars: 4,
        note: "Cerita menyentuh dan sinematografi bagus, hanya transisi suara di babak kedua bisa sedikit lebih halus.",
        ratedAt: "13 Des 2026, 08:05 WIB",
      },
      {
        kuratorId: "kurator-4",
        stars: 5,
        note: "Sangat layak masuk program utama. Pesan lokalnya terasa autentik.",
        ratedAt: "13 Des 2026, 09:30 WIB",
      },
    ],
    finalDecision: "pending",
  },
  {
    id: "kuri-2",
    code: "FEST-2026-020",
    title: "Bel Istirahat Terakhir",
    genre: "Drama, Remaja",
    year: 2026,
    durationMinutes: 14,
    language: "Bahasa Indonesia",
    track: "pelajar",
    synopsis:
      "Tiga siswa kelas akhir berusaha menyelesaikan film tugas akhir mereka sebelum ruang ekskul fotografi sekolah dibongkar untuk renovasi.",
    director: "Gilang Permana",
    productionHouse: "Ekskul Sinema SMAN 1",
    actors: [
      { name: "Dimas Fikri", role: "Budi" },
      { name: "Tasya Amelia", role: "Kina" },
    ],
    pesertaName: "Gilang Permana",
    pesertaWhatsapp: "082133445566",
    posterUrl: "/banners/desktop.png",
    posterFileName: "Poster_Bel_Istirahat.jpg",
    gdriveLink: "https://drive.google.com/drive/folders/1BelIstirahatTerakhir",
    submittedAt: "11 Des 2026, 14:00 WIB",
    ratings: [
      {
        kuratorId: "kurator-1",
        stars: 4,
        note: "Ide cerita dekat dengan kehidupan pelajar, komposisi kamera sudah matang untuk kategori pelajar.",
        ratedAt: "11 Des 2026, 20:15 WIB",
      },
      {
        kuratorId: "kurator-2",
        stars: 4,
        note: "Dialog terasa jujur dan tidak dibuat-buat.",
        ratedAt: "12 Des 2026, 10:00 WIB",
      },
      {
        kuratorId: "kurator-3",
        stars: 5,
        note: "Sangat segar untuk kategori pelajar, pencahayaan di adegan penutup berkesan.",
        ratedAt: "12 Des 2026, 13:45 WIB",
      },
      {
        kuratorId: "kurator-4",
        stars: 4,
        note: "Baik secara keseluruhan, layak lolos seleksi.",
        ratedAt: "12 Des 2026, 16:30 WIB",
      },
    ],
    finalDecision: "lolos",
  },
  {
    id: "kuri-3",
    code: "FEST-2026-019",
    title: "Pagi di Pasar Klewer",
    genre: "Dokumenter",
    year: 2026,
    durationMinutes: 20,
    language: "Bahasa Jawa",
    track: "umum",
    synopsis:
      "Dokumentasi keseharian para penjahit dan pedagang batik generasi ketiga yang menjaga tradisi kain tulis di tengah gempuran kain cetak massal.",
    director: "Indah Puspita",
    productionHouse: "Lensa Tengah",
    actors: [{ name: "Ibu Wati", role: "Perajin Batik" }],
    pesertaName: "Indah Puspita",
    pesertaWhatsapp: "081366778899",
    posterUrl: "/banners/desktop.png",
    posterFileName: "Poster_Pasar_Klewer.jpg",
    gdriveLink: "https://drive.google.com/drive/folders/1PagiPasarKlewer",
    submittedAt: "10 Des 2026, 18:10 WIB",
    ratings: [
      {
        kuratorId: "kurator-3",
        stars: 4,
        note: "Riset subjek mendalam dan wawancara mengalir natural.",
        ratedAt: "11 Des 2026, 09:20 WIB",
      },
    ],
    finalDecision: "pending",
  },
  {
    id: "kuri-4",
    code: "FEST-2026-018",
    title: "Lampu Merah Menjelang Subuh",
    genre: "Thriller, Mystery",
    year: 2025,
    durationMinutes: 16,
    language: "Bahasa Indonesia",
    track: "umum",
    synopsis:
      "Seorang pengemudi pengiriman malam menerima paket tanpa alamat tujuan jelas yang membawanya berputar di persimpangan kota yang sama.",
    director: "Aulia Rahma",
    productionHouse: "Sinema Malam",
    actors: [{ name: "Farhan Hakim", role: "Reno" }],
    pesertaName: "Aulia Rahma",
    pesertaWhatsapp: "085722334455",
    posterUrl: "/banners/desktop.png",
    posterFileName: "Poster_Lampu_Merah.jpg",
    gdriveLink: "https://drive.google.com/drive/folders/1LampuMerahSubuh",
    submittedAt: "09 Des 2026, 21:05 WIB",
    ratings: [],
    finalDecision: "pending",
  },
  {
    id: "kuri-5",
    code: "FEST-2026-017",
    title: "Surat untuk Pak Guru",
    genre: "Drama, Keluarga",
    year: 2026,
    durationMinutes: 12,
    language: "Bahasa Indonesia",
    track: "pelajar",
    synopsis:
      "Menjelang masa pensiun guru musik sekolah dasar di desa kecil, murid-muridnya diam-diam menyiapkan persembahan lagu terakhir.",
    director: "Naufal Ramadhan",
    productionHouse: "Karya Pelajar Kudus",
    actors: [
      { name: "Pak Hendro", role: "Guru Musik" },
      { name: "Rafi Akbar", role: "Dika" },
    ],
    pesertaName: "Naufal Ramadhan",
    pesertaWhatsapp: "081288990011",
    posterUrl: "/banners/desktop.png",
    posterFileName: "Poster_Surat_Pak_Guru.jpg",
    gdriveLink: "https://drive.google.com/drive/folders/1SuratPakGuru",
    submittedAt: "08 Des 2026, 13:15 WIB",
    ratings: [
      {
        kuratorId: "kurator-1",
        stars: 3,
        note: "Cerita hangat, tetapi kualitas audio di beberapa dialog luar ruangan masih kurang bersih.",
        ratedAt: "09 Des 2026, 11:00 WIB",
      },
      {
        kuratorId: "kurator-2",
        stars: 4,
        note: "Akting anak-anak natural dan alur emosionalnya sampai.",
        ratedAt: "09 Des 2026, 15:40 WIB",
      },
    ],
    finalDecision: "pending",
  },
];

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
