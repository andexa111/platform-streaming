"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Clock,
  CreditCard,
  Download,
  FileText,
  Minus,
  PartyPopper,
  Plus,
  RefreshCw,
  ShieldCheck,
  Ticket,
  X,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { usePortalAuthStore } from "@/lib/portal-auth-store";
import {
  formatNowWib,
  usePortalTransactionStore,
} from "@/lib/portal-transactions";
import {
  LegalDocModal,
  type LegalDocKey,
} from "@/components/legal/LegalDocModal";

const PRICE_PER_QUOTA = 100000;

type MidtransPaymentStatus = "idle" | "pending" | "paid" | "failed" | "expired";

interface TambahKuotaModalProps {
  isOpen: boolean;
  onClose: () => void;
  portal: "peserta" | "kontributor";
  currentQuota?: number;
  onSuccessAddQuota?: (addedCount: number) => void;
}

export function TambahKuotaModal({
  isOpen,
  onClose,
  portal,
  currentQuota = 1,
  onSuccessAddQuota,
}: TambahKuotaModalProps) {
  const { user, updatePortalUser } = usePortalAuthStore();
  const { upsertTransaction } = usePortalTransactionStore();
  const [quotaCount, setQuotaCount] = useState(1);
  const [readDocs, setReadDocs] = useState({ payment: false, refund: false });
  const [agreedPolicy, setAgreedPolicy] = useState(false);
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocKey | null>(null);
  const [viewMode, setViewMode] = useState<"checkout" | "snap" | "paid" | "failed">("checkout");
  const [paymentStatus, setPaymentStatus] = useState<MidtransPaymentStatus>("idle");

  const readCount = Number(readDocs.payment) + Number(readDocs.refund);
  const allDocsRead = readDocs.payment && readDocs.refund;
  const totalPrice = quotaCount * PRICE_PER_QUOTA;
  const invoiceNo = `INV-KUOTA-2026-${String(quotaCount * 104).padStart(3, "0")}`;

  const isPeserta = portal === "peserta";
  const accentBg = isPeserta
    ? "bg-peserta hover:bg-peserta-dark"
    : "bg-brand hover:bg-brand-dark";
  const accentText = isPeserta ? "text-peserta" : "text-brand";
  const accentAccent = isPeserta ? "accent-peserta" : "accent-brand";

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !activeLegalDoc) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, activeLegalDoc, onClose]);

  const handleClose = () => {
    setViewMode("checkout");
    setPaymentStatus("idle");
    onClose();
  };

  if (!isOpen) return null;

  const formatRupiah = (val: number) =>
    `Rp${new Intl.NumberFormat("id-ID").format(val)}`;

  const handleOpenSnap = () => {
    upsertTransaction({
      id: `tx-${invoiceNo}`,
      invoiceNo,
      portal,
      type: "tambah_kuota",
      title: `Tambah Kuota (+${quotaCount} Film)`,
      quotaAdded: quotaCount,
      amount: totalPrice,
      status: "pending",
      paymentMethod: "Midtrans (VA / QRIS / E-Wallet)",
      createdAt: formatNowWib(),
    });
    setPaymentStatus("pending");
    setViewMode("snap");
  };

  const handleMidtransCallback = (status: "paid" | "pending" | "failed" | "expired") => {
    setPaymentStatus(status);
    upsertTransaction({
      id: `tx-${invoiceNo}`,
      invoiceNo,
      portal,
      type: "tambah_kuota",
      title: `Tambah Kuota (+${quotaCount} Film)`,
      quotaAdded: quotaCount,
      amount: totalPrice,
      status,
      paymentMethod: "Midtrans (VA / QRIS / E-Wallet)",
      createdAt: formatNowWib(),
      paidAt: status === "paid" ? formatNowWib() : undefined,
    });
    if (status === "paid") {
      if (user) {
        updatePortalUser({
          submissionQuota: (user.submissionQuota || currentQuota) + quotaCount,
        });
      }
      onSuccessAddQuota?.(quotaCount);
      setViewMode("paid");
    } else if (status === "failed") {
      setViewMode("failed");
    } else {
      setViewMode("checkout");
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tambah-kuota-title"
        onClick={handleClose}
      >
        <div
          className={cn(
            "w-full max-h-[92vh] overflow-y-auto bg-card border border-border rounded-3xl shadow-2xl transition-all",
            viewMode === "checkout" ? "max-w-lg md:max-w-2xl" : "max-w-md"
          )}
          onClick={(e) => e.stopPropagation()}
        >
          {/* VIEW 1: CHECKOUT TAMBAH KUOTA */}
          {viewMode === "checkout" && (
            <div className="p-5 sm:p-6 flex flex-col gap-4">
              {/* Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      "w-10 h-10 rounded-2xl flex items-center justify-center shrink-0",
                      isPeserta
                        ? "bg-sky-50 dark:bg-sky-950/40 text-peserta"
                        : "bg-[#ECF1FF] dark:bg-brand/20 text-brand"
                    )}
                  >
                    <Ticket className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2
                      id="tambah-kuota-title"
                      className="text-base sm:text-lg font-bold text-foreground tracking-tight"
                    >
                      Tambah Kuota Film
                    </h2>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Kuota aktif: <strong className="text-foreground">{currentQuota} film</strong> · Rp100.000/kuota
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Tutup modal tambah kuota"
                  className="p-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              {/* Status Inline (Pending / Expired) */}
              {(paymentStatus === "pending" || paymentStatus === "expired") && (
                <div
                  className={cn(
                    "rounded-xl p-3 flex items-start gap-2.5 text-xs",
                    paymentStatus === "pending"
                      ? "bg-[#E6F0FA] text-brand dark:bg-brand/20 dark:text-[#9AC0FF]"
                      : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  )}
                >
                  {paymentStatus === "pending" ? (
                    <Clock className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <div>
                    <p className="font-bold">
                      {paymentStatus === "pending"
                        ? "Pending - Menunggu Pembayaran"
                        : "Expired - Tagihan Kedaluwarsa"}
                    </p>
                    <p className="opacity-90 mt-0.5">
                      {paymentStatus === "pending"
                        ? "Selesaikan pembayaran melalui Midtrans sebelum batas waktu 72 jam."
                        : "Tagihan melewati batas waktu 72 jam. Klik Buat Tagihan Ulang untuk membayar."}
                    </p>
                  </div>
                </div>
              )}

              {/* 2-Column Body on Laptop/Desktop (No Scroll) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                {/* Left Column: Quantity + Price Summary */}
                <div className="flex flex-col gap-3">
                  {/* Quantity Selector */}
                  <div className="bg-muted/40 border border-border rounded-2xl p-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-foreground">
                        Jumlah Kuota
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setQuotaCount((q) => Math.max(1, q - 1))}
                        disabled={quotaCount <= 1}
                        aria-label="Kurangi jumlah kuota"
                        className="w-8 h-8 rounded-xl border border-border bg-card flex items-center justify-center text-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                      >
                        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <span className="w-7 text-center text-sm font-bold text-foreground tabular-nums">
                        {quotaCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuotaCount((q) => Math.min(10, q + 1))}
                        disabled={quotaCount >= 10}
                        aria-label="Tambah jumlah kuota"
                        className="w-8 h-8 rounded-xl border border-border bg-card flex items-center justify-center text-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Price Summary */}
                  <div className="rounded-2xl border border-border bg-muted/25 p-3.5 space-y-2 text-xs flex-1 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Harga per kuota</span>
                        <span className="font-semibold text-foreground tabular-nums">
                          {formatRupiah(PRICE_PER_QUOTA)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Jumlah</span>
                        <span className="font-semibold text-foreground tabular-nums">
                          {quotaCount} kuota
                        </span>
                      </div>
                    </div>
                    <div className="border-t border-border pt-2.5 mt-2 flex items-center justify-between">
                      <span className="text-xs sm:text-sm font-bold text-foreground">
                        Total Bayar
                      </span>
                      <span className={cn("text-lg sm:text-xl font-bold tabular-nums", accentText)}>
                        {formatRupiah(totalPrice)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right Column: Dokumen Wajib + Persetujuan */}
                <div className="rounded-2xl border border-border bg-muted/25 p-3.5 flex flex-col justify-between gap-3">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-foreground">
                        Dokumen Wajib
                      </span>
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums",
                          allDocsRead
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                        )}
                      >
                        {readCount}/2 dibaca
                      </span>
                    </div>

                    <div className="space-y-2">
                      {[
                        {
                          key: "payment" as const,
                          label: "Payment Policy",
                          read: readDocs.payment,
                          onOpen: () => setActiveLegalDoc("payment"),
                        },
                        {
                          key: "refund" as const,
                          label: "Refund Policy",
                          read: readDocs.refund,
                          onOpen: () => setActiveLegalDoc("refund"),
                        },
                      ].map((doc) => (
                        <div
                          key={doc.key}
                          className={cn(
                            "flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 transition-colors",
                            doc.read
                              ? "border-emerald-500/30 bg-emerald-500/5"
                              : "border-border bg-card"
                          )}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div
                              className={cn(
                                "w-6 h-6 rounded-md flex items-center justify-center shrink-0",
                                doc.read
                                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                  : "bg-muted text-muted-foreground"
                              )}
                            >
                              {doc.read ? (
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              ) : (
                                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                            </div>
                            <span className="text-xs font-semibold text-foreground truncate">
                              {doc.label}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={doc.onOpen}
                            className={cn(
                              "px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors shrink-0",
                              doc.read
                                ? "border border-border bg-background hover:bg-muted text-foreground"
                                : cn("text-white", accentBg)
                            )}
                          >
                            {doc.read ? "Lihat" : "Baca"}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <label
                    htmlFor="tambah-kuota-agree"
                    className={cn(
                      "flex items-start gap-2 pt-2 border-t border-border/70",
                      allDocsRead ? "cursor-pointer" : "cursor-not-allowed opacity-60"
                    )}
                  >
                    <input
                      id="tambah-kuota-agree"
                      type="checkbox"
                      disabled={!allDocsRead}
                      checked={agreedPolicy}
                      onChange={(e) => setAgreedPolicy(e.target.checked)}
                      className={cn(
                        "mt-0.5 h-4 w-4 rounded border-border shrink-0 disabled:cursor-not-allowed",
                        accentAccent
                      )}
                    />
                    <span className="text-[11px] sm:text-xs text-foreground leading-snug">
                      Saya menyetujui <strong>Payment Policy</strong> dan{" "}
                      <strong>Refund Policy</strong>.
                    </span>
                  </label>
                </div>
              </div>

              {/* Footer Actions + Midtrans Badge */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-border">
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <ShieldCheck className={cn("w-4 h-4 shrink-0", accentText)} aria-hidden="true" />
                  <span>Midtrans (VA, QRIS, E-Wallet, Kartu)</span>
                </div>

                <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="px-4 py-2 rounded-xl bg-muted hover:bg-muted/80 text-foreground text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors"
                  >
                    Batal
                  </button>
                  {paymentStatus === "expired" ? (
                    <button
                      type="button"
                      onClick={() => setPaymentStatus("pending")}
                      className={cn(
                        "inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs sm:text-sm font-semibold whitespace-nowrap shadow-sm transition-colors",
                        accentBg
                      )}
                    >
                      <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Tagihan Ulang</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!allDocsRead || !agreedPolicy}
                      onClick={handleOpenSnap}
                      className={cn(
                        "inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs sm:text-sm font-semibold whitespace-nowrap shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed",
                        accentBg
                      )}
                    >
                      <CreditCard className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Bayar Sekarang</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* VIEW 2: SIMULASI MIDTRANS SNAP */}
          {viewMode === "snap" && (
            <div className="overflow-hidden rounded-3xl">
              <div className={cn("text-white px-5 py-4 flex items-center justify-between gap-3", isPeserta ? "bg-peserta" : "bg-brand")}>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-white/80 font-semibold">
                    Midtrans Snap (Simulasi)
                  </p>
                  <h3 className="text-base font-bold">
                    {formatRupiah(totalPrice)} · +{quotaCount} Kuota Film
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setViewMode("checkout")}
                  aria-label="Kembali ke checkout"
                  className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <div className="rounded-xl bg-muted/50 border border-border p-3.5 text-xs space-y-1 text-muted-foreground">
                  <p>
                    <strong className="text-foreground">Invoice:</strong> {invoiceNo}
                  </p>
                  <p>
                    <strong className="text-foreground">Metode:</strong> Virtual Account, QRIS, GoPay, OVO, DANA, ShopeePay, Kartu.
                  </p>
                </div>
                <p className="text-xs text-muted-foreground">
                  Pilih hasil transaksi untuk simulasi callback Midtrans:
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleMidtransCallback("paid")}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                  >
                    Berhasil (Paid)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMidtransCallback("pending")}
                    className={cn("px-4 py-2.5 rounded-xl text-white text-xs font-semibold transition-colors", accentBg)}
                  >
                    Pending
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMidtransCallback("failed")}
                    className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors"
                  >
                    Gagal (Failed)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMidtransCallback("expired")}
                    className="px-4 py-2.5 rounded-xl bg-slate-600 hover:bg-slate-700 text-white text-xs font-semibold transition-colors"
                  >
                    Expired
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 3: MODAL HASIL PAID */}
          {viewMode === "paid" && (
            <div className="p-6 sm:p-7 flex flex-col items-center text-center gap-4 relative">
              <button
                type="button"
                onClick={handleClose}
                aria-label="Tutup modal"
                className="absolute top-4 right-4 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
              <div className="w-14 h-14 rounded-2xl bg-[#ECFDF5] dark:bg-[#064E3B]/50 text-[#047857] dark:text-[#A7F3D0] flex items-center justify-center">
                <PartyPopper className="w-7 h-7" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-lg sm:text-xl font-bold text-foreground">
                  Pembayaran Berhasil
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1.5 leading-relaxed">
                  Pembayaran <strong className="text-foreground">{formatRupiah(totalPrice)}</strong> ({invoiceNo}) terkonfirmasi Midtrans. Kuota film Anda bertambah{" "}
                  <strong className="text-foreground">+{quotaCount} film</strong>.
                </p>
              </div>
              <div className="w-full grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-border bg-background hover:bg-muted text-foreground text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Unduh Invoice</span>
                </button>
                <Link
                  href={`/${portal}/dashboard`}
                  onClick={handleClose}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white text-xs sm:text-sm font-semibold whitespace-nowrap shadow-sm transition-colors"
                >
                  <span>Buka Dashboard</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            </div>
          )}

          {/* VIEW 4: MODAL HASIL FAILED */}
          {viewMode === "failed" && (
            <div className="p-6 sm:p-7 flex flex-col items-center text-center gap-4 relative">
              <button
                type="button"
                onClick={handleClose}
                aria-label="Tutup modal"
                className="absolute top-4 right-4 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
              <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                <XCircle className="w-7 h-7" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-lg sm:text-xl font-bold text-foreground">
                  Pembayaran Gagal
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1.5 leading-relaxed">
                  Transaksi tidak dapat diproses oleh Midtrans. Saldo Anda tidak terpotong, silakan coba lagi.
                </p>
              </div>
              <div className="w-full grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="inline-flex items-center justify-center px-3 py-2.5 rounded-xl border border-border bg-background hover:bg-muted text-foreground text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("snap")}
                  className={cn(
                    "inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-white text-xs sm:text-sm font-semibold whitespace-nowrap shadow-sm transition-colors",
                    accentBg
                  )}
                >
                  <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Coba Lagi</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <LegalDocModal
        docType={activeLegalDoc}
        onClose={() => setActiveLegalDoc(null)}
        requireScrollToBottom
        onConfirmRead={
          activeLegalDoc === "payment"
            ? () => setReadDocs((prev) => ({ ...prev, payment: true }))
            : activeLegalDoc === "refund"
              ? () => setReadDocs((prev) => ({ ...prev, refund: true }))
              : undefined
        }
      />
    </>
  );
}
