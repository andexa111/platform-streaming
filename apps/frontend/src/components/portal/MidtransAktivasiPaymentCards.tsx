'use client';

import React, { useEffect, useState } from 'react';
import Script from 'next/script';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  FileText,
  PartyPopper,
  RefreshCw,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { api } from '@/lib/api';
import {
  MIDTRANS_CLIENT_KEY,
  MIDTRANS_SNAP_SCRIPT_URL,
  triggerCreatorMidtransCheckout,
} from '@/lib/midtrans-snap';
import { usePortalAuthStore } from '@/lib/portal-auth-store';
import {
  formatNowWib,
  usePortalTransactionStore,
} from '@/lib/portal-transactions';
import { LegalDocModal, type LegalDocKey } from '@/components/legal/LegalDocModal';
import { printPortalInvoice } from '@/lib/official-docs';

export type MidtransPaymentStatusState = 'pending' | 'paid' | 'failed' | 'expired';

export interface MidtransAktivasiPaymentCardsProps {
  variant: 'kontributor' | 'peserta';
  invoiceNo: string;
  categoryLabel: string;
  quotaLabel: string;
  quotaCount: number;
  amount: number;
  amountLabel: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  invoicePackageName: string;
  dashboardHref: string;
  paymentStatus: MidtransPaymentStatusState;
  onPaymentStatusChange: (status: MidtransPaymentStatusState) => void;
  onResultModalChange?: (open: boolean) => void;
}

