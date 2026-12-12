"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CreditCard,
  Hourglass,
  ShieldCheck,
  CheckCircle2,
  Copy,
  Check,
  UploadCloud,
  Send,
} from "lucide-react";
import { usePortalAuthStore } from "@/lib/portal-auth-store";
import { cn } from "@/lib/utils";
import {
  LegalDocModal,
  type LegalDocKey,
} from "@/components/legal/LegalDocModal";

const BENEFITS = [
  "Film tayang di Sinea dan masuk katalog resmi platform",
  "Peluang diputar di screening FFAB bila lolos kurasi",
  "Nama pembuat film dan karya dipublikasikan di kanal resmi",
  "Sertifikat resmi Kontributor Sinea FFAB 2027",
  "Akses ke program Bincang Film bersama kurator & sineas",
];

const REKENING_NO = "137-00-2027050-8";

export default function KontributorAktivasiPage() {
  const { user, updatePortalUser } = usePortalAuthStore();
  const [method, setMethod] = useState<"bank" | "qris">("bank");
  const [copied, setCopied] = useState(false);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [agreedPolicy, setAgreedPolicy] = useState(false);
  const [policyError, setPolicyError] = useState("");
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocKey | null>(null);

  const currentStep =
    submitted || user?.status === "locked"
      ? 2
      : user?.status === "unlocked"
      ? 3
      : 1;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(REKENING_NO.replace(/-/g, ""));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmitProof = () => {
    if (!agreedPolicy) {
      setPolicyError("Anda wajib menyetujui Payment Policy dan Refund Policy.");
      return;
    }
    if (!proofFile) return;
    setPolicyError("");
    setSubmitted(true);
    updatePortalUser({ status: "locked" });
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Back link */}
      <div>
        <Link
          href="/kontributor/dashboard"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-card border border-border/50 text-brand dark:text-[#9AC0FF] hover:bg-muted/50 shadow-[0_8px_24px_-8px_rgba(11,28,48,0.08)] transition-colors text-xs font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Dashboard</span>
        </Link>
      </div>

      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-semibold text-foreground tracking-tight">
          Aktivasi Akun Kontributor
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1">
          Selesaikan pembayaran paket aktivasi untuk membuka akses pengajuan dan
          penayangan film di Sinea.
        </p>
      </div>

      {/* Status Area with 3 States */}
      <section
        aria-label="Status Aktivasi Akun"
        className="bg-card border border-border/50 rounded-3xl p-6 shadow-[0_12px_32px_-8px_rgba(11,28,48,0.08)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-sm sm:text-base font-semibold text-foreground">
            Status Pembayaran
          </h2>
          <span className="font-mono text-xs text-muted-foreground bg-muted px-3 py-1 rounded-full">
            INV-SINEA-2026-084
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Step 1 */}
          <div
            className={cn(
              "flex items-center gap-3 p-4 rounded-2xl border transition-opacity",
              currentStep === 1
                ? "bg-[#FFDCC3] dark:bg-[#4D2600]/50 border-[#D97707]/30"
                : "bg-[#FFDCC3]/45 dark:bg-[#4D2600]/25 border-[#D97707]/20 opacity-75"
            )}
          >
            <div className="w-9 h-9 rounded-full bg-[#904D00] text-white flex items-center justify-center shrink-0">
              <CreditCard className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-semibold uppercase text-[#6E3900] dark:text-[#FFDCC3] block">
                Langkah 1 {currentStep === 1 && "· Saat Ini"}
              </span>
              <span className="text-sm font-semibold text-[#6E3900] dark:text-[#FFDCC3] block">
                Menunggu Pembayaran
              </span>
            </div>
          </div>

          {/* Step 2 */}
          <div
            className={cn(
              "flex items-center gap-3 p-4 rounded-2xl border transition-opacity",
              currentStep === 2
                ? "bg-[#F7EDFF] dark:bg-[#3F008E]/50 border-[#A476FF]/40"
                : "bg-[#F7EDFF]/60 dark:bg-[#3F008E]/25 border-[#A476FF]/20 opacity-75"
            )}
          >
            <div className="w-9 h-9 rounded-full bg-[#46009E] text-white flex items-center justify-center shrink-0">
              <Hourglass className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-semibold uppercase text-[#5A00C6] dark:text-[#D2BBFF] block">
                Langkah 2 {currentStep === 2 && "· Saat Ini"}
              </span>
              <span className="text-sm font-semibold text-[#5A00C6] dark:text-[#D2BBFF] block">
                Menunggu Verifikasi
              </span>
            </div>
          </div>

          {/* Step 3 */}
          <div
            className={cn(
              "flex items-center gap-3 p-4 rounded-2xl border transition-opacity",
              currentStep === 3
                ? "bg-[#BEFFDB] dark:bg-[#005236]/50 border-[#00A572]/40"
                : "bg-[#BEFFDB]/55 dark:bg-[#005236]/25 border-[#00A572]/20 opacity-75"
            )}
          >
            <div className="w-9 h-9 rounded-full bg-[#006C49] text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-semibold uppercase text-[#005236] dark:text-[#BEFFDB] block">
                Langkah 3 {currentStep === 3 && "· Selesai"}
              </span>
              <span className="text-sm font-semibold text-[#005236] dark:text-[#BEFFDB] block">
                Berhasil
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Main 2-Column Layout */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left (5 cols): Package Summary + Benefits */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <article className="relative overflow-hidden rounded-3xl p-6 bg-gradient-to-br from-brand to-brand-dark text-white shadow-[0_14px_28px_-8px_rgba(2,77,148,0.38)]">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-medium uppercase tracking-wider text-white/90">
                Paket Aktivasi
              </span>
              <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-white text-brand">
                2 Slot Film
              </span>
            </div>
            <h2 className="text-xl font-semibold text-white">
              Kontributor Sinea
            </h2>
            <p className="text-xs sm:text-sm text-white/90 mt-1">
              Termasuk 2 slot pengajuan film untuk periode FFAB 2027.
            </p>

            <div className="mt-6 pt-4 border-t border-white/20 flex items-center justify-between">
              <span className="text-xs font-medium text-white/90">
                Total Tagihan
              </span>
              <span className="text-3xl sm:text-4xl font-bold text-white tabular-nums">
                Rp500.000
              </span>
            </div>
          </article>

          <article className="bg-card border border-border/50 rounded-3xl p-6 shadow-[0_12px_32px_-8px_rgba(11,28,48,0.08)]">
            <h3 className="text-base sm:text-lg font-semibold text-foreground mb-4">
              Keuntungan Kontributor Sinea
            </h3>
            <ul className="flex flex-col gap-3.5">
              {BENEFITS.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-[#006C49] dark:text-[#4EDEA3] shrink-0 mt-0.5" />
                  <span className="text-xs sm:text-sm text-foreground/90 leading-relaxed">
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </article>
        </div>

        {/* Right (7 cols): Payment Instructions & Upload Proof */}
        <div className="lg:col-span-7 bg-card border border-border/50 rounded-3xl p-6 shadow-[0_12px_32px_-8px_rgba(11,28,48,0.08)] flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                Instruksi Pembayaran
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Pilih metode pembayaran melalui Transfer Bank atau QRIS di bawah
                ini.
              </p>
            </div>

            <div
              className="inline-flex p-1 rounded-full bg-muted"
              role="tablist"
              aria-label="Metode Pembayaran"
            >
              <button
                type="button"
                role="tab"
                aria-selected={method === "bank"}
                onClick={() => setMethod("bank")}
                className={cn(
                  "px-4 py-1.5 rounded-full text-xs font-medium transition-colors",
                  method === "bank"
                    ? "bg-brand text-white"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Transfer Bank
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={method === "qris"}
                onClick={() => setMethod("qris")}
                className={cn(
                  "px-4 py-1.5 rounded-full text-xs font-medium transition-colors",
                  method === "qris"
                    ? "bg-brand text-white"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                QRIS
              </button>
            </div>
          </div>

          {method === "bank" ? (
            <div
              role="tabpanel"
              className="rounded-2xl bg-muted/40 border border-border/50 p-5 flex flex-col gap-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold uppercase text-muted-foreground block">
                    Bank Tujuan
                  </span>
                  <span className="text-sm font-semibold text-foreground">
                    Bank Mandiri · Yayasan Festival Film Anak Bangsa
                  </span>
                </div>
                <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-[#ECF1FF] dark:bg-brand/20 text-brand dark:text-[#9AC0FF]">
                  Otomatis / Manual
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 bg-card rounded-xl px-4 py-3 border border-border">
                <div>
                  <span className="text-[11px] font-medium text-muted-foreground block">
                    Nomor Rekening
                  </span>
                  <span className="font-mono text-lg font-semibold text-foreground tabular-nums">
                    {REKENING_NO}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#ECF1FF] dark:bg-brand/20 text-brand dark:text-[#9AC0FF] hover:opacity-85 text-xs font-semibold transition-opacity"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Salin</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="text-muted-foreground">Nominal Transfer</span>
                <span className="font-semibold text-brand dark:text-[#9AC0FF] tabular-nums">
                  Rp500.000
                </span>
              </div>
            </div>
          ) : (
            <div
              role="tabpanel"
              className="rounded-2xl bg-muted/40 border border-border/50 p-5 flex flex-col sm:flex-row items-center gap-6"
            >
              <div className="w-40 h-40 rounded-xl bg-white p-3 shadow-sm flex items-center justify-center shrink-0 text-neutral-900">
                <svg
                  viewBox="0 0 100 100"
                  className="w-full h-full"
                  role="img"
                  aria-label="Kode QRIS Sinea FFAB 2027"
                >
                  <rect
                    x="6"
                    y="6"
                    width="28"
                    height="28"
                    rx="4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="6"
                  />
                  <rect x="14" y="14" width="12" height="12" rx="2" fill="currentColor" />
                  <rect
                    x="66"
                    y="6"
                    width="28"
                    height="28"
                    rx="4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="6"
                  />
                  <rect x="74" y="14" width="12" height="12" rx="2" fill="currentColor" />
                  <rect
                    x="6"
                    y="66"
                    width="28"
                    height="28"
                    rx="4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="6"
                  />
                  <rect x="14" y="74" width="12" height="12" rx="2" fill="currentColor" />
                  <rect x="44" y="10" width="12" height="12" fill="currentColor" />
                  <rect x="44" y="30" width="12" height="20" fill="currentColor" />
                  <rect x="10" y="44" width="20" height="12" fill="currentColor" />
                  <rect x="66" y="44" width="28" height="12" fill="currentColor" />
                  <rect x="44" y="66" width="14" height="14" fill="currentColor" />
                  <rect x="66" y="66" width="12" height="28" fill="currentColor" />
                  <rect x="82" y="78" width="12" height="16" fill="currentColor" />
                </svg>
              </div>
              <div className="flex-1 min-w-0 text-center sm:text-left">
                <span className="text-[11px] font-semibold uppercase text-brand dark:text-[#9AC0FF] block">
                  QRIS Resmi Sinea
                </span>
                <h3 className="text-sm sm:text-base font-semibold text-foreground mt-1">
                  Pindai dengan aplikasi pembayaran Anda
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1 leading-relaxed">
                  Mendukung BCA Mobile, Livin&apos; by Mandiri, GoPay, OVO, DANA,
                  dan ShopeePay. Nominal Rp500.000 terisi otomatis.
                </p>
              </div>
            </div>
          )}

          {/* Upload Proof */}
          <div className="flex flex-col gap-2">
            <label
              htmlFor="proof-upload"
              className="text-sm font-semibold text-foreground"
            >
              Unggah Bukti Pembayaran
            </label>
            <label
              htmlFor="proof-upload"
              className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-border bg-muted/25 hover:bg-muted/45 px-6 py-6 cursor-pointer transition-colors text-center"
            >
              <div className="w-11 h-11 rounded-full bg-[#ECF1FF] dark:bg-brand/20 text-brand dark:text-[#9AC0FF] flex items-center justify-center">
                <UploadCloud className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-foreground">
                {proofFile
                  ? proofFile.name
                  : "Pilih atau seret file bukti transfer di sini"}
              </span>
              <span className="text-xs text-muted-foreground">
                Format JPG, PNG, atau PDF (maks. 5 MB)
              </span>
              <input
                id="proof-upload"
                type="file"
                accept=".jpg,.jpeg,.png,.pdf"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  setProofFile(file);
                  setSubmitted(false);
                }}
                className="sr-only"
              />
            </label>
          </div>

          {submitted && (
            <div className="p-3.5 rounded-xl bg-[#F7EDFF] dark:bg-[#3F008E]/40 border border-[#A476FF]/30 text-xs sm:text-sm text-[#5A00C6] dark:text-[#D2BBFF] font-medium">
              Bukti pembayaran diterima! Status akun diperbarui menjadi{" "}
              <strong>Menunggu Verifikasi Admin</strong>.
            </div>
          )}

          {/* Policy Agreement */}
          <div className="rounded-2xl border border-border bg-muted/35 p-4 space-y-1.5">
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

          {/* Submit Action */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-border">
            <Link
              href="/kontributor/dashboard"
              className="px-4 py-2.5 rounded-xl text-muted-foreground hover:text-foreground text-xs sm:text-sm font-semibold transition-colors"
            >
              Batal
            </Link>
            <button
              type="button"
              disabled={!proofFile || submitted}
              onClick={handleSubmitProof}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-brand text-white hover:bg-brand-dark transition-colors shadow-sm text-xs sm:text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
              <span>Kirim Bukti Pembayaran</span>
            </button>
          </div>
        </div>
      </section>

      <LegalDocModal
        docType={activeLegalDoc}
        onClose={() => setActiveLegalDoc(null)}
      />
    </div>
  );
}
