export type PesertaSubmissionStatus = "submitted";

export interface PesertaSubmissionLogEntry {
  id: string;
  type: PesertaSubmissionStatus;
  label: string;
  date: string;
  description: string;
}

export interface PesertaSubmissionItem {
  id: string;
  code: string;
  title: string;
  genre: string;
  durationMinutes: number;
  submittedDate: string;
  status: PesertaSubmissionStatus;
  statusLabel: string;
  completeness: number;
  synopsis: string;
  director: string;
  fileName: string;
  logs: PesertaSubmissionLogEntry[];
}

export const PESERTA_SUBMISSION_ITEMS: PesertaSubmissionItem[] = [
  {
    id: "psub-1",
    code: "PES-2026-0142",
    title: "Layar di Ujung Senja",
    genre: "Fiksi",
    durationMinutes: 18,
    submittedDate: "14 Okt 2026",
    status: "submitted",
    statusLabel: "Submitted",
    completeness: 100,
    synopsis:
      "Seorang nelayan muda di pesisir selatan harus memilih antara mempertahankan perahu warisan ayahnya atau merantau ke kota demi membiayai pengobatan adiknya.",
    director: "Dimas Pratama",
    fileName: "layar_di_ujung_senja_1080p.mp4",
    logs: [
      {
        id: "plog-1-1",
        type: "submitted",
        label: "Submitted",
        date: "14 Okt 2026",
        description:
          "Film berhasil disubmit dan otomatis masuk tahap penilaian kurasi festival.",
      },
    ],
  },
  {
    id: "psub-2",
    code: "PES-2026-0138",
    title: "Langkah Kecil di Pelabuhan",
    genre: "Dokumenter",
    durationMinutes: 24,
    submittedDate: "09 Okt 2026",
    status: "submitted",
    statusLabel: "Submitted",
    completeness: 85,
    synopsis:
      "Potret keseharian buruh angkut di Pelabuhan Tanjung Mas yang membangun sekolah darurat bagi anak-anak pekerja malam di sela waktu bongkar muat kapal.",
    director: "Dimas Pratama",
    fileName: "langkah_kecil_pelabuhan_1080p.mp4",
    logs: [
      {
        id: "plog-2-1",
        type: "submitted",
        label: "Submitted",
        date: "09 Okt 2026",
        description:
          "Film berhasil disubmit dan otomatis masuk tahap penilaian kurasi festival.",
      },
    ],
  },
  {
    id: "psub-3",
    code: "PES-2026-0119",
    title: "Senandung Kota Tua",
    genre: "Drama",
    durationMinutes: 20,
    submittedDate: "02 Okt 2026",
    status: "submitted",
    statusLabel: "Submitted",
    completeness: 95,
    synopsis:
      "Pertemuan tak terduga antara musisi jalanan lanjut usia dan mahasiswa arsitektur di sudut kota tua membuka kembali kenangan tentang gedung bioskop lama.",
    director: "Dimas Pratama",
    fileName: "senandung_kota_tua_1080p.mp4",
    logs: [
      {
        id: "plog-3-1",
        type: "submitted",
        label: "Submitted",
        date: "02 Okt 2026",
        description:
          "Film berhasil disubmit dan otomatis masuk tahap penilaian kurasi festival.",
      },
    ],
  },
  {
    id: "psub-4",
    code: "PES-2026-0094",
    title: "Kabut Pagi di Lereng Merapi",
    genre: "Eksperimental",
    durationMinutes: 15,
    submittedDate: "25 Sep 2026",
    status: "submitted",
    statusLabel: "Submitted",
    completeness: 75,
    synopsis:
      "Eksplorasi visual dan lanskap suara di lereng Gunung Merapi saat kabut pagi turun menyelimuti ladang warga pasca-erupsi.",
    director: "Dimas Pratama",
    fileName: "kabut_pagi_merapi_1080p.mp4",
    logs: [
      {
        id: "plog-4-1",
        type: "submitted",
        label: "Submitted",
        date: "25 Sep 2026",
        description:
          "Film berhasil disubmit dan otomatis masuk tahap penilaian kurasi festival.",
      },
    ],
  },
];
