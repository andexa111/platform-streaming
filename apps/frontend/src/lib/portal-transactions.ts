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
  createdAt: string;
  paidAt?: string;
}

const STORAGE_KEY = "sinea_portal_transactions_v1";

const INITIAL_TRANSACTIONS: PortalTransaction[] = [
  {
    id: "tx-peserta-1",
    invoiceNo: "INV-SINEA-2026-091",
    portal: "peserta",
    type: "aktivasi",
    title: "Aktivasi Akun - Peserta Pelajar",
    quotaAdded: 1,
    amount: 100000,
    status: "paid",
    paymentMethod: "QRIS (Midtrans)",
    createdAt: "10 Okt 2026, 14:15 WIB",
    paidAt: "10 Okt 2026, 14:17 WIB",
  },
  {
    id: "tx-peserta-2",
    invoiceNo: "INV-KUOTA-2026-104",
    portal: "peserta",
    type: "tambah_kuota",
    title: "Tambah Kuota (+1 Film)",
    quotaAdded: 1,
    amount: 100000,
    status: "pending",
    paymentMethod: "BCA Virtual Account (Midtrans)",
    createdAt: "12 Okt 2026, 09:40 WIB",
  },
  {
    id: "tx-kontributor-1",
    invoiceNo: "INV-SINEA-2026-084",
    portal: "kontributor",
    type: "aktivasi",
    title: "Aktivasi Akun - Kontributor",
    quotaAdded: 2,
    amount: 300000,
    status: "paid",
    paymentMethod: "Mandiri Virtual Account (Midtrans)",
    createdAt: "10 Okt 2026, 11:05 WIB",
    paidAt: "10 Okt 2026, 11:08 WIB",
  },
  {
    id: "tx-kontributor-2",
    invoiceNo: "INV-KUOTA-2026-208",
    portal: "kontributor",
    type: "tambah_kuota",
    title: "Tambah Kuota (+1 Film)",
    quotaAdded: 1,
    amount: 100000,
    status: "paid",
    paymentMethod: "GoPay (Midtrans)",
    createdAt: "14 Okt 2026, 16:22 WIB",
    paidAt: "14 Okt 2026, 16:23 WIB",
  },
];

function loadTransactions(): PortalTransaction[] {
  if (typeof window === "undefined") return INITIAL_TRANSACTIONS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_TRANSACTIONS;
    const parsed = JSON.parse(raw) as PortalTransaction[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_TRANSACTIONS;
  } catch {
    return INITIAL_TRANSACTIONS;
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
