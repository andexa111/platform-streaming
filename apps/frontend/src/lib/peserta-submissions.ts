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

export const PESERTA_SUBMISSION_ITEMS: PesertaSubmissionItem[] = [];
