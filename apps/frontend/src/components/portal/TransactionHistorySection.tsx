"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Eye,
  Receipt,
  RefreshCw,
  X,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import {
  buildProfessionalInvoiceHtml,
  printOfficialDocument,
} from "@/lib/official-docs";
import {
  resumeCreatorMidtransPayment,
  triggerCreatorExtraSlotCheckout,
  triggerCreatorMidtransCheckout,
} from "@/lib/midtrans-snap";
import { TablePagination } from "@/components/portal/TablePagination";
import {
  usePortalTransactionStore,
  type PortalTransaction,
  type PortalTransactionStatus,
} from "@/lib/portal-transactions";

interface TransactionHistorySectionProps {
  portal: "peserta" | "kontributor";
  onQuotaPaid?: (addedCount: number) => void;
}

const STATUS_META: Record<
  PortalTransactionStatus,
  { label: string; badgeClass: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  paid: {
    label: "Paid",
    badgeClass:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60",
    Icon: CheckCircle2,
  },
  pending: {
    label: "Pending",
    badgeClass:
      "bg-[#E6F0FA] text-brand border-sky-200 dark:bg-brand/25 dark:text-[#9AC0FF] dark:border-brand/40",
    Icon: Clock,
  },
  failed: {
    label: "Failed",
    badgeClass:
      "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60",
    Icon: XCircle,
  },
  expired: {
    label: "Expired",
    badgeClass:
      "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
    Icon: AlertCircle,
  },
};

function formatRupiah(val: number) {
  return `Rp${new Intl.NumberFormat("id-ID").format(val)}`;
}

