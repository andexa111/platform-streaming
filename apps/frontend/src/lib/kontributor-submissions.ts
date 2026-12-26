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

export const SUBMISSION_HISTORY_ITEMS: SubmissionHistoryItem[] = [];
