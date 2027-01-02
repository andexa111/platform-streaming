"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  ExternalLink,
  FileText,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  Ticket,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  fetchSineaCompany,
  getSineaCompany,
  SINEA_COMPANY,
  SINEA_LEGAL_UPDATED_EVENT,
} from "@/lib/legal-docs";
import {
  buildExtraQuotaWaText,
  formatWhatsappDisplay,
  formatWhatsappNumber,
  MANUAL_PAYMENT_CONFIG,
} from "@/lib/manual-payment-config";
import { BankTransferSummaryBox } from "@/components/portal/BankTransferSummaryBox";
import { MidtransTambahKuotaModal } from "@/components/portal/MidtransTambahKuotaModal";
import { isMidtransTestAccount } from "@/lib/midtrans-snap";
import { usePortalAuthStore } from "@/lib/portal-auth-store";
import {
  LegalDocModal,
  type LegalDocKey,
} from "@/components/legal/LegalDocModal";

function getQuotaPackageConfig(
  portal: "peserta" | "kontributor",
  role?: string
): { pricePerPackage: number; slotsPerPackage: number } {
  if (portal === "kontributor" || role === "kontributor") {
    return { pricePerPackage: 500000, slotsPerPackage: 2 };
  }
  if (role === "peserta_pelajar") {
    return { pricePerPackage: 100000, slotsPerPackage: 1 };
  }
  return { pricePerPackage: 200000, slotsPerPackage: 1 };
}

interface TambahKuotaModalProps {
  isOpen: boolean;
  onClose: () => void;
  portal: "peserta" | "kontributor";
  currentQuota?: number;
  pricePerQuota?: number;
  onSuccessAddQuota?: (addedCount: number) => void;
}

export function TambahKuotaModal(props: TambahKuotaModalProps) {
  const { user } = usePortalAuthStore();
  if (isMidtransTestAccount(user?.email)) {
    return <MidtransTambahKuotaModal {...props} />;
  }
  return <ManualTambahKuotaModal {...props} />;
}