export function TransactionHistorySection({
  portal,
  onQuotaPaid,
}: TransactionHistorySectionProps) {
  const { transactions, hydrate, setTransactions, updateTransactionStatus } =
    usePortalTransactionStore();
  const [selectedTxId, setSelectedTxId] = useState<string | null>(null);
  const [processingTx, setProcessingTx] = useState(false);
  const [txError, setTxError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 5;

  useEffect(() => {
    hydrate();
    api
      .get("/creator/transactions")
      .then((res) => {
        if (!Array.isArray(res.data)) return;
        setTransactions(res.data);
      })
      .catch(() => {
        // Fallback ke localStorage jika sedang offline / preview
      });
  }, [hydrate, setTransactions]);

  useEffect(() => {
    if (!selectedTxId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedTxId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedTxId]);

  const portalTransactions = transactions.filter((tx) => tx.portal === portal);
  const totalPages = Math.max(1, Math.ceil(portalTransactions.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedTransactions = portalTransactions.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );
  const selectedTx: PortalTransaction | null =
    portalTransactions.find((tx) => tx.id === selectedTxId) ?? null;

  const isPeserta = portal === "peserta";
  const accentBtn = isPeserta
    ? "bg-peserta hover:bg-peserta-dark text-white"
    : "bg-brand hover:bg-brand-dark text-white";
  const accentText = isPeserta ? "text-peserta" : "text-brand";

  const refreshTransactionsFromServer = async () => {
    try {
      const res = await api.get("/creator/transactions");
      if (Array.isArray(res.data)) {
        setTransactions(res.data);
      }
    } catch {
      // ignore if offline
    }
  };

  const handleContinueOrRetryPayment = async (tx: PortalTransaction) => {
    if (processingTx) return;
    setProcessingTx(true);
    setTxError(null);

    const onSuccess = async (verifyData?: { slotsAdded?: number }) => {
      updateTransactionStatus(tx.id, "paid");
      await refreshTransactionsFromServer();
      if (tx.type === "tambah_kuota" && tx.status !== "paid") {
        onQuotaPaid?.(verifyData?.slotsAdded || tx.quotaAdded);
      }
      setProcessingTx(false);
    };
    const onPending = () => {
      setProcessingTx(false);
    };
    const onError = () => {
      updateTransactionStatus(tx.id, "failed");
      setTxError("Pembayaran gagal diproses. Silakan coba lagi.");
      setProcessingTx(false);
    };

    try {
      if (tx.status === "pending" && tx.snapToken) {
        const opened = await resumeCreatorMidtransPayment(
          tx.snapToken,
          tx.invoiceNo,
          { onSuccess, onPending, onError }
        );
        if (opened) {
          setProcessingTx(false);
          return;
        }
      }

      if (tx.type === "tambah_kuota") {
        const pkgCount = portal === "kontributor" ? Math.max(1, Math.round((tx.quotaAdded || 2) / 2)) : Math.max(1, tx.quotaAdded || 1);
        await triggerCreatorExtraSlotCheckout(pkgCount, { onSuccess, onPending, onError });
      } else {
        await triggerCreatorMidtransCheckout({ onSuccess, onPending, onError });
      }
      setProcessingTx(false);
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      setTxError(typeof msg === "string" ? msg : "Gagal membuka halaman pembayaran (payment gateway).");
      setProcessingTx(false);
    }
  };

  return (
    <>
      <section
        id="riwayat-transaksi"
        aria-label="Riwayat Transaksi"
        className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden"
      >
        <div className="px-6 py-5 border-b border-border flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
                isPeserta
                  ? "bg-sky-50 dark:bg-sky-950/40 text-peserta"
                  : "bg-[#ECF1FF] dark:bg-brand/20 text-brand"
              )}
            >
              <Receipt className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-foreground">
                Riwayat Transaksi
              </h2>
              <p className="text-xs text-muted-foreground">
                Catatan transaksi aktivasi akun dan penambahan kuota film melalui penyedia layanan pembayaran resmi (payment gateway).
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-muted text-muted-foreground tabular-nums">
            {portalTransactions.length} transaksi
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/35 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="py-3.5 px-6">Invoice &amp; Tanggal</th>
                <th className="py-3.5 px-4">Jenis Transaksi</th>
                <th className="py-3.5 px-4">Nominal</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-6 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {portalTransactions.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-10 px-6 text-center text-sm text-muted-foreground"
                  >
                    Belum ada riwayat transaksi.
                  </td>
                </tr>
              ) : (
                paginatedTransactions.map((tx) => {
                  const meta = STATUS_META[tx.status];
                  const StatusIcon = meta.Icon;
                  return (
                    <tr
                      key={tx.id}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      <td className="py-4 px-6 whitespace-nowrap">
                        <p className="font-mono text-xs font-bold text-foreground">
                          {tx.invoiceNo}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {tx.createdAt}
                        </p>
                      </td>
                      <td className="py-4 px-4">
                        <p className="font-semibold text-foreground text-xs sm:text-sm">
                          {tx.title}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {tx.paymentMethod}
                        </p>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap font-bold text-foreground tabular-nums">
                        {formatRupiah(tx.amount)}
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border",
                            meta.badgeClass
                          )}
                        >
                          <StatusIcon className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{meta.label}</span>
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedTxId(tx.id)}
                          title="Lihat detail transaksi"
                          aria-label={`Lihat detail ${tx.invoiceNo}`}
                          className={cn(
                            "inline-flex items-center justify-center p-2 rounded-lg shadow-sm transition-colors",
                            accentBtn
                          )}
                        >
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <TablePagination
          currentPage={safePage}
          totalItems={portalTransactions.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
          accent={isPeserta ? "peserta" : "brand"}
          itemLabel="transaksi"
        />
      </section>

      {/* Modal Detail Transaksi */}
      {selectedTx && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tx-detail-title"
          onClick={() => setSelectedTxId(null)}
        >
          <div
            className="w-full max-w-md bg-background border border-border rounded-3xl p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Detail Transaksi
                </p>
                <h3
                  id="tx-detail-title"
                  className="text-base sm:text-lg font-bold text-foreground mt-0.5 font-mono"
                >
                  {selectedTx.invoiceNo}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTxId(null)}
                aria-label="Tutup detail transaksi"
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-2xl border border-border bg-muted/30 p-4 space-y-2.5 text-xs sm:text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Status</span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border",
                    STATUS_META[selectedTx.status].badgeClass
                  )}
                >
                  {STATUS_META[selectedTx.status].label}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Jenis</span>
                <span className="font-semibold text-foreground text-right">
                  {selectedTx.title}
                </span>
              </div>
              {selectedTx.customerName && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Nama</span>
                  <span className="font-semibold text-foreground text-right">
                    {selectedTx.customerName}
                  </span>
                </div>
              )}
              {selectedTx.customerEmail && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Email</span>
                  <span className="font-medium text-foreground text-right break-all">
                    {selectedTx.customerEmail}
                  </span>
                </div>
              )}
              {selectedTx.institutionOrPh && selectedTx.institutionOrPh !== "-" && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">PH / Instansi</span>
                  <span className="font-medium text-foreground text-right">
                    {selectedTx.institutionOrPh}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Kuota Film</span>
                <span className="font-semibold text-foreground">
                  +{selectedTx.quotaAdded} Film
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Metode</span>
                <span className="font-semibold text-foreground text-right">
                  {selectedTx.paymentMethod}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Dibuat</span>
                <span className="font-medium text-foreground">
                  {selectedTx.createdAt}
                </span>
              </div>
              {selectedTx.paidAt && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Dibayar</span>
                  <span className="font-medium text-foreground">
                    {selectedTx.paidAt}
                  </span>
                </div>
              )}
              <div className="border-t border-border pt-2.5 mt-1 flex items-center justify-between gap-3">
                <span className="font-bold text-foreground">Total</span>
                <span className={cn("text-lg font-bold tabular-nums", accentText)}>
                  {formatRupiah(selectedTx.amount)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {txError && (
                <p className="col-span-2 text-xs text-rose-600 dark:text-rose-400 font-medium">
                  {txError}
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  setTxError(null);
                  setSelectedTxId(null);
                }}
                className="px-3 py-2.5 rounded-xl border border-border bg-background hover:bg-muted text-foreground text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors"
              >
                Tutup
              </button>

              {selectedTx.status === "paid" ? (
                <button
                  type="button"
                  onClick={() => {
                    const html = buildProfessionalInvoiceHtml({
                      invoiceNumber: selectedTx.invoiceNo,
                      status: "paid",
                      statusLabel: "PAID (LUNAS)",
                      issuedDate: selectedTx.createdAt,
                      paidDate: selectedTx.paidAt || selectedTx.createdAt,
                      customerName: selectedTx.customerName || "-",
                      customerEmail: selectedTx.customerEmail || "-",
                      customerPhone:
                        selectedTx.customerPhone && selectedTx.customerPhone !== "-"
                          ? selectedTx.customerPhone
                          : undefined,
                      schoolName:
                        selectedTx.institutionOrPh && selectedTx.institutionOrPh !== "-"
                          ? selectedTx.institutionOrPh
                          : null,
                      packageName: selectedTx.title,
                      serviceNote:
                        selectedTx.type === "tambah_kuota"
                          ? `Penambahan kuota film (+${selectedTx.quotaAdded} slot film) portal SINEA.ID`
                          : "Biaya pendaftaran resmi & aktivasi portal SINEA.ID",
                      amount: selectedTx.amount,
                    });
                    printOfficialDocument(`Invoice - ${selectedTx.invoiceNo}`, html);
                  }}
                  className={cn(
                    "inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shadow-sm transition-colors",
                    accentBtn
                  )}
                >
                  <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Unduh Invoice</span>
                </button>
              ) : selectedTx.status === "pending" ? (
                <button
                  type="button"
                  disabled={processingTx}
                  onClick={() => handleContinueOrRetryPayment(selectedTx)}
                  className={cn(
                    "inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shadow-sm transition-colors disabled:opacity-50",
                    accentBtn
                  )}
                >
                  <CreditCard className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{processingTx ? "Memproses..." : "Lanjutkan Bayar"}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={processingTx}
                  onClick={() => handleContinueOrRetryPayment(selectedTx)}
                  className={cn(
                    "inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shadow-sm transition-colors disabled:opacity-50",
                    accentBtn
                  )}
                >
                  <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{processingTx ? "Memproses..." : "Bayar Ulang"}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
