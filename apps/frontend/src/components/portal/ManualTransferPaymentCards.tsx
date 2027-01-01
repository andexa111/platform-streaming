'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileText,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  fetchSineaCompany,
  getSineaCompany,
  SINEA_COMPANY,
  SINEA_LEGAL_UPDATED_EVENT,
} from '@/lib/legal-docs';
import {
  buildPaymentConfirmationWaText,
  formatWhatsappDisplay,
  formatWhatsappNumber,
  MANUAL_PAYMENT_CONFIG,
} from '@/lib/manual-payment-config';
import type { LegalDocKey } from '@/components/legal/LegalDocModal';
import { BankTransferSummaryBox } from '@/components/portal/BankTransferSummaryBox';

export interface ManualTransferPaymentCardsProps {
  variant: 'kontributor' | 'peserta';
  invoiceNo: string;
  categoryLabel: string;
  quotaLabel: string;
  amount: number;
  amountLabel: string;
  username: string;
  paymentStatus: 'pending' | 'paid' | 'failed' | 'expired';
  dashboardHref: string;
  onDownloadInvoice: () => void;
  onOpenLegalDoc: (doc: Extract<LegalDocKey, 'payment' | 'refund'>) => void;
}

export function ManualTransferPaymentCards({
  variant,
  invoiceNo,
  categoryLabel,
  quotaLabel,
  amount,
  amountLabel,
  username,
  paymentStatus,
  dashboardHref,
  onDownloadInvoice,
  onOpenLegalDoc,
}: ManualTransferPaymentCardsProps) {
  const [fallbackPhone, setFallbackPhone] = useState<string>(SINEA_COMPANY.phone);

  useEffect(() => {
    let active = true;
    const syncLocal = () => setFallbackPhone(getSineaCompany().phone);
    syncLocal();
    fetchSineaCompany()
      .then((comp) => {
        if (active && comp?.phone) {
          setFallbackPhone(comp.phone);
        }
      })
      .catch(() => {
        // Keep SINEA_COMPANY fallback
      });
    window.addEventListener(SINEA_LEGAL_UPDATED_EVENT, syncLocal);
    return () => {
      active = false;
      window.removeEventListener(SINEA_LEGAL_UPDATED_EVENT, syncLocal);
    };
  }, []);

  const isPeserta = variant === 'peserta';
  const accentText = isPeserta ? 'text-peserta' : 'text-brand';

  const configuredWa = isPeserta
    ? MANUAL_PAYMENT_CONFIG.pesertaAdminWhatsapp
    : MANUAL_PAYMENT_CONFIG.kontributorAdminWhatsapp;
  const waNumber = formatWhatsappNumber(configuredWa || fallbackPhone);
  const waMessage = buildPaymentConfirmationWaText(username, variant);
  const waUrl = waNumber
    ? `https://wa.me/${waNumber}?text=${encodeURIComponent(waMessage)}`
    : '#';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* CARD 1: Informasi Bank, No. Rekening, Nama Pemilik, & Nominal */}
      <section className="lg:col-span-5 bg-card border border-border rounded-2xl p-6 shadow-sm flex flex-col gap-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Informasi Pembayaran
            </span>
            <h2 className="text-lg font-bold text-foreground mt-0.5">{categoryLabel}</h2>
          </div>
          <span className="font-mono text-xs text-muted-foreground bg-muted px-2.5 py-1 rounded-lg">
            {invoiceNo}
          </span>
        </div>

        <BankTransferSummaryBox
          variant={variant}
          amount={amount}
          amountLabel={amountLabel}
        />

        {/* Ringkasan Kuota */}
        <div className="rounded-xl border border-border/80 bg-muted/30 p-3.5 space-y-2 text-xs sm:text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Kategori Akun</span>
            <span className="font-semibold text-foreground">{categoryLabel}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Kuota Film</span>
            <span className="font-semibold text-foreground">{quotaLabel}</span>
          </div>
        </div>

        {/* Status Pembayaran */}
        <div
          className={cn(
            'rounded-xl p-3.5 flex items-start gap-2.5 text-xs sm:text-sm',
            paymentStatus === 'paid'
              ? 'bg-[#ECFDF5] text-[#065F46] dark:bg-[#064E3B]/40 dark:text-[#A7F3D0]'
              : 'bg-[#E6F0FA] text-brand dark:bg-brand/20 dark:text-[#9AC0FF]',
          )}
        >
          {paymentStatus === 'paid' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <Clock className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <div>
            <p className="font-bold">
              {paymentStatus === 'paid'
                ? 'Pembayaran Terkonfirmasi - Akun Aktif'
                : 'Menunggu Pembayaran & Aktivasi Admin'}
            </p>
            <p className="text-xs opacity-90 mt-0.5">
              {paymentStatus === 'paid'
                ? 'Admin telah memverifikasi pembayaran Anda. Akun portal sudah terbuka dan siap digunakan.'
                : 'Setelah transfer dan konfirmasi via WhatsApp Admin, status akun akan terbuka otomatis.'}
            </p>
          </div>
        </div>
      </section>

      {/* CARD 2: Konfirmasi Pembayaran via WhatsApp Admin */}
      <section className="lg:col-span-7 bg-card border border-border rounded-2xl p-6 shadow-sm flex flex-col gap-5">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-foreground">
            Konfirmasi Pembayaran ke Admin
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1 leading-relaxed">
            Silakan lakukan pembayaran sesuai nominal pada rincian di samping. Jika transaksi sudah berhasil dilakukan, segera konfirmasi ke WhatsApp Admin agar akun Anda segera diaktifkan.
          </p>
        </div>

        <ol className="space-y-2.5 rounded-2xl border border-border bg-muted/25 p-4 text-xs sm:text-sm text-foreground">
          <li className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
              1
            </span>
            <span>
              Transfer nominal <strong className="tabular-nums">{amountLabel}</strong> ke rekening tujuan yang tertera pada kartu informasi pembayaran.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
              2
            </span>
            <span>
              Klik tombol <strong>Konfirmasi via WhatsApp Admin</strong> di bawah ini, lalu kirim pesan beserta foto/screenshot bukti transfer Anda.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
              3
            </span>
            <span>
              Admin akan memeriksa mutasi dan membuka akses akun Anda secara manual (halaman ini akan otomatis ter-unlock).
            </span>
          </li>
        </ol>

        {/* Preview Template Pesan WhatsApp */}
        <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-800/50 bg-emerald-50/60 dark:bg-emerald-950/25 p-4 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              Template Pesan WhatsApp Otomatis
            </p>
            <span className="text-[11px] font-mono font-semibold text-emerald-700 dark:text-emerald-300">
              WA Admin: {formatWhatsappDisplay(waNumber)}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-foreground italic leading-relaxed">
            &ldquo;{waMessage}&rdquo;
          </p>
        </div>

        {/* Link Kebijakan Referensi */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/20 px-3.5 py-2.5 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className={cn('w-4 h-4 shrink-0', accentText)} aria-hidden="true" />
            <span>Ketentuan transaksi mengacu pada kebijakan resmi Sinea.id:</span>
          </span>
          <div className="flex items-center gap-3 font-semibold">
            <button
              type="button"
              onClick={() => onOpenLegalDoc('payment')}
              className="inline-flex items-center gap-1 text-foreground hover:underline"
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Payment Policy</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenLegalDoc('refund')}
              className="inline-flex items-center gap-1 text-foreground hover:underline"
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Refund Policy</span>
            </button>
          </div>
        </div>

        {/* CTA Button */}
        {paymentStatus === 'paid' ? (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onDownloadInvoice}
              className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-xl border border-border bg-background hover:bg-muted text-foreground text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors"
            >
              <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
              <span>Unduh Invoice</span>
            </button>
            <Link
              href={dashboardHref}
              className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white text-xs sm:text-sm font-semibold whitespace-nowrap shadow-sm transition-colors"
            >
              <span>Buka Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold shadow-sm transition-colors"
          >
            <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Konfirmasi Pembayaran via WhatsApp Admin</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-90" aria-hidden="true" />
          </a>
        )}
      </section>
    </div>
  );
}

