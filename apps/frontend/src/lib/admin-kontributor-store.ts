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
  productionHouse: string;
  actors: FilmActorItem[];
  kontributorName: string;
  kontributorWhatsapp: string;
  posterUrl: string;
  posterFileName: string;
  gdriveLink: string;
  agreementAccepted: boolean;
  submittedAt: string;
  status: AdminFilmReviewStatus;
  revisionNote?: string;
  reviewedAt?: string;
}

const REG_STORAGE_KEY = "sinea_admin_kontributor_registrations_v1";
const FILM_STORAGE_KEY = "sinea_admin_kontributor_films_v1";

export const INITIAL_KONTRIBUTOR_REGISTRATIONS: KontributorRegistrationItem[] = [
  {
    id: "kreg-1",
    code: "KTR-2026-041",
    fullName: "Dimas Pratama",
    email: "dimas.pratama@gmail.com",
    whatsapp: "081234567890",
    ktpFileName: "KTP_Dimas_Pratama.jpg",
    ktpPreviewUrl: "/banners/desktop.png",
    submittedAt: "13 Des 2026, 09:15 WIB",
    status: "pending",
  },
  {
    id: "kreg-2",
    code: "KTR-2026-040",
    fullName: "Nadia Kusuma",
    email: "nadia.kusuma@studioaksara.id",
    whatsapp: "085712349876",
    ktpFileName: "KTP_Nadia_Kusuma.png",
    ktpPreviewUrl: "/banners/desktop.png",
    submittedAt: "12 Des 2026, 16:40 WIB",
    status: "pending",
  },
  {
    id: "kreg-3",
    code: "KTR-2026-039",
    fullName: "Bima Saputra",
    email: "bima.saputra@gmail.com",
    whatsapp: "082198765432",
    ktpFileName: "KTP_Bima_Saputra.jpg",
    ktpPreviewUrl: "/banners/desktop.png",
    submittedAt: "11 Des 2026, 14:22 WIB",
    status: "approved",
    reviewedAt: "11 Des 2026, 17:05 WIB",
  },
  {
    id: "kreg-4",
    code: "KTR-2026-038",
    fullName: "Raka Mahendra",
    email: "raka.m@sinemakecil.com",
    whatsapp: "081355667788",
    ktpFileName: "KTP_Raka_Blur.jpg",
    ktpPreviewUrl: "/banners/desktop.png",
    submittedAt: "10 Des 2026, 11:08 WIB",
    status: "rejected",
    rejectionNote: "Foto KTP terlalu buram sehingga NIK dan nama tidak terbaca jelas. Silakan unggah ulang dengan pencahayaan terang.",
    reviewedAt: "10 Des 2026, 15:30 WIB",
  },
  {
    id: "kreg-5",
    code: "KTR-2026-037",
    fullName: "Siti Rahmawati",
    email: "siti.rahma@karya.id",
    whatsapp: "087844332211",
    ktpFileName: "KTP_Siti_Rahmawati.jpg",
    ktpPreviewUrl: "/banners/desktop.png",
    submittedAt: "09 Des 2026, 19:45 WIB",
    status: "approved",
    reviewedAt: "10 Des 2026, 09:10 WIB",
  },
  {
    id: "kreg-6",
    code: "KTR-2026-036",
    fullName: "Fajar Nugroho",
    email: "fajar.nugroho@gmail.com",
    whatsapp: "089611223344",
    ktpFileName: "KTP_Fajar_Nugroho.jpg",
    ktpPreviewUrl: "/banners/desktop.png",
    submittedAt: "08 Des 2026, 10:12 WIB",
    status: "pending",
  },
];

