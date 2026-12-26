"use client";

import React, { useEffect, useMemo, useState } from "react";
import { FileCheck2, Receipt, Eye, Printer, X, Building2 } from "lucide-react";
import { api } from "@/lib/api";
import { usePortalAuthStore } from "@/lib/portal-auth-store";
import {
  ISSUER_ADDRESS,
  ISSUER_COMPANY,
  buildProfessionalInvoiceHtml,
  printOfficialDocument,
} from "@/lib/official-docs";

interface PortalOfficialDocsCardProps {
  portal: "kontributor" | "peserta";
}

interface AgreementPayload {
  agreementNumber: string;
  agreementHtml: string;
  tosAcceptedAt?: string;
}

interface InvoicePayload {
  invoiceNumber: string;
  status: "paid" | "pending";
  statusLabel: string;
  issuedDate: string;
  paidDate?: string | null;
  issuer: {
    companyName: string;
    brandName: string;
    address: string;
  };
  customer: {
    name: string;
    email: string;
    phone?: string;
    schoolName?: string | null;
  };
  packageName: string;
  amount: number;
  formattedAmount: string;
  invoiceHtml: string;
}

const ISSUER_COMPANY_LOCAL = ISSUER_COMPANY;
const ISSUER_ADDRESS_LOCAL = ISSUER_ADDRESS;

function buildFallbackAgreement(
  portal: "kontributor" | "peserta",
  name: string,
  email: string,
  role?: string
): AgreementPayload {
  const dateFormatted = new Date().toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
  const agreementNumber = "SP-SINEA-2026-0001";
  const roleLabel =
    portal === "kontributor"
      ? "Kontributor (Investor Film Sinea)"
      : role === "peserta_pelajar"
      ? "Peserta Pelajar Festival Film (FFAB)"
      : "Peserta Umum Festival Film (FFAB)";

  const agreementHtml = `
    <div style="font-family: 'Times New Roman', serif; max-width: 720px; margin: 0 auto; padding: 32px; line-height: 1.65; color: #111;">
      <h2 style="text-align: center; text-transform: uppercase; margin-bottom: 4px;">SURAT PERNYATAAN &amp; PERSETUJUAN</h2>
      <p style="text-align: center; font-size: 13px; margin-top: 0;">Nomor: <strong>${agreementNumber}</strong></p>
      <hr style="margin: 20px 0;" />
      <p>Pada hari ini, tanggal <strong>${dateFormatted}</strong>, kedua belah pihak sepakat mengikatkan diri dalam perjanjian berikut:</p>
      <p><strong>PIHAK PERTAMA:</strong> <strong>${ISSUER_COMPANY}</strong> (Pengelola Platform Streaming <strong>SINEA.ID</strong>), berkedudukan di ${ISSUER_ADDRESS}.</p>
      <p><strong>PIHAK KEDUA:</strong> <strong>${name}</strong> (${email}), bertindak sebagai <strong>${roleLabel}</strong>.</p>
      <ol>
        <li>Pihak Kedua menjamin bahwa seluruh dokumen verifikasi (KTP / Surat Keterangan Kepala Sekolah) dan karya film yang diajukan adalah asli serta tidak melanggar hak cipta pihak mana pun.</li>
        <li>Pihak Kedua telah membaca dan menyetujui Terms &amp; Conditions, Privacy Policy, serta Juknis dan Terms of Reference (ToR) festival yang berlaku.</li>
        <li>Pihak Kedua menyetujui masa penayangan karya di platform Sinea.id sesuai ketentuan peran (7 bulan / 210 hari sejak film ditayangkan oleh admin untuk Kontributor; Januari–Juli untuk Peserta Festival).</li>
      </ol>
      <p style="margin-top: 28px;">Surat pernyataan ini diterbitkan secara elektronik dan sah setelah disetujui oleh Pihak Kedua.</p>
      <div style="display: flex; justify-content: space-between; margin-top: 40px;">
        <div>
          <p><strong>PIHAK PERTAMA</strong></p>
          <p style="margin-top: 40px;"><strong>${ISSUER_COMPANY}</strong><br /><span style="font-size: 12px;">Manajemen Sinea.id</span></p>
        </div>
        <div>
          <p><strong>PIHAK KEDUA</strong></p>
          <p style="margin-top: 40px;"><strong>${name}</strong></p>
        </div>
      </div>
    </div>
  `.trim();

  return { agreementNumber, agreementHtml };
}