function ManualTambahKuotaModal({
  isOpen,
  onClose,
  portal,
  currentQuota = 1,
  pricePerQuota,
}: TambahKuotaModalProps) {
  const { user } = usePortalAuthStore();
  const [packageCount, setPackageCount] = useState(1);
  const [readDocs, setReadDocs] = useState({ payment: false, refund: false });
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocKey | null>(null);
  const [fallbackPhone, setFallbackPhone] = useState<string>(SINEA_COMPANY.phone);

  useEffect(() => {
    let active = true;
    const syncLocal = () => setFallbackPhone(getSineaCompany().phone);
    syncLocal();
    fetchSineaCompany()
      .then((comp) => {
        if (active && comp?.phone) setFallbackPhone(comp.phone);
      })
      .catch(() => {
        // Keep fallback
      });
    window.addEventListener(SINEA_LEGAL_UPDATED_EVENT, syncLocal);
    return () => {
      active = false;
      window.removeEventListener(SINEA_LEGAL_UPDATED_EVENT, syncLocal);
    };
  }, []);

  const pkgConfig = getQuotaPackageConfig(portal, user?.role);
  const effectivePricePerPackage = pricePerQuota ?? pkgConfig.pricePerPackage;
  const slotsPerPackage = pkgConfig.slotsPerPackage;
  const addedSlots = packageCount * slotsPerPackage;
  const totalPrice = packageCount * effectivePricePerPackage;

  const isPeserta = portal === "peserta";
  const accentText = isPeserta ? "text-peserta" : "text-brand";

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

  if (!isOpen) return null;

  const formatRupiah = (val: number) =>
    `Rp${new Intl.NumberFormat("id-ID").format(val)}`;

  const totalLabel = formatRupiah(totalPrice);
  const configuredWa = isPeserta
    ? MANUAL_PAYMENT_CONFIG.pesertaAdminWhatsapp
    : MANUAL_PAYMENT_CONFIG.kontributorAdminWhatsapp;
  const waNumber = formatWhatsappNumber(configuredWa || fallbackPhone);
  const waMessage = buildExtraQuotaWaText(
    user?.name || user?.email || "Pengguna",
    addedSlots,
    totalLabel,
    portal
  );
  const waUrl = waNumber
    ? `https://wa.me/${waNumber}?text=${encodeURIComponent(waMessage)}`
    : "#";

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tambah-kuota-title"
        onClick={onClose}
      >
        <div
          className="w-full max-w-lg md:max-w-3xl max-h-[92vh] overflow-y-auto bg-card border border-border rounded-3xl shadow-2xl transition-all"
          onClick={(e) => e.stopPropagation()}
        >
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
                    Kuota aktif: <strong className="text-foreground">{currentQuota} film</strong> ·{" "}
                    {formatRupiah(effectivePricePerPackage)} ={" "}
                    <strong className="text-foreground">+{slotsPerPackage} kuota</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup modal tambah kuota"
                className="p-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* 2-Card Body: Card 1 Nominal & Rekening BCA, Card 2 Konfirmasi WA Admin */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
              {/* Card 1: Pilih Jumlah Paket + Rincian Rekening BCA */}
              <div className="rounded-2xl border border-border bg-muted/20 p-4 flex flex-col gap-3.5 justify-between">
                <div className="bg-background border border-border rounded-xl p-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-foreground">
                      Jumlah Paket
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      +{addedSlots} kuota film · {formatRupiah(effectivePricePerPackage)}/paket
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPackageCount((q) => Math.max(1, q - 1))}
                      disabled={packageCount <= 1}
                      aria-label="Kurangi jumlah paket kuota"
                      className="w-8 h-8 rounded-xl border border-border bg-card flex items-center justify-center text-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <span className="w-7 text-center text-sm font-bold text-foreground tabular-nums">
                      {packageCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPackageCount((q) => Math.min(10, q + 1))}
                      disabled={packageCount >= 10}
                      aria-label="Tambah jumlah paket kuota"
                      className="w-8 h-8 rounded-xl border border-border bg-card flex items-center justify-center text-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <BankTransferSummaryBox
                  variant={portal}
                  amount={totalPrice}
                  amountLabel={totalLabel}
                />
              </div>

              {/* Card 2: Konfirmasi ke WhatsApp Admin */}
              <div className="rounded-2xl border border-border bg-muted/20 p-4 flex flex-col justify-between gap-3.5">
                <div className="space-y-3">
                  <div>
                    <h3 className="text-sm font-bold text-foreground">
                      Konfirmasi Pembayaran ke Admin
                    </h3>
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                      Transfer sesuai total nominal ke rekening BCA di samping, lalu kirim konfirmasi &amp; bukti transfer ke WhatsApp Admin agar slot kuota ditambahkan.
                    </p>
                  </div>

                  <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-800/50 bg-emerald-50/60 dark:bg-emerald-950/25 p-3 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                        Template Pesan WhatsApp Otomatis
                      </p>
                      <span className="text-[10px] font-mono font-semibold text-emerald-700 dark:text-emerald-300">
                        WA: {formatWhatsappDisplay(waNumber)}
                      </span>
                    </div>
                    <p className="text-xs text-foreground italic leading-relaxed">
                      &ldquo;{waMessage}&rdquo;
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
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
                      <button
                        key={doc.key}
                        type="button"
                        onClick={doc.onOpen}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border bg-background hover:bg-muted text-[11px] font-semibold text-foreground transition-colors"
                      >
                        {doc.read ? (
                          <Check className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                        ) : (
                          <FileText className={cn("w-3 h-3", accentText)} aria-hidden="true" />
                        )}
                        <span>{doc.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-2 pt-2 border-t border-border/70">
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Konfirmasi via WhatsApp Admin</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-90" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full px-4 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <ShieldCheck className={cn("w-4 h-4 shrink-0", accentText)} aria-hidden="true" />
              <span>Kuota film akan aktif setelah tim admin memverifikasi mutasi transfer Anda.</span>
            </div>
          </div>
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
