export type SubmissionStatus = "submitted" | "revisi" | "diterima";

export interface SubmissionHistoryItem {
  id: string;
  code: string;
  title: string;
  genre: string;
  durationMinutes: number;
  submittedDate: string;
  status: SubmissionStatus;
  statusLabel: string;
  synopsis: string;
  director: string;
  fileName: string;
  steps: {
    submitted: { date: string; stateLabel: string };
    diterima: { date: string; stateLabel: string };
  };
  revisionNote?: {
    round: number;
    date: string;
    reason: string;
  };
}

export const SUBMISSION_HISTORY_ITEMS: SubmissionHistoryItem[] = [
  {
    id: "sub-1",
    code: "SUB-2026-0142",
    title: "Layar di Ujung Senja",
    genre: "Fiksi",
    durationMinutes: 18,
    submittedDate: "14 Okt 2026",
    status: "diterima",
    statusLabel: "Diterima",
    synopsis:
      "Seorang nelayan muda di pesisir selatan harus memilih antara mempertahankan perahu warisan ayahnya atau merantau ke kota demi membiayai pengobatan adiknya.",
    director: "Dimas Pratama",
    fileName: "layar_di_ujung_senja_1080p.mp4",
    steps: {
      submitted: { date: "14 Okt 2026", stateLabel: "Selesai" },
      diterima: { date: "20 Okt 2026", stateLabel: "Menunggu Tayang di Sinea" },
    },
  },
  {
    id: "sub-2",
    code: "SUB-2026-0138",
    title: "Langkah Kecil di Pelabuhan",
    genre: "Dokumenter",
    durationMinutes: 24,
    submittedDate: "09 Okt 2026",
    status: "submitted",
    statusLabel: "Submitted",
    synopsis:
      "Potret keseharian buruh angkut di Pelabuhan Tanjung Mas yang membangun sekolah darurat bagi anak-anak pekerja malam di sela waktu bongkar muat kapal.",
    director: "Dimas Pratama",
    fileName: "langkah_kecil_pelabuhan_1080p.mp4",
    steps: {
      submitted: { date: "09 Okt 2026", stateLabel: "Ditinjau Admin" },
      diterima: { date: "Menunggu Tinjauan", stateLabel: "Menunggu" },
    },
  },
  {
    id: "sub-3",
    code: "SUB-2026-0119",
    title: "Senandung Kota Tua",
    genre: "Drama",
    durationMinutes: 20,
    submittedDate: "02 Okt 2026",
    status: "diterima",
    statusLabel: "Diterima",
    synopsis:
      "Pertemuan tak terduga antara musisi jalanan lanjut usia dan mahasiswa arsitektur di sudut kota tua membuka kembali kenangan tentang gedung bioskop lama.",
    director: "Dimas Pratama",
    fileName: "senandung_kota_tua_1080p.mp4",
    steps: {
      submitted: { date: "02 Okt 2026", stateLabel: "Selesai" },
      diterima: { date: "07 Okt 2026", stateLabel: "Menunggu Tayang di Sinea" },
    },
  },
  {
    id: "sub-4",
    code: "SUB-2026-0094",
    title: "Kabut Pagi di Lereng Merapi",
    genre: "Eksperimental",
    durationMinutes: 15,
    submittedDate: "25 Sep 2026",
    status: "revisi",
    statusLabel: "Revisi",
    synopsis:
      "Eksplorasi visual dan lanskap suara di lereng Gunung Merapi saat kabut pagi turun menyelimuti ladang warga pasca-erupsi.",
    director: "Dimas Pratama",
    fileName: "kabut_pagi_merapi_1080p.mp4",
    steps: {
      submitted: { date: "25 Sep 2026", stateLabel: "Diminta Revisi" },
      diterima: { date: "Menunggu Revisi", stateLabel: "Menunggu" },
    },
    revisionNote: {
      round: 1,
      date: "27 Sep 2026",
      reason:
        "Audio dialog pada menit 04:12-05:30 mengalami distorsi dan tautan Google Drive belum menyertakan file trailer. Silakan perbaiki lalu ajukan ulang.",
    },
  },
];