function buildFallbackInvoice(
  portal: "kontributor" | "peserta",
  name: string,
  email: string,
  role?: string,
  accountStatus?: string
): InvoicePayload {
  const isPaid = accountStatus === "unlocked";
  const amount =
    portal === "kontributor" ? 500000 : role === "peserta_pelajar" ? 100000 : 200000;
  const formattedAmount = `Rp ${amount.toLocaleString("id-ID")}`;
  const packageName =
    portal === "kontributor"
      ? "Paket Pendaftaran Kontributor Sinea.id (Kuota 2 Slot Film)"
      : role === "peserta_pelajar"
      ? "Paket Pendaftaran Peserta Pelajar Festival Film FFAB (Kuota 1 Slot Film)"
      : "Paket Pendaftaran Peserta Umum Festival Film FFAB (Kuota 1 Slot Film)";
  const issuedDate = new Date().toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
  const invoiceNumber = "INV-SINEA-2026-0001";
  const statusLabel = isPaid ? "PAID (LUNAS)" : "UNPAID (MENUNGGU PEMBAYARAN)";

  const invoiceHtml = buildProfessionalInvoiceHtml({
    invoiceNumber,
    status: isPaid ? "paid" : "pending",
    statusLabel,
    issuedDate,
    paidDate: isPaid ? issuedDate : null,
    customerName: name,
    customerEmail: email,
    packageName,
    amount,
  });

  return {
    invoiceNumber,
    status: isPaid ? "paid" : "pending",
    statusLabel,
    issuedDate,
    paidDate: isPaid ? issuedDate : null,
    issuer: {
      companyName: ISSUER_COMPANY,
      brandName: "SINEA.ID",
      address: ISSUER_ADDRESS,
    },
    customer: { name, email },
    packageName,
    amount,
    formattedAmount,
    invoiceHtml,
  };
}

