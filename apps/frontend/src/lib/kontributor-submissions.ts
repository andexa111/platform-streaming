export type SubmissionStatus = "submitted" | "revisi" | "diterima" | "ditolak";

export type SubmissionLogType = "submitted" | "revisi" | "diterima" | "ditolak";

export interface SubmissionLogEntry {
  id: string;
  type: SubmissionLogType;
  label: string;
  date: string;
  description: string;
  note?: string;
}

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
  logs: SubmissionLogEntry[];
  revisionNote?: {
    round: number;
    date: string;
    reason: string;
  };
  rejectionNote?: {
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
    logs: [
      {
        id: "log-1-1",
        type: "submitted",
        label: "Submitted",
        date: "14 Okt 2026",
        description: "Film berhasil dikirim ke sistem untuk ditinjau admin.",
      },
      {
        id: "log-1-2",
        type: "diterima",
        label: "Diterima",
        date: "20 Okt 2026",
        description: "Lolos verifikasi dan menunggu jadwal tayang di Sinea.",
      },
    ],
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
    logs: [
      {
        id: "log-2-1",
        type: "submitted",
        label: "Submitted",
        date: "09 Okt 2026",
        description: "Film berhasil dikirim ke sistem dan sedang ditinjau admin.",
      },
    ],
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
    logs: [
      {
        id: "log-3-1",
        type: "submitted",
        label: "Submitted",
        date: "02 Okt 2026",
        description: "Film berhasil dikirim ke sistem untuk ditinjau admin.",
      },
      {
        id: "log-3-2",
        type: "revisi",
        label: "Revisi",
        date: "04 Okt 2026",
        description: "Admin meminta perbaikan metadata kredit kru dan resolusi poster.",
        note: "Mohon lengkapi nama produser pada metadata dan unggah ulang poster dengan rasio 2:3.",
      },
      {
        id: "log-3-3",
        type: "submitted",
        label: "Submitted Ulang",
        date: "05 Okt 2026",
        description: "Data revisi dikirim kembali untuk ditinjau ulang oleh admin.",
      },
      {
        id: "log-3-4",
        type: "diterima",
        label: "Diterima",
        date: "07 Okt 2026",
        description: "Lolos verifikasi dan menunggu jadwal tayang di Sinea.",
      },
    ],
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
    logs: [
      {
        id: "log-4-1",
        type: "submitted",
        label: "Submitted",
        date: "25 Sep 2026",
        description: "Film berhasil dikirim ke sistem untuk ditinjau admin.",
      },
      {
        id: "log-4-2",
        type: "revisi",
        label: "Revisi",
        date: "27 Sep 2026",
        description: "Admin meminta perbaikan berkas sebelum proses verifikasi dilanjutkan.",
        note: "Audio dialog pada menit 04:12-05:30 mengalami distorsi dan tautan Google Drive belum menyertakan file trailer. Silakan perbaiki lalu ajukan ulang.",
      },
    ],
    revisionNote: {
      round: 1,
      date: "27 Sep 2026",
      reason:
        "Audio dialog pada menit 04:12-05:30 mengalami distorsi dan tautan Google Drive belum menyertakan file trailer. Silakan perbaiki lalu ajukan ulang.",
    },
  },
  {
    id: "sub-5",
    code: "SUB-2026-0081",
    title: "Jejak di Balik Layar",
    genre: "Dokumenter",
    durationMinutes: 12,
    submittedDate: "18 Sep 2026",
    status: "ditolak",
    statusLabel: "Ditolak",
    synopsis:
      "Kisah di balik produksi teater keliling di daerah pedalaman yang berjuang mempertahankan panggung tradisional.",
    director: "Dimas Pratama",
    fileName: "jejak_di_balik_layar_1080p.mp4",
    logs: [
      {
        id: "log-5-1",
        type: "submitted",
        label: "Submitted",
        date: "18 Sep 2026",
        description: "Film berhasil dikirim ke sistem untuk ditinjau admin.",
      },
      {
        id: "log-5-2",
        type: "ditolak",
        label: "Ditolak",
        date: "21 Sep 2026",
        description: "Submission ditolak oleh admin. Jatah slot film Anda tidak berkurang.",
        note: "Materi video mengandung musik berhak cipta tanpa izin penggunaan komersial/tayang dan tidak memenuhi ketentuan teknis platform.",
      },
    ],
    rejectionNote: {
      date: "21 Sep 2026",
      reason:
        "Materi video mengandung musik berhak cipta tanpa izin penggunaan komersial/tayang dan tidak memenuhi ketentuan teknis platform.",
    },
  },
];