export function MidtransAktivasiPaymentCards({
  variant,
  invoiceNo,
  categoryLabel,
  quotaLabel,
  quotaCount,
  amount,
  amountLabel,
  customerName,
  customerEmail,
  customerPhone,
  invoicePackageName,
  dashboardHref,
  paymentStatus,
  onPaymentStatusChange,
  onResultModalChange,
}: MidtransAktivasiPaymentCardsProps) {
  const { updatePortalUser } = usePortalAuthStore();
  const { upsertTransaction } = usePortalTransactionStore();

  const [readPaymentDocs, setReadPaymentDocs] = useState({
    payment: false,
    refund: false,
  });
  const [agreedToPayment, setAgreedToPayment] = useState(false);
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocKey | null>(null);
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [gatewayError, setGatewayError] = useState<string | null>(null);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [paymentResultModal, setPaymentResultModal] = useState<'paid' | 'failed' | null>(null);

  const isPeserta = variant === 'peserta';
  const accentText = isPeserta ? 'text-peserta' : 'text-brand';
  const accentBg = isPeserta
    ? 'bg-peserta hover:bg-peserta-dark'
    : 'bg-brand hover:bg-brand-dark';
  const accentCheckbox = isPeserta ? 'accent-peserta' : 'accent-brand';

  const paymentReadCount = Number(readPaymentDocs.payment) + Number(readPaymentDocs.refund);
  const allPaymentDocsRead = readPaymentDocs.payment && readPaymentDocs.refund;
  const displayInvoiceNo = activeOrderId || invoiceNo;
  const titleLabel = isPeserta
    ? `Aktivasi Akun - ${categoryLabel}`
    : 'Aktivasi Akun - Kontributor';

  const updateModalState = (next: 'paid' | 'failed' | null) => {
    setPaymentResultModal(next);
    onResultModalChange?.(Boolean(next));
  };

  useEffect(() => {
    if (!paymentResultModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        updateModalState(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paymentResultModal]);

  const handlePayWithMidtrans = async () => {
    if (!allPaymentDocsRead || !agreedToPayment || submittingPayment) return;
    setSubmittingPayment(true);
    setGatewayError(null);

    let currentOrderId = activeOrderId || invoiceNo;

    try {
      const opened = await triggerCreatorMidtransCheckout({
        onCreated: ({ orderId, snapToken }) => {
          currentOrderId = orderId;
          setActiveOrderId(orderId);
          upsertTransaction({
            id: `tx-${orderId}`,
            invoiceNo: orderId,
            portal: variant,
            type: 'aktivasi',
            title: titleLabel,
            quotaAdded: quotaCount,
            amount,
            status: 'pending',
            paymentMethod: 'Midtrans Sandbox (VA / QRIS / E-Wallet)',
            snapToken,
            createdAt: formatNowWib(),
          });
        },
        onSuccess: async (verifyData) => {
          const finalOrderId = verifyData?.orderId || currentOrderId;
          onPaymentStatusChange('paid');
          upsertTransaction({
            id: `tx-${finalOrderId}`,
            invoiceNo: finalOrderId,
            portal: variant,
            type: 'aktivasi',
            title: titleLabel,
            quotaAdded: quotaCount,
            amount,
            status: 'paid',
            paymentMethod: 'Midtrans Sandbox (VA / QRIS / E-Wallet)',
            createdAt: formatNowWib(),
            paidAt: formatNowWib(),
          });

          try {
            const profRes = await api.get('/creator/profile');
            if (profRes?.data) {
              updatePortalUser({
                status: 'unlocked',
                submissionQuota: profRes.data.totalQuota ?? quotaCount,
                usedQuota: profRes.data.usedQuota ?? 0,
              });
            } else {
              updatePortalUser({ status: 'unlocked', submissionQuota: quotaCount });
            }
          } catch {
            updatePortalUser({ status: 'unlocked', submissionQuota: quotaCount });
          }

          setSubmittingPayment(false);
          updateModalState('paid');
        },
        onPending: () => {
          onPaymentStatusChange('pending');
          updatePortalUser({ status: 'waiting_payment' });
          setSubmittingPayment(false);
          updateModalState(null);
        },
        onError: () => {
          onPaymentStatusChange('failed');
          upsertTransaction({
            id: `tx-${currentOrderId}`,
            invoiceNo: currentOrderId,
            portal: variant,
            type: 'aktivasi',
            title: titleLabel,
            quotaAdded: quotaCount,
            amount,
            status: 'failed',
            paymentMethod: 'Midtrans Sandbox (VA / QRIS / E-Wallet)',
            createdAt: formatNowWib(),
          });
          setSubmittingPayment(false);
          updateModalState('failed');
        },
      });

      if (!opened) {
        setGatewayError('Gagal memuat popup Midtrans Snap. Pastikan koneksi internet stabil lalu coba lagi.');
      }
      setSubmittingPayment(false);
    } catch (err: any) {
      const msg = Array.isArray(err?.response?.data?.message)
        ? err.response.data.message[0]
        : err?.response?.data?.message;
      setGatewayError(msg || 'Gagal membuat transaksi Midtrans Sandbox. Silakan coba lagi.');
      setSubmittingPayment(false);
    }
  };

  const handlePrintInvoice = () => {
    const todayFormatted = new Date().toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
    printPortalInvoice({
      invoiceNumber: displayInvoiceNo,
      status: 'paid',
      statusLabel: 'PAID (LUNAS)',
      issuedDate: todayFormatted,
      paidDate: todayFormatted,
      customerName,
      customerEmail,
      customerPhone,
      packageName: invoicePackageName,
      amount,
    });
  };

  return (
    <>
      <Script src={MIDTRANS_SNAP_SCRIPT_URL} data-client-key={MIDTRANS_CLIENT_KEY} strategy="lazyOnload" />

      <div className="flex flex-col gap-4">
        <div className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            Mode Pengujian <strong>Midtrans Sandbox</strong> aktif untuk akun testing ini ({customerEmail}).
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Ringkasan Tagihan & Status Midtrans */}
          <section className="lg:col-span-5 bg-card border border-border rounded-2xl p-6 shadow-sm flex flex-col gap-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Ringkasan Tagihan
                </span>
                <h2 className="text-lg font-bold text-foreground mt-0.5">{categoryLabel}</h2>
              </div>
              <span className="font-mono text-xs text-muted-foreground bg-muted px-2.5 py-1 rounded-lg">
                {displayInvoiceNo}
              </span>
            </div>

            <div className="rounded-xl border border-border/80 bg-muted/30 p-4 space-y-2.5 text-xs sm:text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Kategori</span>
                <span className="font-semibold text-foreground">{categoryLabel}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Kuota Film</span>
                <span className="font-semibold text-foreground">{quotaLabel}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Batas Pembayaran</span>
                <span className="font-semibold text-foreground">72 Jam</span>
              </div>
              <div className="border-t border-border pt-2.5 mt-1 flex items-center justify-between gap-2">
                <span className="font-bold text-foreground">Total Tagihan</span>
                <span className={cn('text-xl font-bold tabular-nums', accentText)}>{amountLabel}</span>
              </div>
            </div>

            <div
              className={cn(
                'rounded-xl p-3.5 flex items-start gap-2.5 text-xs sm:text-sm',
                paymentStatus === 'pending'
                  ? 'bg-[#E6F0FA] text-brand dark:bg-brand/20 dark:text-[#9AC0FF]'
                  : paymentStatus === 'paid'
                    ? 'bg-[#ECFDF5] text-[#065F46] dark:bg-[#064E3B]/40 dark:text-[#A7F3D0]'
                    : paymentStatus === 'failed'
                      ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                      : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
              )}
            >
              {paymentStatus === 'pending' ? (
                <Clock className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              ) : paymentStatus === 'paid' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              ) : paymentStatus === 'failed' ? (
                <XCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div>
                <p className="font-bold">
                  {paymentStatus === 'pending'
                    ? 'Pending - Menunggu Pembayaran'
                    : paymentStatus === 'paid'
                      ? 'Paid - Pembayaran Terkonfirmasi'
                      : paymentStatus === 'failed'
                        ? 'Failed - Pembayaran Gagal'
                        : 'Expired - Tagihan Kedaluwarsa'}
                </p>
                <p className="text-xs opacity-90 mt-0.5">
                  {paymentStatus === 'pending'
                    ? 'Selesaikan pembayaran melalui Midtrans Sandbox sebelum batas waktu 72 jam.'
                    : paymentStatus === 'paid'
                      ? 'Konfirmasi dari Midtrans diterima. Akun Anda sudah aktif.'
                      : paymentStatus === 'failed'
                        ? 'Transaksi tidak dapat diproses. Silakan coba bayar kembali.'
                        : 'Batas waktu 72 jam telah berakhir. Buat tagihan ulang untuk membayar.'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2 text-xs text-muted-foreground leading-relaxed">
              <ShieldCheck className={cn('w-4 h-4 shrink-0 mt-0.5', accentText)} aria-hidden="true" />
              <span>
                Pembayaran diproses otomatis oleh Midtrans Payment Gateway Sandbox (VA Bank, QRIS, E-Wallet, Kartu) tanpa unggah bukti manual.
              </span>
            </div>
          </section>

          {/* Right: Wajib Baca Payment & Refund Policy + Tombol Bayar Midtrans */}
          <section className="lg:col-span-7 bg-card border border-border rounded-2xl p-6 shadow-sm flex flex-col gap-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-foreground">Pembayaran Online (Midtrans Sandbox)</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Baca Payment Policy dan Refund Policy sebelum melanjutkan pembayaran.
                </p>
              </div>
              <span
                className={cn(
                  'px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums shrink-0',
                  allPaymentDocsRead
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
                )}
              >
                {paymentReadCount}/2 dibaca
              </span>
            </div>

            {gatewayError && (
              <div className="rounded-xl border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/40 p-3 flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{gatewayError}</span>
              </div>
            )}

            <div className="space-y-2">
              {[
                {
                  key: 'payment' as const,
                  label: 'Payment Policy',
                  read: readPaymentDocs.payment,
                  onOpen: () => setActiveLegalDoc('payment'),
                },
                {
                  key: 'refund' as const,
                  label: 'Refund Policy',
                  read: readPaymentDocs.refund,
                  onOpen: () => setActiveLegalDoc('refund'),
                },
              ].map((doc) => (
                <div
                  key={doc.key}
                  className={cn(
                    'flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors',
                    doc.read
                      ? 'border-emerald-500/30 bg-emerald-500/5'
                      : 'border-border bg-muted/20',
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={cn(
                        'w-7 h-7 rounded-lg flex items-center justify-center shrink-0',
                        doc.read
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : 'bg-muted text-muted-foreground',
                      )}
                    >
                      {doc.read ? (
                        <Check className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <FileText className="w-4 h-4" aria-hidden="true" />
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className="text-xs sm:text-sm font-semibold text-foreground">{doc.label}</span>
                      {doc.read && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                          Dibaca
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={doc.onOpen}
                    className={cn(
                      'px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0',
                      doc.read
                        ? 'border border-border bg-background hover:bg-muted text-foreground'
                        : cn('text-white', accentBg),
                    )}
                  >
                    {doc.read ? 'Lihat' : 'Baca'}
                  </button>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-border bg-muted/30 p-3.5 space-y-1.5">
              <label
                htmlFor={`${variant}-agree-midtrans-payment`}
                className={cn(
                  'flex items-start gap-2.5',
                  allPaymentDocsRead ? 'cursor-pointer' : 'cursor-not-allowed opacity-60',
                )}
              >
                <input
                  id={`${variant}-agree-midtrans-payment`}
                  type="checkbox"
                  disabled={!allPaymentDocsRead}
                  checked={agreedToPayment}
                  onChange={(e) => setAgreedToPayment(e.target.checked)}
                  className={cn('mt-0.5 h-4 w-4 rounded border-border shrink-0 disabled:cursor-not-allowed', accentCheckbox)}
                />
                <span className="text-xs sm:text-sm text-foreground leading-relaxed">
                  Saya menyetujui <strong>Payment Policy</strong> dan <strong>Refund Policy</strong>.
                </span>
              </label>
              {!allPaymentDocsRead && (
                <p className="text-[11px] text-muted-foreground pl-6">
                  Baca kedua dokumen di atas terlebih dahulu.
                </p>
              )}
            </div>

            {paymentStatus === 'paid' ? (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handlePrintInvoice}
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
            ) : paymentStatus === 'expired' ? (
              <button
                type="button"
                onClick={() => onPaymentStatusChange('pending')}
                className={cn(
                  'w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-white text-sm font-semibold shadow-sm transition-colors',
                  accentBg,
                )}
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>Buat Tagihan Ulang</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={!allPaymentDocsRead || !agreedToPayment || submittingPayment}
                onClick={handlePayWithMidtrans}
                className={cn(
                  'w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
                  accentBg,
                )}
              >
                <CreditCard className="w-4 h-4" aria-hidden="true" />
                <span>
                  {submittingPayment
                    ? 'Membuka Midtrans...'
                    : paymentStatus === 'failed'
                      ? 'Coba Lagi'
                      : 'Bayar Sekarang'}
                </span>
              </button>
            )}
          </section>
        </div>
      </div>

      {/* Modal Hasil Pembayaran Midtrans (Paid & Failed) */}
      {paymentResultModal && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${variant}-midtrans-result-title`}
          onClick={() => updateModalState(null)}
        >
          <div
            className="w-full max-w-md bg-background border border-border rounded-3xl p-6 sm:p-7 shadow-2xl flex flex-col items-center text-center gap-4 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => updateModalState(null)}
              aria-label="Tutup modal hasil pembayaran"
              className="absolute top-4 right-4 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>

            {paymentResultModal === 'paid' ? (
              <>
                <div className="w-14 h-14 rounded-2xl bg-[#ECFDF5] dark:bg-[#064E3B]/50 text-[#047857] dark:text-[#A7F3D0] flex items-center justify-center">
                  <PartyPopper className="w-7 h-7" aria-hidden="true" />
                </div>
                <div>
                  <h3 id={`${variant}-midtrans-result-title`} className="text-lg sm:text-xl font-bold text-foreground">
                    Pembayaran Berhasil
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1.5 leading-relaxed">
                    Pembayaran <strong className="text-foreground">{amountLabel}</strong> ({displayInvoiceNo}) telah terkonfirmasi oleh Midtrans Sandbox. Akun Anda sekarang aktif.
                  </p>
                </div>
                <div className="w-full grid grid-cols-2 gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={handlePrintInvoice}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-border bg-background hover:bg-muted text-foreground text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Unduh Invoice</span>
                  </button>
                  <Link
                    href={dashboardHref}
                    onClick={() => updateModalState(null)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white text-xs sm:text-sm font-semibold whitespace-nowrap shadow-sm transition-colors"
                  >
                    <span>Buka Dashboard</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </Link>
                </div>
              </>
            ) : (
              <>
                <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                  <XCircle className="w-7 h-7" aria-hidden="true" />
                </div>
                <div>
                  <h3 id={`${variant}-midtrans-result-title`} className="text-lg sm:text-xl font-bold text-foreground">
                    Pembayaran Gagal
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1.5 leading-relaxed">
                    Transaksi tidak dapat diproses oleh Midtrans Sandbox. Silakan coba bayar kembali.
                  </p>
                </div>
                <div className="w-full grid grid-cols-2 gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => updateModalState(null)}
                    className="inline-flex items-center justify-center px-3 py-2.5 rounded-xl border border-border bg-background hover:bg-muted text-foreground text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors"
                  >
                    Tutup
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateModalState(null);
                      void handlePayWithMidtrans();
                    }}
                    className={cn(
                      'inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-white text-xs sm:text-sm font-semibold whitespace-nowrap shadow-sm transition-colors',
                      accentBg,
                    )}
                  >
                    <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Coba Lagi</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <LegalDocModal
        docType={activeLegalDoc}
        onClose={() => setActiveLegalDoc(null)}
        requireScrollToBottom
        onConfirmRead={
          activeLegalDoc === 'payment'
            ? () => {
                setReadPaymentDocs((prev) => ({ ...prev, payment: true }));
                setTimeout(() => setActiveLegalDoc('refund'), 160);
              }
            : activeLegalDoc === 'refund'
              ? () => {
                  setReadPaymentDocs((prev) => ({ ...prev, refund: true }));
                  setAgreedToPayment(true);
                }
              : undefined
        }
      />
    </>
  );
}