export function PortalOfficialDocsCard({ portal }: PortalOfficialDocsCardProps) {
  const { user, previewStatus } = usePortalAuthStore();
  const [agreement, setAgreement] = useState<AgreementPayload | null>(null);
  const [invoice, setInvoice] = useState<InvoicePayload | null>(null);
  const [previewType, setPreviewType] = useState<"agreement" | "invoice" | null>(null);

  useEffect(() => {
    Promise.all([
      api.get("/onboarding/agreement").catch(() => null),
      api.get("/onboarding/invoice").catch(() => null),
    ]).then(([agrRes, invRes]) => {
      if (agrRes?.data?.agreementHtml) {
        setAgreement(agrRes.data);
      }
      if (invRes?.data?.invoiceHtml) {
        setInvoice(invRes.data);
      }
    });
  }, []);

  const displayName =
    user?.name || (portal === "peserta" ? "Peserta FFAB" : "Kontributor Sinea");
  const displayEmail = user?.email || "-";
  const accountStatus = user?.status ?? previewStatus;

  const effectiveAgreement = useMemo(
    () => agreement || buildFallbackAgreement(portal, displayName, displayEmail, user?.role),
    [agreement, portal, displayName, displayEmail, user?.role]
  );

  const effectiveInvoice = useMemo(
    () => invoice || buildFallbackInvoice(portal, displayName, displayEmail, user?.role, accountStatus),
    [invoice, portal, displayName, displayEmail, user?.role, accountStatus]
  );

  const isPeserta = portal === "peserta";
  const accentBtn = isPeserta
    ? "bg-peserta hover:bg-peserta-dark text-white"
    : "bg-brand hover:bg-brand-dark text-white";
  const accentBadge = isPeserta
    ? "bg-peserta/10 text-peserta"
    : "bg-brand/10 text-brand";

  const handlePrintHtml = (title: string, html: string) => {
    printOfficialDocument(title, html);
  };

  return (
    <>
      <section className="bg-card border border-border/60 rounded-3xl p-6 shadow-[0_12px_32px_-8px_rgba(11,28,48,0.06)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-foreground">
              Dokumen Resmi &amp; Invoice Pendaftaran
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 shrink-0" />
              <span>Diterbitkan oleh {ISSUER_COMPANY} (SINEA.ID)</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Surat Persetujuan */}
          <div className="rounded-2xl border border-border bg-muted/25 p-4 flex flex-col justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${accentBadge}`}>
                <FileCheck2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                  Disetujui Elektronik
                </span>
                <h3 className="text-sm font-bold text-foreground mt-1">
                  Surat Pernyataan &amp; Persetujuan
                </h3>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  No: {effectiveAgreement.agreementNumber}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Pihak Kedua: <strong className="text-foreground">{displayName}</strong>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-border/60">
              <button
                type="button"
                onClick={() => setPreviewType("agreement")}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview Surat</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handlePrintHtml(
                    `Surat Persetujuan - ${effectiveAgreement.agreementNumber}`,
                    effectiveAgreement.agreementHtml
                  )
                }
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${accentBtn}`}
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Unduh PDF</span>
              </button>
            </div>
          </div>

          {/* Invoice Pendaftaran */}
          <div className="rounded-2xl border border-border bg-muted/25 p-4 flex flex-col justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${accentBadge}`}>
                <Receipt className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      effectiveInvoice.status === "paid"
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                        : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                    }`}
                  >
                    {effectiveInvoice.statusLabel}
                  </span>
                  <span className="text-sm font-bold text-foreground tabular-nums">
                    {effectiveInvoice.formattedAmount}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-foreground mt-1 truncate">
                  Invoice Pendaftaran
                </h3>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  No: {effectiveInvoice.invoiceNumber}
                </p>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {effectiveInvoice.packageName}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-border/60">
              <button
                type="button"
                onClick={() => setPreviewType("invoice")}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview Invoice</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handlePrintHtml(
                    `Invoice - ${effectiveInvoice.invoiceNumber}`,
                    effectiveInvoice.invoiceHtml
                  )
                }
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${accentBtn}`}
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Unduh PDF</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Preview Modal */}
      {previewType && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewType(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[88vh] bg-background border border-border rounded-2xl shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-border bg-muted/40">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-foreground">
                  {previewType === "agreement"
                    ? `Pratinjau Surat Persetujuan (${effectiveAgreement.agreementNumber})`
                    : `Pratinjau Invoice (${effectiveInvoice.invoiceNumber})`}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {ISSUER_COMPANY} — Kab. Kudus, Jawa Tengah
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    previewType === "agreement"
                      ? handlePrintHtml(
                          `Surat Persetujuan - ${effectiveAgreement.agreementNumber}`,
                          effectiveAgreement.agreementHtml
                        )
                      : handlePrintHtml(
                          `Invoice - ${effectiveInvoice.invoiceNumber}`,
                          effectiveInvoice.invoiceHtml
                        )
                  }
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${accentBtn}`}
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak / Simpan PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewType(null)}
                  aria-label="Tutup pratinjau"
                  className="p-2 rounded-xl border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-zinc-100 dark:bg-zinc-900">
              <div
                className="bg-white text-black rounded-xl shadow-sm overflow-x-auto"
                dangerouslySetInnerHTML={{
                  __html:
                    previewType === "agreement"
                      ? effectiveAgreement.agreementHtml
                      : effectiveInvoice.invoiceHtml,
                }}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

