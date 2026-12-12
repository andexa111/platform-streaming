export type SubmissionStatus = "tayang" | "diverifikasi" | "ditolak";

export type TimelineStepKey = "submit" | "verifikasi" | "hasil";

export interface TimelineStepNote {
  author: string;
  date: string;
  body: string;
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
  hasFfbaAward?: boolean;
  synopsis: string;
  director: string;
  fileName: string;
  steps: {
    submit: { date: string; stateLabel: string };
    verifikasi: { date: string; stateLabel: string };
    hasil: { date: string; stateLabel: string };
  };
  notes: Record<TimelineStepKey, TimelineStepNote>;
  defaultNoteKey: TimelineStepKey;
}

export const SUBMISSION_HISTORY_ITEMS: SubmissionHistoryItem[] = [
  {
    id: "sub-1",
    code: "SUB-2026-0142",
    title: "Layar di Ujung Senja",
    genre: "Fiksi",
    durationMinutes: 18,
    submittedDate: "14 Okt 2026",
    status: "tayang",
    statusLabel: "Tayang di Sinea",
    hasFfbaAward: true,
    synopsis:
      "Seorang nelayan muda di pesisir selatan harus memilih antara mempertahankan perahu warisan ayahnya atau merantau ke kota demi membiayai pengobatan adiknya.",
    director: "Dimas Pratama",
    fileName: "layar_di_ujung_senja_1080p.mp4",
    steps: {
      submit: { date: "14 Okt 2026", stateLabel: "Selesai" },
      verifikasi: { date: "16 Okt 2026", stateLabel: "Selesai" },
      hasil: { date: "20 Okt 2026", stateLabel: "Tahap Saat Ini" },
    },
    notes: {
      submit: {
        author: "Sistem Submission Sinea",
        date: "14 Okt 2026",
        body: "Berkas film dan metadata untuk Layar di Ujung Senja berhasil diterima ke dalam antrean verifikasi teknis.",
      },
      verifikasi: {
        author: "Tim Verifikasi Teknis",
        date: "16 Okt 2026",
        body: "Kualitas video 1080p H.264, audio stereo, serta kelengkapan surat pernyataan hak cipta dinyatakan lolos verifikasi.",
      },
      hasil: {
        author: "Tim Kurasi Sinea",
        date: "20 Okt 2026",
        body: "Film Layar di Ujung Senja telah resmi tayang di katalog Sinea dan dapat diakses oleh seluruh penonton. Terima kasih atas kontribusi Anda di FFAB 2027.",
      },
    },
    defaultNoteKey: "hasil",
  },
  {
    id: "sub-2",
    code: "SUB-2026-0138",
    title: "Langkah Kecil di Pelabuhan",
    genre: "Dokumenter",
    durationMinutes: 24,
    submittedDate: "09 Okt 2026",
    status: "diverifikasi",
    statusLabel: "Diverifikasi",
    hasFfbaAward: false,
    synopsis:
      "Potret keseharian buruh angkut di Pelabuhan Tanjung Mas yang membangun sekolah darurat bagi anak-anak pekerja malam di sela waktu bongkar muat kapal.",
    director: "Dimas Pratama",
    fileName: "langkah_kecil_pelabuhan_1080p.mp4",
    steps: {
      submit: { date: "09 Okt 2026", stateLabel: "Selesai" },
      verifikasi: { date: "11 Okt 2026", stateLabel: "Tahap Saat Ini" },
      hasil: { date: "Estimasi 18 Okt 2026", stateLabel: "Menunggu" },
    },
    notes: {
      submit: {
        author: "Sistem Submission Sinea",
        date: "09 Okt 2026",
        body: "Berkas film dokumenter Langkah Kecil di Pelabuhan berhasil diterima ke dalam antrean verifikasi.",
      },
      verifikasi: {
        author: "Tim Verifikasi Teknis",
        date: "11 Okt 2026",
        body: "Berkas video dan subtitle telah lolos pemeriksaan teknis. Submission Anda sedang dijadwalkan oleh tim kurasi untuk penayangan di katalog Sinea.",
      },
      hasil: {
        author: "Tim Kurasi Sinea",
        date: "Menunggu Penjadwalan",
        body: "Film akan tampil di halaman utama Sinea setelah jadwal penayangan dan proses kurasi selesai dikonfirmasi.",
      },
    },
    defaultNoteKey: "verifikasi",
  },
  {
    id: "sub-3",
    code: "SUB-2026-0119",
    title: "Senandung Kota Tua",
    genre: "Fiksi",
    durationMinutes: 12,
    submittedDate: "02 Okt 2026",
    status: "tayang",
    statusLabel: "Tayang di Sinea",
    hasFfbaAward: false,
    synopsis:
      "Pertemuan tak terduga dua pemusik jalanan di sudut Kota Tua yang menghidupkan kembali melodi lama dari rekaman kaset tua.",
    director: "Dimas Pratama",
    fileName: "senandung_kota_tua_1080p.mp4",
    steps: {
      submit: { date: "02 Okt 2026", stateLabel: "Selesai" },
      verifikasi: { date: "04 Okt 2026", stateLabel: "Selesai" },
      hasil: { date: "07 Okt 2026", stateLabel: "Tahap Saat Ini" },
    },
    notes: {
      submit: {
        author: "Sistem Submission Sinea",
        date: "02 Okt 2026",
        body: "Submission Senandung Kota Tua berhasil diterima ke sistem.",
      },
      verifikasi: {
        author: "Tim Verifikasi Teknis",
        date: "04 Okt 2026",
        body: "Metadata, poster, dan berkas master video telah dinyatakan lengkap.",
      },
      hasil: {
        author: "Tim Kurasi Sinea",
        date: "07 Okt 2026",
        body: "Film Senandung Kota Tua resmi tayang di katalog Sinea.",
      },
    },
    defaultNoteKey: "hasil",
  },
  {
    id: "sub-4",
    code: "SUB-2026-0094",
    title: "Kabut Pagi di Lereng Merapi",
    genre: "Eksperimental",
    durationMinutes: 15,
    submittedDate: "25 Sep 2026",
    status: "ditolak",
    statusLabel: "Ditolak",
    hasFfbaAward: false,
    synopsis:
      "Eksplorasi visual dan lanskap suara di lereng Gunung Merapi saat kabut pagi turun menyelimuti ladang warga pasca-erupsi.",
    director: "Dimas Pratama",
    fileName: "kabut_pagi_merapi_1080p.mp4",
    steps: {
      submit: { date: "25 Sep 2026", stateLabel: "Selesai" },
      verifikasi: { date: "27 Sep 2026", stateLabel: "Selesai" },
      hasil: { date: "28 Sep 2026", stateLabel: "Ditolak" },
    },
    notes: {
      submit: {
        author: "Sistem Submission Sinea",
        date: "25 Sep 2026",
        body: "Berkas film Kabut Pagi di Lereng Merapi berhasil diterima ke dalam antrean verifikasi.",
      },
      verifikasi: {
        author: "Tim Verifikasi Teknis",
        date: "27 Sep 2026",
        body: "Pemeriksaan kelengkapan dokumen dan metadata selesai. Submission diteruskan ke tahap kurasi.",
      },
      hasil: {
        author: "Tim Kurasi Sinea",
        date: "28 Sep 2026",
        body: "Alasan penolakan: Audio dialog pada menit 04:12–05:30 mengalami distorsi dan belum memenuhi standar stereo minimal. Silakan perbaiki master audio film Anda dan ajukan ulang melalui slot baru.",
      },
    },
    defaultNoteKey: "hasil",
  },
];
