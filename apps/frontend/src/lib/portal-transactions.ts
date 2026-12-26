import { create } from "zustand";

export type PortalTransactionStatus = "paid" | "pending" | "failed" | "expired";
export type PortalTransactionType = "aktivasi" | "tambah_kuota";

export interface PortalTransaction {
  id: string;
  invoiceNo: string;
  portal: "peserta" | "kontributor";
  type: PortalTransactionType;
  title: string;
  quotaAdded: number;
  amount: number;
  status: PortalTransactionStatus;
  paymentMethod: string;
  snapToken?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  institutionOrPh?: string;
  createdAt: string;
  paidAt?: string;
}

const STORAGE_KEY = "sinea_portal_transactions_v1";

const INITIAL_TRANSACTIONS: PortalTransaction[] = [];

function loadTransactions(): PortalTransaction[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PortalTransaction[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveTransactions(list: PortalTransaction[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage errors
  }
}

export function formatNowWib(): string {
  const now = new Date();
  const datePart = now.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const timePart = now.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `${datePart}, ${timePart} WIB`;
}

interface PortalTransactionStore {
  transactions: PortalTransaction[];
  hydrated: boolean;
  hydrate: () => void;
  setTransactions: (transactions: PortalTransaction[]) => void;
  upsertTransaction: (tx: PortalTransaction) => void;
  updateTransactionStatus: (id: string, status: PortalTransactionStatus) => void;
}

export const usePortalTransactionStore = create<PortalTransactionStore>((set, get) => ({
  transactions: INITIAL_TRANSACTIONS,
  hydrated: false,

  hydrate: () => {
    if (get().hydrated) return;
    set({ transactions: loadTransactions(), hydrated: true });
  },

  setTransactions: (transactions) => {
    saveTransactions(transactions);
    set({ transactions, hydrated: true });
  },

  upsertTransaction: (tx) => {
    const current = get().hydrated ? get().transactions : loadTransactions();
    const exists = current.some((item) => item.id === tx.id || item.invoiceNo === tx.invoiceNo);
    const next = exists
      ? current.map((item) =>
          item.id === tx.id || item.invoiceNo === tx.invoiceNo ? { ...item, ...tx } : item
        )
      : [tx, ...current];
    saveTransactions(next);
    set({ transactions: next, hydrated: true });
  },

  updateTransactionStatus: (id, status) => {
    const current = get().hydrated ? get().transactions : loadTransactions();
    const next = current.map((item) =>
      item.id === id
        ? {
            ...item,
            status,
            paidAt: status === "paid" ? formatNowWib() : item.paidAt,
          }
        : item
    );
    saveTransactions(next);
    set({ transactions: next, hydrated: true });
  },
}));
