"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Ticket, X, Minus, Plus, ArrowRight } from "lucide-react";
import {
  LegalDocModal,
  type LegalDocKey,
} from "@/components/legal/LegalDocModal";

// Harga per slot tambahan (sesuaikan jika nanti diambil dari API/Admin)
const PRICE_PER_SLOT = 150000;

interface TambahSlotModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTotalSlots?: number;
}

export function TambahSlotModal({
  isOpen,
  onClose,
  currentTotalSlots = 2,
}: TambahSlotModalProps) {
  const router = useRouter();
  const [slotCount, setSlotCount] = useState(1);
  const [agreedPolicy, setAgreedPolicy] = useState(false);
  const [policyError, setPolicyError] = useState("");
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocKey | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const formatRupiah = (val: number) =>
    `Rp ${new Intl.NumberFormat("id-ID").format(val)}`;

  const totalAfter = currentTotalSlots + slotCount;
  const totalPrice = slotCount * PRICE_PER_SLOT;

  const handleProceed = () => {
    onClose();
    router.push(`/kontributor/aktivasi?mode=slot&qty=${slotCount}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-tambah-slot-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-card border border-border rounded-3xl p-6 sm:p-8 shadow-[0_24px_56px_-12px_rgba(11,28,48,0.32)] flex flex-col gap-6"
      >
        {/* Header */}
        <header className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#ECF1FF] dark:bg-brand/20 text-brand dark:text-[#9AC0FF] flex items-center justify-center shrink-0">
              <Ticket className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="modal-tambah-slot-title"
                className="text-lg sm:text-xl font-semibold text-foreground"
              >
                Tambah Slot Film
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Pilih jumlah slot tambahan untuk katalog film Anda.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-muted text-muted-foreground hover:text-foreground transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Stepper (1 - 3 slots) */}
        <section
          aria-label="Pilih Jumlah Slot Tambahan"
          className="rounded-2xl bg-muted/50 border border-border/50 p-5 flex flex-wrap items-center justify-between gap-4"
        >
          <div>
            <span className="text-sm font-semibold text-foreground block">
              Jumlah Slot Tambahan
            </span>
            <span className="text-xs text-muted-foreground">
              Minimal 1 slot, maksimal 3 slot per transaksi
            </span>
          </div>

          <div className="inline-flex items-center gap-2 bg-card rounded-full p-1.5 shadow-sm border border-border">
            <button
              type="button"
              onClick={() => setSlotCount((c) => Math.max(1, c - 1))}
              disabled={slotCount <= 1}
              aria-label="Kurangi jumlah slot"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-muted hover:bg-brand/15 text-brand dark:text-[#9AC0FF] transition-colors disabled:opacity-40"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="text-xl font-semibold text-foreground w-8 text-center tabular-nums">
              {slotCount}
            </span>
            <button
              type="button"
              onClick={() => setSlotCount((c) => Math.min(3, c + 1))}
              disabled={slotCount >= 3}
              aria-label="Tambah jumlah slot"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-brand hover:bg-brand-dark text-white transition-colors disabled:opacity-40"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* New Total Slot Count Highlight */}
        <section
          aria-label="Perubahan Total Slot"
          className="rounded-2xl bg-[#ECF1FF]/70 dark:bg-brand/15 border border-brand/20 px-5 py-4 flex flex-wrap items-center justify-between gap-4"
        >
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-brand dark:text-[#9AC0FF] block">
              Total Slot Setelah Aktivasi
            </span>
            <span className="text-xs text-muted-foreground">
              Kuota aktif bertambah secara otomatis
            </span>
          </div>
          <div className="flex items-center gap-1.5 bg-card px-4 py-2 rounded-full shadow-sm border border-border/60">
            <span className="text-base font-semibold text-muted-foreground tabular-nums">
              {currentTotalSlots}
            </span>
            <ArrowRight className="w-4 h-4 text-brand dark:text-[#9AC0FF]" />
            <span className="text-base font-semibold text-brand dark:text-[#9AC0FF] tabular-nums">
              {totalAfter}
            </span>
            <span className="text-xs font-medium text-brand dark:text-[#9AC0FF]">
              Slot
            </span>
          </div>
        </section>

        {/* Price Summary */}
        <section aria-label="Ringkasan Harga" className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-xs sm:text-sm">
            <span className="text-muted-foreground">Harga per slot</span>
            <span className="font-semibold text-foreground tabular-nums">
              {formatRupiah(PRICE_PER_SLOT)}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs sm:text-sm">
            <span className="text-muted-foreground">
              Slot tambahan dipilih
            </span>
            <span className="font-semibold text-foreground tabular-nums">
              {slotCount} slot
            </span>
          </div>
          <div className="border-t border-border pt-3 mt-1 flex items-center justify-between">
            <span className="text-sm font-semibold text-foreground">
              Total Pembayaran
            </span>
            <span className="text-xl font-bold text-brand dark:text-[#9AC0FF] tabular-nums">
              {formatRupiah(totalPrice)}
            </span>
          </div>
        </section>

        <div className="rounded-xl border border-border bg-muted/35 p-3 space-y-1.5">
          <label className="flex items-start gap-2.5 cursor-pointer text-xs text-foreground leading-relaxed">
            <input
              type="checkbox"
              checked={agreedPolicy}
              onChange={(e) => {
                setAgreedPolicy(e.target.checked);
                if (e.target.checked) setPolicyError("");
              }}
              className="mt-0.5 h-4 w-4 rounded border-border accent-brand shrink-0"
            />
            <span>
              Saya menyetujui{" "}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setActiveLegalDoc("payment");
                }}
                className="font-semibold text-brand hover:underline"
              >
                Payment Policy
              </button>{" "}
              dan{" "}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setActiveLegalDoc("refund");
                }}
                className="font-semibold text-brand hover:underline"
              >
                Refund Policy
              </button>
              .
            </span>
          </label>
          {policyError && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400 pl-6">
              {policyError}
            </p>
          )}
        </div>

        {/* Footer */}
        <footer className="flex items-center justify-end gap-3 pt-3 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-muted hover:bg-muted/80 text-foreground text-xs sm:text-sm font-semibold transition-colors"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => {
              if (!agreedPolicy) {
                setPolicyError(
                  "Anda wajib menyetujui Payment Policy dan Refund Policy."
                );
                return;
              }
              handleProceed();
            }}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand text-white hover:bg-brand-dark transition-colors shadow-sm text-xs sm:text-sm font-semibold"
          >
            <span>Lanjut Bayar</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </footer>
      </div>

      <LegalDocModal
        docType={activeLegalDoc}
        onClose={() => setActiveLegalDoc(null)}
      />
    </div>
  );
}
