"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { PortalPatternBg } from "@/components/portal/PortalPatternBg";

type JalurId = "kontributor" | "peserta";

interface JalurInfo {
  id: JalurId;
  title: string;
  summary: string;
  specs: { label: string; value: string }[];
  requirements: string[];
  steps: string[];
  registerHref: string;
  registerLabel: string;
  loginHref: string;
}

// Ubah konten penjelasan Kontributor & Peserta di sini
const JALUR_LIST: JalurInfo[] = [
  {
    id: "kontributor",
    title: "Kontributor SINEA",
    summary: "Jalur bagi kreator dan investor film yang ingin menayangkan karyanya secara resmi di katalog utama SINEA.",
    specs: [
      { label: "Tujuan", value: "Penayangan film di web utama SINEA" },
      { label: "Kuota Film", value: "2 – 3 film per akun" },
      { label: "Dokumen Wajib", value: "KTP & persetujuan Terms of Condition" },
      { label: "Alur Proses", value: "Submit → Verifikasi → Revisi → Accept" },
    ],
    requirements: [
      "Mengisi data pendaftaran kontributor secara lengkap.",
      "Mengunggah foto/scan KTP yang masih berlaku.",
      "Menyetujui surat pernyataan (Terms of Condition) penayangan.",
      "Menyelesaikan pembayaran pendaftaran agar akun dapat diverifikasi.",
    ],
    steps: ["Daftar & unggah KTP", "Selesaikan pembayaran", "Verifikasi oleh Admin SINEA", "Kelola bank film & ajukan tayang"],
    registerHref: "/kontributor/register",
    registerLabel: "Daftar Kontributor",
    loginHref: "/kontributor/login",
  },
  {
    id: "peserta",
    title: "Peserta Festival FFAB",
    summary: "Jalur pendaftaran khusus peserta kompetisi Festival Film FFAB. Karya dinilai oleh tim kurator dan terpisah dari penayangan SINEA.",
    specs: [
      { label: "Tujuan", value: "Seleksi & kurasi kompetisi Festival FFAB" },
      { label: "Kuota Film", value: "1 film per akun peserta" },
      { label: "Dokumen Wajib", value: "KTP (Umum) atau Surat Pengantar Sekolah (Pelajar)" },
      { label: "Alur Proses", value: "Submit → Penilaian 3 Kurator → Accept" },
    ],
    requirements: [
      "Memilih kategori pendaftaran: Peserta Umum atau Peserta Pelajar.",
      "Peserta Umum wajib mengunggah KTP; Peserta Pelajar wajib mengunggah Surat Pengantar Sekolah.",
      "Menyetujui Terms of Condition keikutsertaan festival.",
      "Menyelesaikan pembayaran pendaftaran sebelum proses verifikasi panitia.",
    ],
    steps: ["Pilih jalur Umum / Pelajar", "Unggah dokumen & bayar", "Verifikasi oleh Panitia FFAB", "Submit film untuk kurasi"],
    registerHref: "/peserta/register",
    registerLabel: "Daftar Peserta",
    loginHref: "/peserta/login",
  },
];

export default function DeskripsiPage() {
  const [activeCard, setActiveCard] = useState<JalurId>("kontributor");

  return (
    <main className="relative min-h-screen bg-background text-foreground overflow-hidden">
      <PortalPatternBg />
      <div className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 py-10 md:py-16 space-y-10 md:space-y-14">
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-border pb-5">
          <Link href="/" className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke SINEA</span>
          </Link>
        </div>

        {/* Header */}
        <header className="max-w-2xl mx-auto text-center space-y-3">
          <h1 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight uppercase text-center text-brand">Pilih Jalur Partisipasi</h1>
          <p className="text-sm md:text-base text-muted-foreground leading-relaxed text-center">Pahami perbedaan peran, persyaratan dokumen, dan alur seleksi antara Kontributor SINEA dan Peserta Festival sebelum mendaftar.</p>
        </header>

        {/* Switcher untuk layar <= 1100px */}
        <div className="min-[1100px]:hidden">
          <div role="tablist" aria-label="Pilih jalur" className="grid grid-cols-2 p-1 rounded-xl bg-muted/60 border border-border">
            {JALUR_LIST.map((item) => {
              const isActive = activeCard === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCard(item.id)}
                  className={cn("py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors", isActive ? "bg-brand text-white shadow-sm" : "text-muted-foreground hover:text-foreground")}
                >
                  {item.id === "kontributor" ? "Kontributor" : "Peserta FFAB"}
                </button>
              );
            })}
          </div>
        </div>

        {/* Cards: 1 card (<1100px) / 2 cards berdampingan (>=1100px) */}
        <section className="grid grid-cols-1 min-[1100px]:grid-cols-2 gap-6 lg:gap-8 items-stretch">
          {JALUR_LIST.map((item) => {
            const isVisibleOnMobile = activeCard === item.id;
            return (
              <article key={item.id} className={cn("flex flex-col justify-between rounded-2xl border border-border bg-card p-6 sm:p-8 transition-colors", isVisibleOnMobile ? "flex" : "hidden min-[1100px]:flex")}>
                <div className="space-y-7">
                  {/* Card Header */}
                  <div className="space-y-3 border-b border-border pb-6">
                    <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight uppercase">{item.title}</h2>
                    <p className="text-sm text-muted-foreground leading-relaxed">{item.summary}</p>
                  </div>

                  {/* Ringkasan Spesifikasi */}
                  <dl className="divide-y divide-border text-sm">
                    {item.specs.map((spec) => (
                      <div key={spec.label} className="py-2.5 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4">
                        <dt className="text-xs uppercase tracking-wider text-muted-foreground shrink-0">{spec.label}</dt>
                        <dd className="text-foreground font-medium sm:text-right">{spec.value}</dd>
                      </div>
                    ))}
                  </dl>

                  {/* Persyaratan */}
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Persyaratan Pendaftaran</h3>
                    <ul className="space-y-2 text-sm text-foreground/90">
                      {item.requirements.map((req, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span className="mt-2 w-1 h-1 rounded-full bg-brand shrink-0" />
                          <span className="leading-relaxed">{req}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Alur Singkat */}
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Alur Tahapan</h3>
                    <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {item.steps.map((step, idx) => (
                        <li key={idx} className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-muted/40 border border-border/60">
                          <span className="font-mono text-[11px] font-bold text-brand">0{idx + 1}</span>
                          <span className="text-foreground/90">{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>

                {/* CTA Footer */}
                <div className="pt-7 mt-7 border-t border-border flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <Link href={item.registerHref} className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-semibold transition-colors flex-1">
                    <span>{item.registerLabel}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                  <Link href={item.loginHref} className="inline-flex items-center justify-center px-5 py-3 rounded-xl border border-border hover:bg-muted text-foreground text-sm font-medium transition-colors">
                    Masuk Akun
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      </div>
    </main>
  );
}