export const INITIAL_KONTRIBUTOR_FILMS: KontributorFilmReviewItem[] = [
  {
    id: "kfilm-1",
    code: "SUB-2026-019",
    title: "Langkah Kecil di Pelabuhan",
    genre: "Dokumenter",
    year: 2026,
    durationMinutes: 24,
    language: "Bahasa Indonesia",
    synopsis:
      "Kisah keseharian pekerja pelabuhan tradisional di pesisir utara Jawa yang bertahan di tengah perubahan zaman dan modernisasi logistik.",
    director: "Dimas Pratama",
    productionHouse: "Pesisir Sinema",
    actors: [
      { name: "Pak Slamet", role: "Narasumber Utama" },
      { name: "Hendra Wijaya", role: "Koordinator Dermaga" },
    ],
    kontributorName: "Dimas Pratama",
    kontributorWhatsapp: "081234567890",
    posterUrl: "/banners/desktop.png",
    posterFileName: "Poster_Langkah_Kecil.jpg",
    gdriveLink: "https://drive.google.com/drive/folders/1LangkahKecilPelabuhanSinea",
    agreementAccepted: true,
    submittedAt: "13 Des 2026, 08:30 WIB",
    status: "submitted",
  },
  {
    id: "kfilm-2",
    code: "SUB-2026-018",
    title: "Kabut Pagi di Lereng Merapi",
    genre: "Horror, Mystery",
    year: 2025,
    durationMinutes: 15,
    language: "Bahasa Jawa",
    synopsis:
      "Seorang fotografer dokumenter terjebak kabut tebal di desa lereng gunung dan menemukan arsip suara lama yang mengungkap misteri desa tersebut.",
    director: "Nadia Kusuma",
    productionHouse: "Studio Aksara",
    actors: [
      { name: "Bagas Prakoso", role: "Ardi (Fotografer)" },
      { name: "Mbah Sastro", role: "Penjaga Arsip Desa" },
    ],
    kontributorName: "Nadia Kusuma",
    kontributorWhatsapp: "085712349876",
    posterUrl: "/banners/desktop.png",
    posterFileName: "Poster_Kabut_Merapi.png",
    gdriveLink: "https://drive.google.com/drive/folders/1KabutPagiMerapiSinea",
    agreementAccepted: true,
    submittedAt: "12 Des 2026, 14:10 WIB",
    status: "submitted",
  },
  {
    id: "kfilm-3",
    code: "SUB-2026-017",
    title: "Suara dari Gang Sempit",
    genre: "Drama",
    year: 2026,
    durationMinutes: 19,
    language: "Bahasa Indonesia",
    synopsis:
      "Dua saudara yang tinggal di rumah petak padat kota berjuang mempertahankan bengkel radio peninggalan ayah mereka.",
    director: "Bima Saputra",
    productionHouse: "Layar Mandiri",
    actors: [
      { name: "Reno Alamsyah", role: "Raka" },
      { name: "Putri Maharani", role: "Dina" },
    ],
    kontributorName: "Bima Saputra",
    kontributorWhatsapp: "082198765432",
    posterUrl: "/banners/desktop.png",
    posterFileName: "Poster_Gang_Sempit.jpg",
    gdriveLink: "https://drive.google.com/drive/folders/1SuaraGangSempitSinea",
    agreementAccepted: true,
    submittedAt: "11 Des 2026, 11:20 WIB",
    status: "revisi",
    revisionNote:
      "Folder Google Drive baru berisi file film full saja, file trailer belum tersedia. Mohon tambahkan trailer dan pastikan akses link diatur ke 'Siapa saja yang memiliki link'.",
    reviewedAt: "11 Des 2026, 16:45 WIB",
  },
  {
    id: "kfilm-4",
    code: "SUB-2026-016",
    title: "Layar di Ujung Senja",
    genre: "Drama, Fiksi",
    year: 2026,
    durationMinutes: 18,
    language: "Bahasa Indonesia",
    synopsis:
      "Seorang proyektoris bioskop keliling terakhir di kampung pesisir berupaya memutar satu film terakhir sebelum alat proyektornya rusak permanen.",
    director: "Siti Rahmawati",
    productionHouse: "Karya Film Nusantara",
    actors: [
      { name: "Darmawan", role: "Pak Harjo (Proyektoris)" },
      { name: "Laila Sari", role: "Rani" },
    ],
    kontributorName: "Siti Rahmawati",
    kontributorWhatsapp: "087844332211",
    posterUrl: "/banners/desktop.png",
    posterFileName: "Poster_Layar_Senja.jpg",
    gdriveLink: "https://drive.google.com/drive/folders/1LayarUjungSenjaSinea",
    agreementAccepted: true,
    submittedAt: "09 Des 2026, 17:00 WIB",
    status: "diterima",
    reviewedAt: "10 Des 2026, 10:15 WIB",
  },
  {
    id: "kfilm-5",
    code: "SUB-2026-015",
    title: "Catatan Hujan Bulan Juni",
    genre: "Romansa, Drama",
    year: 2025,
    durationMinutes: 21,
    language: "Bahasa Indonesia",
    synopsis:
      "Pertemuan tak sengaja dua penumpang kereta lokal di stasiun kecil membawa mereka menyusuri kembali kenangan masa kuliah.",
    director: "Fajar Nugroho",
    productionHouse: "Awan Selatan",
    actors: [
      { name: "Kevin Pratama", role: "Bintang" },
      { name: "Ayu Lestari", role: "Nadia" },
    ],
    kontributorName: "Fajar Nugroho",
    kontributorWhatsapp: "089611223344",
    posterUrl: "/banners/desktop.png",
    posterFileName: "Poster_Catatan_Hujan.jpg",
    gdriveLink: "https://drive.google.com/drive/folders/1CatatanHujanJuniSinea",
    agreementAccepted: true,
    submittedAt: "08 Des 2026, 09:45 WIB",
    status: "diterima",
    reviewedAt: "09 Des 2026, 13:20 WIB",
  },
  {
    id: "kfilm-6",
    code: "SUB-2026-014",
    title: "Senyum di Balik Topeng",
    genre: "Dokumenter, Budaya",
    year: 2026,
    durationMinutes: 27,
    language: "Bahasa Jawa",
    synopsis:
      "Potret generasi muda perajin topeng kayu yang mencoba membawa seni tradisi masuk ke panggung modern.",
    director: "Raka Mahendra",
    productionHouse: "Sinema Kecil",
    actors: [{ name: "Mas Yoga", role: "Perajin Topeng" }],
    kontributorName: "Raka Mahendra",
    kontributorWhatsapp: "081355667788",
    posterUrl: "/banners/desktop.png",
    posterFileName: "Poster_Balik_Topeng.jpg",
    gdriveLink: "https://drive.google.com/drive/folders/1SenyumBalikTopengSinea",
    agreementAccepted: true,
    submittedAt: "07 Des 2026, 15:05 WIB",
    status: "submitted",
  },
];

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
