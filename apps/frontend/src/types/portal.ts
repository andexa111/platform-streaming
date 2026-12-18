export type PortalRole =
  | 'kontributor'
  | 'peserta_umum'
  | 'peserta_pelajar'
  | 'kurator';

export type PortalAccountStatus =
  | 'waiting_payment' // Menunggu pembayaran pendaftaran
  | 'locked'          // Sudah bayar, menunggu verifikasi/approval admin
  | 'unlocked';       // Sudah di-approve, semua fitur dashboard aktif

export type KontributorSubmissionStatus =
  | 'submit'
  | 'verifikasi'
  | 'revisi'
  | 'accept';

export type PesertaSubmissionStatus =
  | 'submit'
  | 'accept';

export interface PortalUser {
  id: number;
  name: string;
  email: string;
  phone?: string;
  role: PortalRole;
  status: PortalAccountStatus;
  identityDocumentUrl?: string; // KTP atau Surat Pengantar Sekolah
  schoolName?: string;          // Khusus peserta_pelajar
  productionHouseName?: string; // Khusus kontributor (Rumah Produksi)
  productionHouseLogoUrl?: string;
  termsAcceptedAt?: string;
  submissionQuota: number;      // Kontributor: 2-3, Peserta: 1
  usedQuota: number;
  createdAt?: string;
}

export interface BankFilm {
  id: string;
  title: string;
  synopsis: string;
  durationMinutes: number;
  genre: string;
  releaseYear: number;
  posterUrl?: string;
  trailerUrl?: string;
  videoUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FilmSubmission {
  id: string;
  filmId?: string; // Jika diambil dari bank data My Film
  title: string;
  ownerRole: 'kontributor' | 'peserta';
  status: KontributorSubmissionStatus | PesertaSubmissionStatus;
  revisionNote?: string;
  submittedAt: string;
  updatedAt: string;
}

export interface CuratorVote {
  curatorId: number;
  curatorName: string;
  approved: boolean;
  note?: string;
  votedAt: string;
}
